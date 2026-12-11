// Plik tworzony automatycznie: pamięta książkę w telefonie, żeby działała bez internetu.
const CACHE = 'ksiazka-40008cb9-a51e-4102-8f99-7be25b83ab49'
const FILES = ["index.html","ikona.png","ikona.svg","manifest.webmanifest","assets/index-BS07xznE.js","assets/figtree-latin-ext-wght-normal-DCwSJGxG.woff2","assets/figtree-latin-wght-normal-D_ZTVpCC.woff2","assets/index-Dgf1kBDu.css","assets/literata-cyrillic-ext-wght-normal-CGKlZYBf.woff2","assets/literata-cyrillic-wght-normal-DLqwHbi6.woff2","assets/literata-greek-ext-wght-normal-e3e57Shi.woff2","assets/literata-greek-wght-normal-CO1l-giJ.woff2","assets/literata-latin-ext-wght-normal-BnEbWgdZ.woff2","assets/literata-latin-wght-normal-DLxlUchJ.woff2","assets/literata-vietnamese-wght-normal-LcSrhZ7T.woff2","ksiazka.json"]

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()))
})
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((all) => Promise.all(all.filter((k) => k.startsWith('ksiazka-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()))
})

// Najpierw internet (najwyżej 4 s), potem zapamiętana kopia.
async function fresh(request, file) {
  const cache = await caches.open(CACHE)
  try {
    const res = await fetch(request, { signal: AbortSignal.timeout(4000) })
    if (!res.ok) throw new Error(res.status)
    await cache.put(file, res.clone())
    return res
  } catch {
    return (await cache.match(file, { ignoreVary: true })) || Response.error()
  }
}

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || !url.href.startsWith(self.registration.scope)) return
  if (e.request.mode === 'navigate') e.respondWith(fresh(e.request.url, 'index.html'))
  else if (url.pathname.endsWith('/ksiazka.json')) e.respondWith(fresh(e.request, 'ksiazka.json'))
  else e.respondWith(caches.match(e.request, { ignoreVary: true }).then((hit) => hit || fetch(e.request)))
})
