/**
 * Nexora Platform - Progressive Web App Service Worker (v2.0)
 * - Game packages (/games/*) routed FIRST via Stale-While-Revalidate into GAMES_CACHE
 *   so 100% of games work offline on school Chromebooks / flights.
 * - Supports 1-click PRECACHE_ALL_GAMES message to download the full 50-game catalog (~260KB gzipped).
 * - Network-First with Cache Fallback for SPA shell navigation routes.
 * - Cache-First for static hashed assets (/assets/*, /thumbs/*).
 */

const CACHE_VERSION = 'v2.0.0';
const SHELL_CACHE = `nexora-shell-${CACHE_VERSION}`;
const ASSETS_CACHE = `nexora-assets-${CACHE_VERSION}`;
const GAMES_CACHE = `nexora-games-${CACHE_VERSION}`;

const PRECACHE_ASSETS = [
  '/',
  '/offline.html',
  '/manifest.webmanifest',
  '/favicon.svg',
  '/robots.txt',
  '/sitemap.xml',
  '/games/shared/nexora-sdk.js'
];

// Install: Cache core offline fallback, shell assets, and shared SDK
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

// Message: 1-Click Offline Arcade Vault Pre-Caching
self.addEventListener('message', (event) => {
  const data = event.data || {};
  if (data.type === 'PRECACHE_ALL_GAMES' && Array.isArray(data.urls)) {
    event.waitUntil(
      caches.open(GAMES_CACHE).then(async (cache) => {
        let cachedCount = 0;
        await Promise.allSettled(
          data.urls.map(async (u) => {
            try {
              const res = await fetch(u, { credentials: 'same-origin' });
              if (res && res.status === 200) {
                await cache.put(u, res.clone());
                cachedCount++;
              }
            } catch (e) {}
          })
        );
        if (event.source && typeof event.source.postMessage === 'function') {
          event.source.postMessage({
            type: 'NEXORA_OFFLINE_VAULT_READY',
            payload: { cachedCount, total: data.urls.length }
          });
        }
      })
    );
  }
});

// Fetch: Strategy routing based on request type
self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);

  // Only handle GET requests from same origin
  if (req.method !== 'GET' || !url.protocol.startsWith('http')) return;
  if (url.origin !== self.location.origin) return;

  // 1. Game Files & Shared Game Engines (/games/*) - Stale-While-Revalidate
  // MUST run BEFORE generic text/html check so /games/active/<slug>/index.html enters GAMES_CACHE!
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
            .catch(() => cachedResponse || caches.match('/offline.html'));

          return cachedResponse || fetchPromise;
        });
      })
    );
    return;
  }

  // 2. SPA Shell Navigations & HTML Pages (Network-First to prevent stale SPA white screens)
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
            return cached || caches.match('/') || caches.match('/offline.html');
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
