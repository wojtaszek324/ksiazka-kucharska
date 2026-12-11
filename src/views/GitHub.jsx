// Włączenie edycji na stronie: klucz dostępu do repozytorium na GitHubie.
import { useState } from 'react'
import { checkToken, getToken, repo, setToken } from '../github.js'

export default function GitHub() {
  const [token, setValue] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const connected = !!getToken()
  const name = repo().split('/')[1]

  const connect = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await checkToken(token.trim())
      setToken(token.trim())
      window.location.hash = '#/'
      window.location.reload()
    } catch (err) { setError(err.message) }
    setBusy(false)
  }
  const disconnect = () => {
    setToken(null)
    window.location.hash = '#/'
    window.location.reload()
  }

  if (connected) return (
    <section className="sheet">
      <h1>Edycja włączona</h1>
      <p className="lead">Zmiany z tego urządzenia zapisują się w repozytorium {repo()}. Na stronie pojawiają się po 1–2 minutach.</p>
      <p className="lead">Odłączenie usuwa klucz z tego urządzenia. Sam klucz unieważnisz na GitHubie, w ustawieniach Personal access tokens.</p>
      <div className="actions"><button className="btn" onClick={disconnect}>Odłącz to urządzenie</button></div>
    </section>
  )

  return (
    <section className="sheet">
      <h1>Włącz edycję</h1>
      <p className="lead">Żeby dodawać i zmieniać przepisy na tej stronie, połącz ją ze swoim kontem GitHub. Robisz to raz na każdym urządzeniu.</p>
      <h2>Utwórz klucz</h2>
      <ol className="steps">
        <li>Otwórz <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noreferrer">nowy klucz dostępu na GitHubie</a> i zaloguj się.</li>
        <li>Nazwa: np. „Książka kucharska”. Ważność: dowolna, np. rok.</li>
        <li>Repository access: <b>Only select repositories</b>, wybierz <b>{name}</b>.</li>
        <li>Permissions → Repository permissions → <b>Contents: Read and write</b>.</li>
        <li>Kliknij <b>Generate token</b> i skopiuj klucz.</li>
      </ol>
      <h2>Wklej klucz</h2>
      <form className="form" onSubmit={connect}>
        <label className="wide">Klucz dostępu
          <input type="password" autoComplete="off" spellCheck="false" value={token} onChange={(e) => setValue(e.target.value)} />
        </label>
        {error && <p className="notice wide" role="alert">{error}</p>}
        <div className="wide"><button className="btn primary" disabled={!token.trim() || busy}>{busy ? 'Sprawdzam…' : 'Połącz'}</button></div>
      </form>
      <p className="hint left">Klucz zostaje tylko w tym urządzeniu i jest wysyłany wyłącznie do GitHuba. Każdy, kto ma dostęp do tego urządzenia, będzie mógł zmieniać książkę.</p>
    </section>
  )
}
