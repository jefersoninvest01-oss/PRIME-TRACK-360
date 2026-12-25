// PrimeTrack 360 — service worker (PWA modo motorista)
// Cache do app shell para abrir sem internet; dados (Appwrite/API)
// nunca sao cacheados: GPS/fila vivem no aparelho e sincronizam online.
// pois-brasil.json (base local OSM) entra no shell: mapa com pontos offline.
const CACHE = "primetrack360-v2";
const SHELL = ["./", "./index.html", "./manifest.webmanifest", "./pois-brasil.json", "./icons/icon-192.png", "./icons/icon-512.png"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) =>
    Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
  ).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  // Nunca cachear API, Appwrite, Overpass/OSRM ou tiles: dado real ou nada.
  if (url.pathname.startsWith("/api/") || url.origin !== self.location.origin) return;
  if (e.request.mode === "navigate") {
    // Network-first: versao nova quando ha internet, shell em cache offline.
    e.respondWith(fetch(e.request).then((r) => {
      const copy = r.clone();
      caches.open(CACHE).then((c) => c.put("./index.html", copy));
      return r;
    }).catch(() => caches.match("./index.html")));
    return;
  }
  e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then((r) => {
    const copy = r.clone();
    caches.open(CACHE).then((c) => c.put(e.request, copy));
    return r;
  })));
});
