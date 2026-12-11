// Zapis danych: w przeglądarce (localStorage) i w pliku data-ksiazki/ksiazka.json na komputerze.
// Plik jest ważniejszy: przy starcie jego zawartość nadpisuje dane przeglądarki.
// Z książki może korzystać kilka urządzeń naraz, więc wysyłamy tylko to, co się zmieniło.
const KEYS = ['zakupy', 'usuniete', 'kategorie', 'kategoriePrzepisow', 'podkategorie', 'przypisania', 'przepisy', 'produkty']
const CHECK_MS = 5000

// Wersja na GitHub Pages: przepisy tylko do czytania, zapisuje się jedynie lista zakupów (w telefonie).
export const READ_ONLY = import.meta.env.MODE === 'strona'
let published = {}
let publishedText = ''

export function load(key, fallback) {
  if (READ_ONLY && key !== 'zakupy') return published[key] ?? fallback
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback } catch { return fallback }
}

let version = null // wersja pliku, którą pokazuje ta karta
let stale = false // ktoś inny zmienił plik
let queue = Promise.resolve()

const isPlain = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)
const differs = (a, b) => JSON.stringify(a) !== JSON.stringify(b)

function changesOnly(key, old, value) {
  if (key === 'przepisy' && Array.isArray(old)) return value.filter((r) => differs(r, old.find((o) => o.id === r.id)))
  if (!isPlain(old) || !isPlain(value)) return value
  const patch = {}
  for (const k of Object.keys(value)) if (differs(value[k], old[k])) patch[k] = value[k]
  for (const k of Object.keys(old)) if (!(k in value)) patch[k] = null // null = usuń
  return patch
}

function push(patch) {
  queue = queue.then(async () => {
    const res = await fetch('/api/dane', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(patch),
    })
    if (!res.ok) throw new Error(res.status)
    const { before, after } = await res.json()
    if (version !== null && before !== version) stale = true
    version = after
  }).catch(() => window.dispatchEvent(new Event('blad-zapisu')))
}

export function save(key, value) {
  if (READ_ONLY && key !== 'zakupy') return
  const json = JSON.stringify(value)
  const oldJson = localStorage.getItem(key)
  if (oldJson === json) return
  localStorage.setItem(key, json)
  if (!READ_ONLY) push({ [key]: changesOnly(key, oldJson === null ? null : JSON.parse(oldJson), value) })
}

// Wczytuje książkę od nowa, gdy zmieniła się na innym urządzeniu. Nie przerywa pisania w formularzu.
function check() {
  if (document.visibilityState !== 'visible' || /^#\/(dodaj|edytuj)/.test(window.location.hash)) return
  queue = queue.then(async () => {
    const res = await fetch('/api/dane', { cache: 'no-store' })
    if (!res.ok) return
    if (stale || res.headers.get('X-Wersja') !== version) window.location.reload()
  }).catch(() => {}) // komputer wyłączony: spróbujemy później
}

async function initReadOnly() {
  const read = async () => {
    const res = await fetch('./ksiazka.json', { cache: 'no-cache' })
    if (!res.ok) throw new Error(`Nie można wczytać przepisów (${res.status})`)
    return res.text()
  }
  publishedText = await read()
  published = JSON.parse(publishedText)
  navigator.serviceWorker?.register('./sw.js').catch(console.error)
  document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState !== 'visible') return
    try { if (await read() !== publishedText) window.location.reload() } catch { /* brak internetu */ }
  })
}

export async function initStorage() {
  if (READ_ONLY) return initReadOnly()
  const res = await fetch('/api/dane', { cache: 'no-store' })
  if (!res.ok) throw new Error(`Nie można wczytać danych (${res.status})`)
  version = res.headers.get('X-Wersja')
  const file = await res.json()
  for (const key of KEYS) {
    if (key in file) localStorage.setItem(key, JSON.stringify(file[key]))
    else localStorage.removeItem(key)
  }
  setInterval(check, CHECK_MS)
  document.addEventListener('visibilitychange', check)
}
