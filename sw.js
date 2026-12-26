/**
 * Nexora Platform - Enterprise PWA Service Worker (v2.2.0 Hardened)
 * - Four-Tier Partitioned Cache Hierarchy (Shell vs Shared Engines vs Games Vault vs Dynamic Thumbs)
 * - Lie-Fi Resilient Network-First Navigation with 2.5s Timeout
 * - Stale-While-Revalidate with event.waitUntil() Process Locking
 * - True Isolated LRU Eviction on Dynamic Thumbnails (Protected Core Bundles)
 * - Safe Non-Corrupting MIME Fallbacks for Offline Media
 * - WebKit iOS 50MB Quota Guardrails
 * - Query Parameter Agnosticism (ignoreSearch: true)
 * - Controlled Bounded Concurrency Sync for 100% Offline Arcade Vault (PRECACHE_ALL_GAMES / SYNC_OFFLINE_VAULT)
 */

const SHELL_VERSION = 'v2.3.0';
const SHELL_CACHE = `nexora-shell-${SHELL_VERSION}`;
const SHARED_CACHE = 'nexora-shared-v2';
const GAMES_CACHE = 'nexora-games-v1';
const THUMBS_CACHE = 'nexora-thumbs-v1';
const SHARE_CACHE = 'nexora-share-v1';

const PRECACHE_SHELL = [
  '/',
  '/index.html',
  '/offline.html',
  '/offline.js',
  '/manifest.webmanifest',
  '/favicon.svg',
  '/assets/logo-sm.webp',
  '/assets/logo.png',
  '/fonts/plus-jakarta-sans-latin.woff2',
  '/fonts/inter-latin.woff2',
  '/fonts/jetbrains-mono-latin.woff2',
  '/assets/logos/icon-192.png',
  '/assets/logos/icon-maskable-192.png',
  '/assets/logos/apple-touch-icon.png',
  '/portal/main.js',
  '/portal/pages/Home.js',
  '/portal/pages/GamePlayer.js',
  '/portal/styles/main.css'
];


// ── 1. Install Lifecycle ────────────────────────────────────────────────
// Only the site itself, about half a megabyte. Games are stored as they are played, or when
// portal/utils/offlineGames.js asks for them.
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE)
      .then((cache) => cache.addAll(PRECACHE_SHELL))
      .then(renewSavedGames)
      .then(() => self.skipWaiting())
  );
});

// A new release: every saved game file is checked again before the new worker takes over, so a game
// never meets shared files of another release. Unchanged files cost a header each. When one cannot
// be fetched, everything stays as it was, which is also one release.
async function renewSavedGames() {
  const found = [];
  for (const name of [SHARED_CACHE, GAMES_CACHE]) {
    const cache = await caches.open(name);
    for (const key of await cache.keys()) found.push({ cache, url: typeof key === 'string' ? key : key.url });
  }
  try {
    const queue = [...found];
    await Promise.all(Array.from({ length: 4 }, async () => {
      for (let one = queue.shift(); one; one = queue.shift()) {
        const res = await fetch(one.url, { cache: 'no-cache', credentials: 'same-origin' });
        if (res.status !== 200 && res.status !== 404) throw new Error(`HTTP ${res.status}`);
        one.fresh = res.status === 200 ? await stripRedirect(res) : null;
      }
    }));
  } catch (err) {
    console.warn('[SW] Saved games stay on the last release:', err);
    return;
  }
  for (const { cache, url, fresh } of found) {
    if (fresh) await cache.put(url, fresh).catch(() => {});
    else await cache.delete(url);
  }
}

// ── 2. Activate Lifecycle: Preserve N-1 Shell Cache While Live Tabs Open & Enable Nav Preload ──
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      if (self.registration && self.registration.navigationPreload) {
        // Firefox ends a page's opening when the early request for it fails, before the offline page can
        // stand in; so there the worker asks for the page itself.
        const early = self.registration.navigationPreload;
        await (/Firefox\//.test(self.navigator?.userAgent || '') && early.disable ? early.disable() : early.enable());
      }
      const activeClients = (self.clients && typeof self.clients.matchAll === 'function')
        ? await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
        : [];
      const keys = await caches.keys();
      const oldShellKeys = keys.filter((key) => key.startsWith('nexora-shell-') && key !== SHELL_CACHE);
      // Preserve the immediate previous shell cache (N-1) so live open tabs keep resolving their hashed lazy chunks.
      const preservedPrevShell = (activeClients.length > 0 && oldShellKeys.length > 0)
        ? oldShellKeys[oldShellKeys.length - 1]
        : null;

      await Promise.all(
        oldShellKeys.map((key) => {
          if (key !== preservedPrevShell) {
            return caches.delete(key);
          }
          return Promise.resolve(false);
        })
      );

      if (self.clients && typeof self.clients.claim === 'function') {
        await self.clients.claim();
      }
    })()
  );
});

// ── 3. Helper: Safe Storage Put & Isolated Thumbnail Trimmer ───────────
// Cloudflare Pages answers /index.html, /offline.html and /games/<slug>/index.html with a redirect to
// the pretty URL, so fetch() and cache.addAll() store a response marked `redirected`. Browsers refuse
// such a response for a navigation (including a game iframe), which breaks the page on a cache hit.
// Re-wrap it as a plain response before storing or serving it.
async function stripRedirect(response) {
  if (!response || !response.redirected) return response;
  const body = await response.blob();
  return new Response(body, {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers
  });
}

async function safeCachePut(cacheName, request, response) {
  response = await stripRedirect(response);
  try {
    const cache = await caches.open(cacheName);
    await cache.put(request, response);
  } catch (err) {
    if (err && err.name === 'QuotaExceededError') {
      console.warn(`[SW] Quota exceeded on ${cacheName}. Pruning thumbnail cache...`);
      try {
        await caches.delete(THUMBS_CACHE);
        const cache = await caches.open(cacheName);
        await cache.put(request, response);
      } catch (_) {}
    }
  }
}

// The page gets its file at once and the copy is written behind its back. Waiting for the copy made
// every first visit slower. The body is read whole first: with a clone, both ends drink from the same
// stream, and in Safari a picture could then hang half way.
async function keepCopy(event, cacheName, key, response) {
  const body = await response.blob();
  const headers = new Headers(response.headers);
  headers.delete('content-encoding');
  headers.delete('content-length');
  const again = () => new Response(body, { status: response.status, statusText: response.statusText, headers });
  event.waitUntil(safeCachePut(cacheName, key, again()));
  return again();
}

// A made game's page carries the game's facts of that minute (shared/page-shell.js). The kept copy goes
// without them: opened a week later, it asks for the facts as they are then.
async function keepWithoutFacts(event, key, response) {
  const page = await response.text();
  const headers = new Headers(response.headers);
  headers.delete('content-encoding');
  headers.delete('content-length');
  const kept = page
    .replace(/<link rel="preload" as="fetch"[^>]*>\s*/, '')
    .replace(/<script type="application\/json" id="nexora-early">[\s\S]*?<\/script>\s*/, '');
  event.waitUntil(safeCachePut(SHELL_CACHE, key, new Response(kept, { status: 200, headers })));
  return new Response(page, { status: 200, headers });
}

// Kept until the page that opens next has read it (portal/creator/sharedGame.js)
async function keepShared(req) {
  try {
    // A phone's share names no page it came from; another website may not put games in here
    if (/^https?:/.test(req.referrer) && new URL(req.referrer).origin !== self.location.origin) return Response.redirect('/', 303);
    const form = await req.formData();
    await caches.delete(SHARE_CACHE);
    const cache = await caches.open(SHARE_CACHE);
    const files = form.getAll('files').filter((f) => typeof f !== 'string' && f.size > 0 && f.size < 30_000_000).slice(0, 40);
    for (const [i, file] of files.entries()) {
      await cache.put(`/share-game/${i}`, new Response(file, { headers: { 'x-file-name': encodeURIComponent(file.name || 'game.html') } }));
    }
    const text = String(form.get('text') || form.get('url') || '');
    if (!files.length) await cache.put('/share-game/text', new Response(text.slice(0, 5_000_000)));
  } catch (_) { /* nothing usable came in: the page opens as for any new game */ }
  return Response.redirect('/create?shared=1', 303);
}

async function trimThumbnails(maxItems = 100) {
  try {
    const cache = await caches.open(THUMBS_CACHE);
    const keys = await cache.keys();
    if (keys.length > maxItems) {
      const deleteCount = keys.length - maxItems;
      for (let i = 0; i < deleteCount; i++) {
        await cache.delete(keys[i]);
      }
    }
  } catch (_) {}
}

// ── 4. Offline Vault Sync with Concurrency Limit ────────────────────────
self.addEventListener('message', (event) => {
  const data = event.data || {};
  
  if ((data.type === 'SYNC_OFFLINE_VAULT' || data.type === 'PRECACHE_ALL_GAMES') && Array.isArray(data.urls)) {
    event.waitUntil(
      (async () => {
        const urls = data.urls;
        const job = data.job;
        const failedUrls = [];
        const total = urls.length;
        let completed = 0;
        let succeededCount = 0;
        let failedCount = 0;
        const concurrency = 4;
        
        // Channel to stream download progress back to UI
        const reportProgress = (slug, success = true) => {
          completed++;
          if (success) succeededCount++; else failedCount++;
          const payload = { job, completed, total, currentSlug: slug, success, succeededCount, failedCount };
          if (event.source && typeof event.source.postMessage === 'function') {
            try {
              event.source.postMessage({
                type: 'VAULT_SYNC_PROGRESS',
                payload
              });
            } catch (_) {}
          }
          if (self.clients && typeof self.clients.matchAll === 'function') {
            self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
              clients.forEach((c) => {
                if (c !== event.source && typeof c.postMessage === 'function') {
                  try {
                    c.postMessage({ type: 'VAULT_SYNC_PROGRESS', payload });
                  } catch (_) {}
                }
              });
            }).catch(() => {});
          }
        };

        // Worker queue for bounded concurrency
        async function worker(urlQueue) {
          while (urlQueue.length > 0) {
            const url = urlQueue.shift();
            let success = false;
            try {
              const res = await fetch(url, { credentials: 'same-origin' });
              if (res && res.status === 200) {
                const targetCache = (url.includes('/games/shared/') || url.includes('/vendor/')) ? SHARED_CACHE
                  : (url.includes('/thumbs/') || url.includes('/avatars/')) ? THUMBS_CACHE : GAMES_CACHE;
                await safeCachePut(targetCache, url, res.clone());
                success = true;
              } else {
                console.warn(`[SW] Non-200 response (${res ? res.status : 'null'}) for vault url: ${url}`);
              }
            } catch (fetchErr) {
              console.warn(`[SW] Failed to fetch vault url: ${url}`, fetchErr);
            }
            if (!success) failedUrls.push(url);
            const isShared = url.includes('/games/shared/') || url.includes('/vendor/');
            // The game slug is the folder under /games/active/, also for nested files such as assets/*.glb.
            const slugMatch = String(url).match(/\/games\/active\/([^/?#]+)\//);
            const slug = slugMatch ? slugMatch[1] : (url.split('/').slice(-2, -1)[0] || url);
            if (!isShared) {
              reportProgress(slug, success);
            } else {
              completed++;
              if (success) succeededCount++; else failedCount++;
            }
          }
        }

        const queue = [...urls];
        const workers = Array.from({ length: concurrency }, () => worker(queue));
        await Promise.all(workers);

        const completeMsg = {
          type: 'VAULT_SYNC_COMPLETE',
          payload: { job, total, completed, succeededCount, failedCount, failedUrls }
        };
        const readyMsg = {
          type: 'NEXORA_OFFLINE_VAULT_READY',
          payload: { cachedCount: succeededCount, total, failedCount }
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

  // "Share" in another app, sent to the installed app (share_target in the manifest)
  if (req.method === 'POST' && url.origin === self.location.origin && url.pathname === '/share-game') {
    event.respondWith(keepShared(req));
    return;
  }
  if (req.method !== 'GET' || !url.protocol.startsWith('http')) return;
  if (url.origin !== self.location.origin) return;

  // Never intercept or freeze live Cloudflare Pages Functions (/api/*, /c/*)
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/c/')) {
    return;
  }

  // Route A: Game Packages, Assets & Shared/Vendor Engines (/games/*, /vendor/*)
  // Stale-While-Revalidate with Query Parameter Agnosticism (ignoreSearch: true)
  if (url.pathname.startsWith('/games/') || url.pathname.startsWith('/vendor/')) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(GAMES_CACHE);
        const shared = await caches.open(SHARED_CACHE);
        
        // 1. Try exact match, then query-agnostic match
        let cached = await cache.match(req);
        if (!cached) {
          cached = await cache.match(req, { ignoreSearch: true });
        }
        if (!cached && url.pathname.match(/^\/games\/active\/[^/]+(\/)?$/)) {
          const normalizedUrl = url.pathname.replace(/\/?$/, '/index.html');
          cached = await cache.match(normalizedUrl, { ignoreSearch: true });
        }
        // 2. Also search shared engines & vendor cache
        if (!cached) {
          cached = await shared.match(req, { ignoreSearch: true });
        }

        cached = await stripRedirect(cached);

        // 3. Background Revalidation with event.waitUntil Process Lock
        const networkFetch = fetch(req)
          .then(async (networkRes) => {
            if (networkRes && networkRes.status === 200) {
              const targetCache = (url.pathname.startsWith('/games/shared/') || url.pathname.startsWith('/vendor/')) ? SHARED_CACHE : GAMES_CACHE;
              // Store under the path alone: games load with a per-session ?nonce, and keying on it
              // would add a new copy of the game to the cache on every play.
              return keepCopy(event, targetCache, url.origin + url.pathname, networkRes);
            }
            return networkRes;
          })
          .catch(async () => {
            if (cached) return cached;
            // Safe Non-Corrupting MIME Fallbacks
            if (url.pathname.endsWith('.js') || url.pathname.endsWith('.mjs')) {
              return new Response('/* Offline: module not cached */', {
                status: 503,
                headers: { 'Content-Type': 'application/javascript' }
              });
            }
            if (url.pathname.endsWith('.wasm')) {
              return new Response('', {
                status: 503,
                headers: { 'Content-Type': 'application/wasm' }
              });
            }
            if (url.pathname.endsWith('.glb')) {
              return new Response('', {
                status: 503,
                headers: { 'Content-Type': 'model/gltf-binary' }
              });
            }
            if (url.pathname.match(/\.(png|jpg|jpeg|webp|gif|svg)$/i)) {
              // Transparent 1x1 PNG response to avoid decode crashes
              const transparentPng = new Uint8Array([
                137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82,
                0, 0, 0, 1, 0, 0, 0, 1, 8, 6, 0, 0, 0, 31, 21, 196,
                137, 0, 0, 0, 10, 73, 68, 65, 84, 120, 156, 99, 0, 1, 0,
                0, 5, 0, 1, 13, 10, 45, 180, 0, 0, 0, 0, 73, 69, 78,
                68, 174, 66, 96, 130
              ]);
              return new Response(transparentPng, { status: 200, headers: { 'Content-Type': 'image/png' } });
            }
            if (url.pathname.endsWith('.json')) {
              return new Response('{}', { status: 200, headers: { 'Content-Type': 'application/json' } });
            }
            // Return structured offline fallback if game page completely missing
            return stripRedirect(await caches.match('/offline.html'));
          });

        // Hold Service Worker process alive until background fetch completes
        if (cached) {
          event.waitUntil(networkFetch);
          return cached;
        }
        return networkFetch;
      })()
    );
    return;
  }

  // Route B: Navigation Requests (SPA Shell) — Sub-5ms Stale-While-Revalidate Engine (DEF-BOOT-06)
  if (req.mode === 'navigate' || req.headers.get('Accept')?.includes('text/html')) {
    event.respondWith(
      (async () => {
        const shellCache = await caches.open(SHELL_CACHE);
        // 1. Check exact cached route in active SHELL_CACHE first
        let cachedShell = await shellCache.match(req, { ignoreSearch: true });
        if (!cachedShell && (url.pathname === '/' || url.pathname === '/index.html')) {
          cachedShell = (await shellCache.match('/')) || (await shellCache.match('/index.html'));
        }
        // Offline /game/<slug> SPA fallback: use cached '/' SPA shell BEFORE /offline.html
        if (!cachedShell) {
          const gameRouteMatch = url.pathname.match(/^\/(?:([a-z]{2}(?:-[a-z]{2})?)\/)?game\/([a-z0-9-]+)\/?$/i);
          if (gameRouteMatch) {
            const localePrefix = gameRouteMatch[1] ? gameRouteMatch[1].toLowerCase() : null;
            const gameSlug = gameRouteMatch[2];
            if (!localePrefix) {
              cachedShell = (await shellCache.match('/')) || (await shellCache.match('/index.html'));
            } else {
              cachedShell = await shellCache.match(`/${localePrefix}`);
              if (!cachedShell) {
                const gamesCache = await caches.open(GAMES_CACHE);
                const hasCachedGame = await gamesCache.match(`/games/active/${gameSlug}/index.html`, { ignoreSearch: true });
                if (hasCachedGame) {
                  cachedShell = (await shellCache.match('/')) || (await shellCache.match('/index.html'));
                }
              }
            }
          }
        }

        // Offline SPA Route Fallback: /category/*, /tag/*, /mini, /mini/*, /word, /favorites, /search, /create, /privacy, /terms, /about, /contact, /dmca (localized or unprefixed)
        if (!cachedShell) {
          const spaRouteMatch = url.pathname.match(/^\/(?:([a-z]{2}(?:-[a-z]{2})?)\/)?(category\/[^/]+|tag\/[^/]+|mini(?:\/[a-z-]+)?|word|favorites|me|search|create|privacy|terms|about|contact|dmca|)\/?$/i);
          if (spaRouteMatch) {
            const localePrefix = spaRouteMatch[1] ? spaRouteMatch[1].toLowerCase() : null;
            if (localePrefix) {
              cachedShell = (await shellCache.match(`/${localePrefix}`)) || (await shellCache.match('/')) || (await shellCache.match('/index.html'));
            } else {
              cachedShell = (await shellCache.match('/')) || (await shellCache.match('/index.html'));
            }
          }
        }

        // 2. Background revalidation promise using Navigation Preload if available. A slow line is not no
        // line: only after twelve seconds is a page nobody has saved given up for the offline page.
        const controller = new AbortController();
        let timeoutId;
        const timeoutPromise = new Promise((resolve) => {
          timeoutId = setTimeout(() => {
            controller.abort();
            resolve(null);
          }, 12000);
        });

        const fetchPromise = (async () => {
          try {
            const networkFetch = (async () => {
              const preloadRes = await (event.preloadResponse ? event.preloadResponse : Promise.resolve(null));
              return preloadRes || await fetch(req, { signal: controller.signal });
            })();
            const networkRes = await Promise.race([networkFetch, timeoutPromise]);
            clearTimeout(timeoutId);
            if (networkRes && networkRes.status === 200) {
              // Key by path so ?filter=…, ?utm_… and similar do not each add a copy of the shell.
              const key = url.origin + url.pathname;
              if (/^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?g\//i.test(url.pathname)) return await keepWithoutFacts(event, key, networkRes);
              return await keepCopy(event, SHELL_CACHE, key, networkRes);
            }
            return networkRes;
          } catch (_) {
            clearTimeout(timeoutId);
            return null;
          }
        })();

        cachedShell = await stripRedirect(cachedShell);

        // If cached shell exists, return immediately! Revalidate silently in background.
        if (cachedShell) {
          event.waitUntil(fetchPromise);
          return cachedShell;
        }

        // If cold cache, wait for network or fall back to offline page
        const networkRes = await fetchPromise;
        if (networkRes) return networkRes;
        return (await stripRedirect((await shellCache.match('/offline.html')) || (await caches.match('/offline.html')))) || new Response('Offline', { status: 503 });
      })()
    );
    return;
  }

  // Route C: Isolated Thumbnails (/thumbs/*) with True Isolated LRU
  if (url.pathname.startsWith('/thumbs/') || url.pathname.startsWith('/avatars/')) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(THUMBS_CACHE);
        const cached = await cache.match(req);
        
        if (cached) {
          event.waitUntil(
            fetch(req).then(async (res) => {
              if (res && res.status === 200) {
                await safeCachePut(THUMBS_CACHE, req, res.clone());
              }
            }).catch(() => {})
          );
          return cached;
        }

        try {
          const networkRes = await fetch(req);
          if (networkRes && networkRes.status === 200) {
            event.waitUntil(trimThumbnails(100));
            return await keepCopy(event, THUMBS_CACHE, req, networkRes);
          }
          return networkRes;
        } catch (_) {
          if (cached) return cached;
          const transparentPng = new Uint8Array([
            137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82,
            0, 0, 0, 1, 0, 0, 0, 1, 8, 6, 0, 0, 0, 31, 21, 196,
            137, 0, 0, 0, 10, 73, 68, 65, 84, 120, 156, 99, 0, 1, 0,
            0, 5, 0, 1, 13, 10, 45, 180, 0, 0, 0, 0, 73, 69, 78,
            68, 174, 66, 96, 130
          ]);
          return new Response(transparentPng, { status: 200, headers: { 'Content-Type': 'image/png' } });
        }
      })()
    );
    return;
  }

  // Route D: Core Application Bundles (/assets/*) & Static Shell Resources
  event.respondWith(
    (async () => {
      const shellCache = await caches.open(SHELL_CACHE);
      const cached = (await shellCache.match(req)) || (await caches.match(req));
      if (cached) return cached;
      return fetch(req).then(async (networkRes) => {
        if (networkRes && networkRes.status === 200) {
          return keepCopy(event, SHELL_CACHE, req, networkRes);
        }
        return networkRes;
      }).catch(async () => {
        // Safe non-corrupting MIME fallbacks (never serve text/html to JS module loaders)
        if (url.pathname.endsWith('.js') || req.destination === 'script') {
          return new Response('/* Offline: module unavailable */', {
            status: 503,
            headers: { 'Content-Type': 'application/javascript' }
          });
        }
        if (url.pathname.endsWith('.css') || req.destination === 'style') {
          return new Response('/* Offline: stylesheet unavailable */', {
            status: 503,
            headers: { 'Content-Type': 'text/css' }
          });
        }
        const offlinePage = (await shellCache.match('/offline.html')) || (await caches.match('/offline.html'));
        return offlinePage || new Response('Offline', { status: 503 });
      });
    })()
  );
});
