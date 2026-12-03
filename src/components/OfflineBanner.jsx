import React, { useEffect, useState } from 'react'
import { useOnlineStatus, getPendingCount } from '../lib/offline'

export default function OfflineBanner() {
  const isOnline = useOnlineStatus()
  const [pendingCount, setPendingCount] = useState(getPendingCount)
  const [showReconnected, setShowReconnected] = useState(false)
  const [wasOffline, setWasOffline] = useState(false)

  // Refrescar contador de operaciones pendientes periódicamente
  useEffect(() => {
    const interval = setInterval(() => setPendingCount(getPendingCount()), 2000)
    return () => clearInterval(interval)
  }, [])

  // Detectar transición de offline → online para mostrar mensaje de "sincronizado"
  useEffect(() => {
    if (!isOnline) {
      setWasOffline(true)
      setShowReconnected(false)
    } else if (wasOffline) {
      setShowReconnected(true)
      const t = setTimeout(() => setShowReconnected(false), 3000)
      return () => clearTimeout(t)
    }
  }, [isOnline, wasOffline])

  // Si todo está bien (online, sin pendientes, sin reconectar), no mostrar nada
  if (isOnline && pendingCount === 0 && !showReconnected) return null

  if (!isOnline) {
    return (
      <div className="fixed top-0 left-0 right-0 z-[60] bg-amber-500 text-white text-xs font-bold px-4 py-2.5 flex items-center justify-center gap-2 shadow-md animate-fade-in">
        <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M18.364 5.636a9 9 0 010 12.728M5.636 18.364a9 9 0 010-12.728M12 9v4m0 4h.01" />
        </svg>
        <span className="truncate">
          Sin conexión a internet · trabajando en modo local
          {pendingCount > 0 && (
            <span className="ml-2 bg-white/25 px-2 py-0.5 rounded-full text-[10px]">
              {pendingCount} {pendingCount === 1 ? 'cambio pendiente' : 'cambios pendientes'} de subir
            </span>
          )}
        </span>
      </div>
    )
  }

  // Online pero con operaciones pendientes de sincronizar
  if (isOnline && pendingCount > 0 && !showReconnected) {
    return (
      <div className="fixed top-0 left-0 right-0 z-[60] bg-blue-500 text-white text-xs font-bold px-4 py-2.5 flex items-center justify-center gap-2 shadow-md animate-fade-in">
        <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 shrink-0 animate-spin" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
        </svg>
        <span className="truncate">
          Sincronizando {pendingCount} {pendingCount === 1 ? 'cambio' : 'cambios'} con la nube…
        </span>
      </div>
    )
  }

  // Acaba de reconectarse
  if (showReconnected) {
    return (
      <div className="fixed top-0 left-0 right-0 z-[60] bg-emerald-500 text-white text-xs font-bold px-4 py-2.5 flex items-center justify-center gap-2 shadow-md animate-fade-in">
        <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
        </svg>
        <span className="truncate">
          {pendingCount > 0
            ? `Sincronizado · ${pendingCount} ${pendingCount === 1 ? 'cambio subido' : 'cambios subidos'}`
            : 'Conexión restablecida'}
        </span>
      </div>
    )
  }

  return null
}
