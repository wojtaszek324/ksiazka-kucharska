import { useEffect, useRef, useState } from 'react'
import { READ_ONLY } from '../storage.js'
import { pageOf } from '../data/recipes.js'
import { LeftContent, RightContent } from '../components/RecipePages.jsx'

const FLIP_MS = 850 // czas obrotu kartki, taki sam jak w styles.css

function Page({ side, recipe, recipes, className = '' }) {
  const Content = side === 'left' ? LeftContent : RightContent
  return (
    <article className={`page ${side} ${className}`}>
      <Content recipe={recipe} />
      <span className="folio">{pageOf(recipes, recipe.id) + (side === 'left' ? 0 : 1)}</span>
    </article>
  )
}

export default function Book({ recipes, id, list, toggle, removeRecipe }) {
  const index = recipes.findIndex((r) => r.id === id)
  const [flip, setFlip] = useState(null) // { to, dir } w trakcie przewracania
  const [mode, setMode] = useState(() => localStorage.getItem('widok') || 'ksiazka')
  const [narrow, setNarrow] = useState(() => matchMedia('(max-width: 820px)').matches)
  const startX = useRef(null)

  useEffect(() => localStorage.setItem('widok', mode), [mode])
  useEffect(() => {
    const mq = matchMedia('(max-width: 820px)')
    const on = () => setNarrow(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])

  const spread = mode === 'ksiazka' && !narrow
  const recipe = recipes[index]

  const go = (dir) => {
    const to = index + dir
    if (flip || to < 0 || to >= recipes.length) return
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!spread || calm) { window.location.hash = `#/przepis/${recipes[to].id}`; return }
    setFlip({ to, dir })
  }

  // Po zakończeniu obrotu zmieniamy adres i zdejmujemy ruchomą kartkę.
  useEffect(() => {
    if (!flip) return
    const t = setTimeout(() => { window.location.hash = `#/przepis/${recipes[flip.to].id}` }, FLIP_MS)
    return () => clearTimeout(t)
  }, [flip])
  useEffect(() => setFlip(null), [id])

  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest?.('input, select, textarea')) return
      if (e.key === 'ArrowRight') go(1)
      if (e.key === 'ArrowLeft') go(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const onUp = (e) => {
    if (startX.current === null) return
    const dx = e.clientX - startX.current
    startX.current = null
    if (Math.abs(dx) > 60 && !window.getSelection()?.toString()) go(dx < 0 ? 1 : -1)
  }

  const next = flip ? recipes[flip.to] : null
  const forward = flip?.dir === 1

  return (
    <>
      <div className="book-wrap no-print">
        <div className="toolbar">
          <div className="segmented" role="group" aria-label="Widok przepisu">
            <button aria-pressed={spread} disabled={narrow} onClick={() => setMode('ksiazka')}>Książka</button>
            <button aria-pressed={!spread} onClick={() => setMode('strona')}>Jedna strona</button>
          </div>
          <div className="actions">
            <button className="btn" aria-pressed={!!list[recipe.id]} onClick={() => toggle(recipe.id)}>
              {list[recipe.id] ? 'Na liście zakupów ✓' : 'Do zakupów'}
            </button>
            <a className="btn" href={`#/kalkulator/${recipe.id}`}>Makro</a>
            <button className="btn" onClick={() => window.print()}>Drukuj</button>
            {!READ_ONLY && <a className="btn" href={`#/edytuj/${recipe.id}`}>Edytuj</a>}
            {!READ_ONLY && <button className="btn" disabled={!!flip} onClick={() => removeRecipe(recipe.id)}>Usuń</button>}
          </div>
        </div>

        <div className="reader">
          <button className="turn" disabled={index === 0} onClick={() => go(-1)} aria-label="Poprzedni przepis">‹</button>
          <div className={spread ? 'book' : 'single'}
            onPointerDown={(e) => { startX.current = e.clientX }} onPointerUp={onUp}
            onPointerCancel={() => { startX.current = null }}>
            {spread ? (
              <>
                <Page recipes={recipes} side="left" recipe={flip && !forward ? next : recipe} />
                <Page recipes={recipes} side="right" recipe={flip && forward ? next : recipe} />
                {flip && (
                  <div className={`leaf ${forward ? 'forward' : 'backward'}`} aria-hidden="true">
                    <Page recipes={recipes} side="right" className="front" recipe={forward ? recipe : next} />
                    <Page recipes={recipes} side="left" className="back" recipe={forward ? next : recipe} />
                  </div>
                )}
              </>
            ) : (
              <article className="page one">
                <LeftContent recipe={recipe} />
                <RightContent recipe={recipe} />
              </article>
            )}
          </div>
          <button className="turn" disabled={index === recipes.length - 1} onClick={() => go(1)} aria-label="Następny przepis">›</button>
        </div>
        <p className="hint">{index + 1} / {recipes.length}</p>
      </div>

      <div className="print-only"><LeftContent recipe={recipe} /><RightContent recipe={recipe} /></div>
    </>
  )
}
