import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { bookApi } from './server/api.js'
import { readOnlySite } from './server/strona.js'

export default defineConfig(({ mode }) => ({
  // „strona” = wersja tylko do czytania na GitHub Pages, w folderze docs
  ...(mode === 'strona' ? { base: './', build: { outDir: 'docs', emptyOutDir: true } } : {}),
  plugins: [react(), mode === 'strona' ? readOnlySite() : bookApi()],
  server: { watch: { ignored: ['**/data-ksiazki/**', '**/zdjecia/**', '**/docs/**'] } },
}))
