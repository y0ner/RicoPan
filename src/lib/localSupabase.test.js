import { describe, it, expect, vi } from 'vitest'
import { crearClienteLocal } from './localSupabase'
// Semilla mínima y fija solo para estas pruebas: el cliente no debe depender
// de los datos de la demostración (src/demo/semilla.js), que cambian.
const fechaISO = (d) => {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const dia = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${dia}`
}

function crearSemilla(hoy = new Date()) {
  const vendedor = { id: '00000000-0000-4000-8000-000000000001', nombre: 'Vendedor de prueba', created_at: hoy.toISOString(), draft: null, draft_saved_at: null }
  const pan = { id: '00000000-0000-4000-8000-000000000101', nombre: 'Pan de prueba', precio_unitario: 1600, imagen_base64: null, created_at: hoy.toISOString() }
  return {
    tablas: {
      vendedores: [vendedor],
      panes: [pan],
      ventas_diarias: [],
      inventario_insumos: [],
      gastos: [],
      produccion_diaria: [{ id: '00000000-0000-4000-8000-000000000201', pan_id: pan.id, cantidad: 10, fecha: fechaISO(hoy) }],
      vendedor_deliveries: [],
      vendedor_transactions: [],
      vendedor_abonos_deuda: [],
      vendedor_deudas: [],
      ventas_casa: []
    },
    claves: {
      [`ricopan_bread_meta_${pan.id}`]: JSON.stringify({ priceStore: 2000, photo: null })
    }
  }
}


const FECHA_FIJA = new Date(2026, 11, 3, 9, 30, 0)
const FECHA_HOY_STR = '2026-12-03'

function crearAlmacenMemoria(inicial = {}) {
  const datos = new Map(Object.entries(inicial))
  return {
    get length() {
      return datos.size
    },
    key(indice) {
      return Array.from(datos.keys())[indice] ?? null
    },
    getItem(clave) {
      return datos.has(clave) ? datos.get(clave) : null
    },
    setItem(clave, valor) {
      datos.set(clave, String(valor))
    },
    removeItem(clave) {
      datos.delete(clave)
    }
  }
}

function crearClientePrueba({ almacen = crearAlmacenMemoria(), ahora = () => new Date(FECHA_FIJA.getTime()) } = {}) {
  const cliente = crearClienteLocal({
    almacen,
    semilla: crearSemilla,
    ahora
  })
  return { cliente, almacen }
}

describe('localSupabase · crearClienteLocal', () => {
  it('expone modo local y siembra en ricopan_db_v1 con las claves de la semilla solo la primera vez', async () => {
    const almacen = crearAlmacenMemoria()
    const semillaEspia = vi.fn((hoy) => crearSemilla(hoy))

    const primerCliente = crearClienteLocal({
      almacen,
      semilla: semillaEspia,
      ahora: () => new Date(FECHA_FIJA.getTime())
    })

    expect(primerCliente.modo).toBe('local')
    expect(semillaEspia).toHaveBeenCalledTimes(1)

    const guardado = JSON.parse(almacen.getItem('ricopan_db_v1'))
    expect(guardado.version).toBe(1)
    expect(guardado.tablas.vendedores).toHaveLength(1)
    expect(guardado.tablas.panes).toHaveLength(1)
    expect(guardado.tablas.produccion_diaria[0].fecha).toBe(FECHA_HOY_STR)

    const panId = guardado.tablas.panes[0].id
    const metaGuardada = JSON.parse(almacen.getItem(`ricopan_bread_meta_${panId}`))
    expect(metaGuardada).toEqual({ priceStore: 2000, photo: null })

    const { error } = await primerCliente
      .from('panes')
      .insert([{ nombre: 'Pan de bono', precio_unitario: 1800 }])
    expect(error).toBeNull()

    const segundoCliente = crearClienteLocal({
      almacen,
      semilla: semillaEspia,
      ahora: () => new Date(FECHA_FIJA.getTime())
    })

    expect(semillaEspia).toHaveBeenCalledTimes(1)
    const { data: panes } = await segundoCliente.from('panes').select('*').order('nombre')
    expect(panes.map((p) => p.nombre)).toEqual(['Pan de bono', 'Pan de prueba'])
  })

  it('soporta select con * y con lista de columnas ignorando espacios y saltos de línea', async () => {
    const { cliente } = crearClientePrueba()

    const resTodos = await cliente.from('panes').select('*')
    expect(resTodos.error).toBeNull()
    expect(resTodos.data[0]).toHaveProperty('id')
    expect(resTodos.data[0]).toHaveProperty('nombre', 'Pan de prueba')
    expect(resTodos.data[0]).toHaveProperty('precio_unitario', 1600)
    expect(resTodos.data[0]).toHaveProperty('created_at')

    const resCols = await cliente.from('panes').select(`
      id,
      nombre
    `)
    expect(resCols.error).toBeNull()
    expect(resCols.data).toEqual([
      { id: '00000000-0000-4000-8000-000000000101', nombre: 'Pan de prueba' }
    ])
  })

  it('soporta estilo .then(({ data, error }) => ...) y ejecuta la consulta una sola vez', async () => {
    const { cliente } = crearClientePrueba()

    const consulta = cliente
      .from('vendedores')
      .insert([{ nombre: 'Vendedor único' }])
      .select('id, nombre')

    const primero = await new Promise((resolve) => {
      consulta.then(({ data, error }) => resolve({ data, error }))
    })
    const segundo = await consulta

    expect(primero.error).toBeNull()
    expect(primero.data).toHaveLength(1)
    expect(segundo).toEqual(primero)

    const { data: todos } = await cliente.from('vendedores').select('nombre')
    expect(todos.filter((v) => v.nombre === 'Vendedor único')).toHaveLength(1)
  })

  it('ordena ascendente por defecto, descendente y por múltiples columnas', async () => {
    const { cliente } = crearClientePrueba()

    await cliente.from('gastos').insert([
      { proveedor: 'Gas', monto: 50, fecha: '2026-12-02' },
      { proveedor: 'Harina', monto: 100, fecha: '2026-12-03' },
      { proveedor: 'Azúcar', monto: 80, fecha: '2026-12-03' }
    ])

    const asc = await cliente.from('gastos').select('proveedor').order('proveedor')
    expect(asc.data.map((g) => g.proveedor)).toEqual(['Azúcar', 'Gas', 'Harina'])

    const multi = await cliente
      .from('gastos')
      .select('proveedor, fecha')
      .order('fecha', { ascending: false })
      .order('proveedor', { ascending: true })

    expect(multi.data).toEqual([
      { proveedor: 'Azúcar', fecha: '2026-12-03' },
      { proveedor: 'Harina', fecha: '2026-12-03' },
      { proveedor: 'Gas', fecha: '2026-12-02' }
    ])
  })

  it('filtra con eq, neq, gt, gte, lt, lte e in y aplica limit', async () => {
    const { cliente } = crearClientePrueba()

    await cliente.from('gastos').insert([
      { proveedor: 'Harina', monto: 100, estado: 'Pendiente', fecha: '2026-12-01' },
      { proveedor: 'Mantequilla', monto: 200, estado: 'Pagado', fecha: '2026-12-02' },
      { proveedor: 'Huevos', monto: 300, estado: 'Pendiente', fecha: '2026-12-03' },
      { proveedor: 'Azúcar', monto: 400, estado: 'Pagado', fecha: '2026-12-03' }
    ])

    const resEqNeq = await cliente
      .from('gastos')
      .select('proveedor')
      .eq('estado', 'Pendiente')
      .neq('proveedor', 'Harina')
    expect(resEqNeq.data.map((r) => r.proveedor)).toEqual(['Huevos'])

    const resRango = await cliente
      .from('gastos')
      .select('monto')
      .gt('monto', 100)
      .lte('monto', 300)
      .order('monto')
    expect(resRango.data.map((r) => r.monto)).toEqual([200, 300])

    const resGteLt = await cliente
      .from('gastos')
      .select('monto')
      .gte('monto', 200)
      .lt('monto', 400)
      .order('monto', { ascending: false })
    expect(resGteLt.data.map((r) => r.monto)).toEqual([300, 200])

    const resInLimit = await cliente
      .from('gastos')
      .select('proveedor')
      .in('proveedor', ['Harina', 'Huevos', 'Azúcar'])
      .order('monto', { ascending: false })
      .limit(2)
    expect(resInLimit.data.map((r) => r.proveedor)).toEqual(['Azúcar', 'Huevos'])
  })

  it('resuelve relación embebida panes ( nombre ) con saltos de línea y null si no existe', async () => {
    const { cliente } = crearClientePrueba()

    await cliente.from('produccion_diaria').insert([
      { pan_id: '00000000-0000-4000-8000-999999999999', cantidad: 5, fecha: '2026-12-01' }
    ])

    const { data, error } = await cliente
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

    expect(error).toBeNull()
    expect(data).toEqual([
      {
        cantidad: 10,
        fecha: FECHA_HOY_STR,
        pan_id: '00000000-0000-4000-8000-000000000101',
        panes: { nombre: 'Pan de prueba' }
      },
      {
        cantidad: 5,
        fecha: '2026-12-01',
        pan_id: '00000000-0000-4000-8000-999999999999',
        panes: null
      }
    ])
  })

  it('resuelve múltiples relaciones embebidas en ventas_diarias', async () => {
    const { cliente } = crearClientePrueba()

    await cliente.from('ventas_diarias').insert([{
      vendedor_id: '00000000-0000-4000-8000-000000000001',
      pan_id: '00000000-0000-4000-8000-000000000101',
      cantidad_despachada: 20,
      cantidad_devuelta: 3
    }])

    const { data, error } = await cliente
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

    expect(error).toBeNull()
    expect(data).toHaveLength(1)
    expect(data[0].fecha).toBe(FECHA_HOY_STR)
    expect(data[0].vendedores).toEqual({
      id: '00000000-0000-4000-8000-000000000001',
      nombre: 'Vendedor de prueba'
    })
    expect(data[0].panes).toEqual({
      id: '00000000-0000-4000-8000-000000000101',
      nombre: 'Pan de prueba',
      precio_unitario: 1600
    })
  })

  it('insert completa valores por defecto con la fecha fija y retorna null sin .select()', async () => {
    const { cliente } = crearClientePrueba()

    const sinSelect = await cliente
      .from('gastos')
      .insert({ proveedor: 'Levadura', monto: 25000 })

    expect(sinSelect).toEqual({ data: null, error: null })

    const conSelect = await cliente
      .from('vendedores')
      .insert([{ nombre: 'Vendedor nuevo' }])
      .select()

    expect(conSelect.error).toBeNull()
    expect(conSelect.data).toHaveLength(1)
    expect(conSelect.data[0].id).toMatch(/^[0-9a-f-]{36}$/i)
    expect(conSelect.data[0].created_at).toBe(FECHA_FIJA.toISOString())
    expect(conSelect.data[0].draft).toBeNull()

    const { data: gastos } = await cliente.from('gastos').select('*')
    expect(gastos).toHaveLength(1)
    expect(gastos[0].id).toMatch(/^[0-9a-f-]{36}$/i)
    expect(gastos[0].fecha).toBe(FECHA_HOY_STR)
    expect(gastos[0].estado).toBe('Pendiente')
    expect(gastos[0].created_at).toBe(FECHA_FIJA.toISOString())

    const resProd = await cliente
      .from('produccion_diaria')
      .insert([{ pan_id: '00000000-0000-4000-8000-000000000101', cantidad: 12 }])
      .select()
    expect(resProd.data[0].fecha).toBe(FECHA_HOY_STR)
    expect(resProd.data[0].created_at).toBeUndefined()
  })

  it('insert devuelve error 23505 cuando la clave primaria está duplicada', async () => {
    const { cliente } = crearClientePrueba()

    const { data, error } = await cliente
      .from('panes')
      .insert([{
        id: '00000000-0000-4000-8000-000000000101',
        nombre: 'Duplicado',
        precio_unitario: 1500
      }])

    expect(data).toBeNull()
    expect(error).toMatchObject({ code: '23505' })
    expect(error.message).toBeTruthy()

    const loteDup = await cliente
      .from('ventas_casa')
      .insert([
        { id: 'vc_1', fecha: FECHA_HOY_STR, tipo: 'tienda' },
        { id: 'vc_1', fecha: FECHA_HOY_STR, tipo: 'tienda' }
      ])
    expect(loteDup.data).toBeNull()
    expect(loteDup.error).toMatchObject({ code: '23505' })
  })

  it('upsert por id inserta si no existe y mezcla campos si existe', async () => {
    const { cliente } = crearClientePrueba()

    const primero = await cliente
      .from('ventas_casa')
      .upsert({
        id: 'vc_10',
        fecha: FECHA_HOY_STR,
        tipo: 'tienda',
        unidades: 4,
        total: 8000
      })
      .select()

    expect(primero.error).toBeNull()
    expect(primero.data[0].items).toEqual([])
    expect(primero.data[0].timestamp).toBe(FECHA_FIJA.toISOString())

    const segundo = await cliente
      .from('ventas_casa')
      .upsert({
        id: 'vc_10',
        total: 9500
      })
      .select()

    expect(segundo.error).toBeNull()
    expect(segundo.data[0]).toMatchObject({
      id: 'vc_10',
      fecha: FECHA_HOY_STR,
      tipo: 'tienda',
      unidades: 4,
      total: 9500
    })
  })

  it('upsert en vendedor_deudas usa onConflict vendedor_id', async () => {
    const { cliente } = crearClientePrueba()
    const vendedorId = '00000000-0000-4000-8000-000000000001'

    const ins = await cliente
      .from('vendedor_deudas')
      .upsert({ vendedor_id: vendedorId, saldo: 12000 }, { onConflict: 'vendedor_id' })
      .select()

    expect(ins.error).toBeNull()
    expect(ins.data[0]).toMatchObject({
      vendedor_id: vendedorId,
      saldo: 12000,
      updated_at: FECHA_FIJA.toISOString()
    })

    const upd = await cliente
      .from('vendedor_deudas')
      .upsert({ vendedor_id: vendedorId, saldo: 5000 }, { onConflict: 'vendedor_id' })
      .select()

    expect(upd.error).toBeNull()
    expect(upd.data[0].saldo).toBe(5000)

    const { data: todas } = await cliente.from('vendedor_deudas').select('*')
    expect(todas).toHaveLength(1)
  })

  it('update filtrado modifica solo las filas que coinciden', async () => {
    const { cliente } = crearClientePrueba()

    await cliente.from('gastos').insert([
      { id: '00000000-0000-4000-8000-000000000301', proveedor: 'Harina', monto: 500, estado: 'Pendiente' },
      { id: '00000000-0000-4000-8000-000000000302', proveedor: 'Sal', monto: 50, estado: 'Pendiente' }
    ])

    const { data, error } = await cliente
      .from('gastos')
      .update({ estado: 'Pagado' })
      .eq('id', '00000000-0000-4000-8000-000000000301')
      .select()

    expect(error).toBeNull()
    expect(data).toHaveLength(1)
    expect(data[0].estado).toBe('Pagado')

    const { data: gastos } = await cliente.from('gastos').select('id, estado').order('id')
    expect(gastos).toEqual([
      { id: '00000000-0000-4000-8000-000000000301', estado: 'Pagado' },
      { id: '00000000-0000-4000-8000-000000000302', estado: 'Pendiente' }
    ])
  })

  it('delete filtrado elimina solo las filas que cumplen el filtro', async () => {
    const { cliente } = crearClientePrueba()

    await cliente.from('gastos').insert([
      { id: '00000000-0000-4000-8000-000000000301', proveedor: 'Harina', monto: 500 },
      { id: '00000000-0000-4000-8000-000000000302', proveedor: 'Sal', monto: 50 }
    ])

    const resBorrado = await cliente
      .from('gastos')
      .delete()
      .gte('monto', 100)
      .select('id')

    expect(resBorrado.error).toBeNull()
    expect(resBorrado.data).toEqual([{ id: '00000000-0000-4000-8000-000000000301' }])

    const { data: restantes } = await cliente.from('gastos').select('proveedor')
    expect(restantes).toEqual([{ proveedor: 'Sal' }])
  })

  it('borrar un vendedor elimina en cascada sus filas dependientes y conserva las de otros', async () => {
    const { cliente } = crearClientePrueba()
    const vendedor1 = '00000000-0000-4000-8000-000000000001'
    const pan1 = '00000000-0000-4000-8000-000000000101'

    const { data: [vendedor2] } = await cliente
      .from('vendedores')
      .insert([{ nombre: 'Otro vendedor' }])
      .select()

    await cliente.from('ventas_diarias').insert([
      { vendedor_id: vendedor1, pan_id: pan1, cantidad_despachada: 5 },
      { vendedor_id: vendedor2.id, pan_id: pan1, cantidad_despachada: 8 }
    ])
    await cliente.from('vendedor_deliveries').insert([
      { id: 'del_1', vendedor_id: vendedor1, fecha: FECHA_HOY_STR },
      { id: 'del_2', vendedor_id: vendedor2.id, fecha: FECHA_HOY_STR }
    ])
    await cliente.from('vendedor_transactions').insert([
      { id: 'tx_1', vendedor_id: vendedor1, fecha: FECHA_HOY_STR },
      { id: 'tx_2', vendedor_id: vendedor2.id, fecha: FECHA_HOY_STR }
    ])
    await cliente.from('vendedor_abonos_deuda').insert([
      { id: 'ab_1', vendedor_id: vendedor1, monto: 1000, tipo: 'abono', fecha: FECHA_HOY_STR },
      { id: 'ab_2', vendedor_id: vendedor2.id, monto: 2000, tipo: 'abono', fecha: FECHA_HOY_STR }
    ])
    await cliente.from('vendedor_deudas').upsert([
      { vendedor_id: vendedor1, saldo: 3000 },
      { vendedor_id: vendedor2.id, saldo: 4000 }
    ])

    const { error } = await cliente.from('vendedores').delete().eq('id', vendedor1)
    expect(error).toBeNull()

    expect((await cliente.from('ventas_diarias').select('vendedor_id')).data).toEqual([{ vendedor_id: vendedor2.id }])
    expect((await cliente.from('vendedor_deliveries').select('id')).data).toEqual([{ id: 'del_2' }])
    expect((await cliente.from('vendedor_transactions').select('id')).data).toEqual([{ id: 'tx_2' }])
    expect((await cliente.from('vendedor_abonos_deuda').select('id')).data).toEqual([{ id: 'ab_2' }])
    expect((await cliente.from('vendedor_deudas').select('vendedor_id')).data).toEqual([{ vendedor_id: vendedor2.id }])
  })

  it('borrar un pan elimina en cascada su producción y ventas diarias y conserva las de otros panes', async () => {
    const { cliente } = crearClientePrueba()
    const pan1 = '00000000-0000-4000-8000-000000000101'
    const vendedor1 = '00000000-0000-4000-8000-000000000001'

    const { data: [pan2] } = await cliente
      .from('panes')
      .insert([{ nombre: 'Pan segundo', precio_unitario: 2000 }])
      .select()

    await cliente.from('produccion_diaria').insert([
      { pan_id: pan2.id, cantidad: 15, fecha: FECHA_HOY_STR }
    ])
    await cliente.from('ventas_diarias').insert([
      { vendedor_id: vendedor1, pan_id: pan1, cantidad_despachada: 4 },
      { vendedor_id: vendedor1, pan_id: pan2.id, cantidad_despachada: 6 }
    ])

    const { error } = await cliente.from('panes').delete().eq('id', pan1)
    expect(error).toBeNull()

    expect((await cliente.from('produccion_diaria').select('pan_id')).data).toEqual([{ pan_id: pan2.id }])
    expect((await cliente.from('ventas_diarias').select('pan_id')).data).toEqual([{ pan_id: pan2.id }])
  })

  it('devuelve error 42P01 para una tabla inexistente y nunca lanza excepciones', async () => {
    const { cliente } = crearClientePrueba()

    const inexistente = await cliente.from('tabla_inventada').select('*')
    expect(inexistente.data).toBeNull()
    expect(inexistente.error).toMatchObject({ code: '42P01' })

    const prototipo = await cliente.from('toString').select('*')
    expect(prototipo.data).toBeNull()
    expect(prototipo.error).toMatchObject({ code: '42P01' })

    const sinPk = await cliente.from('ventas_casa').insert([{ fecha: FECHA_HOY_STR, tipo: 'tienda' }])
    expect(sinPk.data).toBeNull()
    expect(sinPk.error).toMatchObject({ code: '23502' })
  })

  it('recupera si el JSON almacenado en ricopan_db_v1 está dañado sin lanzar', async () => {
    const almacen = crearAlmacenMemoria({ ricopan_db_v1: '{json-roto' })
    const espiaWarn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    try {
      const cliente = crearClienteLocal({
        almacen,
        semilla: crearSemilla,
        ahora: () => new Date(FECHA_FIJA.getTime())
      })

      const { data, error } = await cliente.from('vendedores').select('nombre')
      expect(error).toBeNull()
      expect(data).toEqual([{ nombre: 'Vendedor de prueba' }])
      expect(espiaWarn).toHaveBeenCalledTimes(1)
    } finally {
      espiaWarn.mockRestore()
    }
  })

  it('auth entrega la sesión demo fija y no invoca callback en onAuthStateChange', async () => {
    const { cliente } = crearClientePrueba()

    const sesionRes = await cliente.auth.getSession()
    expect(sesionRes).toEqual({
      data: { session: { user: { id: 'demo-local', email: 'demo@ricopan.app' } } },
      error: null
    })

    const listener = vi.fn()
    const subRes = cliente.auth.onAuthStateChange(listener)
    expect(listener).not.toHaveBeenCalled()
    expect(typeof subRes.data.subscription.unsubscribe).toBe('function')
    expect(() => subRes.data.subscription.unsubscribe()).not.toThrow()

    const loginRes = await cliente.auth.signInWithPassword({ email: 'usuario@ejemplo.com', password: '123' })
    expect(loginRes.data.session).toEqual({ user: { id: 'demo-local', email: 'demo@ricopan.app' } })
    expect(loginRes.error).toBeNull()

    expect(await cliente.auth.signOut()).toEqual({ error: null })
    expect(await cliente.auth.resetPasswordForEmail('usuario@ejemplo.com')).toEqual({ error: null })
  })

  it('channel().on().subscribe() y removeChannel() funcionan sin fallar', () => {
    const { cliente } = crearClientePrueba()

    const canal = cliente.channel('vendedores-draft-sync')
    const encadenado = canal.on('postgres_changes', { event: 'UPDATE' }, () => {})
    expect(encadenado).toBe(canal)

    const suscrito = encadenado.subscribe()
    expect(suscrito).toBe(canal)
    expect(cliente.removeChannel(canal)).toBe('ok')
  })

  it('reiniciarDemo() borra solo las claves ricopan_* y vuelve a sembrar', async () => {
    const almacen = crearAlmacenMemoria({
      otra_configuracion: 'conservar',
      preferencia_tema: 'claro'
    })
    const { cliente } = crearClientePrueba({ almacen })

    almacen.setItem('ricopan_counts_2026-12-03', '{"pan":5}')
    almacen.setItem('ricopan_bread_meta_temporal', '{"priceStore":999}')
    await cliente.from('vendedores').insert([{ nombre: 'Temporal' }])
    await cliente.from('panes').delete().eq('id', '00000000-0000-4000-8000-000000000101')

    cliente.reiniciarDemo()

    expect(almacen.getItem('otra_configuracion')).toBe('conservar')
    expect(almacen.getItem('preferencia_tema')).toBe('claro')
    expect(almacen.getItem('ricopan_counts_2026-12-03')).toBeNull()
    expect(almacen.getItem('ricopan_bread_meta_temporal')).toBeNull()

    const { data: vendedores } = await cliente.from('vendedores').select('nombre')
    const { data: panes } = await cliente.from('panes').select('nombre')
    expect(vendedores).toEqual([{ nombre: 'Vendedor de prueba' }])
    expect(panes).toEqual([{ nombre: 'Pan de prueba' }])
    expect(almacen.getItem('ricopan_bread_meta_00000000-0000-4000-8000-000000000101')).toBeTruthy()
  })

  it('las lecturas y retornos de .select() devuelven copias independientes de lo guardado', async () => {
    const { cliente } = crearClientePrueba()

    await cliente.from('vendedor_transactions').insert([{
      id: 'tx_copia',
      vendedor_id: '00000000-0000-4000-8000-000000000001',
      fecha: FECHA_HOY_STR,
      entregas: { 1600: 5 },
      devoluciones: { 1600: 1 }
    }])

    const { data: primeraLectura } = await cliente.from('vendedor_transactions').select('*')
    primeraLectura[0].entregas['1600'] = 999
    primeraLectura[0].fecha = '1999-01-01'

    const { data: segundaLectura } = await cliente.from('vendedor_transactions').select('*')
    expect(segundaLectura[0].entregas['1600']).toBe(5)
    expect(segundaLectura[0].fecha).toBe(FECHA_HOY_STR)

    const { data: sesion1 } = await cliente.auth.getSession()
    sesion1.session.user.email = 'otro@ejemplo.com'
    const { data: sesion2 } = await cliente.auth.getSession()
    expect(sesion2.session.user.email).toBe('demo@ricopan.app')
  })

  it('insert().select() devuelve copias independientes de lo guardado', async () => {
    const { cliente } = crearClientePrueba()

    const { data: insertados } = await cliente
      .from('ventas_casa')
      .insert([{
        id: 'vc_copia',
        fecha: FECHA_HOY_STR,
        tipo: 'vendedor',
        items: [{ nombre: 'Pan de prueba', qty: 2 }]
      }])
      .select()

    insertados[0].items[0].qty = 999

    const { data: leidos } = await cliente.from('ventas_casa').select('*').eq('id', 'vc_copia')
    expect(leidos[0].items[0].qty).toBe(2)
  })

  it('limit(0) devuelve un arreglo vacío sin error', async () => {
    const { cliente } = crearClientePrueba()

    const { data, error } = await cliente.from('panes').select('*').limit(0)
    expect(error).toBeNull()
    expect(data).toEqual([])
  })

  it('eq y neq comparan valores null correctamente', async () => {
    const { cliente } = crearClientePrueba()

    await cliente.from('gastos').insert([
      { proveedor: 'Sin nota', monto: 100 },
      { proveedor: 'Con nota', descripcion: 'Detalle', monto: 200 }
    ])

    const soloNull = await cliente.from('gastos').select('proveedor').eq('descripcion', null)
    expect(soloNull.data.map((g) => g.proveedor)).toEqual(['Sin nota'])

    const noNull = await cliente.from('gastos').select('proveedor').neq('descripcion', null)
    expect(noNull.data.map((g) => g.proveedor)).toEqual(['Con nota'])
  })

  it('insert aplica valores por defecto en inventario_insumos, vendedor_deliveries y vendedor_abonos_deuda', async () => {
    const { cliente } = crearClientePrueba()
    const vendedorId = '00000000-0000-4000-8000-000000000001'

    const insumo = await cliente
      .from('inventario_insumos')
      .insert([{ nombre: 'Harina', unidad: 'kg' }])
      .select()
    expect(insumo.data[0]).toMatchObject({
      nombre: 'Harina',
      unidad: 'kg',
      stock: 0,
      stock_minimo: 0,
      created_at: FECHA_FIJA.toISOString()
    })

    const entrega = await cliente
      .from('vendedor_deliveries')
      .insert([{ id: 'del_def', vendedor_id: vendedorId, fecha: FECHA_HOY_STR }])
      .select()
    expect(entrega.data[0]).toMatchObject({
      id: 'del_def',
      deliver_quantities: {},
      timestamp: FECHA_FIJA.toISOString(),
      created_at: FECHA_FIJA.toISOString()
    })

    const abono = await cliente
      .from('vendedor_abonos_deuda')
      .insert([{ id: 'ab_def', vendedor_id: vendedorId, monto: 5000, tipo: 'abono', fecha: FECHA_HOY_STR }])
      .select()
    expect(abono.data[0]).toMatchObject({
      id: 'ab_def',
      nota: null,
      timestamp: FECHA_FIJA.toISOString(),
      created_at: FECHA_FIJA.toISOString()
    })
  })

  it('devuelve error 42601 si se resuelve from(tabla) sin operación', async () => {
    const { cliente } = crearClientePrueba()

    const { data, error } = await cliente.from('panes')
    expect(data).toBeNull()
    expect(error).toMatchObject({ code: '42601' })
  })
})
