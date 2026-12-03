import { useEffect, useState } from 'react'

// Hook: detecta si el navegador está online.
// Combina navigator.onLine con eventos online/offline.
export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  )

  useEffect(() => {
    const handleOnline = () => setIsOnline(true)
    const handleOffline = () => setIsOnline(false)

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  return isOnline
}

// ─────────────────────────────────────────────────────────────────────
// Cola de operaciones pendientes para sincronizar cuando vuelva internet
// ─────────────────────────────────────────────────────────────────────
// Cuando una llamada a Supabase falle por estar offline, podemos encolar
// la operación aquí y reintentarla cuando vuelva la conexión.

const QUEUE_KEY = 'ricopan_sync_queue'

export function getPendingQueue() {
  try {
    const raw = localStorage.getItem(QUEUE_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

export function savePendingQueue(queue) {
  try {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(queue))
  } catch {
    // ignorar
  }
}

// Determina si un error de Supabase es por falta de red (encolable)
// vs un error de validación/RPC (no encolable, hay que avisar al usuario).
export function isNetworkError(error) {
  if (!error) return false
  const msg = (error.message || '').toLowerCase()
  return (
    msg.includes('failed to fetch') ||
    msg.includes('network') ||
    msg.includes('networkerror') ||
    msg.includes('timeout') ||
    msg.includes('offline') ||
    msg.includes('econnreset') ||
    msg.includes('no internet') ||
    error.name === 'TypeError' // fetch failures suelen lanzar TypeError
  )
}

export function enqueueOperation(operation) {
  const queue = getPendingQueue()
  // Evitar duplicados exactos (mismo type + payload)
  const exists = queue.some((op) =>
    op.type === operation.type &&
    JSON.stringify(op.payload) === JSON.stringify(operation.payload)
  )
  if (exists) return
  queue.push({
    ...operation,
    id: `op_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    queuedAt: new Date().toISOString()
  })
  savePendingQueue(queue)
}

export function clearOperation(id) {
  const queue = getPendingQueue().filter((op) => op.id !== id)
  savePendingQueue(queue)
}

export function getPendingCount() {
  return getPendingQueue().length
}

// Hook: procesa la cola cuando vuelve la conexión
export function useSyncOnReconnect(processFn) {
  const isOnline = useOnlineStatus()
  useEffect(() => {
    if (!isOnline) return
    const queue = getPendingQueue()
    if (queue.length === 0) return

    let cancelled = false
    ;(async () => {
      for (const op of queue) {
        if (cancelled) return
        try {
          await processFn(op)
          clearOperation(op.id)
        } catch {
          // Si vuelve a fallar, dejamos la operación en la cola
          // para el próximo intento
          break
        }
      }
    })()

    return () => { cancelled = true }
  }, [isOnline, processFn])
}
