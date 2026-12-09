const CACHE='my-mystery-shell-4.1.0';
const shell=[
  './','./index.html','./style.css','./app.mjs','./api.mjs','./views.mjs','./documents.mjs','./solo.mjs','./audio.mjs','./audio-session.mjs','./config.mjs','./anleitung.mjs','./fallbibliothek.mjs',
  './manifest.webmanifest','./Spielanleitung.pdf','./assets/mark.png','./assets/icon-192.png','./assets/icon-512.png','./assets/maskable.png',
  ...["snow-40","testament-40","luxus-40","maske-40","nordlicht-40","hochzeit-40","nebel-40","bord-40","zimmer307-40","abfahrt-35","mallorca-35","kunst-35"].map(id=>'./assets/cases/'+id+'/titel.webp'),
  './assets/weissgrat.webp','./assets/ermittlung.webp','./assets/dinner.webp','./assets/cormorant.woff2','./assets/cormorant-italic.woff2','./assets/dm-sans.woff2','./assets/qrcode.mjs',
  ...Array.from({length:20},(_,i)=>'./assets/p'+String(i+1).padStart(2,'0')+'.webp')
];
const scope=new URL(self.registration.scope);
const allowed=new Set(shell.map(path=>new URL(path,scope).href));
const caseArt=/^assets\/cases\/[a-z0-9-]+\/(?:titel|szene|beleg-[1-3]|p(?:0[1-9]|1\d|2[0-5]))\.webp$/;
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
  const publicArt=url.origin===scope.origin&&url.pathname.startsWith(scope.pathname)&&caseArt.test(url.pathname.slice(scope.pathname.length));
  const publicScore=url.origin===scope.origin&&url.pathname.startsWith(scope.pathname)&&
    /^assets\/music\/(snow|testament|luxus|maske|nordlicht|hochzeit|abfahrt|mallorca|nebel|bord|zimmer307|kunst)\.mp3$/.test(url.pathname.slice(scope.pathname.length));
  if(!allowed.has(key)&&!publicArt&&!publicScore) return;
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
