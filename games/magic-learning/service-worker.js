// Cache only this app's versioned, fully local shell. Existing tabs retain their version
// until they close; no forced reload or progress loss in the middle of an activity.
const PREFIX='gameroom-magic-learning-';
const CACHE=PREFIX+'v15.4';
const FILES=['./','./index.html','./style.css','./data.js','./games.js','./profiles.js','./worlds.js','./app.js','./manifest.webmanifest','./assets/magic.webp','./assets/adventure.webp','./assets/dancing-script.ttf','./assets/nunito-regular.woff','./assets/nunito-bold.woff','./assets/icon-192.png','./assets/icon-512.png'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES.map(file=>new Request(file,{cache:"reload"}))))));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url),scope=new URL(self.registration.scope);
 if(event.request.method!=='GET'||url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname))return;
 const relative='./'+url.pathname.slice(scope.pathname.length);
 if(event.request.mode==='navigate'){
  if(relative!=='./'&&relative!=='./index.html')return;
  event.respondWith(caches.open(CACHE).then(cache=>cache.match('./index.html')).then(hit=>hit||fetch(event.request)));return
 }
 if(!FILES.includes(relative))return;
 event.respondWith(caches.open(CACHE).then(cache=>cache.match(relative)).then(hit=>hit||fetch(event.request)));
});
