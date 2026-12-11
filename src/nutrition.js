import { products } from './data/products.js'

export const KEYS = ['kcal', 'b', 't', 'w']

export function macrosOf(id, amount) {
  const p = products[id]
  const grams = amount * (p.g ?? 0)
  return Object.fromEntries(KEYS.map((k) => [k, ((p[k] ?? 0) * grams) / 100]))
}

// Składnik: [id, ilość] albo [id, od, do] dla zakresu typu 6–10. Do liczenia bierzemy środek zakresu.
export const midAmount = ([, amount, max]) => (max != null ? (amount + max) / 2 : amount)
export const hasRange = (items) => items.some((it) => it[2] != null)

export function sumMacros(items) {
  const total = { kcal: 0, b: 0, t: 0, w: 0 }
  for (const it of items) {
    const m = macrosOf(it[0], midAmount(it))
    for (const k of KEYS) total[k] += m[k]
  }
  return total
}

// Nazwy składników, dla których nie znamy wartości odżywczych.
export const unknownNutrition = (items) => items
  .filter(([id, amount, max]) => (amount > 0 || max > 0) && ['g', ...KEYS].some((k) => products[id][k] == null))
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
const round = (n) => Math.round(n * 100) / 100
export const amountLabel = (id, amount, max) => {
  if (!amount && !max) return 'do smaku'
  const { unit } = products[id]
  const n = round(max ?? amount)
  const from = max != null ? `${fmt(round(amount), 2)}–` : ''
  return `${from}${fmt(n, 2)} ${FORMS[unit]?.[rules.select(n)] ?? unit}`
}

// Przepis przeliczony na inną ilość (np. ½ albo 2×). Porcje i ilości mnożone przez factor.
export function scaleRecipe(recipe, factor) {
  if (factor === 1) return recipe
  return {
    ...recipe,
    factor,
    servings: recipe.servings ? recipe.servings * factor : recipe.servings,
    ingredients: recipe.ingredients.map(([id, amount, max]) => (max != null ? [id, amount * factor, max * factor] : [id, amount * factor])),
  }
}

const PORTIONS = { one: 'porcja', few: 'porcje', many: 'porcji', other: 'porcji' }
export const portionsLabel = (n) => `${fmt(n, 2)} ${PORTIONS[new Intl.PluralRules('pl').select(n)]}`
