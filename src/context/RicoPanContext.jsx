import React, { createContext, useContext, useState, useEffect, useRef } from 'react'
import { supabase } from '../supabaseClient'
import { isNetworkError, enqueueOperation, useSyncOnReconnect } from '../lib/offline'

const RicoPanContext = createContext()

export function RicoPanProvider({ children }) {
  // Helpers de fecha con hora LOCAL — declarados ANTES de los useState
  // porque se usan como valor inicial de varios estados (TDZ).
  const getTodayDateString = () => {
    const d = new Date()
    const year = d.getFullYear()
    const month = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  }

  const [activeTab, setActiveTab] = useState('sales')
  const [loading, setLoading] = useState(true)
  const [session, setSession] = useState(null)

  // Estados para Login y Auth
  const [loginEmail, setLoginEmail] = useState('')
  const [loginPassword, setLoginPassword] = useState('')
  const [loginLoading, setLoginLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(true)

  // Estado para el menú lateral (Hamburguesa)
  const [isMenuOpen, setIsMenuOpen] = useState(false)

  // Estado para la pantalla de instalación dedicada
  const [showInstallScreen, setShowInstallScreen] = useState(false)

  // Datos de base de datos
  const [sales, setSales] = useState([])
  const [inventory, setInventory] = useState([])
  const [expenses, setExpenses] = useState([])
  const [vendedores, setVendedores] = useState([])
  const [panes, setPanes] = useState([])

  // Estados para formularios
  const [showSalesForm, setShowSalesForm] = useState(false)
  const [salesFormData, setSalesFormData] = useState({
    vendedor_id: '',
    pan_id: '',
    cantidad_despachada: '',
    cantidad_devuelta: '0'
  })

  const [showExpensesForm, setShowExpensesForm] = useState(false)
  const [expensesFormData, setExpensesFormData] = useState({
    proveedor: '',
    descripcion: '',
    monto: '',
    fecha: getTodayDateString(),
    estado: 'Pendiente'
  })

  const [editingStockId, setEditingStockId] = useState(null)
  const [newStockVal, setNewStockVal] = useState('')

  // ESTADOS: Registrar panes (Módulo "Agregar Panes")
  const [newBreadName, setNewBreadName] = useState('')
  const [newBreadPriceSeller, setNewBreadPriceSeller] = useState('')
  const [newBreadPriceStore, setNewBreadPriceStore] = useState('')
  const [newBreadPhoto, setNewBreadPhoto] = useState(null)
  const [breadSubmitLoading, setBreadSubmitLoading] = useState(false)

  // ESTADOS: Editar panes (Módulo "Gestionar Catálogo")
  const [editingBreadId, setEditingBreadId] = useState(null)
  const [editBreadName, setEditBreadName] = useState('')
  const [editBreadPriceSeller, setEditBreadPriceSeller] = useState('')
  const [editBreadPriceStore, setEditBreadPriceStore] = useState('')
  const [editBreadPhoto, setEditBreadPhoto] = useState(null)

  // ESTADO DE CONTEO DIARIO
  const [todayCounts, setTodayCounts] = useState({})

  // Filtro activo de Conteo por precio de vendedor (null = todos)
  const [sellerPriceFilter, setSellerPriceFilter] = useState(null)

  // Sub-tab dentro de Conteo: 'count' (cards de conteo) o 'report' (resumen)
  const [conteoView, setConteoView] = useState('count')

  // Estado para la nueva factura de venta
  const [ventaTipo, setVentaTipo] = useState('vendedor')   // 'vendedor' | 'tienda'
  const [todayVentas, setTodayVentas] = useState([])         // ventas guardadas hoy
  const [viewingVenta, setViewingVenta] = useState(null)     // venta abierta en detalle
  const [savedVentaId, setSavedVentaId] = useState(null)     // feedback inmediato tras guardar

  // ESTADOS: Módulo "Entregar y Recibir a Vendedores"
  const [vendedorCategorias, setVendedorCategorias] = useState(() => {
    const raw = localStorage.getItem('ricopan_vendedor_categorias')
    return raw ? JSON.parse(raw) : [1600, 2000, 4000]
  })
  const [vendedorDeudas, setVendedorDeudas] = useState(() => {
    const raw = localStorage.getItem('ricopan_vendedor_deudas')
    return raw ? JSON.parse(raw) : {}
  })
  const [vendedorTransactions, setVendedorTransactions] = useState(() => {
    const raw = localStorage.getItem('ricopan_vendedor_transactions')
    return raw ? JSON.parse(raw) : []
  })
  const [vendedorAbonosDeuda, setVendedorAbonosDeuda] = useState(() => {
    const raw = localStorage.getItem('ricopan_vendedor_abonos_deuda')
    return raw ? JSON.parse(raw) : []
  })
  const [localVendedores, setLocalVendedores] = useState(() => {
    const raw = localStorage.getItem('ricopan_local_vendedores')
    return raw ? JSON.parse(raw) : []
  })
  const [vendedorDeliveries, setVendedorDeliveries] = useState(() => {
    const raw = localStorage.getItem('ricopan_vendedor_deliveries')
    return raw ? JSON.parse(raw) : []
  })

  // ESTADOS: Módulo "Gastos y Proveedores"
  const [gastoCategorias, setGastoCategorias] = useState(() => {
    const raw = localStorage.getItem('ricopan_gasto_categorias')
    return raw ? JSON.parse(raw) : ['Harina', 'Mantequilla', 'Huevos', 'Azúcar', 'Levadura', 'Gasolina', 'Bolsas', 'Alquiler']
  })

  // Sub-pestaña interna: 'entregar' | 'recibir' | 'deudas' | 'config'
  const [deliverSubTab, setDeliverSubTab] = useState('entregar')
  const [selectedVendedorId, setSelectedVendedorId] = useState('')
  const [deliverDate, setDeliverDate] = useState(() => getTodayDateString())
  const [deliverQuantities, setDeliverQuantities] = useState({}) // { '1600': '', '2000': '', ... }
  const [returnQuantities, setReturnQuantities] = useState({})   // { '1600': '0', ... }
  const [currentAbonoDia, setCurrentAbonoDia] = useState('')

  // ============================================================
  // BORRADOR DE PLANILLA — cloud-first cross-device
  // ============================================================
  // Cada keystroke se guarda en Supabase (debounced 500ms) → otro device
  // con la misma sesión puede ver lo que dejaste tipeado casi en tiempo
  // real. localStorage es solo un caché local para offline instantáneo;
  // el cloud es la fuente de verdad.
  //
  // El borrador NO es una planilla terminada — solo se sube como planilla
  // cuando el usuario confirma explícitamente con "Guardar / Liquidar".
  const DRAFT_KEY = 'ricopan_draft_planilla'

  // Refs que protegen el formulario recién hidratado:
  // - draftAppliedVendorRef / draftAppliedDateRef: vendedor+fecha del
  //   borrador que actualmente está en el form. Mientras esos coincidan
  //   con selectedVendedorId+deliverDate, el auto-fill NO debe pisar.
  //   Se actualiza SOLO cuando el usuario cambia explícitamente el
  //   vendor o la fecha (los handlers correspondientes lo limpian).
  const draftAppliedVendorRef = useRef(null)
  const draftAppliedDateRef = useRef(null)

  // Aplica el draft al state. Marca el vendor/date como "protegidos"
  // para que el auto-fill no los pise cuando llegue vendedorDeliveries.
  const applyDraft = (draft) => {
    if (!draft || typeof draft !== 'object') return false
    let applied = false
    if (draft.vendedorId) { setSelectedVendedorId(draft.vendedorId); applied = true }
    if (draft.deliverDate) { setDeliverDate(draft.deliverDate); applied = true }
    if (draft.subTab && ['entregar', 'recibir', 'abonos'].includes(draft.subTab)) {
      setDeliverSubTab(draft.subTab); applied = true
    }
    if (draft.deliverQuantities && typeof draft.deliverQuantities === 'object') {
      setDeliverQuantities(draft.deliverQuantities); applied = true
    }
    if (draft.returnQuantities && typeof draft.returnQuantities === 'object') {
      setReturnQuantities(draft.returnQuantities); applied = true
    }
    if (draft.currentAbonoDia !== undefined) {
      setCurrentAbonoDia(draft.currentAbonoDia); applied = true
    }
    if (applied) {
      // Marcar vendor+date como "borrador activo" → auto-fill no pisa
      draftAppliedVendorRef.current = draft.vendedorId
      draftAppliedDateRef.current = draft.deliverDate
    }
    return applied
  }

  const isStale = (savedAt) => {
    if (!savedAt) return false
    const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000
    return Date.now() - new Date(savedAt).getTime() > SEVEN_DAYS
  }

  // Hidratar en mount: localStorage primero (instantáneo), luego si hay
  // vendedores cargados, comparar con cloud (LWW). Si no hay localStorage,
  // bajar del cloud directo.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY)
      if (!raw) return
      const localDraft = JSON.parse(raw)
      if (localDraft && isStale(localDraft.savedAt)) {
        localStorage.removeItem(DRAFT_KEY)
        return
      }
      if (applyDraft(localDraft)) {
        // Marcar el cloud timestamp con el del local para que el realtime
        // no sobrescriba con algo más viejo en su primer latido
        if (localDraft.savedAt) localDraftTsRef.current = new Date(localDraft.savedAt).getTime()
      }
    } catch (err) {
      try { localStorage.removeItem(DRAFT_KEY) } catch (_) { /* noop */ }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Cuando llegan los vendedores desde Supabase, aplicar el draft del
  // cloud si:
  //   - No había localStorage (caso fresh: otro device dejó un borrador)
  //   - El cloud es más nuevo que el local (otro device editó mientras
  //     este estaba offline)
  const localDraftTsRef = useRef(0) // timestamp del draft que ya aplicamos
  const handleCloudDraftArrival = (cloudVendor) => {
    if (!cloudVendor || !cloudVendor.draft || !cloudVendor.draft_saved_at) return
    const cloudTs = new Date(cloudVendor.draft_saved_at).getTime()
    if (cloudTs <= localDraftTsRef.current) return // local más nuevo o igual

    try {
      const raw = localStorage.getItem(DRAFT_KEY)
      const localDraft = raw ? JSON.parse(raw) : null
      const localTs = localDraft?.savedAt ? new Date(localDraft.savedAt).getTime() : 0

      if (cloudTs > localTs) {
        // El cloud gana — aplicar al state
        const merged = {
          ...cloudVendor.draft,
          vendedorId: cloudVendor.id,
          savedAt: cloudVendor.draft_saved_at
        }
        try { localStorage.setItem(DRAFT_KEY, JSON.stringify(merged)) } catch (_) { /* noop */ }
        localDraftTsRef.current = cloudTs
        applyDraft(merged)
      }
    } catch (_) { /* noop */ }
  }

  useEffect(() => {
    if (vendedores.length === 0) return
    // Buscar el draft más reciente de cualquier vendor (cross-device: si
    // el usuario tiene varios vendedores, podría haber borradores en
    // cualquiera). Por ahora aplicamos el más reciente.
    let best = null
    for (const v of vendedores) {
      if (!v.draft || !v.draft_saved_at) continue
      const ts = new Date(v.draft_saved_at).getTime()
      if (!best || ts > best._ts) {
        best = { ...v, _ts: ts }
      }
    }
    if (best) handleCloudDraftArrival(best)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vendedores])

  // Realtime subscription: si OTRO device guarda un borrador, este lo ve.
  // Solo aplicamos si el cloud es más nuevo que lo que ya tenemos.
  useEffect(() => {
    const channel = supabase
      .channel('vendedores-draft-sync')
      .on('postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'vendedores' },
        (payload) => {
          const newRow = payload.new
          if (!newRow || !newRow.draft || !newRow.draft_saved_at) return
          // No pisar si estamos editando ESTE mismo vendor ahora mismo
          // (evita loop: yo guardo → me llega el update → aplico → guarda → ...)
          if (draftAppliedVendorRef.current === newRow.id) {
            // Solo aplicar si el cloud es estrictamente más nuevo
            const incomingTs = new Date(newRow.draft_saved_at).getTime()
            if (incomingTs > localDraftTsRef.current + 1000) { // 1s tolerance
              handleCloudDraftArrival(newRow)
            }
            return
          }
          handleCloudDraftArrival(newRow)
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Guardar borrador en localStorage Y Supabase cuando cambia cualquier campo
  // - localStorage: instantáneo, siempre funciona
  // - Supabase: debounced, cross-device. Si falla por red, encola offline.
  const draftSaveTimeoutRef = useRef(null)
  const draftCloudTimeoutRef = useRef(null)
  const isHydratingRef = useRef(true)

  useEffect(() => {
    // No guardar durante la hidratación (el useEffect de mount ya carga los valores)
    if (isHydratingRef.current) return
    // Si no hay nada escrito, NO limpiar nada (dejar el borrador previo
    // intacto). El borrador solo se limpia cuando el usuario guarda
    // exitosamente (clearPlanillaDraft) o lo descarta explícitamente.
    // Esto evita que visitar la pestaña Entregar borre un borrador que
    // el usuario tenía guardado de antes.
    const hasContent =
      Object.values(deliverQuantities).some(v => v && String(v).trim() !== '') ||
      Object.values(returnQuantities).some(v => v && String(v).trim() !== '') ||
      (currentAbonoDia && String(currentAbonoDia).trim() !== '')
    if (!hasContent) {
      // Si NO hay contenido nuevo pero YA había un localStorage con
      // contenido (de un mount anterior), respetarlo. Solo limpiamos
      // explícitamente desde clearPlanillaDraft o el botón "Descartar".
      return
    }

    const savedAt = new Date().toISOString()
    const draftPayload = {
      vendedorId: selectedVendedorId,
      deliverDate,
      subTab: deliverSubTab,
      deliverQuantities,
      returnQuantities,
      currentAbonoDia,
      savedAt
    }

    // Marcar el timestamp local como el más reciente para que el realtime
    // no intente "re-aplicar" nuestro propio save
    localDraftTsRef.current = new Date(savedAt).getTime()
    draftAppliedVendorRef.current = selectedVendedorId

    // 1) localStorage inmediato (sin debounce, es instantáneo)
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draftPayload))
    } catch (_) { /* noop */ }

    // 2) Supabase con debounce 500ms (casi tiempo real cross-device)
    if (draftCloudTimeoutRef.current) clearTimeout(draftCloudTimeoutRef.current)
    draftCloudTimeoutRef.current = setTimeout(() => {
      if (!selectedVendedorId) return // sin vendor no podemos subir
      supabase.from('vendedores').update({
        draft: {
          deliverDate,
          subTab: deliverSubTab,
          deliverQuantities,
          returnQuantities,
          currentAbonoDia
        },
        draft_saved_at: savedAt
      }).eq('id', selectedVendedorId)
        .then(({ error }) => {
          if (error) {
            // Si falla por red, encolar offline
            if (isNetworkError(error)) {
              enqueueOperation({ type: 'upsert_draft', payload: { ...draftPayload } })
            }
            // Si falla por RLS u otro error, silencioso (el localStorage ya tiene el borrador)
          }
        })
        .catch((err) => {
          if (isNetworkError(err)) {
            enqueueOperation({ type: 'upsert_draft', payload: { ...draftPayload } })
          }
        })
    }, 500)

    return () => {
      if (draftCloudTimeoutRef.current) clearTimeout(draftCloudTimeoutRef.current)
    }
  }, [selectedVendedorId, deliverDate, deliverSubTab, deliverQuantities, returnQuantities, currentAbonoDia])

  // Helper para limpiar cloud draft (referenciado desde el useEffect de arriba)
  // Debe existir antes que el useEffect lo use → useRef para evitar TDZ
  const clearCloudDraftRef = useRef(null)

  // Liberar flag de hidratación después del primer render post-mount
  useEffect(() => {
    isHydratingRef.current = false
  }, [])

  // Helper: limpiar borrador al guardar exitosamente
  // Limpia local + cloud. Si la cloud falla por red, encola offline.
  const clearPlanillaDraft = (vendorIdToClear = null) => {
    try { localStorage.removeItem(DRAFT_KEY) } catch (_) { /* noop */ }
    // Limpiar la protección del auto-fill
    draftAppliedVendorRef.current = null
    draftAppliedDateRef.current = null
    const vendorId = vendorIdToClear || selectedVendedorId
    if (vendorId) {
      supabase.from('vendedores').update({
        draft: null,
        draft_saved_at: null
      }).eq('id', vendorId)
        .then(({ error }) => {
          if (error && isNetworkError(error)) {
            enqueueOperation({ type: 'clear_draft', payload: { id: vendorId } })
          }
        })
        .catch((err) => {
          if (isNetworkError(err)) {
            enqueueOperation({ type: 'clear_draft', payload: { id: vendorId } })
          }
        })
    }
  }
  // Asignar al ref para que el useEffect de auto-save pueda llamarlo
  // sin caer en TDZ (clearPlanillaDraft se define más abajo)
  clearCloudDraftRef.current = (vendorId) => clearPlanillaDraft(vendorId)

  // Helper: invalidar la protección del borrador cuando el usuario
  // cambia explícitamente de vendedor o fecha (los handlers de esos
  // cambios deben llamarlo).
  const invalidateDraftProtection = () => {
    draftAppliedVendorRef.current = null
    draftAppliedDateRef.current = null
  }

  // Wrapper que el UI usa cuando el usuario EDITA el form — limpia la
  // protección del borrador porque ya no es "dato en transición" sino
  // dato vivo del usuario. El auto-fill puede entonces aplicar cambios
  // normalmente si el vendor/date cambia después.
  const setDeliverQuantitiesLive = (updater) => {
    draftAppliedVendorRef.current = null
    draftAppliedDateRef.current = null
    setDeliverQuantities(updater)
  }
  const setReturnQuantitiesLive = (updater) => {
    draftAppliedVendorRef.current = null
    draftAppliedDateRef.current = null
    setReturnQuantities(updater)
  }
  const setCurrentAbonoDiaLive = (value) => {
    draftAppliedVendorRef.current = null
    draftAppliedDateRef.current = null
    setCurrentAbonoDia(value)
  }

  // ============================================================

  // Abonos directos
  const [directAbonoAmount, setDirectAbonoAmount] = useState('')
  const [directAbonoNote, setDirectAbonoNote] = useState('')
  const [directMovementType, setDirectMovementType] = useState('abono') // 'abono' | 'cargo' (préstamo)
  
  // Configuración
  const [newSellerName, setNewSellerName] = useState('')
  const [newCategoryPrice, setNewCategoryPrice] = useState('')
  const [newSellerLoading, setNewSellerLoading] = useState(false)

  // Recortador de imágenes
  const [cropImageSource, setCropImageSource] = useState(null) // { src: string, isEdit: boolean }

  // Alerta nativa personalizada
  const [alertModal, setAlertModal] = useState({
    show: false,
    message: '',
    title: 'Notificación',
    type: 'success'
  })

  // Confirmación nativa personalizada (devuelve Promise<boolean>)
  const [confirmModal, setConfirmModal] = useState({
    show: false,
    message: '',
    title: '¿Estás seguro?',
    confirmText: 'Sí, continuar',
    cancelText: 'Cancelar',
    type: 'warning',
    resolve: null
  })

  // Helper para mostrar confirmación con el estilo Oats de la app.
  // Devuelve una Promise que se resuelve con true si confirma, false si cancela.
  const confirm = (message, options = {}) => {
    return new Promise((resolve) => {
      setConfirmModal({
        show: true,
        message,
        title: options.title || '¿Estás seguro?',
        confirmText: options.confirmText || 'Sí, continuar',
        cancelText: options.cancelText || 'Cancelar',
        type: options.type || 'warning',
        resolve
      })
    })
  }

  // Sobrescribir window.alert nativo por el modal personalizado de RicoPan
  useEffect(() => {
    window.alert = (message) => {
      let type = 'success'
      let title = '¡Completado!'
      const msgLower = (message || '').toString().toLowerCase()

      if (
        msgLower.includes('error') ||
        msgLower.includes('falló') ||
        msgLower.includes('no se pudo') ||
        msgLower.includes('no tiene') ||
        msgLower.includes('no hay') ||
        msgLower.includes('incorrecto')
      ) {
        type = 'error'
        title = 'Ocurrió un Problema'
      } else if (
        msgLower.includes('advertencia') ||
        msgLower.includes('atención') ||
        msgLower.includes('seguro') ||
        msgLower.includes('por favor') ||
        msgLower.includes('debes') ||
        msgLower.includes('selecciona') ||
        msgLower.includes('inválido') ||
        msgLower.includes('ya existe')
      ) {
        type = 'warning'
        title = 'Atención'
      } else if (
        msgLower.includes('nota') ||
        msgLower.includes('información') ||
        msgLower.includes('aviso')
      ) {
        type = 'info'
        title = 'Información'
      }

      setAlertModal({
        show: true,
        message,
        title,
        type
      })
    }
  }, [])

  // Persistencia de LocalStorage
  useEffect(() => {
    localStorage.setItem('ricopan_vendedor_categorias', JSON.stringify(vendedorCategorias))
  }, [vendedorCategorias])

  useEffect(() => {
    localStorage.setItem('ricopan_vendedor_deudas', JSON.stringify(vendedorDeudas))
  }, [vendedorDeudas])

  useEffect(() => {
    localStorage.setItem('ricopan_vendedor_transactions', JSON.stringify(vendedorTransactions))
  }, [vendedorTransactions])

  useEffect(() => {
    localStorage.setItem('ricopan_vendedor_abonos_deuda', JSON.stringify(vendedorAbonosDeuda))
  }, [vendedorAbonosDeuda])

  useEffect(() => {
    localStorage.setItem('ricopan_local_vendedores', JSON.stringify(localVendedores))
  }, [localVendedores])

  useEffect(() => {
    localStorage.setItem('ricopan_vendedor_deliveries', JSON.stringify(vendedorDeliveries))
  }, [vendedorDeliveries])

  useEffect(() => {
    localStorage.setItem('ricopan_gasto_categorias', JSON.stringify(gastoCategorias))
  }, [gastoCategorias])

  // Sincronizar cantidades entregadas automáticamente cuando:
//   1. Cambia el vendedor o la fecha (cargar entrega matutina del nuevo par)
//   2. Cambia el sub-tab A 'recibir' y hay una entrega matutina guardada
//      para cargar automáticamente las cantidades del formulario de
//      liquidación
// PERO nunca pisa un borrador activo del usuario. Si el form YA tiene
// contenido (usuario tipeó o se hidrató desde cloud), respetamos lo
// que haya — el auto-fill solo carga cuando el form está vacío.
  useEffect(() => {
    // No aplicar auto-fill mientras estamos hidratando un borrador
    if (isHydratingRef.current) return

    // Solo aplicar si estamos en una pestaña que muestra el form
    if (deliverSubTab !== 'entregar' && deliverSubTab !== 'recibir') return

    const activeDelivery = vendedorDeliveries.find(
      d => d.vendedor_id === selectedVendedorId && d.fecha === deliverDate
    )

    // CASO A: Recibir con entrega matutina guardada → SIEMPRE cargar.
    // El form de Recibir muestra "Entregado" como read-only calculado de
    // deliverQuantities, así que esas cantidades tienen que venir de la
    // entrega matutina real, no de lo que el usuario haya tipeado en
    // Entregar (que es trabajo EN PROGRESO, no un registro).
    if (deliverSubTab === 'recibir' && activeDelivery) {
      const incoming = activeDelivery.deliverQuantities || {}
      const current = deliverQuantities || {}
      if (JSON.stringify(incoming) !== JSON.stringify(current)) {
        setDeliverQuantities(incoming)
      }
      return
    }

    // CASO B: Entregar — proteger borrador vivo del usuario.
    // Si el usuario ya está tipeando en Entregar, NO pisar su trabajo.
    if (deliverSubTab === 'entregar') {
      if (draftAppliedVendorRef.current === selectedVendedorId &&
          draftAppliedDateRef.current === deliverDate &&
          (selectedVendedorId || deliverDate)) {
        return
      }
      const hasUserContent =
        Object.values(deliverQuantities).some(v => v && String(v).trim() !== '') ||
        Object.values(returnQuantities).some(v => v && String(v).trim() !== '')
      if (hasUserContent) return
      if (activeDelivery) {
        setDeliverQuantities(activeDelivery.deliverQuantities || {})
      }
    }
  }, [selectedVendedorId, deliverDate, deliverSubTab, vendedorDeliveries])

  const allVendedores = [...vendedores, ...localVendedores]

  // Seleccionar automáticamente al primer vendedor
  // (depende de los arrays base, no del derivado allVendedores, para evitar
  // re-renders infinitos: allVendedores es un array NUEVO en cada render)
  useEffect(() => {
    if (allVendedores.length > 0 && !selectedVendedorId) {
      setSelectedVendedorId(allVendedores[0].id)
    }
  }, [vendedores, localVendedores, selectedVendedorId])

  // Soporte de instalación PWA
  const [deferredPrompt, setDeferredPrompt] = useState(null)
  const [isInstallable, setIsInstallable] = useState(false)

  // Métodos de detección de dispositivo iOS y triggers de PWA
  const isiOSDevice = () => {
    return /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream
  }

  const handleInstallClick = async () => {
    if (!deferredPrompt) return
    deferredPrompt.prompt()
    const { outcome } = await deferredPrompt.userChoice
    if (outcome === 'accepted') {
      setDeferredPrompt(null)
      setIsInstallable(false)
    }
  }

  // Métodos locales para metadatos de panes (precios tienda y foto base64)
  const getBreadMetadata = (pan) => {
    let localMeta = { priceStore: null, photo: null }
    try {
      const raw = localStorage.getItem(`ricopan_bread_meta_${pan.id}`)
      if (raw) localMeta = JSON.parse(raw)
    } catch (e) {
      // ignorar
    }
    return {
      photo: pan.imagen_base64 || localMeta.photo,
      priceStore: localMeta.priceStore
    }
  }

  const saveBreadMetadata = (breadId, priceStore, photo) => {
    localStorage.setItem(`ricopan_bread_meta_${breadId}`, JSON.stringify({ priceStore, photo }))
  }

  // Sincronización silenciosa de fotos base64
  const migrateLocalPhotosToSupabase = async (panesList) => {
    for (const pan of panesList) {
      if (pan.imagen_base64) continue
      try {
        const raw = localStorage.getItem(`ricopan_bread_meta_${pan.id}`)
        if (!raw) continue
        const localMeta = JSON.parse(raw)
        if (!localMeta.photo) continue

        await supabase
          .from('panes')
          .update({ imagen_base64: localMeta.photo })
          .eq('id', pan.id)

        setPanes(prev => prev.map(p => p.id === pan.id ? { ...p, imagen_base64: localMeta.photo } : p))
      } catch (e) {
        // continuar silenciosamente
      }
    }
  }

  // Procesar la cola de sync cuando vuelve la conexión.
// Despacha cada operación encolada contra Supabase y la elimina de la cola.
  useSyncOnReconnect(async (op) => {
    switch (op.type) {
      case 'upsert_delivery':
        await supabase.from('vendedor_deliveries').upsert({
          id: op.payload.id,
          vendedor_id: op.payload.vendedor_id,
          fecha: op.payload.fecha,
          deliver_quantities: op.payload.deliverQuantities,
          timestamp: op.payload.timestamp
        })
        break
      case 'upsert_transaction':
        await supabase.from('vendedor_transactions').upsert({
          id: op.payload.id,
          vendedor_id: op.payload.vendedor_id,
          fecha: op.payload.fecha,
          entregas: op.payload.entregas,
          devoluciones: op.payload.devoluciones,
          total_neto: op.payload.totalNeto,
          abono: op.payload.abono,
          timestamp: op.payload.timestamp
        })
        break
      case 'upsert_abono':
        await supabase.from('vendedor_abonos_deuda').upsert({
          id: op.payload.id,
          vendedor_id: op.payload.vendedor_id,
          monto: op.payload.monto,
          tipo: op.payload.tipo,
          fecha: op.payload.fecha,
          nota: op.payload.nota,
          timestamp: op.payload.timestamp
        })
        break
      case 'upsert_deuda':
        await supabase.from('vendedor_deudas').upsert({
          vendedor_id: op.payload.vendedor_id,
          saldo: op.payload.saldo,
          updated_at: new Date().toISOString()
        }, { onConflict: 'vendedor_id' })
        break
      case 'delete_transaction':
        await supabase.from('vendedor_transactions').delete().eq('id', op.payload.id)
        break
      case 'upsert_vendedor':
        // Vendedor creado offline (con id local_vend_*) — al sincronizar,
        // el servidor genera el id real. Hacemos upsert sin id para que
        // Supabase asigne uno nuevo.
        await supabase.from('vendedores').insert([{
          nombre: op.payload.nombre
        }])
        break
      case 'upsert_draft':
        // Borrador de planilla guardado offline — subir a la nube para
        // que esté disponible en otros devices del mismo usuario.
        await supabase.from('vendedores').update({
          draft: op.payload.draft,
          draft_saved_at: op.payload.savedAt
        }).eq('id', op.payload.vendedorId)
        break
      case 'clear_draft':
        // Borrador consolidado/descartado — limpiar también en la nube
        await supabase.from('vendedores').update({
          draft: null,
          draft_saved_at: null
        }).eq('id', op.payload.vendedorId)
        break
      case 'delete_vendedor':
        await supabase.from('vendedores').delete().eq('id', op.payload.id)
        break
      case 'delete_delivery':
        // Borrado idempotente: si la entrega cruda ya no existe en Supabase
        // (porque se liquidó online sin offline), el eq no afecta nada.
        await supabase.from('vendedor_deliveries').delete().eq('id', op.payload.id)
        break
      case 'clear_all_vendor_history':
        // Borra TODAS las planillas, entregas crudas, abonos y deudas.
        // Se ejecuta cuando "Limpiar historial" se hizo offline.
        await Promise.all([
          supabase.from('vendedor_transactions').delete().neq('id', ''),
          supabase.from('vendedor_deliveries').delete().neq('id', ''),
          supabase.from('vendedor_abonos_deuda').delete().neq('id', ''),
          supabase.from('vendedor_deudas').delete().neq('vendedor_id', '00000000-0000-0000-0000-000000000000')
        ])
        break

      // === Ventas y gastos (Ventas del Día) ===
      case 'insert_sale':
        await supabase.from('ventas_diarias').insert([{
          vendedor_id: op.payload.vendedor_id,
          pan_id: op.payload.pan_id,
          cantidad_despachada: op.payload.cantidad_despachada,
          cantidad_devuelta: op.payload.cantidad_devuelta
        }])
        break

      // === Gastos (Gastos del Día) ===
      case 'insert_expense':
        await supabase.from('gastos').insert([{
          proveedor: op.payload.proveedor,
          descripcion: op.payload.descripcion,
          monto: op.payload.monto,
          fecha: op.payload.fecha,
          estado: op.payload.estado
        }])
        break
      case 'delete_expense':
        await supabase.from('gastos').delete().eq('id', op.payload.id)
        break

      // === Stock de insumos ===
      case 'update_stock':
        await supabase.from('inventario_insumos').update({ stock: op.payload.stock }).eq('id', op.payload.id)
        break

      // === Catálogo de panes ===
      case 'insert_bread': {
        // Insertar el pan (Supabase genera el id real)
        const { data: newBreadData, error: newBreadError } = await supabase
          .from('panes')
          .insert([{
            nombre: op.payload.nombre,
            precio_unitario: op.payload.precio_unitario,
            imagen_base64: op.payload.imagen_base64
          }])
          .select()
        if (newBreadError) throw newBreadError

        // Mover la metadata del tempId al id real
        const realId = newBreadData[0].id
        const tempMeta = localStorage.getItem(`ricopan_bread_meta_${op.payload.tempId}`)
        if (tempMeta) {
          localStorage.setItem(`ricopan_bread_meta_${realId}`, tempMeta)
          localStorage.removeItem(`ricopan_bread_meta_${op.payload.tempId}`)
        }
        break
      }
      case 'update_bread':
        await supabase.from('panes').update({
          nombre: op.payload.nombre,
          precio_unitario: op.payload.precio_unitario,
          imagen_base64: op.payload.imagen_base64
        }).eq('id', op.payload.id)
        break
      case 'delete_bread':
        await supabase.from('panes').delete().eq('id', op.payload.id)
        break

      // === Ventas desde la Casa ===
      case 'upsert_venta_casa':
        await supabase.from('ventas_casa').upsert({
          id: op.payload.id,
          fecha: op.payload.fecha,
          timestamp: op.payload.timestamp,
          tipo: op.payload.tipo,
          unidades: op.payload.unidades,
          total: op.payload.total,
          items: op.payload.items || []
        })
        break
      case 'delete_venta_casa':
        await supabase.from('ventas_casa').delete().eq('id', op.payload.id)
        break

      default:
        console.warn('Operación desconocida en cola de sync:', op.type)
    }
  })

  // Escuchar sesión de usuario y eventos PWA al montar
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      if (session) {
        loadAllData()
      } else {
        setLoading(false)
      }
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      if (session) {
        loadAllData()
      } else {
        setLoading(false)
      }
    })

    const handler = (e) => {
      e.preventDefault()
      setDeferredPrompt(e)
      setIsInstallable(true)
    }
    window.addEventListener('beforeinstallprompt', handler)

    const savedCounts = localStorage.getItem(`ricopan_counts_${getTodayDateString()}`)
    if (savedCounts) {
      setTodayCounts(JSON.parse(savedCounts))
    }

    return () => {
      subscription.unsubscribe()
      window.removeEventListener('beforeinstallprompt', handler)
    }
  }, [])

  // Cargar datos
  const loadAllData = async () => {
    setLoading(true)
    await Promise.all([
      fetchSales(),
      fetchInventory(),
      fetchExpenses(),
      fetchVendedoresYPanes(),
      fetchVendorData(),
      fetchVentasCasa()
    ])
    setLoading(false)
  }

  // Trae las ventas del día desde casa (Supabase → cache local → state).
  // Si falla la red, cae al cache localStorage que previamente sincronizamos.
  const fetchVentasCasa = async () => {
    const today = getTodayDateString()
    try {
      const { data, error } = await supabase
        .from('ventas_casa')
        .select('*')
        .eq('fecha', today)
        .order('timestamp', { ascending: false })

      if (error) throw error

      const formatted = (data || []).map(v => ({
        id: v.id,
        fecha: v.fecha,
        timestamp: v.timestamp,
        tipo: v.tipo,
        items: v.items || [],
        unidades: parseInt(v.unidades) || 0,
        total: parseFloat(v.total) || 0
      }))
      setTodayVentas(formatted)
      try {
        // Persistir como cache offline (filtrado por hoy)
        localStorage.setItem('ricopan_ventas_hoy', JSON.stringify(formatted))
      } catch {}
    } catch (error) {
      console.warn('No se pudo obtener ventas_casa, usando cache local:', error.message)
      // Fallback offline: usar cache localStorage, filtrado por fecha local
      try {
        const raw = localStorage.getItem('ricopan_ventas_hoy')
        if (raw) {
          const all = JSON.parse(raw)
          const filtered = all.filter(v => v.fecha === today)
          setTodayVentas(filtered)
        }
      } catch {}
    }
  }

  // Auth Handlers
  const handleLogin = async (e) => {
    e.preventDefault()
    if (!loginEmail || !loginPassword) {
      alert('Por favor ingresa tu correo y contraseña.')
      return
    }
    setLoginLoading(true)
    
    const { error } = await supabase.auth.signInWithPassword({
      email: loginEmail,
      password: loginPassword
    })
    
    if (error) {
      alert('Error al iniciar sesión: ' + error.message)
    }
    setLoginLoading(false)
  }

  const handleLogout = async () => {
    const confirmLogout = await confirm('¿Estás seguro de que deseas cerrar sesión?', {
      title: 'Cerrar sesión',
      confirmText: 'Sí, cerrar sesión',
      cancelText: 'Cancelar',
      type: 'warning'
    })
    if (confirmLogout) {
      setLoading(true)
      const { error } = await supabase.auth.signOut()
      if (error) {
        alert('Error al cerrar sesión: ' + error.message)
      } else {
        setSession(null)
      }
      setLoading(false)
    }
  }

  const handleForgotPassword = async () => {
    if (!loginEmail) {
      alert('Por favor, escribe primero tu correo electrónico en el campo del formulario para poder enviarte el enlace de restablecimiento.')
      return
    }

    const confirmReset = await confirm(`¿Enviar correo de restablecimiento de contraseña a ${loginEmail}?`, {
      title: 'Restablecer contraseña',
      confirmText: 'Sí, enviar enlace',
      cancelText: 'Cancelar',
      type: 'info'
    })
    if (confirmReset) {
      setLoginLoading(true)
      const { error } = await supabase.auth.resetPasswordForEmail(loginEmail, {
        redirectTo: window.location.origin,
      })
      setLoginLoading(true)

      if (error) {
        alert('Error al enviar el enlace: ' + error.message)
      } else {
        alert('¡Correo enviado! Revisa tu bandeja de entrada o la carpeta de spam para restablecer tu contraseña.')
      }
      setLoginLoading(false)
    }
  }

  // DB Fetches
  const fetchSales = async () => {
    const { data, error } = await supabase
      .from('ventas_diarias')
      .select(`
        id,
        cantidad_despachada,
        cantidad_devuelta,
        fecha,
        created_at,
        vendedores ( id, nombre ),
        panes ( id, nombre, precio_unitario )
      `)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Error al obtener ventas:', error.message)
    } else {
      const formatted = data.map(item => {
        const pSeller = parseFloat(item.panes?.precio_unitario) || 0
        const qtySold = item.cantidad_despachada - item.cantidad_devuelta
        return {
          id: item.id,
          seller: item.vendedores?.nombre || 'Desconocido',
          breadType: item.panes?.nombre || 'Desconocido',
          qtyDispatched: item.cantidad_despachada,
          qtyReturned: item.cantidad_devuelta,
          sold: qtySold,
          monto: qtySold * pSeller,
          fecha: item.fecha,
          time: new Date(item.created_at).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })
        }
      })
      setSales(formatted)
    }
  }

  const fetchInventory = async () => {
    const { data, error } = await supabase
      .from('inventario_insumos')
      .select('*')
      .order('nombre')

    if (error) {
      console.error('Error al obtener inventario:', error.message)
    } else {
      const formatted = data.map(item => ({
        id: item.id,
        name: item.nombre,
        stock: parseFloat(item.stock),
        unit: item.unidad,
        minStock: parseFloat(item.stock_minimo),
        status: parseFloat(item.stock) <= parseFloat(item.stock_minimo) ? 'low' : 'ok'
      }))
      setInventory(formatted)
    }
  }

  const fetchExpenses = async () => {
    const { data, error } = await supabase
      .from('gastos')
      .select('*')
      .order('fecha', { ascending: false })

    if (error) {
      console.error('Error al obtener gastos:', error.message)
    } else {
      setExpenses(data)
    }
  }

  const fetchVendedoresYPanes = async () => {
    const [resVend, resPan] = await Promise.all([
      supabase.from('vendedores').select('id, nombre, draft, draft_saved_at').order('nombre'),
      supabase.from('panes').select('id, nombre, precio_unitario, imagen_base64').order('nombre')
    ])

    if (resVend.data) setVendedores(resVend.data)
    if (resPan.data) {
      setPanes(resPan.data)
      migrateLocalPhotosToSupabase(resPan.data)
    }

    if (resVend.data?.[0] && resPan.data?.[0]) {
      setSalesFormData(prev => ({
        ...prev,
        vendedor_id: resVend.data[0].id,
        pan_id: resPan.data[0].id
      }))
    }
  }

  // Sincronización de Entregar/Recibir + Libreta + Deudas
  // Trae las 4 tablas nuevas desde Supabase y popula los estados locales.
  // Si la red falla, mantiene lo que ya está en localStorage (no rompe UX).
  const fetchVendorData = async () => {
    const [resDeliveries, resTx, resAbonos, resDeudas] = await Promise.all([
      supabase.from('vendedor_deliveries').select('*').order('timestamp', { ascending: false }),
      supabase.from('vendedor_transactions').select('*').order('timestamp', { ascending: false }),
      supabase.from('vendedor_abonos_deuda').select('*').order('timestamp', { ascending: false }),
      supabase.from('vendedor_deudas').select('*')
    ])

    if (resDeliveries.data) {
      // Map snake_case (Supabase) → camelCase (frontend)
      const formatted = resDeliveries.data.map(d => ({
        id: d.id,
        vendedor_id: d.vendedor_id,
        fecha: d.fecha,
        deliverQuantities: d.deliver_quantities || {},
        timestamp: d.timestamp
      }))
      setVendedorDeliveries(formatted)
    }

    if (resTx.data) {
      const formatted = resTx.data.map(t => ({
        id: t.id,
        vendedor_id: t.vendedor_id,
        fecha: t.fecha,
        entregas: t.entregas || {},
        devoluciones: t.devoluciones || {},
        totalNeto: parseFloat(t.total_neto) || 0,
        abono: parseFloat(t.abono) || 0,
        timestamp: t.timestamp
      }))
      setVendedorTransactions(formatted)
    }

    if (resAbonos.data) {
      const formatted = resAbonos.data.map(a => ({
        id: a.id,
        vendedor_id: a.vendedor_id,
        monto: parseFloat(a.monto),
        tipo: a.tipo,
        fecha: a.fecha,
        nota: a.nota,
        timestamp: a.timestamp
      }))
      setVendedorAbonosDeuda(formatted)
    }

    if (resDeudas.data) {
      const map = {}
      resDeudas.data.forEach(d => { map[d.vendedor_id] = parseFloat(d.saldo) || 0 })
      setVendedorDeudas(map)
    }

    if (resDeliveries.error) console.error('Error fetch deliveries:', resDeliveries.error.message)
    if (resTx.error) console.error('Error fetch tx:', resTx.error.message)
    if (resAbonos.error) console.error('Error fetch abonos:', resAbonos.error.message)
    if (resDeudas.error) console.error('Error fetch deudas:', resDeudas.error.message)
  }

  // Form Handlers
  const handleSaveSale = async (e) => {
    e.preventDefault()
    const { vendedor_id, pan_id, cantidad_despachada, cantidad_devuelta } = salesFormData

    if (!vendedor_id || !pan_id || !cantidad_despachada) {
      alert('Por favor completa todos los campos obligatorios.')
      return
    }

    const payload = {
      vendedor_id,
      pan_id,
      cantidad_despachada: parseInt(cantidad_despachada),
      cantidad_devuelta: parseInt(cantidad_devuelta)
    }

    try {
      const { error } = await supabase
        .from('ventas_diarias')
        .insert([payload])

      if (error) throw error
      setShowSalesForm(false)
      setSalesFormData(prev => ({ ...prev, cantidad_despachada: '', cantidad_devuelta: '0' }))
      fetchSales()
    } catch (error) {
      if (isNetworkError(error)) {
        enqueueOperation({ type: 'insert_sale', payload })
        alert('Sin conexión. La venta se guardó en este dispositivo y se subirá cuando vuelva la conexión.')
      } else {
        alert('Error al guardar la venta: ' + error.message)
      }
    }
  }

  const handleSaveExpense = async (e) => {
    e.preventDefault()
    const { proveedor, descripcion, monto, fecha, estado } = expensesFormData

    if (!proveedor || !monto || !fecha) {
      alert('Por favor completa los campos obligatorios.')
      return
    }

    const payload = {
      proveedor,
      descripcion,
      monto: parseFloat(monto),
      fecha,
      estado
    }

    try {
      const { error } = await supabase
        .from('gastos')
        .insert([payload])
      if (error) throw error
      setShowExpensesForm(false)
      setExpensesFormData({
        proveedor: '',
        descripcion: '',
        monto: '',
        fecha: getTodayDateString(),
        estado: 'Pendiente'
      })
      fetchExpenses()
    } catch (error) {
      if (isNetworkError(error)) {
        enqueueOperation({ type: 'insert_expense', payload })
        alert('Sin conexión. El gasto se guardó en este dispositivo y se subirá cuando vuelva la conexión.')
      } else {
        alert('Error al guardar el gasto: ' + error.message)
      }
    }
  }

  const handleAddGastoCategory = (newCat) => {
    if (!newCat.trim()) return
    const name = newCat.trim()
    if (gastoCategorias.includes(name)) {
      alert('Esta categoría de gasto ya existe.')
      return
    }
    setGastoCategorias(prev => [...prev, name].sort())
    alert(`Categoría "${name}" agregada correctamente.`)
  }

  const handleRemoveGastoCategory = async (cat) => {
    const ok = await confirm(`¿Seguro que deseas eliminar la categoría "${cat}"?`, {
      title: 'Eliminar categoría',
      confirmText: 'Sí, eliminar',
      type: 'warning'
    })
    if (ok) {
      setGastoCategorias(prev => prev.filter(c => c !== cat))
    }
  }

  const handleDeleteExpense = async (id) => {
    if (!await confirm('¿Seguro que deseas eliminar este registro de gasto de forma permanente?', {
      title: 'Eliminar gasto',
      confirmText: 'Sí, eliminar',
      type: 'warning'
    })) return
    try {
      const { error } = await supabase
        .from('gastos')
        .delete()
        .eq('id', id)
      if (error) throw error
      fetchExpenses()
      alert('Gasto eliminado correctamente.')
    } catch (error) {
      if (isNetworkError(error)) {
        enqueueOperation({ type: 'delete_expense', payload: { id } })
        alert('Sin conexión. La eliminación se aplicará cuando vuelva la conexión.')
      } else {
        alert('Error al eliminar el gasto: ' + error.message)
      }
    }
  }

  const handleUpdateStock = async (id) => {
    if (isNaN(parseFloat(newStockVal))) {
      alert('Por favor ingresa un número válido.')
      return
    }

    const newStock = parseFloat(newStockVal)
    try {
      const { error } = await supabase
        .from('inventario_insumos')
        .update({ stock: newStock })
        .eq('id', id)
      if (error) throw error
      setEditingStockId(null)
      setNewStockVal('')
      fetchInventory()
    } catch (error) {
      if (isNetworkError(error)) {
        enqueueOperation({ type: 'update_stock', payload: { id, stock: newStock } })
        alert('Sin conexión. El cambio de stock se aplicará cuando vuelva la conexión.')
      } else {
        alert('Error al actualizar el stock: ' + error.message)
      }
    }
  }

  // Catálogo bread handlers
  const handleImageChange = (e, isEdit = false) => {
    const file = e.target.files[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (event) => {
      setCropImageSource({ src: event.target.result, isEdit })
    }
    reader.readAsDataURL(file)
    e.target.value = '' // Clear input so onChange triggers again for the same file
  }

  const handleSaveBread = async (e) => {
    e.preventDefault()
    if (!newBreadName || !newBreadPriceSeller || !newBreadPriceStore) {
      alert('Por favor completa todos los campos requeridos.')
      return
    }
    setBreadSubmitLoading(true)

    try {
      const { data, error } = await supabase
        .from('panes')
        .insert([{
          nombre: newBreadName,
          precio_unitario: parseFloat(newBreadPriceSeller),
          imagen_base64: newBreadPhoto
        }])
        .select()
      if (error) throw error

      const createdBread = data[0]
      saveBreadMetadata(createdBread.id, parseFloat(newBreadPriceStore), newBreadPhoto)

      setNewBreadName('')
      setNewBreadPriceSeller('')
      setNewBreadPriceStore('')
      setNewBreadPhoto(null)

      await fetchVendedoresYPanes()
      alert('¡Pan agregado con éxito! Te redirigiremos al Conteo de Panes.')
      setActiveTab('bread_count')
    } catch (error) {
      if (isNetworkError(error)) {
        // Offline: generamos tempId para guardar la metadata localmente,
        // encolamos el insert con los datos, y re-keyeamos la metadata cuando vuelva internet
        const tempId = crypto.randomUUID()
        saveBreadMetadata(tempId, parseFloat(newBreadPriceStore), newBreadPhoto)
        setPanes(prev => [...prev, {
          id: tempId,
          nombre: newBreadName,
          precio_unitario: parseFloat(newBreadPriceSeller),
          imagen_base64: newBreadPhoto,
          pending: true
        }])
        enqueueOperation({
          type: 'insert_bread',
          payload: {
            tempId,
            nombre: newBreadName,
            precio_unitario: parseFloat(newBreadPriceSeller),
            imagen_base64: newBreadPhoto,
            priceStore: parseFloat(newBreadPriceStore)
          }
        })

        setNewBreadName('')
        setNewBreadPriceSeller('')
        setNewBreadPriceStore('')
        setNewBreadPhoto(null)

        alert('Sin conexión. El pan se guardó en este dispositivo y se subirá a la nube cuando vuelva internet.')
        setActiveTab('bread_count')
      } else {
        alert('Error al agregar el pan: ' + error.message)
      }
    }
    setBreadSubmitLoading(false)
  }

  const handleUpdateBread = async (e) => {
    e.preventDefault()
    if (!editBreadName || !editBreadPriceSeller || !editBreadPriceStore) {
      alert('Por favor completa todos los campos requeridos.')
      return
    }

    try {
      const { error } = await supabase
        .from('panes')
        .update({
          nombre: editBreadName,
          precio_unitario: parseFloat(editBreadPriceSeller),
          imagen_base64: editBreadPhoto
        })
        .eq('id', editingBreadId)
      if (error) throw error

      saveBreadMetadata(editingBreadId, parseFloat(editBreadPriceStore), editBreadPhoto)
      setEditingBreadId(null)
      await fetchVendedoresYPanes()
      alert('¡Pan actualizado con éxito!')
    } catch (error) {
      if (isNetworkError(error)) {
        // Offline: aplicar cambio local + encolar para sincronizar luego
        saveBreadMetadata(editingBreadId, parseFloat(editBreadPriceStore), editBreadPhoto)
        setPanes(prev => prev.map(b =>
          b.id === editingBreadId
            ? { ...b, nombre: editBreadName, precio_unitario: parseFloat(editBreadPriceSeller), imagen_base64: editBreadPhoto, pending: true }
            : b
        ))
        enqueueOperation({
          type: 'update_bread',
          payload: {
            id: editingBreadId,
            nombre: editBreadName,
            precio_unitario: parseFloat(editBreadPriceSeller),
            imagen_base64: editBreadPhoto
          }
        })
        setEditingBreadId(null)
        alert('Sin conexión. Los cambios se guardaron en este dispositivo y se subirán cuando vuelva internet.')
      } else {
        alert('Error al actualizar el pan: ' + error.message)
      }
    }
  }

  const handleDeleteBread = async (breadId) => {
    const confirmDelete = await confirm(
      '¿Estás seguro de que deseas eliminar este pan del catálogo? Esto borrará el producto de forma definitiva de la base de datos.',
      {
        title: 'Eliminar pan del catálogo',
        confirmText: 'Sí, eliminar',
        type: 'warning'
      }
    )
    if (confirmDelete) {
      // Capturar metadata ANTES de borrar (necesitamos el priceStore/photo en la cola)
      const rawMeta = localStorage.getItem(`ricopan_bread_meta_${breadId}`)
      const meta = rawMeta ? JSON.parse(rawMeta) : null

      try {
        const { error } = await supabase
          .from('panes')
          .delete()
          .eq('id', breadId)
        if (error) throw error

        localStorage.removeItem(`ricopan_bread_meta_${breadId}`)
        const updatedCounts = { ...todayCounts }
        delete updatedCounts[breadId]
        setTodayCounts(updatedCounts)
        localStorage.setItem(`ricopan_counts_${getTodayDateString()}`, JSON.stringify(updatedCounts))

        await fetchVendedoresYPanes()
        alert('Pan eliminado correctamente.')
      } catch (error) {
        if (isNetworkError(error)) {
          // Offline: borrar localmente y encolar la operación para sincronizar al volver la red
          localStorage.removeItem(`ricopan_bread_meta_${breadId}`)
          const updatedCounts = { ...todayCounts }
          delete updatedCounts[breadId]
          setTodayCounts(updatedCounts)
          localStorage.setItem(`ricopan_counts_${getTodayDateString()}`, JSON.stringify(updatedCounts))
          setPanes(prev => prev.filter(b => b.id !== breadId))

          enqueueOperation({
            type: 'delete_bread',
            payload: { id: breadId, meta }
          })
          alert('Sin conexión. La eliminación se aplicará cuando vuelva internet.')
        } else {
          alert('Error al eliminar el pan de Supabase: ' + error.message)
        }
      }
    }
  }

  // Counts update
  const updateBreadCount = (breadId, delta) => {
    const updated = {
      ...todayCounts,
      [breadId]: Math.max(0, (todayCounts[breadId] || 0) + delta)
    }
    setTodayCounts(updated)
    localStorage.setItem(`ricopan_counts_${getTodayDateString()}`, JSON.stringify(updated))
  }

  const resetTodayCounts = async () => {
    const confirmReset = await confirm('¿Deseas reiniciar y limpiar todo el conteo de panes de hoy?', {
      title: 'Reiniciar conteo',
      confirmText: 'Sí, reiniciar',
      type: 'warning'
    })
    if (confirmReset) {
      setTodayCounts({})
      localStorage.removeItem(`ricopan_counts_${getTodayDateString()}`)
    }
  }

  // Formateadores
  const formatPrice = (value) => {
    const num = parseFloat(value)
    if (isNaN(num)) return '0'
    return num % 1 === 0
      ? num.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })
      : num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  }

  const formatCurrency = (value) => `$ ${formatPrice(value)}`

  // Helper para mostrar errores de Supabase de forma amigable.
  // Si es error de red, sugiere que los datos se guardaron localmente.
  // eslint-disable-next-line no-unused-vars
  const reportSupabaseError = (baseMessage, error) => {
    if (isNetworkError(error)) {
      alert('Sin conexión a internet. Los datos que modificaste se guardaron en este dispositivo y se subirán a la nube automáticamente cuando vuelvas a tener internet.')
    } else {
      alert(`${baseMessage}: ${error?.message || error}`)
    }
  }

  const getPrecioUnitario = (pan) => {
    const meta = getBreadMetadata(pan)
    const pTienda = parseFloat(meta.priceStore)
    if (ventaTipo === 'tienda' && pTienda > 0) return pTienda
    return parseFloat(pan.precio_unitario)
  }

  const formatHora = (iso) => {
    try {
      return new Date(iso).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })
    } catch {
      return ''
    }
  }

  const formatFechaLarga = (dateInput) => {
    const d = dateInput ? new Date(dateInput) : new Date()
    if (isNaN(d.getTime())) return ''
    const meses = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
                   'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
    const day = String(d.getDate()).padStart(2, '0')
    return `${day} de ${meses[d.getMonth()]}, ${d.getFullYear()}`
  }

  const ventaTipoLabel = (tipo) => tipo === 'tienda' ? 'Tienda o Persona' : 'Vendedor'

  // Ventas de hoy se cargan vía fetchVentasCasa() (llamado desde loadAllData)

  // Auto-cargar precio default
  useEffect(() => {
    if (!panes || panes.length === 0) return
    panes.forEach(pan => {
      const key = `ricopan_bread_meta_${pan.id}`
      let meta = null
      try {
        const raw = localStorage.getItem(key)
        if (raw) meta = JSON.parse(raw)
      } catch {}
      if (!meta || meta.priceStore == null || isNaN(parseFloat(meta.priceStore))) {
        localStorage.setItem(key, JSON.stringify({
          priceStore: parseFloat(pan.precio_unitario) || 0,
          photo: meta?.photo || pan.imagen_base64 || null
        }))
      }
    })
  }, [panes])

  const saveVenta = async () => {
    const items = panes
      .filter(p => (todayCounts[p.id] || 0) > 0)
      .map(p => {
        const meta = getBreadMetadata(p)
        return {
          id: p.id,
          nombre: p.nombre,
          precio: getPrecioUnitario(p),
          qty: todayCounts[p.id],
          photo: meta?.photo || null
        }
      })
    if (items.length === 0) return

    const unidades = items.reduce((a, i) => a + i.qty, 0)
    const total = items.reduce((a, i) => a + i.precio * i.qty, 0)
    const venta = {
      id: (typeof crypto !== 'undefined' && crypto.randomUUID)
        ? crypto.randomUUID()
        : `venta_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      fecha: getTodayDateString(),
      timestamp: new Date().toISOString(),
      tipo: ventaTipo,
      items,
      unidades,
      total
    }
    // UX inmediato: actualizar state + persistir cache local SIEMPRE
    // (incluso si falla Supabase, el usuario ve la venta en este dispositivo)
    const nuevas = [venta, ...todayVentas]
    setTodayVentas(nuevas)
    setSavedVentaId(venta.id)
    try {
      localStorage.setItem('ricopan_ventas_hoy', JSON.stringify(nuevas))
    } catch (e) {
      console.warn('No se pudo persistir la venta localmente:', e)
    }
    setTodayCounts({})
    try {
      localStorage.removeItem(`ricopan_counts_${getTodayDateString()}`)
    } catch {}
    setTimeout(() => setSavedVentaId(null), 5000)

    // Sincronizar a Supabase (con cola offline si falla por red)
    try {
      const { error } = await supabase.from('ventas_casa').upsert({
        id: venta.id,
        fecha: venta.fecha,
        timestamp: venta.timestamp,
        tipo: venta.tipo,
        unidades: venta.unidades,
        total: venta.total,
        items: venta.items
      })
      if (error) throw error
    } catch (error) {
      if (isNetworkError(error)) {
        enqueueOperation({ type: 'upsert_venta_casa', payload: venta })
        alert('Venta guardada en este dispositivo. Se subirá a la nube cuando vuelva internet.')
      } else {
        alert('Venta guardada localmente, pero falló la sincronización: ' + error.message)
      }
    }
  }

  const deleteVenta = async (id) => {
    if (!await confirm('¿Eliminar esta venta guardada?', {
      title: 'Eliminar venta',
      confirmText: 'Sí, eliminar',
      type: 'warning'
    })) return

    // UX inmediato: state + cache local
    const nuevas = todayVentas.filter(v => v.id !== id)
    setTodayVentas(nuevas)
    if (viewingVenta && viewingVenta.id === id) setViewingVenta(null)
    try {
      localStorage.setItem('ricopan_ventas_hoy', JSON.stringify(nuevas))
    } catch (e) {
      console.warn('No se pudo persistir el cambio:', e)
    }

    // Sincronizar borrado a Supabase
    try {
      const { error } = await supabase
        .from('ventas_casa')
        .delete()
        .eq('id', id)
      if (error) throw error
    } catch (error) {
      if (isNetworkError(error)) {
        enqueueOperation({ type: 'delete_venta_casa', payload: { id } })
        alert('Venta eliminada localmente. Se borrará de la nube cuando vuelva internet.')
      } else {
        alert('Venta eliminada localmente, pero falló la sincronización del borrado: ' + error.message)
      }
    }
  }

  // Seller methods
  const handleAddSellerSubmit = async (e) => {
    e.preventDefault()
    if (!newSellerName.trim()) return
    setNewSellerLoading(true)

    // Capture the new seller in case we need to enqueue
    const newSellerNameTrim = newSellerName.trim()
    const clientSideId = `local_vend_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
    setNewSellerName('')

    try {
      const { data, error } = await supabase
        .from('vendedores')
        .insert([{ nombre: newSellerNameTrim }])
        .select()

      if (error) throw error

      await fetchVendedoresYPanes()
      alert('¡Vendedor agregado y sincronizado con la nube con éxito!')
    } catch (err) {
      if (isNetworkError(err)) {
        // OFFLINE: encolar y mostrar estado optimista local
        // (igual al patrón del resto de handlers de OLA 1)
        setLocalVendedores(prev => [...prev, { id: clientSideId, nombre: newSellerNameTrim }])
        enqueueOperation({
          type: 'upsert_vendedor',
          payload: { id: clientSideId, nombre: newSellerNameTrim }
        })
        alert('Sin conexión. El vendedor se guardó en este dispositivo y se subirá a la nube cuando vuelva internet.')
      } else {
        // RLS u otro error de servidor: NO simular éxito, NO fabricar local.
        // Restauramos el input para que el usuario pueda reintentar tras configurar RLS.
        setNewSellerName(newSellerNameTrim)
        const friendlyMsg = (err.message || '').includes('row-level security')
          ? 'No tienes permisos para crear vendedores en la nube. Revisa las políticas RLS de Supabase.'
          : (err.message || 'Error desconocido')
        alert('No se pudo agregar el vendedor a la nube: ' + friendlyMsg)
      }
    } finally {
      setNewSellerLoading(false)
    }
  }

  const handleDeleteSeller = async (id) => {
    if (!await confirm('¿Seguro que deseas eliminar este vendedor? Esto no borrará sus registros históricos pero ya no aparecerá en la lista.', {
      title: 'Eliminar vendedor',
      confirmText: 'Sí, eliminar',
      type: 'warning'
    })) return

    if (id.toString().startsWith('local_vend_')) {
      setLocalVendedores(prev => prev.filter(v => v.id !== id))
      alert('Vendedor local eliminado.')
      return
    }

    // Actualización optimista: lo quitamos del state local antes del round-trip a Supabase
    const prevVendedoresSnapshot = vendedores
    setLocalVendedores(prev => prev.filter(v => v.id !== id))
    setVendedores(prev => prev.filter(v => v.id !== id))

    try {
      const { data, error } = await supabase
        .from('vendedores')
        .delete()
        .eq('id', id)
        .select()

      if (error) throw error
      if (data && data.length > 0) {
        alert('Vendedor eliminado con éxito de la nube.')
      } else {
        // RLS o policy DELETE no permite borrar — restauramos
        setVendedores(prevVendedoresSnapshot)
        alert('No se pudo eliminar el vendedor de la nube.\n\nEsto ocurre cuando no tienes políticas RLS para DELETE configuradas en Supabase. Por favor, ejecuta la consulta SQL correspondiente en tu panel de Supabase.')
      }
    } catch (err) {
      if (isNetworkError(err)) {
        // OFFLINE: encolar para borrar al volver la red
        enqueueOperation({ type: 'delete_vendedor', payload: { id } })
        alert('Sin conexión. La eliminación del vendedor se aplicará cuando vuelva internet.')
      } else {
        // Otro error (RLS, validación, etc.) — restauramos el state para no mentir
        setVendedores(prevVendedoresSnapshot)
        const friendlyMsg = (err.message || '').includes('row-level security')
          ? 'La política RLS no permite borrar vendedores. Agrégala en Supabase para habilitar la eliminación.'
          : (err.message || 'Error desconocido')
        alert('No se pudo eliminar el vendedor de la nube: ' + friendlyMsg)
      }
    }
  }

  const handleClearSellersHistory = async () => {
    if (!await confirm('¿Estás seguro de que deseas eliminar todo el historial de planillas, abonos y deudas registradas?', {
      title: 'Eliminar historial',
      confirmText: 'Sí, eliminar',
      type: 'warning'
    })) return
    if (!await confirm('¿COMPLETAMENTE SEGURO? Esta acción es irreversible y restablecerá los saldos de deuda de todos los vendedores a $0.', {
      title: 'Confirmación final',
      confirmText: 'Sí, borrar todo',
      type: 'error'
    })) return

    // Limpiar state local primero (UX inmediata)
    setVendedorTransactions([])
    setVendedorAbonosDeuda([])
    setVendedorDeudas({})
    setVendedorDeliveries([])

    // Sincronizar el borrado a Supabase (4 tablas) — si falla la red, se encola
    // Si Supabase no se sincroniza, los datos vuelven al recargar la página.
    try {
      const [, , , ] = await Promise.all([
        supabase.from('vendedor_transactions').delete().neq('id', ''),
        supabase.from('vendedor_deliveries').delete().neq('id', ''),
        supabase.from('vendedor_abonos_deuda').delete().neq('id', ''),
        supabase.from('vendedor_deudas').delete().neq('vendedor_id', '00000000-0000-0000-0000-000000000000')
      ])
      alert('Historial de movimientos y saldos de vendedores borrado con éxito.')
    } catch (error) {
      if (isNetworkError(error)) {
        // Offline: encolar todo para cuando vuelva la red
        // Las queries "delete all" son complejas de encolar — usamos un flag global
        const ts = Date.now()
        enqueueOperation({ type: 'clear_all_vendor_history', payload: { ts } })
        alert('Sin conexión. El borrado se aplicará cuando vuelva internet.')
      } else {
        alert('Historial borrado localmente, pero falló la sincronización del borrado en la nube: ' + error.message)
      }
    }
  }

  const handleSaveMorningDelivery = async (e) => {
    e.preventDefault()
    if (!selectedVendedorId) {
      alert('Por favor selecciona un vendedor.')
      return
    }

    const existingIndex = vendedorDeliveries.findIndex(
      d => d.vendedor_id === selectedVendedorId && d.fecha === deliverDate
    )

    const newDelivery = {
      id: existingIndex >= 0 ? vendedorDeliveries[existingIndex].id : `del_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      vendedor_id: selectedVendedorId,
      fecha: deliverDate,
      deliverQuantities: { ...deliverQuantities },
      timestamp: new Date().toISOString()
    }

    if (existingIndex >= 0) {
      setVendedorDeliveries(prev => {
        const copy = [...prev]
        copy[existingIndex] = newDelivery
        return copy
      })
    } else {
      setVendedorDeliveries(prev => [...prev, newDelivery])
    }
    setDeliverQuantities({})
    clearPlanillaDraft() // borrador consolidado → limpiar local

    // Sync a Supabase
    try {
      const { error } = await supabase
        .from('vendedor_deliveries')
        .upsert({
          id: newDelivery.id,
          vendedor_id: newDelivery.vendedor_id,
          fecha: newDelivery.fecha,
          deliver_quantities: newDelivery.deliverQuantities,
          timestamp: newDelivery.timestamp
        })
      if (error) throw error
      alert(existingIndex >= 0
        ? 'Entrega de la mañana actualizada y sincronizada con éxito.'
        : 'Entrega de la mañana guardada y sincronizada con éxito.')
    } catch (error) {
      if (isNetworkError(error)) {
        enqueueOperation({ type: 'upsert_delivery', payload: newDelivery })
        alert('Sin conexión. La entrega se guardó localmente y se subirá cuando vuelva internet.')
      } else {
        alert('Entrega guardada localmente, pero falló la sincronización: ' + error.message)
      }
    }
  }

  const handleSaveDeliverPlanilla = async (e) => {
    e.preventDefault()
    if (!selectedVendedorId) {
      alert('Por favor selecciona un vendedor.')
      return
    }

    const deliveries = {}
    const returns = {}
    let totalNeto = 0

    vendedorCategorias.forEach(cat => {
      const del = parseInt(deliverQuantities[cat]) || 0
      const ret = parseInt(returnQuantities[cat]) || 0
      deliveries[cat] = del
      returns[cat] = ret

      const net = Math.max(0, del - ret)
      totalNeto += net * cat
    })

    // "currentAbonoDia" representa un ABONO A LA DEUDA ACUMULADA del vendedor,
    // NO un pago parcial del día. El día se considera liquidado sin generar
    // deuda nueva (el administrador maneja el cobro fuera del sistema).
    const abono = parseFloat(currentAbonoDia) || 0

    const newTx = {
      id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      vendedor_id: selectedVendedorId,
      fecha: deliverDate,
      entregas: deliveries,
      devoluciones: returns,
      totalNeto,
      abono,
      timestamp: new Date().toISOString()
    }

    // Restar el abono de la deuda acumulada (sin permitir deuda negativa)
    const currentDeuda = parseFloat(vendedorDeudas[selectedVendedorId]) || 0
    const newDeudaSaldo = Math.max(0, currentDeuda - abono)
    const newDeudas = {
      ...vendedorDeudas,
      [selectedVendedorId]: newDeudaSaldo
    }

    // Capturar las entregas crudas que se van a liquidar ANTES de filtrarlas
    // del state local — necesitamos sus ids reales para borrarlas de Supabase.
    // Sin esto, las filas quedan huérfanas en vendedor_deliveries y aparecen
    // como "PENDIENTE" en la Libreta para siempre aunque la planilla esté liquidada.
    const rawEntregasToDelete = vendedorDeliveries
      .filter(d => d.vendedor_id === selectedVendedorId && d.fecha === deliverDate)
      .map(d => d.id)

    // Update local state primero (UX inmediata)
    setVendedorTransactions(prev => [newTx, ...prev])
    setVendedorDeudas(newDeudas)
    setVendedorDeliveries(prev => prev.filter(d => !(d.vendedor_id === selectedVendedorId && d.fecha === deliverDate)))

    setDeliverQuantities({})
    setReturnQuantities({})
    setCurrentAbonoDia('')
    clearPlanillaDraft() // borrador consolidado → limpiar local

    // Sync a Supabase (planilla + deuda + borrar entregas crudas)
    try {
      // Borrar las entregas crudas correspondientes (idempotente si ya no existen)
      const deletePromises = rawEntregasToDelete.map(id =>
        supabase.from('vendedor_deliveries').delete().eq('id', id)
      )

      const [{ error: txError }, { error: deudaError }, ...deleteResults] = await Promise.all([
        supabase.from('vendedor_transactions').upsert({
          id: newTx.id,
          vendedor_id: newTx.vendedor_id,
          fecha: newTx.fecha,
          entregas: newTx.entregas,
          devoluciones: newTx.devoluciones,
          total_neto: newTx.totalNeto,
          abono: newTx.abono,
          timestamp: newTx.timestamp
        }),
        supabase.from('vendedor_deudas').upsert({
          vendedor_id: selectedVendedorId,
          saldo: newDeudaSaldo,
          updated_at: new Date().toISOString()
        }, { onConflict: 'vendedor_id' }),
        ...deletePromises
      ])

      if (txError) throw txError
      if (deudaError) throw deudaError
      // No fallamos la planilla si una entrega cruda no se borró (puede ya no existir)
      for (const r of deleteResults) {
        if (r?.error) {
          console.warn('No se pudo borrar entrega cruda:', r.error.message)
        }
      }

      if (abono > 0) {
        const descontado = Math.min(abono, currentDeuda)
        alert(`Planilla guardada y sincronizada. Día liquidado. Se descontaron $ ${formatPrice(descontado)} de la deuda acumulada de este vendedor.`)
      } else {
        alert('Planilla guardada y sincronizada. Día liquidado.')
      }
    } catch (error) {
      if (isNetworkError(error)) {
        enqueueOperation({ type: 'upsert_transaction', payload: newTx })
        enqueueOperation({ type: 'upsert_deuda', payload: { vendedor_id: selectedVendedorId, saldo: newDeudaSaldo } })
        // También encolar la limpieza de las entregas crudas
        for (const id of rawEntregasToDelete) {
          enqueueOperation({ type: 'delete_delivery', payload: { id } })
        }
        alert('Sin conexión. La planilla se guardó localmente y se subirá cuando vuelva internet.')
      } else {
        alert('Planilla guardada localmente, pero falló la sincronización: ' + error.message)
      }
    }
  }

  const deleteVendedorTransaction = async (id) => {
    setVendedorTransactions(prev => prev.filter(t => t.id !== id))
    try {
      const { error } = await supabase
        .from('vendedor_transactions')
        .delete()
        .eq('id', id)
      if (error) throw error
      alert('Venta eliminada de la libreta con éxito.')
    } catch (error) {
      if (isNetworkError(error)) {
        enqueueOperation({ type: 'delete_transaction', payload: { id } })
        alert('Sin conexión. La eliminación se aplicará cuando vuelva internet.')
      } else {
        alert('Venta eliminada localmente, pero falló la sincronización: ' + error.message)
      }
    }
  }

  const handleSaveDirectAbono = async (e) => {
    e.preventDefault()
    if (!selectedVendedorId) {
      alert('Por favor selecciona un vendedor.')
      return
    }
    const monto = parseFloat(directAbonoAmount)
    if (isNaN(monto) || monto <= 0) {
      alert('Por favor ingresa un monto válido mayor a 0.')
      return
    }

    const newAbono = {
      id: `ab_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      vendedor_id: selectedVendedorId,
      monto,
      tipo: directMovementType === 'abono' ? 'abono' : 'prestamo', // el esquema solo admite abono | prestamo
      fecha: getTodayDateString(),
      nota: directAbonoNote.trim() || (directMovementType === 'abono' ? 'Abono directo a deuda' : 'Préstamo / Cargo adicional'),
      timestamp: new Date().toISOString()
    }

    const currentDeuda = parseFloat(vendedorDeudas[selectedVendedorId]) || 0
    const newDeudaSaldo = directMovementType === 'abono'
      ? Math.max(0, currentDeuda - monto)
      : currentDeuda + monto
    const newDeudas = {
      ...vendedorDeudas,
      [selectedVendedorId]: newDeudaSaldo
    }

    // Update local state primero (UX inmediata)
    setVendedorAbonosDeuda(prev => [newAbono, ...prev])
    setVendedorDeudas(newDeudas)

    setDirectAbonoAmount('')
    setDirectAbonoNote('')

    // Sync a Supabase (abono + deuda)
    try {
      const [{ error: abonoError }, { error: deudaError }] = await Promise.all([
        supabase.from('vendedor_abonos_deuda').upsert({
          id: newAbono.id,
          vendedor_id: newAbono.vendedor_id,
          monto: newAbono.monto,
          tipo: newAbono.tipo,
          fecha: newAbono.fecha,
          nota: newAbono.nota,
          timestamp: newAbono.timestamp
        }),
        supabase.from('vendedor_deudas').upsert({
          vendedor_id: selectedVendedorId,
          saldo: newDeudaSaldo,
          updated_at: new Date().toISOString()
        }, { onConflict: 'vendedor_id' })
      ])

      if (abonoError) throw abonoError
      if (deudaError) throw deudaError

      alert(directMovementType === 'abono'
        ? 'Abono a deuda registrado y sincronizado correctamente.'
        : 'Préstamo/cargo registrado y sincronizado, sumado a la deuda.')
    } catch (error) {
      if (isNetworkError(error)) {
        enqueueOperation({ type: 'upsert_abono', payload: newAbono })
        enqueueOperation({ type: 'upsert_deuda', payload: { vendedor_id: selectedVendedorId, saldo: newDeudaSaldo } })
        alert('Sin conexión. El abono se guardó localmente y se subirá cuando vuelva internet.')
      } else {
        alert('Abono guardado localmente, pero falló la sincronización: ' + error.message)
      }
    }
  }

  const handleAddCategory = (e) => {
    e.preventDefault()
    const val = parseInt(newCategoryPrice)
    if (isNaN(val) || val <= 0) {
      alert('Por favor ingresa un precio de categoría válido.')
      return
    }
    if (vendedorCategorias.includes(val)) {
      alert('Esta categoría de precio ya existe.')
      return
    }
    setVendedorCategorias(prev => [...prev, val].sort((a, b) => a - b))
    setNewCategoryPrice('')
  }

  const handleRemoveCategory = async (cat) => {
    if (vendedorCategorias.length <= 1) {
      alert('Debes tener al menos una categoría de precio vendedor.')
      return
    }
    if (!await confirm(`¿Seguro que deseas eliminar la categoría $${cat}?`, {
      title: 'Eliminar categoría de precio',
      confirmText: 'Sí, eliminar',
      type: 'warning'
    })) return
    setVendedorCategorias(prev => prev.filter(c => c !== cat))
  }

  const tabSubtitles = {
    sales: 'Reporte del Negocio',
    bread_count: 'Ventas de Panes desde la Casa',
    today_sales: 'Ventas Registradas Hoy',
    deliver_receive: 'Entregar y Recibir a Vendedores',
    today_production: 'Producido de Hoy',
    add_bread: 'Registrar Nuevo Producto',
    manage_breads: 'Gestionar Catálogo de Panes',
    expenses: 'Gastos y Proveedores',
    libreta: 'Historial de Ventas con Vendedores'
  }

  const tabEmojis = {
    sales: '🧾',
    bread_count: '📋',
    today_sales: '🧾',
    deliver_receive: '🚚',
    today_production: '📦',
    add_bread: '➕',
    manage_breads: '⚙️',
    expenses: '💸',
    libreta: '📓'
  }

  return (
    <RicoPanContext.Provider
      value={{
        activeTab, setActiveTab,
        loading, setLoading,
        session, setSession,
        loginEmail, setLoginEmail,
        loginPassword, setLoginPassword,
        loginLoading, setLoginLoading,
        showPassword, setShowPassword,
        rememberMe, setRememberMe,
        isMenuOpen, setIsMenuOpen,
        showInstallScreen, setShowInstallScreen,
        sales, setSales,
        inventory, setInventory,
        expenses, setExpenses,
        vendedores, setVendedores,
        panes, setPanes,
        showSalesForm, setShowSalesForm,
        salesFormData, setSalesFormData,
        showExpensesForm, setShowExpensesForm,
        expensesFormData, setExpensesFormData,
        editingStockId, setEditingStockId,
        newStockVal, setNewStockVal,
        newBreadName, setNewBreadName,
        newBreadPriceSeller, setNewBreadPriceSeller,
        newBreadPriceStore, setNewBreadPriceStore,
        newBreadPhoto, setNewBreadPhoto,
        breadSubmitLoading, setBreadSubmitLoading,
        editingBreadId, setEditingBreadId,
        editBreadName, setEditBreadName,
        editBreadPriceSeller, setEditBreadPriceSeller,
        editBreadPriceStore, setEditBreadPriceStore,
        editBreadPhoto, setEditBreadPhoto,
        todayCounts, setTodayCounts,
        sellerPriceFilter, setSellerPriceFilter,
        conteoView, setConteoView,
        ventaTipo, setVentaTipo,
        todayVentas, setTodayVentas,
        viewingVenta, setViewingVenta,
        savedVentaId, setSavedVentaId,
        vendedorCategorias, setVendedorCategorias,
        vendedorDeudas, setVendedorDeudas,
        vendedorTransactions, setVendedorTransactions,
        vendedorAbonosDeuda, setVendedorAbonosDeuda,
        localVendedores, setLocalVendedores,
        vendedorDeliveries, setVendedorDeliveries,
        deliverSubTab, setDeliverSubTab,
        selectedVendedorId, setSelectedVendedorId,
        deliverDate, setDeliverDate,
        deliverQuantities, setDeliverQuantities,
        returnQuantities, setReturnQuantities,
        currentAbonoDia, setCurrentAbonoDia,
        setDeliverQuantitiesLive, setReturnQuantitiesLive, setCurrentAbonoDiaLive,
        clearPlanillaDraft, invalidateDraftProtection,
        directAbonoAmount, setDirectAbonoAmount,
        directAbonoNote, setDirectAbonoNote,
        directMovementType, setDirectMovementType,
        newSellerName, setNewSellerName,
        newCategoryPrice, setNewCategoryPrice,
        newSellerLoading, setNewSellerLoading,
        alertModal, setAlertModal,
        confirmModal, setConfirmModal,
        confirm,
        cropImageSource, setCropImageSource,
        allVendedores,
        deferredPrompt, setDeferredPrompt,
        isInstallable, setIsInstallable,
        isiOSDevice, handleInstallClick,
        getTodayDateString, getBreadMetadata, saveBreadMetadata,
        loadAllData, handleLogin, handleLogout, handleForgotPassword,
        fetchSales, fetchInventory, fetchExpenses, fetchVendedoresYPanes, fetchVendorData,
        handleSaveSale, handleSaveExpense, handleUpdateStock,
        handleImageChange, handleSaveBread, handleUpdateBread, handleDeleteBread,
        updateBreadCount, resetTodayCounts,
        formatPrice, formatCurrency, getPrecioUnitario, formatHora, formatFechaLarga,
        ventaTipoLabel, saveVenta, deleteVenta,
        handleAddSellerSubmit, handleDeleteSeller, handleClearSellersHistory,
        handleSaveMorningDelivery, handleSaveDeliverPlanilla, handleSaveDirectAbono,
        deleteVendedorTransaction,
        handleAddCategory, handleRemoveCategory,
        gastoCategorias, setGastoCategorias,
        handleAddGastoCategory, handleRemoveGastoCategory, handleDeleteExpense,
        tabSubtitles, tabEmojis
      }}
    >
      {children}
    </RicoPanContext.Provider>
  )
}

export function useRicoPan() {
  const context = useContext(RicoPanContext)
  if (!context) {
    throw new Error('useRicoPan must be used within a RicoPanProvider')
  }
  return context
}
