// Rasterize at 3x using the measured inline baseline. Powder lodges only on
// exposed glyph roofs. Steep edges shed the load before horizontal strokes.
function imprint(el){
 const s=getComputedStyle(el), size=parseFloat(s.fontSize)
 const b={width:el.offsetWidth,height:el.offsetHeight}
 const marker=document.createElement('i')
 marker.style.cssText='display:inline-block;width:0;height:0;vertical-align:baseline'
 el.append(marker)
 el.style.position='relative';const baseline=marker.offsetTop+.45
 marker.remove()
 const tile=document.createElement('canvas'),pad=12
 const w=tile.width=Math.ceil((b.width+pad*2)*3),h=tile.height=Math.ceil((b.height+pad*2)*3)
 const c=tile.getContext('2d')
 c.scale(3,3)
 c.font=[s.fontStyle,s.fontWeight,s.fontSize,s.fontFamily].join(' ')
 c.letterSpacing=s.letterSpacing
 c.fillText(el.textContent,pad,pad+baseline)
 const pixels=c.getImageData(0,0,w,h).data,roof=[]
 for(let x=0;x<w;x++){
   for(let y=0;y<h;y++)if(pixels[4*(y*w+x)+3]>110){roof[x]=y/3;break}
 }
 c.clearRect(0,0,w,h)
 const peaks=[]
 let depth=0
 for(let i=2;i<w-2;i++){
   const y=roof[i],x=i/3
   if(!y){depth=0;continue}
   const slope=Math.abs((roof[i+2]||y+2)-(roof[i-2]||y+2))
   const load=size*.112*(.88+.17*Math.sin(.6*x)+.09*Math.random())/(1+slope*.58)
   depth+=(load-depth)*.36
   if(slope>3||depth<.6)continue
   const cap=y-depth
   const g=c.createLinearGradient(0,cap,0,y+1)
   g.addColorStop(0,'white');g.addColorStop(.48,'#fbfdff');g.addColorStop(.84,'#cedfea');g.addColorStop(1,'#7e8ca9')
   c.fillStyle=g;c.fillRect(x,cap,.72,depth+1)
   if(i%3===0){
     peaks.push([x-pad,cap-pad])
     c.fillStyle='white';c.beginPath();c.arc(x,cap+.35,Math.random()*.63+.19,0,7);c.fill()
   }
 }
 tile.setAttribute('aria-hidden','true')
 tile.style.cssText='position:absolute;pointer-events:none;top:-12px;left:-12px;width:'+w/3+'px;height:'+h/3+'px;max-width:none'
 el.style.position='relative'
 el.append(tile)
 return {el,tile,peaks,amount:1,wait:0,read:false}
}
export default function init({canvas}){
 const ctx=canvas.getContext('2d'),dust=[]
 canvas.style.zIndex=2
 let words=[],dirty=true,ready=false
 document.fonts.ready.then(()=>ready=true)
 addEventListener('resize',()=>dirty=true)
 const block=document.querySelector('#statement')
 new MutationObserver(records=>{
   if(records.some(r=>[...r.addedNodes,...r.removedNodes].some(n=>!['CANVAS','I'].includes(n.nodeName))))dirty=true
 }).observe(block,{subtree:true,childList:true})
 return ({w,h,dpr,dt,beat,pointer,reduced,energy,bass,playing} )=>{
   if(!ready)return
   if(dirty){
     words.forEach(a=>a.tile.remove())
     words=[...block.querySelectorAll('p:first-child .w')].filter(el=>el.offsetWidth>0).map(imprint)
     dirty=false
   }
   const open=document.body.matches('.open,.cs-open')
   const boxes=words.map(a=>a.el.getBoundingClientRect())
   words.forEach((a,i)=>{
     const r=boxes[i],was=a.read
     a.read=playing&&parseFloat(a.el.style.getPropertyValue('--fp'))>0
     const brush=!open&&pointer.age<.12&&pointer.x>r.left-3&&pointer.x<r.right+3&&pointer.y>r.top-6&&pointer.y<r.bottom
     if((brush||a.read&&!was)&&a.amount>.08){
       if(!reduced){
         const f=1+bass*2
         a.el.animate([{translate:'0 0'},{translate:f+'px -2px'},{translate:'-1px 1px'},{translate:'0 0'}],{duration:340})
         for(let j=0;j<a.peaks.length&&dust.length<360;j+=2){
           const [x,y]=a.peaks[j]
           dust.push({x:r.left+x,y:r.top+y,vx:(Math.random()-.5)*72*f,vy:-18-Math.random()*62*f,r:.55+Math.random()*1.5,life:1.5})
         }
       }
       a.amount=0;a.wait=brush?1.5:3
     }
     if(beat&&bass>.58&&!reduced&&a.amount>.5&&Math.random()<.14){
       a.tile.animate([{transform:'translateY(-1.4px)'},{transform:'none'}],220)
       for(let k=0;k<5&&a.peaks.length&&dust.length<360;k++){
         const [x,y]=a.peaks[Math.floor(Math.random()*a.peaks.length)]
         dust.push({x:r.left+x,y:r.top+y,vx:Math.random()*56-28,vy:-60*Math.random(),r:.45+Math.random(),life:.65})
       }
     }
     a.wait-=dt
     if(a.wait<0&&!brush)a.amount=Math.min(1,a.amount+dt*(energy<.34?.26:.018))
     const value=open?'0':a.amount.toFixed(2)
     if(a.opacity!==value)a.tile.style.opacity=a.opacity=value
   })
   ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h)
   ctx.fillStyle='white'
   for(let i=dust.length-1;i>=0;i--){
     const p=dust[i],y=p.y
     p.vy+=440*dt;p.vx*=Math.exp(-dt*1.2);p.x+=p.vx*dt;p.y+=p.vy*dt
     for(const b of boxes)if(p.x>b.left&&p.x<b.right&&y<b.top&&p.y>=b.top&&p.vy>75){
       p.vy*=-.31;p.y=b.top;p.life*=.7;break
     }
     p.life-=dt
     if(p.life<=0||p.y>h||open){dust.splice(i,1);continue}
     ctx.globalAlpha=Math.min(1,p.life*1.7);ctx.beginPath();ctx.ellipse(p.x,p.y,p.r,p.r*.73,p.life*9,0,7);ctx.fill()
   }
 }
}
