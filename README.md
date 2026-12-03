<div align="center">

<img src="fastlane/metadata/android/en-US/images/icon.png" width="120" alt="RicoPan icon">

<h2>RicoPan</h2>

<h4>A simple app to run a small bakery from your phone: daily production, sales, sellers, debts and expenses.</h4>

<p>
  <a href="https://github.com/y0ner/RicoPan/releases/latest">
    <img src="https://img.shields.io/badge/Download-APK-E8590C?style=for-the-badge&logo=android&logoColor=white" alt="Download APK">
  </a>
</p>

<p>
  <a href="https://github.com/y0ner/RicoPan/releases/latest"><img src="https://img.shields.io/github/v/release/y0ner/RicoPan?label=Release" alt="Release"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/y0ner/RicoPan" alt="License"></a>
  <a href="#download--installation"><img src="https://img.shields.io/badge/Android-7.0%2B-3DDC84" alt="Android 7.0+"></a>
  <a href="package.json"><img src="https://img.shields.io/badge/React-19-61DAFB" alt="React 19"></a>
</p>

<p>English &middot; <a href="README.es.md">Español</a></p>

<p>
  <a href="#screenshots">Screenshots</a> &bull;
  <a href="#features">Features</a> &bull;
  <a href="#download--installation">Download</a> &bull;
  <a href="#data--privacy">Privacy</a> &bull;
  <a href="#self-hosting-with-supabase">Self-hosting</a> &bull;
  <a href="#building-from-source">Build</a> &bull;
  <a href="#tech-stack--architecture">Tech stack</a> &bull;
  <a href="#credits">Credits</a>
</p>

<p>
  <a href="https://ricopan.vercel.app">Website</a> &bull;
  <a href="https://github.com/y0ner/RicoPan/releases/latest">Releases</a> &bull;
  <a href="CHANGELOG.md">Changelog</a>
</p>

Current version: <strong>1.0.0</strong> &mdash; <a href="CHANGELOG.md">release notes</a>

</div>

> [!NOTE]
> This is a public demo with fictitious data. The APK opens with a sample bakery (14 breads with real photos, 3 sellers and two weeks of activity) stored only on your phone; use *Restore sample data* in the menu to start over.

## Screenshots

<div align="center">

<img src="fastlane/metadata/android/en-US/images/featureGraphic.png" width="760" alt="RicoPan feature graphic">

<p>
  <img src="fastlane/metadata/android/en-US/images/phoneScreenshots/1.png" width="200" alt="Business report">
  <img src="fastlane/metadata/android/en-US/images/phoneScreenshots/2.png" width="200" alt="Home sales count">
  <img src="fastlane/metadata/android/en-US/images/phoneScreenshots/3.png" width="200" alt="Invoice summary">
  <img src="fastlane/metadata/android/en-US/images/phoneScreenshots/4.png" width="200" alt="Production analytics">
</p>

<p>
  <img src="fastlane/metadata/android/en-US/images/phoneScreenshots/5.png" width="200" alt="Deliver to sellers">
  <img src="fastlane/metadata/android/en-US/images/phoneScreenshots/6.png" width="200" alt="Debts and payments">
  <img src="fastlane/metadata/android/en-US/images/phoneScreenshots/7.png" width="200" alt="Sales ledger">
  <img src="fastlane/metadata/android/en-US/images/phoneScreenshots/8.png" width="200" alt="Bread catalog">
</p>

</div>

1. Business report &bull; 2. Home sales (count) &bull; 3. Invoice &bull; 4. Production analytics &bull; 5. Deliver to sellers &bull; 6. Debts and payments &bull; 7. Ledger &bull; 8. Catalog.

<details>
<summary>Additional screenshots (Today's sales, PDF report, Expenses history, Navigation menu)</summary>

<div align="center">
<p>
  <img src="docs/screenshots/hoy.png" width="200" alt="Today's sales invoices">
  <img src="docs/screenshots/produccion-pdf.png" width="200" alt="Daily production PDF view">
  <img src="docs/screenshots/gastos-historial.png" width="200" alt="Expenses history">
  <img src="docs/screenshots/menu.png" width="200" alt="Sidebar menu">
</p>
</div>

</details>

## Description

RicoPan is a mobile-first bakery management app built for a real family bakery in Colombia, where it replaced the paper ledger in daily use. That bakery no longer uses it, so the project is now open source. From a single phone, you can count daily production, ring up direct sales at the counter, dispatch and settle street sellers, track pending seller debts, log supply expenses, and review the day's net balance.

This public repository ships as a self-contained demo with fictitious data (14 traditional breads with real photos and 3 sample sellers: Carlos, Luz Marina, and Andrés). It installs as a standalone **Android APK** packaged with Capacitor 8 and also runs in any modern browser as a React 19 web app (`./run.sh web`).

## Features

### Business report & cash flow

- **Daily net balance**: calculates net profit (`total sales - expenses`), total revenue split between home/storefront sales and sellers, total expenses, and total units sold.
- **Efficiency & breakdowns**: shows the expense-to-sales ratio and detailed daily tabs for sellers, home sales, and expenses, with a date selector to inspect past days.

### Home sales & invoices

- **Visual counter**: count sold breads directly from photo cards, filter by seller price tier (`1,600` / `2,000` / `4,000`), and view both seller and storefront prices side by side.
- **Invoice builder (`Factura`)**: switch between *Vendedor* (seller pricing) and *Tienda o Persona* (storefront pricing), review units and totals, and save as a daily sale.
- **Today's sales (`Ventas de hoy`)**: browse every invoice recorded today with its timestamp, unit count, and itemized breakdown.

### Daily production & PDF reports

- **Package counter**: count daily packages produced per bread type.
- **Native PDF export & sharing**: generate a formatted daily production PDF (`Reporte PDF`) to download on the web or share directly through the Android share dialog (save to Files/Drive or send via WhatsApp).
- **Production analytics**: chart average packages produced per day of the week and inspect the top 5 most produced breads.

### Sellers, deliveries & debts

- **Deliver & receive (`Entregar y recibir`)**: record morning deliveries grouped by price category, log evening returns, and settle the net amount owed.
- **Debts and payments (`Deudas y abonos`)**: register payments (`abono`) and loans/charges (`prestamo`) with notes and up-to-date balances per seller, plus configurable price categories.
- **Sales ledger (`Libreta`)**: full chronological history of delivery and settlement sheets per seller, with seller filters and quick access to pending deliveries.

### Bread catalog & expenses

- **Bread catalog (`Agregar Panes` / `Gestionar Catálogo`)**: add, edit, or delete breads with photos taken via the system camera or picked from the gallery, including an interactive square cropper.
- **Expenses & suppliers (`Gastos y Proveedores`)**: log supply purchases by category as *Pagado* (paid) or *Pendiente* (pending), inspect purchase history, and customize supply categories.

### Offline-first operation

- **No internet required**: all data is stored locally on your device by default, so counting, invoicing, settlements, and reporting work anywhere without connectivity.

## Download & installation

1. Download **`ricopan-v1.0.0.apk`** (~4.9 MB, universal APK) from [GitHub Releases](https://github.com/y0ner/RicoPan/releases/latest).
2. Open the downloaded APK on an **Android 7.0+** device (`minSdk 24`, `targetSdk 36`).
3. If prompted, allow installation from unknown sources for your browser or file manager.
4. Launch **RicoPan**. It opens straight into the preloaded sample bakery with no sign-in required.

The project website, [ricopan.vercel.app](https://ricopan.vercel.app), links to the same APK and shows its signing certificate.

**Permissions:** the Android app declares only `android.permission.INTERNET`, which is used solely if you build your own copy connected to Supabase. Selecting or capturing a bread photo delegates to the system picker (`capture="environment"`), so no camera permission is requested.

### APK signing certificate

Official release APKs are signed with the release certificate `CN=RicoPan, OU=y0ner, C=CO`:

```text
24:E3:AB:8F:A3:DC:48:86:E3:EC:51:5D:76:C2:26:A2:50:52:6B:69:9A:04:21:E6:18:62:86:6A:54:86:61:44
```

## Data & privacy

- **Local by default**: when no `.env` file is present, [`src/supabaseClient.js`](src/supabaseClient.js) selects the built-in local client ([`src/lib/localSupabase.js`](src/lib/localSupabase.js)), which mirrors the `supabase-js` query API over `localStorage` (`ricopan_db_v1` and `ricopan_*` keys).
- **Nothing leaves your device**: no accounts, telemetry, or analytics are sent anywhere. On first launch, [`src/demo/semilla.js`](src/demo/semilla.js) seeds the sample bakery locally. You can reset everything at any time using **Restaurar datos de prueba** in the sidebar menu.
- **Optional cloud sync**: Supabase is only used if you configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env` at build time, in which case the app prompts for email/password authentication.

## Self-hosting with Supabase

If you want multi-device sync with your own Supabase project, RicoPan includes a closed-access PostgreSQL schema with Row Level Security (RLS) enabled on all 12 tables, zero permissions for `anon`, and access gated through `public.miembros` and `private.es_miembro()`.

> [!IMPORTANT]
> Never use the Supabase `service_role` key in `.env` or anywhere in client code. Use only the public `anon` key.

1. Create a new Supabase project and disable **Allow new users to sign up** in **Authentication -> Providers / Settings**.
2. Apply [`supabase/migrations/20261203000000_esquema_inicial.sql`](supabase/migrations/20261203000000_esquema_inicial.sql) via `supabase db push` or the Supabase SQL Editor.
3. Create your user account in **Authentication -> Users**.
4. Authorize that user in `public.miembros` from the SQL Editor:
   ```sql
   insert into public.miembros (user_id)
   select id from auth.users where email = 'you@yourbakery.app';
   ```
5. Copy [`.env.example`](.env.example) to `.env` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
6. Run `./run.sh web` or compile your own APK (`./run.sh apk-debug` / `./run.sh apk`).

## Building from source

**Requirements:**

- Node.js 22+ and npm
- For Android APKs: Android SDK (`ANDROID_HOME`) and JDK 21 (if missing, Gradle downloads a JDK 21 toolchain automatically on first run)

```bash
git clone https://github.com/y0ner/RicoPan.git
cd RicoPan
npm install
./run.sh web        # Dev server at http://localhost:5173
./run.sh test       # Vitest (53 tests) + oxlint
./run.sh apk-debug  # Debug APK
./run.sh apk        # Signed release APK in dist-apk/ (requires android/key.properties)
```

For release APKs, [`android/app/build.gradle`](android/app/build.gradle) reads `android/key.properties` (excluded from git) pointing to your keystore; without it, Gradle warns and signs the release build with the debug key for local testing. To install the built release APK on a connected device via ADB, run `./run.sh install`.

## Tech stack & architecture

- **Frontend**: React 19, Vite 8, Tailwind CSS 4, jsPDF 4
- **Mobile**: Capacitor 8 (Android, `@capacitor/filesystem`, `@capacitor/share`)
- **Backend (optional)**: `@supabase/supabase-js` 2, PostgreSQL RLS migration
- **Quality**: Vitest 5 (53 unit tests), oxlint

```text
src/
  context/RicoPanContext.jsx   # Global state and business workflows
  tabs/                        # Screen modules (Sales, Home sales, Today, Production, Sellers, Ledger, Catalog, Expenses)
  components/                  # Shared UI (Header, Sidebar, AlertModal, ImageCropperModal, OfflineBanner, QuickAddModal)
  lib/
    localSupabase.js           # localStorage-backed supabase-js-compatible client
    nativo.js                  # Capacitor file write & native share bridge
    offline.js                 # Online/offline hooks and pending sync queue
  demo/semilla.js              # Deterministic 14-day sample bakery generator (PANES_DEMO)
  supabaseClient.js            # Selects local client or Supabase based on .env
android/                       # Capacitor 8 Android project (com.y0ner.ricopan)
supabase/migrations/           # Closed-access PostgreSQL schema and RLS policies
public/                        # PWA manifest, service worker, icons, and bread photos
```

## How it was built

This public v1.0.0 release was built with a multi-agent workflow: the lead orchestrator (Claude Code) split the work into scoped briefs with explicit acceptance criteria, Gemini worker agents (Antigravity CLI `agy`) implemented each task in an isolated git worktree and branch, and the lead reviewed every diff, ran tests and builds, verified the UI at mobile viewport size, and merged each change via Pull Request. See [`docs/agentes/briefs/`](docs/agentes/briefs/).

## Contributing

Contributions are welcome. Please read [`CONTRIBUTING.md`](CONTRIBUTING.md) for local setup, testing commands, code style, commit guidelines, and strict public-repo privacy rules. AI agents working on this repository must also follow [`AGENTS.md`](AGENTS.md).

## Credits

The 15 bread photos (14 catalog items plus the cover image) come from Wikimedia Commons under CC BY, CC BY-SA, and CC0 licenses. Full author attribution, license terms, and links to the original files are documented in [`public/img/CREDITOS.md`](public/img/CREDITOS.md).

RicoPan's source code is licensed under MIT; third-party photographs retain their respective licenses.

## License

Released under the [MIT License](LICENSE). Copyright (c) 2026 Yoner Isaza.

## Contact

- **Author**: Yoner Isaza
- **GitHub**: [@y0ner](https://github.com/y0ner)
- **LinkedIn**: [Yoner Isaza](https://www.linkedin.com/in/yoner-isaza-3b6165400)
- **Website**: [ricopan.vercel.app](https://ricopan.vercel.app)
