// La compilación sustituye VERSION y FILES. Toda la app se guarda en el móvil: después no hace falta red.
const VERSION = "959823df4cff";
const FILES = ["./","./assets/hanken-grotesk-cyrillic-ext-wght-normal-D_UHSL_T.woff2","./assets/hanken-grotesk-latin-ext-wght-normal-Dg-wlmqe.woff2","./assets/hanken-grotesk-latin-wght-normal-CaVRRdDk.woff2","./assets/hanken-grotesk-vietnamese-wght-normal-CHiFlh_0.woff2","./assets/index-CIjWIbXa.js","./assets/index-yLW1vcSr.css","./assets/sql-wasm-browser-Bu87Kycj.wasm","./icons/192.png","./icons/512.png","./icons/apple.png","./icons/maskable.png","./manifest.webmanifest","./tema.js","./widget/balance.js"];
const CACHE = `balance-${VERSION}`;

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: "reload" })))));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith("balance-") && key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  if (event.data === "actualizar") self.skipWaiting();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const saved = request.mode === "navigate" ? await cache.match("./") : await cache.match(request, { ignoreSearch: true });
      return saved ?? fetch(request);
    }),
  );
});
