// RicoPan Service Worker — v19
// Estrategia:
//  - Precache del app shell en install (la app abre incluso offline)
//  - Network-first para navegación (HTML) — fallback a index.html cacheado
//  - Cache-first para assets estáticos del build (JS, CSS, imágenes)
//  - Network-first para Supabase (intentar fresh, fallback solo en offline real)
//
// v9: OLA 1 critical sync fixes
//     - sales/gastos/stock/panes ahora encolan offline correctamente
//     - nuevas tablas ventas_casa sincronizando a Supabase
//     - timezone local para fechas (no más UTC drift)
//     - generateMockHistory removido (ya no hay datos falsos)
//
// v10: OLA 2 audit + guardrails
//      - handleDeleteSeller ahora distingue offline vs RLS y hace rollback optimista
//      - handleAddSellerSubmit encola offline y muestra error claro en RLS
//      - useEffect del vendedor auto-select ya no depende del array derivado allVendedores
//      - oxlint guardrails activados (no-use-before-define, react/rules-of-hooks)
//
// v11: Fix Libreta sort
//      - Libreta ahora ordena por fecha del registro (YYYY-MM-DD), no por timestamp
//        de creación. Backdatear un movimiento viejo lo muestra donde corresponde.
//
// v12: Draft persistence en Entregar/Recibir
//      - El form guarda cantidades tipeadas en localStorage (key 'ricopan_draft_planilla')
//      - Si el usuario sale de la app y vuelve, recupera el borrador
//      - Banner "Borrador restaurado" + botón "Descartar" para limpiar
//      - Se borra automáticamente al guardar exitosamente
//      - NO se sincroniza a Supabase — es estrictamente local del device
//      - Se descarta si tiene más de 7 días
//
// v13: Fix bug de restauración + borrador cross-device
//      - Bug: el useEffect de auto-fill de vendedor sobreescribía las
//        cantidades recién hidratadas. Fix: skip auto-fill mientras
//        isHydratingRef.current === true.
//      - Cross-device: columnas draft + draft_saved_at en vendedores.
//        El borrador ahora se sube a Supabase (debounced 1.5s, offline-queue)
//        así si abrís la app en otro device ves lo mismo que dejaste.
//        LWW (Last Write Wins) por timestamp savedAt.
//
// v14: Fix bug crítico de auto-limpieza
//      - El useEffect de auto-save llamaba a localStorage.removeItem
//        cuando las cantidades estaban vacías. Eso pasaba apenas
//        visitabas la pestaña Entregar (deliverQuantities empieza {})
//        → borrador borrado apenas se visitaba la pestaña, antes de
//        que el usuario escribiera nada.
//      - Fix: cuando no hay contenido nuevo, NO borrar localStorage.
//        Solo clearPlanillaDraft (save exitoso o botón Descartar)
//        limpia el borrador explícitamente.
//
// v15: Cloud-first borrador + realtime cross-device
//      - El cloud (Supabase vendedores.draft) ahora es la fuente de
//        verdad primaria. Cada keystroke → debounced 500ms → Supabase.
//      - Realtime subscription: si OTRO device guarda un borrador,
//        este lo ve casi en vivo.
//      - LWW conflict resolution por draft_saved_at.
//      - localStorage queda como caché offline + primera carga
//        instantánea (sin esperar el fetch).
//      - Si NO hay localStorage al abrir la app, baja el draft del
//        cloud directo.
//
// v16: Fix bug crítico 'valor vuelve a 0 al refrescar'
//      - El auto-fill effect pisaba las cantidades recién restauradas
//        cuando React re-renderizaba después de la hidratación (el
//        flag draftJustHydratedRef se limpiaba demasiado temprano).
//      - Nuevo mecanismo: draftAppliedVendorRef + draftAppliedDateRef.
//        Mientras el vendor+date coincidan con los del borrador
//        restaurado, el auto-fill NO toca las cantidades.
//      - El flag se limpia explícitamente cuando:
//        * El usuario cambia de vendedor (handleVendorChange)
//        * El usuario cambia la fecha
//        * El usuario empieza a tipear (Live setters)
//        * clearPlanillaDraft() (save exitoso)
//      - Live setters (setDeliverQuantitiesLive, etc.) son wrappers
//        que limpian la protección antes de aplicar el cambio.
//
// v17: Quitar notificación 'Borrador restaurado'
//      - El cloud es la fuente de verdad, cada cambio se sube inmediato.
//        El concepto de 'borrador restaurado' no aplica más — el form
//        siempre refleja lo que está en la nube, no algo 'recuperado'.
//      - Removido: banner amarillo + botón 'Descartar' + state
//        draftRestored + setTimeout + import en DeliverReceiveTab.
//
// v18: Fix crítico TDZ 'draftAppliedForVendorRef is not defined'
//      - En el refactor anterior renombré draftAppliedForVendorRef →
//        draftAppliedVendorRef pero quedaron 2 referencias al nombre
//        viejo (líneas 268 y 327, en el realtime subscription y en
//        el auto-save effect).
//      - Eso rompía cualquier onClick en producción. Fix: replace_all.
//
// v21: Fix Recibir NO carga entrega matutina + Libreta pisa fecha
//      - Bug raíz 1: el auto-fill effect de Recibir estaba protegido
//        por 'hasUserContent', que confundía lo que el usuario tipeó
//        en Entregar (borrador) con contenido que debe preservarse en
//        Recibir. Resultado: al ir a Recibir con entrega matutina
//        guardada, NO se cargaban las cantidades.
//      - Fix: separar el efecto en dos casos explícitos:
//        CASO A (Recibir): SIEMPRE cargar la entrega matutina (es el
//          dato de referencia del form). El usuario puede tipear
//          devoluciones encima, eso NO se pisa.
//        CASO B (Entregar): proteger borrador vivo del usuario. Solo
//          precargar si el form está vacío Y no hay borrador hidratado.
//      - Bug raíz 2: cuando el usuario tocaba 'Liquidar' en la Libreta
//        sobre una entrega pendiente del 18, goToDeliver no pasaba la
//        fecha. Como DeliverReceiveTab tiene deliverDate inicializado
//        con getTodayDateString() (HOY = 22), el auto-fill buscaba
//        activeDelivery con fecha 22 y no encontraba nada → form en 0.
//      - Fix: goToDeliver ahora acepta 'fecha' opcional y la propaga
//        a setDeliverDate antes de cambiar de tab.
//
// v20: Fix Recibir no auto-cargaba entrega matutina
//      - Bug colateral de v19: quitar deliverSubTab/vendedorDeliveries
//        de las deps del auto-fill rompió el flujo normal — el usuario
//        guardaba entrega matutina en 'Entregar', iba a 'Recibir' y
//        NO se cargaban las cantidades de la entrega matutina para
//        poder liquidar.
//      - Fix: restaurar las deps completas + agregar protección de
//        'form ya tiene contenido del usuario'. El auto-fill ahora
//        corre con deps normales, PERO si deliverQuantities o
//        returnQuantities ya tienen algo (usuario tipeó o se hidrató
//        un borrador), NO los pisa. Solo carga cuando el form está
//        vacío (primera visita a este vendor/date).
//
// v19: Fix sub-tab navega pisa el borrador
//      - Bug: tipear 5 en Entregar, ir a Recibir, volver → 5 desaparecía.
//        Root cause: el auto-fill effect tenía deliverSubTab y
//        vendedorDeliveries en sus deps. Cada cambio de sub-tab o cada
//        fetch de deliveries reseteaba deliverQuantities a {} (cuando
//        no había activeDelivery) o a la entrega matutina (cuando sí).
//      - Fix: el auto-fill SOLO corre cuando cambia selectedVendedorId
//        o deliverDate. Sub-tab y fetch de deliveries ya no lo activan.
//      - Si NO hay activeDelivery para el vendor/date actual, NO toca
//        las cantidades — respeta lo que esté en el form (borrador).

const CACHE_VERSION = 'ricopan-v21'
const STATIC_CACHE = `${CACHE_VERSION}-static`
const RUNTIME_CACHE = `${CACHE_VERSION}-runtime`

// App shell mínimo: lo necesario para que la app abra offline
const APP_SHELL = [
  '/',
  '/index.html',
  '/manifest.json',
  '/favicon.svg',
  '/favicon-16.png',
  '/favicon-32.png',
  '/apple-touch-icon.png',
  '/icon-192.png',
  '/icon-512.png',
  '/icon-512-maskable.png',
  '/img/pan-portada.jpg'
]

// Forzar activación inmediata del SW cuando hay una versión nueva
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  )
})

// Limpiar versiones anteriores de caché y tomar control de los clientes
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key !== STATIC_CACHE && key !== RUNTIME_CACHE)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)

  // Solo manejar GET
  if (request.method !== 'GET') return

  // 1. Supabase: nunca cachear, dejar pasar siempre
  if (url.hostname.includes('supabase.co')) {
    return
  }

  // 2. Solo same-origin
  if (url.origin !== self.location.origin) {
    return
  }

  // 3. Navegación (HTML): network-first con fallback a index.html cacheado
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          // Cachear copia de la navegación para offline
          const clone = response.clone()
          caches.open(RUNTIME_CACHE).then((c) => c.put(request, clone))
          return response
        })
        .catch(() => caches.match('/index.html').then((r) =>
          r || new Response('Sin conexión y sin caché disponible.', { status: 503 })
        ))
    )
    return
  }

  // 4. Assets estáticos: cache-first, fallback a network, fallback a shell
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached
      return fetch(request)
        .then((response) => {
          // Solo cachear respuestas válidas y del mismo origin
          if (response && response.status === 200 && response.type === 'basic') {
            const clone = response.clone()
            caches.open(RUNTIME_CACHE).then((c) => c.put(request, clone))
          }
          return response
        })
        .catch(() => {
          // Si falla todo, devolver un fallback genérico para imágenes
          if (request.destination === 'image') {
            return caches.match('/img/pan-portada.jpg')
          }
          return new Response('Recurso no disponible offline.', { status: 503 })
        })
    })
  )
})

// Permitir que la app le pida al SW saltar espera cuando hay una versión nueva
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting()
  }
})
