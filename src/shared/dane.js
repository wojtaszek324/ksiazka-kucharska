// Wspólne zasady danych książki: używa ich serwer na laptopie, skrypty i strona na GitHub Pages.
export const KEYS = ['zakupy', 'usuniete', 'kategorie', 'kategoriePrzepisow', 'podkategorie', 'przypisania', 'przepisy', 'produkty', 'ulubione']

export const isPlain = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)

// Dopisuje zmiany z jednego urządzenia, nie ruszając tego, co zapisały inne.
// Przepisy łączy po id; w słownikach null oznacza usunięcie wpisu.
export function mergeData(data, patch) {
  const next = { ...data }
  for (const key of KEYS.filter((k) => k in patch)) {
    const value = patch[key]
    if (key === 'przepisy') {
      const old = data.przepisy ?? []
      next.przepisy = [...old.map((r) => value.find((v) => v.id === r.id) ?? r), ...value.filter((v) => !old.some((r) => r.id === v.id))]
    } else if (isPlain(value)) {
      next[key] = Object.fromEntries(Object.entries({ ...data[key], ...value }).filter(([, v]) => v !== null))
    } else next[key] = value
  }
  return next
}

// Wersja publiczna (docs/ksiazka.json): bez listy zakupów i bez usuniętych przepisów.
export function publicData(data) {
  const { zakupy, ...rest } = data
  const deleted = rest.usuniete ?? []
  return { ...rest, przepisy: (rest.przepisy ?? []).filter((r) => !deleted.includes(r.id)) }
}

export const dataText = (data) => JSON.stringify(data, null, 2)
export const publicText = (data) => JSON.stringify(publicData(data))
