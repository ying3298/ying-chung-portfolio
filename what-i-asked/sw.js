/* Serves the locked concept sites. Files are decrypted here, only after the right password opened the page. */
const HOURS=12,DB='house-special';let S=null;
const db=()=>new Promise((y,n)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore('s');r.onsuccess=()=>y(r.result);r.onerror=()=>n(r.error)});
const put=async v=>{const d=await db();return new Promise((y,n)=>{const t=d.transaction('s','readwrite');t.objectStore('s').put(v,'s');t.oncomplete=y;t.onerror=()=>n(t.error)})};
const get=async()=>{if(!S){const d=await db();S=await new Promise(y=>{const r=d.transaction('s').objectStore('s').get('s');r.onsuccess=()=>y(r.result||null);r.onerror=()=>y(null)})}return S&&Date.now()-S.t<HOURS*36e5?S:null};
oninstall=()=>skipWaiting();onactivate=e=>e.waitUntil(clients.claim());
onmessage=e=>{const p=e.ports[0];if(!p||!e.data.k)return;S={k:e.data.k,m:e.data.m,t:Date.now()};e.waitUntil(put(S).then(()=>p.postMessage('ok'),()=>p.postMessage('ok')))};
const no=(c,t)=>new Response(t,{status:c,headers:{'content-type':'text/plain'}});
onfetch=e=>{const u=new URL(e.request.url),r=new URL('play/',registration.scope).pathname;if(u.origin===location.origin&&u.pathname.startsWith(r))e.respondWith(serve(decodeURIComponent(u.pathname.slice(r.length)),e.request))};
async function serve(p,q){const s=await get();if(!s)return no(403,'Open the case study with the password first.');if(!p||p.endsWith('/'))p+='index.html';const f=s.m[p];if(!f)return no(404,'Not found');
const a=await fetch(new URL('v/'+f[0],registration.scope));if(!a.ok)return no(502,'Could not load');const b=new Uint8Array(await a.arrayBuffer());
const d=await crypto.subtle.decrypt({name:'AES-GCM',iv:b.subarray(0,12)},s.k,b.subarray(12)),h={'content-type':f[1],'accept-ranges':'bytes','cache-control':'no-store','x-robots-tag':'noindex'};
const g=/bytes=(\d*)-(\d*)/.exec(q.headers.get('range')||'');if(!g||(!g[1]&&!g[2]))return new Response(d,{headers:h});
const n=d.byteLength,x=g[1]?+g[1]:Math.max(0,n-g[2]),y=g[1]&&g[2]?Math.min(+g[2],n-1):n-1;if(x>=n)return new Response(null,{status:416,headers:{'content-range':`bytes */${n}`}});
return new Response(d.slice(x,y+1),{status:206,headers:{...h,'content-range':`bytes ${x}-${y}/${n}`}})}
