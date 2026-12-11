// Buduje stronę i wysyła ją na GitHub:  npm run publikuj
import { execFileSync, execSync } from 'node:child_process'

const git = (...args) => execFileSync('git', args, { stdio: 'inherit' })
try {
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
} catch {
  console.error('\nNie udało się opublikować. Przyczyna jest w komunikatach powyżej.')
  process.exit(1)
}
