const course={"version":"4734f7ca19690c08","files":["./","media/tall0-669aed46cd.webp","media/SkyGarden-3e955ddfe6.webp","media/title-9e40405548.webp","media/Matinee-6f313f6c73.webp","media/tall1-af8b88935e.webp","media/Soiree-9101033788.webp","media/tall2-a442feedea.webp","media/floor-ccd089da1c.webp","media/rock-7f14611f59.webp","media/bloomSky-6065ba0aec.webp","media/bush-aba6e46a1b.webp","media/clouds-3b6af530a2.webp","media/gate-ab61f95380.webp","media/sakura-c79e9659f1.webp","media/award-be242b9cfd.webp","media/melody-878ff54cf9.webp","media/crescent-e80a258131.webp","media/stop0-61518a19a1.webp","media/dais-eb1a152261.webp","media/twig-ade1b8f44e.webp","media/stop1-dcd760081b.webp","media/stop2-aa0efa4074.webp","media/stop4-d3a540c402.webp","media/stop5-c4ea4251d1.webp","media/stop3-759d34cd06.webp","media/stop6-460bfe7386.webp","media/stop7-8cc70939e3.webp","media/land0-f392586e27.webp","media/land3-df80b5b156.webp","media/land4-c99ab99621.webp","media/land8-f00af59f51.webp","media/butterfly-6b3b917a1e.webp","media/frog-4e3f9ca4d9.webp","media/basket-c2cbf63f34.webp","media/diary-cb44b996a1.webp","media/pose0-8352823bad.webp","media/mail-f483a72169.webp","media/trophy-f31cac9d2b.webp","media/pose2-9ff904c380.webp","media/pose3-0b809810d7.webp","media/animal-rabbit-3407ac329d.webp","media/pose1-35e92757fb.webp","media/animal-swan-f57e49581c.webp","media/animal-butterfly-be80d9d662.webp","media/animal-bear-b1132f4ed5.webp","media/basic-sit-e3d2db91b5.webp","media/basic-frog-6d92b17ccf.webp","media/basic-ankle-04f595be39.webp","media/basic-leg-bceff5c952.webp","media/basic-foot-983840ec59.webp"]};
// Keep the class available on a repeat visit, including when classroom Wi-Fi drops.
const root = self.registration.scope
const prefix = 'astravow:course:' + root + ':'
const current = prefix + course.version
const resources = new Set(course.files.map(file => new URL(file, root).href))

async function cacheCourse() {
  const store = await caches.open(current)
  const pending = [...resources]
  async function download() {
    while (pending.length) {
      const address = pending.shift()
      for (let attempt=0; attempt<2; ++attempt) {
        try {
          if (await store.match(address)) break
          const response=await fetch(address, {
            cache: address===root?'no-cache':'force-cache',
            credentials:'omit',priority:'low',signal:typeof AbortSignal.timeout === "function" ? AbortSignal.timeout(25000) : undefined
          })
          if (response.ok && !response.redirected) {
            await store.put(address,response)
            break
          }
        } catch {}
      }
    }
  }
  await Promise.all([download(),download(),download()])
  // Keep the previous worker alive when the connection dropped during an update.
  if (!(await store.match(root)) || (self.registration.active && (await store.keys()).length < resources.size))
    throw Error('Download incomplete')
}
self.addEventListener('install', e => e.waitUntil(cacheCourse()))
self.addEventListener('activate', e => e.waitUntil((async () => {
  for(const key of await caches.keys()){
    if (key.startsWith(prefix) && key !== current) await caches.delete(key)
  }
  await self.clients.claim()
})()))
self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET' || request.headers.has('range')) return
  const target = new URL(request.url)
  if (request.mode === 'navigate') target.search = ''
  const address = target.href === root+'index.html' ? root : target.href
  if (!resources.has(address)) return
  event.respondWith((async () => {
    const store = await caches.open(current)
    const existing = await store.match(address)
    if (existing) return existing
    const response = await fetch(request)
    if (response.ok && !response.redirected) {
      try { await store.put(address,response.clone()) } catch {}
    }
    return response
  })())
})
