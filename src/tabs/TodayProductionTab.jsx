import React, { useState, useEffect } from 'react'
import { useRicoPan } from '../context/RicoPanContext'
import { jsPDF } from 'jspdf'
import { esNativo, compartirArchivo } from '../lib/nativo'

export default function TodayProductionTab() {
  const {
    panes,
    getTodayDateString,
    formatFechaLarga,
    getBreadMetadata,
    supabase,
    setActiveTab,
    formatPrice
  } = useRicoPan()

  const [productionCounts, setProductionCounts] = useState({})
  const [activeSubTab, setActiveSubTab] = useState('count')
  const [loadingSave, setLoadingSave] = useState(false)
  const [history, setHistory] = useState([])
  const [loadingHistory, setLoadingHistory] = useState(false)
  const [dbError, setDbError] = useState(false)

  const today = getTodayDateString()

  // Load counts on mount
  useEffect(() => {
    const saved = localStorage.getItem(`ricopan_production_${today}`)
    if (saved) {
      try {
        setProductionCounts(JSON.parse(saved))
      } catch (e) {
        console.error("Error al parsear producción de hoy de localStorage", e)
      }
    }
    fetchHistory()
  }, [])

  // Fetch production history from Supabase
  const fetchHistory = async () => {
    setLoadingHistory(true)
    try {
      const { data, error } = await supabase
        .from('produccion_diaria')
        .select(`
          cantidad,
          fecha,
          pan_id,
          panes (
            nombre
          )
        `)
        .order('fecha', { ascending: false })
        .limit(200)

      if (error) {
        if (error.code === '42P01') {
          setDbError(true)
        }
        throw error
      }

      if (data && data.length > 0) {
        const mapped = data.map(item => ({
          fecha: item.fecha,
          cantidad: item.cantidad,
          panId: item.pan_id,
          nombre: item.panes?.nombre || 'Pan'
        }))
        setHistory(mapped)
        localStorage.setItem('ricopan_production_history_cache', JSON.stringify(mapped))
      } else {
        // Tabla vacía — sin datos reales todavía, NO inventamos nada
        const cached = localStorage.getItem('ricopan_production_history_cache')
        if (cached) {
          setHistory(JSON.parse(cached))
        } else {
          setHistory([])
        }
      }
    } catch (err) {
      console.warn("Suscripción local / Offline o tabla inexistente. Usando caché local.")
      const cached = localStorage.getItem('ricopan_production_history_cache')
      if (cached) {
        setHistory(JSON.parse(cached))
      } else {
        // Sin red + sin caché + sin tabla = honest empty state
        setHistory([])
      }
    } finally {
      setLoadingHistory(false)
    }
  }

  const updateCount = (panId, amount) => {
    const current = productionCounts[panId] || 0
    const updated = Math.max(0, current + amount)
    const newCounts = { ...productionCounts, [panId]: updated }
    setProductionCounts(newCounts)
    localStorage.setItem(`ricopan_production_${today}`, JSON.stringify(newCounts))
  }

  const handleSaveProduction = async () => {
    setLoadingSave(true)
    try {
      localStorage.setItem(`ricopan_production_${today}`, JSON.stringify(productionCounts))
      
      // Attempt saving to Supabase
      const { error: deleteError } = await supabase
        .from('produccion_diaria')
        .delete()
        .eq('fecha', today)
        
      if (deleteError) {
        if (deleteError.code === '42P01') {
          setDbError(true)
          throw new Error('La tabla "produccion_diaria" no existe en Supabase.')
        }
        throw deleteError
      }
      
      const insertData = Object.entries(productionCounts)
        .filter(([_, qty]) => qty > 0)
        .map(([panId, qty]) => ({
          pan_id: panId,
          cantidad: qty,
          fecha: today
        }))
        
      if (insertData.length > 0) {
        const { error: insertError } = await supabase
          .from('produccion_diaria')
          .insert(insertData)
          
        if (insertError) throw insertError
      }
      
      alert('¡Producción de hoy guardada con éxito!')
      fetchHistory()
    } catch (err) {
      console.error(err)
      if (err.message.includes('produccion_diaria')) {
        alert('Guardado en caché local con éxito. Nota: Recuerda crear la tabla "produccion_diaria" en Supabase en el SQL Editor para sincronizar con otros teléfonos.')
      } else {
        alert('Guardado en caché local (Offline). Sincronización pendiente: ' + err.message)
      }
      
      // Append manually to local history for instant simulation
      const todayEntries = Object.entries(productionCounts)
        .filter(([_, qty]) => qty > 0)
        .map(([panId, qty]) => {
          const pan = panes.find(p => p.id === panId)
          return {
            fecha: today,
            cantidad: qty,
            panId: panId,
            nombre: pan ? pan.nombre : 'Pan'
          }
        })
      
      if (todayEntries.length > 0) {
        setHistory(prev => {
          const filtered = prev.filter(item => item.fecha !== today)
          const updated = [...todayEntries, ...filtered]
          localStorage.setItem('ricopan_production_history_cache', JSON.stringify(updated))
          return updated
        })
      }
    } finally {
      setLoadingSave(false)
    }
  }

  const handleResetCounts = () => {
    if (window.confirm('¿Deseas reiniciar a cero todos los contadores de producción de hoy?')) {
      localStorage.removeItem(`ricopan_production_${today}`)
      setProductionCounts({})
    }
  }

  // PDF Generator
  const generatePDF = () => {
    const doc = new jsPDF()
    
    // Header Banner
    doc.setFillColor(249, 115, 22) // Orange-500
    doc.rect(0, 0, 210, 38, 'F')
    
    // Header Text
    doc.setFont("helvetica", "bold")
    doc.setFontSize(20)
    doc.setTextColor(255, 255, 255)
    doc.text("RicoPan - Reporte de Producción", 20, 24)
    
    doc.setFont("helvetica", "normal")
    doc.setFontSize(10)
    doc.text(`Fecha del Conteo: ${formatFechaLarga()}`, 20, 32)
    
    let y = 56
    
    // Table Header
    doc.setFont("helvetica", "bold")
    doc.setFontSize(11)
    doc.setTextColor(120, 113, 108) // Stone-500
    doc.text("CLASE DE PAN", 25, y)
    doc.text("PRODUCIDO (PAQUETES)", 135, y)
    
    doc.setDrawColor(231, 229, 228) // Stone-200
    doc.setLineWidth(0.5)
    doc.line(20, y + 4, 190, y + 4)
    
    y += 14
    doc.setFont("helvetica", "normal")
    doc.setTextColor(28, 25, 23) // Stone-900
    
    let totalQty = 0
    let hasItems = false
    
    panes.forEach(pan => {
      const qty = productionCounts[pan.id] || 0
      if (qty > 0) {
        hasItems = true
        doc.text(pan.nombre, 25, y)
        doc.text(qty.toString(), 135, y)
        totalQty += qty
        y += 10
        
        doc.setDrawColor(245, 245, 244) // Stone-100
        doc.line(20, y - 4, 190, y - 4)
        
        if (y > 270) {
          doc.addPage()
          y = 20
        }
      }
    })
    
    if (!hasItems) {
      doc.setFont("helvetica", "italic")
      doc.text("No se registraron productos producidos el día de hoy.", 25, y)
      y += 10
    }
    
    // Total Row
    doc.setDrawColor(234, 88, 12) // Orange-600
    doc.setLineWidth(1)
    doc.line(20, y, 190, y)
    
    y += 10
    doc.setFont("helvetica", "bold")
    doc.setFontSize(12)
    doc.setTextColor(234, 88, 12)
    doc.text("TOTAL PRODUCIDO HOY", 25, y)
    doc.text(`${totalQty} paquetes`, 135, y)
    
    // Signature block
    y += 28
    if (y < 260) {
      doc.setDrawColor(214, 211, 209) // Stone-300
      doc.setLineWidth(0.5)
      doc.line(25, y, 95, y)
      
      doc.setFont("helvetica", "normal")
      doc.setFontSize(9)
      doc.setTextColor(120, 113, 108)
      doc.text("Firma de control (responsable)", 25, y + 5)
    }
    
    // Footer
    doc.setFont("helvetica", "italic")
    doc.setFontSize(8)
    doc.setTextColor(168, 162, 158)
    doc.text("Generado con RicoPan.", 20, 285)
    
    return doc
  }

  const handleDownloadPDF = async () => {
    try {
      const doc = generatePDF()
      const nombre = `RicoPan_Produccion_${today}.pdf`
      if (esNativo()) {
        await compartirArchivo({
          blob: doc.output('blob'),
          nombre,
          titulo: 'Reporte de Producción RicoPan',
          texto: `Reporte de producción RicoPan del ${formatFechaLarga()}`
        })
      } else {
        doc.save(nombre)
      }
    } catch (e) {
      alert("Error al generar PDF: " + e.message)
    }
  }

  // Share via WhatsApp or Web Share API
  const handleShareReport = async () => {
    let reportText = `*RicoPan - Reporte de Producción* 📦\n`
    reportText += `_Fecha: ${formatFechaLarga()}_\n\n`
    reportText += `*Detalle:*\n`
    
    let totalQty = 0
    panes.forEach(pan => {
      const qty = productionCounts[pan.id] || 0
      if (qty > 0) {
        reportText += `• ${pan.nombre}: *${qty} paquetes*\n`
        totalQty += qty
      }
    })
    
    reportText += `\n*Total Producido:* *${totalQty} paquetes*\n`
    reportText += `_Generado con RicoPan_`
    
    try {
      const doc = generatePDF()
      const compartido = await compartirArchivo({
        blob: doc.output('blob'),
        nombre: `RicoPan_Produccion_${today}.pdf`,
        titulo: 'Reporte de Producción RicoPan',
        texto: `Reporte de producción RicoPan del ${formatFechaLarga()}`
      })
      if (compartido || esNativo()) return
    } catch (err) {
      if (esNativo()) {
        alert("Error al compartir reporte: " + err.message)
        return
      }
      console.warn('No se pudo compartir el archivo PDF, usando texto alternativo:', err)
    }

    // Fallback en web: share formatted text via Web Share API or WhatsApp API
    const encodedText = encodeURIComponent(reportText)
    const whatsappUrl = `https://api.whatsapp.com/send?text=${encodedText}`
    
    if (navigator.share) {
      navigator.share({
        title: 'Reporte de Producción RicoPan',
        text: reportText
      }).catch((err) => {
        console.warn('Error al compartir texto con Web Share API, abriendo WhatsApp:', err)
        window.open(whatsappUrl, '_blank')
      })
    } else {
      window.open(whatsappUrl, '_blank')
    }
  }

  // --- STATS CALCULATIONS ---
  const getWeekDayStats = () => {
    const dayNames = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']
    const dayShortNames = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
    
    // Group history by date
    const dateTotals = {}
    history.forEach(item => {
      const dateStr = item.fecha
      if (!dateTotals[dateStr]) {
        // Use afternoon/noon to prevent timezone issues
        const dateObj = new Date(dateStr + 'T12:00:00')
        const day = dateObj.getDay() // 0 = Sun, 1 = Mon, ..., 6 = Sat
        const idx = day === 0 ? 6 : day - 1 // 0 = Lun, ..., 6 = Dom
        dateTotals[dateStr] = { qty: 0, dayIndex: idx }
      }
      dateTotals[dateStr].qty += item.cantidad
    })
    
    const daySums = [0, 0, 0, 0, 0, 0, 0]
    const dayCounts = [0, 0, 0, 0, 0, 0, 0]
    
    Object.values(dateTotals).forEach(dayObj => {
      daySums[dayObj.dayIndex] += dayObj.qty
      dayCounts[dayObj.dayIndex] += 1
    })
    
    const dayAverages = daySums.map((sum, i) => {
      const count = dayCounts[i]
      return count > 0 ? Math.round(sum / count) : 0
    })
    
    return {
      labels: dayShortNames,
      fullLabels: dayNames,
      values: dayAverages
    }
  }

  const getBreadStats = () => {
    const totals = {}
    history.forEach(item => {
      totals[item.nombre] = (totals[item.nombre] || 0) + item.cantidad
    })
    
    const sorted = Object.entries(totals)
      .sort((a, b) => b[1] - a[1])
      .map(([nombre, cantidad]) => ({ nombre, cantidad }))
      
    const totalProduction = sorted.reduce((acc, item) => acc + item.cantidad, 0)
    
    return {
      items: sorted.slice(0, 5),
      total: totalProduction
    }
  }

  const hasProductionToday = Object.values(productionCounts).some(c => c > 0)
  const weekDayStats = getWeekDayStats()
  const breadStats = getBreadStats()
  const maxAverageVal = Math.max(...weekDayStats.values, 10)

  // Empty state if no panes exist in catalog
  if (panes.length === 0) {
    return (
      <div className="bg-white rounded-3xl border border-stone-100 p-8 text-center space-y-4 max-w-md mx-auto shadow-xs">
        <div className="w-14 h-14 rounded-2xl bg-orange-50 text-orange-600 flex items-center justify-center text-3xl mx-auto">🥖</div>
        <h3 className="font-black text-stone-900 text-base">¿Aún no tienes panes?</h3>
        <p className="text-xs text-stone-500 leading-relaxed">
          Para poder registrar el producido de hoy, primero debes agregar tus productos al catálogo.
        </p>
        <button
          onClick={() => setActiveTab('add_bread')}
          className="bg-orange-600 hover:bg-orange-700 text-white font-bold px-5 py-2.5 rounded-xl text-xs shadow-md transition-all cursor-pointer"
        >
          Ir a Agregar Panes
        </button>
      </div>
    )
  }

  return (
    <section className="space-y-4 animate-fade-in">
      {/* Tab Selector */}
      <div className="bg-stone-100 p-1.5 rounded-3xl flex gap-1.5 shadow-xs">
        <button
          onClick={() => setActiveSubTab('count')}
          className={`flex-1 py-3 rounded-2xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${activeSubTab === 'count' ? 'bg-white text-orange-600 shadow-sm' : 'text-stone-500 hover:text-stone-700 bg-transparent'}`}
        >
          <span>📦 Contar</span>
        </button>
        <button
          onClick={() => setActiveSubTab('report')}
          className={`flex-1 py-3 rounded-2xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${activeSubTab === 'report' ? 'bg-white text-orange-600 shadow-sm' : 'text-stone-500 hover:text-stone-700 bg-transparent'}`}
        >
          <span>🧾 Reporte PDF</span>
        </button>
        <button
          onClick={() => setActiveSubTab('analytics')}
          className={`flex-1 py-3 rounded-2xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${activeSubTab === 'analytics' ? 'bg-white text-orange-600 shadow-sm' : 'text-stone-500 hover:text-stone-700 bg-transparent'}`}
        >
          <span>📊 Analíticas</span>
        </button>
      </div>

      {/* RLS missing table helper message */}
      {dbError && activeSubTab === 'count' && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-[11px] text-amber-900 leading-snug animate-fade-in">
          ⚠️ <strong>Nota de Sincronización:</strong> La tabla <code>produccion_diaria</code> no está creada en tu base de datos de Supabase. Los registros se están guardando de forma segura en este teléfono móvil. Consulta el archivo <strong>PROJECT_CONTEXT.md</strong> para obtener el script SQL de creación.
        </div>
      )}

      {/* ======================= SUB-TAB: CONTAR PRODUCIDO ======================= */}
      {activeSubTab === 'count' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center px-1">
            <span className="text-[10px] font-bold text-stone-400 uppercase tracking-wide">Clases de pan ({panes.length})</span>
            {hasProductionToday && (
              <button
                onClick={handleResetCounts}
                className="text-[10px] font-bold text-rose-600 hover:text-rose-700 transition-colors cursor-pointer"
              >
                Reiniciar Contadores ✕
              </button>
            )}
          </div>

          <div className="space-y-4">
            {panes.map(pan => {
              const meta = getBreadMetadata(pan)
              const qty = productionCounts[pan.id] || 0

              return (
                <div
                  key={pan.id}
                  className="bg-white rounded-3xl border border-stone-100 p-4 shadow-xs flex items-stretch gap-4 transition-all hover:border-orange-200"
                >
                  {/* Image on left */}
                  <div className="w-24 h-24 shrink-0 rounded-2xl overflow-hidden bg-stone-50 border border-stone-100">
                    {meta.photo ? (
                      <img src={meta.photo} alt={pan.nombre} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-orange-600 text-3xl bg-orange-50/50">🥖</div>
                    )}
                  </div>

                  {/* Details on right */}
                  <div className="flex-1 flex flex-col justify-between py-0.5 min-w-0">
                    <div>
                      <h3 className="font-bold text-stone-900 text-base truncate">{pan.nombre}</h3>
                      <p className="text-[10px] text-stone-400 font-bold uppercase tracking-wider mt-0.5">Cantidad Producida</p>
                    </div>

                    {/* Selector [- qty +] */}
                    <div className="flex items-stretch gap-1 bg-stone-50 border border-stone-200 rounded-2xl p-1 max-w-[200px]">
                      <button
                        onClick={() => updateCount(pan.id, -1)}
                        className="w-10 rounded-xl bg-white flex items-center justify-center font-bold text-stone-500 hover:bg-stone-100 cursor-pointer text-lg transition-colors"
                      >
                        −
                      </button>
                      <span className="flex-1 flex items-center justify-center font-black text-stone-850 text-sm">
                        {qty} {qty === 1 ? 'pq' : 'pqs'}
                      </span>
                      <button
                        onClick={() => updateCount(pan.id, 1)}
                        className="w-10 rounded-xl bg-orange-500 text-white flex items-center justify-center font-bold hover:bg-orange-600 cursor-pointer text-lg transition-colors"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          <button
            onClick={handleSaveProduction}
            disabled={loadingSave}
            className="w-full bg-orange-600 hover:bg-orange-700 text-white font-bold py-4 rounded-2xl text-sm shadow-md transition-all cursor-pointer flex items-center justify-center gap-2 mt-2 disabled:opacity-50"
          >
            {loadingSave ? (
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
            ) : (
              <>
                <span>💾 Guardar Producción de Hoy</span>
              </>
            )}
          </button>
        </div>
      )}

      {/* ======================= SUB-TAB: REPORTE PDF / COMPARTIR ======================= */}
      {activeSubTab === 'report' && (
        <div className="space-y-4 animate-fade-in">
          {hasProductionToday ? (
            (() => {
              const items = panes
                .filter(pan => (productionCounts[pan.id] || 0) > 0)
                .map(pan => {
                  const meta = getBreadMetadata(pan)
                  return {
                    id: pan.id,
                    nombre: pan.nombre,
                    qty: productionCounts[pan.id],
                    photo: meta?.photo || null
                  }
                })

              const totalQty = items.reduce((acc, i) => acc + i.qty, 0)

              return (
                <>
                  <div className="relative bg-white rounded-[2rem] border border-stone-100 p-6 shadow-[0_8px_30px_rgb(0,0,0,0.02)] space-y-5">
                    {/* Header */}
                    <div className="flex items-center justify-between border-b border-stone-100 pb-4">
                      <div>
                        <p className="text-[10px] font-bold text-orange-600 uppercase tracking-widest">Reporte Producido</p>
                        <p className="text-lg font-black text-stone-900 mt-0.5">{formatFechaLarga()}</p>
                      </div>
                      <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center text-xl shrink-0 border border-orange-100 shadow-xs">
                        📦
                      </div>
                    </div>

                    {/* Table items */}
                    <div className="divide-y divide-stone-100">
                      {items.map(item => (
                        <div key={item.id} className="flex items-center gap-4 py-3.5">
                          {item.photo ? (
                            <img src={item.photo} alt={item.nombre} className="w-14 h-14 rounded-2xl object-cover bg-stone-50 shrink-0 border border-stone-100" />
                          ) : (
                            <div className="w-14 h-14 rounded-2xl bg-orange-50 text-orange-600 border border-orange-100 flex items-center justify-center text-xl shrink-0">🥖</div>
                          )}
                          <div className="flex-1 flex justify-between items-center min-w-0">
                            <p className="text-sm font-bold text-stone-900 truncate">{item.nombre}</p>
                            <span className="font-extrabold text-stone-850 text-sm shrink-0">
                              {item.qty} {item.qty === 1 ? 'paquete' : 'paquetes'}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Totales */}
                    <div className="bg-stone-50 rounded-2xl p-4 flex items-center justify-between mt-2">
                      <div>
                        <p className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">Suma Producida</p>
                        <p className="text-xs text-stone-500 font-semibold mt-0.5">Clases de pan contadas: {items.length}</p>
                      </div>
                      <p className="text-xl font-black text-orange-600">{totalQty} pqts</p>
                    </div>
                  </div>

                  {/* Actions buttons */}
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={handleDownloadPDF}
                      className="py-4 px-4 bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold rounded-2xl text-xs shadow-xs transition-all cursor-pointer flex items-center justify-center gap-2"
                    >
                      <span>📥 Descargar PDF</span>
                    </button>
                    <button
                      onClick={handleShareReport}
                      className="py-4 px-4 bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-2xl text-xs shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
                    >
                      <span>💬 Compartir Reporte</span>
                    </button>
                  </div>
                </>
              )
            })()
          ) : (
            <div className="bg-white rounded-3xl border border-stone-100 p-8 text-center space-y-4 max-w-md mx-auto shadow-xs">
              <div className="w-14 h-14 rounded-2xl bg-orange-50 text-orange-600 border border-orange-100 flex items-center justify-center text-2xl mx-auto">📦</div>
              <h3 className="font-black text-stone-900 text-base">Aún sin conteo de producción</h3>
              <p className="text-xs text-stone-500 leading-relaxed">
                Ingresa primero en la pestaña <strong>Contar</strong> para ingresar los paquetes de pan producidos hoy y generar el reporte.
              </p>
              <button
                onClick={() => setActiveSubTab('count')}
                className="bg-orange-600 hover:bg-orange-700 text-white font-bold px-5 py-2.5 rounded-xl text-xs shadow-md transition-all cursor-pointer"
              >
                Registrar Producción
              </button>
            </div>
          )}
        </div>
      )}

      {/* ======================= SUB-TAB: ANALÍTICAS DE PRODUCCIÓN ======================= */}
      {activeSubTab === 'analytics' && (
        <div className="space-y-5 animate-fade-in">
          {/* Chart 1: Average by Day of Week */}
          <div className="bg-white rounded-[2rem] border border-stone-100 p-6 shadow-[0_8px_30px_rgb(0,0,0,0.02)] space-y-4">
            <div>
              <p className="text-[10px] font-bold text-orange-600 uppercase tracking-widest">Historial de Producción</p>
              <h3 className="text-base font-black text-stone-900 mt-0.5">Promedio de Panes por Día de la Semana</h3>
              <p className="text-[10px] text-stone-400 font-semibold mt-0.5">Calculado con base en las producciones registradas recientemente</p>
            </div>

            {/* SVG Bar Chart */}
            <div className="w-full flex items-center justify-center pt-2">
              <svg viewBox="0 0 400 200" className="w-full h-auto max-w-[340px]">
                <defs>
                  <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ea580c" />
                    <stop offset="100%" stopColor="#f59e0b" />
                  </linearGradient>
                </defs>

                {/* Y-axis helper lines */}
                <line x1="30" y1="30" x2="390" y2="30" stroke="#f5f5f4" strokeWidth="1" />
                <line x1="30" y1="75" x2="390" y2="75" stroke="#f5f5f4" strokeWidth="1" />
                <line x1="30" y1="120" x2="390" y2="120" stroke="#f5f5f4" strokeWidth="1" />
                
                {/* Baseline */}
                <line x1="30" y1="165" x2="390" y2="165" stroke="#e7e5e4" strokeWidth="1.5" />

                {/* Render Bars */}
                {weekDayStats.values.map((v, idx) => {
                  const barWidth = 24
                  const colWidth = 360 / 7
                  const x = 30 + idx * colWidth + (colWidth - barWidth) / 2
                  // Max height 125px (from y=165 to y=40)
                  const h = maxAverageVal > 0 ? (v / maxAverageVal) * 125 : 0
                  const y = 165 - h

                  return (
                    <g key={idx} className="group cursor-pointer">
                      {/* Bar */}
                      <rect
                        x={x}
                        y={y}
                        width={barWidth}
                        height={h}
                        rx="4"
                        fill="url(#barGrad)"
                        className="transition-all duration-300 hover:opacity-90"
                      />
                      
                      {/* Value label on top of bar */}
                      <text
                        x={x + barWidth / 2}
                        y={y - 5}
                        textAnchor="middle"
                        fontSize="9"
                        fill="#c2410c"
                        fontWeight="900"
                      >
                        {v > 0 ? v : ''}
                      </text>

                      {/* Day Label below axis */}
                      <text
                        x={x + barWidth / 2}
                        y={182}
                        textAnchor="middle"
                        fontSize="10"
                        fill="#78716c"
                        fontWeight="800"
                      >
                        {weekDayStats.labels[idx]}
                      </text>
                    </g>
                  )
                })}
              </svg>
            </div>
            
            <div className="bg-stone-50 rounded-2xl p-3 text-[10px] text-stone-500 font-semibold leading-relaxed">
              💡 <strong>¿Qué nos dice el gráfico?</strong> Representa el número promedio total de paquetes elaborados en cada día. Úsalo para planificar cuánta harina/insumos debes comprar para los días de mayor demanda.
            </div>
          </div>

          {/* Chart 2: Top Bread Distribution */}
          <div className="bg-white rounded-[2rem] border border-stone-100 p-6 shadow-[0_8px_30px_rgb(0,0,0,0.02)] space-y-4">
            <div>
              <p className="text-[10px] font-bold text-orange-600 uppercase tracking-widest">Distribución de Producción</p>
              <h3 className="text-base font-black text-stone-900 mt-0.5">Top 5 Clases de Pan Más Producidas</h3>
              <p className="text-[10px] text-stone-400 font-semibold mt-0.5">Distribución porcentual en base al volumen total acumulado</p>
            </div>

            <div className="space-y-4 pt-1">
              {breadStats.items.length > 0 ? (
                (() => {
                  const maxQty = breadStats.items[0]?.cantidad || 1
                  return breadStats.items.map((item, index) => {
                    const pct = Math.round((item.cantidad / breadStats.total) * 100)
                    const fillPercentage = (item.cantidad / maxQty) * 100
                    const pan = panes.find(p => p.nombre === item.nombre)
                    const meta = pan ? getBreadMetadata(pan) : null

                    return (
                      <div key={index} className="space-y-1.5">
                        <div className="flex justify-between items-center text-xs font-bold text-stone-850">
                          <div className="flex items-center gap-2 min-w-0">
                            {meta?.photo ? (
                              <img src={meta.photo} alt={item.nombre} className="w-6 h-6 rounded-full object-cover shrink-0 border border-stone-200" />
                            ) : (
                              <span className="text-sm shrink-0">🥖</span>
                            )}
                            <span className="truncate">{item.nombre}</span>
                          </div>
                          <span className="text-stone-400 text-[10px] font-black shrink-0">
                            {item.cantidad} pqts ({pct}%)
                          </span>
                        </div>
                        {/* Progress Bar Container */}
                        <div className="w-full h-3 bg-stone-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-orange-500 to-amber-400 rounded-full transition-all duration-500 ease-out"
                            style={{ width: `${fillPercentage}%` }}
                          />
                        </div>
                      </div>
                    )
                  })
                })()
              ) : (
                <p className="text-xs text-stone-400 text-center font-bold py-4">No hay datos históricos disponibles.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
