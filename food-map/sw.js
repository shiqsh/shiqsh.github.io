const version="sqs-map-0be2724601bf";
const assets=["./","./index.html","./restaurants.json","./app.js","./app.css","./fonts/SmileySans-Oblique.ttf.woff2"];
// Cache only files inside this application. Never cache search terms or locations.
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(version)
 await Promise.all(assets.map(async path=>{
   const response=await fetch(path,{cache:'reload'})
   if(!response.ok)throw Error('Missing '+path)
   await cache.put(path,response)
 }))
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const name of await caches.keys())if(name.startsWith('sqs-map-')&&name!==version)await caches.delete(name)
 await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
 const r=event.request, scope=self.registration.scope
 if(r.method!=='GET'||!r.url.startsWith(scope))return
 const rel=r.url.slice(scope.length).split('?')[0]
 if(!['','index.html','app.js','app.css','restaurants.json'].includes(rel)&&!/^((base|food|fonts)\/)/.test(rel))return
 event.respondWith((async()=>{
   const cache=await caches.open(version)
   const cached=await cache.match(r,{ignoreSearch:true})
   if(cached&&rel!=='restaurants.json')return cached
   try{
     const fresh=await fetch(r)
     if(fresh.ok)await cache.put(r,fresh.clone())
     return fresh.ok?fresh:cached||fresh
   }catch{ return cached||Response.error() }
 })())
})
