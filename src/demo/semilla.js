// Datos de prueba de RicoPan (ficticios). Los usa el cliente local
// (src/lib/localSupabase.js) la primera vez que se abre la app sin Supabase.
//
// crearSemilla(hoy) devuelve:
//   tablas: { <tabla>: [filas] } con las mismas columnas que supabase/migrations
//   claves: { <clave de localStorage>: <valor ya serializado como texto> }
//           (metadatos que la app guarda solo en el dispositivo, p. ej. el
//           precio de tienda de cada pan en ricopan_bread_meta_<id>)
// Las fechas se calculan desde `hoy` para que la demo siempre tenga datos de hoy.

const fechaISO = (d) => {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const dia = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${dia}`
}

export function crearSemilla(hoy = new Date()) {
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
