// Ręczne dodawanie i edycja przepisu.
import { useState } from 'react'
import { products } from '../data/products.js'
import { NO_CATEGORY } from '../useCategories.js'
import { load, save } from '../storage.js'
import { DEPTS, NUTRIENTS, UNITS, emptyForm, emptyRow, formFromRecipe, groupRow, recipeFromForm, withName, withUnit } from '../recipeForm.js'

const LABELS = { g: 'Waga 1 jednostki (g)', kcal: 'kcal / 100 g', b: 'Białko / 100 g', t: 'Tłuszcz / 100 g', w: 'Węgl. / 100 g' }

function GroupRow({ row, onChange, onRemove }) {
  return (
    <div className="ing-group-edit">
      <input value={row.name} placeholder="Nazwa grupy, np. Ciasto" aria-label="Nazwa grupy składników"
        onChange={(e) => onChange({ ...row, name: e.target.value })} />
      <button type="button" className="remove" onClick={onRemove} aria-label={`Usuń grupę ${row.name}`}>×</button>
    </div>
  )
}

function IngredientRow({ row, onChange, onRemove }) {
  const set = (patch) => onChange({ ...row, ...patch })
  return (
    <div className="ing">
      <div className="ing-main">
        <input className="ing-name" list="produkty" value={row.name} placeholder="Składnik" aria-label="Składnik"
          onChange={(e) => onChange(withName(row, e.target.value))} />
        <input className="ing-amount" value={row.amount} placeholder="Ilość" aria-label="Ilość"
          onChange={(e) => set({ amount: e.target.value })} />
        <select value={row.unit} aria-label="Jednostka" onChange={(e) => onChange(withUnit(row, e.target.value))}>
          {[...new Set([...UNITS, row.unit])].map((u) => <option key={u}>{u}</option>)}
        </select>
        <button type="button" className="remove" onClick={onRemove} aria-label={`Usuń składnik ${row.name}`}>×</button>
      </div>
      <details>
        <summary>{row.name && row.kcal === '' ? 'Uzupełnij wartości odżywcze, aby liczyć makro' : 'Wartości odżywcze'}</summary>
        <div className="form small">
          {NUTRIENTS.map((k) => (
            <label key={k}>{LABELS[k]}<input inputMode="decimal" value={row[k]} onChange={(e) => set({ [k]: e.target.value })} /></label>
          ))}
          <label>Dział w sklepie
            <select value={row.dept} onChange={(e) => set({ dept: e.target.value })}>{DEPTS.map((d) => <option key={d}>{d}</option>)}</select>
          </label>
        </div>
      </details>
    </div>
  )
}

export default function RecipeForm({ categories, recipe, onSave }) {
  const { cats } = categories
  const [form, setForm] = useState(() => (recipe ? formFromRecipe(recipe) : emptyForm(cats[0]?.id || '')))
  const [error, setError] = useState('')
  const set = (patch) => setForm((f) => ({ ...f, ...patch }))
  const field = (key) => ({ value: form[key], onChange: (e) => set({ [key]: e.target.value }) })

  const submit = (e) => {
    e.preventDefault()
    const result = recipeFromForm(form, recipe?.id)
    if (result.error) setError(result.error)
    else {
      Object.assign(products, result.newProducts)
      save('produkty', { ...load('produkty', {}), ...result.newProducts })
      onSave(result.recipe, form.categoryId)
    }
  }

  return (
    <section className="sheet">
      <h1>{recipe ? 'Edytuj przepis' : 'Dodaj przepis'}</h1>
      {!recipe && <p className="lead">Masz przepis na zdjęciu? Wyślij je Claude lub w Antigravity z prośbą o dodanie do książki.</p>}
      <datalist id="produkty">{[...new Set(Object.values(products).map((p) => p.name))].map((n) => <option key={n} value={n} />)}</datalist>
      <form onSubmit={submit}>
        <fieldset>
          <div className="form">
            <label className="wide">Nazwa<input {...field('title')} maxLength={120} /></label>
            <label>Kategoria
              <select {...field('categoryId')}>
                {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                <option value="">{NO_CATEGORY}</option>
              </select>
            </label>
            <label>Czas (min)<input inputMode="numeric" {...field('minutes')} /></label>
            <label>Porcje (puste: nie podano)<input inputMode="numeric" {...field('servings')} /></label>
            <label className="wide">Krótki opis (nieobowiązkowo)<input {...field('intro')} maxLength={300} /></label>
          </div>
          <h2>Składniki</h2>
          <p className="lead">Ilość: liczba (np. 2 lub 1,5) albo zakres (np. 6–10). Puste pole oznacza „do smaku”.</p>
          <p className="lead">Grupy, np. „Ciasto” i „Masa serowa”, są nieobowiązkowe. Składniki pod nazwą grupy należą do niej.</p>
          {form.rows.map((r) => {
            const Row = r.kind === 'group' ? GroupRow : IngredientRow
            return <Row key={r.key} row={r}
              onChange={(row) => set({ rows: form.rows.map((x) => (x.key === r.key ? row : x)) })}
              onRemove={() => set({ rows: form.rows.filter((x) => x.key !== r.key) })} />
          })}
          <div className="actions">
            <button type="button" className="btn add" onClick={() => set({ rows: [...form.rows, emptyRow()] })}>+ Dodaj składnik</button>
            <button type="button" className="btn add" onClick={() => set({ rows: [...form.rows, groupRow(), emptyRow()] })}>+ Dodaj grupę składników</button>
          </div>
          <h2>Przygotowanie</h2>
          <div className="form"><label className="wide">Każdy krok w nowej linii<textarea rows="8" {...field('steps')} /></label></div>
          <label className="check"><input type="checkbox" checked={form.numbered} onChange={(e) => set({ numbered: e.target.checked })} /> Numeruj kroki</label>
          {error && <p className="notice" role="alert">{error}</p>}
          <div className="actions end">
            <button className="btn primary">Zapisz przepis</button>
            <a className="btn" href={recipe ? `#/przepis/${recipe.id}` : '#/'}>Anuluj</a>
          </div>
        </fieldset>
      </form>
    </section>
  )
}
