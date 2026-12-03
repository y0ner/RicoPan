<div align="center">

<img src="fastlane/metadata/android/en-US/images/icon.png" width="120" alt="Ícono de RicoPan">

<h2>RicoPan</h2>

<h4>Una app sencilla para llevar una panadería pequeña desde el celular: producción del día, ventas, vendedores, deudas y gastos.</h4>

<p>
  <a href="https://github.com/y0ner/RicoPan/releases/latest">
    <img src="https://img.shields.io/badge/Download-APK-E8590C?style=for-the-badge&logo=android&logoColor=white" alt="Descargar APK">
  </a>
</p>

<p>
  <a href="https://github.com/y0ner/RicoPan/releases/latest"><img src="https://img.shields.io/github/v/release/y0ner/RicoPan?label=Release" alt="Release"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/y0ner/RicoPan" alt="Licencia"></a>
  <a href="#descarga-e-instalación"><img src="https://img.shields.io/badge/Android-7.0%2B-3DDC84" alt="Android 7.0+"></a>
  <a href="package.json"><img src="https://img.shields.io/badge/React-19-61DAFB" alt="React 19"></a>
</p>

<p><a href="README.md">English</a> &middot; Español</p>

<p>
  <a href="#capturas">Capturas</a> &bull;
  <a href="#características">Características</a> &bull;
  <a href="#descarga-e-instalación">Descarga</a> &bull;
  <a href="#datos-y-privacidad">Privacidad</a> &bull;
  <a href="#instalación-con-supabase-propio">Supabase</a> &bull;
  <a href="#compilar-desde-el-código">Compilar</a> &bull;
  <a href="#stack-y-arquitectura">Arquitectura</a> &bull;
  <a href="#créditos">Créditos</a>
</p>

<p>
  <a href="https://ricopan.vercel.app">Sitio web</a> &bull;
  <a href="https://github.com/y0ner/RicoPan/releases/latest">Versiones</a> &bull;
  <a href="CHANGELOG.md">Historial de cambios</a>
</p>

Versión actual: <strong>1.0.0</strong> &mdash; <a href="CHANGELOG.md">notas de la versión</a>

</div>

> [!NOTE]
> Esta es una demostración pública con datos ficticios. La APK abre con una panadería de prueba (14 panes con fotos reales, 3 vendedores y dos semanas de actividad) guardada solo en tu teléfono; usa *Restaurar datos de prueba* en el menú para volver a empezar.

## Capturas

<div align="center">

<img src="fastlane/metadata/android/en-US/images/featureGraphic.png" width="760" alt="Gráfico destacado de RicoPan">

<p>
  <img src="fastlane/metadata/android/en-US/images/phoneScreenshots/1.png" width="200" alt="Reporte del negocio">
  <img src="fastlane/metadata/android/en-US/images/phoneScreenshots/2.png" width="200" alt="Ventas desde la casa">
  <img src="fastlane/metadata/android/en-US/images/phoneScreenshots/3.png" width="200" alt="Factura de venta">
  <img src="fastlane/metadata/android/en-US/images/phoneScreenshots/4.png" width="200" alt="Analíticas de producción">
</p>

<p>
  <img src="fastlane/metadata/android/en-US/images/phoneScreenshots/5.png" width="200" alt="Entregar a vendedores">
  <img src="fastlane/metadata/android/en-US/images/phoneScreenshots/6.png" width="200" alt="Deudas y abonos">
  <img src="fastlane/metadata/android/en-US/images/phoneScreenshots/7.png" width="200" alt="Libreta de ventas">
  <img src="fastlane/metadata/android/en-US/images/phoneScreenshots/8.png" width="200" alt="Catálogo de panes">
</p>

</div>

1. Reporte del negocio &bull; 2. Ventas desde la casa (contar) &bull; 3. Factura &bull; 4. Analíticas de producción &bull; 5. Entregar a vendedores &bull; 6. Deudas y abonos &bull; 7. Libreta &bull; 8. Catálogo.

<details>
<summary>Capturas adicionales (Ventas de hoy, Reporte PDF, Historial de gastos, Menú)</summary>

<div align="center">
<p>
  <img src="docs/screenshots/hoy.png" width="200" alt="Ventas registradas hoy">
  <img src="docs/screenshots/produccion-pdf.png" width="200" alt="Vista previa del reporte PDF de producción">
  <img src="docs/screenshots/gastos-historial.png" width="200" alt="Historial de gastos y proveedores">
  <img src="docs/screenshots/menu.png" width="200" alt="Menú lateral de módulos">
</p>
</div>

</details>

## Descripción

RicoPan nació para una panadería familiar real en Colombia, donde reemplazó el cuaderno de cuentas en el día a día. Esa panadería ya no la usa, así que el proyecto ahora es de código abierto. Desde el celular permite contar la producción del día, registrar ventas directas en la casa, despachar y liquidar vendedores, llevar saldos de deudas y abonos, anotar gastos de insumos y consultar el balance neto diario.

Esta es la versión pública del proyecto, configurada con una panadería ficticia de demostración (14 panes con fotos reales y 3 vendedores de prueba: Carlos, Luz Marina y Andrés). Se instala como **APK nativa de Android** con Capacitor 8 y también funciona en el navegador como aplicación web React 19 (`./run.sh web`).

## Características

### Reporte del negocio y flujo diario

- **Balance neto del día**: muestra la ganancia neta (`ventas - gastos`), ingresos discriminados entre casa/local y vendedores, egresos y total de unidades vendidas.
- **Eficiencia y desglose**: calcula el ratio gasto/venta y presenta listados diarios de vendedores, ventas desde la casa y gastos, con selector de fecha para consultar días anteriores.

### Ventas desde la casa y facturación

- **Conteo visual**: registra ventas por pan con foto, filtros por categoría de precio (`1.600` / `2.000` / `4.000`) y vista simultánea de precio para vendedor y precio de tienda.
- **Factura**: elige entre *Vendedor* o *Tienda o Persona*, verifica unidades y total, y guarda la factura como venta del día.
- **Ventas de hoy**: lista las facturas registradas en la jornada con su hora, cantidad de unidades y detalle.

### Producido de hoy y reportes PDF

- **Conteo de producción**: registra los paquetes producidos por cada pan del catálogo.
- **Reporte PDF nativo**: genera el reporte diario en PDF para descargarlo en la web o abrir el diálogo nativo de compartir en Android (guardar en Archivos/Drive o enviar por WhatsApp).
- **Analíticas**: grafica el promedio de paquetes producidos por día de la semana y muestra el top 5 de panes más producidos.

### Entregas, devoluciones, deudas y libreta

- **Entregar y recibir a vendedores**: anota entregas de la mañana por categoría de precio, registra devoluciones y calcula la liquidación neta.
- **Deudas y abonos**: registra abonos y préstamos/cargos con nota y saldo actualizado por vendedor, además de permitir configurar las categorías de precio.
- **Libreta**: historial completo de planillas por vendedor, con filtros y acceso directo para liquidar entregas pendientes.

### Catálogo de panes y gastos

- **Catálogo (`Agregar Panes` / `Gestionar Catálogo`)**: agrega, edita o elimina panes con foto tomada desde la cámara o elegida de la galería y herramienta de recorte cuadrado.
- **Gastos y proveedores**: registra compras de insumos por categoría como *Pagado* o *Pendiente*, consulta el historial y administra las categorías de insumos.

### Funciona sin internet

- **Almacenamiento local**: todo se guarda en el dispositivo por defecto, de modo que puedes operar toda la jornada sin conexión ni cuenta.

## Descarga e instalación

1. Descarga **`ricopan-v1.0.0.apk`** (~4.9 MB, APK universal) desde [GitHub Releases](https://github.com/y0ner/RicoPan/releases/latest).
2. Abre el archivo en un teléfono con **Android 7.0+** (`minSdk 24`, `targetSdk 36`).
3. Si el sistema lo solicita, permite la instalación desde orígenes desconocidos para tu navegador o gestor de archivos.
4. Abre **RicoPan**: inicia directamente en la panadería de prueba sin pedir usuario ni contraseña.

El sitio del proyecto, [ricopan.vercel.app](https://ricopan.vercel.app), enlaza la misma APK y muestra su certificado de firma.

**Permisos:** la APK declara únicamente `android.permission.INTERNET`, que solo se utiliza si compilas tu propia copia conectada a Supabase. La cámara para la foto de un pan se abre mediante el selector del sistema (`capture="environment"`), por lo que no solicita permiso de cámara.

### Certificado de firma de la APK

Las versiones oficiales publicadas en Releases están firmadas con el certificado `CN=RicoPan, OU=y0ner, C=CO`:

```text
24:E3:AB:8F:A3:DC:48:86:E3:EC:51:5D:76:C2:26:A2:50:52:6B:69:9A:04:21:E6:18:62:86:6A:54:86:61:44
```

## Datos y privacidad

- **Local por defecto**: sin archivo `.env`, [`src/supabaseClient.js`](src/supabaseClient.js) carga un cliente local ([`src/lib/localSupabase.js`](src/lib/localSupabase.js)) compatible con la API de `supabase-js`, que guarda todo en `localStorage` (`ricopan_db_v1` y claves `ricopan_*`).
- **Nada sale del teléfono**: sin cuentas, telemetría ni servidores externos. Al abrirla por primera vez, [`src/demo/semilla.js`](src/demo/semilla.js) carga la panadería de prueba. Puedes volver al estado inicial en cualquier momento desde **Restaurar datos de prueba** en el menú lateral.
- **Supabase opcional**: la app solo se conecta a la nube y pide iniciar sesión (correo y contraseña) si configuras `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` en `.env` al compilar.

## Instalación con Supabase propio

Si prefieres sincronizar varios dispositivos con tu propio proyecto de Supabase, el repositorio incluye un esquema PostgreSQL de acceso cerrado: Row Level Security (RLS) activado en las 12 tablas, sin permisos para `anon`, y acceso limitado únicamente a los usuarios registrados en `public.miembros` mediante `private.es_miembro()`.

> [!IMPORTANT]
> Nunca pongas la clave `service_role` en `.env` ni en ninguna parte de la aplicación. Usa únicamente la clave pública `anon`.

1. Crea un proyecto en Supabase y desactiva **Allow new users to sign up** en la configuración de Authentication.
2. Aplica [`supabase/migrations/20261203000000_esquema_inicial.sql`](supabase/migrations/20261203000000_esquema_inicial.sql) con `supabase db push` o desde el SQL Editor.
3. Crea el usuario autorizado en **Authentication -> Users**.
4. Registra ese usuario en `public.miembros` desde el SQL Editor:
   ```sql
   insert into public.miembros (user_id)
   select id from auth.users where email = 'tu@correo.com';
   ```
5. Copia [`.env.example`](.env.example) a `.env` y completa `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.
6. Ejecuta `./run.sh web` o compila tu propia APK (`./run.sh apk-debug` / `./run.sh apk`).

## Compilar desde el código

**Requisitos:**

- Node.js 22+ y npm
- Para compilar la APK: Android SDK (con `ANDROID_HOME`) y JDK 21 (si no lo tienes, Gradle lo descarga automáticamente la primera vez)

```bash
git clone https://github.com/y0ner/RicoPan.git
cd RicoPan
npm install
./run.sh web        # http://localhost:5173
./run.sh test       # Vitest (53 pruebas) + oxlint
./run.sh apk-debug  # APK debug
./run.sh apk        # APK release en dist-apk/ (necesita android/key.properties con tu propia clave)
```

Para la firma de release, [`android/app/build.gradle`](android/app/build.gradle) lee `android/key.properties` (ignorado por git) con la ruta a tu keystore; si falta ese archivo, Gradle avisa y firma con la clave debug para pruebas locales. Para instalar la APK release compilada por ADB, usa `./run.sh install`.

## Stack y arquitectura

- **Frontend**: React 19, Vite 8, Tailwind CSS 4, jsPDF 4
- **Móvil**: Capacitor 8 (Android, `@capacitor/filesystem`, `@capacitor/share`)
- **Backend (opcional)**: `@supabase/supabase-js` 2, migración PostgreSQL con RLS
- **Calidad**: Vitest 5 (53 pruebas), oxlint

```text
src/
  context/RicoPanContext.jsx   # Estado global y lógica del negocio
  tabs/                        # Pantallas (Reporte, Ventas casa, Hoy, Producción, Entregar, Libreta, Catálogo, Gastos)
  components/                  # Componentes compartidos (Header, Sidebar, AlertModal, ImageCropperModal, OfflineBanner, QuickAddModal)
  lib/
    localSupabase.js           # Cliente local compatible con supabase-js sobre localStorage
    nativo.js                  # Puente nativo con Capacitor para escribir y compartir archivos
    offline.js                 # Detección de conexión y cola de sincronización
  demo/semilla.js              # Generador determinista de la panadería de prueba (PANES_DEMO)
  supabaseClient.js            # Selecciona cliente local o Supabase según .env
android/                       # Proyecto Android de Capacitor 8 (com.y0ner.ricopan)
supabase/migrations/           # Esquema PostgreSQL y políticas RLS de acceso cerrado
public/                        # Manifiesto PWA, service worker, íconos y fotos de panes
```

## Cómo se construyó

El jefe del proyecto (Claude Code) dividió el trabajo de la versión en tareas acotadas con briefs escritos y criterios de aceptación; agentes trabajadores de Gemini (CLI `agy`) implementaron cada tarea en su propio worktree y rama de git; el jefe revisó cada entrega, ejecutó las pruebas y compilaciones, verificó la app en un navegador con tamaño de celular y fusionó cada cambio mediante Pull Request. Ver [`docs/agentes/briefs/`](docs/agentes/briefs/).

## Cómo contribuir

Las contribuciones son bienvenidas. Consulta [`CONTRIBUTING.md`](CONTRIBUTING.md) para ver cómo ejecutar el proyecto, correr las pruebas, seguir el estilo del código y respetar las reglas de privacidad del repositorio público. Los agentes de IA deben seguir además [`AGENTS.md`](AGENTS.md).

## Créditos

Las 15 fotos de panes (los 14 del catálogo y la imagen de portada) provienen de Wikimedia Commons bajo licencias CC BY, CC BY-SA y CC0. El autor, la licencia y el enlace al archivo original de cada imagen están en [`public/img/CREDITOS.md`](public/img/CREDITOS.md).

El código de RicoPan se distribuye bajo licencia MIT; las fotografías de terceros conservan su licencia original.

## Licencia

Publicado bajo la [Licencia MIT](LICENSE). Copyright (c) 2026 Yoner Isaza.

## Contacto

- **Autor**: Yoner Isaza
- **GitHub**: [@y0ner](https://github.com/y0ner)
- **LinkedIn**: [Yoner Isaza](https://www.linkedin.com/in/yoner-isaza-3b6165400)
- **Sitio web**: [ricopan.vercel.app](https://ricopan.vercel.app)
