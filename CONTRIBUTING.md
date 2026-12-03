# Contributing to RicoPan

If you are an AI agent working on this repository, read [`AGENTS.md`](AGENTS.md) first; its operational and isolation rules are mandatory.

## Getting started

Requirements:

- Node.js 22+ and npm
- Optional for Android builds: Android SDK (`ANDROID_HOME`) and JDK 21

Clone the repository, install dependencies, and start the local development server:

```bash
git clone https://github.com/y0ner/RicoPan.git
cd RicoPan
npm install
./run.sh web
```

Without a `.env` file, RicoPan automatically runs in local mode (`src/lib/localSupabase.js`) seeded with fictitious demo data (`src/demo/semilla.js`) in `localStorage`.

## Running tests and checks

Always run the test suite and linter before opening a Pull Request:

```bash
./run.sh test
```

This runs `npx vitest run` (53 unit tests in Node environment configured in `vite.config.js`) and `npm run lint` (`oxlint`).

To target a single test file or lint check while developing:

```bash
npx vitest run src/lib/localSupabase.test.js
npx oxlint src/lib
```

If you need to verify an Android build locally:

```bash
./run.sh apk-debug
```

## Code style and conventions

- **Formatting**: match the style of the existing files: no semicolons, single quotes, 2-space indentation. Do not reformat unrelated files.
- **Language**: write comments, UI text, new identifiers, and commit messages in **Spanish**.
- **Completeness**: no unfinished-task placeholder comments (see [`AGENTS.md`](AGENTS.md)), no stub functions, and no silenced errors (`catch {}` is not allowed; if an error is intentionally ignored, log it with `console.warn` and explain why in a comment).
- **Tests**: any new logic must ship with Vitest unit tests (`*.test.js`, Node environment). Do not weaken existing assertions to make tests pass.
- **Dependencies**: avoid adding new dependencies unless strictly necessary and discussed beforehand.

## Commits and Pull Requests

- Make small, focused commits on your branch with clear commit messages in **Spanish** (for example: `Corrige cálculo de unidades en el reporte diario`).
- Open Pull Requests against `dev` following [`.github/pull_request_template.md`](.github/pull_request_template.md).
- List what should be verified manually on a mobile browser or Android APK.

## Public repository safety rules (mandatory)

This is a public repository. Never include any of the following in code, tests, docs, or commit history:

- **Real personal data**: no real names, phone numbers, physical addresses, or email addresses. Sample data must remain fictitious and live in `src/demo/semilla.js`.
- **Secrets and credentials**: no API keys, tokens, real Supabase project URLs, `.env`, `android/key.properties`, `*.jks`, or the Supabase `service_role` key anywhere in the project.
- **Build outputs**: never commit `dist/`, `dist-apk/`, `android/app/build/`, or `node_modules/`.
