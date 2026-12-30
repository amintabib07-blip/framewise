// Cache only application assets in this project's scope. Never cache photographs or requests outside this directory.
const prefix='framewise-'+self.registration.scope+'-',version=prefix+'13';
const urls=['./','index.html','style.css','positano.jpg','ui.js','vision.js','poses.js','film.js','advice.js','level.js','camera.js','reframe.js','studio.js','raw.js','app.js','icon.svg','icon-192.png','icon-512.png','dm-400Regular.woff','dm-700Bold.woff','manifest.webmanifest'].map(p=>new URL(p,self.registration.scope).href);
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>c.addAll(urls)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(list=>Promise.all(list.filter(k=>k.startsWith(prefix)&&k!==version).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!urls.includes(e.request.url))return;
 e.respondWith(fetch(e.request).then(async res=>{
   if(res.ok&&!res.redirected){let clone=res.clone();try{await (await caches.open(version)).put(e.request,clone)}catch{}}
   return res
 }).catch(()=>caches.open(version).then(c=>c.match(e.request))))
});
