import React from 'react'
import { useRicoPan } from '../context/RicoPanContext'
import { modoLocal, supabase } from '../supabaseClient'

export default function Sidebar() {
  const { 
    isMenuOpen, 
    setIsMenuOpen, 
    activeTab, 
    setActiveTab, 
    todayVentas, 
    setViewingVenta,
    handleLogout,
    confirm
  } = useRicoPan()

  const handleReiniciarDemo = async () => {
    setIsMenuOpen(false)
    const confirmado = await confirm(
      '¿Deseas restaurar los datos de prueba iniciales? Se perderán los cambios guardados en este dispositivo.',
      {
        title: 'Restaurar datos de prueba',
        confirmText: 'Sí, restaurar',
        cancelText: 'Cancelar',
        type: 'warning'
      }
    )
    if (confirmado) {
      supabase.reiniciarDemo()
      window.location.reload()
    }
  }

  return (
    <>
      {/* Overlay Translúcido (Z-30) */}
      <div 
        onClick={() => setIsMenuOpen(false)}
        className={`fixed inset-0 bg-stone-950/40 backdrop-blur-xs z-30 transition-opacity duration-300 ease-out ${isMenuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
      />

      {/* Panel del Menú Hamburguesa Lateral (Z-40) */}
      <div className={`fixed inset-y-0 left-0 w-64 bg-white p-4 pt-20 flex flex-col justify-between z-40 shadow-2xl transform transition-transform duration-300 ease-out ${isMenuOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        
        <div className="space-y-5">
          <p className="text-[10px] font-bold text-stone-400 uppercase tracking-widest px-3">Módulos</p>
          <nav className="space-y-1">
            {/* Ventas */}
            <button 
              onClick={() => { setActiveTab('sales'); setIsMenuOpen(false); }}
              className={`w-full flex items-center justify-start space-x-3 py-3 px-3 rounded-xl transition-all cursor-pointer text-sm font-semibold text-left ${activeTab === 'sales' ? 'bg-orange-50 text-orange-800' : 'text-stone-600 hover:bg-stone-50 hover:text-stone-900'}`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.25}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 002 2h2a2 2 0 002-2z" />
              </svg>
              <span>Reporte del Negocio</span>
            </button>

            {/* Ventas de Panes desde la Casa */}
            <button
              onClick={() => { setActiveTab('bread_count'); setIsMenuOpen(false); }}
              className={`w-full flex items-center justify-start space-x-3 py-3 px-3 rounded-xl transition-all cursor-pointer text-sm font-semibold text-left ${activeTab === 'bread_count' ? 'bg-orange-50 text-orange-800' : 'text-stone-600 hover:bg-stone-50 hover:text-stone-900'}`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.25}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
              </svg>
              <span>Ventas de Panes desde la Casa</span>
            </button>

            {/* Ventas de Hoy */}
            <button
              onClick={() => { setActiveTab('today_sales'); setViewingVenta(null); setIsMenuOpen(false); }}
              className={`w-full flex items-center justify-start space-x-3 py-3 px-3 rounded-xl transition-all cursor-pointer text-sm font-semibold text-left ${activeTab === 'today_sales' ? 'bg-orange-50 text-orange-800' : 'text-stone-600 hover:bg-stone-50 hover:text-stone-900'}`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.25}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 17v-2a2 2 0 012-2h2a2 2 0 012 2v2M7 7h10M7 7a2 2 0 00-2 2v9a2 2 0 002 2h10a2 2 0 002-2V9a2 2 0 00-2-2M9 7V5a2 2 0 012-2h2a2 2 0 012 2v2" />
              </svg>
              <span>Ventas de Hoy</span>
              {todayVentas.length > 0 && (
                <span className="ml-auto bg-orange-500 text-white text-[10px] font-black px-2 py-0.5 rounded-full">
                  {todayVentas.length}
                </span>
              )}
            </button>

            {/* Producido de Hoy */}
            <button
              onClick={() => { setActiveTab('today_production'); setIsMenuOpen(false); }}
              className={`w-full flex items-center justify-start space-x-3 py-3 px-3 rounded-xl transition-all cursor-pointer text-sm font-semibold text-left ${activeTab === 'today_production' ? 'bg-orange-50 text-orange-800' : 'text-stone-600 hover:bg-stone-50 hover:text-stone-900'}`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.25}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
              </svg>
              <span>Producido de Hoy</span>
            </button>

            {/* Entregar y Recibir a Vendedores */}
            <button
              onClick={() => { setActiveTab('deliver_receive'); setIsMenuOpen(false); }}
              className={`w-full flex items-center justify-start space-x-3 py-3 px-3 rounded-xl transition-all cursor-pointer text-sm font-semibold text-left ${activeTab === 'deliver_receive' ? 'bg-orange-50 text-orange-800' : 'text-stone-600 hover:bg-stone-50 hover:text-stone-900'}`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.25}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
              </svg>
              <span>Entregar y Recibir</span>
            </button>

            {/* Libreta de Ventas */}
            <button
              onClick={() => { setActiveTab('libreta'); setIsMenuOpen(false); }}
              className={`w-full flex items-center justify-start space-x-3 py-3 px-3 rounded-xl transition-all cursor-pointer text-sm font-semibold text-left ${activeTab === 'libreta' ? 'bg-orange-50 text-orange-800' : 'text-stone-600 hover:bg-stone-50 hover:text-stone-900'}`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.25}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
              <span>Libreta</span>
            </button>

            {/* Agregar Panes */}
            <button 
              onClick={() => { setActiveTab('add_bread'); setIsMenuOpen(false); }}
              className={`w-full flex items-center justify-start space-x-3 py-3 px-3 rounded-xl transition-all cursor-pointer text-sm font-semibold text-left ${activeTab === 'add_bread' ? 'bg-orange-50 text-orange-800' : 'text-stone-600 hover:bg-stone-50 hover:text-stone-900'}`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.25}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>Agregar Panes</span>
            </button>

            {/* Gestionar Catálogo */}
            <button 
              onClick={() => { setActiveTab('manage_breads'); setIsMenuOpen(false); }}
              className={`w-full flex items-center justify-start space-x-3 py-3 px-3 rounded-xl transition-all cursor-pointer text-sm font-semibold text-left ${activeTab === 'manage_breads' ? 'bg-orange-50 text-orange-800' : 'text-stone-600 hover:bg-stone-50 hover:text-stone-900'}`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.25}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              <span>Gestionar Catálogo</span>
            </button>

            {/* Gastos y Proveedores */}
            <button 
              onClick={() => { setActiveTab('expenses'); setIsMenuOpen(false); }}
              className={`w-full flex items-center justify-start space-x-3 py-3 px-3 rounded-xl transition-all cursor-pointer text-sm font-semibold text-left ${activeTab === 'expenses' ? 'bg-orange-50 text-orange-800' : 'text-stone-600 hover:bg-stone-50 hover:text-stone-900'}`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.25}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>Gastos y Proveedores</span>
            </button>
          </nav>
        </div>

        {/* Botón Salir / Restaurar demo */}
        {modoLocal ? (
          <button
            onClick={handleReiniciarDemo}
            className="w-full flex items-center justify-start space-x-3 py-3 px-3 rounded-xl text-amber-700 hover:bg-amber-50 hover:text-amber-800 transition-all font-semibold cursor-pointer text-sm border border-transparent hover:border-amber-100 text-left"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.25}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            <span>Restaurar datos de prueba</span>
          </button>
        ) : (
          <button 
            onClick={() => { setIsMenuOpen(false); handleLogout(); }}
            className="w-full flex items-center justify-start space-x-3 py-3 px-3 rounded-xl text-rose-600 hover:bg-rose-50 hover:text-rose-700 transition-all font-semibold cursor-pointer text-sm border border-transparent hover:border-rose-100 text-left"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.25}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            <span>Cerrar Sesión</span>
          </button>
        )}
      </div>
    </>
  )
}
