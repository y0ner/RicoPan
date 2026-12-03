// Datos ficticios de RicoPan para demostración local (sin Supabase).
// Los usa el cliente local la primera vez que se abre la app.
//
// crearSemilla(hoy) devuelve:
//   tablas: { <tabla>: [filas] } con las mismas columnas que supabase/migrations
//   claves: { <clave de localStorage>: <valor ya serializado como texto> }
//           (metadatos que la app guarda solo en el dispositivo, p. ej. el
//           precio de tienda de cada pan en ricopan_bread_meta_<id>)
// Las fechas se calculan desde `hoy` (hora local) para que siempre haya datos de hoy.

const SEMILLA_PRNG = 20261203

const CATEGORIAS_VENDEDOR = [1600, 2000, 4000]

const CATEGORIAS_GASTO = [
  'Harina',
  'Mantequilla',
  'Huevos',
  'Azúcar',
  'Levadura',
  'Queso',
  'Gas',
  'Bolsas',
  'Alquiler'
]

export const PANES_DEMO = [
  {
    id: '00000000-0000-4000-8000-000000000101',
    nombre: 'Pandebono',
    precio_unitario: 1600,
    priceStore: 2000,
    foto: 'pandebono.jpg',
    imagen_base64: '/img/panes/pandebono.jpg'
  },
  {
    id: '00000000-0000-4000-8000-000000000102',
    nombre: 'Almojábana',
    precio_unitario: 1600,
    priceStore: 2000,
    foto: 'almojabana.jpg',
    imagen_base64: '/img/panes/almojabana.jpg'
  },
  {
    id: '00000000-0000-4000-8000-000000000103',
    nombre: 'Pandeyuca',
    precio_unitario: 1600,
    priceStore: 2000,
    foto: 'pandeyuca.jpg',
    imagen_base64: '/img/panes/pandeyuca.jpg'
  },
  {
    id: '00000000-0000-4000-8000-000000000104',
    nombre: 'Pandequeso',
    precio_unitario: 1600,
    priceStore: 2000,
    foto: 'pandequeso.jpg',
    imagen_base64: '/img/panes/pandequeso.jpg'
  },
  {
    id: '00000000-0000-4000-8000-000000000105',
    nombre: 'Mogolla',
    precio_unitario: 1600,
    priceStore: 2000,
    foto: 'mogolla.jpg',
    imagen_base64: '/img/panes/mogolla.jpg'
  },
  {
    id: '00000000-0000-4000-8000-000000000106',
    nombre: 'Pan de leche',
    precio_unitario: 1600,
    priceStore: 2000,
    foto: 'pan-de-leche.jpg',
    imagen_base64: '/img/panes/pan-de-leche.jpg'
  },
  {
    id: '00000000-0000-4000-8000-000000000107',
    nombre: 'Roscón de bocadillo',
    precio_unitario: 2000,
    priceStore: 2500,
    foto: 'roscon-bocadillo.jpg',
    imagen_base64: '/img/panes/roscon-bocadillo.jpg'
  },
  {
    id: '00000000-0000-4000-8000-000000000108',
    nombre: 'Croissant',
    precio_unitario: 2000,
    priceStore: 2500,
    foto: 'croissant.jpg',
    imagen_base64: '/img/panes/croissant.jpg'
  },
  {
    id: '00000000-0000-4000-8000-000000000109',
    nombre: 'Pan francés',
    precio_unitario: 2000,
    priceStore: 2500,
    foto: 'pan-frances.jpg',
    imagen_base64: '/img/panes/pan-frances.jpg'
  },
  {
    id: '00000000-0000-4000-8000-000000000110',
    nombre: 'Pan de coco',
    precio_unitario: 2000,
    priceStore: 2500,
    foto: 'pan-de-coco.jpg',
    imagen_base64: '/img/panes/pan-de-coco.jpg'
  },
  {
    id: '00000000-0000-4000-8000-000000000111',
    nombre: 'Croissant de chocolate',
    precio_unitario: 4000,
    priceStore: 5000,
    foto: 'croissant-chocolate.jpg',
    imagen_base64: '/img/panes/croissant-chocolate.jpg'
  },
  {
    id: '00000000-0000-4000-8000-000000000112',
    nombre: 'Rollo de canela',
    precio_unitario: 4000,
    priceStore: 5000,
    foto: 'rollo-canela.jpg',
    imagen_base64: '/img/panes/rollo-canela.jpg'
  },
  {
    id: '00000000-0000-4000-8000-000000000113',
    nombre: 'Pan trenzado',
    precio_unitario: 4000,
    priceStore: 5000,
    foto: 'pan-trenzado.jpg',
    imagen_base64: '/img/panes/pan-trenzado.jpg'
  },
  {
    id: '00000000-0000-4000-8000-000000000114',
    nombre: 'Galletas de mantequilla (paquete)',
    precio_unitario: 4000,
    priceStore: 5000,
    foto: 'galletas-mantequilla.jpg',
    imagen_base64: '/img/panes/galletas-mantequilla.jpg'
  }
]

const VENDEDORES_BASE = [
  { id: '00000000-0000-4000-8000-000000000001', nombre: 'Carlos' },
  { id: '00000000-0000-4000-8000-000000000002', nombre: 'Luz Marina' },
  { id: '00000000-0000-4000-8000-000000000003', nombre: 'Andrés' }
]

const INSUMOS_BASE = [
  { nombre: 'Harina de trigo', stock: 6, unidad: 'bultos', stock_minimo: 4 },
  { nombre: 'Queso campesino', stock: 5, unidad: 'kg', stock_minimo: 10 },
  { nombre: 'Mantequilla sin sal', stock: 14, unidad: 'kg', stock_minimo: 8 },
  { nombre: 'Huevos AA', stock: 4, unidad: 'cubetas', stock_minimo: 6 },
  { nombre: 'Azúcar refinada', stock: 45, unidad: 'kg', stock_minimo: 20 },
  { nombre: 'Levadura fresca', stock: 12, unidad: 'paquetes', stock_minimo: 5 },
  { nombre: 'Leche entera', stock: 24, unidad: 'litros', stock_minimo: 12 },
  { nombre: 'Bolsas de empaque', stock: 350, unidad: 'unidades', stock_minimo: 150 }
]

const PLANTILLA_GASTOS = [
  { diasAtras: 13, proveedor: 'Inmobiliaria La Quinta', descripcion: 'Arriendo mensual del local', monto: 850000, estado: 'Pagado', hora: 9 },
  { diasAtras: 12, proveedor: 'Molino El Trigal', descripcion: 'Harina de trigo fortificada (2 bultos)', monto: 210000, estado: 'Pagado', hora: 10 },
  { diasAtras: 11, proveedor: 'Lácteos La Pradera', descripcion: 'Queso campesino y doble crema (12 kg)', monto: 192000, estado: 'Pagado', hora: 8 },
  { diasAtras: 10, proveedor: 'Distribuidora San José', descripcion: 'Azúcar refinada (1 bulto x 50 kg)', monto: 135000, estado: 'Pagado', hora: 11 },
  { diasAtras: 9, proveedor: 'Avícola El Campo', descripcion: 'Huevos AA (6 cubetas)', monto: 102000, estado: 'Pagado', hora: 9 },
  { diasAtras: 8, proveedor: 'Gas del Barrio', descripcion: 'Cilindro de gas propano 40 lb', monto: 95000, estado: 'Pagado', hora: 14 },
  { diasAtras: 7, proveedor: 'Lácteos La Pradera', descripcion: 'Mantequilla sin sal (10 kg)', monto: 138000, estado: 'Pagado', hora: 10 },
  { diasAtras: 6, proveedor: 'Distribuidora San José', descripcion: 'Levadura fresca y esencia (4 paquetes)', monto: 46000, estado: 'Pagado', hora: 11 },
  { diasAtras: 5, proveedor: 'Empaques del Valle', descripcion: 'Bolsas de papel kraft (500 und)', monto: 42000, estado: 'Pagado', hora: 15 },
  { diasAtras: 4, proveedor: 'Molino El Trigal', descripcion: 'Harina de trigo (2 bultos)', monto: 214000, estado: 'Pendiente', hora: 10 },
  { diasAtras: 3, proveedor: 'Lácteos La Pradera', descripcion: 'Queso costeño y cuajada (10 kg)', monto: 165000, estado: 'Pendiente', hora: 9 },
  { diasAtras: 2, proveedor: 'Lácteos La Pradera', descripcion: 'Mantequilla y leche entera', monto: 118000, estado: 'Pagado', hora: 11 },
  { diasAtras: 1, proveedor: 'Gas del Barrio', descripcion: 'Recarga de gas propano industrial', monto: 96000, estado: 'Pendiente', hora: 13 },
  { diasAtras: 1, proveedor: 'Avícola El Campo', descripcion: 'Huevos AA (4 cubetas)', monto: 68000, estado: 'Pagado', hora: 8 },
  { diasAtras: 0, proveedor: 'Empaques del Valle', descripcion: 'Bolsas de empaque surtidas', monto: 28000, estado: 'Pendiente', hora: 10 }
]

const fechaISO = (d) => {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const dia = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${dia}`
}

const restarDias = (base, dias) =>
  new Date(base.getFullYear(), base.getMonth(), base.getDate() - dias)

const timestampLocal = (fechaBase, hora, minuto, segundo = 0) =>
  new Date(
    fechaBase.getFullYear(),
    fechaBase.getMonth(),
    fechaBase.getDate(),
    hora,
    minuto,
    segundo
  ).toISOString()

// Ventana local válida para eventos de hoy: entre las 06:00 (o 05:00 si es antes
// de las 07:00) y al menos 1 minuto antes de `hoy`, sin pasar de medianoche.
const calcularVentanaHoy = (hoy) => {
  const y = hoy.getFullYear()
  const m = hoy.getMonth()
  const d = hoy.getDate()
  const inicioDiaMs = new Date(y, m, d, 0, 0, 0, 0).getTime()
  const cincoAmMs = new Date(y, m, d, 5, 0, 0, 0).getTime()
  const seisAmMs = new Date(y, m, d, 6, 0, 0, 0).getTime()
  const sieteAmMs = new Date(y, m, d, 7, 0, 0, 0).getTime()
  const finTardeMs = new Date(y, m, d, 19, 0, 0, 0).getTime()
  const limitePrevioMs = hoy.getTime() - 60_000

  if (hoy.getTime() >= sieteAmMs) {
    return {
      inicioMs: seisAmMs,
      finMs: Math.min(limitePrevioMs, finTardeMs)
    }
  }
  if (hoy.getTime() >= cincoAmMs + 60_000) {
    return {
      inicioMs: cincoAmMs,
      finMs: limitePrevioMs
    }
  }
  return {
    inicioMs: inicioDiaMs,
    finMs: Math.max(inicioDiaMs, limitePrevioMs)
  }
}

const timestampEnVentana = ({ inicioMs, finMs }, fraccion) => {
  const f = Math.min(1, Math.max(0, fraccion))
  const ms = Math.floor((inicioMs + f * (finMs - inicioMs)) / 1000) * 1000
  return new Date(Math.max(inicioMs, Math.min(finMs, ms))).toISOString()
}

// Generador determinista Mulberry32 para que la misma fecha produzca siempre los mismos datos
const crearGenerador = (semilla) => {
  let estado = semilla >>> 0
  return () => {
    estado = (estado + 0x6d2b79f5) >>> 0
    let t = Math.imul(estado ^ (estado >>> 15), 1 | estado)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const enteroEntre = (rand, min, max) =>
  Math.floor(rand() * (max - min + 1)) + min

const elegirVarios = (rand, lista, cantidad) => {
  const copia = [...lista]
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    const temp = copia[i]
    copia[i] = copia[j]
    copia[j] = temp
  }
  return copia.slice(0, cantidad)
}

// UUID determinista v4 sin secuencias de 10+ dígitos seguidos
const uuidFijo = (etiquetaHex, indice) =>
  `00000000-0000-4000-8000-${etiquetaHex}${String(indice).padStart(8, '0')}`

const construirEntregasYPlanilla = (rand, esDomingo) => {
  const entregas = {}
  const devoluciones = {}
  let totalNeto = 0

  for (const cat of CATEGORIAS_VENDEDOR) {
    let entregados
    if (cat === 1600) {
      entregados = esDomingo ? enteroEntre(rand, 12, 22) : enteroEntre(rand, 30, 56)
    } else if (cat === 2000) {
      entregados = esDomingo ? enteroEntre(rand, 8, 16) : enteroEntre(rand, 18, 36)
    } else {
      entregados = esDomingo ? enteroEntre(rand, 3, 8) : enteroEntre(rand, 8, 18)
    }

    const maxDevueltos = Math.floor(entregados * 0.2)
    const devueltos = rand() < 0.25 ? 0 : enteroEntre(rand, 0, maxDevueltos)
    const clave = String(cat)
    entregas[clave] = entregados
    devoluciones[clave] = devueltos
    totalNeto += Math.max(0, entregados - devueltos) * cat
  }

  return { entregas, devoluciones, totalNeto }
}

export function crearSemilla(hoy = new Date()) {
  const rand = crearGenerador(SEMILLA_PRNG)
  const fechaInicio = restarDias(hoy, 13)
  const creacionCatalogoISO = timestampLocal(fechaInicio, 7, 0)
  const fechaHoyStr = fechaISO(hoy)
  const ventanaHoy = calcularVentanaHoy(hoy)

  const vendedores = VENDEDORES_BASE.map(v => ({
    id: v.id,
    nombre: v.nombre,
    created_at: creacionCatalogoISO,
    draft: null,
    draft_saved_at: null
  }))

  const panes = PANES_DEMO.map(p => ({
    id: p.id,
    nombre: p.nombre,
    precio_unitario: p.precio_unitario,
    imagen_base64: p.imagen_base64,
    created_at: creacionCatalogoISO
  }))

  const inventario_insumos = INSUMOS_BASE.map((item, idx) => ({
    id: uuidFijo('a003', idx + 1),
    nombre: item.nombre,
    stock: item.stock,
    unidad: item.unidad,
    stock_minimo: item.stock_minimo,
    created_at: timestampLocal(fechaInicio, 8, 10 + idx)
  }))

  const gastos = PLANTILLA_GASTOS.map((g, idx) => {
    const fechaGasto = restarDias(hoy, g.diasAtras)
    const createdAt = g.diasAtras === 0
      ? timestampEnVentana(ventanaHoy, 0.42)
      : timestampLocal(fechaGasto, g.hora, 15 + idx)
    return {
      id: uuidFijo('a004', idx + 1),
      proveedor: g.proveedor,
      descripcion: g.descripcion,
      monto: g.monto,
      fecha: fechaISO(fechaGasto),
      estado: g.estado,
      created_at: createdAt
    }
  })

  const produccion_diaria = []
  const vendedor_deliveries = []
  const vendedor_transactions = []
  const ventas_casa = []
  const ventas_diarias = []

  let prodIdx = 1
  let delIdx = 1
  let txIdx = 1
  let ventaIdx = 1
  let ventaDiariaIdx = 1

  const mapaPanNombre = Object.fromEntries(PANES_DEMO.map(p => [p.id, p.nombre]))

  // Recorrer de hoy hacia atrás para dejar los registros más recientes arriba
  for (let diasAtras = 0; diasAtras < 14; diasAtras++) {
    const fechaDia = restarDias(hoy, diasAtras)
    const fechaStr = fechaISO(fechaDia)
    const fechaCompacta = fechaStr.replace(/-/g, '')
    const esDomingo = fechaDia.getDay() === 0
    const esHoy = diasAtras === 0

    // 1. Producción diaria (5 a 60 paquetes; menor volumen los domingos)
    for (const pan of PANES_DEMO) {
      let minP = 18
      let maxP = 58
      if (pan.precio_unitario === 2000) {
        minP = 14
        maxP = 42
      } else if (pan.precio_unitario === 4000) {
        minP = 8
        maxP = 26
      }
      if (esDomingo) {
        minP = 5
        maxP = pan.precio_unitario === 1600 ? 22 : pan.precio_unitario === 2000 ? 16 : 11
      }
      produccion_diaria.push({
        id: uuidFijo('a002', prodIdx++),
        pan_id: pan.id,
        cantidad: enteroEntre(rand, minP, maxP),
        fecha: fechaStr
      })
    }

    // 2. Entregas y planillas con vendedores
    if (esHoy) {
      // Carlos ya liquidó su planilla hoy; Luz Marina y Andrés tienen entrega matutina pendiente
      const planillaCarlos = construirEntregasYPlanilla(rand, esDomingo)
      const tsCarlos = timestampEnVentana(ventanaHoy, 0.85)
      vendedor_transactions.push({
        id: `tx_${fechaCompacta}_${String(txIdx++).padStart(2, '0')}`,
        vendedor_id: vendedores[0].id,
        fecha: fechaStr,
        entregas: planillaCarlos.entregas,
        devoluciones: planillaCarlos.devoluciones,
        total_neto: planillaCarlos.totalNeto,
        abono: 0,
        timestamp: tsCarlos,
        created_at: tsCarlos
      })

      for (let vIdx = 1; vIdx < vendedores.length; vIdx++) {
        const { entregas } = construirEntregasYPlanilla(rand, esDomingo)
        const tsDel = timestampEnVentana(ventanaHoy, vIdx === 1 ? 0.06 : 0.13)
        vendedor_deliveries.push({
          id: `del_${fechaCompacta}_${String(delIdx++).padStart(2, '0')}`,
          vendedor_id: vendedores[vIdx].id,
          fecha: fechaStr,
          deliver_quantities: entregas,
          timestamp: tsDel,
          created_at: tsDel
        })
      }
    } else {
      for (let vIdx = 0; vIdx < vendedores.length; vIdx++) {
        const planilla = construirEntregasYPlanilla(rand, esDomingo)
        const tsTx = timestampLocal(fechaDia, 16, 10 + vIdx * 18)
        vendedor_transactions.push({
          id: `tx_${fechaCompacta}_${String(txIdx++).padStart(2, '0')}`,
          vendedor_id: vendedores[vIdx].id,
          fecha: fechaStr,
          entregas: planilla.entregas,
          devoluciones: planilla.devoluciones,
          total_neto: planilla.totalNeto,
          abono: 0,
          timestamp: tsTx,
          created_at: tsTx
        })
      }
    }

    // 3. Ventas desde la casa (2 a 5 facturas por día; domingos menos movimiento)
    const numFacturas = esDomingo ? 2 : enteroEntre(rand, 3, 5)
    for (let f = 0; f < numFacturas; f++) {
      // Asegurar mezcla de 'tienda' y algunas 'vendedor', incluyendo hoy
      const tipo = f === numFacturas - 1 && (esHoy || rand() < 0.55) ? 'vendedor' : 'tienda'
      const numItems = enteroEntre(rand, 2, 4)
      const panesElegidos = elegirVarios(rand, PANES_DEMO, numItems)

      const items = panesElegidos.map(p => {
        const qty = tipo === 'vendedor'
          ? enteroEntre(rand, esDomingo ? 3 : 5, esDomingo ? 8 : 14)
          : enteroEntre(rand, 1, esDomingo ? 3 : 5)
        return {
          id: p.id,
          nombre: p.nombre,
          precio: tipo === 'tienda' ? p.priceStore : p.precio_unitario,
          qty,
          photo: p.imagen_base64
        }
      })

      const unidades = items.reduce((acc, item) => acc + item.qty, 0)
      const total = items.reduce((acc, item) => acc + item.precio * item.qty, 0)
      let tsVenta
      if (esHoy) {
        // Repartir en bandas descendentes dentro de la ventana válida de hoy
        const anchoBanda = (0.96 - 0.15) / numFacturas
        const bandaMax = 0.96 - f * anchoBanda
        const bandaMin = bandaMax - anchoBanda
        const margen = anchoBanda * 0.15
        const fraccion = bandaMin + margen + rand() * (bandaMax - bandaMin - 2 * margen)
        tsVenta = timestampEnVentana(ventanaHoy, fraccion)
      } else {
        // Horas de mayor a menor dentro del día para quedar ordenadas más reciente arriba
        const hora = 17 - f * 2
        const minuto = enteroEntre(rand, 5, 45)
        tsVenta = timestampLocal(fechaDia, Math.max(7, hora), minuto)
      }

      ventas_casa.push({
        id: `venta_${fechaCompacta}_${String(ventaIdx++).padStart(2, '0')}`,
        fecha: fechaStr,
        timestamp: tsVenta,
        tipo,
        unidades,
        total,
        items,
        created_at: tsVenta
      })
    }

    // 4. Despachos por producto de los últimos 7 días (incluye hoy para Reporte del Negocio)
    if (diasAtras < 7) {
      const filasDelDia = esHoy ? (esDomingo ? 2 : 3) : (esDomingo ? 1 : 2)
      const panesDespacho = elegirVarios(rand, PANES_DEMO, filasDelDia)
      for (let d = 0; d < panesDespacho.length; d++) {
        const pan = panesDespacho[d]
        const vendedor = esHoy ? vendedores[0] : vendedores[(diasAtras + d) % vendedores.length]
        const despachado = esDomingo ? enteroEntre(rand, 8, 16) : enteroEntre(rand, 12, 30)
        const devuelto = enteroEntre(rand, 0, Math.floor(despachado * 0.15))
        const createdAt = esHoy
          ? timestampEnVentana(ventanaHoy, 0.75 - (d / Math.max(1, filasDelDia - 1)) * 0.45)
          : timestampLocal(fechaDia, 15 - d, 20)
        ventas_diarias.push({
          id: uuidFijo('a005', ventaDiariaIdx++),
          vendedor_id: vendedor.id,
          pan_id: pan.id,
          cantidad_despachada: despachado,
          cantidad_devuelta: devuelto,
          fecha: fechaStr,
          created_at: createdAt
        })
      }
    }
  }

  // 5. Abonos y préstamos (coherentes con vendedor_deudas; Andrés sin deuda)
  const movimientosDeuda = [
    { diasAtras: 2, vendedorIdx: 0, tipo: 'abono', monto: 25000, nota: 'Abono directo a deuda', hora: 16 },
    { diasAtras: 4, vendedorIdx: 1, tipo: 'abono', monto: 50000, nota: 'Abono en efectivo', hora: 15 },
    { diasAtras: 7, vendedorIdx: 0, tipo: 'abono', monto: 30000, nota: 'Abono semanal en efectivo', hora: 16 },
    { diasAtras: 9, vendedorIdx: 1, tipo: 'prestamo', monto: 80000, nota: 'Adelanto por pedido de barrio', hora: 9 },
    { diasAtras: 11, vendedorIdx: 0, tipo: 'prestamo', monto: 120000, nota: 'Préstamo para arreglo de bicicleta', hora: 10 }
  ]

  const vendedor_abonos_deuda = movimientosDeuda.map((m, idx) => {
    const fechaMov = restarDias(hoy, m.diasAtras)
    const fechaStr = fechaISO(fechaMov)
    const tsMov = m.diasAtras === 0
      ? timestampEnVentana(ventanaHoy, 0.6)
      : timestampLocal(fechaMov, m.hora, 15)
    return {
      id: `abono_${fechaStr.replace(/-/g, '')}_${String(idx + 1).padStart(2, '0')}`,
      vendedor_id: vendedores[m.vendedorIdx].id,
      monto: m.monto,
      tipo: m.tipo,
      fecha: fechaStr,
      nota: m.nota,
      timestamp: tsMov,
      created_at: tsMov
    }
  })

  const saldosCalculados = Object.fromEntries(vendedores.map(v => [v.id, 0]))
  const movimientosCronologicos = [...vendedor_abonos_deuda].sort(
    (a, b) => new Date(a.timestamp) - new Date(b.timestamp)
  )
  for (const mov of movimientosCronologicos) {
    if (mov.tipo === 'prestamo') {
      saldosCalculados[mov.vendedor_id] += mov.monto
    } else {
      saldosCalculados[mov.vendedor_id] = Math.max(0, saldosCalculados[mov.vendedor_id] - mov.monto)
    }
  }

  const tsDeudas = timestampEnVentana(ventanaHoy, 1)
  const vendedor_deudas = vendedores.map(v => ({
    vendedor_id: v.id,
    saldo: saldosCalculados[v.id],
    updated_at: tsDeudas
  }))

  // 6. Claves locales que leen las pantallas
  const claves = {
    ricopan_vendedor_categorias: JSON.stringify(CATEGORIAS_VENDEDOR),
    ricopan_gasto_categorias: JSON.stringify(CATEGORIAS_GASTO)
  }

  for (const pan of PANES_DEMO) {
    claves[`ricopan_bread_meta_${pan.id}`] = JSON.stringify({
      priceStore: pan.priceStore,
      photo: pan.imagen_base64
    })
  }

  const produccionHoyMapa = {}
  for (const row of produccion_diaria) {
    if (row.fecha === fechaHoyStr) {
      produccionHoyMapa[row.pan_id] = row.cantidad
    }
  }
  claves[`ricopan_production_${fechaHoyStr}`] = JSON.stringify(produccionHoyMapa)

  claves['ricopan_production_history_cache'] = JSON.stringify(
    produccion_diaria.map(item => ({
      fecha: item.fecha,
      cantidad: item.cantidad,
      panId: item.pan_id,
      nombre: mapaPanNombre[item.pan_id] || 'Pan'
    }))
  )

  // Conteo en curso para Ventas desde la Casa (listo para facturar o seguir sumando)
  claves[`ricopan_counts_${fechaHoyStr}`] = JSON.stringify({
    [PANES_DEMO[0].id]: 4,
    [PANES_DEMO[7].id]: 2,
    [PANES_DEMO[11].id]: 1
  })

  claves['ricopan_ventas_hoy'] = JSON.stringify(
    ventas_casa
      .filter(v => v.fecha === fechaHoyStr)
      .map(v => ({
        id: v.id,
        fecha: v.fecha,
        timestamp: v.timestamp,
        tipo: v.tipo,
        items: v.items,
        unidades: v.unidades,
        total: v.total
      }))
  )

  return {
    tablas: {
      vendedores,
      panes,
      ventas_diarias,
      inventario_insumos,
      gastos,
      produccion_diaria,
      vendedor_deliveries,
      vendedor_transactions,
      vendedor_abonos_deuda,
      vendedor_deudas,
      ventas_casa
    },
    claves
  }
}
