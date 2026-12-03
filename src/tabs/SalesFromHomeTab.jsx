import React, { useState } from 'react'
import { useRicoPan } from '../context/RicoPanContext'
import QuickAddModal from '../components/QuickAddModal'

export default function SalesFromHomeTab() {
  const {
    panes,
    conteoView, setConteoView,
    sellerPriceFilter, setSellerPriceFilter,
    todayCounts, updateBreadCount, resetTodayCounts,
    ventaTipo, setVentaTipo,
    savedVentaId, saveVenta,
    todayVentas, setActiveTab, setViewingVenta,
    formatPrice, formatCurrency, ventaTipoLabel,
    getBreadMetadata, getPrecioUnitario, formatFechaLarga
  } = useRicoPan()

  // Estado del modal de suma rápida
  const [quickAddPan, setQuickAddPan] = useState(null)

  const handleQuickAdd = (qty) => {
    if (!quickAddPan) return
    // Consolida en updateBreadCount (es la única dueña del conteo)
    // — evita el bypass que guardaba fecha UTC en localStorage con toISOString()
    updateBreadCount(quickAddPan.id, qty)
    setQuickAddPan(null)
  }

  if (panes.length === 0) {
    return (
      <div className="bg-white rounded-3xl border border-stone-100 p-8 text-center space-y-4 max-w-md mx-auto shadow-xs">
        <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center text-3xl mx-auto">🥖</div>
        <h3 className="font-black text-amber-950 text-base">¿Aún no tienes panes?</h3>
        <p className="text-xs text-stone-500 leading-relaxed">
          Para poder llevar a cabo el conteo, primero debes agregar tus productos al catálogo.
        </p>
        <button
          onClick={() => setActiveTab('add_bread')}
          className="bg-amber-500 hover:bg-amber-600 text-white font-bold px-5 py-2.5 rounded-xl text-xs shadow-md transition-all cursor-pointer"
        >
          Ir a Agregar Panes
        </button>
      </div>
    )
  }

  return (
    <section className="space-y-4 animate-fade-in">
      {/* Tabs internos Contar / Reporte */}
      <div className="bg-stone-100 p-1.5 rounded-3xl flex gap-1.5 shadow-xs">
        <button
          id="btn-tab-contar"
          onClick={() => setConteoView('count')}
          className={`flex-1 py-3 rounded-2xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${conteoView === 'count' ? 'bg-white text-orange-600 shadow-sm' : 'text-stone-500 hover:text-stone-700 bg-transparent'}`}
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <rect x="5" y="3" width="14" height="18" rx="2" stroke="currentColor" />
            <path d="M9 7h6M9 11h6M9 15h4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span>Contar</span>
        </button>
        <button
          id="btn-tab-reporte"
          onClick={() => setConteoView('report')}
          className={`flex-1 py-3 rounded-2xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${conteoView === 'report' ? 'bg-white text-orange-600 shadow-sm' : 'text-stone-500 hover:text-stone-700 bg-transparent'}`}
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 20V12m6 8V8m6 12V4" />
          </svg>
          <span>Factura</span>
        </button>
      </div>

      {/* Filtros por precio de vendedor */}
      {conteoView === 'count' && (() => {
        const uniquePrices = [...new Set(panes.map(p => parseFloat(p.precio_unitario)))]
          .sort((a, b) => a - b)
        if (uniquePrices.length <= 1) return null
        return (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
            <span className="text-[10px] font-bold text-stone-400 uppercase shrink-0 mr-1">Filtrar:</span>
            <button
              onClick={() => setSellerPriceFilter(null)}
              className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer ${sellerPriceFilter === null ? 'bg-orange-600 text-white border-orange-600 shadow-sm' : 'bg-white text-stone-600 border-stone-200 hover:border-orange-300'}`}
            >
              Todos
            </button>
            {uniquePrices.map(price => (
              <button
                key={price}
                onClick={() => setSellerPriceFilter(price)}
                className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer ${sellerPriceFilter === price ? 'bg-orange-600 text-white border-orange-600 shadow-sm' : 'bg-white text-stone-600 border-stone-200 hover:border-orange-300'}`}
              >
                $ {formatPrice(price)}
              </button>
            ))}
          </div>
        )
      })()}

      {conteoView === 'count' ? (
        /* =================== TAB: CONTAR =================== */
        <div className="space-y-4">
          {panes
            .filter(pan => sellerPriceFilter === null || parseFloat(pan.precio_unitario) === sellerPriceFilter)
            .map((pan) => {
              const meta = getBreadMetadata(pan)
              const count = todayCounts[pan.id] || 0
              const pSeller = parseFloat(pan.precio_unitario)
              const pStore = parseFloat(meta.priceStore || pan.precio_unitario)

              return (
                <div
                  key={pan.id}
                  className="bg-white rounded-3xl border border-stone-100 p-4 shadow-xs flex items-stretch gap-4 transition-all hover:border-amber-200"
                >
                  {/* Imagen cuadrada a la izquierda */}
                  <div className="w-32 h-32 sm:w-36 sm:h-36 shrink-0 rounded-2xl overflow-hidden bg-stone-50 border border-stone-100">
                    {meta.photo ? (
                      <img
                        src={meta.photo}
                        alt={pan.nombre}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-amber-600 text-4xl">🥖</div>
                    )}
                  </div>

                  {/* Detalles a la derecha */}
                  <div className="flex-1 flex flex-col min-w-0">
                    <h3 className="font-bold text-stone-900 text-lg truncate">{pan.nombre}</h3>

                    {/* Precios Vendedor / Tienda */}
                    <div className="grid grid-cols-2 gap-3 mt-2.5 pb-3 border-b border-stone-100">
                      <div className="min-w-0">
                        <p className="text-[10px] text-stone-400 font-bold uppercase tracking-wider truncate">Vendido ($)</p>
                        <p className="text-base font-black text-stone-800 truncate">{pSeller}</p>
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] text-stone-400 font-bold uppercase tracking-wider truncate">Tienda ($)</p>
                        <p className="text-base font-black text-stone-800 truncate">{pStore}</p>
                      </div>
                    </div>

                    {/* Cantidad con selector [- valor +] */}
                    <div className="pt-2">
                      <div className="flex items-center justify-between mb-1.5">
                        <p className="text-xs text-stone-500 font-bold">Cantidad</p>
                        <button
                          onClick={() => setQuickAddPan(pan)}
                          className="text-[10px] font-black uppercase bg-orange-50 hover:bg-orange-100 text-orange-700 hover:text-orange-800 px-2 py-1 rounded-lg transition-all cursor-pointer flex items-center gap-1 border border-orange-100/60 hover:border-orange-200"
                          title="Sumar varias unidades a la vez"
                          aria-label={`Suma rápida para ${pan.nombre}`}
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="w-3 h-3 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                          </svg>
                          <span>Σ Sumar</span>
                        </button>
                      </div>
                      <div className="flex items-stretch gap-1 bg-stone-50 border border-stone-200 rounded-2xl p-1">
                        <button
                          onClick={() => updateBreadCount(pan.id, -1)}
                          className="w-10 rounded-xl bg-white flex items-center justify-center font-bold text-stone-500 hover:bg-stone-100 cursor-pointer text-lg transition-colors"
                          aria-label={`Restar una unidad de ${pan.nombre}`}
                        >
                          −
                        </button>
                        <span className="flex-1 flex items-center justify-center font-black text-stone-800 text-base">
                          {count}
                        </span>
                        <button
                          onClick={() => updateBreadCount(pan.id, 1)}
                          className="w-10 rounded-xl bg-amber-500 text-white flex items-center justify-center font-bold hover:bg-amber-600 cursor-pointer text-lg transition-colors"
                          aria-label={`Sumar una unidad de ${pan.nombre}`}
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
        </div>
      ) : (
        /* =================== TAB: REPORTE (factura de venta) =================== */
        <div className="space-y-4 animate-fade-in">
          {Object.values(todayCounts).some(c => c > 0) ? (
            (() => {
              const items = panes
                .filter(pan => todayCounts[pan.id] > 0)
                .map(pan => {
                  const meta = getBreadMetadata(pan)
                  return {
                    id: pan.id,
                    nombre: pan.nombre,
                    precio: getPrecioUnitario(pan),
                    qty: todayCounts[pan.id],
                    photo: meta?.photo || null
                  }
                })

              const totalUnidades = items.reduce((acc, i) => acc + i.qty, 0)
              const totalSoles = items.reduce((acc, i) => acc + i.precio * i.qty, 0)

              return (
                <>
                  <div className="relative bg-white rounded-[2rem] border border-stone-100 p-6 shadow-[0_8px_30px_rgb(0,0,0,0.02)]">
                    {/* Cabecera factura */}
                    <div className="flex items-center justify-between border-b border-stone-100 pb-5 mb-5">
                      <div>
                        <p className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">Factura</p>
                        <p className="text-xl font-extrabold text-stone-900 mt-1">{formatFechaLarga()}</p>
                      </div>
                      <div className="w-10 h-10 rounded-xl bg-white border border-stone-200 flex items-center justify-center text-stone-500 shrink-0 shadow-xs">
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 stroke-[2]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <rect x="3" y="4" width="18" height="18" rx="2" />
                          <path d="M16 2v4M8 2v4M3 10h18" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </div>
                    </div>

                    {/* Selector de tipo de venta */}
                    <div className="grid grid-cols-2 gap-3 mb-6">
                      <button
                        id="btn-tipo-vendedor"
                        onClick={() => setVentaTipo('vendedor')}
                        className={`py-3.5 px-4 rounded-2xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${ventaTipo === 'vendedor' ? 'bg-orange-600 text-white shadow-xs' : 'bg-stone-100/80 text-stone-600 hover:bg-stone-200/80'}`}
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                        <span>Vendedor</span>
                      </button>
                      <button
                        id="btn-tipo-tienda"
                        onClick={() => setVentaTipo('tienda')}
                        className={`py-3.5 px-4 rounded-2xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${ventaTipo === 'tienda' ? 'bg-orange-600 text-white shadow-xs' : 'bg-stone-100/80 text-stone-600 hover:bg-stone-200/80'}`}
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                        </svg>
                        <span>Tienda o Persona</span>
                      </button>
                    </div>

                    {/* Listado de tarjetas de productos */}
                    <div className="divide-y divide-stone-100">
                      {items.map(item => (
                        <div key={item.id} className="flex items-center gap-4 py-4">
                          {item.photo ? (
                            <img src={item.photo} alt={item.nombre} className="w-16 h-16 rounded-2xl object-cover bg-stone-100 shrink-0" />
                          ) : (
                            <div className="w-16 h-16 rounded-2xl bg-orange-50 text-orange-600 border border-orange-100 flex items-center justify-center text-2xl shrink-0">🥖</div>
                          )}
                          <div className="flex-1 flex justify-between items-start min-w-0">
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-stone-900 truncate">{item.nombre}</p>
                              <p className="text-xs text-stone-400 mt-0.5">{item.qty} unidades</p>
                              <p className="text-xs font-bold text-orange-600 mt-1">$ {formatPrice(item.precio)}</p>
                            </div>
                            <div className="text-right shrink-0">
                              <p className="text-xs text-stone-400 font-medium">x{item.qty}</p>
                              <p className="text-sm font-bold text-stone-950 mt-4">$ {formatPrice(item.precio * item.qty)}</p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Tarjeta TOTAL */}
                    <div className="bg-stone-50 rounded-2xl p-4 flex items-center justify-between mt-5">
                      <div>
                        <p className="text-[10px] font-bold text-orange-600 uppercase tracking-widest">Total</p>
                        <p className="text-xs font-bold text-stone-400 mt-1">{totalUnidades} unidades</p>
                      </div>
                      <p className="text-2xl font-black text-orange-600">{formatCurrency(totalSoles)}</p>
                    </div>
                  </div>

                  {/* Botón Guardar Venta + feedback */}
                  {savedVentaId ? (
                    <div className="bg-emerald-50 border border-emerald-200 rounded-3xl p-4 space-y-3 animate-fade-in mt-4">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-8 h-8 rounded-xl bg-emerald-500 text-white flex items-center justify-center text-base shrink-0">✓</span>
                        <div className="min-w-0">
                          <p className="text-sm font-black text-emerald-900">¡Venta guardada con éxito!</p>
                          <p className="text-[11px] text-emerald-700 mt-0.5">El conteo se reinició para que empieces otra venta</p>
                        </div>
                      </div>
                      <div className="bg-white/70 border border-emerald-200 rounded-2xl p-3 text-[11px] text-emerald-900 leading-snug">
                        💡 <strong>Para volver a ver esta factura:</strong> abre <strong>Ventas de Hoy</strong> en el menú lateral (☰) y tócala
                      </div>
                      <button
                        onClick={() => { setActiveTab('today_sales'); setViewingVenta(null) }}
                        className="w-full text-xs font-black text-white bg-emerald-600 hover:bg-emerald-700 px-3 py-2.5 rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        🧾 Ver en Ventas de Hoy
                      </button>
                    </div>
                  ) : (
                    <button
                      id="btn-guardar-venta"
                      onClick={saveVenta}
                      className="w-full bg-orange-600 hover:bg-orange-700 text-white font-bold py-4 rounded-2xl text-sm shadow-md transition-all cursor-pointer flex items-center justify-center gap-2 mt-4"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M8 4H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V8l-4-4H8z" />
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 20v-6a2 2 0 00-2-2H8a2 2 0 00-2 2v6M16 4v4H8V4" />
                      </svg>
                      <span>Guardar Venta ({ventaTipoLabel(ventaTipo)})</span>
                    </button>
                  )}
                </>
              )
            })()
          ) : (
            <div className="bg-white rounded-3xl border border-stone-100 p-8 text-center space-y-4 max-w-md mx-auto shadow-xs">
              <div className="w-14 h-14 rounded-2xl bg-amber-100 flex items-center justify-center text-2xl mx-auto">📊</div>
              <h3 className="font-black text-amber-950 text-base">Aún sin conteos</h3>
              <p className="text-xs text-stone-500 leading-relaxed">
                Ve a la pestaña <strong>Contar</strong> y registra las unidades de cada pan. La factura de venta se generará automáticamente con los totales.
              </p>
              <button
                onClick={() => setConteoView('count')}
                className="bg-amber-500 hover:bg-amber-600 text-white font-bold px-5 py-2.5 rounded-xl text-xs shadow-md transition-all cursor-pointer"
              >
                Ir a Contar Panes
              </button>
            </div>
          )}
        </div>
      )}

      {/* Modal de suma rápida */}
      <QuickAddModal
        open={!!quickAddPan}
        title={quickAddPan?.nombre}
        currentCount={quickAddPan ? (todayCounts[quickAddPan.id] || 0) : 0}
        onAdd={handleQuickAdd}
        onClose={() => setQuickAddPan(null)}
      />
    </section>
  )
}
