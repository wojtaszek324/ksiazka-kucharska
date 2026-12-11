// Łączy zmiany zapisane na stronie (telefon → GitHub) ze zmianami z laptopa.
// Używa go `npm run pobierz` i `npm run publikuj`. Nic nie ginie: przy konflikcie wygrywa laptop,
// ale tylko dla tego samego przepisu lub wpisu, który zmieniono w obu miejscach.
import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'
import { KEYS, isPlain } from '../src/shared/dane.js'
import { readData, writeData } from '../server/data.js'

const FILE = 'data-ksiazki/ksiazka.json'
const git = (...args) => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
const show = (ref) => { try { return JSON.parse(git('show', `${ref}:${FILE}`)) } catch { return {} } }
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)

// Trójstronne łączenie: base = ostatnia wspólna wersja, local = laptop, remote = GitHub.
function pick(base, local, remote, conflicts, label) {
  if (same(local, base)) return remote
  if (same(remote, base) || same(local, remote)) return local
  conflicts.push(label)
  return local
}

export function merge3(base, local, remote) {
  const out = {}
  const conflicts = []
  for (const key of KEYS) {
    const [b, l, r] = [base[key], local[key], remote[key]]
    if (key === 'przepisy') {
      const ids = [...new Set([...(r ?? []), ...(l ?? [])].map((x) => x.id))]
      const find = (list, id) => (list ?? []).find((x) => x.id === id)
      out.przepisy = ids.map((id) => pick(find(b, id), find(l, id), find(r, id), conflicts, `przepis „${(find(l, id) ?? find(r, id)).title}”`)).filter(Boolean)
    } else if (isPlain(l) || isPlain(r)) {
      const keys = [...new Set([...Object.keys(r ?? {}), ...Object.keys(l ?? {})])]
      out[key] = Object.fromEntries(keys.map((k) => [k, pick(b?.[k], l?.[k], r?.[k], conflicts, key)]).filter(([, v]) => v !== undefined))
    } else {
      const v = pick(b, l, r, conflicts, key)
      if (v !== undefined) out[key] = v
    }
  }
  return { data: out, conflicts: [...new Set(conflicts)] }
}

export function synchronize() {
  try { git('fetch', '--quiet', 'origin') } catch (e) {
    throw new Error(`Nie udało się połączyć z GitHubem: ${e.stderr || e.message}`)
  }
  const behind = Number(git('rev-list', '--count', 'HEAD..origin/main').trim())
  if (!behind) return { behind: 0, conflicts: [] }
  const ahead = Number(git('rev-list', '--count', 'origin/main..HEAD').trim())
  const base = show(git('merge-base', 'HEAD', 'origin/main').trim())
  const { data, conflicts } = merge3(base, readData(), show('origin/main'))
  if (ahead) {
    // Niewysłane commity z laptopa: zostawiamy ich zmiany w plikach i ustawiamy się na wersji z GitHuba
    // (telefon zmienia tylko dane i stronę, więc kod z laptopa zostaje nietknięty).
    const added = git('diff', '--name-only', '--diff-filter=A', 'origin/main...HEAD').split('\n').filter(Boolean)
    git('reset', '--mixed', '--quiet', 'origin/main')
    if (added.length) git('add', '--', ...added) // nowe pliki z tych commitów nie mogą zniknąć z projektu
    git('checkout', 'origin/main', '--', 'docs')
  } else {
    // Zmiany telefonu dotyczą tylko danych i strony: przywracamy te pliki i przesuwamy się do wersji z GitHuba.
    git('checkout', 'HEAD', '--', FILE, 'docs')
    git('merge', '--ff-only', '--quiet', 'origin/main')
  }
  writeData(data)
  return { behind, conflicts }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const { behind, conflicts } = synchronize()
    console.log(behind ? `Pobrano zmiany ze strony (${behind}).` : 'Laptop ma już najnowsze zmiany.')
    if (conflicts.length) console.log(`Zmienione w obu miejscach (zostawiono wersję z laptopa): ${conflicts.join(', ')}`)
  } catch (e) {
    console.error(e.message)
    process.exit(1)
  }
}
