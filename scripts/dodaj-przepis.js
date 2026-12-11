// Dopisuje przepis do książki:  npm run dodaj -- przepis.json [--zastap]
// Opis formatu pliku jest w AGENTS.md.
import fs from 'node:fs'
import { readData, writeData } from '../server/data.js'
import { recipes as builtIn } from '../src/data/recipes.js'
import { products } from '../src/data/products.js'
import { DEPTS, NUTRIENTS, UNITS, formFromData, recipeFromForm } from '../src/recipeForm.js'

const stop = (message) => { console.error(`Nie dodano przepisu: ${message}`); process.exit(1) }
const low = (s) => String(s).trim().toLocaleLowerCase('pl')

const args = process.argv.slice(2)
const file = args.find((a) => !a.startsWith('--'))
if (!file) stop('podaj plik, na przykład: npm run dodaj -- przepis.json')
let input
try { input = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^﻿/, '')) } catch (e) { stop(`nie można odczytać pliku (${e.message})`) }

const data = readData()
Object.assign(products, data.produkty)
const cats = data.kategorie ?? [...new Set(builtIn.map((r) => r.category))].map((name) => ({ id: name, name }))

if (typeof input.title !== 'string' || !input.title.trim()) stop('brakuje pola title.')
if (!Array.isArray(input.steps) || input.steps.some((s) => typeof s !== 'string')) stop('steps musi być listą tekstów.')
if (!Array.isArray(input.ingredients)) stop('ingredients musi być listą.')
if (input.category && !cats.some((c) => low(c.name) === low(input.category))) stop(`nie ma kategorii „${input.category}”. Dostępne: ${cats.map((c) => c.name).join(', ')}.`)
for (const i of input.ingredients) {
  if (typeof i.name !== 'string' || !i.name.trim()) stop('składnik bez nazwy.')
  if (!UNITS.includes(i.unit)) stop(`${i.name}: zła jednostka „${i.unit}”. Dostępne: ${UNITS.join(', ')}.`)
  if (i.dept !== undefined && !DEPTS.includes(i.dept)) stop(`${i.name}: zły dział „${i.dept}”. Dostępne: ${DEPTS.join(', ')}.`)
  if (i.group !== undefined && typeof i.group !== 'string') stop(`${i.name}: group musi być tekstem.`)
  if (i.amountMax != null && !(typeof i.amountMax === 'number' && i.amountMax > (i.amount ?? 0))) stop(`${i.name}: amountMax musi być większe od amount.`)
  for (const k of ['amount', ...NUTRIENTS]) {
    if (i[k] != null && !(typeof i[k] === 'number' && i[k] >= 0)) stop(`${i.name}: pole ${k} musi być liczbą od 0.`)
  }
}

const own = data.przepisy ?? []
const deleted = data.usuniete ?? []
const all = [...own, ...builtIn.filter((b) => !own.some((o) => o.id === b.id))]
const same = all.find((r) => low(r.title) === low(input.title) && !deleted.includes(r.id))
if (same && !args.includes('--zastap')) stop(`przepis „${same.title}” już jest. Aby go podmienić, dodaj --zastap.`)

const form = formFromData(input, cats)
const result = recipeFromForm(form, same?.id)
if (result.error) stop(result.error)
const { recipe } = result

writeData({
  ...data,
  kategorie: cats,
  przepisy: own.some((r) => r.id === recipe.id) ? own.map((r) => (r.id === recipe.id ? recipe : r)) : [...own, recipe],
  produkty: { ...data.produkty, ...result.newProducts },
  kategoriePrzepisow: { ...data.kategoriePrzepisow, [recipe.id]: form.categoryId },
})
console.log(`${same ? 'Podmieniono' : 'Dodano'}: ${recipe.title} (składniki: ${recipe.ingredients.length}, kroki: ${recipe.steps.length})`)
