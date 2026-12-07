const CACHE='my-mystery-shell-2.0.0';
const caseIds=['testament','luxus','maske','nordlicht','hochzeit'];
const shell=[
  './','./index.html','./style.css','./app.mjs','./api.mjs','./views.mjs','./audio.mjs','./config.mjs','./anleitung.mjs','./fallbibliothek.mjs',
  './manifest.webmanifest','./Spielanleitung.pdf','./assets/mark.png','./assets/icon-192.png','./assets/icon-512.png','./assets/maskable.png',
  ...caseIds.map(id=>'./assets/cases/'+id+'/titel.webp'),
  './assets/weissgrat.webp','./assets/ermittlung.webp','./assets/dinner.webp','./assets/cormorant.woff2','./assets/cormorant-italic.woff2','./assets/dm-sans.woff2','./assets/qrcode.mjs',
  ...Array.from({length:20},(_,i)=>'./assets/p'+String(i+1).padStart(2,'0')+'.webp')
];
const caseArt=caseIds.flatMap(id=>['szene',...Array.from({length:24},(_,i)=>'p'+String(i+1).padStart(2,'0'))].map(name=>'./assets/cases/'+id+'/'+name+'.webp'));
const allowed=new Set([...shell,...caseArt].map(path=>new URL(path,self.registration.scope).href));
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(shell))));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(key=>key.startsWith('my-mystery-shell-')&&key!==CACHE).map(key=>caches.delete(key)));
  await self.clients.claim();
})()));
self.addEventListener('message',event=>{if(event.data==='activate') self.skipWaiting();});
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET') return;
  const url=new URL(event.request.url);
  const key=url.origin+url.pathname;
  if(!allowed.has(key)) return;
  if(event.request.mode==='navigate') {
    event.respondWith(fetch(event.request).catch(()=>caches.match('./index.html')));
    return;
  }
  event.respondWith(caches.match(key).then(async hit=>{
    if(hit) return hit;
    const response=await fetch(event.request);
    if(response.ok) {
      const cache=await caches.open(CACHE);
      await cache.put(key,response.clone()).catch(()=>{});
    }
    return response;
  }));
});
