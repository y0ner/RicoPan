import React from 'react'
import { RicoPanProvider, useRicoPan } from './context/RicoPanContext'
import Sidebar from './components/Sidebar'
import Header from './components/Header'
import AlertModal from './components/AlertModal'
import ImageCropperModal from './components/ImageCropperModal'
import SalesTab from './tabs/SalesTab'
import SalesFromHomeTab from './tabs/SalesFromHomeTab'
import TodaySalesTab from './tabs/TodaySalesTab'
import DeliverReceiveTab from './tabs/DeliverReceiveTab'
import CatalogTab from './tabs/CatalogTab'
import ExpensesTab from './tabs/ExpensesTab'
import TodayProductionTab from './tabs/TodayProductionTab'
import LibretaTab from './tabs/LibretaTab'
import OfflineBanner from './components/OfflineBanner'
import { esNativo } from './lib/nativo'

function AppContent() {
  const {
    session,
    loading,
    showInstallScreen, setShowInstallScreen,
    loginEmail, setLoginEmail,
    loginPassword, setLoginPassword,
    loginLoading,
    showPassword, setShowPassword,
    rememberMe, setRememberMe,
    isInstallable, isiOSDevice, handleInstallClick,
    handleLogin, handleForgotPassword,
    activeTab
  } = useRicoPan()

  // VISTA 1: Carga inicial
  if (loading && !session) {
    return (
      <div className="min-h-screen bg-amber-50/40 text-stone-800 font-sans antialiased flex flex-col items-center justify-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-600"></div>
        <span className="text-sm text-stone-500 mt-4 font-medium">Cargando RicoPan...</span>
      </div>
    )
  }

  // VISTA 2: Pantalla de instalación
  if (showInstallScreen && !session && !esNativo()) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-amber-50 to-orange-100 text-stone-800 font-sans antialiased flex items-center justify-center p-4 animate-fade-in duration-300">
        <div className="bg-white/90 backdrop-blur-md p-6 rounded-3xl border border-amber-100 shadow-2xl max-w-sm w-full space-y-6 relative animate-fade-in">
          
          <button 
            onClick={() => setShowInstallScreen(false)}
            className="absolute top-4 left-4 p-2 text-stone-400 hover:text-amber-700 bg-stone-50 hover:bg-amber-50 rounded-full transition-all cursor-pointer animate-fade-in"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </button>

          <div className="text-center space-y-3 pt-4">
            <span className="text-4xl">📲</span>
            <h2 className="text-xl font-black text-amber-950 tracking-tight">Instalar RicoPan</h2>
            <p className="text-xs text-stone-500 font-medium">Úsala como una aplicación del teléfono para acceder rápido sin escribir la web</p>
          </div>

          <div className="border-t border-amber-100/60 pt-4 space-y-4">
            {isiOSDevice() ? (
              <div className="space-y-3">
                <p className="text-xs font-bold text-amber-900 bg-amber-50 px-3 py-1.5 rounded-lg">Instrucciones para iPhone (Safari):</p>
                <ol className="text-xs text-stone-600 space-y-3 pl-1">
                  <li className="flex items-start gap-2 animate-fade-in">
                    <span className="bg-amber-100 text-amber-800 font-bold rounded-full h-5 w-5 flex items-center justify-center text-[10px] shrink-0 mt-0.5">1</span>
                    <span>Presiona el botón de <strong>Compartir</strong> <span className="bg-stone-50 border border-stone-200 px-1 py-0.5 rounded text-[11px] font-mono">📤</span> en la barra inferior de Safari</span>
                  </li>
                  <li className="flex items-start gap-2 animate-fade-in">
                    <span className="bg-amber-100 text-amber-800 font-bold rounded-full h-5 w-5 flex items-center justify-center text-[10px] shrink-0 mt-0.5">2</span>
                    <span>Desliza hacia abajo y toca en <strong>'Añadir a la pantalla de inicio'</strong> <span className="bg-stone-50 border border-stone-200 px-1 py-0.5 rounded text-[11px] font-mono">➕</span></span>
                  </li>
                  <li className="flex items-start gap-2 animate-fade-in">
                    <span className="bg-amber-100 text-amber-800 font-bold rounded-full h-5 w-5 flex items-center justify-center text-[10px] shrink-0 mt-0.5">3</span>
                    <span>Toca en <strong>'Añadir'</strong> en la esquina superior derecha</span>
                  </li>
                </ol>
              </div>
            ) : (
              <div className="space-y-4">
                {isInstallable && (
                  <button
                    onClick={handleInstallClick}
                    className="w-full bg-amber-600 hover:bg-amber-700 text-white font-bold py-3 rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer text-base"
                  >
                    Instalar Directamente Ahora
                  </button>
                )}
                
                <div className="space-y-3">
                  <p className="text-xs font-bold text-amber-900 bg-amber-50 px-3 py-1.5 rounded-lg">Instalación Manual (Chrome):</p>
                  <ol className="text-xs text-stone-600 space-y-3 pl-1">
                    <li className="flex items-start gap-2">
                      <span className="bg-amber-100 text-amber-800 font-bold rounded-full h-5 w-5 flex items-center justify-center text-[10px] shrink-0 mt-0.5">1</span>
                      <span>Toca el icono de tres puntos <span className="bg-stone-50 border border-stone-200 px-1 py-0.5 rounded text-[11px] font-mono">⋮</span> en la esquina superior derecha</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="bg-amber-100 text-amber-800 font-bold rounded-full h-5 w-5 flex items-center justify-center text-[10px] shrink-0 mt-0.5">2</span>
                      <span>Selecciona <strong>'Instalar aplicación'</strong> o <strong>'Añadir a pant. de inicio'</strong></span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="bg-amber-100 text-amber-800 font-bold rounded-full h-5 w-5 flex items-center justify-center text-[10px] shrink-0 mt-0.5">3</span>
                      <span>Confirma el diálogo de instalación del sistema</span>
                    </li>
                  </ol>
                </div>
              </div>
            )}
          </div>

          <button 
            onClick={() => setShowInstallScreen(false)}
            className="w-full bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold py-2.5 rounded-xl transition-all cursor-pointer text-xs text-center block"
          >
            Volver al Login
          </button>
        </div>
      </div>
    )
  }

  // VISTA 3: Pantalla de Login (inputs 16px)
  if (!session) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-stone-50 via-amber-50/40 to-orange-100/30 text-stone-800 font-sans antialiased flex flex-col items-center justify-center p-4 space-y-5 relative overflow-hidden animate-fade-in">
        
        {/* Glow ambient background elements */}
        <div className="absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 w-72 h-72 rounded-full bg-orange-400/10 blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-1/4 right-1/4 translate-x-1/2 translate-y-1/2 w-80 h-80 rounded-full bg-amber-500/10 blur-3xl pointer-events-none"></div>
        
        <div className="bg-white/90 backdrop-blur-xl p-8 rounded-[2.5rem] border border-white/60 shadow-[0_20px_50px_rgba(217,119,6,0.04)] max-w-sm w-full space-y-6 transform transition-all hover:scale-[1.005] hover:shadow-[0_20px_50px_rgba(217,119,6,0.08)] relative z-10">
          <div className="text-center space-y-2">
            
            {/* Realistic Croissant Logo */}
            <div className="flex justify-center mb-1">
              <div className="w-20 h-20 bg-white rounded-2xl shadow-3xs flex items-center justify-center overflow-hidden p-1.5">
                <img 
                  src="/img/pan-portada.jpg" 
                  alt="Pan recién horneado" 
                  className="w-full h-full object-contain mix-blend-multiply brightness-[1.04]"
                />
              </div>
            </div>
            
            <h1 className="text-2xl font-black text-amber-950 tracking-tight">RicoPan</h1>
            <p className="text-xs text-stone-400 font-medium">Ingresa tus credenciales de administración</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-stone-500 mb-1">Correo Electrónico</label>
                <input 
                  type="email" 
                  placeholder="admin@ricopan.com" 
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  className="w-full bg-stone-50/80 border border-stone-200 rounded-2xl p-3.5 text-base focus:outline-none focus:border-orange-500 focus:bg-white transition-all font-semibold shadow-2xs"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-500 mb-1">Contraseña</label>
                <div className="relative">
                  <input 
                    type={showPassword ? "text" : "password"} 
                    placeholder="••••••••" 
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="w-full bg-stone-50/80 border border-stone-200 rounded-2xl p-3.5 text-base focus:outline-none focus:border-orange-500 focus:bg-white transition-all font-semibold shadow-2xs"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-stone-450 hover:text-orange-600 transition-colors"
                  >
                    {showPassword ? (
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      </svg>
                    ) : (
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.542-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.542 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs pt-1">
              <label className="flex items-center space-x-2 text-stone-550 font-semibold cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded text-orange-600 focus:ring-orange-500 border-stone-300 h-4.5 w-4.5"
                />
                <span>Recordar sesión</span>
              </label>
              
              <button 
                type="button" 
                onClick={handleForgotPassword}
                className="text-orange-650 hover:text-orange-700 font-bold transition-all hover:underline"
              >
                ¿Olvidaste tu contraseña?
              </button>
            </div>

            <button 
              type="submit" 
              disabled={loginLoading}
              className="w-full bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 text-white font-extrabold py-4 rounded-2xl shadow-lg shadow-orange-600/15 hover:shadow-orange-750/25 active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 text-base"
            >
              {loginLoading ? (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
              ) : 'Iniciar Sesión'}
            </button>
          </form>
        </div>

        {!esNativo() && (
          <button 
            onClick={() => setShowInstallScreen(true)}
            className="text-xs text-orange-700 hover:text-orange-950 font-black transition-all bg-white/60 hover:bg-white/80 px-5 py-3 rounded-full border border-orange-100/50 shadow-2xs cursor-pointer flex items-center gap-1.5 backdrop-blur-md relative z-10 hover:scale-[1.01]"
          >
            <span>📲</span> Instalar RicoPan en este Celular
          </button>
        )}

      </div>
    )
  }

  // VISTA 4: Dashboard Principal
  return (
    <div className="min-h-screen bg-stone-50/60 text-stone-800 font-sans antialiased">

      {/* Banner de estado offline / sincronización */}
      <OfflineBanner />

      {/* Header */}
      <Header />

      {/* Sidebar Overlay and Drawer */}
      <Sidebar />

      {/* Contenido Principal */}
      <main className="max-w-4xl mx-auto px-4 py-6 pb-24">
        <div className="animate-fade-in">
          {activeTab === 'sales' && <SalesTab />}
          {activeTab === 'bread_count' && <SalesFromHomeTab />}
          {activeTab === 'today_sales' && <TodaySalesTab />}
          {activeTab === 'deliver_receive' && <DeliverReceiveTab />}
          {(activeTab === 'add_bread' || activeTab === 'manage_breads') && <CatalogTab />}
          {activeTab === 'expenses' && <ExpensesTab />}
          {activeTab === 'today_production' && <TodayProductionTab />}
          {activeTab === 'libreta' && <LibretaTab />}
        </div>
      </main>

      {/* Custom Alert Overlay Modal */}
      <AlertModal />

      {/* Recortador de Imagen de Pan */}
      <ImageCropperModal />

    </div>
  )
}

export default function App() {
  return (
    <RicoPanProvider>
      <AppContent />
    </RicoPanProvider>
  )
}
