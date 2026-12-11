// Zapis zmian ze strony na GitHub Pages prosto do repozytorium (GitHub API).
// Klucz dostępu jest tylko w tej przeglądarce i trafia wyłącznie do api.github.com.
import { dataText, mergeData, publicText } from './shared/dane.js'

const TOKEN = 'githubKlucz'
const DATA = 'data-ksiazki/ksiazka.json'
const PUBLIC = 'docs/ksiazka.json'
const BRANCH = 'main'

export const getToken = () => localStorage.getItem(TOKEN)
export const setToken = (t) => (t ? localStorage.setItem(TOKEN, t) : localStorage.removeItem(TOKEN))

// Repozytorium z adresu strony: <właściciel>.github.io/<repozytorium>/
export function repo() {
  const custom = localStorage.getItem('githubRepo') // np. „wlasciciel/repozytorium”
  if (custom) return custom
  return `${window.location.hostname.split('.')[0]}/${window.location.pathname.split('/')[1]}`
}

export class GitHubError extends Error {
  constructor(status, message) { super(message); this.status = status }
}

async function gh(path, { token = getToken(), raw = false, ...opts } = {}) {
  let res
  try {
    const api = localStorage.getItem('githubApi') || 'https://api.github.com' // inny adres tylko do testów
    res = await fetch(`${api}/repos/${repo()}${path}`, {
      cache: 'no-store',
      ...opts,
      headers: {
        Accept: raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'X-GitHub-Api-Version': '2022-11-28',
        ...(opts.body ? { 'Content-Type': 'application/json' } : {}),
      },
    })
  } catch { throw new GitHubError(0, 'Brak połączenia z GitHubem.') }
  if (res.status === 401) throw new GitHubError(401, 'Klucz GitHub jest nieprawidłowy lub wygasł.')
  if (res.status === 403 || res.status === 404) throw new GitHubError(res.status, 'Klucz nie ma dostępu do zapisu w tym repozytorium.')
  if (!res.ok) throw new GitHubError(res.status, `GitHub odpowiedział błędem ${res.status}.`)
  return raw ? res.text() : res.json()
}

// Sprawdza klucz: czy widzi repozytorium i może w nim zapisywać.
export async function checkToken(token) {
  const info = await gh('', { token })
  if (!info.permissions?.push) throw new GitHubError(403, 'Klucz nie ma uprawnienia do zapisu (Contents: Read and write).')
}

export const readDataFile = (ref = BRANCH) => gh(`/contents/${DATA}?ref=${ref}`, { raw: true })

// Jedna zmiana = jeden commit z plikiem danych i jego wersją publiczną.
export async function commitPatch(patch, message) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const ref = await gh(`/git/ref/heads/${BRANCH}`)
    const parent = ref.object.sha
    const data = mergeData(JSON.parse(await readDataFile(parent)), patch)
    const commit = await gh(`/git/commits/${parent}`)
    const blob = (path, content) => ({ path, mode: '100644', type: 'blob', content })
    const tree = await gh('/git/trees', {
      method: 'POST',
      body: JSON.stringify({ base_tree: commit.tree.sha, tree: [blob(DATA, dataText(data)), blob(PUBLIC, publicText(data))] }),
    })
    const created = await gh('/git/commits', { method: 'POST', body: JSON.stringify({ message, tree: tree.sha, parents: [parent] }) })
    try {
      await gh(`/git/refs/heads/${BRANCH}`, { method: 'PATCH', body: JSON.stringify({ sha: created.sha }) })
      return data
    } catch (e) {
      if (e.status !== 422) throw e // 422: ktoś zapisał w międzyczasie, próbujemy jeszcze raz
    }
  }
  throw new GitHubError(409, 'Nie udało się zapisać, bo książka zmieniała się w tym samym czasie. Spróbuj ponownie.')
}
