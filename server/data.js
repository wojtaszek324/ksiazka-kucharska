// Odczyt i zapis pliku z danymi książki. Używa go serwer aplikacji i skrypt dodaj-przepis.
import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'

export { KEYS, mergeData } from '../src/shared/dane.js'
import { dataText } from '../src/shared/dane.js'
export const FILE = path.join(import.meta.dirname, '..', 'data-ksiazki', 'ksiazka.json')

const readText = () => (fs.existsSync(FILE) ? fs.readFileSync(FILE, 'utf8') : '')

export function readData() {
  const text = readText()
  return text ? JSON.parse(text) : {}
}

export function writeData(data) {
  fs.mkdirSync(path.dirname(FILE), { recursive: true })
  if (fs.existsSync(FILE)) fs.copyFileSync(FILE, `${FILE}.kopia`)
  const text = dataText(data)
  fs.writeFileSync(`${FILE}.tmp`, text)
  fs.renameSync(`${FILE}.tmp`, FILE)
}

// Skrót treści pliku. Po nim urządzenia poznają, że książka się zmieniła.
export const dataVersion = () => createHash('sha1').update(readText()).digest('hex')

