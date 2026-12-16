const CACHE = "movviz-shell-v3";
const SHELL = ["/", "/manifest.json", "/icon.svg",
  "/brand/movviz-mobile-192.png", "/brand/movviz-mobile-512.png", "/brand/movviz-mobile-maskable-512.png"];
const SHELL_PATHS = new Set(SHELL);

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith("movviz-shell-") && k !== CACHE).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

// Only page loads and the shell files go through the worker: the cache exists
// so the shell still loads if the server is briefly down. Everything else
// (API, video streams, images, scripts) goes straight to the network. Relaying
// a request with respondWith(fetch()) makes Safari keep the response memory
// (WebKit bug 314187): on iPhone the endless video stream then grew the page
// until iOS killed and reloaded it — the player "returned to the home page".
self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(() => caches.match(request).then((r) => r ?? caches.match("/"))));
    return;
  }
  if (SHELL_PATHS.has(url.pathname)) {
    event.respondWith(fetch(request).catch(() => caches.match(request)));
  }
});
