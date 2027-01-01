const CACHE='atelier-10',publicFiles=['/','/style.css?v=gallery10','/app.mjs?v=gallery10','/shared.mjs?v=gallery10','/locale.mjs?v=gallery10','/journey.mjs?v=gallery10','/journey.css?v=gallery10','/sponsorship.mjs?v=gallery10','/icon.svg','/icon192.png','/icon512.png','/app.webmanifest','/spotlight.json',...['friends','paint','salon','pups','kittens','room','animals','house',...['noir','dune','silk','palm','orchid','hearth','spring','moor','ink','river','pair','window'].map(k=>k+'-sm')].map(f=>'/assets/'+f+'.webp')]
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(publicFiles)).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('atelier-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url)
 if(u.origin!==location.origin||e.request.method!=='GET'||!(publicFiles.includes(u.pathname+u.search)||u.pathname==='/'||/^\/assets\/[a-z0-9]+\.webp$/.test(u.pathname)))return
 if(u.search==='?v=gallery10'&&publicFiles.includes(u.pathname+u.search)){e.respondWith(caches.match(e.request).then(hit=>hit||fetch(e.request)));return}
 if(u.pathname.endsWith('.webp')){
  e.respondWith(caches.match(u.pathname).then(hit=>hit||fetch(e.request).then(async r=>{if(r.ok){try{await (await caches.open(CACHE)).put(u.pathname,r.clone())}catch{}}return r}).catch(()=>caches.match(u.pathname.replace('.webp','-sm.webp')))))
 }else e.respondWith(fetch(e.request).catch(()=>caches.match(u.pathname==='/'?'/':u.pathname+u.search)))
})
