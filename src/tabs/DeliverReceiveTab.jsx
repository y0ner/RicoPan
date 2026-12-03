import React, { useState } from 'react'
import { useRicoPan } from '../context/RicoPanContext'
import QuickAddModal from '../components/QuickAddModal'

export default function DeliverReceiveTab() {
  const {
    deliverSubTab, setDeliverSubTab,
    allVendedores, selectedVendedorId, setSelectedVendedorId,
    deliverDate, setDeliverDate,
    vendedorDeliveries, vendedorCategorias,
    deliverQuantities, setDeliverQuantities,
    returnQuantities, setReturnQuantities,
    currentAbonoDia, setCurrentAbonoDia,
    setDeliverQuantitiesLive, setReturnQuantitiesLive, setCurrentAbonoDiaLive,
    clearPlanillaDraft, invalidateDraftProtection,
    vendedorDeudas, vendedorTransactions, vendedorAbonosDeuda,
    directAbonoAmount, setDirectAbonoAmount,
    directAbonoNote, setDirectAbonoNote,
    directMovementType, setDirectMovementType,
    newSellerName, setNewSellerName,
    newCategoryPrice, setNewCategoryPrice,
    newSellerLoading,
    handleSaveMorningDelivery, handleSaveDeliverPlanilla, handleSaveDirectAbono,
    handleAddSellerSubmit, handleDeleteSeller, handleClearSellersHistory,
    handleAddCategory, handleRemoveCategory,
    formatPrice
  } = useRicoPan()

  // Estado para el modal de suma rápida: { cat, target } o null
  // target: 'deliver' (entregado) | 'return' (devuelto)

  // Cambiar de vendedor invalida el borrador (eran cantidades de otro vendedor)
  const handleVendorChange = (newVendorId) => {
    setSelectedVendedorId(newVendorId)
    // Invalidar la protección del borrador — el usuario cambió explícitamente
    invalidateDraftProtection()
    // Si había borrador, las cantidades NO aplican al nuevo vendedor
    if (deliverQuantities && Object.keys(deliverQuantities).length > 0) {
      clearPlanillaDraft()
      setDeliverQuantities({})
      setReturnQuantities({})
      setCurrentAbonoDia('')
    }
  }
  const [quickAddTarget, setQuickAddTarget] = useState(null)

  const handleQuickAdd = (qty) => {
    if (!quickAddTarget) return
    const { cat, target } = quickAddTarget
    const setter = target === 'deliver' ? setDeliverQuantitiesLive : setReturnQuantitiesLive
    setter(prev => {
      const current = parseInt(prev[cat]) || 0
      return { ...prev, [cat]: String(current + qty) }
    })
    setQuickAddTarget(null)
  }

  const getQuickAddCurrent = () => {
    if (!quickAddTarget) return 0
    const source = quickAddTarget.target === 'deliver' ? deliverQuantities : returnQuantities
    return parseInt(source[quickAddTarget.cat]) || 0
  }

  return (
    <section className="space-y-4 animate-fade-in">
      {/* Selector de sub-pestañas */}
      <div className="bg-stone-100 p-1.5 rounded-3xl flex flex-wrap gap-1.5 shadow-xs">
        <button
          onClick={() => setDeliverSubTab('entregar')}
          className={`flex-1 min-w-[70px] py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${deliverSubTab === 'entregar' ? 'bg-white text-orange-600 shadow-sm' : 'text-stone-500 hover:text-stone-700 bg-transparent'}`}
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>Entregar</span>
        </button>
        <button
          onClick={() => setDeliverSubTab('recibir')}
          className={`flex-1 min-w-[70px] py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${deliverSubTab === 'recibir' ? 'bg-white text-orange-600 shadow-sm' : 'text-stone-500 hover:text-stone-700 bg-transparent'}`}
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
          </svg>
          <span>Recibir</span>
        </button>
        <button
          onClick={() => setDeliverSubTab('deudas')}
          className={`flex-1 min-w-[70px] py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${deliverSubTab === 'deudas' ? 'bg-white text-orange-600 shadow-sm' : 'text-stone-500 hover:text-stone-700 bg-transparent'}`}
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>Deudas y Abonos</span>
        </button>
        <button
          onClick={() => setDeliverSubTab('config')}
          className={`flex-1 min-w-[70px] py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${deliverSubTab === 'config' ? 'bg-white text-orange-600 shadow-sm' : 'text-stone-500 hover:text-stone-700 bg-transparent'}`}
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
          </svg>
          <span>Configuración</span>
        </button>
      </div>

      {/* Sub-tab 1: ENTREGAR PAN */}
      {deliverSubTab === 'entregar' && (
        <div className="space-y-4">
          {allVendedores.length === 0 ? (
            <div className="bg-white rounded-3xl border border-stone-100 p-8 text-center space-y-3 shadow-xs">
              <div className="w-14 h-14 rounded-2xl bg-orange-50 text-orange-600 flex items-center justify-center text-2xl mx-auto">👥</div>
              <h3 className="font-bold text-stone-900 text-base">No hay vendedores</h3>
              <p className="text-xs text-stone-500">Registra un vendedor primero en la pestaña de Configuración para poder entregar pan.</p>
              <button
                onClick={() => setDeliverSubTab('config')}
                className="bg-orange-600 hover:bg-orange-700 text-white font-bold px-4 py-2 rounded-xl text-xs shadow-md transition-all cursor-pointer"
              >
                Ir a Configurar Vendedores
              </button>
            </div>
          ) : (
            <form onSubmit={handleSaveMorningDelivery} className="space-y-4">
              <div className="bg-white rounded-3xl border border-stone-100 p-5 shadow-xs space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-stone-500 mb-1.5">Vendedor</label>
                    <select
                      value={selectedVendedorId}
                      onChange={(e) => handleVendorChange(e.target.value)}
                      className="w-full bg-stone-50 border border-stone-200 rounded-xl p-3 text-base font-semibold text-stone-800 focus:outline-none focus:border-orange-500 focus:bg-white transition-all"
                    >
                      {allVendedores.map(v => (
                        <option key={v.id} value={v.id}>{v.nombre} {v.id.toString().startsWith('local_') ? '(Local)' : ''}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-stone-500 mb-1.5">Fecha de Entrega</label>
                    <input
                      type="date"
                      value={deliverDate}
                      onChange={(e) => { setDeliverDate(e.target.value); invalidateDraftProtection() }}
                      className="w-full bg-stone-50 border border-stone-200 rounded-xl p-3 text-base font-semibold text-stone-800 focus:outline-none focus:border-orange-500 focus:bg-white transition-all"
                    />
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-[2rem] border border-stone-100 p-6 shadow-[0_8px_30px_rgb(0,0,0,0.02)] space-y-5">
                <h3 className="text-sm font-bold text-stone-800 border-b border-stone-100 pb-3">Entregar Pan por la Mañana</h3>
                
                <div className="divide-y divide-stone-100">
                  {vendedorCategorias.map(cat => {
                    const del = parseInt(deliverQuantities[cat]) || 0

                    return (
                      <div key={cat} className="py-4 flex items-center justify-between gap-4">
                        <div className="shrink-0">
                          <span className="text-base font-black text-stone-900 block">Pan de $ {formatPrice(cat)}</span>
                          <span className="text-xs text-stone-400 block mt-0.5">Precio unitario vendedor</span>
                        </div>

                        <div className="flex items-center gap-4">
                           <div>
                             <label className="block text-[10px] text-stone-400 font-bold uppercase tracking-wider mb-1.5 text-center">Entregado</label>
                             <div className="flex items-center bg-stone-50 border border-stone-200 rounded-xl overflow-hidden p-1 shadow-2xs">
                               <button
                                 type="button"
                                 onClick={() => {
                                   const val = Math.max(0, del - 1)
                                   setDeliverQuantitiesLive(prev => ({ ...prev, [cat]: val.toString() }))
                                 }}
                                 className="w-8 h-8 rounded-lg bg-white border border-stone-150 text-stone-600 hover:text-orange-600 hover:border-orange-100 flex items-center justify-center font-black transition-colors cursor-pointer text-sm shadow-3xs"
                               >
                                 －
                               </button>
                               <input
                                 type="number"
                                 min="0"
                                 placeholder="0"
                                 value={deliverQuantities[cat] || ''}
                                 onChange={(e) => {
                                   const val = Math.max(0, parseInt(e.target.value) || 0)
                                   setDeliverQuantitiesLive(prev => ({ ...prev, [cat]: e.target.value === '' ? '' : val.toString() }))
                                 }}
                                 className="w-12 text-center text-base font-bold text-stone-800 focus:outline-none bg-transparent [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                               />
                               <button
                                 type="button"
                                 onClick={() => {
                                   const val = del + 1
                                   setDeliverQuantitiesLive(prev => ({ ...prev, [cat]: val.toString() }))
                                 }}
                                 className="w-8 h-8 rounded-lg bg-white border border-stone-150 text-stone-600 hover:text-orange-600 hover:border-orange-100 flex items-center justify-center font-black transition-colors cursor-pointer text-sm shadow-3xs"
                               >
                                 ＋
                               </button>
                             </div>
                             <button
                               type="button"
                               onClick={() => setQuickAddTarget({ cat, target: 'deliver' })}
                               className="mt-1.5 text-[10px] font-black uppercase bg-orange-50 hover:bg-orange-100 text-orange-700 hover:text-orange-800 px-2 py-1 rounded-lg transition-all cursor-pointer flex items-center gap-1 border border-orange-100/60 hover:border-orange-200 mx-auto"
                               title="Sumar varias unidades a la vez"
                             >
                               <svg xmlns="http://www.w3.org/2000/svg" className="w-3 h-3 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                                 <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                               </svg>
                               <span>Σ Sumar</span>
                             </button>
                           </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              <button
                type="submit"
                className="w-full bg-orange-600 hover:bg-orange-700 text-white font-bold py-4 rounded-2xl text-sm shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 4H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V8l-4-4H8z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 20v-6a2 2 0 00-2-2H8a2 2 0 00-2 2v6M16 4v4H8V4" />
                </svg>
                <span>Guardar Entrega de Mañana</span>
              </button>
            </form>
          )}
        </div>
      )}

      {/* Sub-tab 1.5: RECIBIR PAN Y LIQUIDAR */}
      {deliverSubTab === 'recibir' && (
        <div className="space-y-4">
          {allVendedores.length === 0 ? (
            <div className="bg-white rounded-3xl border border-stone-100 p-8 text-center space-y-3 shadow-xs">
              <div className="w-14 h-14 rounded-2xl bg-orange-50 text-orange-600 flex items-center justify-center text-2xl mx-auto">👥</div>
              <h3 className="font-bold text-stone-900 text-base">No hay vendedores</h3>
              <p className="text-xs text-stone-500">Registra un vendedor primero en la pestaña de Configuración para poder recibir devoluciones.</p>
              <button
                onClick={() => setDeliverSubTab('config')}
                className="bg-orange-600 hover:bg-orange-700 text-white font-bold px-4 py-2 rounded-xl text-xs shadow-md transition-all cursor-pointer"
              >
                Ir a Configurar Vendedores
              </button>
            </div>
          ) : (
            <form onSubmit={handleSaveDeliverPlanilla} className="space-y-4">
              <div className="bg-white rounded-3xl border border-stone-100 p-5 shadow-xs space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-stone-500 mb-1.5">Vendedor</label>
                    <select
                      value={selectedVendedorId}
                      onChange={(e) => handleVendorChange(e.target.value)}
                      className="w-full bg-stone-50 border border-stone-200 rounded-xl p-3 text-base font-semibold text-stone-800 focus:outline-none focus:border-orange-500 focus:bg-white transition-all"
                    >
                      {allVendedores.map(v => (
                        <option key={v.id} value={v.id}>{v.nombre} {v.id.toString().startsWith('local_') ? '(Local)' : ''}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-stone-500 mb-1.5">Fecha de Recepción / Liquidación</label>
                    <input
                      type="date"
                      value={deliverDate}
                      onChange={(e) => { setDeliverDate(e.target.value); invalidateDraftProtection() }}
                      className="w-full bg-stone-50 border border-stone-200 rounded-xl p-3 text-base font-semibold text-stone-800 focus:outline-none focus:border-orange-500 focus:bg-white transition-all"
                    />
                  </div>
                </div>
              </div>

              {/* Notificación de carga de entrega */}
              {(() => {
                const activeDelivery = vendedorDeliveries.find(
                  d => d.vendedor_id === selectedVendedorId && d.fecha === deliverDate
                )
                return (
                  <div className={`p-4 rounded-2xl border text-xs font-bold flex items-center gap-2 ${activeDelivery ? 'bg-emerald-50 text-emerald-800 border-emerald-100/50' : 'bg-amber-50 text-amber-800 border-amber-100/50'}`}>
                    <span>{activeDelivery ? '✓' : '💡'}</span>
                    <span>
                      {activeDelivery 
                        ? 'Se ha cargado automáticamente la entrega registrada esta mañana.' 
                        : 'Nota: No se detectó entrega registrada esta mañana para este vendedor. Puedes digitar las unidades entregadas manualmente abajo.'
                      }
                    </span>
                  </div>
                )
              })()}

              <div className="bg-white rounded-[2rem] border border-stone-100 p-6 shadow-[0_8px_30px_rgb(0,0,0,0.02)] space-y-5">
                <h3 className="text-sm font-bold text-stone-800 border-b border-stone-100 pb-3">Devoluciones y Liquidación ($)</h3>
                
                <div className="divide-y divide-stone-100">
                  {vendedorCategorias.map(cat => {
                    const del = parseInt(deliverQuantities[cat]) || 0
                    const ret = parseInt(returnQuantities[cat]) || 0
                    const net = Math.max(0, del - ret)
                    const subtotal = net * cat

                    return (
                      <div key={cat} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="shrink-0">
                          <span className="text-base font-black text-stone-900 block">Pan de $ {formatPrice(cat)}</span>
                          <span className="text-xs text-stone-400 block mt-0.5">Precio unitario vendedor</span>
                        </div>

                        <div className="flex items-center gap-4">
                           {/* Entregado (Solo lectura en Recibir) */}
                           <div className="flex flex-col items-center">
                             <label className="block text-[10px] text-stone-400 font-bold uppercase tracking-wider mb-1.5 text-center">Entregado</label>
                             <span className="inline-block bg-stone-100 text-stone-700 font-extrabold px-4.5 py-2 rounded-xl text-base min-w-14 text-center border border-stone-200/45 shadow-3xs">
                               {del}
                             </span>
                           </div>

                           <span className="text-stone-300 pt-5 font-black shrink-0">－</span>

                           {/* Stepper Devuelto */}
                           <div>
                             <label className="block text-[10px] text-stone-400 font-bold uppercase tracking-wider mb-1.5 text-center">Devuelto</label>
                             <div className="flex items-center bg-stone-50 border border-stone-200 rounded-xl overflow-hidden p-1 shadow-2xs">
                               <button
                                 type="button"
                                 onClick={() => {
                                   const val = Math.max(0, ret - 1)
                                   setReturnQuantitiesLive(prev => ({ ...prev, [cat]: val.toString() }))
                                 }}
                                 className="w-8 h-8 rounded-lg bg-white border border-stone-150 text-stone-600 hover:text-orange-600 hover:border-orange-100 flex items-center justify-center font-black transition-colors cursor-pointer text-sm shadow-3xs"
                               >
                                 －
                               </button>
                               <input
                                 type="number"
                                 min="0"
                                 placeholder="0"
                                 value={returnQuantities[cat] || ''}
                                 onChange={(e) => {
                                   const val = Math.max(0, parseInt(e.target.value) || 0)
                                   setReturnQuantitiesLive(prev => ({ ...prev, [cat]: e.target.value === '' ? '' : val.toString() }))
                                 }}
                                 className="w-12 text-center text-base font-bold text-stone-800 focus:outline-none bg-transparent [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                               />
                               <button
                                 type="button"
                                 onClick={() => {
                                   const val = ret + 1
                                   setReturnQuantitiesLive(prev => ({ ...prev, [cat]: val.toString() }))
                                 }}
                                 className="w-8 h-8 rounded-lg bg-white border border-stone-150 text-stone-600 hover:text-orange-600 hover:border-orange-100 flex items-center justify-center font-black transition-colors cursor-pointer text-sm shadow-3xs"
                               >
                                 ＋
                               </button>
                             </div>
                             <button
                               type="button"
                               onClick={() => setQuickAddTarget({ cat, target: 'return' })}
                               className="mt-1.5 text-[10px] font-black uppercase bg-orange-50 hover:bg-orange-100 text-orange-700 hover:text-orange-800 px-2 py-1 rounded-lg transition-all cursor-pointer flex items-center gap-1 border border-orange-100/60 hover:border-orange-200 mx-auto"
                               title="Sumar varias unidades a la vez"
                             >
                               <svg xmlns="http://www.w3.org/2000/svg" className="w-3 h-3 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                                 <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                               </svg>
                               <span>Σ Sumar</span>
                             </button>
                           </div>
                        </div>

                        <div className="text-right shrink-0">
                          <span className="text-xs text-stone-400 font-medium block">Neto: {net} und</span>
                          <span className="text-base font-bold text-orange-600 block mt-1">$ {formatPrice(subtotal)}</span>
                        </div>
                      </div>
                    )
                  })}
                </div>

                {/* Totales liquidación */}
                {(() => {
                  let totalUndEntregadas = 0
                  let totalUndDevueltas = 0
                  let totalUndVendidas = 0
                  let totalLiquidacion = 0

                  vendedorCategorias.forEach(cat => {
                    const del = parseInt(deliverQuantities[cat]) || 0
                    const ret = parseInt(returnQuantities[cat]) || 0
                    totalUndEntregadas += del
                    totalUndDevueltas += ret
                    const net = Math.max(0, del - ret)
                    totalUndVendidas += net
                    totalLiquidacion += net * cat
                  })

                  const abonoVal = parseFloat(currentAbonoDia) || 0
                  const currentDeudaVendedor = parseFloat(vendedorDeudas[selectedVendedorId]) || 0
                  const descuentoEfectivo = Math.min(abonoVal, currentDeudaVendedor)

                  return (
                    <>
                      <div className="bg-stone-50 rounded-2xl p-4.5 space-y-3.5 mt-5">
                        <div className="flex items-center justify-between text-xs text-stone-500 font-medium">
                          <span>Entregas: {totalUndEntregadas} und | Devoluciones: {totalUndDevueltas} und</span>
                          <span>Vendidos: {totalUndVendidas} und</span>
                        </div>
                        <div className="border-t border-stone-200/60 my-2"></div>
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-[10px] font-bold text-orange-600 uppercase tracking-widest">Total Liquidación</p>
                            <p className="text-xs font-bold text-stone-400 mt-1">A pagar por vendedor</p>
                          </div>
                          <p className="text-2xl font-black text-orange-600">$ {formatPrice(totalLiquidacion)}</p>
                        </div>
                      </div>

                      {totalLiquidacion > 0 && (
                        <div className="border-t border-stone-100 pt-4 space-y-4">
                          <div>
                            <label className="block text-xs font-bold text-stone-500 mb-1">
                              Abono a Deuda del Vendedor ($)
                              {currentDeudaVendedor > 0 && (
                                <span className="ml-1.5 text-[10px] font-bold text-rose-600 normal-case">
                                  · debe $ {formatPrice(currentDeudaVendedor)}
                                </span>
                              )}
                            </label>
                            <input
                              type="number"
                              step="0.01"
                              placeholder={currentDeudaVendedor > 0 ? 'Monto que abona a su deuda' : 'Este vendedor no tiene deuda'}
                              value={currentAbonoDia}
                              onChange={(e) => setCurrentAbonoDiaLive(e.target.value)}
                              disabled={currentDeudaVendedor <= 0}
                              className="w-full bg-stone-50/50 border border-stone-200/80 rounded-xl p-3 text-base focus:outline-none focus:border-orange-500 focus:bg-white transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                            />
                            {abonoVal > 0 && currentDeudaVendedor > 0 && (
                              <p className="text-[11px] font-semibold text-emerald-700 mt-1.5">
                                💚 Se descontarán $ {formatPrice(descuentoEfectivo)} de la deuda acumulada de este vendedor.
                              </p>
                            )}
                            {currentDeudaVendedor <= 0 && (
                              <p className="text-[11px] font-semibold text-stone-400 mt-1.5">
                                ℹ Este vendedor no tiene deuda acumulada, no hace falta registrar abono.
                              </p>
                            )}
                          </div>
                        </div>
                      )}
                    </>
                  )
                })()}
              </div>

              <button
                type="submit"
                className="w-full bg-orange-600 hover:bg-orange-700 text-white font-bold py-4 rounded-2xl text-sm shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 4H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V8l-4-4H8z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 20v-6a2 2 0 00-2-2H8a2 2 0 00-2 2v6M16 4v4H8V4" />
                </svg>
                <span>Guardar Recepción y Liquidar Día</span>
              </button>
            </form>
          )}
        </div>
      )}

      {/* Sub-tab 2: DEUDAS Y ABONOS DIRECTOS */}
      {deliverSubTab === 'deudas' && (
        <div className="space-y-5 animate-fade-in">
          {/* Saldos */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-stone-400 uppercase tracking-widest">Saldos Deudores de Vendedores</h3>
            {allVendedores.length === 0 ? (
              <p className="text-xs text-stone-500 bg-white p-5 rounded-2xl border border-stone-100 text-center">No hay vendedores registrados.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {allVendedores.map(v => {
                  const saldo = parseFloat(vendedorDeudas[v.id]) || 0
                  return (
                    <div key={v.id} className="bg-white rounded-3xl border border-stone-100 p-5 shadow-xs flex items-center justify-between gap-4">
                      <div>
                        <h4 className="font-bold text-stone-900 text-base">{v.nombre}</h4>
                        <p className="text-[10px] text-stone-400 font-bold uppercase mt-1">Saldo pendiente de pago</p>
                      </div>
                      <span className={`text-xl font-black ${saldo > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                        $ {formatPrice(saldo)}
                      </span>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Formulario abonos/préstamos directos */}
          {allVendedores.length > 0 && (
            <form onSubmit={handleSaveDirectAbono} className="bg-white rounded-[2rem] border border-stone-100 p-6 shadow-[0_8px_30px_rgb(0,0,0,0.02)] space-y-4">
              <h3 className="text-sm font-bold text-stone-800 border-b border-stone-100 pb-3">Registrar Movimiento de Dinero</h3>
              
              <div className="grid grid-cols-2 gap-3 mb-2">
                <button
                  type="button"
                  onClick={() => setDirectMovementType('abono')}
                  className={`py-3 px-4 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${directMovementType === 'abono' ? 'bg-emerald-600 text-white shadow-xs' : 'bg-stone-100/80 text-stone-500'}`}
                >
                  🟢 Registrar Abono
                </button>
                <button
                  type="button"
                  onClick={() => setDirectMovementType('cargo')}
                  className={`py-3 px-4 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${directMovementType === 'cargo' ? 'bg-rose-600 text-white shadow-xs' : 'bg-stone-100/80 text-stone-500'}`}
                >
                  🔴 Préstamo / Cargo
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-stone-500 mb-1">Vendedor</label>
                  <select
                    value={selectedVendedorId}
                    onChange={(e) => handleVendorChange(e.target.value)}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl p-3 text-base focus:outline-none focus:border-orange-500 focus:bg-white transition-all"
                  >
                    {allVendedores.map(v => (
                      <option key={v.id} value={v.id}>{v.nombre}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-500 mb-1">
                    Monto del {directMovementType === 'abono' ? 'Abono (Pago)' : 'Préstamo (Cargo)'} ($)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="Monto"
                    value={directAbonoAmount}
                    onChange={(e) => setDirectAbonoAmount(e.target.value)}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl p-3 text-base focus:outline-none focus:border-orange-500 focus:bg-white transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-500 mb-1">Nota / Concepto</label>
                <input
                  type="text"
                  placeholder={directMovementType === 'abono' ? 'Ej: Abonó en efectivo' : 'Ej: Pidió prestado para gasolina'}
                  value={directAbonoNote}
                  onChange={(e) => setDirectAbonoNote(e.target.value)}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl p-3 text-base focus:outline-none focus:border-orange-500 focus:bg-white transition-all"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-orange-600 hover:bg-orange-700 text-white font-bold py-3.5 rounded-2xl text-xs shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>Registrar {directMovementType === 'abono' ? 'Abono' : 'Préstamo / Cargo'}</span>
              </button>
            </form>
          )}

          {/* Historial Auditoría */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-4">
              <h3 className="text-xs font-bold text-stone-400 uppercase tracking-widest">Historial de Movimientos de Deuda</h3>
              {(vendedorTransactions.length > 0 || vendedorAbonosDeuda.length > 0) && (
                <button
                  type="button"
                  onClick={handleClearSellersHistory}
                  className="text-[10px] font-bold text-rose-600 hover:text-rose-700 bg-white hover:bg-rose-50 px-2.5 py-1.5 rounded-xl transition-all cursor-pointer border border-stone-200 hover:border-rose-200 flex items-center gap-1 shadow-3xs"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                  <span>Limpiar</span>
                </button>
              )}
            </div>
            
            {vendedorTransactions.length === 0 && vendedorAbonosDeuda.length === 0 ? (
              <p className="text-xs text-stone-500 bg-white p-5 rounded-2xl border border-stone-100 text-center">Aún no hay planillas o abonos registrados.</p>
            ) : (
              <div className="space-y-2.5">
                {[
                  ...vendedorTransactions.map(tx => ({ ...tx, type: 'planilla' })),
                  ...vendedorAbonosDeuda.map(ab => ({ ...ab, type: 'abono' }))
                ]
                  .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
                  .map(item => {
                    const sellerName = allVendedores.find(v => v.id === item.vendedor_id)?.nombre || 'Desconocido'
                    
                    if (item.type === 'planilla') {
                      return (
                        <div key={item.id} className="bg-white rounded-2xl border border-stone-100 p-4 shadow-xs flex items-center justify-between gap-4 text-xs">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-stone-850">Planilla Diaria</span>
                              <span className="text-[10px] text-stone-400">👤 {sellerName}</span>
                            </div>
                            <p className="text-[10px] text-stone-400 mt-1">Fecha: {item.fecha}</p>
                            
                            {/* Desglose */}
                            <div className="mt-2 text-[10px] text-stone-500 font-semibold space-x-2">
                              {Object.entries(item.entregas).map(([cat, qty]) => {
                                const retVal = item.devoluciones[cat] || 0
                                if (qty === 0 && retVal === 0) return null
                                return (
                                  <span key={cat} className="bg-stone-50 border border-stone-150 px-2 py-0.5 rounded-lg inline-block">
                                    ${formatPrice(cat)} ({qty - retVal} und)
                                  </span>
                                )
                              })}
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <p className="font-bold text-stone-800">Neto: $ {formatPrice(item.totalNeto)}</p>
                            <p className="text-[10px] font-bold text-emerald-600 mt-0.5">Abonó: $ {formatPrice(item.abono)}</p>
                          </div>
                        </div>
                      )
                    } else {
                      const isAbono = item.tipo === 'abono'
                      return (
                        <div key={item.id} className="bg-white rounded-2xl border border-stone-100 p-4 shadow-xs flex items-center justify-between gap-4 text-xs">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className={`font-bold px-2 py-0.5 rounded-lg text-[10px] ${isAbono ? 'bg-emerald-50 text-emerald-700 border border-emerald-100/50' : 'bg-rose-50 text-rose-700 border border-rose-100/50'}`}>
                                {isAbono ? 'Abono Directo' : 'Préstamo / Cargo'}
                              </span>
                              <span className="text-[10px] text-stone-400">👤 {sellerName}</span>
                            </div>
                            <p className="text-[10px] text-stone-400 mt-1">Concepto: {item.nota}</p>
                          </div>
                          <span className={`text-sm font-black shrink-0 ${isAbono ? 'text-emerald-600' : 'text-rose-600'}`}>
                            {isAbono ? '-' : '+'} $ {formatPrice(item.monto)}
                          </span>
                        </div>
                      )
                    }
                  })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Sub-tab 3: CONFIGURACIÓN */}
      {deliverSubTab === 'config' && (
        <div className="space-y-5 animate-fade-in">
          {/* Registrar vendedor */}
          <form onSubmit={handleAddSellerSubmit} className="bg-white rounded-[2rem] border border-stone-100 p-6 shadow-[0_8px_30px_rgb(0,0,0,0.02)] space-y-4">
            <h3 className="text-sm font-bold text-stone-800 border-b border-stone-100 pb-3">Registrar Vendedor Nuevo</h3>
            <div>
              <label className="block text-xs font-bold text-stone-500 mb-1.5">Nombre del Vendedor</label>
              <input
                type="text"
                placeholder="Nombre del vendedor"
                value={newSellerName}
                onChange={(e) => setNewSellerName(e.target.value)}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl p-3 text-base focus:outline-none focus:border-orange-500 focus:bg-white transition-all"
              />
            </div>
            <button
              type="submit"
              disabled={newSellerLoading}
              className="w-full bg-orange-600 hover:bg-orange-700 text-white font-bold py-3.5 rounded-2xl text-xs shadow-md transition-all cursor-pointer disabled:opacity-50"
            >
              {newSellerLoading ? 'Registrando...' : 'Agregar Vendedor'}
            </button>
          </form>

          {/* Vendedores actuales */}
          <div className="bg-white rounded-[2rem] border border-stone-100 p-6 shadow-[0_8px_30px_rgb(0,0,0,0.02)] space-y-4">
            <h3 className="text-sm font-bold text-stone-800 border-b border-stone-100 pb-2">Vendedores Registrados</h3>
            {allVendedores.length === 0 ? (
              <p className="text-xs text-stone-500 text-center py-2">No hay vendedores registrados.</p>
            ) : (
              <div className="flex flex-wrap gap-2.5">
                {allVendedores.map(v => (
                  <div key={v.id} className="flex items-center gap-1.5 bg-stone-50 text-stone-700 border border-stone-200 rounded-xl pl-3 pr-2 py-1.5 text-xs font-bold shadow-3xs">
                    <span>👤 {v.nombre} {v.id.toString().startsWith('local_') ? '(Local)' : ''}</span>
                    <button
                      type="button"
                      onClick={() => handleDeleteSeller(v.id)}
                      className="text-stone-400 hover:text-rose-600 transition-colors p-0.5 cursor-pointer rounded-full hover:bg-stone-200/50"
                      title="Eliminar vendedor"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Categorías de precio */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <form onSubmit={handleAddCategory} className="bg-white rounded-[2rem] border border-stone-100 p-6 shadow-[0_8px_30px_rgb(0,0,0,0.02)] space-y-4">
              <h3 className="text-sm font-bold text-stone-800 border-b border-stone-100 pb-3">Agregar Categoría de Precio</h3>
              <div>
                <label className="block text-xs font-bold text-stone-500 mb-1.5">Precio ($)</label>
                <input
                  type="number"
                  placeholder="Ej: 1600"
                  value={newCategoryPrice}
                  onChange={(e) => setNewCategoryPrice(e.target.value)}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl p-3 text-base focus:outline-none focus:border-orange-500 focus:bg-white transition-all"
                />
              </div>
              <button
                type="submit"
                className="w-full bg-orange-600 hover:bg-orange-700 text-white font-bold py-3.5 rounded-2xl text-xs shadow-md transition-all cursor-pointer"
              >
                Agregar Categoría
              </button>
            </form>

            <div className="bg-white rounded-[2rem] border border-stone-100 p-6 shadow-[0_8px_30px_rgb(0,0,0,0.02)] space-y-4">
              <h3 className="text-sm font-bold text-stone-800 border-b border-stone-100 pb-2">Categorías Activas</h3>
              <div className="flex flex-wrap gap-2.5">
                {vendedorCategorias.map(cat => (
                  <div key={cat} className="flex items-center gap-1.5 bg-orange-50/50 text-orange-700 border border-orange-100/50 rounded-xl pl-3 pr-2 py-1.5 text-xs font-black shadow-3xs">
                    <span>$ {formatPrice(cat)}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveCategory(cat)}
                      className="text-orange-400 hover:text-orange-700 transition-colors p-0.5 cursor-pointer rounded-full hover:bg-orange-100/50"
                      title="Eliminar categoría"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal de suma rápida compartido */}
      <QuickAddModal
        open={!!quickAddTarget}
        title={quickAddTarget ? `Pan de $ ${formatPrice(quickAddTarget.cat)}` : ''}
        subtitle={quickAddTarget?.target === 'return' ? 'Devuelto' : 'Entregado'}
        currentCount={getQuickAddCurrent()}
        onAdd={handleQuickAdd}
        onClose={() => setQuickAddTarget(null)}
      />
    </section>
  )
}
