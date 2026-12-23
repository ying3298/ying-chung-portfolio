// One record per contribution, including repeat listens from different places.
export function random(seed) {
  let v = 2166136261
  for(const c of seed) v=Math.imul(v^c.charCodeAt(0),16777619)
  return ()=> ((v=Math.imul(1664525,v)+1013904223)>>>0)/4294967296
}
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b))
export function traces(scene,make) {
  const tree=scene==='tree'
  const style=document.createElement('style')
  style.textContent=`
  html body[data-theme] {background:${tree?'radial-gradient(ellipse at 76% 63%,#133c3d,#091d2b 40%,#040d1b 85%)':'radial-gradient(ellipse at 86% 95%,#537895,#224869 36%,#112947 78%,#0a1a32)'} fixed!important}
  html body #ripple{filter:invert(1) saturate(.45)!important;opacity:.32!important;mix-blend-mode:screen!important}
  html body #lvCount,html body .top #roleline{color:#e7f1ff!important}
  html body .fx.lab{display:none!important}
  html body :is(header.top,.bottom,#statement){--ink:#fffaf1;--soft:#d3e1e9;--mut:#c3d6df;--accent:#ffda94;color:var(--ink)}
  html body header.top :is(a,span,b),html body .bottom :is(a,span){color:#dfedf5!important}
  html body #statement#statement,html body #statement#statement :is(p,span,sup){color:#f6f7ef!important;text-shadow:0 1px 6px #0a172880!important}
  html body #statement#statement .sec{opacity:.82}
  html body #statement#statement .ph:is(:hover,:focus-visible) *{color:#ffe5ac!important}
  html body[data-type=plain].reading #statement#statement .w{opacity:1!important;filter:none!important;background-image:linear-gradient(90deg,#fff2c8 var(--fp,0%),#cadbe2 var(--fp,0%))!important;color:transparent!important;text-shadow:none!important}
  ${tree?'@media(min-width:900px){html body:not(.cs-open) main{padding-left:6vw;padding-right:41vw}}@media(max-width:899px){html body:not(.open) main{padding-top:25svh;padding-bottom:118px}}':''}
  html body main{pointer-events:none}html body main :is(.ph,a,button){pointer-events:auto}
  #trace-info{position:fixed;z-index:6;width:max-content;max-width:min(260px,90vw);padding:13px 18px;border-radius:13px;background:#071626f5;color:#f7fcff;box-shadow:0 6px 28px #00132744;font:14px/1.35 system-ui;overflow-wrap:anywhere}
  #trace-info small{display:block;color:#cbdeec;margin-top:3px}
  #trace-info button{min-height:36px;background:none;color:#ffdfa1;font:inherit;border:0;cursor:pointer;padding:0}
  #trace-info button:last-child{position:absolute;right:0;top:0;width:36px}
  #trace-info b{display:block;padding-right:20px}
  .trace-hit{position:fixed;left:0;top:0;width:44px;height:44px;z-index:1;cursor:pointer;background:none;border:0;border-radius:50%;touch-action:manipulation}
  .trace-hit:focus-visible{outline:1px solid white}
  body:is(.cs-open,.popping) :is(.trace-hit,#trace-info){display:none}
  `
  document.head.append(style)
  const info=document.createElement('div')
  info.id='trace-info'
  info.hidden=true
  info.innerHTML='<b></b><small></small><button>Play preview</button><button aria-label="Close song">×</button>'
  const [title,meta,play,close]=info.children
  document.body.append(info)
  let active,pinned,delay,items=[],previous=-1
  const hide=()=>{active=null;pinned=false;info.hidden=true}
  const show=(p,pin)=>{
    clearTimeout(delay)
    if(pinned&&!pin)return
    const s=p.song
    active=p;pinned=pin
    title.textContent=s.title
    meta.textContent=[s.artist,s.from&&'From '+s.from].filter(Boolean).join(' · ')
    play.hidden=!s.preview
    play.onclick=()=>{window.playTrace(s);hide()}
    info.hidden=false
    info.setAttribute('role','group')
    info.setAttribute('aria-label',s.title)
    info.style.left=clamp(p.x-info.offsetWidth/2,10,innerWidth-info.offsetWidth-10)+'px'
    info.style.top=(p.y>info.offsetHeight+43?p.y-info.offsetHeight-20:p.y+20)+'px'
  }
  const leave=()=>{if(!pinned)delay=setTimeout(hide,320)}
  info.onfocusin=()=>clearTimeout(delay)
  info.onfocusout=e=>{if(!info.contains(e.relatedTarget)&&e.relatedTarget!==active?.button)hide()}
  info.onpointerenter=()=>clearTimeout(delay)
  info.onpointerleave=leave
  const dismiss=()=>{if(pinned&&info.contains(document.activeElement))active?.button.focus({preventScroll:true});hide()}
  close.onclick=dismiss
  addEventListener('keydown',e=>{if(e.key==='Escape'&&active){e.stopPropagation();dismiss()}},true)
  addEventListener('pointerdown',e=>{if(!e.target.closest('#trace-info,.trace-hit'))hide()})
  addEventListener('resize',hide)
  return (f,draw)=>{
    const {songs,w,h,dt}=f
    if(previous!==songs.length||items[0]?.song!==songs[0]){
      const old=new Map(items.map(p=>[p.song,p]))
      items=songs.map((song,i)=>{
        if(old.has(song))return old.get(song)
        const r=random([song.title,song.artist,song.from,song.id].join('/'))
        const button=document.createElement('button')
        button.className='trace-hit'
        button.setAttribute('aria-label',[tree?'Light':'Snowflake',song.title,song.artist,song.from].filter(Boolean).join(', '))
        const p={song,button,phase:r()*6.28,z:r(),birth:previous>0?1:0,focus:0,...make(r,i,songs.length)}
        button.onpointerenter=e=>{if(e.pointerType==='mouse')show(p,false)}
        button.onpointerleave=leave
        button.onclick=e=>{e.stopPropagation();show(p,true);if(!e.detail)(play.hidden?close:play).focus()}
        button.onfocus=()=>{if(button.matches(':focus-visible'))show(p,false)}
        button.onblur=e=>{if(!info.contains(e.relatedTarget))leave()}
        document.body.insertBefore(button,info)
        return p
      })
      for(const p of old.values())if(!songs.includes(p.song))p.button.remove()
      previous=songs.length
    }
    const track=window.traceTrack?.()
    const rect=document.querySelector('#statement').getBoundingClientRect()
    for(let i=0;i<items.length;i++){
      const p=items[i]
      p.birth=Math.max(0,p.birth-dt*.24)
      p.focus+=((active===p?1:0)-p.focus)*(1-Math.exp(-dt*10))
      p.live=!!track&&p.song.preview===track.preview&&!!track.preview&&f.playing
      draw(p,i,items.length,active===p,rect)
      const left=p.x-22,top=p.y-22
      p.button.style.transform='translate3d('+left+'px,'+top+'px,0)'
      p.button.style.visibility=left<-36||top<17||left>w-8||top>h-92?'hidden':'visible'
    }
  }
}
