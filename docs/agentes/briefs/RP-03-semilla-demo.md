# Brief RP-03 · Panadería de prueba: semilla con datos ficticios y fotos reales

- **Rama:** `feat/semilla-demo` · **Worktree:** `../worktrees/ricopan-feat-semilla-demo`
- **Lee primero:** `AGENTS.md` (reglas obligatorias), `src/demo/semilla.js` (formato actual,
  mínimo), `public/img/CREDITOS.md` (fotos disponibles) y `src/context/RicoPanContext.jsx`
  para entender de dónde lee cada pantalla sus datos.
- **Objetivo:** que al abrir la app por primera vez (sin Supabase) se vea una panadería de
  barrio colombiana con **dos semanas de actividad creíble**, incluido **hoy**, en todas las
  pantallas: Ventas, Ventas desde la casa, Ventas de hoy, Entregar y recibir (vendedores,
  deudas y abonos), Libreta, Catálogo, Gastos y Producción.

## Contexto (por qué)

El cliente local (`src/lib/localSupabase.js`, otra rama) llama a `crearSemilla(hoy)` la primera
vez y guarda `tablas` como si fueran las tablas de Supabase; cada entrada de `claves` la escribe
tal cual en `localStorage`. El formato de `src/demo/semilla.js` **no cambia** (mismas tablas,
mismas columnas que `supabase/schema.sql` y que `fetchVendedoresYPanes`/`fetchVendorData` en
`RicoPanContext.jsx`). Hoy solo trae un pan y un vendedor de prueba.

Partes de la app guardan datos **solo en el dispositivo** (`localStorage`), no en tablas. Revisa
en `RicoPanContext.jsx` y en `src/tabs/*.jsx` qué claves leen las pantallas y siembra también
las que hagan falta para que ninguna pantalla salga vacía. Como mínimo:

- `ricopan_bread_meta_<id del pan>` → `{ priceStore, photo }` (precio de tienda y foto).
- `ricopan_vendedor_categorias` (categorías de precio de los vendedores; hoy `[1600, 2000, 4000]`).
- `ricopan_gasto_categorias`.
- Lo que lean el conteo y la producción de hoy (`ricopan_counts_<YYYY-MM-DD>`,
  `ricopan_production_<YYYY-MM-DD>`, `ricopan_production_history_cache`) y las ventas de hoy
  (`ricopan_ventas_hoy`), si esas pantallas dependen de ellas.

Las fotos están en `public/img/panes/<archivo>.jpg`; en la app se usan con la ruta absoluta
`/img/panes/<archivo>.jpg` (sirve igual en la web y en la APK). Úsala en `imagen_base64` del
pan **y** en `photo` de su `ricopan_bread_meta_*`, porque la app muestra cualquiera de las dos.

## Archivos permitidos

- `src/demo/semilla.js`
- `src/demo/semilla.test.js` (**nuevo**)

## Qué hacer

1. **Catálogo (14 panes, uno por foto)** con `id` uuid **fijos** (por ejemplo
   `00000000-0000-4000-8000-0000000001xx`), nombre, `precio_unitario` (precio para el
   vendedor) y precio de tienda (`priceStore`), en pesos colombianos:

   | Pan | Foto | Vendedor | Tienda |
   |---|---|---|---|
   | Pandebono | `pandebono.jpg` | 1600 | 2000 |
   | Almojábana | `almojabana.jpg` | 1600 | 2000 |
   | Pandeyuca | `pandeyuca.jpg` | 1600 | 2000 |
   | Pandequeso | `pandequeso.jpg` | 1600 | 2000 |
   | Mogolla | `mogolla.jpg` | 1600 | 2000 |
   | Pan de leche | `pan-de-leche.jpg` | 1600 | 2000 |
   | Roscón de bocadillo | `roscon-bocadillo.jpg` | 2000 | 2500 |
   | Croissant | `croissant.jpg` | 2000 | 2500 |
   | Pan francés | `pan-frances.jpg` | 2000 | 2500 |
   | Pan de coco | `pan-de-coco.jpg` | 2000 | 2500 |
   | Croissant de chocolate | `croissant-chocolate.jpg` | 4000 | 5000 |
   | Rollo de canela | `rollo-canela.jpg` | 4000 | 5000 |
   | Pan trenzado | `pan-trenzado.jpg` | 4000 | 5000 |
   | Galletas de mantequilla (paquete) | `galletas-mantequilla.jpg` | 4000 | 5000 |

2. **Vendedores (3)**, nombres de pila comunes y claramente genéricos: "Carlos", "Luz Marina"
   y "Andrés". Sin apellidos, teléfonos ni direcciones. `draft` y `draft_saved_at` en `null`.
3. **Actividad de los últimos 14 días, incluido hoy**, generada con un **generador
   pseudoaleatorio con semilla fija** (por ejemplo mulberry32 con semilla constante), para que
   la misma `hoy` produzca siempre los mismos datos. Domingos con menos movimiento.
   - `vendedor_deliveries` y `vendedor_transactions` por vendedor y día (hoy: entregas de la
     mañana registradas y, para un vendedor, la planilla ya liquidada). Claves de
     `entregas`/`devoluciones`/`deliver_quantities` = categorías de precio como texto
     (`'1600'`, `'2000'`, `'4000'`), igual que `handleSaveDeliverPlanilla`.
     `total_neto = Σ max(0, entregas − devoluciones) × categoría`. Devoluciones entre 0 y 20 %.
   - `vendedor_abonos_deuda` (algunos abonos y un préstamo) y `vendedor_deudas` con un saldo
     coherente con préstamos − abonos (nunca negativo); un vendedor sin deuda.
   - `ventas_casa`: 2 a 5 facturas por día (tipo `'tienda'` y algunas `'vendedor'`), `items`
     con `{ id, nombre, precio, qty, photo }` como arma la app, y `unidades`/`total` que
     cuadran con los ítems. Varias de hoy.
   - `produccion_diaria`: producción por pan y día (cantidades de 5 a 60 paquetes).
   - `ventas_diarias`: algunas filas de los últimos días (despachado ≥ devuelto).
   - `gastos` (12 a 18): harina, mantequilla, huevos, azúcar, levadura, queso, gas, bolsas,
     arriendo; proveedores ficticios genéricos ("Molino El Trigal", "Lácteos La Pradera",
     "Distribuidora San José", "Gas del Barrio"…), montos realistas, varios `Pendiente`.
   - `inventario_insumos` (6 a 8) con `unidad` y `stock_minimo`; dos por debajo del mínimo.
   - `id` de texto donde la tabla los usa (`tx_…`, `del_…`, `abono_…`) y uuid fijos o
     deterministas donde la tabla usa uuid. `timestamp`/`created_at` en ISO dentro del día.
4. Mantén `fechaISO` con fecha **local** y exporta también `PANES_DEMO` (lista de panes) para
   las pruebas y la documentación.
5. **Pruebas** `src/demo/semilla.test.js` (fecha fija, por ejemplo 2026-12-03):
   determinismo (dos llamadas con la misma fecha = mismo resultado); 14 panes y 3 vendedores;
   cada foto existe en `public/img/panes/` (`fs.existsSync`); todas las fechas en los últimos
   14 días y hay datos con la fecha de hoy en `ventas_casa`, `produccion_diaria` y
   `vendedor_deliveries`; `total_neto` cuadra; `unidades`/`total` de cada venta cuadran;
   saldos de deuda ≥ 0 y coherentes; toda clave foránea apunta a un id existente; cada pan
   tiene su `ricopan_bread_meta_*` con `priceStore` y `photo`; los valores de `claves` son
   texto JSON válido; ningún texto contiene `@`, dígitos de teléfono (10 dígitos seguidos) ni
   las palabras "real" o "prueba" en nombres de panes o vendedores.

## Criterios de aceptación

- `npx vitest run src/demo/semilla.test.js` en verde (al menos 12 pruebas).
- `npx oxlint src/demo` sin errores.
- `grep -rn "Vendedor de prueba\|Pan de prueba" src` no devuelve nada.
- Solo cambian `src/demo/semilla.js` y `src/demo/semilla.test.js`.

## Qué probará el humano

Abrir la APK por primera vez: cada pantalla muestra datos de una panadería creíble con fotos
reales; las cuentas de entregas, deudas y ventas cuadran.
