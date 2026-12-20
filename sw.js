/* Ne'ala Hoops #14 — cache-first offline service worker (v12, FLEET-48) */
const CACHE_NAME = "neala-hoops-v12";
const CACHE_PREFIX = "neala-hoops-";
/* FLEET-48 #30: install-blocking CORE keeps only what first paint needs;
   big icons are runtime-cached on first fetch instead. */
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon.svg",
  "./icon-192.png"
];

self.addEventListener("install", (event) => {
  /* FLEET-48 #40: per-asset precache — one failed asset can't brick the install. */
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.allSettled(CORE_ASSETS.map((url) => cache.add(url))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response && response.ok && new URL(request.url).origin === self.location.origin) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      }).catch(() => {
        if (request.mode === "navigate") return caches.match("./index.html", { ignoreSearch: true });
        return Response.error();
      });
    })
  );
});
