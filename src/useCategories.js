// Kategorie i podkategorie użytkownika, zapisywane przez storage.js.
import { useEffect, useState } from 'react'
import { load, save } from './storage.js'
import { recipes } from './data/recipes.js'

export const NO_CATEGORY = 'Bez kategorii'

// Na start: kategorie z pliku z przepisami. Ich id jest takie samo jak nazwa.
const initial = [...new Set(recipes.map((r) => r.category))].map((name) => ({ id: name, name }))

export function useCategories() {
  const [cats, setCats] = useState(() => load('kategorie', initial)) // [{ id, name }]
  const [assigned, setAssigned] = useState(() => load('kategoriePrzepisow', {})) // { idPrzepisu: idKategorii }
  const [subs, setSubs] = useState(() => load('podkategorie', [])) // [{ id, category: idKategorii, name }]
  const [subAssigned, setSubAssigned] = useState(() => load('przypisania', {})) // { idPrzepisu: idPodkategorii }

  useEffect(() => save('kategorie', cats), [cats])
  useEffect(() => save('kategoriePrzepisow', assigned), [assigned])
  useEffect(() => save('podkategorie', subs), [subs])
  useEffect(() => save('przypisania', subAssigned), [subAssigned])

  return {
    cats,
    addCat: (name) => setCats((all) => [...all, { id: `k${Date.now()}`, name }]),
    renameCat: (id, name) => setCats((all) => all.map((c) => (c.id === id ? { ...c, name } : c))),
    removeCat: (id) => {
      setCats((all) => all.filter((c) => c.id !== id))
      setSubs((all) => all.filter((s) => s.category !== id))
    },
    moveCat: (id, dir) => setCats((all) => {
      const i = all.findIndex((c) => c.id === id)
      const j = i + dir
      if (j < 0 || j >= all.length) return all
      const next = [...all]
      ;[next[i], next[j]] = [next[j], next[i]]
      return next
    }),
    assign: (recipeId, catId) => setAssigned((a) => ({ ...a, [recipeId]: catId })),
    subs,
    addSub: (catId, name) => setSubs((all) => [...all, { id: `p${Date.now()}`, category: catId, name }]),
    renameSub: (id, name) => setSubs((all) => all.map((s) => (s.id === id ? { ...s, name } : s))),
    removeSub: (id) => setSubs((all) => all.filter((s) => s.id !== id)),
    assignSub: (recipeId, subId) => setSubAssigned((a) => ({ ...a, [recipeId]: subId })),
    // Dopisuje przepisom aktualną kategorię i podkategorię, układa je jak w spisie treści.
    // Przepis z usuniętej kategorii trafia na koniec, do „Bez kategorii".
    arrange: (list) => {
      const pos = (r) => (r.categoryId ? cats.findIndex((c) => c.id === r.categoryId) : cats.length)
      const subPos = (r) => subs.findIndex((s) => s.id === r.subId) // -1 = bez podkategorii, na początku
      return list.map((r) => {
        const cat = cats.find((c) => c.id === (assigned[r.id] ?? r.category))
        const sub = subs.find((s) => s.id === subAssigned[r.id] && s.category === cat?.id)
        return { ...r, categoryId: cat?.id || '', subId: sub?.id || '', category: cat?.name || NO_CATEGORY }
      }).sort((a, b) => pos(a) - pos(b) || subPos(a) - subPos(b))
    },
  }
}
