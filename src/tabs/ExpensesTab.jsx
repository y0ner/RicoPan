import React, { useState } from 'react'
import { useRicoPan } from '../context/RicoPanContext'
import { supabase } from '../supabaseClient'

export default function ExpensesTab() {
  const {
    expenses,
    gastoCategorias,
    handleAddGastoCategory,
    handleRemoveGastoCategory,
    handleDeleteExpense,
    fetchExpenses,
    confirm,
    formatPrice,
    formatCurrency
  } = useRicoPan()

  // State local para sub-pestañas internas: 'registrar' | 'historial' | 'config'
  const [expenseSubTab, setExpenseSubTab] = useState('registrar')

  // State local para el selector elegante
  const [isDropdownOpen, setIsDropdownOpen] = useState(false)

  // State local para registro rápido
  const [selectedCat, setSelectedCat] = useState('')
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(() => {
    const d = new Date()
    const year = d.getFullYear()
    const month = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  })
  const [status, setStatus] = useState('Pagado')

  // State local para crear nueva categoría
  const [newCatName, setNewCatName] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Asignar icono según el nombre de la categoría de forma inteligente
  const getCategoryIcon = (catName) => {
    const name = (catName || '').toLowerCase()
    if (name.includes('harina')) return '🌾'
    if (name.includes('mantequilla') || name.includes('manteca')) return '🧈'
    if (name.includes('huevo')) return '🥚'
    if (name.includes('azucar') || name.includes('azúcar')) return '🍚'
    if (name.includes('levadura')) return '🧪'
    if (name.includes('gasolina') || name.includes('gasol') || name.includes('combustible') || name.includes('moto')) return '⛽'
    if (name.includes('bolsa')) return '🛍️'
    if (name.includes('alquiler') || name.includes('renta')) return '🏠'
    if (name.includes('luz') || name.includes('electricidad') || name.includes('luz')) return '💡'
    if (name.includes('agua')) return '💧'
    if (name.includes('gas') || name.includes('balón') || name.includes('balon')) return '🔥'
    if (name.includes('proveedor') || name.includes('compras')) return '📦'
    return '💸'
  }

  // Guardar Gasto
  const handleSaveQuickExpense = async (e) => {
    e.preventDefault()
    if (!selectedCat) {
      alert('Por favor selecciona una categoría de insumos.')
      return
    }
    const parsedAmount = parseFloat(amount)
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      alert('Por favor ingresa un monto válido mayor a 0.')
      return
    }

    setIsSubmitting(true)
    const { error } = await supabase
      .from('gastos')
      .insert([{
        proveedor: selectedCat,
        descripcion: description.trim() || `Compra de ${selectedCat}`,
        monto: parsedAmount,
        fecha: date,
        estado: status
      }])

    setIsSubmitting(false)
    if (error) {
      alert('Error al registrar el gasto: ' + error.message)
    } else {
      setSelectedCat('')
      setDescription('')
      setAmount('')
      fetchExpenses()
      alert('¡Gasto registrado con éxito!')
      setExpenseSubTab('historial')
    }
  }

  // Limpiar historial de gastos
  const handleClearExpensesHistory = async () => {
    if (!await confirm('¿Estás seguro de que deseas eliminar todo el historial de gastos registrados de la base de datos?', {
      title: 'Eliminar historial de gastos',
      confirmText: 'Sí, eliminar',
      type: 'warning'
    })) return
    if (!await confirm('¿COMPLETAMENTE SEGURO? Esta acción es irreversible y borrará permanentemente todos los gastos en Supabase.', {
      title: 'Confirmación final',
      confirmText: 'Sí, borrar todo',
      type: 'error'
    })) return

    const { error } = await supabase
      .from('gastos')
      .delete()
      .gte('monto', 0)

    if (error) {
      alert('Error al limpiar el historial de gastos: ' + error.message)
    } else {
      fetchExpenses()
      alert('Historial de gastos borrado con éxito.')
    }
  }

  return (
    <div className="space-y-4 animate-fade-in">
      
      {/* Barra de Navegación de Sub-pestañas */}
      <div className="bg-stone-100 p-1.5 rounded-3xl flex gap-1.5 shadow-xs">
        <button
          onClick={() => setExpenseSubTab('registrar')}
          className={`flex-1 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${expenseSubTab === 'registrar' ? 'bg-white text-orange-600 shadow-sm' : 'text-stone-500 hover:text-stone-700 bg-transparent'}`}
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>Registrar</span>
        </button>
        <button
          onClick={() => setExpenseSubTab('historial')}
          className={`flex-1 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${expenseSubTab === 'historial' ? 'bg-white text-orange-600 shadow-sm' : 'text-stone-500 hover:text-stone-700 bg-transparent'}`}
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2" />
          </svg>
          <span>Historial</span>
          {expenses.length > 0 && (
            <span className="bg-orange-500 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full shrink-0">
              {expenses.length}
            </span>
          )}
        </button>
        <button
          onClick={() => setExpenseSubTab('config')}
          className={`flex-1 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${expenseSubTab === 'config' ? 'bg-white text-orange-600 shadow-sm' : 'text-stone-500 hover:text-stone-700 bg-transparent'}`}
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10" />
          </svg>
          <span>Insumos</span>
        </button>
      </div>

      {/* =================== SUB-TAB: REGISTRAR GASTO =================== */}
      {expenseSubTab === 'registrar' && (
        <form onSubmit={handleSaveQuickExpense} className="bg-white rounded-[2rem] border border-stone-100 p-6 shadow-[0_8px_30px_rgb(0,0,0,0.01)] space-y-5 animate-fade-in">
          <div className="border-b border-stone-100 pb-3">
            <h3 className="text-sm font-bold text-stone-900 uppercase tracking-wide">Registrar Compra de Insumos</h3>
            <p className="text-[10px] text-stone-400 font-bold mt-1 uppercase">Sincroniza tus egresos en tiempo real</p>
          </div>

          {/* Selector elegante y desplegable */}
          <div className="space-y-2 relative">
            <label className="block text-xs font-black text-stone-500">
              1. Selecciona la Categoría o Insumo
            </label>
            
            <button
              type="button"
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
              className="w-full bg-stone-50 border border-stone-200 rounded-xl p-3.5 text-left text-base font-semibold text-stone-850 flex items-center justify-between hover:bg-stone-100/50 transition-all cursor-pointer shadow-3xs"
            >
              <span className="flex items-center gap-2">
                {selectedCat ? (
                  <>
                    <span className="text-xl">{getCategoryIcon(selectedCat)}</span>
                    <span className="font-extrabold text-stone-900">{selectedCat}</span>
                  </>
                ) : (
                  <span className="text-stone-400 font-semibold text-sm">Elige un insumo (harina, mantequilla, etc.)</span>
                )}
              </span>
              <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 text-stone-400 transition-transform duration-300 ${isDropdownOpen ? 'rotate-180 text-orange-600' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {isDropdownOpen && (
              <>
                {/* Overlay transparente para cerrar al hacer clic fuera */}
                <div className="fixed inset-0 z-10 cursor-default" onClick={() => setIsDropdownOpen(false)}></div>
                
                {/* Desplegable animado */}
                <div className="absolute left-0 right-0 mt-2 bg-white border border-stone-150 rounded-2xl shadow-xl z-20 max-h-60 overflow-y-auto animate-scale-up p-2 space-y-1">
                  {gastoCategorias.length === 0 ? (
                    <p className="text-xs text-stone-400 p-4 text-center font-bold">No hay categorías. Ve a "Insumos" para crearlas.</p>
                  ) : (
                    gastoCategorias.map(cat => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => {
                          setSelectedCat(cat)
                          setIsDropdownOpen(false)
                        }}
                        className={`w-full flex items-center gap-3 px-4.5 py-3 rounded-xl text-xs font-bold text-left transition-colors cursor-pointer ${selectedCat === cat ? 'bg-orange-50 text-orange-850' : 'text-stone-700 hover:bg-stone-50'}`}
                      >
                        <span className="text-lg">{getCategoryIcon(cat)}</span>
                        <span>{cat}</span>
                      </button>
                    ))
                  )}
                </div>
              </>
            )}
          </div>

          {/* Campos numéricos y fechas */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-black text-stone-500 mb-1.5">2. Valor del Gasto ($) *</label>
              <input
                type="number"
                step="0.01"
                min="0"
                placeholder="Ej: 450"
                value={amount}
                onChange={(e) => {
                  const val = parseFloat(e.target.value)
                  if (val < 0) {
                    setAmount('0')
                  } else {
                    setAmount(e.target.value)
                  }
                }}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl p-3 text-base focus:outline-none focus:border-orange-500 focus:bg-white transition-all font-semibold"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-black text-stone-500 mb-1.5">3. Fecha de Compra</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl p-3 text-base focus:outline-none focus:border-orange-500 focus:bg-white transition-all font-semibold"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-black text-stone-500 mb-1.5">4. Detalle / Cantidad (Opcional)</label>
            <input
              type="text"
              placeholder="Ej: 3 sacos de harina, 2 cajas de mantequilla"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-stone-50 border border-stone-200 rounded-xl p-3 text-base focus:outline-none focus:border-orange-500 focus:bg-white transition-all font-semibold"
            />
          </div>

          <div>
            <label className="block text-xs font-black text-stone-500 mb-1.5">Estado de Pago</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full bg-stone-50 border border-stone-200 rounded-xl p-3 text-base focus:outline-none focus:border-orange-500 focus:bg-white transition-all font-semibold text-stone-850"
            >
              <option value="Pagado">🟢 Pagado (Efectivo/Transferencia)</option>
              <option value="Pendiente">🔴 Pendiente (Deuda a Proveedor)</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={isSubmitting || !selectedCat || !amount}
            className="w-full bg-orange-600 hover:bg-orange-700 text-white font-bold py-4 rounded-2xl text-sm shadow-md transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {isSubmitting ? 'Registrando...' : 'Registrar Gasto'}
          </button>
        </form>
      )}

      {/* =================== SUB-TAB: HISTORIAL DE COMPRAS =================== */}
      {expenseSubTab === 'historial' && (
        <div className="space-y-4 animate-fade-in">
          
          {/* Cabecera con botón Limpiar */}
          <div className="flex items-center justify-between gap-4 border-b border-stone-100 pb-3">
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-bold text-stone-400 uppercase tracking-widest">Historial de Compras</h3>
              <span className="bg-orange-100 text-orange-850 text-[10px] font-black px-2.5 py-1 rounded-full">
                {expenses.length} Transacciones
              </span>
            </div>
            {expenses.length > 0 && (
              <button
                type="button"
                onClick={handleClearExpensesHistory}
                className="text-[10px] font-bold text-rose-600 hover:text-rose-700 bg-white hover:bg-rose-50 px-2.5 py-1.5 rounded-xl transition-all cursor-pointer border border-stone-200 hover:border-rose-200 flex items-center gap-1 shadow-3xs"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
                <span>Limpiar Historial</span>
              </button>
            )}
          </div>

          {expenses.length === 0 ? (
            <div className="bg-white rounded-3xl border border-stone-100 p-8 text-center space-y-3 shadow-xs">
              <div className="w-12 h-12 rounded-2xl bg-stone-50 text-stone-400 flex items-center justify-center text-xl mx-auto">💸</div>
              <h4 className="font-bold text-stone-900 text-sm">Sin gastos registrados</h4>
              <p className="text-xs text-stone-500 leading-relaxed max-w-sm mx-auto">
                Las compras registradas se sincronizarán y se mostrarán aquí. Comienza registrando un gasto en la pestaña de <strong>Registrar</strong>.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {expenses.map(exp => (
                <div key={exp.id} className="bg-white rounded-3xl border border-stone-100 p-5 shadow-xs flex items-center justify-between gap-4 hover:border-orange-200 transition-all">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-extrabold text-stone-900 text-base">
                        {getCategoryIcon(exp.proveedor)} {exp.proveedor}
                      </span>
                      <span className={`px-2 py-0.5 rounded-lg text-[9px] font-bold ${exp.estado === 'Pagado' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100/50' : 'bg-amber-50 text-amber-700 border border-amber-150/50'}`}>
                        {exp.estado}
                      </span>
                    </div>
                    <p className="text-xs text-stone-400 mt-1 uppercase font-semibold">Detalle: {exp.descripcion}</p>
                    <p className="text-[10px] text-stone-400 mt-0.5">Fecha: {exp.fecha}</p>
                  </div>
                  <div className="text-right shrink-0 flex flex-col items-end gap-2">
                    <span className="text-lg font-black text-rose-600 block">
                      - $ {formatPrice(exp.monto)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteExpense(exp.id)}
                      className="text-[10px] font-bold text-rose-650 hover:bg-rose-50 px-2 py-1 rounded-lg border border-transparent hover:border-rose-100 transition-all cursor-pointer"
                    >
                      ✕ Eliminar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* =================== SUB-TAB: CONFIGURAR INSUMOS (CATEGORÍAS) =================== */}
      {expenseSubTab === 'config' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 animate-fade-in">
          
          {/* Card Crear Categoría */}
          <div className="bg-white rounded-[2rem] border border-stone-100 p-6 shadow-[0_8px_30px_rgb(0,0,0,0.01)] space-y-4">
            <h4 className="text-xs font-bold text-stone-850 border-b border-stone-100 pb-2.5 uppercase tracking-wider">Crear Categoría</h4>
            <div>
              <label className="block text-[10px] text-stone-400 font-bold uppercase tracking-wider mb-1.5">Nombre del Insumo / Concepto</label>
              <input
                type="text"
                placeholder="Ej: Levadura, Azúcar, Gas"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                className="w-full bg-stone-50 border border-stone-200 rounded-xl p-3.5 text-sm font-semibold focus:outline-none focus:border-orange-500 focus:bg-white transition-all"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                if (newCatName.trim()) {
                  handleAddGastoCategory(newCatName);
                  setNewCatName('');
                }
              }}
              className="w-full bg-orange-600 hover:bg-orange-700 text-white font-bold py-3 rounded-xl text-xs shadow-3xs transition-colors cursor-pointer"
            >
              Agregar Categoría
            </button>
          </div>

          {/* Card Categorías Activas */}
          <div className="bg-white rounded-[2rem] border border-stone-100 p-6 shadow-[0_8px_30px_rgb(0,0,0,0.01)] space-y-4">
            <h4 className="text-xs font-bold text-stone-850 border-b border-stone-100 pb-2.5 uppercase tracking-wider">Categorías Activas</h4>
            <div className="flex flex-wrap gap-2.5 max-h-56 overflow-y-auto pr-1">
              {gastoCategorias.map(cat => (
                <div key={cat} className="flex items-center gap-1.5 bg-orange-50/50 text-orange-700 border border-orange-100/50 rounded-xl pl-3 pr-2 py-1.5 text-xs font-black shadow-3xs">
                  <span>{getCategoryIcon(cat)} {cat}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveGastoCategory(cat)}
                    className="text-orange-400 hover:text-orange-700 transition-colors p-0.5 cursor-pointer rounded-full"
                    title="Eliminar categoría"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          </div>

        </div>
      )}

    </div>
  )
}
