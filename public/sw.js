/**
 * Nexora Platform - Progressive Web App Service Worker (P1-46)
 * Employs Network-First with Cache Fallback for navigation routes,
 * Cache-First for static hashed assets, and Stale-While-Revalidate for game packages.
 * Automatically cleans up obsolete cache versions on activate.
 */

const CACHE_VERSION = 'v1.1.0';
const SHELL_CACHE = `nexora-shell-${CACHE_VERSION}`;
const ASSETS_CACHE = `nexora-assets-${CACHE_VERSION}`;
const GAMES_CACHE = `nexora-games-${CACHE_VERSION}`;

const PRECACHE_ASSETS = [
  '/',
  '/offline.html',
  '/manifest.webmanifest',
  '/favicon.svg',
  '/robots.txt',
  '/sitemap.xml'
];

// Install: Cache core offline fallback and shell assets
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE)
      .then((cache) => cache.addAll(PRECACHE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

// Activate: Purge obsolete cache buckets immediately and claim clients
self.addEventListener('activate', (event) => {
  const activeCaches = [SHELL_CACHE, ASSETS_CACHE, GAMES_CACHE];

  event.waitUntil(
    caches.keys()
      .then((keys) => {
        return Promise.all(
          keys
            .filter((key) => !activeCaches.includes(key))
            .map((key) => caches.delete(key))
        );
      })
      .then(() => self.clients.claim())
  );
});

// Fetch: Strategy routing based on request type
self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);

  // Only handle GET requests from same origin
  if (req.method !== 'GET' || !url.protocol.startsWith('http')) return;
  if (url.origin !== self.location.origin) return;

  // 1. Navigations & HTML Pages (Network-First to prevent stale SPA white screens)
  if (req.mode === 'navigate' || req.headers.get('Accept')?.includes('text/html')) {
    event.respondWith(
      fetch(req)
        .then((networkRes) => {
          if (networkRes && networkRes.status === 200) {
            const clone = networkRes.clone();
            caches.open(SHELL_CACHE).then((cache) => cache.put(req, clone));
          }
          return networkRes;
        })
        .catch(() => {
          return caches.match(req).then((cached) => {
            return cached || caches.match('/offline.html');
          });
        })
    );
    return;
  }

  // 2. Game Files (/games/*) - Stale-While-Revalidate
  if (url.pathname.startsWith('/games/')) {
    event.respondWith(
      caches.open(GAMES_CACHE).then((cache) => {
        return cache.match(req).then((cachedResponse) => {
          const fetchPromise = fetch(req)
            .then((networkResponse) => {
              if (networkResponse && networkResponse.status === 200) {
                cache.put(req, networkResponse.clone());
              }
              return networkResponse;
            })
            .catch(() => cachedResponse);

          return cachedResponse || fetchPromise;
        });
      })
    );
    return;
  }

  // 3. Static Hashed Assets (/assets/*) & Images (/thumbs/*) - Cache-First
  if (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/thumbs/')) {
    event.respondWith(
      caches.open(ASSETS_CACHE).then((cache) => {
        return cache.match(req).then((cachedResponse) => {
          if (cachedResponse) {
            return cachedResponse;
          }
          return fetch(req)
            .then((networkResponse) => {
              if (networkResponse && networkResponse.status === 200) {
                cache.put(req, networkResponse.clone());
              }
              return networkResponse;
            })
            .catch(() => cachedResponse);
        });
      })
    );
    return;
  }

  // 4. Default: Network with Cache Fallback
  event.respondWith(
    caches.match(req).then((cached) => {
      return (
        cached ||
        fetch(req).then((networkRes) => {
          if (networkRes && networkRes.status === 200) {
            const clone = networkRes.clone();
            caches.open(ASSETS_CACHE).then((cache) => cache.put(req, clone));
          }
          return networkRes;
        })
      );
    })
  );
});
