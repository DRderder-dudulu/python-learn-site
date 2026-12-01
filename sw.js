importScripts('offline-manifest.js');
const ROOT = self.registration.scope;
const PREFIX = 'python-learn-site:' + new URL(ROOT).pathname + ':';
const CACHE = PREFIX + self.OFFLINE_VERSION;
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(self.OFFLINE_FILES.map(file => new Request(new URL(file, ROOT), {cache:'reload'})));
    await cache.put(new URL('__offline_ready__', ROOT), new Response('ready'));
    // An existing release stays active until the learner applies the update
    // or closes its tabs. HTML and versioned assets must change together.
  })());
});
self.addEventListener('activate', event => event.waitUntil((async () => {
  const clients = await self.clients.matchAll({type:'window',includeUncontrolled:true});
  const openTabs = clients.filter(client => client.url.startsWith(ROOT));
  // Applying in one tab must not invalidate older Worker URLs in other tabs.
  // With all old tabs closed, an ordinary activation can reclaim old caches.
  if(!openTabs.length) for (const key of await caches.keys()) if(key.startsWith(PREFIX) && key!==CACHE) await caches.delete(key);
  await self.clients.claim();
  for (const client of await self.clients.matchAll()) client.postMessage({type:'OFFLINE_READY'});
})()));
self.addEventListener('message', event => {
  if(event.data?.type==='APPLY_UPDATE') event.waitUntil(self.skipWaiting());
  if(event.data?.type==='CHECK_OFFLINE') event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    if(await cache.match(new URL('__offline_ready__',ROOT))) event.source?.postMessage({type:'OFFLINE_READY'});
  })());
});
self.addEventListener('fetch', event => {
  const request=event.request,url=new URL(request.url);
  if(request.method!=='GET' || url.origin!==new URL(ROOT).origin || !url.href.startsWith(ROOT))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    if(request.mode==='navigate'){
      const shell=await cache.match(new URL('index.html',ROOT));
      return shell || fetch(request);
    }
    const hit=await cache.match(request);if(hit)return hit;
    for(const key of await caches.keys()){
      if(key!==CACHE && key.startsWith(PREFIX)){
        const previous=await (await caches.open(key)).match(request);if(previous)return previous;
      }
    }
    return fetch(request);
  })());
});
