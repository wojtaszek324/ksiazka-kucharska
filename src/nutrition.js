import { products } from './data/products.js'

export const KEYS = ['kcal', 'b', 't', 'w']

export function macrosOf(id, amount) {
  const p = products[id]
  const grams = amount * (p.g ?? 0)
  return Object.fromEntries(KEYS.map((k) => [k, ((p[k] ?? 0) * grams) / 100]))
}

export function sumMacros(items) {
  const total = { kcal: 0, b: 0, t: 0, w: 0 }
  for (const [id, amount] of items) {
    const m = macrosOf(id, amount)
    for (const k of KEYS) total[k] += m[k]
  }
  return total
}

// Nazwy składników, dla których nie znamy wartości odżywczych.
export const unknownNutrition = (items) => items
  .filter(([id, amount]) => amount > 0 && ['g', ...KEYS].some((k) => products[id][k] == null))
  .map(([id]) => products[id].name)

export const perServing = (total, n) => Object.fromEntries(KEYS.map((k) => [k, total[k] / n]))

export const fmt = (n, digits = 0) => n.toLocaleString('pl-PL', { maximumFractionDigits: digits })

// Polska odmiana jednostek: 1 ząbek, 2 ząbki, 5 ząbków, 1,5 ząbka
const FORMS = {
  szklanka: { one: 'szklanka', few: 'szklanki', many: 'szklanek', other: 'szklanki' },
  szczypta: { one: 'szczypta', few: 'szczypty', many: 'szczypt', other: 'szczypty' },
  opakowanie: { one: 'opakowanie', few: 'opakowania', many: 'opakowań', other: 'opakowania' },
  'ząbek': { one: 'ząbek', few: 'ząbki', many: 'ząbków', other: 'ząbka' },
  'łyżka': { one: 'łyżka', few: 'łyżki', many: 'łyżek', other: 'łyżki' },
  'łyżeczka': { one: 'łyżeczka', few: 'łyżeczki', many: 'łyżeczek', other: 'łyżeczki' },
}
const rules = new Intl.PluralRules('pl')
export const amountLabel = (id, amount) => {
  if (!amount) return 'do smaku'
  const { unit } = products[id]
  const n = Math.round(amount * 10) / 10
  return `${fmt(n, 1)} ${FORMS[unit]?.[rules.select(n)] ?? unit}`
}
