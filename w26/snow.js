// Snow depth is integrated in seconds. Each ledge has its own wind shadow.
export default function init({canvas}) {
  const style=document.createElement('style');
  style.textContent=`
    html body[data-theme=lab]{background:#e4f2fc url("${new URL('sastrugi.webp',import.meta.url)}") center /cover fixed no-repeat!important}
    body #ripple{mix-blend-mode:multiply!important;opacity:.53!important;filter:saturate(.34) hue-rotate(-8deg)!important}
    body .fx.lab{display:none!important}
    body[data-winter=snow] #statement{filter:none!important}`;
  document.head.append(style);
  const c=canvas.getContext('2d'), snow=[], waves=[], tracks=[], levels=new WeakMap();
  const top=document.createElement('canvas');
  top.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:6';
  top.setAttribute('aria-hidden','true');document.body.append(top);
  const g=top.getContext('2d'), words=[...document.querySelectorAll('#statement .w')];
  const {random:r,sin,cos,min,max,exp}=Math;
  let depth=0,prev,clock=0,last=-1,nextMeasure=0,shelves=[],bed=[];
  function dust(x,y,vx,vy){
    if(snow.length<550)snow.push({x,y,vx,vy,size:.65+2*r()**3,life:1.4+r()*2});
  }
  function bank(x,y,length,size,seed,ground=false){
    const paint=ground?c:g;
    if(size<.18||length<3)return;
    const step=ground?3:2;
    const cap=paint.createLinearGradient(0,y-size,0,y+1);
    cap.addColorStop(0,'#fffef8');cap.addColorStop(.65,'#fbfdff');cap.addColorStop(1,'#abc9e3');
    paint.fillStyle=cap;paint.beginPath();paint.moveTo(x,y);
    for(let j=0;j<=length;j+=step){
      let q=j/length, wind=.69+.24*sin(seed+q*8)+.13*cos(q*22+seed)+.08*sin(j*1.7);
      let d=ground?bed[j/3]||0:size*wind*min(1,sin(q*Math.PI)*4);
      paint.lineTo(x+j,y-d);
    }
    paint.lineTo(x+length,ground?y-(bed.at(-1)||0):y);paint.lineTo(x+length,y);
    if(!ground)for(let j=length;j>0;j-=4)paint.lineTo(x+j,y+.45*sin(j*.59+seed)+.45*cos(j*.26));
    paint.closePath();
    paint.translate(0,1);paint.fillStyle='rgba(70,118,170,.26)';paint.fill();paint.translate(0,-1);paint.fillStyle=cap;paint.fill();
    paint.strokeStyle='rgba(255,255,255,.75)';paint.lineWidth=.65;paint.stroke();
  }
  return ({w,h,dpr,t,dt,playing,energy,bass,high,beat,pointer:p,reduced})=>{
    if(top.width!==canvas.width||top.height!==canvas.height){
      top.width=canvas.width;top.height=canvas.height;bed=[];nextMeasure=0;
    }
    c.setTransform(dpr,0,0,dpr,0,0);g.setTransform(dpr,0,0,dpr,0,0);
    c.clearRect(0,0,w,h);g.clearRect(0,0,w,h);
    depth=playing?min(1,depth+dt*(.018+.075*energy)):max(0,depth-dt*.037);
    if(!playing&&depth<=0&&!snow.length&&!waves.length&&!tracks.length&&p.age>.15){prev=false;return}
    if(!reduced&&playing&&(beat||!prev||t-last>1.85)&&t-last>.29){
      waves.push({x:w*(.1+.8*r()),y:h*(.15+.7*r()),age:0,power:.55+bass});last=t;
    }
    prev=playing;
    if(!reduced&&p.age<.09&&(!tracks.length||Math.hypot(tracks.at(-1).x-p.x,tracks.at(-1).y-p.y)>6)){
      tracks.push({x:p.x,y:p.y,age:0});if(tracks.length>90)tracks.shift();
      for(let k=0;k<4;k++)dust(p.x,p.y,100*r()-50,-80*r());
    }
    for(let i=tracks.length-1;i>=0;i--){
      const a=tracks[i];a.age+=dt;
      if(a.age>3){tracks.splice(i,1);continue}
      const b=c.createRadialGradient(a.x,a.y,1,a.x,a.y,20);
      b.addColorStop(0,'#6b9bbb');b.addColorStop(.58,'#b5d0eb');b.addColorStop(.8,'#fff');b.addColorStop(1,'rgba(255,255,255,0)');
      c.globalAlpha=.15*(1-a.age/3);c.fillStyle=b;c.fillRect(a.x-20,a.y-20,40,40);
    }
    for(let i=waves.length-1;i>=0;i--){
      const a=waves[i];a.age+=dt;
      if(a.age>2.8){waves.splice(i,1);continue}
      const R=a.age*145+5;
      c.globalAlpha=.26*a.power*sin(a.age/2.8*Math.PI);
      c.beginPath();c.ellipse(a.x,a.y,R,R*.76,-.12,0,7);
      c.strokeStyle='#719fc7';c.lineWidth=2;c.stroke();
      c.translate(0,-2);c.strokeStyle='#fff';c.stroke();c.translate(0,2);
      if(a.age>.55&&a.age<2){
        clock+=dt*(26+high*55);
        while(clock>=1){clock--;const q=r()*6.28;dust(a.x+cos(q)*R,a.y+sin(q)*R*.76-cos(q)*R*.12,cos(q)*16,-44*r());}
      }
    }
    c.globalAlpha=1;
    if(t>=nextMeasure&&depth>0){
      shelves=[...words,...document.querySelectorAll('#burst .card,#burst .sat-img,#np.on')].map((el,i)=>{
        const rect=el.getBoundingClientRect(),card=i>=words.length;
        return {el,i,x:rect.left+(card?9:1),y:rect.top+(card?1:rect.height*.204),width:rect.width-(card?18:2),card};
      }).filter(o=>o.width>3&&o.y>0&&o.y<h);
      nextMeasure=t+.055;
    }
    if(depth>0)for(const a of shelves){
      const {x,y,width,el,i,card}=a;
      let d=levels.get(el)||0;
      d+=((card?12:2.65+2.25*cos(i)**2)*depth-d)*(1-exp(-dt*2.2));
      if(!playing)d=min(d,depth*(card?15:6));
      if(p.age<.15&&p.x>x-4&&p.x<x+width+4&&Math.abs(y-p.y)<17){
        if(!reduced&&d>.6)for(let j=0;j<min(30,width/3);j++)dust(x+r()*width,y,80*r()-40,-60*r());
        d=0;
      }
      levels.set(el,d);bank(x,y,width,d,i);
    }
    for(let j=0;j<=w;j+=3){
      let d=bed[j/3]||0;
      const q=j/w;
      const target=depth*min(85,h*.095)*(.27+.6*cos(Math.PI*q)**2+.07*sin(q*30)+.04*cos(q*87)+.017*sin(j));
      d+=(target-d)*(1-exp(-dt*2.8));
      if(!depth)d=0;
      if(p.age<.14&&p.y>h-d-24)d*=1-.73*exp(-((p.x-j)**2)/520);
      bed[j/3]=d;
    }
    bank(0,h,w,depth*min(85,h*.095),0,true);
    for(let i=snow.length-1;i>=0;i--){
      const a=snow[i];a.life-=dt;
      a.vx+=(19*sin(t*.72+a.y*.01)-a.vx)*dt;a.vy+=(98-1.05*a.vy)*dt;
      a.x+=a.vx*dt;a.y+=a.vy*dt;
      const j=Math.round(a.x/3);
      if(a.vy>0&&a.y>h-(bed[j]||0)-a.size&&bed[j]>0) {
        bed[j]+=a.size*.7;
      } else if(a.vy>0&&depth>.07){
        const hit=shelves.find(o=>a.y<o.y&&a.y+a.size+a.vy*dt>=o.y&&a.x>o.x&&a.x<o.x+o.width);
        if(hit){levels.set(hit.el,min(hit.card?15:5,(levels.get(hit.el)||0)+.26));snow.splice(i,1);continue}
      }
      if(a.life<=0||a.y>=h-(bed[j]||0)){snow.splice(i,1);continue}
      g.globalAlpha=min(1,a.life*2);g.fillStyle='#7aa0c966';g.beginPath();g.arc(a.x+.5,a.y+.7,a.size+.3,0,7);g.fill();
      g.fillStyle='#fff';g.beginPath();g.arc(a.x,a.y,a.size,0,7);g.fill();
    }
    g.globalAlpha=1;
  }
}
