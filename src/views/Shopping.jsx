import { useEffect, useState } from 'react'
import { products } from '../data/products.js'
import { amountLabel } from '../nutrition.js'
import Stepper from '../components/Stepper.jsx'

export default function Shopping({ recipes, list, toggle, setPortions }) {
  // Odhaczone produkty pamięta to urządzenie.
  const [bought, setBought] = useState(() => JSON.parse(localStorage.getItem('kupione') || '{}'))
  useEffect(() => localStorage.setItem('kupione', JSON.stringify(bought)), [bought])
  const chosen = recipes.filter((r) => list[r.id])

  // Sumowanie tych samych produktów ze wszystkich dań.
  const totals = {}
  for (const r of chosen)
    for (const [id, amount, max] of r.ingredients) {
      const k = list[r.id] / (r.servings || 1)
      const t = totals[id] || { min: 0, max: 0, range: false }
      totals[id] = { min: t.min + amount * k, max: t.max + (max ?? amount) * k, range: t.range || max != null }
    }
  const ids = Object.keys(totals)
  const depts = [...new Set(ids.map((id) => products[id].dept))].sort((a, b) => a.localeCompare(b, 'pl'))

  return (
    <section className="sheet">
      <h1>Lista zakupów</h1>
      <div className="no-print">
        <h2>Dania i liczba porcji</h2>
        {recipes.map((r) => (
          <div key={r.id} className="dish">
            <label><input type="checkbox" checked={!!list[r.id]} onChange={() => toggle(r.id)} /> {r.title}</label>
            {list[r.id] && <Stepper value={list[r.id]} onChange={(n) => setPortions(r.id, n)} label={`Porcje: ${r.title}`} />}
          </div>
        ))}
      </div>
      {chosen.length === 0 ? (
        <p className="empty">Zaznacz co najmniej jedno danie, a składniki zsumują się tutaj.</p>
      ) : (
        <>
          <div className="columns">
            {depts.map((d) => (
              <div key={d} className="dept">
                <h2>{d}</h2>
                {ids.filter((id) => products[id].dept === d).map((id) => (
                  <label key={id} className={`buy ${bought[id] ? 'done' : ''}`}>
                    <input type="checkbox" checked={!!bought[id]} onChange={() => setBought((b) => ({ ...b, [id]: !b[id] }))} />
                    <span>{products[id].name}</span><span>{amountLabel(id, totals[id].min, totals[id].range ? totals[id].max : undefined)}</span>
                  </label>
                ))}
              </div>
            ))}
          </div>
          <div className="actions no-print">
            <button className="btn primary" onClick={() => window.print()}>Drukuj listę</button>
            {ids.some((id) => bought[id]) && <button className="btn" onClick={() => setBought({})}>Odznacz kupione</button>}
          </div>
        </>
      )}
    </section>
  )
}
