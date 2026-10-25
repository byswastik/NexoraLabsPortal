/**
 * Nexora Platform - Enterprise PWA Service Worker (v2.1.0)
 * - Decoupled Cache Hierarchy (Shell vs Assets vs Games Vault)
 * - Lie-Fi Resilient Network-First Navigation with 2.5s Timeout
 * - Stale-While-Revalidate for Games with Query Parameter Agnosticism (ignoreSearch: true)
 * - Controlled Bounded Concurrency Sync for 100% Offline Arcade Vault (PRECACHE_ALL_GAMES / SYNC_OFFLINE_VAULT)
 * - LRU Eviction Bound on Assets Cache
 */

const SHELL_VERSION = 'v2.1.0';
const SHELL_CACHE = `nexora-shell-${SHELL_VERSION}`;
const ASSETS_CACHE = 'nexora-assets-v1';
const GAMES_CACHE = 'nexora-games-v1';

const PRECACHE_SHELL = [
  '/',
  '/offline.html',
  '/manifest.webmanifest',
  '/favicon.svg',
  '/games/shared/nexora-sdk.js',
  '/games/shared/protocol.js',
  '/games/shared/nexora-audio.js',
  '/games/shared/nexora-juice.js',
  '/games/shared/nexora-touch.js',
  '/games/shared/vendor/matter.min.js'
];

// ── 1. Install Lifecycle ────────────────────────────────────────────────
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE)
      .then((cache) => cache.addAll(PRECACHE_SHELL))
      .then(() => self.skipWaiting())
  );
});

// ── 2. Activate Lifecycle: Purge ONLY Obsolete Shell Caches ─────────────
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          // Preserve GAMES_CACHE and ASSETS_CACHE; only purge old shell caches!
          if (key.startsWith('nexora-shell-') && key !== SHELL_CACHE) {
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// ── 3. Helper: LRU Cache Trimmer ────────────────────────────────────────
async function trimCache(cacheName, maxItems = 150) {
  try {
    const cache = await caches.open(cacheName);
    const keys = await cache.keys();
    if (keys.length > maxItems) {
      await cache.delete(keys[0]);
      trimCache(cacheName, maxItems);
    }
  } catch (_) {}
}

// ── 4. Offline Vault Sync with Concurrency Limit ────────────────────────
self.addEventListener('message', (event) => {
  const data = event.data || {};
  
  if ((data.type === 'SYNC_OFFLINE_VAULT' || data.type === 'PRECACHE_ALL_GAMES') && Array.isArray(data.urls)) {
    event.waitUntil(
      (async () => {
        const cache = await caches.open(GAMES_CACHE);
        const urls = data.urls;
        const total = urls.length;
        let completed = 0;
        const concurrency = 4;
        
        // Channel to stream download progress back to UI
        const reportProgress = (slug) => {
          completed++;
          if (event.source && typeof event.source.postMessage === 'function') {
            event.source.postMessage({
              type: 'VAULT_SYNC_PROGRESS',
              payload: { completed, total, currentSlug: slug }
            });
          }
        };

        // Worker queue for bounded concurrency
        async function worker(urlQueue) {
          while (urlQueue.length > 0) {
            const url = urlQueue.shift();
            try {
              const res = await fetch(url, { credentials: 'same-origin', cache: 'reload' });
              if (res && res.status === 200) {
                await cache.put(url, res.clone());
              }
            } catch (_) {
              // Silently retry or continue
            }
            const slug = url.split('/').slice(-2, -1)[0] || url;
            reportProgress(slug);
          }
        }

        const queue = [...urls];
        const workers = Array.from({ length: concurrency }, () => worker(queue));
        await Promise.all(workers);

        const completeMsg = {
          type: 'VAULT_SYNC_COMPLETE',
          payload: { total, completed }
        };
        const readyMsg = {
          type: 'NEXORA_OFFLINE_VAULT_READY',
          payload: { cachedCount: completed, total }
        };

        if (event.source && typeof event.source.postMessage === 'function') {
          try {
            event.source.postMessage(completeMsg);
            event.source.postMessage(readyMsg);
          } catch (_) {}
        }
        if (self.clients && typeof self.clients.matchAll === 'function') {
          self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
            clients.forEach((c) => {
              if (c !== event.source && typeof c.postMessage === 'function') {
                try {
                  c.postMessage(completeMsg);
                  c.postMessage(readyMsg);
                } catch (_) {}
              }
            });
          }).catch(() => {});
        }
      })()
    );
  }
});

// ── 5. Fetch Router ─────────────────────────────────────────────────────
self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);

  if (req.method !== 'GET' || !url.protocol.startsWith('http')) return;
  if (url.origin !== self.location.origin) return;

  // Route A: Game Packages & Shared Engines (/games/*)
  // Stale-While-Revalidate with Seed-Agnostic URL Matching
  if (url.pathname.startsWith('/games/')) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(GAMES_CACHE);
        
        // 1. Try exact match, then query-agnostic match
        let cached = await cache.match(req);
        if (!cached) {
          cached = await cache.match(req, { ignoreSearch: true });
        }
        if (!cached && url.pathname.match(/^\/games\/active\/[^/]+(\/)?$/)) {
          const normalizedUrl = url.pathname.replace(/\/?$/, '/index.html');
          cached = await cache.match(normalizedUrl, { ignoreSearch: true });
        }
        // 2. Also search shell cache for shared engines (nexora-sdk, matter, audio, etc.)
        if (!cached) {
          cached = await caches.match(req, { ignoreSearch: true });
        }

        // 3. Background Revalidation
        const networkFetch = fetch(req)
          .then((networkRes) => {
            if (networkRes && networkRes.status === 200) {
              cache.put(req, networkRes.clone());
            }
            return networkRes;
          })
          .catch(async () => {
            if (cached) return cached;
            // Prevent returning HTML error document for JavaScript dependencies
            if (url.pathname.endsWith('.js')) {
              return new Response('/* Offline: module not cached */', {
                status: 503,
                headers: { 'Content-Type': 'application/javascript' }
              });
            }
            // Return structured offline fallback if game page completely missing
            return caches.match('/offline.html');
          });

        return cached || networkFetch;
      })()
    );
    return;
  }

  // Route B: Navigation Requests (SPA Shell)
  // Network-First with 2.5s Lie-Fi Timeout
  if (req.mode === 'navigate' || req.headers.get('Accept')?.includes('text/html')) {
    event.respondWith(
      (async () => {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 2500);

        try {
          const networkRes = await fetch(req, { signal: controller.signal });
          clearTimeout(timeout);
          if (networkRes && networkRes.status === 200) {
            const shellCache = await caches.open(SHELL_CACHE);
            shellCache.put(req, networkRes.clone());
          }
          return networkRes;
        } catch (_) {
          clearTimeout(timeout);
          const cachedReq = await caches.match(req);
          if (cachedReq) return cachedReq;
          const cachedShell = await caches.match('/');
          if (cachedShell) return cachedShell;
          return caches.match('/offline.html');
        }
      })()
    );
    return;
  }

  // Route C: Static Hashed Assets (/assets/*) & Thumbnails (/thumbs/*)
  if (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/thumbs/')) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(ASSETS_CACHE);
        const cached = await cache.match(req);
        
        if (cached) {
          // For thumbnails, revalidate in background; for hashed assets, return cached directly
          if (url.pathname.startsWith('/thumbs/')) {
            fetch(req).then((res) => {
              if (res && res.status === 200) cache.put(req, res.clone());
            }).catch(() => {});
          }
          return cached;
        }

        try {
          const networkRes = await fetch(req);
          if (networkRes && networkRes.status === 200) {
            cache.put(req, networkRes.clone());
            trimCache(ASSETS_CACHE, 150);
          }
          return networkRes;
        } catch (_) {
          return cached;
        }
      })()
    );
    return;
  }

  // Route D: Default Network with Cache Fallback
  event.respondWith(
    fetch(req)
      .then(async (res) => {
        if (res && res.status === 200) {
          const cache = await caches.open(ASSETS_CACHE);
          cache.put(req, res.clone());
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});
