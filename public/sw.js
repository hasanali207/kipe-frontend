/* =====================================================================
   COTEX service worker: makes the website and dashboard work offline.

   - Pages:        network first, then the saved copy, then /offline
   - App files:    /_next/static, icons, fonts -> saved once, served from the device
   - Images:       shown from the device, refreshed in the background
   - API reads:    GET /api/v1/... -> network first, saved copy when offline
                   (marked with the header "x-cotex-offline: 1")
   - API writes:   never cached; the app keeps them in its outbox (lib/offline/outbox.ts)

   Bump VERSION when this file changes so old caches are removed.
   ===================================================================== */

const VERSION = "cotex-v1";
const PAGES = `${VERSION}-pages`;
const STATIC = `${VERSION}-static`;
const IMAGES = `${VERSION}-images`;
const API = `${VERSION}-api`;

const OFFLINE_URL = "/offline";
const PRECACHE = [OFFLINE_URL, "/", "/tracking", "/contact", "/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png"];

// API reads that must never be kept on the device
const API_NEVER_CACHE = [/\/auth\//, /\/refresh-token/, /\/logout/, /\/media/];

const MAX_API_ENTRIES = 300;
const MAX_IMAGE_ENTRIES = 150;
const MAX_PAGE_ENTRIES = 80;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(PAGES)
      .then((cache) => Promise.all(PRECACHE.map((url) => cache.add(url).catch(() => undefined))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((key) => !key.startsWith(VERSION)).map((key) => caches.delete(key)));
      if (self.registration.navigationPreload) await self.registration.navigationPreload.enable();
      await self.clients.claim();
    })(),
  );
});

// Messages from the app
self.addEventListener("message", (event) => {
  const type = event.data && event.data.type;

  // logout / login as someone else: forget saved API answers (they belong to the previous user)
  if (type === "CLEAR_USER_DATA") {
    event.waitUntil(caches.delete(API));
  }

  // "a new version is ready" -> the user clicked "Update"
  if (type === "SKIP_WAITING") self.skipWaiting();
});

// Background sync (Chrome / Android): ask open pages to send the outbox
self.addEventListener("sync", (event) => {
  if (event.tag === "cotex-outbox") {
    event.waitUntil(
      self.clients.matchAll({ includeUncontrolled: true, type: "window" }).then((clients) => {
        clients.forEach((client) => client.postMessage({ type: "FLUSH_OUTBOX" }));
      }),
    );
  }
});

const trim = async (cacheName, max) => {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  if (keys.length > max) await Promise.all(keys.slice(0, keys.length - max).map((key) => cache.delete(key)));
};

const isApiRead = (url, request) =>
  request.method === "GET" && /\/api\/v1\//.test(url.pathname) && !API_NEVER_CACHE.some((rule) => rule.test(url.pathname));

self.addEventListener("fetch", (event) => {
  const { request } = event;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // ---------- API reads (same origin or the backend's own domain) ----------
  if (isApiRead(url, request)) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(API);
        try {
          const response = await fetch(request);
          if (response.ok) {
            cache.put(request, response.clone());
            trim(API, MAX_API_ENTRIES);
          }
          return response;
        } catch (error) {
          const saved = await cache.match(request);
          if (saved) {
            const headers = new Headers(saved.headers);
            headers.set("x-cotex-offline", "1");
            return new Response(await saved.blob(), { status: saved.status, statusText: saved.statusText, headers });
          }
          return new Response(
            JSON.stringify({ success: false, offline: true, message: "Offline: no saved copy of this data yet." }),
            { status: 503, headers: { "Content-Type": "application/json", "x-cotex-offline": "1" } },
          );
        }
      })(),
    );
    return;
  }

  // everything below is for this site only
  if (url.origin !== self.location.origin) return;

  // ---------- pages ----------
  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        const cache = await caches.open(PAGES);
        try {
          const preload = await event.preloadResponse;
          const response = preload || (await fetch(request));
          if (response.ok && response.type === "basic") {
            cache.put(request, response.clone());
            trim(PAGES, MAX_PAGE_ENTRIES);
          }
          return response;
        } catch (error) {
          return (
            (await cache.match(request, { ignoreSearch: true })) ||
            (await cache.match(OFFLINE_URL)) ||
            new Response("Offline", { status: 503, headers: { "Content-Type": "text/plain" } })
          );
        }
      })(),
    );
    return;
  }

  // Next.js data for client navigation (RSC): network first, saved copy offline
  if (url.searchParams.has("_rsc") || request.headers.get("RSC") === "1") {
    event.respondWith(
      (async () => {
        const cache = await caches.open(PAGES);
        try {
          const response = await fetch(request);
          if (response.ok) cache.put(request, response.clone());
          return response;
        } catch (error) {
          const saved = await cache.match(request);
          if (saved) return saved;
          throw error;
        }
      })(),
    );
    return;
  }

  // ---------- app files: never change once built ----------
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/") || /\.(woff2?|ttf)$/.test(url.pathname)) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(STATIC);
        const saved = await cache.match(request);
        if (saved) return saved;
        const response = await fetch(request);
        if (response.ok) cache.put(request, response.clone());
        return response;
      })(),
    );
    return;
  }

  // ---------- images: from the device, refreshed in the background ----------
  if (request.destination === "image" || /\.(png|jpe?g|webp|gif|svg|avif|ico)$/.test(url.pathname)) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(IMAGES);
        const saved = await cache.match(request);
        const network = fetch(request)
          .then((response) => {
            if (response.ok) {
              cache.put(request, response.clone());
              trim(IMAGES, MAX_IMAGE_ENTRIES);
            }
            return response;
          })
          .catch(() => saved);
        return saved || network;
      })(),
    );
  }
});
