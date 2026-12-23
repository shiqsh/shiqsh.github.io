const revision="5039d6ef985b";
const assets=["./index.html","./restaurants.json","./app.js?v=5039d6ef985b","./app.css?v=5039d6ef985b","./fonts/SmileySans-Oblique.ttf.woff2"];
// The build provides revision and assets. Install a complete shell before switching.
const version='sqs-map-'+revision
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const cache=await caches.open(version)
  await Promise.all(assets.map(async path=>{
    const url=path==='./index.html' ? path+'?v='+revision : path
    const response=await fetch(url,{cache:'reload'})
    if(!response.ok)throw Error('Missing '+path)
    await cache.put(path,response)
  }))
  await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  await self.clients.claim()
  for(const client of await self.clients.matchAll({type:'window'})) {
    client.postMessage({type:'sqs-map-ready',revision})
  }
  for(const name of await caches.keys())if(name.startsWith('sqs-map-')&&name!==version)await caches.delete(name)
})()))

self.addEventListener('fetch',event=>{
  const r=event.request, scope=self.registration.scope
  if(r.method!=='GET'||!r.url.startsWith(scope))return
  const rel=r.url.slice(scope.length).split('?')[0]
  const page=rel===''||rel==='index.html'
  const data=rel==='restaurants.json'
  if(!page&&!data&&!['app.js','app.css'].includes(rel)&&!/^(base|food|fonts)\//.test(rel))return
  event.respondWith((async()=>{
    const cache=await caches.open(version)
    // Never store a visitor's city or search term. Only JS/CSS need the exact version query.
    const key=page?'./index.html':data?'./restaurants.json':r
    const cached=await cache.match(key)
    if(cached&&!page&&!data)return cached
    const controller=new AbortController()
    const timer=cached?setTimeout(()=>controller.abort(),2500):undefined
    try {
      const fresh=await fetch(page?key:r,{cache:page||data?'no-cache':r.cache,signal:controller.signal})
      if(!fresh.ok)return cached||fresh
      // A newer HTML shell belongs with its own assets; leave this install's
      // offline fallback intact until the new worker has them all.
      if(!page)await cache.put(key,fresh.clone()).catch(()=>{})
      return fresh
    } catch { return cached||Response.error() }
    finally { clearTimeout(timer) }
  })())
})
