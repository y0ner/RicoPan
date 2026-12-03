# Brief RP-01 · Cliente local con datos de prueba (sin Supabase) y migraciones seguras

- **Rama:** `feat/almacen-local` · **Worktree:** `../worktrees/ricopan-feat-almacen-local`
- **Lee primero:** `AGENTS.md` (reglas obligatorias), `src/supabaseClient.js`,
  `src/demo/semilla.js` (formato de la semilla) y las llamadas a `supabase` en
  `src/context/RicoPanContext.jsx`, `src/tabs/ExpensesTab.jsx` y `src/tabs/TodayProductionTab.jsx`.
- **Objetivo:** que la app funcione completa sin internet ni configuración, guardando en el
  dispositivo y arrancando con datos de prueba; Supabase queda como opción para quien ponga
  su propio proyecto en `.env`.

## Contexto (por qué)

El proyecto de Supabase con el que funcionaba la app ya no existe. Hoy
`src/supabaseClient.js` hace `createClient(undefined, undefined)` sin `.env` y la app no abre.
Toda la app usa `supabase` con una parte pequeña de la API de supabase-js; si `supabase` es un
**cliente local con la misma forma**, no hay que tocar las pantallas.

Llamadas que existen hoy (todas deben funcionar igual en local):

| Forma | Dónde (aprox.) |
|---|---|
| `from(t).select('id, nombre, draft, draft_saved_at').order('nombre')` | `RicoPanContext.jsx:1092` |
| `from(t).select('*').order('timestamp', { ascending: false })` | `RicoPanContext.jsx:1116-1118` |
| `from(t).select('*').order('fecha', { ascending: false })` | gastos, `RicoPanContext.jsx` ~1078 |
| `from('produccion_diaria').select('cantidad, fecha, pan_id, panes ( nombre )').order('fecha', { ascending: false }).limit(200)` (relación embebida, con saltos de línea) | `TodayProductionTab.jsx:42-53` |
| `from(t).insert([fila, ...])` y `from('vendedores').insert([{ nombre }]).select()` | varios; `RicoPanContext.jsx:1705` |
| `from(t).upsert(fila)` y `from('vendedor_deudas').upsert(fila, { onConflict: 'vendedor_id' })` | varios |
| `from(t).update(cambios).eq('id', x)` | varios |
| `from(t).delete().eq(col, x)`, `.delete().neq(col, x)`, `.delete().gte('monto', 0)` | varios |
| `auth.getSession()`, `auth.onAuthStateChange(cb)` → `{ data: { subscription } }`, `auth.signInWithPassword`, `auth.signOut`, `auth.resetPasswordForEmail` | `RicoPanContext.jsx:861-1010` |
| `channel(nombre).on(...).subscribe()` y `removeChannel(canal)` | `RicoPanContext.jsx:258-283` |

Las consultas se usan con `await` y con `.then(({ data, error }) => …)`.

## Archivos permitidos

- `src/lib/localSupabase.js` (**nuevo**)
- `src/lib/localSupabase.test.js` (**nuevo**)
- `src/supabaseClient.js`
- `src/components/Sidebar.jsx` (solo el botón de cerrar sesión, ver paso 4)
- `vite.config.js` (solo agregar el bloque `test` de Vitest)
- `.env.example` (**nuevo**)
- `supabase/migrations/20261203000000_esquema_inicial.sql` (**nuevo**)
- `supabase/schema.sql` (**borrar**: lo reemplaza la migración)

## Qué hacer

1. **`src/lib/localSupabase.js`**: `export function crearClienteLocal({ almacen, semilla, ahora })`.
   - `almacen`: objeto con `getItem/setItem/removeItem/key(i)/length` (en la app,
     `window.localStorage`; en las pruebas, un doble en memoria). `semilla`: función
     `crearSemilla` de `src/demo/semilla.js`. `ahora`: función que devuelve `Date` (por defecto
     `() => new Date()`), para que las pruebas fijen la fecha.
   - Guarda todas las tablas en **una** clave: `ricopan_db_v1` (JSON `{ version: 1, tablas }`).
     Si la clave no existe al crear el cliente, llama a `semilla(ahora())`, guarda `tablas` y
     escribe cada entrada de `claves` con `almacen.setItem(clave, valor)`.
   - `from(tabla)` devuelve un constructor de consultas **encadenable y *thenable*** (implementa
     `then(resolve, reject)`), que se ejecuta una sola vez al resolverse y devuelve
     `{ data, error }` (nunca lanza; los errores van en `error` con `{ message, code }`).
     - Filtros: `eq`, `neq`, `gt`, `gte`, `lt`, `lte`, `in`. Orden: `order(col, { ascending })`
       (por defecto ascendente; varias llamadas = orden por varias columnas). `limit(n)`.
     - `select(cols)`: `'*'` o lista separada por comas (ignora espacios y saltos de línea).
       Relación embebida `panes ( nombre )`: se resuelve con un mapa fijo de claves foráneas
       (`produccion_diaria.pan_id → panes`, `ventas_diarias.pan_id → panes`,
       `ventas_diarias.vendedor_id → vendedores`) y devuelve `{ panes: { nombre } }` (o `null`
       si no existe la fila). Una tabla desconocida devuelve `error.code = '42P01'`.
     - `insert(fila | filas)`: completa valores por defecto como la migración: `id` con
       `crypto.randomUUID()` en tablas cuyo `id` es uuid (vendedores, panes, ventas_diarias,
       inventario_insumos, gastos, produccion_diaria) si no viene; `created_at` y `timestamp`
       con la hora actual si la tabla los tiene; `fecha` con la fecha local de hoy
       (`YYYY-MM-DD`) en gastos, ventas_diarias y produccion_diaria si no viene; `estado`
       `'Pendiente'` en gastos. Sin `.select()` devuelve `data: null`; con `.select()`, las
       filas insertadas. Clave primaria repetida → `error.code = '23505'`.
     - `upsert(fila | filas, { onConflict })`: clave por defecto `id`; `vendedor_deudas` usa
       `vendedor_id`. Si existe, mezcla los campos; si no, inserta con los mismos valores por defecto.
     - `update(cambios)` y `delete()` aplican a las filas que pasan los filtros. Borrar un
       vendedor o un pan borra en cascada sus filas dependientes (las mismas `ON DELETE
       CASCADE` de la migración).
     - Cada escritura vuelve a guardar `ricopan_db_v1`. Las lecturas devuelven **copias**
       (modificar el resultado no cambia lo guardado).
   - `auth`: sesión fija `{ user: { id: 'demo-local', email: 'demo@ricopan.app' } }`.
     `getSession()` → `{ data: { session }, error: null }`; `onAuthStateChange(cb)` →
     `{ data: { subscription: { unsubscribe() {} } } }` (no llama a `cb`);
     `signInWithPassword` → `{ data: { session }, error: null }`; `signOut` y
     `resetPasswordForEmail` → `{ error: null }`.
   - `channel()` devuelve un canal cuyo `on()` devuelve el mismo canal y `subscribe()` también;
     `removeChannel()` devuelve `'ok'`. No hay tiempo real en local.
   - `reiniciarDemo()`: borra **todas** las claves del almacén que empiecen por `ricopan_`
     y vuelve a sembrar. `modo: 'local'`.
2. **`src/supabaseClient.js`**: si existen `import.meta.env.VITE_SUPABASE_URL` **y**
   `VITE_SUPABASE_ANON_KEY`, exporta `createClient(url, key)` y `modoLocal = false`; si no,
   `crearClienteLocal({ almacen: window.localStorage, semilla: crearSemilla })` y
   `modoLocal = true`. Exporta `supabase` y `modoLocal`. Si solo existe una de las dos
   variables, lanza `Error('Falta VITE_SUPABASE_URL o VITE_SUPABASE_ANON_KEY en .env')`.
3. **`vite.config.js`**: agrega `test: { environment: 'node', include: ['src/**/*.test.js'] }`.
4. **`src/components/Sidebar.jsx`**: importa `modoLocal` y `supabase`. En modo local, en lugar
   del botón de cerrar sesión muestra **"Restaurar datos de prueba"**: pide confirmación con el
   mismo patrón de confirmación que ya usa la app (si no hay uno a mano, `window.confirm`),
   llama a `supabase.reiniciarDemo()` y `window.location.reload()`. En modo Supabase, el botón
   de cerrar sesión queda igual.
5. **`.env.example`**: explica en español que sin `.env` la app usa datos locales de prueba y
   que para usar Supabase propio se copian las dos variables (valores de ejemplo
   `https://TU-PROYECTO.supabase.co` y `TU-CLAVE-ANON`), y que nunca se pone la clave
   `service_role`.
6. **Migración** `supabase/migrations/20261203000000_esquema_inicial.sql` con las 11 tablas que
   usa la app (columnas, tipos, valores por defecto, `CHECK` y `ON DELETE CASCADE` de
   `supabase/schema.sql` y de esta lista):
   - `vendedores(id uuid pk default gen_random_uuid(), nombre text not null, created_at timestamptz not null default now(), draft jsonb, draft_saved_at timestamptz)`
   - `panes(id uuid pk, nombre text not null, precio_unitario numeric(10,2) not null, imagen_base64 text, created_at timestamptz not null default now())`
   - `ventas_diarias(id uuid pk, vendedor_id uuid not null → vendedores cascade, pan_id uuid not null → panes cascade, cantidad_despachada int not null default 0, cantidad_devuelta int not null default 0, fecha date not null default current_date, created_at)`
   - `inventario_insumos(id uuid pk, nombre text not null, stock numeric(10,2) not null default 0, unidad text not null, stock_minimo numeric(10,2) not null default 0, created_at)`
   - `gastos(id uuid pk, proveedor text not null, descripcion text, monto numeric(10,2) not null, fecha date not null default current_date, estado text not null default 'Pendiente' check in ('Pendiente','Pagado'), created_at)`
   - `produccion_diaria(id uuid pk, pan_id uuid → panes cascade, cantidad int not null, fecha date not null default current_date)`
   - y las 5 de `supabase/schema.sql` (`vendedor_deliveries`, `vendedor_transactions`,
     `vendedor_abonos_deuda`, `vendedor_deudas`, `ventas_casa`) con sus índices.
   - **Acceso cerrado por lista de miembros** (el esquema viejo dejaba todo abierto a `anon`):
     tabla `public.miembros(user_id uuid primary key references auth.users(id) on delete cascade, creado_en timestamptz not null default now())`;
     función `private.es_miembro()` (`language sql stable security definer set search_path = ''`,
     `select exists (select 1 from public.miembros where user_id = (select auth.uid()))`),
     con `revoke all on schema private from public, anon; grant usage on schema private to authenticated;`
     y `revoke execute … from public, anon; grant execute … to authenticated;`.
     RLS activado en **todas** las tablas; una política por tabla `for all to authenticated
     using ((select private.es_miembro())) with check ((select private.es_miembro()))`;
     en `miembros`, solo `select` del propio usuario (`user_id = (select auth.uid())`).
     Ninguna política para `anon`. Comentario al inicio con cómo autorizar a un usuario:
     `insert into public.miembros (user_id) select id from auth.users where email = '...';`
7. **Pruebas** `src/lib/localSupabase.test.js` (con un almacén en memoria y fecha fija):
   siembra solo la primera vez (un segundo cliente sobre el mismo almacén no resiembra y ve
   lo escrito); escribe las `claves` de la semilla; `select` con lista de columnas y con `*`;
   orden ascendente y descendente; `eq`, `neq`, `gte`, `limit`; la relación embebida
   `panes ( nombre )` con saltos de línea; `insert` con valores por defecto y con `.select()`;
   `insert` duplicado → `23505`; `upsert` por `id` y con `onConflict: 'vendedor_id'`;
   `update` y `delete` filtrados; cascada al borrar un vendedor y un pan; tabla inexistente →
   `42P01`; `getSession` con sesión; `channel().on().subscribe()` no falla;
   `reiniciarDemo()` borra las claves `ricopan_*` (y no otras) y vuelve a sembrar; las
   lecturas devuelven copias.

## Criterios de aceptación

- `npx vitest run src/lib/localSupabase.test.js` en verde, con al menos 20 pruebas.
- `npx oxlint src/lib src/supabaseClient.js src/components/Sidebar.jsx` sin errores nuevos.
- `grep -rn "service_role\|supabase\.co" src` no devuelve nada (salvo el texto de ejemplo de
  `.env.example`, que no está en `src`).
- `grep -n "to anon" supabase/migrations/*.sql` no devuelve nada.
- `supabase/schema.sql` ya no existe.
- `src/context/RicoPanContext.jsx` y `src/tabs/*` **no** cambian.

## Qué probará el humano

Abrir la APK sin conexión: entra directo (sin login), con panes, vendedores y movimientos de
prueba; lo que registre sigue ahí al cerrar y abrir; "Restaurar datos de prueba" vuelve al
estado inicial.
