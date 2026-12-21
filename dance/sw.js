const course={"version":"314a8f02c590","files":["./","media/tall0-839cd8a96260.webp","media/SkyGarden-ca5a36d258b5.webp","media/bloomSky-23975c59c775.webp","media/classroom-85bf2a4892ff.webp","media/rainSky-8a18bc302087.webp","media/title-dc47c5f67b23.webp","media/windSky-35ba928fb7b9.webp","media/clouds-b6fc582e28ec.webp","media/lilacPaper-1d0eed26669a.webp","media/studio-dbfa9a557aca.webp","media/studioPortrait-eea21e29b4cf.webp","media/tutor-9f13564d2cb7.webp","media/Matinee-a7d57cd3395f.webp","media/tall1-ec5f9c3eeeac.webp","media/floor-991882fb6e94.webp","media/Soiree-7cdeae1a8580.webp","media/tall2-bf865eb43014.webp","media/crescent-b26bd6d7f338.webp","media/rock-8f40707e32a5.webp","media/bush-624776280f2a.webp","media/sakura-819f08e925c7.webp","media/gate-cf0d694bf458.webp","media/melody-76547a65df54.webp","media/award-590847a8e0fe.webp","media/book-808cf6c931c7.webp","media/twig-f0cb0a6ff0ac.webp","media/land0-9ab841bdeb2c.webp","media/frog-6a849934a3e0.webp","media/silk-01b802334116.webp","media/basket-05e6040a48c1.webp","media/butterfly-2f8729c850f8.webp","media/land4-2c39b9678b05.webp","media/diary-de25b7954d86.webp","media/trophy-cca0cbe1ff80.webp","media/mail-125c083f89c3.webp","media/land8-e0273483ced8.webp","media/stop0-48d45ecdace2.webp","media/stop1-83c24c03d3b6.webp","media/stop2-2d9370c0444c.webp","media/stop3-a63bc098cdaa.webp","media/stop4-fe8a803c4e8d.webp","media/stop5-2b15e0be2295.webp","media/animal-rabbit-f80f6bcd754a.webp","media/animal-swan-12308bc30d6f.webp","media/animal-bear-72389ee86953.webp","media/stop6-22cd6b1b6608.webp","media/animal-butterfly-e8534db4e3d9.webp","media/pose3-293306391d10.webp","media/pose2-194f159b0f5a.webp","media/pose0-79fdbcf73ec2.webp","media/pose1-63320db6506c.webp","media/basic-sit-dea1ceb11522.webp","media/basic-frog-4c461b106316.webp","media/basic-leg-a450470eb0a7.webp","media/basic-ankle-ab325b3c8a7a.webp","media/basic-foot-a55e29e4847a.webp","island-eb41972a901d.js"]};
// Only cache the public files of this course. The cache never sees selected local media.
const root=self.registration.scope
const prefix='astravow:course:'+root+':'
const name=prefix+course.version
const files=course.files.map(f=>new URL(f,root).href)
const allowed=new Set(files)
const valid=(url,r)=>r.ok&&!r.redirected&&
  (url===root?(r.headers.get('Content-Type')||'').includes('text/html'):true)

async function cacheLater(){
 const cache=await caches.open(name)
 for(const url of files){
   if(await cache.match(url))continue
   try{
     const r=await fetch(url,{cache:'force-cache',credentials:'omit',priority:'low'})
     if(valid(url,r))await cache.put(url,r)
   }catch{}
 }
}
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 await self.clients.claim()
 try{
   const cache=await caches.open(name)
   const page=await fetch(root,{cache:'no-cache',credentials:'omit',priority:'low'})
   if(!valid(root,page))return
   await cache.put(root,page)
   for(const key of await caches.keys())if(key!==name&&key.startsWith(prefix))await caches.delete(key)
 }catch{}
})()))
let saving=null
self.addEventListener('message',e=>{
 if(e.data!=='save-course')return
 if(!saving)saving=cacheLater().catch(()=>{}).finally(()=>saving=null)
 e.waitUntil(saving)
})
self.addEventListener('fetch',event=>{
 const request=event.request
 if(request.method!=='GET'||request.headers.has('range'))return
 const dest=new URL(request.url)
 if(request.mode==='navigate')dest.search=''
 const url=dest.href===root+'index.html'?root:dest.href
 if(!allowed.has(url))return
 event.respondWith((async()=>{
   let cache,hit
   try{cache=await caches.open(name);hit=await cache.match(url)}catch{}
   if(hit)return hit
   const response=await fetch(request)
   if(cache&&valid(url,response)){
     const copy=response.clone()
     try{event.waitUntil(cache.put(url,copy).catch(()=>{}))}catch{}
   }
   return response
 })())
})
