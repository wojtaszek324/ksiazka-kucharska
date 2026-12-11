// Zapis danych książki. Dwa tryby:
// – laptop (`npm run dev`): localStorage + plik data-ksiazki/ksiazka.json przez serwer aplikacji,
// – strona na GitHub Pages: dane z repozytorium; zmiany zapisuje GitHub API, jeśli podano klucz.
// Lista zakupów na stronie zostaje tylko w tym urządzeniu.
import { KEYS, isPlain } from './shared/dane.js'
import { commitPatch, getToken, readDataFile } from './github.js'

const CHECK_MS = 5000
export const STATIC = import.meta.env.MODE === 'strona'
export const CAN_EDIT = !STATIC || !!getToken()
// Bez włączonej edycji ulubione zostają tylko w tym urządzeniu, tak jak lista zakupów.
const LOCAL_ONLY = CAN_EDIT ? ['zakupy'] : ['zakupy', 'ulubione']

let memory = {} // dane strony (tryb GitHub Pages)
let knownText = '' // ostatnio wczytana wersja danych
let version = null
let stale = false
let queue = Promise.resolve()
const fail = (message) => window.dispatchEvent(new CustomEvent('blad-zapisu', { detail: message }))
const fromMemory = (key) => STATIC && !LOCAL_ONLY.includes(key)

export function load(key, fallback) {
  if (fromMemory(key)) return memory[key] ?? fallback
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback } catch { return fallback }
}

const differs = (a, b) => JSON.stringify(a) !== JSON.stringify(b)

function changesOnly(key, old, value) {
  if (key === 'przepisy' && Array.isArray(old)) return value.filter((r) => differs(r, old.find((o) => o.id === r.id)))
  if (!isPlain(old) || !isPlain(value)) return value
  const patch = {}
  for (const k of Object.keys(value)) if (differs(value[k], old[k])) patch[k] = value[k]
  for (const k of Object.keys(old)) if (!(k in value)) patch[k] = null // null = usuń
  return patch
}

// Laptop: zmiany od razu do serwera aplikacji.
function pushToServer(patch) {
  queue = queue.then(async () => {
    const res = await fetch('/api/dane', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(patch),
    })
    if (!res.ok) throw new Error(res.status)
    const { before, after } = await res.json()
    if (version !== null && before !== version) stale = true
    version = after
  }).catch(() => fail('Nie udało się zapisać zmian w pliku. Sprawdź, czy aplikacja jest uruchomiona, i odśwież stronę.'))
}

// Strona: zmiany z jednej chwili zbieramy i zapisujemy jednym commitem.
let pending = {}
let timer = null
let saving = 0
function pushToGitHub(key, patch) {
  if (key === 'przepisy') pending.przepisy = [...(pending.przepisy ?? []).filter((r) => !patch.some((p) => p.id === r.id)), ...patch]
  else if (isPlain(patch) && isPlain(pending[key])) pending[key] = { ...pending[key], ...patch }
  else pending[key] = patch
  clearTimeout(timer)
  timer = setTimeout(() => {
    const batch = pending
    pending = {}
    saving++
    queue = queue.then(async () => {
      const data = await commitPatch(batch, 'Zmiana w książce (ze strony)')
      knownText = JSON.stringify(data, null, 2)
    }).catch((e) => fail(`Nie zapisano zmiany: ${e.message}`)).finally(() => { saving-- })
  }, 800)
}

export function save(key, value) {
  if (fromMemory(key)) {
    if (!CAN_EDIT || !differs(memory[key], value)) return
    const old = memory[key]
    memory[key] = value
    pushToGitHub(key, changesOnly(key, old ?? null, value))
    return
  }
  const json = JSON.stringify(value)
  const oldJson = localStorage.getItem(key)
  if (oldJson === json) return
  localStorage.setItem(key, json)
  if (!STATIC) pushToServer({ [key]: changesOnly(key, oldJson === null ? null : JSON.parse(oldJson), value) })
}

export const hasUnsaved = () => saving > 0 || Object.keys(pending).length > 0

const editing = () => /^#\/(dodaj|edytuj)/.test(window.location.hash)

// Laptop: wczytuje książkę od nowa, gdy zmieniła się na innym urządzeniu.
function checkServer() {
  if (document.visibilityState !== 'visible' || editing()) return
  queue = queue.then(async () => {
    const res = await fetch('/api/dane', { cache: 'no-store' })
    if (!res.ok) return
    if (stale || res.headers.get('X-Wersja') !== version) window.location.reload()
  }).catch(() => {}) // komputer wyłączony: spróbujemy później
}

// Strona: z kluczem czytamy prosto z repozytorium (od razu najnowsze), bez klucza – opublikowany plik.
async function readSite() {
  if (getToken()) {
    try { return await readDataFile() } catch (e) {
      if (e.status) fail(`${e.message} Edycja jest wyłączona do czasu poprawienia klucza.`)
    }
  }
  const res = await fetch('./ksiazka.json', { cache: 'no-cache' })
  if (!res.ok) throw new Error(`Nie można wczytać przepisów (${res.status})`)
  return res.text()
}

async function initSite() {
  knownText = await readSite()
  const { zakupy, ...data } = JSON.parse(knownText)
  memory = data
  navigator.serviceWorker?.register('./sw.js').catch(console.error)
  document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState !== 'visible' || editing() || hasUnsaved()) return
    try { if (await readSite() !== knownText) window.location.reload() } catch { /* brak internetu */ }
  })
  window.addEventListener('beforeunload', (e) => { if (hasUnsaved()) e.preventDefault() })
}

export async function initStorage() {
  if (STATIC) return initSite()
  const res = await fetch('/api/dane', { cache: 'no-store' })
  if (!res.ok) throw new Error(`Nie można wczytać danych (${res.status})`)
  version = res.headers.get('X-Wersja')
  const file = await res.json()
  for (const key of KEYS) {
    if (key in file) localStorage.setItem(key, JSON.stringify(file[key]))
    else localStorage.removeItem(key)
  }
  setInterval(checkServer, CHECK_MS)
  document.addEventListener('visibilitychange', checkServer)
}
