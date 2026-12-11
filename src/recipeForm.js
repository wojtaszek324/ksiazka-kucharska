// Zamiana: przepis <-> pola formularza.
import { products } from './data/products.js'

export const UNITS = ['g', 'ml', 'szt.', 'łyżka', 'łyżeczka', 'szklanka', 'ząbek', 'szczypta', 'opakowanie']
export const DEPTS = ['Warzywa i owoce', 'Nabiał i jajka', 'Mięso', 'Ryby', 'Pieczywo', 'Produkty sypkie', 'Przyprawy i oleje', 'Mrożonki', 'Inne']
export const NUTRIENTS = ['g', 'kcal', 'b', 't', 'w']
const GRAMS = { g: 1, ml: 1, 'łyżka': 15, 'łyżeczka': 5, szklanka: 250, 'ząbek': 5, szczypta: 0.5 }

const low = (s) => s.trim().toLocaleLowerCase('pl')
const text = (n) => (n == null ? '' : String(n).replace('.', ','))
const findProduct = (name, unit) => Object.values(products)
  .find((p) => low(p.name) === low(name) && (unit === undefined || p.unit === unit))

// '' -> null, '1,5' -> 1.5, '1/2' -> 0.5, błędny zapis -> NaN
export function toNumber(s) {
  const t = String(s ?? '').trim().replace(',', '.')
  if (!t) return null
  const f = /^(\d+)\/(\d+)$/.exec(t)
  const n = f ? f[1] / f[2] : Number(t)
  return Number.isFinite(n) && n >= 0 ? n : NaN
}

// Ilość: '' -> brak (do smaku), '2' -> { min: 2 }, '6-10' lub '6–10' -> { min: 6, max: 10 }, błąd -> null
export function parseAmount(s) {
  const t = String(s ?? '').trim()
  if (!t) return { min: 0 }
  const range = /^(.+?)\s*[-–—]\s*(.+)$/.exec(t)
  if (range) {
    const [min, max] = [toNumber(range[1]), toNumber(range[2])]
    return Number.isFinite(min) && Number.isFinite(max) && max > min ? { min, max } : null
  }
  const n = toNumber(t)
  return Number.isFinite(n) ? { min: n } : null
}
const amountText = (min, max) => (max != null ? `${text(min)}–${text(max)}` : min ? text(min) : '')

let nextKey = 1
export const emptyRow = () => ({ key: nextKey++, name: '', amount: '', unit: 'g', dept: 'Inne', g: '1', kcal: '', b: '', t: '', w: '' })

const fromProduct = (p) => ({
  name: p.name, unit: p.unit, dept: p.dept, ...Object.fromEntries(NUTRIENTS.map((k) => [k, text(p[k])])),
})

// Znany produkt sam uzupełnia jednostkę i wartości odżywcze.
export function withName(row, name) {
  const p = findProduct(name)
  return p ? { ...row, ...fromProduct(p), name } : { ...row, name }
}
export function withUnit(row, unit) {
  const p = findProduct(row.name, unit)
  return p ? { ...row, ...fromProduct(p), name: row.name } : { ...row, unit, g: text(GRAMS[unit]) }
}

export const emptyForm = (categoryId) => ({ title: '', categoryId, minutes: '', servings: '4', intro: '', rows: [emptyRow()], steps: '' })

export const formFromRecipe = (r) => ({
  title: r.title, categoryId: r.categoryId, minutes: text(r.minutes), servings: text(r.servings), intro: r.intro || '',
  rows: r.ingredients.map(([id, amount, max]) => ({ ...emptyRow(), ...fromProduct(products[id]), amount: amountText(amount, max) })),
  steps: r.steps.join('\n'),
})

// Z danych pliku JSON (patrz scripts/dodaj-przepis.js).
export function formFromData(data, cats) {
  const cat = cats.find((c) => low(c.name) === low(data.category || ''))
  return {
    title: data.title || '', categoryId: cat?.id || '', minutes: data.minutes ? text(data.minutes) : '',
    servings: data.servings ? text(Math.round(data.servings)) : '', intro: data.intro || '',
    rows: (data.ingredients || []).map((i) => {
      const unit = UNITS.includes(i.unit) ? i.unit : 'szt.'
      const known = findProduct(i.name, unit)
      const base = known ? fromProduct(known) : {
        name: i.name, unit, dept: DEPTS.includes(i.dept) ? i.dept : 'Inne',
        ...Object.fromEntries(NUTRIENTS.map((k) => [k, text(i[k])])),
      }
      return { ...emptyRow(), ...base, amount: amountText(i.amount && Math.round(i.amount * 100) / 100, i.amountMax ?? undefined) }
    }),
    steps: (data.steps || []).map((s) => s.replace(/\s*\n\s*/g, ' ')).join('\n'),
  }
}

// Zwraca { error } albo { recipe, newProducts } do zapisania.
export function recipeFromForm(form, id) {
  const title = form.title.trim()
  const rows = form.rows.filter((r) => r.name.trim())
  const steps = form.steps.split('\n').map((s) => s.trim()).filter(Boolean)
  const servings = toNumber(form.servings)
  const minutes = toNumber(form.minutes)
  if (!title) return { error: 'Wpisz nazwę przepisu.' }
  if (servings !== null && (!Number.isInteger(servings) || servings < 1)) return { error: 'Liczba porcji musi być liczbą całkowitą od 1 albo pustym polem.' }
  if (Number.isNaN(minutes)) return { error: 'Czas podaj w minutach, na przykład 45.' }
  if (!rows.length) return { error: 'Dodaj co najmniej jeden składnik.' }
  for (const r of rows) {
    if (!parseAmount(r.amount)) return { error: `Popraw ilość: ${r.name}. Wpisz liczbę, np. 2 lub 1,5, albo zakres, np. 6–10.` }
    if (NUTRIENTS.some((k) => Number.isNaN(toNumber(r[k])))) return { error: `Popraw wartości odżywcze: ${r.name}.` }
  }
  if (!steps.length) return { error: 'Opisz przygotowanie, co najmniej jeden krok.' }

  const newProducts = {}
  const amounts = new Map()
  rows.forEach((r, i) => {
    const known = findProduct(r.name, r.unit)
    const values = Object.fromEntries(NUTRIENTS.map((k) => [k, toNumber(r[k]) ?? known?.[k] ?? null]))
    const pid = known?.id || `w${Date.now()}-${i}`
    if (!known || known.dept !== r.dept || NUTRIENTS.some((k) => known[k] !== values[k])) {
      newProducts[pid] = { id: pid, name: known?.name || r.name.trim(), unit: r.unit, dept: r.dept, ...values }
    }
    const a = parseAmount(r.amount)
    const t = amounts.get(pid) || { min: 0, max: 0, range: false }
    amounts.set(pid, { min: t.min + a.min, max: t.max + (a.max ?? a.min), range: t.range || a.max != null })
  })
  return { newProducts, recipe: { id: id || `r${Date.now()}`, title, intro: form.intro.trim(), minutes, servings, ingredients: [...amounts].map(([pid, a]) => (a.range ? [pid, a.min, a.max] : [pid, a.min])), steps } }
}
