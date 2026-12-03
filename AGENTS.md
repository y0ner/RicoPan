# Manual operativo para agentes de IA · RicoPan

Rige cómo trabajan los agentes de IA en este repositorio. Si algo de este archivo choca con
una instrucción de un brief, gana este archivo.

## 1. Qué es este proyecto

App para llevar una panadería pequeña desde el celular: catálogo de panes con foto, conteo y
producción del día, ventas desde la casa, entregas y devoluciones de los vendedores, deudas y
abonos, gastos y un resumen financiero. Es una web (React 19 + Vite + Tailwind 4) que también
se instala como PWA y se empaqueta como **APK de Android con Capacitor 8** (`android/`).

Este repositorio es una **demostración pública con datos ficticios**.

- `src/context/RicoPanContext.jsx`: estado global y casi toda la lógica.
- `src/tabs/`, `src/components/`: pantallas y componentes.
- `src/supabaseClient.js`: exporta `supabase`. Sin `.env` es un cliente **local** que guarda
  en el dispositivo y arranca con datos de prueba (`src/demo/semilla.js`); con
  `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` es el cliente real de Supabase.
- `supabase/migrations/`: esquema para quien quiera su propio proyecto de Supabase.

## 2. Roles

| Rol | Quién | Qué hace |
|---|---|---|
| **Humano** | Yoner | Decide, aprueba cada PR que va a `main` y prueba la APK. |
| **Agente jefe** | Claude Code | Escribe los briefs, crea ramas y *worktrees*, revisa, corre pruebas y compila, abre los PR y fusiona a `dev` con autorización. |
| **Agentes trabajadores** | Gemini (CLI `agy`) | Implementan **una tarea por rama**, en su propio *worktree*, tocando solo los archivos de su brief. |

## 3. Reglas para los trabajadores

1. **Aislamiento:** solo los "Archivos permitidos" del brief. Si hace falta otro, detente y repórtalo.
2. **Sin merge, push, rebase ni cambio de rama.** Commits pequeños en tu rama.
3. **Puedes correr** `npx vitest run <un archivo de prueba>` y `npx oxlint <archivo>`.
   **No** corras `npm run dev`, `npm run build`, `npx cap`, Gradle ni `./run.sh`.
4. **Sin dependencias nuevas** (no hay red). Las disponibles están en `package.json`.
5. **Código completo:** sin `TODO`/`FIXME`, funciones vacías ni errores silenciados
   (`catch {}` vacío está prohibido; si un error se ignora a propósito, se registra con
   `console.warn` y se explica en un comentario).
6. **Pruebas:** toda lógica nueva llega con su prueba (`*.test.js`, Vitest, entorno `node`).
   No debilites pruebas existentes para que pasen; si una te parece mal, repórtalo.
7. **Idioma:** español en comentarios, textos de usuario, nombres nuevos y commits.
8. **Estilo:** sigue el estilo del archivo que tocas (sin punto y coma, comillas simples,
   2 espacios). No reformatees archivos enteros.

### Prohibido en este repositorio (es público)

- Datos reales: nombres de personas, teléfonos, direcciones, correos. Los datos de ejemplo
  salen de `src/demo/semilla.js`.
- Claves, tokens, URLs de proyectos reales de Supabase, `.env`, `key.properties`, `*.jks`.
- Archivos generados (`dist/`, `dist-apk/`, `android/app/build/`, `node_modules/`).
- La clave `service_role` de Supabase en cualquier parte de la app.

## 4. Lista de revisión de cada PR (jefe)

1. **[Aislamiento]** Solo cambió los archivos permitidos.
2. **[Integridad]** Sin `TODO`, simulaciones en producción ni errores silenciados.
3. **[Pruebas]** `npx vitest run` y `npm run lint` en verde; `npm run build` compila.
4. **[Datos]** La revisión de datos sensibles previa al push sale vacía.
5. **[Criterios]** Cada criterio de aceptación del brief se puede señalar en el diff.
6. **[Entorno real]** El PR dice qué debe probar el humano en la APK.
