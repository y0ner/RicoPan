import React, { useState, useMemo } from 'react'
import { useRicoPan } from '../context/RicoPanContext'

// Formato de fecha amigable para la cabecera de cada card
const formatFechaCorta = (dateStr) => {
  if (!dateStr) return ''
  const d = new Date(dateStr + 'T12:00:00')
  if (isNaN(d.getTime())) return dateStr
  const meses = ['ene', 'feb', 'mar', 'abr', 'may', 'jun',
                 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
  return `${String(d.getDate()).padStart(2, '0')} ${meses[d.getMonth()]} ${d.getFullYear()}`
}

const formatHora = (iso) => {
  if (!iso) return ''
  const d = new Date(iso)
  if (isNaN(d.getTime())) return ''
  return d.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })
}

export default function LibretaTab() {
  const {
    vendedorTransactions,
    vendedorDeliveries,
    allVendedores,
    formatPrice,
    confirm,
    setActiveTab,
    setSelectedVendedorId,
    setDeliverSubTab, setDeliverDate,
    deleteVendedorTransaction
  } = useRicoPan()

  const [filterVendedorId, setFilterVendedorId] = useState('all')
  const [expandedId, setExpandedId] = useState(null)

  const goToDeliver = (vendedorId = null, subTab = 'entregar', fecha = null) => {
    if (vendedorId) setSelectedVendedorId(vendedorId)
    if (fecha) setDeliverDate(fecha)  // preservar fecha del pendiente
    setDeliverSubTab(subTab)
    setActiveTab('deliver_receive')
  }

  // Doble confirmación para eliminar una planilla
  const handleDeletePlanilla = async (tx) => {
    const sellerName = allVendedores.find(v => v.id === tx.vendedor_id)?.nombre || 'Desconocido'
    const fechaTxt = formatFechaCorta(tx.fecha)

    const first = await confirm(
      `¿Eliminar la venta de ${sellerName} del ${fechaTxt}? Esta acción no se puede deshacer.`,
      {
        title: 'Eliminar venta de la libreta',
        confirmText: 'Sí, eliminar',
        type: 'warning'
      }
    )
    if (!first) return

    const second = await confirm(
      `Confirmación final: ¿Borrar definitivamente la planilla del ${fechaTxt} por $ ${formatPrice(tx.totalNeto)}? Esta planilla sumaba ${formatPrice(tx.totalNeto)} a la libreta.`,
      {
        title: '¿Completamente seguro?',
        confirmText: 'Sí, borrar definitivamente',
        cancelText: 'No, cancelar',
        type: 'error'
      }
    )
    if (!second) return

    await deleteVendedorTransaction(tx.id)
    if (expandedId === tx.id) setExpandedId(null)
  }

  // Combinar planillas cerradas + entregas matutinas pendientes
  const entries = useMemo(() => {
    const planillas = vendedorTransactions.map(tx => ({
      ...tx,
      entryKind: 'planilla'
    }))

    // Entregas de mañana que aún no fueron liquidadas
    const fechasLiquidadas = new Set(planillas.map(p => `${p.vendedor_id}__${p.fecha}`))
    const pendientes = vendedorDeliveries
      .filter(d => !fechasLiquidadas.has(`${d.vendedor_id}__${d.fecha}`))
      .map(d => {
        const totalUnd = Object.values(d.deliverQuantities || {}).reduce((a, b) => a + (parseInt(b) || 0), 0)
        return {
          ...d,
          entryKind: 'pendiente',
          totalNeto: 0,
          unidades: totalUnd
        }
      })

    // Orden DESCENDENTE por FECHA DEL REGISTRO (más reciente arriba):
    // si tenés 1000 registros, querés ver HOY primero sin scrollear.
    // Si backdatas un movimiento viejo, aparece donde corresponde
    // cronológicamente, no al final por haber sido creado después.
    // Tiebreaker dentro del mismo día: timestamp más reciente primero.
    return [...planillas, ...pendientes].sort((a, b) => {
      const fa = a.fecha || ''
      const fb = b.fecha || ''
      if (fa !== fb) return fb.localeCompare(fa) // descendente: más reciente arriba
      const ta = a.timestamp ? new Date(a.timestamp).getTime() : 0
      const tb = b.timestamp ? new Date(b.timestamp).getTime() : 0
      return tb - ta
    })
  }, [vendedorTransactions, vendedorDeliveries])

  // Aplicar filtro
  const filtered = filterVendedorId === 'all'
    ? entries
    : entries.filter(e => e.vendedor_id === filterVendedorId)

  return (
    <section className="space-y-4 animate-fade-in">
      {/* Encabezado con título y acción */}
      <div className="bg-white rounded-[2rem] border border-stone-100 p-5 shadow-[0_8px_30px_rgb(0,0,0,0.02)] flex items-center gap-4">
        <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center text-2xl shrink-0">
          📓
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="text-base font-extrabold text-stone-900">Libreta de Ventas</h2>
          <p className="text-[11px] text-stone-500 font-semibold mt-0.5">
            Historial de entregas y recepciones con vendedores
          </p>
        </div>
        <button
          onClick={() => goToDeliver()}
          className="bg-orange-600 hover:bg-orange-700 text-white font-bold px-4 py-2.5 rounded-xl text-xs shadow-md transition-all cursor-pointer flex items-center gap-1.5 shrink-0"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          <span>Nueva</span>
        </button>
      </div>

      {/* Filtro por vendedor */}
      {allVendedores.length > 0 && (
        <div className="bg-white rounded-2xl border border-stone-100 p-3 shadow-xs flex items-center gap-2.5">
          <span className="text-[10px] font-bold text-stone-400 uppercase tracking-widest pl-1 shrink-0">Filtrar</span>
          <select
            value={filterVendedorId}
            onChange={(e) => setFilterVendedorId(e.target.value)}
            className="flex-1 bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-xs font-semibold text-stone-800 focus:outline-none focus:border-orange-500 focus:bg-white transition-all"
          >
            <option value="all">Todos los vendedores</option>
            {allVendedores.map(v => (
              <option key={v.id} value={v.id}>{v.nombre}</option>
            ))}
          </select>
        </div>
      )}

      {/* Listado */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-3xl border border-stone-100 p-8 text-center space-y-3 shadow-xs">
          <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center text-2xl mx-auto">📓</div>
          <h3 className="font-bold text-stone-900 text-base">Libreta vacía</h3>
          <p className="text-xs text-stone-500 max-w-xs mx-auto">
            Aún no hay ventas registradas. Crea una nueva entrega para empezar a llenar tu libreta.
          </p>
          <button
            onClick={() => goToDeliver()}
            className="bg-orange-600 hover:bg-orange-700 text-white font-bold px-4 py-2 rounded-xl text-xs shadow-md transition-all cursor-pointer inline-flex items-center gap-1.5 mt-2"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            Registrar primera venta
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map(entry => {
            const sellerName = allVendedores.find(v => v.id === entry.vendedor_id)?.nombre || 'Desconocido'
            const isExpanded = expandedId === entry.id
            const isPendiente = entry.entryKind === 'pendiente'

            return (
              <div
                key={entry.id}
                className={`bg-white rounded-2xl border shadow-xs overflow-hidden transition-all ${
                  isPendiente
                    ? 'border-amber-200/60'
                    : isExpanded
                      ? 'border-orange-200 shadow-md'
                      : 'border-stone-100'
                }`}
              >
                {/* Cabecera clickable */}
                <button
                  onClick={() => setExpandedId(isExpanded ? null : entry.id)}
                  className="w-full flex items-center gap-3 p-4 text-left hover:bg-stone-50/60 transition-colors cursor-pointer"
                >
                  {/* Avatar */}
                  <div className={`w-11 h-11 rounded-2xl flex items-center justify-center text-base font-black shrink-0 ${
                    isPendiente
                      ? 'bg-amber-100 text-amber-700'
                      : 'bg-orange-100 text-orange-700'
                  }`}>
                    {sellerName.charAt(0).toUpperCase()}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-bold text-stone-900 text-sm truncate">{sellerName}</p>
                      {isPendiente && (
                        <span className="text-[9px] font-black uppercase bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded-md tracking-wider shrink-0">
                          Pendiente
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-stone-500 font-semibold mt-0.5">
                      {formatFechaCorta(entry.fecha)} · {isPendiente ? `${entry.unidades || 0} und entregadas` : `$ ${formatPrice(entry.totalNeto)}`}
                    </p>
                  </div>

                  {/* Total a la derecha */}
                  {!isPendiente && (
                    <div className="text-right shrink-0">
                      <p className="text-base font-black text-orange-600">$ {formatPrice(entry.totalNeto)}</p>
                    </div>
                  )}

                  {/* Chevron */}
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className={`w-4 h-4 text-stone-400 shrink-0 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                    fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {/* Detalle expandible */}
                {isExpanded && (
                  <div className="border-t border-stone-100 bg-stone-50/40 p-4 space-y-4 animate-fade-in">
                    {isPendiente ? (
                      <>
                        <div className="text-xs text-stone-600 bg-amber-50/70 border border-amber-100/60 rounded-xl p-3">
                          ⏳ Esta entrega de la mañana aún no ha sido liquidada. Termina la recepción para registrarla en la libreta.
                        </div>
                        {entry.deliverQuantities && Object.keys(entry.deliverQuantities).length > 0 && (
                          <div className="space-y-1.5">
                            <p className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">Pan entregado</p>
                            <div className="flex flex-wrap gap-1.5">
                              {Object.entries(entry.deliverQuantities).map(([cat, qty]) => {
                                if (!qty || parseInt(qty) === 0) return null
                                return (
                                  <span key={cat} className="text-[11px] font-bold bg-white border border-stone-200 text-stone-700 px-2.5 py-1 rounded-lg">
                                    $ {formatPrice(cat)} × {qty}
                                  </span>
                                )
                              })}
                            </div>
                          </div>
                        )}
                      </>
                    ) : (
                      <>
                        {/* Info superior */}
                        <div className="grid grid-cols-2 gap-2.5 text-xs">
                          <div className="bg-white border border-stone-100 rounded-xl p-3">
                            <p className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">Fecha</p>
                            <p className="text-sm font-bold text-stone-900 mt-1">{formatFechaCorta(entry.fecha)}</p>
                          </div>
                          <div className="bg-white border border-stone-100 rounded-xl p-3">
                            <p className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">Hora registro</p>
                            <p className="text-sm font-bold text-stone-900 mt-1">
                              {entry.timestamp ? formatHora(entry.timestamp) : '—'}
                            </p>
                          </div>
                        </div>

                        {/* Desglose por categoría */}
                        <div>
                          <p className="text-[10px] font-bold text-stone-400 uppercase tracking-widest mb-2">Detalle por categoría</p>
                          <div className="bg-white rounded-2xl border border-stone-100 divide-y divide-stone-100">
                            {(() => {
                              const cats = Object.keys(entry.entregas || {})
                              if (cats.length === 0) return (
                                <div className="p-4 text-xs text-stone-400 text-center">Sin detalle</div>
                              )
                              return cats.map(cat => {
                                const ent = parseInt(entry.entregas[cat]) || 0
                                const ret = parseInt(entry.devoluciones?.[cat]) || 0
                                const neto = Math.max(0, ent - ret)
                                const sub = neto * parseFloat(cat)
                                if (ent === 0 && ret === 0) return null
                                return (
                                  <div key={cat} className="flex items-center justify-between gap-3 px-4 py-3 text-xs">
                                    <div className="flex items-center gap-2 min-w-0">
                                      <span className="bg-orange-50 text-orange-700 border border-orange-100/60 font-black px-2 py-0.5 rounded-lg shrink-0">
                                        $ {formatPrice(cat)}
                                      </span>
                                      <span className="text-stone-500 truncate">
                                        {ent} ent · {ret} dev
                                      </span>
                                    </div>
                                    <div className="text-right shrink-0">
                                      <p className="font-bold text-stone-900">{neto} und</p>
                                      <p className="text-[10px] font-black text-orange-600 mt-0.5">$ {formatPrice(sub)}</p>
                                    </div>
                                  </div>
                                )
                              }).filter(Boolean)
                            })()}
                          </div>
                        </div>

                        {/* Totales */}
                        <div className="bg-gradient-to-br from-orange-50 to-amber-50 rounded-2xl border border-orange-100/60 p-4 space-y-2">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-stone-500 font-semibold">Abonó en efectivo</span>
                            <span className="font-bold text-emerald-600">$ {formatPrice(entry.abono)}</span>
                          </div>
                          <div className="border-t border-orange-200/60"></div>
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-stone-700">Total liquidación</span>
                            <span className="text-xl font-black text-orange-700">$ {formatPrice(entry.totalNeto)}</span>
                          </div>
                        </div>
                      </>
                    )}

                    {/* Acciones */}
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => goToDeliver(entry.vendedor_id, isPendiente ? 'recibir' : 'entregar', entry.fecha)}
                        className="flex-1 bg-orange-600 hover:bg-orange-700 text-white font-bold py-2.5 rounded-xl text-xs shadow-sm transition-all cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                        <span>{isPendiente ? 'Liquidar' : 'Nueva con este vendedor'}</span>
                      </button>
                      {!isPendiente && (
                        <button
                          onClick={() => handleDeletePlanilla(entry)}
                          className="bg-white hover:bg-rose-50 text-rose-600 hover:text-rose-700 border border-stone-200 hover:border-rose-200 font-bold py-2.5 px-3 rounded-xl text-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                          title="Eliminar venta"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                          <span>Eliminar</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
