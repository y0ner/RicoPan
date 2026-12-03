const CLAVE_BD = 'ricopan_db_v1'
const PREFIJO_CLAVES = 'ricopan_'

const SESION_LOCAL = {
  user: {
    id: 'demo-local',
    email: 'demo@ricopan.app'
  }
}

// Definición declarativa de las tablas permitidas, claves, valores por defecto y cascadas.
const ESQUEMA_TABLAS = {
  vendedores: {
    pk: 'id',
    uuidPk: true,
    camposFechaHora: ['created_at'],
    valoresDefecto: { draft: null, draft_saved_at: null },
    cascadas: [
      { tabla: 'ventas_diarias', fk: 'vendedor_id' },
      { tabla: 'vendedor_deliveries', fk: 'vendedor_id' },
      { tabla: 'vendedor_transactions', fk: 'vendedor_id' },
      { tabla: 'vendedor_abonos_deuda', fk: 'vendedor_id' },
      { tabla: 'vendedor_deudas', fk: 'vendedor_id' }
    ]
  },
  panes: {
    pk: 'id',
    uuidPk: true,
    camposFechaHora: ['created_at'],
    valoresDefecto: { imagen_base64: null },
    cascadas: [
      { tabla: 'ventas_diarias', fk: 'pan_id' },
      { tabla: 'produccion_diaria', fk: 'pan_id' }
    ]
  },
  ventas_diarias: {
    pk: 'id',
    uuidPk: true,
    camposFechaHora: ['created_at'],
    fechaDefecto: true,
    valoresDefecto: { cantidad_despachada: 0, cantidad_devuelta: 0 }
  },
  inventario_insumos: {
    pk: 'id',
    uuidPk: true,
    camposFechaHora: ['created_at'],
    valoresDefecto: { stock: 0, stock_minimo: 0 }
  },
  gastos: {
    pk: 'id',
    uuidPk: true,
    camposFechaHora: ['created_at'],
    fechaDefecto: true,
    valoresDefecto: { descripcion: null, estado: 'Pendiente' }
  },
  produccion_diaria: {
    pk: 'id',
    uuidPk: true,
    camposFechaHora: [],
    fechaDefecto: true,
    valoresDefecto: {}
  },
  vendedor_deliveries: {
    pk: 'id',
    uuidPk: false,
    camposFechaHora: ['timestamp', 'created_at'],
    valoresDefecto: { deliver_quantities: {} }
  },
  vendedor_transactions: {
    pk: 'id',
    uuidPk: false,
    camposFechaHora: ['timestamp', 'created_at'],
    valoresDefecto: { entregas: {}, devoluciones: {}, total_neto: 0, abono: 0 }
  },
  vendedor_abonos_deuda: {
    pk: 'id',
    uuidPk: false,
    camposFechaHora: ['timestamp', 'created_at'],
    valoresDefecto: { nota: null }
  },
  vendedor_deudas: {
    pk: 'vendedor_id',
    uuidPk: false,
    camposFechaHora: ['updated_at'],
    valoresDefecto: { saldo: 0 }
  },
  ventas_casa: {
    pk: 'id',
    uuidPk: false,
    camposFechaHora: ['timestamp', 'created_at'],
    valoresDefecto: { unidades: 0, total: 0, items: [] }
  }
}

const RELACIONES_FK = {
  produccion_diaria: {
    panes: { columnaFk: 'pan_id', tablaDestino: 'panes', columnaDestino: 'id' }
  },
  ventas_diarias: {
    panes: { columnaFk: 'pan_id', tablaDestino: 'panes', columnaDestino: 'id' },
    vendedores: { columnaFk: 'vendedor_id', tablaDestino: 'vendedores', columnaDestino: 'id' }
  },
  vendedor_deliveries: {
    vendedores: { columnaFk: 'vendedor_id', tablaDestino: 'vendedores', columnaDestino: 'id' }
  },
  vendedor_transactions: {
    vendedores: { columnaFk: 'vendedor_id', tablaDestino: 'vendedores', columnaDestino: 'id' }
  },
  vendedor_abonos_deuda: {
    vendedores: { columnaFk: 'vendedor_id', tablaDestino: 'vendedores', columnaDestino: 'id' }
  },
  vendedor_deudas: {
    vendedores: { columnaFk: 'vendedor_id', tablaDestino: 'vendedores', columnaDestino: 'id' }
  }
}

function clonar(valor) {
  if (valor === null || typeof valor !== 'object') return valor
  if (valor instanceof Date) return new Date(valor.getTime())
  if (Array.isArray(valor)) return valor.map(clonar)
  const copia = {}
  for (const [clave, item] of Object.entries(valor)) {
    copia[clave] = clonar(item)
  }
  return copia
}

function formatearFechaLocal(fecha) {
  const anio = fecha.getFullYear()
  const mes = String(fecha.getMonth() + 1).padStart(2, '0')
  const dia = String(fecha.getDate()).padStart(2, '0')
  return `${anio}-${mes}-${dia}`
}

function dividirColumnasTopLevel(texto) {
  const partes = []
  let actual = ''
  let profundidad = 0

  for (const caracter of texto) {
    if (caracter === '(') profundidad += 1
    else if (caracter === ')') profundidad = Math.max(0, profundidad - 1)

    if (caracter === ',' && profundidad === 0) {
      const limpio = actual.trim()
      if (limpio) partes.push(limpio)
      actual = ''
    } else {
      actual += caracter
    }
  }

  const ultimo = actual.trim()
  if (ultimo) partes.push(ultimo)
  return partes
}

function proyectarFila(tabla, fila, columnasTexto, tablas) {
  if (!columnasTexto || columnasTexto.trim() === '*') {
    return clonar(fila)
  }

  const tokens = dividirColumnasTopLevel(columnasTexto)
  const resultado = {}

  for (const token of tokens) {
    if (token === '*') {
      Object.assign(resultado, clonar(fila))
      continue
    }

    const matchRel = token.match(/^([a-zA-Z0-9_]+)\s*\(([\s\S]*)\)$/)
    if (matchRel) {
      const relacion = matchRel[1].trim()
      const subColumnas = matchRel[2].trim()
      const defRel = Object.hasOwn(RELACIONES_FK, tabla) && Object.hasOwn(RELACIONES_FK[tabla], relacion)
        ? RELACIONES_FK[tabla][relacion]
        : null

      if (!defRel) {
        resultado[relacion] = null
        continue
      }

      const valorFk = fila[defRel.columnaFk]
      const filasDestino = tablas[defRel.tablaDestino] || []
      const filaDestino = valorFk == null
        ? null
        : filasDestino.find((r) => r[defRel.columnaDestino] === valorFk) || null

      resultado[relacion] = filaDestino
        ? proyectarFila(defRel.tablaDestino, filaDestino, subColumnas, tablas)
        : null
      continue
    }

    resultado[token] = fila[token] !== undefined ? clonar(fila[token]) : null
  }

  return resultado
}

function evaluarFiltro(fila, filtro) {
  const valorFila = fila[filtro.columna]
  const valorObjetivo = filtro.valor

  switch (filtro.op) {
    case 'eq':
      return valorObjetivo === null
        ? valorFila == null
        : valorFila === valorObjetivo
    case 'neq':
      return valorObjetivo === null
        ? valorFila != null
        : valorFila !== valorObjetivo
    case 'gt':
      return valorFila != null && valorObjetivo != null && valorFila > valorObjetivo
    case 'gte':
      return valorFila != null && valorObjetivo != null && valorFila >= valorObjetivo
    case 'lt':
      return valorFila != null && valorObjetivo != null && valorFila < valorObjetivo
    case 'lte':
      return valorFila != null && valorObjetivo != null && valorFila <= valorObjetivo
    case 'in':
      return Array.isArray(valorObjetivo) && valorObjetivo.includes(valorFila)
    default:
      return true
  }
}

function cumpleFiltros(fila, filtros) {
  return filtros.every((filtro) => evaluarFiltro(fila, filtro))
}

function compararValoresOrden(a, b, ascending) {
  if (a == null && b == null) return 0
  if (a == null) return 1
  if (b == null) return -1
  if (a < b) return ascending ? -1 : 1
  if (a > b) return ascending ? 1 : -1
  return 0
}

function ordenarFilas(filas, ordenamientos) {
  if (ordenamientos.length === 0) return [...filas]
  return [...filas].sort((a, b) => {
    for (const { columna, ascending } of ordenamientos) {
      const cmp = compararValoresOrden(a[columna], b[columna], ascending)
      if (cmp !== 0) return cmp
    }
    return 0
  })
}

function aplicarValoresPorDefecto(tabla, fila, fechaActual) {
  const esquema = ESQUEMA_TABLAS[tabla]
  const nueva = clonar(fila)
  const isoActual = fechaActual.toISOString()

  if (esquema.uuidPk && nueva[esquema.pk] == null) {
    nueva[esquema.pk] = globalThis.crypto.randomUUID()
  }

  for (const campo of esquema.camposFechaHora) {
    if (nueva[campo] === undefined) {
      nueva[campo] = isoActual
    }
  }

  if (esquema.fechaDefecto && nueva.fecha === undefined) {
    nueva.fecha = formatearFechaLocal(fechaActual)
  }

  for (const [campo, valor] of Object.entries(esquema.valoresDefecto)) {
    if (nueva[campo] === undefined) {
      nueva[campo] = clonar(valor)
    }
  }

  return nueva
}

/**
 * Crea un cliente local compatible con el subconjunto de la API de Supabase que usa RicoPan.
 * Persiste todas las tablas en una sola clave de almacenamiento y siembra datos iniciales la primera vez.
 */
export function crearClienteLocal({ almacen, semilla, ahora = () => new Date() }) {
  function normalizarTablas(tablas) {
    const resultado = {}
    for (const tabla of Object.keys(ESQUEMA_TABLAS)) {
      resultado[tabla] = Array.isArray(tablas?.[tabla]) ? clonar(tablas[tabla]) : []
    }
    return resultado
  }

  function guardarBd(bd) {
    almacen.setItem(CLAVE_BD, JSON.stringify(bd))
  }

  function sembrar() {
    const { tablas, claves } = semilla(ahora())
    const bd = {
      version: 1,
      tablas: normalizarTablas(tablas)
    }
    guardarBd(bd)

    for (const [clave, valor] of Object.entries(claves || {})) {
      almacen.setItem(clave, valor)
    }

    return bd
  }

  function leerBd() {
    const raw = almacen.getItem(CLAVE_BD)
    if (!raw) {
      return sembrar()
    }

    try {
      const parsed = JSON.parse(raw)
      return {
        version: parsed?.version ?? 1,
        tablas: normalizarTablas(parsed?.tablas)
      }
    } catch (error) {
      // Si el JSON guardado está dañado, re-sembramos para recuperar la app sin romper.
      console.warn('Base de datos local dañada; restaurando datos iniciales:', error)
      return sembrar()
    }
  }

  function inicializarSiFalta() {
    if (!almacen.getItem(CLAVE_BD)) {
      sembrar()
    }
  }

  function formatearSalida(tabla, filas, estado, tablas) {
    const ordenadas = ordenarFilas(filas, estado.ordenamientos)
    const limitadas = estado.limite != null ? ordenadas.slice(0, estado.limite) : ordenadas
    return limitadas.map((fila) => proyectarFila(tabla, fila, estado.columnasSelect, tablas))
  }

  function ejecutarSelect(tabla, estado, bd) {
    const filasTabla = bd.tablas[tabla] || []
    const filtradas = filasTabla.filter((fila) => cumpleFiltros(fila, estado.filtros))
    return {
      data: formatearSalida(tabla, filtradas, estado, bd.tablas),
      error: null
    }
  }

  function ejecutarInsert(tabla, estado, bd) {
    const esquema = ESQUEMA_TABLAS[tabla]
    const pk = esquema.pk
    const filasTabla = bd.tablas[tabla]
    const filasEntrada = Array.isArray(estado.datos) ? estado.datos : [estado.datos]

    if (filasEntrada.length === 0) {
      return { data: estado.retornarSelect ? [] : null, error: null }
    }

    const existentes = new Set(filasTabla.map((fila) => fila[pk]))
    const vistasEnLote = new Set()
    const fechaActual = ahora()
    const preparadas = []

    for (const entrada of filasEntrada) {
      const nueva = aplicarValoresPorDefecto(tabla, entrada, fechaActual)
      const valorPk = nueva[pk]

      if (valorPk == null) {
        return {
          data: null,
          error: { message: `Falta la clave primaria "${pk}" en "${tabla}"`, code: '23502' }
        }
      }

      if (existentes.has(valorPk) || vistasEnLote.has(valorPk)) {
        return {
          data: null,
          error: { message: `Clave primaria duplicada (${pk}=${valorPk}) en "${tabla}"`, code: '23505' }
        }
      }

      vistasEnLote.add(valorPk)
      preparadas.push(nueva)
    }

    filasTabla.push(...preparadas)
    guardarBd(bd)

    return {
      data: estado.retornarSelect ? formatearSalida(tabla, preparadas, estado, bd.tablas) : null,
      error: null
    }
  }

  function ejecutarUpsert(tabla, estado, bd) {
    const esquema = ESQUEMA_TABLAS[tabla]
    const claveConflicto = estado.opcionesUpsert?.onConflict || esquema.pk
    const filasTabla = bd.tablas[tabla]
    const filasEntrada = Array.isArray(estado.datos) ? estado.datos : [estado.datos]
    const fechaActual = ahora()
    const afectadas = []

    for (const entrada of filasEntrada) {
      const valorConflicto = entrada[claveConflicto]
      const indice = valorConflicto == null
        ? -1
        : filasTabla.findIndex((fila) => fila[claveConflicto] === valorConflicto)

      if (indice >= 0) {
        const mezclada = { ...clonar(filasTabla[indice]), ...clonar(entrada) }
        filasTabla[indice] = mezclada
        afectadas.push(mezclada)
      } else {
        const nueva = aplicarValoresPorDefecto(tabla, entrada, fechaActual)
        if (nueva[esquema.pk] == null) {
          return {
            data: null,
            error: { message: `Falta la clave primaria "${esquema.pk}" en "${tabla}"`, code: '23502' }
          }
        }
        filasTabla.push(nueva)
        afectadas.push(nueva)
      }
    }

    guardarBd(bd)

    return {
      data: estado.retornarSelect ? formatearSalida(tabla, afectadas, estado, bd.tablas) : null,
      error: null
    }
  }

  function ejecutarUpdate(tabla, estado, bd) {
    const filasTabla = bd.tablas[tabla]
    const cambios = clonar(estado.datos || {})
    const actualizadas = []

    for (let i = 0; i < filasTabla.length; i += 1) {
      if (cumpleFiltros(filasTabla[i], estado.filtros)) {
        const mezclada = { ...clonar(filasTabla[i]), ...cambios }
        filasTabla[i] = mezclada
        actualizadas.push(mezclada)
      }
    }

    guardarBd(bd)

    return {
      data: estado.retornarSelect ? formatearSalida(tabla, actualizadas, estado, bd.tablas) : null,
      error: null
    }
  }

  function ejecutarDelete(tabla, estado, bd) {
    const esquema = ESQUEMA_TABLAS[tabla]
    const filasTabla = bd.tablas[tabla]
    const borradas = []
    const restantes = []

    for (const fila of filasTabla) {
      if (cumpleFiltros(fila, estado.filtros)) {
        borradas.push(fila)
      } else {
        restantes.push(fila)
      }
    }

    bd.tablas[tabla] = restantes

    if (borradas.length > 0 && esquema.cascadas) {
      const idsBorrados = new Set(borradas.map((fila) => fila[esquema.pk]))
      for (const { tabla: tablaHija, fk } of esquema.cascadas) {
        bd.tablas[tablaHija] = bd.tablas[tablaHija].filter(
          (filaHija) => !idsBorrados.has(filaHija[fk])
        )
      }
    }

    guardarBd(bd)

    return {
      data: estado.retornarSelect ? formatearSalida(tabla, borradas, estado, bd.tablas) : null,
      error: null
    }
  }

  function ejecutarConsulta(tabla, estado) {
    try {
      if (!Object.hasOwn(ESQUEMA_TABLAS, tabla)) {
        return {
          data: null,
          error: { message: `La relación "${tabla}" no existe`, code: '42P01' }
        }
      }

      const bd = leerBd()

      switch (estado.operacion) {
        case 'select':
          return ejecutarSelect(tabla, estado, bd)
        case 'insert':
          return ejecutarInsert(tabla, estado, bd)
        case 'upsert':
          return ejecutarUpsert(tabla, estado, bd)
        case 'update':
          return ejecutarUpdate(tabla, estado, bd)
        case 'delete':
          return ejecutarDelete(tabla, estado, bd)
        default:
          return {
            data: null,
            error: { message: 'Operación de consulta no especificada', code: '42601' }
          }
      }
    } catch (error) {
      return {
        data: null,
        error: { message: error?.message || 'Error en almacenamiento local', code: error?.code || 'LOCAL_ERROR' }
      }
    }
  }

  function crearConstructorConsulta(tabla) {
    const estado = {
      operacion: null,
      datos: null,
      opcionesUpsert: null,
      columnasSelect: '*',
      retornarSelect: false,
      filtros: [],
      ordenamientos: [],
      limite: null
    }

    let promesaEjecucion = null

    const builder = {
      select(columnas = '*') {
        if (estado.operacion === null) {
          estado.operacion = 'select'
        }
        estado.retornarSelect = true
        estado.columnasSelect = columnas || '*'
        return builder
      },
      insert(datos) {
        estado.operacion = 'insert'
        estado.datos = datos
        return builder
      },
      upsert(datos, opciones = {}) {
        estado.operacion = 'upsert'
        estado.datos = datos
        estado.opcionesUpsert = opciones
        return builder
      },
      update(cambios) {
        estado.operacion = 'update'
        estado.datos = cambios
        return builder
      },
      delete() {
        estado.operacion = 'delete'
        return builder
      },
      eq(columna, valor) {
        estado.filtros.push({ op: 'eq', columna, valor })
        return builder
      },
      neq(columna, valor) {
        estado.filtros.push({ op: 'neq', columna, valor })
        return builder
      },
      gt(columna, valor) {
        estado.filtros.push({ op: 'gt', columna, valor })
        return builder
      },
      gte(columna, valor) {
        estado.filtros.push({ op: 'gte', columna, valor })
        return builder
      },
      lt(columna, valor) {
        estado.filtros.push({ op: 'lt', columna, valor })
        return builder
      },
      lte(columna, valor) {
        estado.filtros.push({ op: 'lte', columna, valor })
        return builder
      },
      in(columna, valores) {
        estado.filtros.push({ op: 'in', columna, valor: valores })
        return builder
      },
      order(columna, opciones = {}) {
        estado.ordenamientos.push({
          columna,
          ascending: opciones?.ascending ?? true
        })
        return builder
      },
      limit(cantidad) {
        estado.limite = cantidad
        return builder
      },
      then(resolve, reject) {
        if (!promesaEjecucion) {
          promesaEjecucion = Promise.resolve().then(() => ejecutarConsulta(tabla, estado))
        }
        return promesaEjecucion.then(resolve, reject)
      },
      catch(reject) {
        return builder.then(undefined, reject)
      }
    }

    return builder
  }

  inicializarSiFalta()

  return {
    modo: 'local',
    from(tabla) {
      return crearConstructorConsulta(tabla)
    },
    auth: {
      async getSession() {
        return { data: { session: clonar(SESION_LOCAL) }, error: null }
      },
      onAuthStateChange() {
        return { data: { subscription: { unsubscribe() {} } } }
      },
      async signInWithPassword() {
        return { data: { session: clonar(SESION_LOCAL) }, error: null }
      },
      async signOut() {
        return { error: null }
      },
      async resetPasswordForEmail() {
        return { error: null }
      }
    },
    channel() {
      const canal = {
        on() {
          return canal
        },
        subscribe() {
          return canal
        }
      }
      return canal
    },
    removeChannel() {
      return 'ok'
    },
    reiniciarDemo() {
      const clavesABorrar = []
      for (let i = 0; i < almacen.length; i += 1) {
        const clave = almacen.key(i)
        if (clave && clave.startsWith(PREFIJO_CLAVES)) {
          clavesABorrar.push(clave)
        }
      }
      for (const clave of clavesABorrar) {
        almacen.removeItem(clave)
      }
      sembrar()
    }
  }
}
