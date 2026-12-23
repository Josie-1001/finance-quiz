'use strict';
const prefix = 'finance-quiz-';
const name = prefix + '344cbc95cfa36c13';
const base = self.registration.scope;
const pages = ['./', './short-answers.pdf', './manifest.webmanifest', './app-192.png', './app-512.png', './touch-icon.png'].map(file => new URL(file,base).href);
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
// Some mobile PDF readers request one byte range at a time.
async function pdfPart(stored,range){
  const hit=/^bytes=(\d*)-(\d*)$/.exec(range);
  if(!hit||(!hit[1]&&!hit[2]))return stored;
  const bytes=await stored.arrayBuffer(), length=bytes.byteLength;
  const start=hit[1]? Number(hit[1]):Math.max(0,length-Number(hit[2]));
  const end=hit[1]&&hit[2]?Math.min(Number(hit[2]),length-1):length-1;
  if(start>end||start>=length) return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+length}});
  return new Response(bytes.slice(start,end+1),{status:206,
    headers:{'Content-Type':'application/pdf','Accept-Ranges':'bytes','Content-Length':String(end-start+1),'Content-Range':'bytes '+start+'-'+end+'/'+length}});
}
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET')return;
  const u=new URL(req.url);
  u.hash='';u.search='';
  const address=u.href===base+'index.html'?base:u.href;
  if(!pages.includes(address))return;
  event.respondWith((async()=>{
    let cached;
    try{ cached=await (await caches.open(name)).match(address) }catch(_){}
    if(!cached)return fetch(req);
    const range=req.headers.get('Range');
    if(address===pages[1]&&range)return pdfPart(cached,range);
    return cached;
  })());
});
