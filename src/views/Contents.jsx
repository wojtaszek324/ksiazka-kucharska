import { useState } from 'react'
import { pageOf } from '../data/recipes.js'
import { CAN_EDIT } from '../storage.js'
import { NO_CATEGORY } from '../useCategories.js'

// Nazwa zajęta przez inną pozycję (bez względu na wielkość liter).
const isTaken = (name, items, ownId) => items
  .some((x) => x.id !== ownId && x.name.toLocaleLowerCase('pl') === name.toLocaleLowerCase('pl'))

function AddName({ placeholder, label, items, onAdd }) {
  const [name, setName] = useState('')
  const clean = name.trim()
  const taken = isTaken(clean, items)
  const submit = (e) => {
    e.preventDefault()
    if (!clean || taken) return
    onAdd(clean)
    setName('')
  }
  return (
    <form className="cat-add" onSubmit={submit}>
      <input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder={placeholder} aria-label={label} />
      <button className="btn" disabled={!clean || taken}>Dodaj</button>
      {taken && <span role="alert">Taka nazwa już jest.</span>}
    </form>
  )
}

// Pole zmiany nazwy: zapisuje na bieżąco; pusta lub powtórzona nazwa nie jest zapisywana.
function Rename({ item, items, label, onRename }) {
  const [name, setName] = useState(item.name)
  const change = (value) => {
    setName(value)
    const clean = value.trim()
    if (clean && !isTaken(clean, items, item.id)) onRename(item.id, clean)
  }
  return (
    <input value={name} maxLength={40} aria-label={`${label}: ${item.name}`}
      onChange={(e) => change(e.target.value)} onBlur={() => setName(item.name)}
      onKeyDown={(e) => { if (e.key === 'Enter') e.target.blur() }} />
  )
}

export default function Contents({ recipes, favorites = [], categories, list, toggle, restore, removed, justDeleted }) {
  const [editing, setEditing] = useState(false)
  const { cats, addCat, renameCat, removeCat, moveCat, assign, subs, addSub, renameSub, removeSub, assignSub } = categories
  const gone = removed.find((r) => r.id === justDeleted)
  const count = Object.keys(list).length

  const allNames = [...cats, { name: NO_CATEGORY }]

  const row = (r) => (
    <div key={r.id} className="toc-row">
      {!editing && (
        <input type="checkbox" checked={!!list[r.id]} onChange={() => toggle(r.id)}
          aria-label={`Dodaj do zakupów: ${r.title}`} />
      )}
      <a href={`#/przepis/${r.id}`}>
        <span className="toc-title">{r.title}</span>
        {!editing && <span className="toc-page">{pageOf(recipes, r.id)}</span>}
      </a>
      {editing && (
        <span className="pick">
        <select value={r.categoryId} onChange={(e) => assign(r.id, e.target.value)} aria-label={`Kategoria: ${r.title}`}>
          {!r.categoryId && <option value="">{NO_CATEGORY}</option>}
          {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        {subs.some((s) => s.category === r.categoryId) && (
          <select value={r.subId} onChange={(e) => assignSub(r.id, e.target.value)} aria-label={`Podkategoria: ${r.title}`}>
            <option value="">Bez podkategorii</option>
            {subs.filter((s) => s.category === r.categoryId).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        )}
        </span>
      )}
    </div>
  )

  return (
    <section className="sheet">
      <div className="toc-head">
        <h1>Spis treści</h1>
        {CAN_EDIT && <button className="btn" aria-pressed={editing} onClick={() => setEditing(!editing)}>
          {editing ? 'Gotowe' : 'Edytuj kategorie'}
        </button>}
      </div>
      <div role="status">
        {gone && <p className="notice">Usunięto: {gone.title}. <button className="link" onClick={() => restore(gone.id)}>Cofnij</button></p>}
      </div>
      <p className="lead">
        {editing ? 'Dodawaj, zmieniaj i usuwaj kategorie i podkategorie. Zmiany zapisują się same.'
          : recipes.length ? 'Zaznacz dania, aby dodać je do zakupów.' : 'Książka jest pusta.'}
      </p>

      {editing && <AddName placeholder="Nowa kategoria" label="Nowa kategoria" items={allNames} onAdd={addCat} />}

      {!editing && favorites.some((id) => recipes.some((r) => r.id === id)) && (
        <div className="toc-group favorites">
          <h2>Ulubione</h2>
          {recipes.filter((r) => favorites.includes(r.id)).map(row)}
        </div>
      )}

      {cats.map((c, i) => {
        const mine = recipes.filter((r) => r.categoryId === c.id)
        const mySubs = subs.filter((s) => s.category === c.id)
        return (
          <div key={c.id} className="toc-group">
            {editing ? (
              <div className="cat-edit">
                <Rename item={c} items={allNames} label="Nazwa kategorii" onRename={renameCat} />
                <button className="remove" disabled={i === 0} onClick={() => moveCat(c.id, -1)} aria-label={`Przesuń wyżej: ${c.name}`}>↑</button>
                <button className="remove" disabled={i === cats.length - 1} onClick={() => moveCat(c.id, 1)} aria-label={`Przesuń niżej: ${c.name}`}>↓</button>
                <button className="link" onClick={() => removeCat(c.id)} aria-label={`Usuń kategorię: ${c.name}`}>Usuń</button>
              </div>
            ) : <h2>{c.name}</h2>}
            {mine.filter((r) => !r.subId).map(row)}
            {mine.length === 0 && mySubs.length === 0 && <p className="toc-empty">Brak przepisów</p>}
            {mySubs.map((s) => {
              const inSub = mine.filter((r) => r.subId === s.id)
              return (
                <div key={s.id} className="toc-sub">
                  {editing ? (
                    <div className="cat-edit">
                      <Rename item={s} items={mySubs} label="Nazwa podkategorii" onRename={renameSub} />
                      <button className="link" onClick={() => removeSub(s.id)} aria-label={`Usuń podkategorię: ${s.name}`}>Usuń</button>
                    </div>
                  ) : <h3>{s.name}</h3>}
                  {inSub.map(row)}
                  {inSub.length === 0 && <p className="toc-empty">Brak przepisów</p>}
                </div>
              )
            })}
            {editing && (
              <div className="toc-sub">
                <AddName placeholder="Nowa podkategoria" label={`Nowa podkategoria: ${c.name}`} items={mySubs} onAdd={(n) => addSub(c.id, n)} />
              </div>
            )}
          </div>
        )
      })}
      {recipes.some((r) => !r.categoryId) && (
        <div className="toc-group">
          <h2>{NO_CATEGORY}</h2>
          {recipes.filter((r) => !r.categoryId).map(row)}
        </div>
      )}

      {count > 0 && !editing && (
        <div className="actions"><a className="btn primary" href="#/zakupy">Lista zakupów ({count})</a></div>
      )}
      {removed.length > 0 && !editing && (
        <details className="removed">
          <summary>Usunięte przepisy ({removed.length})</summary>
          {removed.map((r) => (
            <p key={r.id}>{r.title} <button className="link" onClick={() => restore(r.id)}>Przywróć</button></p>
          ))}
        </details>
      )}
    </section>
  )
}
