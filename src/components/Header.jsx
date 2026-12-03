import React from 'react'
import { useRicoPan } from '../context/RicoPanContext'

export default function Header() {
  const { isMenuOpen, setIsMenuOpen, activeTab, tabSubtitles } = useRicoPan()

  return (
    <header className="sticky top-0 z-50 bg-white/85 backdrop-blur-md border-b border-stone-100 px-4 py-3.5 flex items-center justify-between shadow-2xs">
      
      {/* Botón Hamburguesa Animado */}
      <button 
        onClick={() => setIsMenuOpen(!isMenuOpen)}
        className="p-2 text-stone-500 hover:text-amber-800 focus:outline-none transition-colors cursor-pointer rounded-xl hover:bg-stone-50/50 relative z-50 animate-fade-in"
        aria-label={isMenuOpen ? "Cerrar menú" : "Abrir menú"}
      >
        <div className="w-5.5 h-4 flex flex-col justify-between items-center relative">
          <span className={`w-5.5 h-0.5 bg-current rounded-full transition-all duration-300 ease-out origin-left ${isMenuOpen ? 'rotate-45 translate-x-1 -translate-y-0.5' : ''}`}></span>
          <span className={`w-5.5 h-0.5 bg-current rounded-full transition-all duration-200 ease-out ${isMenuOpen ? 'opacity-0 scale-x-0' : ''}`}></span>
          <span className={`w-5.5 h-0.5 bg-current rounded-full transition-all duration-300 ease-out origin-left ${isMenuOpen ? '-rotate-45 translate-x-1 translate-y-0.5' : ''}`}></span>
        </div>
      </button>

      {/* Título de Cabecera Dinámico */}
      <div className="absolute left-1/2 -translate-x-1/2 pointer-events-none flex flex-col items-center max-w-[80vw]">
        <span className="text-lg font-black tracking-tight text-amber-950">RicoPan</span>
        <span className="text-[10px] font-bold text-stone-500 mt-0.5 truncate tracking-wide uppercase">
          {tabSubtitles[activeTab] || ''}
        </span>
      </div>

      <div className="w-10"></div>
    </header>
  )
}
