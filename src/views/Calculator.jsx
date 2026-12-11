import { useState } from 'react'
import { products } from '../data/products.js'
import { fmt, macrosOf, midAmount, perServing, sumMacros, unknownNutrition } from '../nutrition.js'
import Macros from '../components/Macros.jsx'
import Stepper from '../components/Stepper.jsx'

export default function Calculator({ recipes, id }) {
  const recipe = recipes.find((r) => r.id === id)
  const [items, setItems] = useState(() => {
    if (!recipe) return []
    const sum = new Map() // zakres 6–10 → 8; ten sam produkt z kilku grup sumujemy
    for (const it of recipe.ingredients) sum.set(it[0], (sum.get(it[0]) || 0) + midAmount(it))
    return [...sum]
  })
  const [portions, setPortions] = useState(recipe?.servings || 1)
  const unused = Object.values(products).filter((p) => !items.some(([i]) => i === p.id))

  return (
    <section className="sheet">
      <h1>Kalkulator</h1>
      <div className="calc-top">
        <label>Przepis
          <select value={recipe ? id : ''} onChange={(e) => { window.location.hash = `#/kalkulator/${e.target.value}` }}>
            <option value="">Własne danie</option>
            {recipes.map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}
          </select>
        </label>
        <div>Porcje <Stepper value={portions} onChange={setPortions} label="Porcje" /></div>
      </div>

      <h2>W jednej porcji</h2>
      <Macros values={perServing(sumMacros(items), portions)} />
      {unknownNutrition(items).length > 0 && <p className="hint left">Bez danych o: {unknownNutrition(items).join(', ')}.</p>}

      <h2>Składniki</h2>
      {items.length === 0 ? <p className="empty">Dodaj pierwszy składnik z listy poniżej.</p> : (
        <div className="scroll">
          <table>
            <thead><tr><th>Produkt</th><th>Ilość</th><th>kcal</th><th>Białko</th><th>Tłuszcz</th><th>Węgl.</th><th /></tr></thead>
            <tbody>
              {items.map(([pid, amount]) => {
                const m = macrosOf(pid, amount)
                return (
                  <tr key={pid}>
                    <td>{products[pid].name}</td>
                    <td className="amount">
                      <input type="number" min="0" step="any" value={amount} aria-label={`Ilość: ${products[pid].name}`}
                        onChange={(e) => setItems((all) => all.map((it) => it[0] === pid ? [pid, Math.max(0, Number(e.target.value))] : it))} />
                      {products[pid].unit}
                    </td>
                    <td>{fmt(m.kcal)}</td><td>{fmt(m.b, 1)}</td><td>{fmt(m.t, 1)}</td><td>{fmt(m.w, 1)}</td>
                    <td><button className="remove" aria-label={`Usuń: ${products[pid].name}`}
                      onClick={() => setItems((all) => all.filter((it) => it[0] !== pid))}>×</button></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      <select value="" aria-label="Dodaj składnik"
        onChange={(e) => setItems([...items, [e.target.value, products[e.target.value].unit.match(/^(g|ml)$/) ? 100 : 1]])}>
        <option value="" disabled>Dodaj składnik…</option>
        {unused.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
      </select>
      <p className="hint left">Wartości odżywcze są orientacyjne.</p>
    </section>
  )
}
