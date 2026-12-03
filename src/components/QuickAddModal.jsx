import React, { useState, useEffect, useLayoutEffect, useRef } from 'react'

export default function QuickAddModal({ open, title, subtitle, currentCount, onAdd, onClose }) {
  const [inputVal, setInputVal] = useState('')
  const inputRef = useRef(null)

  // Reset y autofocus al abrir — useLayoutEffect corre síncrono después del
  // mount, antes del paint. iOS Safari SOLO abre el teclado si el .focus()
  // ocurre dentro de la cadena del user gesture del tap en el botón Σ,
  // así que saltamos el setTimeout y llamamos focus directo. El atributo
  // autoFocus del <input> es el segundo respaldo.
  useLayoutEffect(() => {
    if (open) {
      setInputVal('')
      try { inputRef.current?.focus() } catch {}
    }
  }, [open])

  // Bloquear scroll del body mientras el modal está abierto
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [open])

  if (!open || title == null) return null

  const toAdd = parseInt(inputVal) || 0
  const finalCount = (currentCount || 0) + toAdd
  const valid = toAdd > 0

  const handleConfirm = () => {
    if (!valid) return
    onAdd(toAdd)
  }


  const handleClose = () => {
    setInputVal('')
    onClose()
  }

  return (
    <div className="fixed inset-0 z-[55] flex items-center justify-center p-3 sm:p-4 animate-fade-in">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-stone-900/40 backdrop-blur-xs"
        onClick={handleClose}
      ></div>

      {/* Modal centrado — funciona en mobile y desktop por igual */}
      {/* max-h-[calc(100dvh-1.5rem)] garantiza que cabe en el viewport visible */}
      <div className="relative bg-white w-full max-w-sm max-h-[calc(100dvh-1.5rem)] rounded-[2rem] border border-stone-100 shadow-2xl animate-scale-up flex flex-col overflow-hidden">
        {/* Header — fixed en la parte superior del modal */}
        <div className="flex items-start gap-3 p-5 pb-4 border-b border-stone-100">
          <div className="w-12 h-12 rounded-2xl bg-orange-100 text-orange-700 flex items-center justify-center text-xl shrink-0">
            ＋
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">Suma rápida</p>
            <h3 className="text-base font-extrabold text-stone-900 truncate">{title}</h3>
            {subtitle && (
              <p className="text-[11px] text-stone-500 font-semibold mt-0.5 truncate">{subtitle}</p>
            )}
          </div>
          <button
            onClick={handleClose}
            className="text-stone-500 hover:text-stone-800 bg-stone-100 hover:bg-stone-200 rounded-full p-2.5 transition-colors cursor-pointer shrink-0"
            aria-label="Cerrar"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Contenido scrollable */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3 overscroll-contain">
          {/* Estado actual */}
          <div className="bg-stone-50 border border-stone-100 rounded-2xl p-3.5 flex items-center justify-between">
            <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">Tienes ahora</span>
            <span className="text-2xl font-black text-stone-900">{currentCount}</span>
          </div>

          {/* Input grande */}
          <div>
            <label className="text-[10px] font-bold text-stone-400 uppercase tracking-widest block mb-1.5">
              Cantidad a sumar
            </label>
            <input
              ref={inputRef}
              autoFocus
              type="number"
              inputMode="numeric"
              min="0"
              placeholder="0"
              value={inputVal}
              onChange={(e) => {
                const v = e.target.value
                if (v === '' || /^\d+$/.test(v)) setInputVal(v)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && valid) handleConfirm()
                if (e.key === 'Escape') handleClose()
              }}
              className="w-full bg-white border-2 border-stone-200 focus:border-orange-500 rounded-2xl p-3 text-3xl font-black text-stone-900 text-center focus:outline-none transition-colors [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
            />
          </div>

          {/* Preview resultado */}
          <div className={`rounded-2xl p-3.5 border transition-colors flex items-center justify-between ${valid ? 'bg-gradient-to-br from-orange-50 to-amber-50 border-orange-100/60' : 'bg-stone-50 border-stone-100'}`}>
            <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">Quedará en</span>
            <div className="text-right">
              <p className={`text-2xl font-black ${valid ? 'text-orange-700' : 'text-stone-400'}`}>
                {valid ? finalCount : '—'}
              </p>
              {valid && (
                <p className="text-[10px] font-bold text-stone-500 mt-0.5">
                  {currentCount} + {toAdd}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Acciones — pinned al fondo del modal */}
        <div className="flex items-center gap-2 p-5 pt-3 border-t border-stone-100 bg-white">
          <button
            type="button"
            onClick={handleClose}
            className="flex-1 bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold py-3 rounded-2xl text-xs transition-all cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={!valid}
            className="flex-[2] bg-orange-600 hover:bg-orange-700 disabled:bg-stone-200 disabled:text-stone-400 text-white font-bold py-3 rounded-2xl text-xs shadow-md transition-all cursor-pointer disabled:cursor-not-allowed flex items-center justify-center gap-1.5"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            <span>Agregar{valid ? ` ${toAdd}` : ''}</span>
          </button>
        </div>
      </div>
    </div>
  )
}
