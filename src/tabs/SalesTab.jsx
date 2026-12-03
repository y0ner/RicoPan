import React, { useState } from 'react'
import { useRicoPan } from '../context/RicoPanContext'

export default function SalesTab() {
  const {
    sales,
    todayVentas,
    vendedorTransactions,
    expenses,
    formatPrice,
    formatCurrency,
    getTodayDateString,
    formatFechaLarga
  } = useRicoPan()

  // State para alternar el feed de registros al fondo: 'ventas_nube' | 'ventas_casa' | 'gastos'
  const [feedView, setFeedView] = useState('ventas_nube')

  const today = getTodayDateString()

  // 1. Gastos de hoy
  const todayExpensesList = expenses.filter(e => e.fecha === today)
  const totalExpensesToday = todayExpensesList.reduce((acc, e) => acc + parseFloat(e.monto || 0), 0)

  // 2. Ventas de Casa de hoy
  const todayHomeSalesList = todayVentas.filter(v => v.fecha === today)
  const totalHomeSalesToday = todayHomeSalesList.reduce((acc, v) => acc + parseFloat(v.total || 0), 0)

  // 3. Ventas de Vendedores de hoy (Nube)
  const todayCloudSalesList = sales.filter(s => s.fecha === today)
  const totalCloudSalesToday = todayCloudSalesList.reduce((acc, s) => acc + parseFloat(s.monto || 0), 0)

  // 4. Ventas de Vendedores de hoy (Liquidación Local)
  const todayLocalTxList = vendedorTransactions.filter(t => t.fecha === today)
  const totalLocalTxToday = todayLocalTxList.reduce((acc, t) => acc + parseFloat(t.totalNeto || 0), 0)

  // Evitar duplicar: priorizamos ventas registradas en la nube hoy, si no hay, sumamos las liquidaciones locales
  const totalSellersToday = totalCloudSalesToday > 0 ? totalCloudSalesToday : totalLocalTxToday

  // Ventas Totales Producidas Hoy
  const totalSalesToday = totalHomeSalesToday + totalSellersToday

  // Unidades vendidas hoy (con la misma prioridad nube/local que el total en pesos)
  const unidadesCasaHoy = todayHomeSalesList.reduce((acc, v) => acc + (parseInt(v.unidades) || 0), 0)
  const unidadesVendedoresHoy = totalCloudSalesToday > 0
    ? todayCloudSalesList.reduce((acc, s) => acc + Math.max(0, parseInt(s.sold) || 0), 0)
    : todayLocalTxList.reduce((acc, t) => acc + Object.keys(t.entregas || {}).reduce(
      (suma, cat) => suma + Math.max(0, (parseInt(t.entregas[cat]) || 0) - (parseInt(t.devoluciones?.[cat]) || 0)), 0), 0)
  const unidadesVendidasHoy = unidadesCasaHoy + unidadesVendedoresHoy

  // Balance Neto del Negocio Hoy (Ganancias = Ventas - Gastos)
  const netEarningsToday = totalSalesToday - totalExpensesToday

  return (
    <section className="space-y-4 animate-fade-in">

      {/* 1. TARJETA HERO: BALANCE NETO DIARIO — estilo Oats igual que Factura */}
      <div className="relative bg-white rounded-[2rem] border border-stone-100 p-6 shadow-[0_8px_30px_rgb(0,0,0,0.02)]">
        {/* Cabecera: etiqueta + fecha larga + ícono calendario */}
        <div className="flex items-start justify-between border-b border-stone-100 pb-4 mb-4">
          <div>
            <p className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">Resumen Financiero</p>
            <p className="text-base font-extrabold text-stone-900 mt-0.5">{formatFechaLarga()}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-stone-50 border border-stone-200 flex items-center justify-center text-stone-500 shrink-0">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <rect x="3" y="4" width="18" height="18" rx="2" />
              <path d="M16 2v4M8 2v4M3 10h18" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>

        {/* Bloque Balance Neto (como la tarjeta TOTAL de la factura) */}
        <div className="bg-stone-50 rounded-2xl p-4 flex items-center justify-between">
          <div className="min-w-0">
            <p className="text-[10px] font-bold text-orange-600 uppercase tracking-widest">Balance Neto</p>
            <p className="text-xs font-bold text-stone-400 mt-1">
              {unidadesVendidasHoy} {unidadesVendidasHoy === 1 ? 'unidad vendida' : 'unidades vendidas'} · {todayExpensesList.length} {todayExpensesList.length === 1 ? 'gasto' : 'gastos'}
            </p>
          </div>
          <p className={`text-2xl font-black ${netEarningsToday >= 0 ? 'text-orange-600' : 'text-rose-600'}`}>
            $ {formatPrice(netEarningsToday)}
          </p>
        </div>
      </div>

      {/* 2. GRID DE ESTADÍSTICAS COMPLEMENTARIAS — cards blancas estilo Oats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">

        {/* Tarjeta Ingresos Totales */}
        <div className="bg-white rounded-3xl border border-stone-100 p-4 shadow-xs">
          <div className="flex items-center justify-between border-b border-stone-100 pb-2.5 mb-3">
            <p className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">Ingresos Producidos</p>
            <span className="text-lg">📈</span>
          </div>
          <p className="text-xl font-black text-stone-900">{formatCurrency(totalSalesToday)}</p>
          <div className="space-y-1.5 mt-3 text-xs font-semibold text-stone-500">
            <div className="flex justify-between">
              <span>🏠 Casa / Local</span>
              <span className="text-stone-900 font-bold">{formatCurrency(totalHomeSalesToday)}</span>
            </div>
            <div className="flex justify-between">
              <span>🚚 Vendedores</span>
              <span className="text-stone-900 font-bold">{formatCurrency(totalSellersToday)}</span>
            </div>
          </div>
        </div>

        {/* Tarjeta Egresos (Gastos Insumos) */}
        <div className="bg-white rounded-3xl border border-stone-100 p-4 shadow-xs">
          <div className="flex items-center justify-between border-b border-stone-100 pb-2.5 mb-3">
            <p className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">Egresos (Gastos)</p>
            <span className="text-lg">📉</span>
          </div>
          <p className="text-xl font-black text-stone-900">{formatCurrency(totalExpensesToday)}</p>
          <div className="space-y-1.5 mt-3 text-xs font-semibold text-stone-500">
            <div className="flex justify-between">
              <span>🌾 Insumos</span>
              <span className="text-stone-900 font-bold">{formatCurrency(totalExpensesToday)}</span>
            </div>
            <div className="flex justify-between">
              <span>📋 Compras hoy</span>
              <span className="text-stone-900 font-bold">{todayExpensesList.length}</span>
            </div>
          </div>
        </div>

        {/* Tarjeta Eficiencia / Rendimiento */}
        <div className="bg-white rounded-3xl border border-stone-100 p-4 shadow-xs">
          <div className="flex items-center justify-between border-b border-stone-100 pb-2.5 mb-3">
            <p className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">Eficiencia</p>
            <span className="text-lg">📊</span>
          </div>
          <p className="text-xl font-black text-stone-900">
            {totalSalesToday > 0 ? `${Math.round((netEarningsToday / totalSalesToday) * 100)}%` : '0%'}
          </p>
          <div className="space-y-1.5 mt-3 text-xs font-semibold text-stone-500">
            <div className="flex justify-between">
              <span>Ratio Gasto/Venta</span>
              <span className="text-stone-900 font-bold">
                {totalSalesToday > 0 ? `${Math.round((totalExpensesToday / totalSalesToday) * 100)}%` : '0%'}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Retorno</span>
              <span className="text-orange-600 font-bold">Ganancia limpia</span>
            </div>
          </div>
        </div>

      </div>

      {/* 3. SECCIÓN DE REGISTROS AL DETALLE */}
      <div className="space-y-3">

        {/* Tab bar selector del Feed — mismo estilo que Contar/Factura y Entregar/Recibir */}
        <div className="bg-stone-100 p-1.5 rounded-3xl flex gap-1.5 shadow-xs">
          <button
            onClick={() => setFeedView('ventas_nube')}
            className={`flex-1 min-w-0 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${feedView === 'ventas_nube' ? 'bg-white text-orange-600 shadow-sm' : 'text-stone-500 hover:text-stone-700 bg-transparent'}`}
          >
            <span>☁️</span>
            <span>Vendedores</span>
          </button>
          <button
            onClick={() => setFeedView('ventas_casa')}
            className={`flex-1 min-w-0 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${feedView === 'ventas_casa' ? 'bg-white text-orange-600 shadow-sm' : 'text-stone-500 hover:text-stone-700 bg-transparent'}`}
          >
            <span>🏠</span>
            <span>Casa</span>
          </button>
          <button
            onClick={() => setFeedView('gastos')}
            className={`flex-1 min-w-0 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${feedView === 'gastos' ? 'bg-white text-orange-600 shadow-sm' : 'text-stone-500 hover:text-stone-700 bg-transparent'}`}
          >
            <span>💸</span>
            <span>Gastos</span>
          </button>
        </div>

        {/* FEED 1: VENTAS EN LA NUBE (Sellers Cloud logs) — card horizontal estilo Conteo */}
        {feedView === 'ventas_nube' && (
          <div className="space-y-3 animate-fade-in">
            {todayCloudSalesList.length === 0 ? (
              <div className="bg-white rounded-3xl border border-stone-100 p-8 text-center space-y-3 shadow-xs">
                <div className="w-12 h-12 rounded-2xl bg-stone-50 text-stone-400 flex items-center justify-center text-2xl mx-auto">☁️</div>
                <p className="text-xs text-stone-500 leading-relaxed">No hay despachos a vendedores registrados hoy.</p>
              </div>
            ) : (
              todayCloudSalesList.map(item => (
                <div key={item.id} className="bg-white rounded-3xl border border-stone-100 p-4 shadow-xs flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-stone-50 text-stone-500 flex items-center justify-center text-lg shrink-0 border border-stone-100">👤</div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-stone-900 truncate">{item.seller}</p>
                    <p className="text-[10px] text-stone-400 mt-0.5">🍞 {item.breadType}</p>
                    <p className="text-[10px] text-stone-400 mt-0.5">{item.fecha} · {item.time}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-[10px] font-bold text-stone-400 uppercase tracking-wider">Vendidos</p>
                    <p className="text-base font-black text-stone-900 mt-0.5">{item.sold} und</p>
                    <p className="text-sm font-bold text-orange-600 mt-1">$ {formatPrice(item.monto)}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* FEED 2: VENTAS DESDE LA CASA — card horizontal */}
        {feedView === 'ventas_casa' && (
          <div className="space-y-3 animate-fade-in">
            {todayHomeSalesList.length === 0 ? (
              <div className="bg-white rounded-3xl border border-stone-100 p-8 text-center space-y-3 shadow-xs">
                <div className="w-12 h-12 rounded-2xl bg-stone-50 text-stone-400 flex items-center justify-center text-2xl mx-auto">🏠</div>
                <p className="text-xs text-stone-500 leading-relaxed">No se han registrado ventas desde la casa hoy.</p>
              </div>
            ) : (
              todayHomeSalesList.map(item => (
                <div key={item.id} className="bg-white rounded-3xl border border-stone-100 p-4 shadow-xs flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-stone-50 text-stone-500 flex items-center justify-center text-lg shrink-0 border border-stone-100">🧾</div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-stone-900 truncate">Factura de Casa</p>
                    <p className="text-[10px] text-stone-400 mt-0.5">
                      {item.tipo === 'tienda' ? 'Tienda o Persona' : 'Vendedor'} · {item.unidades} {item.unidades === 1 ? 'unidad' : 'unidades'}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-[10px] font-bold text-stone-400 uppercase tracking-wider">Total</p>
                    <p className="text-base font-black text-orange-600 mt-0.5">{formatCurrency(item.total)}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* FEED 3: GASTOS REGISTRADOS HOY — card horizontal */}
        {feedView === 'gastos' && (
          <div className="space-y-3 animate-fade-in">
            {todayExpensesList.length === 0 ? (
              <div className="bg-white rounded-3xl border border-stone-100 p-8 text-center space-y-3 shadow-xs">
                <div className="w-12 h-12 rounded-2xl bg-stone-50 text-stone-400 flex items-center justify-center text-2xl mx-auto">💸</div>
                <p className="text-xs text-stone-500 leading-relaxed">No se han registrado egresos de insumos hoy.</p>
              </div>
            ) : (
              todayExpensesList.map(item => (
                <div key={item.id} className="bg-white rounded-3xl border border-stone-100 p-4 shadow-xs flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-stone-50 text-stone-500 flex items-center justify-center text-lg shrink-0 border border-stone-100">🍞</div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-stone-900 truncate">{item.proveedor}</p>
                    <p className="text-[10px] text-stone-400 mt-0.5 truncate">{item.descripcion}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-[10px] font-bold text-stone-400 uppercase tracking-wider">Monto</p>
                    <p className="text-base font-black text-stone-900 mt-0.5">$ {formatPrice(item.monto)}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

      </div>

    </section>
  )
}