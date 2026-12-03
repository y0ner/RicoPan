# Changelog

All notable changes to RicoPan will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-12-03

### Added

- Android APK packaging with Capacitor 8 (`com.y0ner.ricopan`), including adaptive and legacy launcher icons and splash screens across screen densities.
- Local offline-first client (`src/lib/localSupabase.js`) mimicking the `supabase-js` query API over `localStorage` (`ricopan_db_v1`), allowing full operation with no `.env`, account, or internet connection, plus a *Restaurar datos de prueba* action in the sidebar menu.
- Deterministic demo bakery generator (`src/demo/semilla.js`) with 14 traditional breads using Wikimedia Commons photos, 3 fictitious sellers (Carlos, Luz Marina, and Andrés), and 14 days of coherent activity including today.
- Native PDF export and sharing (`src/lib/nativo.js`) using `@capacitor/filesystem` and `@capacitor/share` so production PDF reports open the Android share dialog; disabled service worker registration and PWA install prompts on native Android builds.
- Closed-access Supabase PostgreSQL migration (`supabase/migrations/20261203000000_esquema_inicial.sql`) enabling Row Level Security across all 12 tables with `private.es_miembro()` authorization via `public.miembros` and zero `anon` policies, replacing the previous open schema.
- Unit test suite with 53 Vitest tests covering the local client, native file sharing, and demo seed integrity, alongside `oxlint` rules and `./run.sh` workflow scripts.
- Bilingual project documentation (`README.md`, `README.es.md`), contributor guide (`CONTRIBUTING.md`), MIT license (`LICENSE`), and Android Fastlane metadata.

### Fixed

- Business report sold-units counter now sums actual units sold instead of displaying the total sales revenue in pesos (`src/tabs/SalesTab.jsx`).
- Seller loans/charges are now stored with type `'prestamo'` to match the database schema `CHECK` constraint (`src/context/RicoPanContext.jsx`).
- Default seller selection now picks the first available seller instead of looking up a hardcoded name (`src/context/RicoPanContext.jsx`).
- Today's demo seed timestamps are bounded to the elapsed hours of the current local day so no future events are created (`src/demo/semilla.js`).

[1.0.0]: https://github.com/y0ner/RicoPan/releases/latest
