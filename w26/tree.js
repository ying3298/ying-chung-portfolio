import {traces,clamp,random} from './traces.js'

const {sin,cos,sqrt,exp,min}=Math
function lamp(color) {
  const c=document.createElement('canvas')
  c.width=c.height=160
  const g=c.getContext('2d'),a=g.createRadialGradient(80,80,0,80,80,80)
  for(const [r,t] of [[0,'#ffffff'],[.052,'#fffde0'],[.07,color],[.11,color+'a0'],[.22,color+'43'],[.55,color+'14'],[1,color+'00']])a.addColorStop(r,t)
  g.fillStyle=a;g.fillRect(0,0,160,160)
  return c
}
export default function init({canvas,scene}){
  const g=canvas.getContext('2d'),r=random('candle')
  const palette=['#ffb45b','#ff8355','#ffcc7a','#ffe2a1','#92e8c3','#ffc556','#ff7650','#afdaff'].map(lamp)
  const render=traces(scene,(r,i)=>({sprite:palette[i%8],rate:.4+r(),sx:r(),sy:r(),pulse:0}))
  // Dim trailing filaments describe the spiral between the twelve original bulbs.
  const motes=Array.from({length:540},(_,i)=>({u:sqrt(i/540),j:r(),k:r(),v:r(),b:r()}))
  let age=0,phase=0,fold=0,clock=0,wave=-4,peak=0
  return f=>{
    const {w,h,dpr,dt,energy,bass,high,beat,build,drop,playing,reduced,pointer}=f
    g.setTransform(dpr,0,0,dpr,0,0)
    g.clearRect(0,0,w,h)
    const wide=w>=900,H=wide?min(h*.61,w*.44):min(h*.19,w*.45),X=wide?w*.765:w*.5,Y=wide?h*.45:52+H*.49
    const speed=reduced?0:1
    clock+=dt*speed
    age=playing?age+dt*(.78+energy*.64+build*.44+(drop?.48:0)):0
    if(age>5&&age<8&&(beat&&energy>.55||drop>.55))age+=.6
    if(age>22)age=0
    const target=playing?(reduced?1:clamp((age-1)/6)*clamp((20-age)/6)):0
    fold+=(target-fold)*(1-exp(-dt*(reduced?5:1.7)))
    if(beat&&clock-wave>.83)wave=clock
    peak+=(bass-peak)*(1-exp(-dt*7))
    phase+=dt*(.18+peak*.24)*speed
    const radius=H*(.388+.01*sin(clock*1.9)+peak*.018)
    const glare=(sprite,x,y,size,alpha)=>{
      g.globalAlpha=clamp(alpha)
      g.drawImage(sprite,x-size,y-size,size*2,size*2)
    }
    g.globalCompositeOperation='lighter'

    for(const p of motes){
      const {u,j,k,b,v}=p
      const a=phase+u*36+v*.6
      const d=u*(.63+.37*j)
      const x=X+radius*cos(a)*d,y=Y+H*(u-.5+.035*k+.046*sin(a)*u)
      const m=clamp((fold-.15*j)*1.25)
      const xp=x*m+(w*v+sin(clock*.15+j*47)*15)*(1-m)
      const yp=y*m+(h*k+cos(clock*.24+j*26)*26)*(1-m)
      const size=(.45+b*b*1.45)*(wide?1:.73)
      g.fillStyle=j>.82?'#add7de':'#ffd39e'
      g.globalAlpha=(.03+.19*j+(.45+.27*sin(a*3+clock*2))*m)*(.42+.55*b)
      g.fillRect(xp,yp,size,size)
      if(m>.05&&b>.36)glare(palette[2],xp,yp,size*10,m*(.15+.28*j+.25*high))
      if(wide&&m>.35&&v>.6){
        g.globalAlpha=.11*m
        g.fillRect(x+6*sin(clock*2+k*120),Y+H*(.57+.24*(1-u)+j*.04),size*4,.85)
      }
    }
    render(f,(p,i,n,held,rect)=>{
      const u=sqrt(i/n),a=phase+i*2.4,d=sin(a)
      const m=clamp((fold-.16*p.z)*1.2)
      const j=m*m*(3-2*m)
      const x=X+cos(a)*radius*u
      const y=Y+H*(u-.5+d*.038*u)
      const sx=(i*.618+.18)%1,sy=(i*.382+.15+Math.floor(i/4)*.24)%1
      const fx=w*(wide?.56+.39*sx:.09+.82*sx)+sin(clock*p.rate*.34+p.phase)*min(37,w*.05)
      const fy=70+(wide?h-210:H*.88)*sy+cos(clock*.36+p.phase)*24
      let tx=fx+(x-fx)*j+sin(j*3.14)*cos(a)*H*.21
      let ty=fy+(y-fy)*j-sin(j*3.14)*H*.14
      if(pointer.age<1&&!reduced){
        const dx=pointer.x-tx,dy=pointer.y-ty,F=exp(-(dx*dx+dy*dy)/12000)*.43
        tx+=F*dx;ty+=F*dy
      }
      if(!held||p.x==null){p.x=tx;p.y=ty}
      const flash=exp(-((clock-wave-u*.84)**2)*32)
      const size=(wide?65:44)*(.74+.48*p.z+.38*p.focus+.53*p.birth+.24*flash+.32*Number(p.live))
      const dim=p.x>rect.left&&p.x<rect.right&&p.y>rect.top&&p.y<rect.bottom?.34:1
      const brightness=dim*(.76+.13*sin(clock*p.rate*2+p.phase)+flash*.3+p.focus+.14*energy)
      glare(p.sprite,p.x,p.y,size,brightness)
      if(p.live||p.focus>.05||p.birth>.01||i===0&&j>.65){
        glare(p.sprite,p.x,p.y,size*1.7,brightness*.49)
        g.globalAlpha=clamp(.68*brightness);g.drawImage(p.sprite,p.x-size,p.y-5,size*2,10)
        g.drawImage(p.sprite,p.x-4,p.y-size,8,size*2)
      }
    })
    g.globalAlpha=1;g.globalCompositeOperation='source-over'
  }
}
