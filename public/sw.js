const CACHE = "snd-cache-v3";
const APP_SHELL = [
  "/",
  "/quotes",
  "/quotes/__offline_shell__",
  "/invoices",
  "/invoices/__offline_shell__",
  "/clients",
  "/projects",
  "/fleet",
  "/settings",
  "/manifest.webmanifest",
  "/brand/logo.png",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/maskable-512.png",
  "/icons/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      Promise.allSettled(
        APP_SHELL.map((url) =>
          cache.add(new Request(url, { cache: "reload" }))
        )
      )
    )
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names.filter((name) => name !== CACHE).map((name) => caches.delete(name))
        )
      )
      .then(() => self.clients.claim())
  );
});

function isAssetRequest(url) {
  return (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname.startsWith("/brand/") ||
    /\.(?:css|js|json|png|jpg|jpeg|gif|webp|svg|ico|woff2?|ttf)$/.test(
      url.pathname
    )
  );
}

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;

  const response = await fetch(request);
  if (response.ok) {
    const cache = await caches.open(CACHE);
    cache.put(request, response.clone());
  }
  return response;
}

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  const url = new URL(request.url);

  try {
    const response = await fetch(request);
    if (response.ok) {
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    const cached = await cache.match(request);
    if (cached) return cached;

    const pathnameCached = await cache.match(url.pathname);
    if (pathnameCached) return pathnameCached;

    if (request.mode === "navigate") {
      if (url.pathname.startsWith("/quotes/")) {
        return (
          cache.match("/quotes/__offline_shell__") ||
          cache.match("/quotes") ||
          Response.error()
        );
      }

      if (url.pathname.startsWith("/invoices/")) {
        return (
          cache.match("/invoices/__offline_shell__") ||
          cache.match("/invoices") ||
          Response.error()
        );
      }

      return cache.match("/") || Response.error();
    }

    return Response.error();
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    isAssetRequest(url) ? cacheFirst(request) : networkFirst(request)
  );
});
