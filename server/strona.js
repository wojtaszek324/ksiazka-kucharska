// Budowanie wersji na GitHub Pages (`npm run strona`): tylko do czytania, działa bez internetu.
import { randomUUID } from 'node:crypto'
import { readData } from './data.js'

const PUBLIC_FILES = ['index.html', 'ikona.png', 'ikona.svg', 'manifest.webmanifest']

// Na stronę trafiają przepisy i kategorie, bez listy zakupów i bez usuniętych przepisów.
function publicData() {
  const { zakupy, ...data } = readData()
  const deleted = data.usuniete ?? []
  return { ...data, przepisy: (data.przepisy ?? []).filter((r) => !deleted.includes(r.id)) }
}

const serviceWorker = (files) => `// Plik tworzony automatycznie: pamięta książkę w telefonie, żeby działała bez internetu.
const CACHE = 'ksiazka-${randomUUID()}'
const FILES = ${JSON.stringify(files)}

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
`

export const readOnlySite = () => ({
  name: 'ksiazka-strona',
  apply: 'build',
  generateBundle(_, bundle) {
    const files = [...new Set([...PUBLIC_FILES, ...Object.keys(bundle), 'ksiazka.json'])]
    this.emitFile({ type: 'asset', fileName: 'ksiazka.json', source: JSON.stringify(publicData()) })
    this.emitFile({ type: 'asset', fileName: 'sw.js', source: serviceWorker(files) })
  },
})
