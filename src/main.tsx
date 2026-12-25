import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './styles.css'

// After a deploy, an open page can ask for a file that no longer exists.
window.addEventListener('vite:preloadError', () => {
  if (sessionStorage.getItem('baseline.reloaded')) return
  sessionStorage.setItem('baseline.reloaded', '1')
  location.reload()
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Service worker: web/PWA only. Capacitor and Tauri serve files locally
// and do not need (or benefit from) an HTTP cache layer.
if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !location.hostname.startsWith('localhost')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => { /* offline support is optional */ })
  })
}
