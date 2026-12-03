import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { esNativo } from './lib/nativo'

// Registrar Service Worker SOLO en producción.
// En DEV, la SW cachea módulos /src/* de sesiones anteriores con paths
// viejos de imports de React, creando 2 copias de React en memoria
// → "Invalid hook call" / TypeError: Cannot read properties of null.
// En producción los bundles están precompilados (no hay /src/* paths)
// así que la SW puede cachear de forma segura.
if ('serviceWorker' in navigator) {
  if (esNativo()) {
    // En la APK los archivos ya son locales: desregistrar cualquier SW previo
    navigator.serviceWorker.getRegistrations()
      .then((registrations) => Promise.all(registrations.map((reg) => reg.unregister())))
      .catch((err) => console.warn('No se pudo desregistrar el Service Worker:', err))
  } else if (!import.meta.env.DEV) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' })
        .then((reg) => {
          if (reg.waiting) {
            reg.waiting.postMessage({ type: 'SKIP_WAITING' })
          }
          reg.addEventListener('updatefound', () => {
            const newWorker = reg.installing
            if (!newWorker) return
            newWorker.addEventListener('statechange', () => {
              if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                newWorker.postMessage({ type: 'SKIP_WAITING' })
              }
            })
          })
        })
        .catch((err) => console.error('Error al registrar Service Worker:', err))
    })
  }
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
