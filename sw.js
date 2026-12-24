'use strict';
const prefix = 'finance-quiz-';
const name = prefix + '0271cdb9fbb4022c';
const base = self.registration.scope;
const pages = ['./', './short-answers.pdf', './manifest.webmanifest', './app-192.png', './app-512.png', './touch-icon.png', './recite.html', './recite.pdf'].map(file => new URL(file,base).href);
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache = await caches.open(name);
    await cache.addAll(pages.map(url=>new Request(url,{cache:'reload'})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const names=await caches.keys();
    await Promise.all(names.filter(k=>k.startsWith(prefix)&&k!==name).map(k=>caches.delete(k)));
    await self.clients.claim();
  })());
});
// Mobile PDF and audio readers may request one byte range at a time.
async function mediaPart(stored,range,type){
  const hit=/^bytes=(\d*)-(\d*)$/.exec(range);
  if(!hit||(!hit[1]&&!hit[2]))return stored;
  const bytes=await stored.arrayBuffer(), length=bytes.byteLength;
  const start=hit[1]? Number(hit[1]):Math.max(0,length-Number(hit[2]));
  const end=hit[1]&&hit[2]?Math.min(Number(hit[2]),length-1):length-1;
  if(start>end||start>=length) return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+length}});
  return new Response(bytes.slice(start,end+1),{status:206,
    headers:{'Content-Type':type,'Accept-Ranges':'bytes','Content-Length':String(end-start+1),'Content-Range':'bytes '+start+'-'+end+'/'+length}});
}
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET')return;
  const u=new URL(req.url);
  u.hash='';u.search='';
  const address=u.href===base+'index.html'?base:u.href;
  const voice=address.startsWith(base) && /^voice\/(0[1-9]|10)\.mp3$/.test(address.slice(base.length));
  if(!pages.includes(address)&&!voice)return;
  event.respondWith((async()=>{
    let cache,cached;
    try{cache=await caches.open(name);cached=await cache.match(address)}catch(_){}
    if(!cached&&voice){
      // Request only the track the student actually starts.
      try{
        cached=await fetch(address);
        if(cached.status===200&&cache){try{await cache.put(address,cached.clone())}catch(_){}}
      }catch(_){return fetch(req)}
    }
    if(!cached)return fetch(req);
    const range=req.headers.get('Range');
    if(cached.status===200&&range&&(voice||address.endsWith('.pdf')))return mediaPart(cached,range,voice?'audio/mpeg':'application/pdf');
    return cached;
  })());
});
