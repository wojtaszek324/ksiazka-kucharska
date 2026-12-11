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
// Wiersz nagłówka grupy składników, np. „Ciasto”.
export const groupRow = (name = '') => ({ key: nextKey++, kind: 'group', name })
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

export const emptyForm = (categoryId) => ({ title: '', categoryId, minutes: '', servings: '4', intro: '', rows: [emptyRow()], steps: '', numbered: true })

export const formFromRecipe = (r) => ({
  title: r.title, categoryId: r.categoryId, minutes: text(r.minutes), servings: text(r.servings), intro: r.intro || '',
  rows: groupsOf(r).flatMap((g) => [
    ...(g.name ? [groupRow(g.name)] : []),
    ...g.items.map(([id, amount, max]) => ({ ...emptyRow(), ...fromProduct(products[id]), amount: amountText(amount, max) })),
  ]),
  steps: r.steps.join('\n'),
  numbered: r.numbered !== false,
})

// Składniki podzielone na grupy: [{ name, items }]. Bez grup: jedna grupa bez nazwy.
export function groupsOf(r) {
  if (!r.groups?.length) return [{ name: '', items: r.ingredients }]
  let start = 0
  const out = r.groups.map((g) => {
    const items = r.ingredients.slice(start, start + g.size)
    start += g.size
    return { name: g.name, items }
  })
  if (start < r.ingredients.length) out.push({ name: '', items: r.ingredients.slice(start) })
  return out.filter((g) => g.items.length)
}

// Z danych pliku JSON (patrz scripts/dodaj-przepis.js).
export function formFromData(data, cats) {
  const cat = cats.find((c) => low(c.name) === low(data.category || ''))
  return {
    title: data.title || '', categoryId: cat?.id || '', minutes: data.minutes ? text(data.minutes) : '',
    servings: data.servings ? text(Math.round(data.servings)) : '', intro: data.intro || '',
    rows: (data.ingredients || []).flatMap((i, n, all) => {
      const header = i.group && i.group !== all[n - 1]?.group ? [groupRow(i.group)] : []
      const unit = UNITS.includes(i.unit) ? i.unit : 'szt.'
      const known = findProduct(i.name, unit)
      const base = known ? fromProduct(known) : {
        name: i.name, unit, dept: DEPTS.includes(i.dept) ? i.dept : 'Inne',
        ...Object.fromEntries(NUTRIENTS.map((k) => [k, text(i[k])])),
      }
      return [...header, { ...emptyRow(), ...base, amount: amountText(i.amount && Math.round(i.amount * 100) / 100, i.amountMax ?? undefined) }]
    }),
    steps: (data.steps || []).map((s) => s.replace(/\s*\n\s*/g, ' ')).join('\n'),
    numbered: data.numbered !== false,
  }
}

// Zwraca { error } albo { recipe, newProducts } do zapisania.
export function recipeFromForm(form, id) {
  const title = form.title.trim()
  const rows = form.rows.filter((r) => r.kind !== 'group' && r.name.trim())
  if (form.rows.some((r) => r.kind === 'group' && !r.name.trim())) return { error: 'Nazwij każdą grupę składników albo ją usuń.' }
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
  // Grupy po kolei; w każdej ten sam produkt sumujemy.
  const groups = [{ name: '', amounts: new Map() }]
  form.rows.forEach((r, i) => {
    if (r.kind === 'group') { groups.push({ name: r.name.trim(), amounts: new Map() }); return }
    if (!r.name.trim()) return
    const amounts = groups.at(-1).amounts
    const known = findProduct(r.name, r.unit)
      ?? Object.values(newProducts).find((p) => low(p.name) === low(r.name) && p.unit === r.unit)
    const values = Object.fromEntries(NUTRIENTS.map((k) => [k, toNumber(r[k]) ?? known?.[k] ?? null]))
    const pid = known?.id || `w${Date.now()}-${i}`
    if (!known || known.dept !== r.dept || NUTRIENTS.some((k) => known[k] !== values[k])) {
      newProducts[pid] = { id: pid, name: known?.name || r.name.trim(), unit: r.unit, dept: r.dept, ...values }
    }
    const a = parseAmount(r.amount)
    const t = amounts.get(pid) || { min: 0, max: 0, range: false }
    amounts.set(pid, { min: t.min + a.min, max: t.max + (a.max ?? a.min), range: t.range || a.max != null })
  })
  return { newProducts, recipe: { id: id || `r${Date.now()}`, title, intro: form.intro.trim(), minutes, servings, ...ingredientsOf(groups), steps, ...(form.numbered ? {} : { numbered: false }) } }
}

// Grupy z formularza -> płaska lista składników i opis grup (tylko gdy są nazwane grupy).
function ingredientsOf(groups) {
  const used = groups.filter((g) => g.amounts.size)
  const ingredients = used.flatMap((g) => [...g.amounts].map(([pid, a]) => (a.range ? [pid, a.min, a.max] : [pid, a.min])))
  if (!used.some((g) => g.name)) return { ingredients }
  return { ingredients, groups: used.map((g) => ({ name: g.name, size: g.amounts.size })) }
}
