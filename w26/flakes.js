import {traces,clamp,random} from './traces.js'

// A sixfold crystal made by repeating one growth history in each sector.
// Use the same seeded branch sites when its recording starts to play.
function crystal(seed,audio){
  const r=random(seed),c=document.createElement('canvas')
  c.width=c.height=208
  const g=c.getContext('2d')
  g.translate(104,104)
  const glow=g.createRadialGradient(0,0,0,0,0,100)
  glow.addColorStop(0,'#bdeaff5a');glow.addColorStop(1,'#9fdcff00')
  g.fillStyle=glow;g.fillRect(-104,-104,208,208)
  const n=3+Math.floor(6*r()+(audio?audio.beats%3:0))
  const mass=2+r()*4+(audio?audio.bass*4:0),stem=12+r()*23
  const fern=r()>.38
  const split=.27+.17*r()+(audio?.high||0)*.15
  const hex=(x,r)=>{
    g.beginPath()
    for(let i=0;i<6;i++)g.lineTo(x+r*Math.cos(i*Math.PI/3),r*Math.sin(i*Math.PI/3))
    g.closePath();g.stroke();g.fill()
  }
  const line=(x,y,u,v,b)=>{
    g.lineWidth=b;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()
  }
  g.strokeStyle='#effbff';g.fillStyle='#abe6ff40'
  g.lineWidth=1.7;hex(0,stem);hex(0,stem*.72);hex(0,stem*.34)
  const branches=Array.from({length:n},(_,i)=>{
    const x=stem+(85-stem)*i/n
    const y=Math.min(x*split*(.5+r()),(93-x)*.86)
    return {x,y}
  })
  for(let i=0;i<6;i++){
    g.strokeStyle=['#f6feff','#bcf0ff','#ffede1','#efffff','#b2e6ff','#e0e2ff'][i]
    line(0,0,92,0,mass)
    g.lineWidth=1.7;hex(84,fern?4:11)
    for(const {x,y} of branches)for(const sign of [-1,1]){
      line(x,0,x+y*.58,sign*y,mass*.55)
      if(fern&&y>12){
        for(let k=.4;k<.9;k+=.23)line(x+y*.58*k,sign*y*k,x+y*.58*k+y*.32,sign*y*k,1.8)
      }else if(!fern&&y>14)line(x+y*.58,sign*y,x+1.12*y,sign*y,1.4)
    }
    g.strokeStyle='#7fa8ca';line(stem,0,84,0,1)
    g.rotate(Math.PI/3)
  }
  return c
}
export default function init({canvas,scene}){
  const g=canvas.getContext('2d')
  let clock=0,wind=0,impulse=0
  const render=traces(scene,(r,i,n)=>({
    seed:String(r()),speed:r()*.6+.65,turn:r()-.5,
    altitude:(i+.5)/n,lane:(i*.618+.13)%1,
    audio:{beats:0,bass:0,high:0,time:0,stage:0},scale:1
  }))
  const r=random('deep')
  const mist=Array.from({length:230},()=>({x:r(),y:r(),z:r()}))
  return f=>{
    const {w,h,dpr,dt,beat,reduced,pointer,energy,bass,high}=f
    const step=reduced?0:dt
    clock+=step
    wind+=(Math.sin(clock*.26)*17-wind)*(1-Math.exp(-step*.5))
    if(beat)impulse=Math.max(impulse,bass)
    impulse*=Math.exp(-dt*2.7)
    g.setTransform(dpr,0,0,dpr,0,0)
    g.clearRect(0,0,w,h)
    g.fillStyle='#ddfaff'
    for(const p of mist){
      const x=p.x*w+wind*p.z+Math.sin(clock*.23+p.y*47)*18
      const y=(p.y*h+clock*(2+7*p.z))%h
      g.globalAlpha=.06+.32*p.z**3
      g.beginPath();g.arc(x,y,.35+p.z**4*1.42,0,6.29);g.fill()
    }
    render(f,(p,i,n,held,rect)=>{
      const a=p.audio
      if(p.live&&a.stage<3){
        a.time+=dt
        a.beats+=beat?1:0
        a.high+=(high-a.high)*dt*2
        a.bass+=(bass-a.bass)*dt*2
        if(a.time>[1,3,7][a.stage]){
          a.stage++
          p.last=p.image
          p.fade=1
          p.image=crystal(p.seed,a)
        }
      }
      if(!p.image&&i<Math.max(24,f.t*110))p.image=crystal(p.seed)
      const size=(w<650?36:57)*(.53+1.24*p.z*p.z)*Math.min(1,Math.sqrt(24/n))
      if(!held||p.x==null){
        const speed=(6+p.z*11+energy*3)*p.speed
        p.altitude=(p.altitude+step*speed/(h+80))%1
        const lane=p.lane<.5?p.lane*2:2*(1-p.lane)
        const width=w<650?w*.45:Math.max(115,(w-740)*.5)
        const margin=25+lane*(width-30)
        let x=p.lane<.5?margin:w-margin
        let y=70+p.altitude*(h-165)
        if(p.birth>0){
          const ease=clamp(p.birth*3)
          x+=(w*.74-x)*ease
          y+=(110+95*(1-p.birth)-y)*ease
        }
        const cover=clamp(Math.min(y-rect.top+45,rect.bottom-y+45)/65)
        if(w<650)x+=((p.lane<.5?23:w-23)-x)*cover
        p.opacity=1-.8*cover*clamp((Math.min(x,w-x)-rect.left+66)/56)
        
        x+=wind*p.speed+Math.sin(clock*.37*p.speed+p.phase)*Math.min(24,width*.18)
        if(pointer.age<1.6&&!reduced){
          const dx=x-pointer.x,dy=y-pointer.y
          const f=Math.exp(-(dx*dx+dy*dy)/13000)*(pointer.down?.75:.22)
          x+=dx*f;y+=dy*f
        }
        p.x=clamp(x,23,w-23)
        p.y=y
      }
      if(!p.image)return
      const target=1+p.focus*1.24+p.birth*.48+Number(p.live)*.6+impulse*.12
      p.scale+=(target-p.scale)*(1-Math.exp(-dt*7))
      const d=size*p.scale
      g.save()
      g.translate(p.x,p.y)
      g.rotate(p.phase+clock*.31*p.turn)
      const alpha=clamp(p.opacity+p.focus+p.birth)*clamp(.44+p.z*.48+.14*high+p.focus+p.birth+Number(p.live))*(p.birth||held?1:clamp(Math.min(p.altitude,1-p.altitude)*16))
      if(p.last){
        p.fade=Math.max(0,p.fade-dt)
        g.globalAlpha=alpha*p.fade
        g.drawImage(p.last,-d/2,-d/2,d,d)
        if(!p.fade)p.last=null
      }
      g.globalAlpha=alpha*(1-(p.fade||0))
      g.drawImage(p.image,-d/2,-d/2,d,d)
      g.restore()
    })
  }
}
