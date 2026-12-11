// Odczyt i zapis pliku z danymi książki. Używa go serwer aplikacji i skrypt dodaj-przepis.
import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'

export const KEYS = ['zakupy', 'usuniete', 'kategorie', 'kategoriePrzepisow', 'podkategorie', 'przypisania', 'przepisy', 'produkty']
export const FILE = path.join(import.meta.dirname, '..', 'data-ksiazki', 'ksiazka.json')

const readText = () => (fs.existsSync(FILE) ? fs.readFileSync(FILE, 'utf8') : '')

export function readData() {
  const text = readText()
  return text ? JSON.parse(text) : {}
}

export function writeData(data) {
  fs.mkdirSync(path.dirname(FILE), { recursive: true })
  if (fs.existsSync(FILE)) fs.copyFileSync(FILE, `${FILE}.kopia`)
  const text = JSON.stringify(data, null, 2)
  fs.writeFileSync(`${FILE}.tmp`, text)
  fs.renameSync(`${FILE}.tmp`, FILE)
}

// Skrót treści pliku. Po nim urządzenia poznają, że książka się zmieniła.
export const dataVersion = () => createHash('sha1').update(readText()).digest('hex')

const isPlain = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)

// Dopisuje zmiany z jednego urządzenia, nie ruszając tego, co zapisały inne.
export function mergeData(data, patch) {
  const next = { ...data }
  for (const key of KEYS.filter((k) => k in patch)) {
    const value = patch[key]
    if (key === 'przepisy') {
      const old = data.przepisy ?? []
      next.przepisy = [...old.map((r) => value.find((v) => v.id === r.id) ?? r), ...value.filter((v) => !old.some((r) => r.id === v.id))]
    } else if (isPlain(value)) {
      next[key] = Object.fromEntries(Object.entries({ ...data[key], ...value }).filter(([, v]) => v !== null))
    } else next[key] = value
  }
  return next
}
