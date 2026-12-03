# Brief RP-02 · Ajustes para la APK de Android (Capacitor): PDF, compartir y PWA

- **Rama:** `feat/android-nativo` · **Worktree:** `../worktrees/ricopan-feat-android-nativo`
- **Lee primero:** `AGENTS.md` (reglas obligatorias), `capacitor.config.json`,
  `src/main.jsx`, `src/App.jsx`, `src/tabs/TodayProductionTab.jsx` (líneas ~170-335) y
  `public/sw.js`. API de los plugins (ya instalados, versión 8):
  `node_modules/@capacitor/core/types/`, `node_modules/@capacitor/filesystem/dist/esm/definitions.d.ts`,
  `node_modules/@capacitor/share/dist/esm/definitions.d.ts`.
- **Objetivo:** que la misma web funcione bien dentro de la APK (Capacitor 8), sin romper la
  versión web/PWA.

## Contexto (por qué)

La app se empaqueta como APK con Capacitor (`android/`, `appId com.y0ner.ricopan`). Dentro del
WebView de Android:

- `doc.save()` de jsPDF (botón "Descargar PDF" en `TodayProductionTab.jsx:~280`) no hace nada:
  el WebView no descarga *blobs*.
- `navigator.share({ files })` no existe en el WebView, así que "Compartir" cae siempre al
  texto por WhatsApp.
- `src/main.jsx` registra el *service worker* de la PWA; en la APK los archivos ya son locales
  y el *service worker* solo estorba (caché vieja tras actualizar la APK).
- La pantalla "Instalar RicoPan" (instrucciones de PWA) no tiene sentido dentro de la APK.
- La pantalla de login muestra `/real_croissant.jpg`, que se quitó del repo; la nueva foto es
  `/img/pan-portada.jpg` (la agrega el jefe en otra rama; tú solo cambias la ruta).
- Los textos "RicoPan PWA de control familiar" y "Generado digitalmente desde RicoPan PWA"
  deben quedar neutrales.

## Archivos permitidos

- `src/lib/nativo.js` (**nuevo**)
- `src/lib/nativo.test.js` (**nuevo**)
- `src/main.jsx`
- `src/App.jsx`
- `src/tabs/TodayProductionTab.jsx` (solo `handleDownloadPDF`, `handleShareReport` y los dos textos citados)
- `public/sw.js` (solo la ruta de la imagen)

## Qué hacer

1. **`src/lib/nativo.js`**:
   - `export const esNativo = () => Capacitor.isNativePlatform()` (de `@capacitor/core`).
   - `export function blobABase64(blob)`: devuelve una promesa con el contenido en base64
     **sin** el prefijo `data:...;base64,` (con `FileReader` o `blob.arrayBuffer()`; debe
     funcionar en Node 22 para la prueba).
   - `export async function compartirArchivo({ blob, nombre, titulo, texto })`:
     - En nativo: `Filesystem.writeFile({ path: nombre, data: base64, directory: Directory.Cache })`,
       luego `Share.share({ title: titulo, text: texto, files: [uri], dialogTitle: titulo })`.
       Devuelve `true`. Si el usuario cancela el diálogo (error cuyo mensaje contiene
       `cancel`), devuelve `false` sin tratarlo como error.
     - En web: si `navigator.canShare?.({ files: [file] })`, `navigator.share({ files: [file], title, text })`
       y devuelve `true`; si no, devuelve `false` (el llamador decide el plan B).
   - Errores reales (escritura o compartir fallidos) se propagan con `throw` para que la
     pantalla los muestre; nada de `catch` vacíos.
2. **`TodayProductionTab.jsx`**:
   - `handleDownloadPDF`: en nativo, `compartirArchivo` con el PDF (el diálogo de Android
     permite guardarlo en Archivos o Drive); en web, `doc.save(...)` como hoy.
   - `handleShareReport`: primero `compartirArchivo` con el PDF; si devuelve `false` **por no
     poder compartir archivos** (web sin soporte), el plan B actual (texto por
     `navigator.share` o enlace de WhatsApp). Si el usuario canceló en nativo, no hagas nada más.
   - Textos: `"Documento generado en RicoPan PWA de control familiar."` →
     `"Generado con RicoPan."` y `_Generado digitalmente desde RicoPan PWA_` →
     `_Generado con RicoPan_`.
3. **`src/main.jsx`**: no registres el *service worker* cuando `esNativo()`; en nativo, si ya
   hay uno registrado de una versión anterior, des-regístralo
   (`navigator.serviceWorker.getRegistrations()` → `unregister()`), registrando el error con
   `console.warn` si falla.
4. **`src/App.jsx`**: oculta en nativo el acceso a la pantalla "Instalar RicoPan" (el botón o
   enlace que pone `setShowInstallScreen(true)`) y no muestres esa pantalla en nativo. Cambia
   `src="/real_croissant.jpg"` por `src="/img/pan-portada.jpg"` y su `alt` por `"Pan recién horneado"`.
5. **`public/sw.js`**: cambia las dos apariciones de `'/real_croissant.jpg'` por `'/img/pan-portada.jpg'`.
6. **Pruebas** `src/lib/nativo.test.js` (Vitest, entorno node; simula `@capacitor/core`,
   `@capacitor/filesystem` y `@capacitor/share` con `vi.mock`): `blobABase64` de un `Blob`
   conocido; en nativo escribe en `Directory.Cache` con el nombre dado y comparte la `uri`
   devuelta; cancelar devuelve `false`; un error de escritura se propaga; en web sin
   `navigator.canShare` devuelve `false` sin llamar a los plugins.

## Criterios de aceptación

- `npx vitest run src/lib/nativo.test.js` en verde (al menos 6 pruebas).
- `npx oxlint src/lib/nativo.js src/main.jsx src/App.jsx src/tabs/TodayProductionTab.jsx` sin errores nuevos.
- `grep -rn "real_croissant\|RicoPan PWA" src public` no devuelve nada.
- `grep -n "esNativo" src/main.jsx src/App.jsx src/tabs/TodayProductionTab.jsx` aparece en los tres.
- No cambia nada fuera de los archivos permitidos (ni `package.json`).

## Qué probará el humano

En la APK: "Descargar PDF" y "Compartir" en Producción abren el diálogo de Android con el PDF
(se puede guardar o enviar por WhatsApp); la web sigue descargando el PDF.
