// La compilación sustituye VERSION y FILES. Toda la app se guarda en el móvil: después no hace falta red.
const VERSION = "3c70905e40b6";
const FILES = ["./","./assets/hanken-grotesk-cyrillic-ext-wght-normal-D_UHSL_T.woff2","./assets/hanken-grotesk-latin-ext-wght-normal-Dg-wlmqe.woff2","./assets/hanken-grotesk-latin-wght-normal-CaVRRdDk.woff2","./assets/hanken-grotesk-vietnamese-wght-normal-CHiFlh_0.woff2","./assets/index-CrZgRXaz.css","./assets/index-Dqz9dszK.js","./assets/pdf-Dtn7RWci.js","./assets/pdf.worker.min-B5Yc7dP4.mjs","./assets/sql-wasm-browser-Bu87Kycj.wasm","./assets/src-BV7oE129.js","./icons/192.png","./icons/512.png","./icons/apple.png","./icons/maskable.png","./licencias.html","./manifest.webmanifest","./privacidad.html","./tema.js","./widget/balance.js"];
const CACHE = `balance-${VERSION}`;
// El lector no cambia con cada versión de la app: se conserva hasta que cambia él.
const READER = "lector-7.0.0-6.5.438";

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: "reload" })))));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => (key.startsWith("balance-") && key !== CACHE) || (key.startsWith("lector-") && key !== READER)).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  if (event.data === "actualizar") self.skipWaiting();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  if (new URL(request.url).pathname.includes("/lector/")) {
    event.respondWith(
      caches.open(READER).then(async (cache) => {
        const saved = await cache.match(request.url);
        if (saved) return saved;
        const response = await fetch(request);
        if (response.ok) await cache.put(request.url, response.clone());
        return response;
      }),
    );
    return;
  }
  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const saved = request.mode === "navigate" ? await cache.match("./") : await cache.match(request, { ignoreSearch: true });
      return saved ?? fetch(request);
    }),
  );
});
