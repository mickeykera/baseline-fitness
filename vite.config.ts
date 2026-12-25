import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

/** Lists every built file in the service worker, so all screens work offline
 *  after one visit even though they load separately. */
function precache(): Plugin {
  return {
    name: 'baseline-precache',
    apply: 'build',
    closeBundle() {
      const assets = readdirSync('dist/assets').sort().map((f) => `./assets/${f}`)
      const build = createHash('sha256').update(assets.join() + readFileSync('dist/index.html')).digest('hex').slice(0, 10)
      const sw = readFileSync('dist/sw.js', 'utf8')
        .replace('__BUILD__', build)
        .replace('/* __ASSETS__ */', assets.map((a) => JSON.stringify(a)).join(', '))
      writeFileSync('dist/sw.js', sw)
    },
  }
}

// Relative base so the same build works on the web, inside Capacitor
// (file://) and inside Tauri without rebuilding.
export default defineConfig({
  base: './',
  plugins: [react(), precache()],
  build: {
    target: 'es2020',
    outDir: 'dist',
    sourcemap: false,
  },
  server: { port: 5173 },
})
