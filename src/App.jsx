import { useEffect, useState } from 'react'
import { recipes as builtIn } from './data/recipes.js'
import { CAN_EDIT, STATIC, load, save } from './storage.js'
import { getToken } from './github.js'
import GitHub from './views/GitHub.jsx'
import { useCategories } from './useCategories.js'
import Contents from './views/Contents.jsx'
import Book from './views/Book.jsx'
import Shopping from './views/Shopping.jsx'
import Calculator from './views/Calculator.jsx'
import RecipeForm from './views/RecipeForm.jsx'

// Adresy: #/ , #/przepis/<id> , #/zakupy , #/kalkulator/<id> , #/dodaj , #/edytuj/<id> , #/github
const readHash = () => window.location.hash.replace(/^#\//, '').split('/')

const NAV = [
  ['', 'Spis treści'],
  ['zakupy', 'Lista zakupów'],
  ['kalkulator', 'Kalkulator'],
  ...(CAN_EDIT ? [['dodaj', 'Dodaj przepis']] : []),
  ...(STATIC ? [['github', getToken() ? 'Edycja włączona' : 'Włącz edycję']] : []),
]

export default function App() {
  const [[view, param], setRoute] = useState(readHash)
  // Lista zakupów: { idPrzepisu: liczbaPorcji }
  const [storedList, setList] = useState(() => load('zakupy', {}))
  // Usunięte przepisy: lista id. Przepis znika z książki, ale można go przywrócić.
  const [deleted, setDeleted] = useState(() => load('usuniete', []))
  const [justDeleted, setJustDeleted] = useState(null)
  // Ulubione przepisy: lista id, pokazywana na górze spisu treści.
  const [favorites, setFavorites] = useState(() => load('ulubione', []))
  const [saveFailed, setSaveFailed] = useState('')
  // Przepisy użytkownika. Ten sam id co wbudowany = poprawiona wersja wbudowanego.
  const [own, setOwn] = useState(() => load('przepisy', []))
  const allRecipes = [
    ...builtIn.map((r) => own.find((o) => o.id === r.id) || r),
    ...own.filter((o) => !builtIn.some((r) => r.id === o.id)),
  ]
  const categories = useCategories()
  const recipes = categories.arrange(allRecipes.filter((r) => !deleted.includes(r.id)))

  // Pomijamy dania, których nie ma już w książce.
  const list = Object.fromEntries(Object.entries(storedList).filter(([id]) => recipes.some((r) => r.id === id)))

  useEffect(() => {
    const onHash = () => { setRoute(readHash()); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    const onFail = (e) => setSaveFailed(e.detail || 'Nie udało się zapisać zmian.')
    window.addEventListener('blad-zapisu', onFail)
    return () => window.removeEventListener('blad-zapisu', onFail)
  }, [])
  useEffect(() => save('zakupy', storedList), [storedList])
  useEffect(() => save('usuniete', deleted), [deleted])
  useEffect(() => save('przepisy', own), [own])
  useEffect(() => save('ulubione', favorites), [favorites])
  useEffect(() => { if (view) setJustDeleted(null) }, [view])

  const removeRecipe = (id) => {
    setDeleted((d) => [...d, id])
    setList((l) => { const next = { ...l }; delete next[id]; return next })
    setJustDeleted(id)
    window.location.hash = '#/'
  }
  const restoreRecipe = (id) => {
    setDeleted((d) => d.filter((x) => x !== id))
    setJustDeleted(null)
  }

  const saveRecipe = (recipe, categoryId) => {
    setOwn((all) => (all.some((r) => r.id === recipe.id)
      ? all.map((r) => (r.id === recipe.id ? recipe : r)) : [...all, recipe]))
    categories.assign(recipe.id, categoryId)
    window.location.hash = `#/przepis/${recipe.id}`
  }

  const toggleFavorite = (id) => setFavorites((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id]))

  // n: ile porcji (lub razy przepis) dodać; domyślnie tyle, ile w przepisie.
  const toggle = (id, n) => setList((l) => {
    const next = { ...l }
    if (next[id]) delete next[id]
    else next[id] = n ?? (allRecipes.find((r) => r.id === id).servings || 1)
    return next
  })
  const setPortions = (id, n) => setList((l) => ({ ...l, [id]: Math.max(1, n) }))

  const count = Object.keys(list).length
  const active = view === 'przepis' || view === 'edytuj' ? '' : view
  const edited = view === 'edytuj' && CAN_EDIT && recipes.find((r) => r.id === param)

  let screen
  if (view === 'przepis' && recipes.some((r) => r.id === param)) screen = <Book recipes={recipes} id={param} removeRecipe={removeRecipe} list={list} toggle={toggle}
    favorite={favorites.includes(param)} toggleFavorite={() => toggleFavorite(param)} />
  else if (view === 'zakupy') screen = <Shopping recipes={recipes} list={list} toggle={toggle} setPortions={setPortions} />
  else if (view === 'kalkulator') screen = <Calculator recipes={recipes} key={param} id={param} />
  else if (view === 'github' && STATIC) screen = <GitHub />
  else if (view === 'dodaj' && CAN_EDIT) screen = <RecipeForm key="nowy" categories={categories} onSave={saveRecipe} />
  else if (edited) screen = <RecipeForm key={param} categories={categories} recipe={edited} onSave={saveRecipe} />
  else screen = (
    <Contents recipes={recipes} favorites={favorites} categories={categories} list={list} toggle={toggle} restore={restoreRecipe} justDeleted={justDeleted}
      removed={!CAN_EDIT ? [] : allRecipes.filter((r) => deleted.includes(r.id))} />
  )

  return (
    <>
      <header className="top no-print">
        <a className="brand" href="#/">Książka kucharska</a>
        <nav>
          {NAV.map(([path, label]) => (
            <a key={path} href={`#/${path}`} aria-current={active === path ? 'page' : undefined}>
              {label}{path === 'zakupy' && count > 0 ? ` (${count})` : ''}
            </a>
          ))}
        </nav>
      </header>
      <main>
        {saveFailed && <p className="notice alert no-print" role="alert">{saveFailed}</p>}
        {screen}</main>
    </>
  )
}
