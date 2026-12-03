import React from 'react'
import { useRicoPan } from '../context/RicoPanContext'

export default function TodaySalesTab() {
  const {
    viewingVenta, setViewingVenta,
    todayVentas,
    formatHora, formatPrice, formatCurrency, ventaTipoLabel,
    deleteVenta, setActiveTab
  } = useRicoPan()

  return (
    <section className="space-y-4 animate-fade-in">
      {viewingVenta ? (
        /* ============ DETALLE DE UNA VENTA (factura) ============ */
        (() => {
          const v = viewingVenta

          return (
            <div className="space-y-4">
              <button
                onClick={() => setViewingVenta(null)}
                className="inline-flex items-center gap-1.5 text-stone-500 hover:text-orange-600 bg-white border border-stone-200 px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer"
              >
                ← Volver al listado
              </button>

              <div className="bg-white rounded-[2rem] border border-stone-100 p-6 shadow-[0_8px_30px_rgb(0,0,0,0.02)] space-y-6">
                <div className="flex items-center justify-between border-b border-stone-100 pb-5">
                  <div>
                    <h3 className="text-xl font-extrabold text-stone-900">Factura Guardada</h3>
                    <p className="text-[10px] text-stone-400 font-bold uppercase mt-1">
                      Registrada a las {formatHora(v.timestamp)}
                    </p>
                  </div>
                  <span className="text-2xl">🧾</span>
                </div>

                {/* Tipo de venta */}
                <div className="grid grid-cols-2 gap-3">
                  <div className={`py-3 px-4 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 ${v.tipo === 'vendedor' ? 'bg-orange-600 text-white shadow-xs' : 'bg-stone-100/50 text-stone-400'}`}>
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                    <span>Vendedor</span>
                  </div>
                  <div className={`py-3 px-4 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 ${v.tipo === 'tienda' ? 'bg-orange-600 text-white shadow-xs' : 'bg-stone-100/50 text-stone-400'}`}>
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                    </svg>
                    <span>Tienda o Persona</span>
                  </div>
                </div>

                {/* Listado de productos */}
                <div className="divide-y divide-stone-100">
                  {v.items.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-4 py-4">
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

                {/* Total */}
                <div className="bg-stone-50 rounded-2xl p-4 flex items-center justify-between mt-5">
                  <div>
                    <p className="text-[10px] font-bold text-orange-600 uppercase tracking-widest">Total</p>
                    <p className="text-xs font-bold text-stone-400 mt-1">{v.unidades} unidades</p>
                  </div>
                  <p className="text-2xl font-black text-orange-600">{formatCurrency(v.total)}</p>
                </div>
              </div>

              {/* Botón eliminar */}
              <button
                id="btn-eliminar-venta"
                onClick={() => deleteVenta(v.id)}
                className="w-full bg-white hover:bg-rose-50 text-rose-600 hover:text-rose-700 font-bold py-3.5 rounded-2xl text-xs border border-stone-200 hover:border-rose-200 transition-colors cursor-pointer mt-4 flex items-center justify-center gap-2"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
                <span>Eliminar esta venta</span>
              </button>
            </div>
          )
        })()
      ) : (
        /* ============ LISTADO DE VENTAS DE HOY ============ */
        <div className="space-y-4">
          {todayVentas.length === 0 ? (
            <div className="bg-white rounded-3xl border border-stone-100 p-8 text-center space-y-4 max-w-md mx-auto shadow-xs">
              <div className="w-14 h-14 rounded-2xl bg-stone-50 text-stone-400 flex items-center justify-center text-3xl mx-auto">🧾</div>
              <h3 className="font-bold text-stone-900 text-base">Sin ventas registradas</h3>
              <p className="text-xs text-stone-500 leading-relaxed">
                Ve a <strong>Ventas de Panes desde la Casa</strong>, cuenta los panes y guarda la factura. Aparecerá aquí para consultarla cuando quieras.
              </p>
              <button
                onClick={() => setActiveTab('bread_count')}
                className="bg-orange-600 hover:bg-orange-700 text-white font-bold px-4 py-2.5 rounded-xl text-xs shadow-md transition-all cursor-pointer"
              >
                Ir a Contar Panes
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {todayVentas.map((venta) => (
                <div
                  key={venta.id}
                  onClick={() => setViewingVenta(venta)}
                  className="bg-white rounded-3xl border border-stone-100 p-5 shadow-xs hover:border-orange-200 transition-all cursor-pointer flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold text-orange-600 uppercase tracking-widest">{ventaTipoLabel(venta.tipo)}</p>
                    <p className="font-extrabold text-stone-900 text-base mt-0.5 truncate">Hora: {formatHora(venta.timestamp)}</p>
                    <p className="text-xs text-stone-400 mt-1">{venta.unidades} unidades vendidas</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-lg font-black text-stone-900">{formatCurrency(venta.total)}</p>
                    <span className="inline-block mt-2 text-[10px] font-bold text-orange-600 bg-orange-50 px-2 py-0.5 rounded-full">
                      Ver factura →
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  )
}
