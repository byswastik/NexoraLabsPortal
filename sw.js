/**
 * Nexora OS - Progressive Web App Service Worker
 * Employs a runtime-caching scheme to deliver sub-100ms load speeds and full offline capability.
 */

const CACHE_VERSION = 3;
const CACHE_NAME = `nexora-core-v${CACHE_VERSION}`;
const GAME_CACHE_NAME = `nexora-games-v${CACHE_VERSION}`;

const PRECACHE_ASSETS = [
  '/',
  '/index.html',
  '/robots.txt',
  '/sitemap.xml',
  '/offline.html',
  '/games/active/cyber-drifter-2099/index.html',
  '/games/active/neon-knight/index.html',
  '/games/active/cosmic-swarm/index.html'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[ Service Worker ] Pre-caching core portal shell...');
      return cache.addAll(PRECACHE_ASSETS);
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME && key !== GAME_CACHE_NAME) {
            console.log('[ Service Worker ] Deleting obsolete cache registry:', key);
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);

  if (e.request.method !== 'GET' || !url.protocol.startsWith('http')) return;
  if (url.origin !== self.location.origin) return;

  if (url.pathname.startsWith('/games/active/')) {
    e.respondWith(
      caches.match(e.request).then((cachedResponse) => {
        const fetchPromise = fetch(e.request).then((networkResponse) => {
          if (networkResponse.status === 200) {
            const clone = networkResponse.clone();
            caches.open(GAME_CACHE_NAME).then((cache) => cache.put(e.request, clone));
          }
          return networkResponse;
        }).catch(() => {});
        
        if (cachedResponse) {
          return cachedResponse;
        }

        return fetchPromise.catch(() => {
          if (e.request.mode === 'navigate') {
            return caches.match('/offline.html');
          }
        });
      })
    );
    return;
  }

  if (PRECACHE_ASSETS.includes(url.pathname) || url.pathname.endsWith('.xml') || url.pathname.endsWith('.txt')) {
    e.respondWith(
      fetch(e.request)
        .then((response) => {
          if (response.status === 200) {
            const resClone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(e.request, resClone));
          }
          return response;
        })
        .catch(() => caches.match(e.request).then(res => res || caches.match('/offline.html')))
    );
    return;
  }

  e.respondWith(
    caches.match(e.request).then((cachedResponse) => {
      if (cachedResponse) {
        fetch(e.request).then((networkResponse) => {
          if (networkResponse.status === 200) {
            caches.open(CACHE_NAME).then((cache) => cache.put(e.request, networkResponse));
          }
        }).catch(() => {});
        return cachedResponse;
      }

      return fetch(e.request)
        .then((response) => {
          if (!response || response.status !== 200 || (response.type !== 'basic' && response.type !== 'cors')) {
            return response;
          }
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(e.request, clone));
          return response;
        })
        .catch(() => {
          if (e.request.mode === 'navigate') {
            return caches.match('/offline.html');
          }
        });
    })
  );
});
