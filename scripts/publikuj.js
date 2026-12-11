// Pobiera zmiany ze strony, buduje stronę i wysyła ją na GitHub:  npm run publikuj
import { execFileSync, execSync } from 'node:child_process'
import { synchronize } from './synchronizuj.js'

const git = (...args) => execFileSync('git', args, { stdio: 'inherit' })
try {
  const { behind, conflicts } = synchronize()
  if (behind) console.log(`Pobrano zmiany ze strony (${behind}).`)
  if (conflicts.length) console.log(`Zmienione w obu miejscach (zostawiono wersję z laptopa): ${conflicts.join(', ')}`)
  execSync('npx vite build --mode strona', { stdio: 'inherit' })
  git('add', '-u') // tylko pliki, które już są w projekcie
  git('add', 'docs', 'data-ksiazki/ksiazka.json')
  try {
    execFileSync('git', ['diff', '--cached', '--quiet'])
  } catch {
    git('commit', '-m', `Aktualizacja książki ${new Date().toLocaleDateString('sv')}`)
  }
  git('push')
  console.log('\nGotowe. Zmiany pojawią się na stronie za kilka minut.')
} catch (e) {
  console.error(`\nNie udało się opublikować. ${e.message ?? ''}`)
  process.exit(1)
}
