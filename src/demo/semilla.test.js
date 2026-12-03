import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import { crearSemilla, PANES_DEMO } from './semilla.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const RAIZ_REPO = path.resolve(__dirname, '../..')
const FECHA_FIJA = new Date(2026, 11, 3, 12, 0, 0) // 2026-12-03 hora local

const fechaLocalEsperada = (d) => {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const dia = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${dia}`
}

const REGEX_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

const recolectarTextos = (valor, salida = []) => {
  if (typeof valor === 'string') {
    salida.push(valor)
  } else if (Array.isArray(valor)) {
    for (const item of valor) recolectarTextos(item, salida)
  } else if (valor && typeof valor === 'object') {
    for (const v of Object.values(valor)) recolectarTextos(v, salida)
  }
  return salida
}

describe('crearSemilla', () => {
  const semilla = crearSemilla(FECHA_FIJA)
  const hoyStr = fechaLocalEsperada(FECHA_FIJA)
  const fechasValidas = new Set(
    Array.from({ length: 14 }, (_, i) => {
      const d = new Date(
        FECHA_FIJA.getFullYear(),
        FECHA_FIJA.getMonth(),
        FECHA_FIJA.getDate() - i
      )
      return fechaLocalEsperada(d)
    })
  )

  it('es determinista para la misma fecha', () => {
    const primera = crearSemilla(new Date(2026, 11, 3, 9, 15, 0))
    const segunda = crearSemilla(new Date(2026, 11, 3, 9, 15, 0))
    expect(primera).toEqual(segunda)
  })

  it('usa la fecha local incluso cerca de medianoche', () => {
    const nocheLocal = new Date(2026, 11, 3, 23, 45, 0)
    const res = crearSemilla(nocheLocal)
    expect(res.claves['ricopan_counts_2026-12-03']).toBeDefined()
    expect(res.claves['ricopan_production_2026-12-03']).toBeDefined()
    expect(res.tablas.ventas_casa.some(v => v.fecha === '2026-12-03')).toBe(true)
  })

  it('siembra 14 panes y 3 vendedores genéricos sin borrador activo', () => {
    const { panes, vendedores } = semilla.tablas

    expect(PANES_DEMO).toHaveLength(14)
    expect(panes).toHaveLength(14)
    expect(panes.map(p => p.id)).toEqual(PANES_DEMO.map(p => p.id))
    for (const pan of panes) {
      expect(pan.id).toMatch(REGEX_UUID)
      expect(pan.precio_unitario).toBeGreaterThan(0)
      expect(pan.imagen_base64).toMatch(/^\/img\/panes\/.+\.jpg$/)
    }

    expect(vendedores).toHaveLength(3)
    expect(vendedores.map(v => v.nombre)).toEqual(['Carlos', 'Luz Marina', 'Andrés'])
    for (const v of vendedores) {
      expect(v.id).toMatch(REGEX_UUID)
      expect(v.draft).toBeNull()
      expect(v.draft_saved_at).toBeNull()
    }
  })

  it('cada foto de pan existe en public/img/panes/', () => {
    for (const pan of PANES_DEMO) {
      const rutaRelativa = pan.imagen_base64.replace(/^\//, '')
      const rutaDisco = path.join(RAIZ_REPO, 'public', rutaRelativa)
      expect(fs.existsSync(rutaDisco)).toBe(true)
      expect(pan.imagen_base64).toBe(`/img/panes/${pan.foto}`)
    }
  })

  it('mantiene todas las fechas dentro de los últimos 14 días e incluye datos de hoy', () => {
    const {
      ventas_casa,
      produccion_diaria,
      vendedor_deliveries,
      vendedor_transactions,
      vendedor_abonos_deuda,
      ventas_diarias,
      gastos
    } = semilla.tablas

    for (const fila of [
      ...ventas_casa,
      ...produccion_diaria,
      ...vendedor_deliveries,
      ...vendedor_transactions,
      ...vendedor_abonos_deuda,
      ...ventas_diarias,
      ...gastos
    ]) {
      expect(fechasValidas.has(fila.fecha)).toBe(true)
    }

    expect(ventas_casa.some(v => v.fecha === hoyStr)).toBe(true)
    expect(produccion_diaria.some(p => p.fecha === hoyStr)).toBe(true)
    expect(vendedor_deliveries.some(d => d.fecha === hoyStr)).toBe(true)
    expect(vendedor_transactions.some(t => t.fecha === hoyStr)).toBe(true)
  })

  it('calcula total_neto y devoluciones (0 a 20%) correctamente en planillas', () => {
    const { vendedor_transactions, vendedor_deliveries } = semilla.tablas
    expect(vendedor_transactions.length).toBeGreaterThanOrEqual(40)
    expect(vendedor_deliveries.length).toBeGreaterThanOrEqual(2)

    for (const del of vendedor_deliveries) {
      expect(del.id.startsWith('del_')).toBe(true)
      expect(Object.keys(del.deliver_quantities)).toEqual(['1600', '2000', '4000'])
    }

    for (const tx of vendedor_transactions) {
      expect(tx.id.startsWith('tx_')).toBe(true)
      expect(Object.keys(tx.entregas)).toEqual(['1600', '2000', '4000'])
      expect(Object.keys(tx.devoluciones)).toEqual(['1600', '2000', '4000'])

      let esperado = 0
      for (const cat of ['1600', '2000', '4000']) {
        const ent = tx.entregas[cat]
        const dev = tx.devoluciones[cat]
        expect(dev).toBeGreaterThanOrEqual(0)
        expect(dev).toBeLessThanOrEqual(Math.floor(ent * 0.2))
        esperado += Math.max(0, ent - dev) * Number(cat)
      }
      expect(tx.total_neto).toBe(esperado)
    }
  })

  it('cuadra unidades y total de cada factura en ventas_casa (2 a 5 por día)', () => {
    const { ventas_casa } = semilla.tablas
    const conteoPorDia = new Map()
    const tipos = new Set()

    for (const venta of ventas_casa) {
      expect(venta.id.startsWith('venta_')).toBe(true)
      expect(['tienda', 'vendedor']).toContain(venta.tipo)
      tipos.add(venta.tipo)
      conteoPorDia.set(venta.fecha, (conteoPorDia.get(venta.fecha) || 0) + 1)

      let unidades = 0
      let total = 0
      for (const item of venta.items) {
        expect(item.id).toBeTruthy()
        expect(item.nombre).toBeTruthy()
        expect(item.qty).toBeGreaterThan(0)
        expect(item.precio).toBeGreaterThan(0)
        expect(item.photo).toMatch(/^\/img\/panes\/.+\.jpg$/)
        unidades += item.qty
        total += item.precio * item.qty
      }
      expect(venta.unidades).toBe(unidades)
      expect(venta.total).toBe(total)
    }

    expect(tipos.has('tienda')).toBe(true)
    expect(tipos.has('vendedor')).toBe(true)
    expect(conteoPorDia.size).toBe(14)
    for (const cantidad of conteoPorDia.values()) {
      expect(cantidad).toBeGreaterThanOrEqual(2)
      expect(cantidad).toBeLessThanOrEqual(5)
    }
  })

  it('mantiene saldos de deuda >= 0, coherentes con préstamos menos abonos y un vendedor sin deuda', () => {
    const { vendedores, vendedor_abonos_deuda, vendedor_deudas } = semilla.tablas

    const prestamos = vendedor_abonos_deuda.filter(m => m.tipo === 'prestamo')
    const abonos = vendedor_abonos_deuda.filter(m => m.tipo === 'abono')
    expect(prestamos.length).toBeGreaterThanOrEqual(1)
    expect(abonos.length).toBeGreaterThanOrEqual(2)

    for (const mov of vendedor_abonos_deuda) {
      expect(mov.id.startsWith('abono_')).toBe(true)
      expect(['abono', 'prestamo']).toContain(mov.tipo)
      expect(mov.monto).toBeGreaterThan(0)
    }

    const saldoEsperado = Object.fromEntries(vendedores.map(v => [v.id, 0]))
    for (const mov of vendedor_abonos_deuda) {
      if (mov.tipo === 'prestamo') saldoEsperado[mov.vendedor_id] += mov.monto
      else saldoEsperado[mov.vendedor_id] -= mov.monto
    }

    expect(vendedor_deudas).toHaveLength(vendedores.length)
    let sinDeuda = 0
    for (const d of vendedor_deudas) {
      expect(d.saldo).toBeGreaterThanOrEqual(0)
      expect(d.saldo).toBe(saldoEsperado[d.vendedor_id])
      if (d.saldo === 0) sinDeuda++
    }
    expect(sinDeuda).toBeGreaterThanOrEqual(1)
  })

  it('verifica que toda clave foránea apunta a un id existente', () => {
    const {
      vendedores,
      panes,
      ventas_diarias,
      produccion_diaria,
      vendedor_deliveries,
      vendedor_transactions,
      vendedor_abonos_deuda,
      vendedor_deudas,
      ventas_casa
    } = semilla.tablas

    const idsVendedores = new Set(vendedores.map(v => v.id))
    const idsPanes = new Set(panes.map(p => p.id))

    for (const v of ventas_diarias) {
      expect(idsVendedores.has(v.vendedor_id)).toBe(true)
      expect(idsPanes.has(v.pan_id)).toBe(true)
      expect(v.cantidad_despachada).toBeGreaterThanOrEqual(v.cantidad_devuelta)
    }
    for (const p of produccion_diaria) {
      expect(idsPanes.has(p.pan_id)).toBe(true)
      expect(p.cantidad).toBeGreaterThanOrEqual(5)
      expect(p.cantidad).toBeLessThanOrEqual(60)
    }
    for (const d of vendedor_deliveries) {
      expect(idsVendedores.has(d.vendedor_id)).toBe(true)
    }
    for (const t of vendedor_transactions) {
      expect(idsVendedores.has(t.vendedor_id)).toBe(true)
    }
    for (const a of vendedor_abonos_deuda) {
      expect(idsVendedores.has(a.vendedor_id)).toBe(true)
    }
    for (const d of vendedor_deudas) {
      expect(idsVendedores.has(d.vendedor_id)).toBe(true)
    }
    for (const vc of ventas_casa) {
      for (const item of vc.items) {
        expect(idsPanes.has(item.id)).toBe(true)
      }
    }
  })

  it('siembra gastos (12 a 18, varios Pendiente) e inventario (6 a 8, dos bajo mínimo)', () => {
    const { gastos, inventario_insumos } = semilla.tablas

    expect(gastos.length).toBeGreaterThanOrEqual(12)
    expect(gastos.length).toBeLessThanOrEqual(18)
    const pendientes = gastos.filter(g => g.estado === 'Pendiente')
    expect(pendientes.length).toBeGreaterThanOrEqual(2)
    for (const g of gastos) {
      expect(g.id).toMatch(REGEX_UUID)
      expect(['Pagado', 'Pendiente']).toContain(g.estado)
      expect(g.monto).toBeGreaterThan(0)
    }

    expect(inventario_insumos.length).toBeGreaterThanOrEqual(6)
    expect(inventario_insumos.length).toBeLessThanOrEqual(8)
    const bajos = inventario_insumos.filter(i => i.stock < i.stock_minimo)
    expect(bajos).toHaveLength(2)
    for (const i of inventario_insumos) {
      expect(i.id).toMatch(REGEX_UUID)
      expect(i.unidad).toBeTruthy()
      expect(i.stock_minimo).toBeGreaterThan(0)
    }
  })

  it('refleja menos movimiento los domingos que entre semana', () => {
    const { produccion_diaria, ventas_casa, vendedor_transactions } = semilla.tablas

    const esDomingoFecha = (f) => new Date(`${f}T12:00:00`).getDay() === 0
    const promedioPorDia = (items, sumar) => {
      const porDia = new Map()
      for (const it of items) {
        porDia.set(it.fecha, (porDia.get(it.fecha) || 0) + sumar(it))
      }
      const dom = []
      const sem = []
      for (const [f, total] of porDia.entries()) {
        if (esDomingoFecha(f)) dom.push(total)
        else sem.push(total)
      }
      const prom = (arr) => arr.reduce((a, b) => a + b, 0) / arr.length
      return { domingo: prom(dom), semana: prom(sem) }
    }

    const prodProm = promedioPorDia(produccion_diaria, p => p.cantidad)
    const ventasProm = promedioPorDia(ventas_casa, v => v.unidades)
    const txProm = promedioPorDia(vendedor_transactions, t => t.total_neto)

    expect(prodProm.domingo).toBeLessThan(prodProm.semana)
    expect(ventasProm.domingo).toBeLessThan(ventasProm.semana)
    expect(txProm.domingo).toBeLessThan(txProm.semana)
  })

  it('incluye claves de localStorage válidas con JSON y metadatos de todos los panes', () => {
    const { claves, tablas } = semilla

    for (const [clave, valor] of Object.entries(claves)) {
      expect(typeof clave).toBe('string')
      expect(typeof valor).toBe('string')
      expect(() => JSON.parse(valor)).not.toThrow()
    }

    for (const pan of tablas.panes) {
      const raw = claves[`ricopan_bread_meta_${pan.id}`]
      expect(raw).toBeDefined()
      const meta = JSON.parse(raw)
      const esperado = PANES_DEMO.find(p => p.id === pan.id)
      expect(meta.priceStore).toBe(esperado.priceStore)
      expect(meta.photo).toBe(pan.imagen_base64)
    }

    expect(JSON.parse(claves.ricopan_vendedor_categorias)).toEqual([1600, 2000, 4000])
    expect(JSON.parse(claves.ricopan_gasto_categorias).length).toBeGreaterThanOrEqual(8)
    expect(Object.keys(JSON.parse(claves[`ricopan_counts_${hoyStr}`])).length).toBeGreaterThan(0)
    expect(Object.keys(JSON.parse(claves[`ricopan_production_${hoyStr}`]))).toHaveLength(14)
    expect(JSON.parse(claves.ricopan_production_history_cache).length).toBe(
      tablas.produccion_diaria.length
    )
    expect(JSON.parse(claves.ricopan_ventas_hoy).length).toBe(
      tablas.ventas_casa.filter(v => v.fecha === hoyStr).length
    )
  })

  it('no contiene correos, teléfonos de 10 dígitos ni palabras prohibidas en nombres', () => {
    const todosLosTextos = recolectarTextos(semilla)

    for (const texto of todosLosTextos) {
      expect(texto).not.toContain('@')
      const sinUuids = texto.replace(
        /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi,
        ''
      )
      expect(sinUuids).not.toMatch(/\d{10}/)
    }

    for (const pan of semilla.tablas.panes) {
      expect(pan.nombre).not.toMatch(/real|prueba/i)
    }
    for (const vendedor of semilla.tablas.vendedores) {
      expect(vendedor.nombre).not.toMatch(/real|prueba/i)
    }
  })

  it('genera timestamps ISO válidos dentro del día correspondiente', () => {
    const {
      vendedor_deliveries,
      vendedor_transactions,
      vendedor_abonos_deuda,
      ventas_casa,
      ventas_diarias,
      gastos
    } = semilla.tablas

    for (const fila of [
      ...vendedor_deliveries,
      ...vendedor_transactions,
      ...vendedor_abonos_deuda,
      ...ventas_casa
    ]) {
      const d = new Date(fila.timestamp)
      expect(Number.isNaN(d.getTime())).toBe(false)
      expect(fechaLocalEsperada(d)).toBe(fila.fecha)
    }

    for (const fila of [...ventas_diarias, ...gastos]) {
      const d = new Date(fila.created_at)
      expect(Number.isNaN(d.getTime())).toBe(false)
      expect(fechaLocalEsperada(d)).toBe(fila.fecha)
    }
  })

  it('mantiene balance positivo el día de hoy tanto entre semana como en domingo', () => {
    const calcularBalanceHoy = (fecha) => {
      const s = crearSemilla(fecha)
      const f = fechaLocalEsperada(fecha)
      const ventasCasaHoy = s.tablas.ventas_casa
        .filter(v => v.fecha === f)
        .reduce((acc, v) => acc + v.total, 0)
      const mapaPrecioPan = Object.fromEntries(
        s.tablas.panes.map(p => [p.id, p.precio_unitario])
      )
      const ventasVendedoresHoy = s.tablas.ventas_diarias
        .filter(v => v.fecha === f)
        .reduce((acc, v) => acc + (v.cantidad_despachada - v.cantidad_devuelta) * mapaPrecioPan[v.pan_id], 0)
      const gastosHoy = s.tablas.gastos
        .filter(g => g.fecha === f)
        .reduce((acc, g) => acc + g.monto, 0)
      return ventasCasaHoy + ventasVendedoresHoy - gastosHoy
    }

    expect(calcularBalanceHoy(new Date(2026, 11, 3, 12, 0, 0))).toBeGreaterThan(0)
    expect(calcularBalanceHoy(new Date(2026, 11, 6, 12, 0, 0))).toBeGreaterThan(0)
  })

  it('mantiene todas las fechas-hora de hoy <= hoy y al menos 3 ventas_casa a las 09:30 y 06:10', () => {
    const casos = [
      {
        hoy: new Date(2026, 11, 3, 9, 30, 0),
        inicioEsperado: new Date(2026, 11, 3, 6, 0, 0)
      },
      {
        hoy: new Date(2026, 11, 3, 6, 10, 0),
        inicioEsperado: new Date(2026, 11, 3, 5, 0, 0)
      }
    ]

    for (const { hoy, inicioEsperado } of casos) {
      const primera = crearSemilla(new Date(hoy.getTime()))
      const segunda = crearSemilla(new Date(hoy.getTime()))
      expect(primera).toEqual(segunda)

      const hoyLocalStr = fechaLocalEsperada(hoy)
      const limitePrevioMs = hoy.getTime() - 60_000
      const camposFechaHora = ['timestamp', 'created_at', 'updated_at']
      let marcasHoyEncontradas = 0

      for (const filas of Object.values(primera.tablas)) {
        for (const fila of filas) {
          for (const campo of camposFechaHora) {
            if (!fila[campo]) continue
            const fecha = new Date(fila[campo])
            expect(Number.isNaN(fecha.getTime())).toBe(false)
            expect(fecha.getTime()).toBeLessThanOrEqual(hoy.getTime())

            const esRegistroDeHoy = fila.fecha === hoyLocalStr || fechaLocalEsperada(fecha) === hoyLocalStr
            if (esRegistroDeHoy) {
              marcasHoyEncontradas++
              expect(fechaLocalEsperada(fecha)).toBe(hoyLocalStr)
              expect(fecha.getTime()).toBeGreaterThanOrEqual(inicioEsperado.getTime())
              expect(fecha.getTime()).toBeLessThanOrEqual(limitePrevioMs)
            }
          }
        }
      }

      expect(marcasHoyEncontradas).toBeGreaterThanOrEqual(10)

      const ventasHoy = primera.tablas.ventas_casa.filter(v => v.fecha === hoyLocalStr)
      expect(ventasHoy.length).toBeGreaterThanOrEqual(3)
      for (let i = 1; i < ventasHoy.length; i++) {
        expect(new Date(ventasHoy[i - 1].timestamp).getTime()).toBeGreaterThanOrEqual(
          new Date(ventasHoy[i].timestamp).getTime()
        )
      }

      const ventasHoyCache = JSON.parse(primera.claves.ricopan_ventas_hoy)
      expect(ventasHoyCache.length).toBeGreaterThanOrEqual(3)
      for (const venta of ventasHoyCache) {
        expect(new Date(venta.timestamp).getTime()).toBeLessThanOrEqual(limitePrevioMs)
      }
    }
  })

  it('no genera fechas futuras ni falla con poco tiempo transcurrido cerca de las 05:05 o medianoche', () => {
    for (const hoy of [new Date(2026, 11, 3, 5, 5, 0), new Date(2026, 11, 3, 0, 5, 0)]) {
      const s = crearSemilla(hoy)
      const hoyLocalStr = fechaLocalEsperada(hoy)
      const ventasHoy = s.tablas.ventas_casa.filter(v => v.fecha === hoyLocalStr)
      expect(ventasHoy.length).toBeGreaterThanOrEqual(3)

      for (const filas of Object.values(s.tablas)) {
        for (const fila of filas) {
          for (const campo of ['timestamp', 'created_at', 'updated_at']) {
            if (!fila[campo]) continue
            const d = new Date(fila[campo])
            expect(d.getTime()).toBeLessThanOrEqual(hoy.getTime())
            if (fila.fecha === hoyLocalStr) {
              expect(fechaLocalEsperada(d)).toBe(hoyLocalStr)
            }
          }
        }
      }
    }
  })
})
