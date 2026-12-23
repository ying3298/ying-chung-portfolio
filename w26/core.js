const scene=document.body.dataset.winter
const canvas=document.createElement('canvas')
canvas.id='winter'
canvas.setAttribute('aria-hidden','true')
document.querySelector('#ripple').after(canvas)
const pointer={x:-1000,y:-1000,down:false,age:Infinity}
let lastInput=-Infinity
function move(e){
 pointer.x=e.clientX
 pointer.y=e.clientY
 lastInput=performance.now()
}
addEventListener('pointermove',move,{passive:true,capture:true})
addEventListener('pointerdown',e=>{move(e);pointer.down=true},true)
for(const name of ['pointerup','pointercancel','blur'])addEventListener(name,()=>pointer.down=false,true)
const media=matchMedia('(prefers-reduced-motion: reduce)')
let w,h,dpr,quality=2,slow=0,last=0,t=0,prev=false
function resize(){
 w=innerWidth;h=innerHeight
 dpr=Math.min(devicePixelRatio,quality,Math.sqrt(4500000/(w*h)))
 canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)
}
resize()
addEventListener('resize',resize)
const render=(await import('./'+scene+'.js')).default({scene,canvas})
function tick(now){
 requestAnimationFrame(tick)
 if(document.hidden)return
 const elapsed=now-last
 if(elapsed<(media.matches?48:12))return
 if(!media.matches && quality>1 && dpr>1 && (slow=Math.max(0,slow+(elapsed>26?1:-.25)))>50){
   quality=Math.max(1,dpr-.5);slow=0;resize()
 }
 last=now
 const dt=Math.min(.065,elapsed/1000)
 t+=dt
 pointer.age=(now-lastInput)/1000
 const state={w,h,dpr,t,dt,playing,energy:playing?feat.loud:0,bass:playing?feat.bass:0,high:playing?feat.tre:0,
 beat:playing&&(!prev||feat.onset),build:playing?V.build:0,drop:playing?V.drop:0,reduced:media.matches,pointer,songs:window.winterSongs()}
 prev=playing
 render(state)
}
requestAnimationFrame(tick)
document.body.classList.add('winter-ready')
