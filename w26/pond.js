// Two stationary texture fields: trapped bubbles and multiscale thickness.
// The liquid reflection moves independently beneath the advancing ice fronts.
const material=`
precision highp float;
varying vec2 uv;
uniform sampler2D lake,noise;
uniform vec4 state,impact;
uniform vec2 aspect;
void main(){
 vec2 p=uv;
 float t=state.x;
 vec2 tex=(aspect.x<aspect.y?p.yx:p);
 vec2 ratio=vec2(max(aspect.x,aspect.y)/min(aspect.x,aspect.y)*.686,1.);
 tex=.5+(tex-.5)*ratio/max(ratio.x,1.);
 vec3 n=texture2D(noise,tex).rgb-.5;
 vec2 v=p+(n.gb*.029+n.r*.081)/aspect;
 float edge=.52-length((v-.5)*vec2(.8,.89))+.059*sin(17.*p.x+8.*p.y);
 float d=min(length((v-vec2(.27,.75))*aspect),length((v-vec2(.82,.19))*aspect));
 d=min(d,length((v-vec2(.06,.13))*aspect));
 float field=min(edge+.13,d)+n.r*.163+n.g*.046+n.b*.019;
 vec2 local=(p-impact.xy)*aspect;
 float radius=length(local);
 float theta=atan(local.y,local.x+.00001)+n.g*.063;
 // Distinct angular plates drift apart on impact and settle as pressure falls.
 float sector=floor(theta*1.27323954);
 vec2 axis=vec2(cos((sector+.5)*.785398),sin((sector+.5)*.785398));
 float r=dot(axis,local)*(1.+.25*sin(sector*2.19))+.007*n.g;
 float breach=impact.z-impact.w;
 float gap=min(.47*state.y-field,r-breach);
 float sheet=smoothstep(-.014,.018,gap);
 vec2 slope=texture2D(noise,tex*.73+.09*vec2(cos(t*.23),sin(t*.37))+.12).gb-.5;
 float wake=sin(radius*122.-t*6.)*exp(-radius*7.)*impact.z*7.;
 vec2 bend=n.gb*.006+slope*.049*(1.-sheet*.91)+vec2(wake*.017);
 float drift=max(0.,breach)*(1.-smoothstep(.07,.28,radius));
 vec3 ice=texture2D(lake,tex+bend*.18-axis*drift*.17).rgb;
 float seam=abs(fract(theta*1.27323954+.5)-.5)*radius;
 ice+=drift*(.65+sin(sector)*.86)-.29*(1.-smoothstep(0.,.056*drift+.00001,seam))*step(.002,drift);
 float shimmer=texture2D(noise,tex+bend).r;
 vec3 water=vec3(.014,.114,.159)+vec3(.06,.27,.27)*shimmer+vec3(.12,.16,.2)*slope.r;
 water+=.13*pow(max(0.,.8-slope.g+state.z*.065),6.)+.12*wake;
 vec3 col=mix(water,ice,sheet*.79);
 col+=vec3(.59,.91,1.)*(.13*exp(-abs(gap)*82.)+.32*exp(-abs(gap)*610.));
 float margins=smoothstep(.26,.63,length((p-.5)*vec2(1.05,.84)));
 col*=(.56+.4*margins)*(.43+.57*smoothstep(.0,.13,p.y));
 col+=state.w*.19*max(0.,n.g)*sheet;
 gl_FragColor=vec4(col,.88+.09*sheet);
}`;
function glass(layer){
 const gl=layer.getContext('webgl',{antialias:false,premultipliedAlpha:false,depth:false});
 if(!gl)return;
 const program=gl.createProgram();
 for(const [type,code] of [[gl.VERTEX_SHADER,'attribute vec2 a;varying vec2 uv;void main(){gl_Position=vec4(a,0.,1.);uv=.5+a*vec2(.5,-.5);}'],[gl.FRAGMENT_SHADER,material]]){
   const shader=gl.createShader(type);
   gl.shaderSource(shader,code);gl.compileShader(shader);
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){console.warn(gl.getShaderInfoLog(shader));return}
   gl.attachShader(program,shader);
 }
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))return;
 gl.useProgram(program);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
 const a=gl.getAttribLocation(program,'a');
 gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
 const loc=n=>gl.getUniformLocation(program,n);
 let loaded=0;
 for(const [i,f] of ['floe','current'].entries()){
   const img=new Image();
   img.onload=()=>{
     gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
     for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE);
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
     gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,img);
     gl.uniform1i(loc(i?'noise':'lake'),i);loaded++;
   };
   img.src=new URL(f+'.webp',import.meta.url);
 }
 const s=loc('state'),q=loc('impact'),ratio=loc('aspect');
 return (w,h,t,ice,bass,high,k)=>{
   if(loaded<2||gl.isContextLost())return;
   const scale=Math.min(1,Math.sqrt(1600000/(w*h)));
   if(layer.width!==Math.round(w*scale)||layer.height!==Math.round(h*scale)){
     layer.width=Math.round(w*scale);layer.height=Math.round(h*scale);gl.viewport(0,0,layer.width,layer.height);
   }
   gl.uniform4f(s,t,ice,bass,high);gl.uniform2f(ratio,w/Math.max(w,h),h/Math.max(w,h));
   gl.uniform4f(q,k.x/w,k.y/h,k.size,k.age*.04);
   gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
 };
}
const {cos,sin,random:r,min,max}=Math;
function trace(x,y,length,crystal,power){
 const path=new Path2D(),limbs=crystal?6:Math.floor(2+4*r()),offset=r()*6.28;
 function grow(x,y,len,angle,order){
   path.moveTo(x,y);
   const N=crystal?9:14,step=len/N;
   for(let n=0;n<N;n++){
     angle+=(r()-.5)*(crystal?.03:.32);
     const t=angle+(r()-.5)*(crystal?.02:.48);
     x+=cos(t)*step;y+=sin(t)*step;path.lineTo(x,y);
     if(order&&n>1&&n<8&&(crystal?n%2===0:r()<.165)){
       const branch=len*(crystal?(9-n)*.065:.12+r()*.36);
       const turn=crystal?Math.PI/3:.62+r()*.92;
       grow(x,y,branch,angle+turn,order-1);
       if(crystal)grow(x,y,branch,angle-turn,order-1);
       path.moveTo(x,y);
     }
   }
 }
 for(let j=0;j<limbs;j++)grow(x,y,length*(crystal?1:.56+.55*r()),offset+j*6.283/limbs+(crystal?0:r()*.6),2);
 return {x,y,length,path,crystal,age:0,power};
}
export default function init({canvas}){
 const c=canvas.getContext('2d'),layer=document.createElement('canvas');
 layer.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:0';
 layer.setAttribute('aria-hidden','true');canvas.before(layer);
 const draw=glass(layer);
 if(!draw)layer.style.background=`center/cover url("${new URL('floe.webp',import.meta.url)}")`;
 const style=document.createElement('style');
 style.textContent=`
 html body[data-theme=lab]{background:#0a313e!important}
 body #ripple{opacity:.18!important;filter:grayscale(.75) contrast(2)!important}
 body .fx.lab{display:none!important}
 body[data-winter=pond] #statement{filter:none!important}`;
 document.head.append(style);
 const crystals=[],seams=[];
 let ice=.145,last=-4,lastCut=-2,lastP=-5,prev=false,impact={x:0,y:0,size:0,age:20};
 return ({w,h,dpr,t,dt,energy,bass,high,playing,beat,drop,build,reduced,pointer:p})=>{
   c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);
   ice=playing?min(.98,ice+dt*(.04+energy*.15)):max(.145,ice-dt*.046);
   const scale=min(w,h),quiet=reduced?.4:1;
   if(playing&&(beat||!prev||t-last>1.35)&&t-last>.28){
     let x=w*(.05+r()*.9),y=h*(.08+r()*.84);
     if(ice<.5){x=w*(r()<.5?.27:.82)+scale*(r()-.5)*.21;y=h*(x<w*.5?.75:.19)+scale*(r()-.5)*.2}
     crystals.push(trace(x,y,scale*(.019+.08*high+.073*r()**2),true,.48+high));
     if(ice>.33&&t-lastCut>1.5&&(bass>.47||energy>.57||drop>.35)){
       lastCut=t;
       seams.push(trace(x,y,scale*(.14+.32*bass),false,.62+bass*.6));
       if(impact.age>4.5&&(drop>.5||bass>.58||build>.74||energy>.71)){
          impact={x,y,size:.12,age:0};
       }
     }
     last=t;
   }
   prev=playing;impact.age+=dt;
   if(p.age<.12&&t-lastP>.25){
     seams.push(trace(p.x,p.y,scale*(p.down?.29:.12),false,.68));lastP=t;
     if(p.down&&impact.age>1.2)impact={x:p.x,y:p.y,size:.077,age:0};
   }
   if(draw)draw(w,h,reduced?0:t,ice,bass,high,impact);
   else layer.style.opacity=.28+.4*ice;
   for(const group of [seams,crystals])for(let i=group.length-1;i>=0;i--){
     const a=group[i];a.age+=dt;
     const life=a.crystal?6:4;
     if(a.age>=life){group.splice(i,1);continue}
     const growth=reduced?1:min(1,a.age/(a.crystal?1.65:.18));
     c.save();
     if(growth<1){c.beginPath();c.arc(a.x,a.y,a.length*1.35*Math.sqrt(growth),0,7);c.clip()}
     c.globalAlpha=min(.9,a.power)*(1-a.age/life)*quiet;
     c.lineWidth=a.crystal?.95:1.9;c.strokeStyle='#001d2d99';c.stroke(a.path);
     c.translate(-.6,-.8);c.lineWidth=a.crystal?.8:1;c.strokeStyle=a.crystal?'#d6fbffd6':'#efffff';c.stroke(a.path);c.restore();
   }
 };
}
