# Brief RP-04 · README profesional (inglés + español), CONTRIBUTING, CHANGELOG y textos de tienda

- **Rama:** `docs/readme` · **Worktree:** `../worktrees/ricopan-docs-readme` · **Base:** `release/v1.0.0`
- **Lee primero:** `AGENTS.md`, `package.json`, `run.sh`, `capacitor.config.json`,
  `android/variables.gradle`, `.env.example`, `src/supabaseClient.js`, `src/lib/localSupabase.js`
  (solo el comentario y la forma general), `src/demo/semilla.js` (solo `PANES_DEMO` y los nombres),
  `supabase/migrations/20261203000000_esquema_inicial.sql`, `public/img/CREDITOS.md`, `LICENSE`.
- **Objetivo:** que el GitHub de RicoPan quede al nivel de https://github.com/y0ner/folio (imita
  su calidad y estructura de app Android con APK descargable; no copies su contenido):
  `README.md` (inglés), `README.es.md` (español), `CONTRIBUTING.md`, `CHANGELOG.md` y los
  textos de tienda en `fastlane/`.

## Reglas de estilo (obligatorias)

- **Sin emojis** en ningún archivo. Sin banners animados ni `capsule-render`, sin insignias de
  relleno (visitas, "made with love", redes sociales, estrellas…).
- Insignias **solo** estas (shields.io): botón grande de descarga
  `https://img.shields.io/badge/Download-APK-E8590C?style=for-the-badge&logo=android&logoColor=white`
  que enlaza a `https://github.com/y0ner/RicoPan/releases/latest`; y, en estilo por defecto,
  release `https://img.shields.io/github/v/release/y0ner/RicoPan?label=Release`, licencia
  `https://img.shields.io/github/license/y0ner/RicoPan`, `Android-7.0%2B-3DDC84` y
  `React-19-61DAFB` (enlaza a `package.json`).
- Nada inventado: cada función, comando y número sale de este brief o del código.
- Nunca nombres a personas reales, ni a la familia ni a vendedores reales. Los vendedores de la
  demo son Carlos, Luz Marina y Andrés (ficticios).

## Datos del proyecto (verificados por el jefe)

- **Nombre / versión:** RicoPan · **1.0.0** (`package.json`, `versionName` 1.0.0, `versionCode` 1) ·
  fecha de la versión **2026-12-03** · paquete Android `com.y0ner.ricopan`.
- **Repo:** `https://github.com/y0ner/RicoPan` · **Licencia:** MIT.
- **Sitio web:** `https://ricopan.vercel.app` · **Descarga:** `https://github.com/y0ner/RicoPan/releases/latest`,
  archivo `ricopan-v1.0.0.apk` (~4.9 MB, APK universal).
- **Autor y contacto:** Yoner Isaza · GitHub [@y0ner](https://github.com/y0ner) ·
  [LinkedIn](https://www.linkedin.com/in/yoner-isaza-3b6165400).
- **Qué es (frase):** EN "A simple app to run a small bakery from your phone: daily production,
  sales, sellers, debts and expenses." / ES "Una app sencilla para llevar una panadería pequeña
  desde el celular: producción del día, ventas, vendedores, deudas y gastos."
- **Origen (sin nombres):** nació para reemplazar el cuaderno de cuentas de una panadería
  familiar; esta es la versión pública, con una panadería y datos ficticios.
- **Requisitos:** Android 7.0+ (minSdk 24, targetSdk 36). También funciona en el navegador
  (es una web React que se puede instalar como PWA).
- **Permisos:** solo `INTERNET`, que se usa únicamente si conectas tu propio Supabase. La cámara
  para la foto de un pan se abre con el selector del sistema (no pide permiso de cámara).
- **Firma de la APK:** certificado `CN=RicoPan, OU=y0ner, C=CO`, SHA-256
  `24:E3:AB:8F:A3:DC:48:86:E3:EC:51:5D:76:C2:26:A2:50:52:6B:69:9A:04:21:E6:18:62:86:6A:54:86:61:44`.

### Aviso visible (justo debajo del encabezado, en un bloque `> [!NOTE]`)

- EN: "This is a public demo with fictitious data. The APK opens with a sample bakery (14 breads
  with real photos, 3 sellers and two weeks of activity) stored only on your phone; use
  *Restore sample data* in the menu to start over."
- ES: el mismo texto en español, natural ("Restaurar datos de prueba").

### Funciones verificadas en la app (con los datos de prueba)

- **Reporte del negocio:** balance neto del día, ingresos (casa/local y vendedores), egresos,
  unidades vendidas, eficiencia (ratio gasto/venta) y listados de vendedores, ventas de la
  casa y gastos; selector de fecha.
- **Ventas de panes desde la casa:** contar por pan con foto, filtros por precio
  (1.600 / 2.000 / 4.000), precio de vendedor y de tienda, y **Factura** (vendedor o tienda) con
  total y unidades; se guarda como venta del día.
- **Ventas de hoy:** facturas del día con hora, unidades y detalle.
- **Producido de hoy:** conteo de paquetes por pan, **Reporte PDF** del día (descargar o
  compartir; en Android abre el diálogo para guardar o enviar por WhatsApp) y **Analíticas**
  (promedio por día de la semana y top 5 de panes producidos).
- **Entregar y recibir a vendedores:** entregas de la mañana por categoría de precio,
  devoluciones y liquidación (total neto), **deudas y abonos** (abonos y préstamos con saldo
  por vendedor) y configuración de categorías.
- **Libreta:** historial de planillas por vendedor, con filtros y entregas pendientes.
- **Catálogo:** agregar panes (foto con cámara o galería, recorte), editar y eliminar.
- **Gastos y proveedores:** registrar compras de insumos por categoría (pagado o pendiente),
  historial y categorías de insumos.
- **Funciona sin internet:** todo se guarda en el dispositivo.

### Almacenamiento (dos modos, misma app)

- **Local (por defecto):** sin `.env`, `src/supabaseClient.js` usa un cliente local
  (`src/lib/localSupabase.js`) con la misma forma que supabase-js. Guarda en `localStorage`
  (`ricopan_db_v1`) y la primera vez carga la panadería de prueba (`src/demo/semilla.js`).
  Sin cuenta ni inicio de sesión.
- **Supabase (opcional, tu propio proyecto):** con `VITE_SUPABASE_URL` y
  `VITE_SUPABASE_ANON_KEY` en `.env`, la app usa Supabase y pide iniciar sesión (correo y
  contraseña). Base **cerrada**: RLS en las 12 tablas, sin permisos para `anon`, y solo los
  usuarios agregados a `public.miembros` leen o escriben (probado en un Supabase local).
  Nunca uses la clave `service_role` en la app. Esquema en `supabase/migrations/`.

### Compilar y probar (comandos reales, de `run.sh`)

Requisitos: Node.js 22+ y npm. Para la APK: Android SDK (con `ANDROID_HOME`) y JDK 21 (si no
lo tienes, Gradle lo descarga solo la primera vez).

```bash
git clone https://github.com/y0ner/RicoPan.git
cd RicoPan
npm install
./run.sh web        # http://localhost:5173
./run.sh test       # Vitest (53 pruebas) + oxlint
./run.sh apk-debug  # APK debug
./run.sh apk        # APK release en dist-apk/ (necesita android/key.properties con tu propia clave)
```

Modo Supabase: crear proyecto → desactivar "Allow new users to sign up" → aplicar
`supabase/migrations/20261203000000_esquema_inicial.sql` (`supabase db push` o SQL Editor) →
crear el usuario en Authentication → `insert into public.miembros (user_id) select id from auth.users where email = 'tu@correo.com';`
→ copiar `.env.example` a `.env` con tus dos valores → `./run.sh web` o compilar la APK.

### Stack y arquitectura

React 19, Vite 8, Tailwind CSS 4, jsPDF 4, Capacitor 8 (Android, plugins Filesystem y Share),
supabase-js 2 (opcional), Vitest 5, oxlint. Estructura: `src/context/RicoPanContext.jsx` (estado
y lógica), `src/tabs/` (pantallas), `src/components/`, `src/lib/` (`localSupabase.js`,
`nativo.js`, `offline.js`), `src/demo/semilla.js`, `android/` (proyecto Capacitor),
`supabase/migrations/`, `public/` (PWA: `manifest.json`, `sw.js`, fotos).

### Cómo se construyó

El jefe (Claude Code) dividió el trabajo en tareas con brief y criterios de aceptación; agentes
de Gemini (CLI `agy`) implementaron cada una en su propio worktree y rama; el jefe revisó cada
entrega, corrió pruebas y compilación, la probó en un navegador con tamaño de celular y la
fusionó por Pull Request. Ver `docs/agentes/briefs/`.

### Créditos de terceros

Las 15 fotos de panes son de Wikimedia Commons con licencias CC BY, CC BY-SA y CC0: autor,
licencia y enlace de cada una en `public/img/CREDITOS.md` (enlázalo). El código es MIT; las fotos
conservan su licencia.

## Imágenes (rutas fijas, ya existen)

- `fastlane/metadata/android/en-US/images/icon.png` (512 px) y `featureGraphic.png` (1024×500).
- `fastlane/metadata/android/en-US/images/phoneScreenshots/1.png … 8.png`, en este orden:
  1 Reporte del negocio · 2 Ventas desde la casa (contar) · 3 Factura · 4 Analíticas de
  producción · 5 Entregar a vendedores · 6 Deudas y abonos · 7 Libreta · 8 Catálogo.
- Extras en `docs/screenshots/`: `hoy.png`, `produccion-pdf.png`, `gastos-historial.png`, `menu.png`.

## Archivos permitidos

- `README.md` (reemplázalo por completo), `README.es.md` (**nuevo**), `CONTRIBUTING.md` (**nuevo**),
  `CHANGELOG.md` (**nuevo**, Keep a Changelog)
- `fastlane/metadata/android/{en-US,es-ES}/{title.txt,short_description.txt,full_description.txt,changelogs/1.txt}` (**nuevos**)

## Qué hacer

1. **README.md** (inglés): encabezado HTML centrado (ícono `fastlane/.../icon.png` ancho 120,
   `<h2>RicoPan</h2>`, `<h4>` frase), botón de descarga, insignias, selector
   `English · [Español](README.es.md)`, barra de anclas separada por `&bull;` y segunda barra
   (Website · Releases · Changelog), línea "Current version: **1.0.0** — [release notes](CHANGELOG.md)",
   aviso `> [!NOTE]`. Secciones: Screenshots (gráfico destacado + capturas de ancho 200 en filas
   de 4), Description, Features (agrupadas), Download & installation (con
   `### APK signing certificate` y la huella en bloque de código), Data & privacy (local por
   defecto, nada sale del teléfono, Supabase opcional), Self-hosting with Supabase, Building from
   source, Tech stack & architecture, How it was built, Contributing, Credits, License, Contact.
2. **README.es.md:** misma estructura, traducción natural (anclas en español que coincidan con
   sus encabezados).
3. **CONTRIBUTING.md** (en inglés, con una línea que apunta a `AGENTS.md`): cómo correr, pruebas,
   estilo (sin punto y coma, comillas simples), commits en español, nunca datos reales ni claves.
4. **CHANGELOG.md:** `## [1.0.0] - 2026-12-03` con Added (APK Android con Capacitor, almacenamiento
   local con datos de prueba, PDF y compartir nativos, migración de Supabase con acceso cerrado,
   ícono, pruebas) y Fixed (unidades vendidas del reporte mostraban el total en pesos; préstamos
   guardados con un tipo que el esquema no aceptaba; vendedor seleccionado por un nombre fijo).
5. **fastlane** en-US y es-ES: `title.txt` = `RicoPan`; `short_description` ≤ 80 caracteres;
   `full_description` ≤ 4000; `changelogs/1.txt` ≤ 500.
6. Verifica que las anclas coincidan con los encabezados reales (GitHub: minúsculas,
   espacios → `-`, quita signos como `&`).

## Criterios de aceptación

- `git diff --stat release/v1.0.0` solo muestra archivos permitidos.
- `wc -m fastlane/metadata/android/*/short_description.txt` ≤ 80 cada uno; `full_description.txt` ≤ 4000.
- `grep -nP "[\x{1F300}-\x{1FAFF}\x{2600}-\x{27BF}]" README*.md CONTRIBUTING.md CHANGELOG.md` sin resultados (sin emojis).
- `grep -n "TODO\|lorem\|example.com\|capsule-render" README*.md CONTRIBUTING.md CHANGELOG.md` sin resultados.
- Cada ruta de imagen citada existe (`ls` de cada una).
