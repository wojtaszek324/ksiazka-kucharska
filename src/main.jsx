import { createRoot } from 'react-dom/client'
import '@fontsource-variable/literata'
import '@fontsource-variable/figtree'
import './styles.css'
import App from './App.jsx'
import { STATIC, initStorage, load } from './storage.js'
import { products } from './data/products.js'

const root = createRoot(document.getElementById('root'))
initStorage().then(() => {
  Object.assign(products, load('produkty', {})) // produkty dodane przez użytkownika
  root.render(<App />)
}).catch((e) => {
  console.error(e)
  root.render(<p className="sheet">Nie udało się wczytać książki. {STATIC ? 'Sprawdź internet' : 'Uruchom ją poleceniem „npm run dev”'} i odśwież stronę.</p>)
})
