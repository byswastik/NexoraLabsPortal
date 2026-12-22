/**
 * Behavioral & Runtime Verification Suite for Domain 22: Offline Vault, Service Worker & PWA Architecture
 * Evaluates sw.js inside a mock ServiceWorkerGlobalScope VM, executes real exports
 * from PwaPrompt.js, Prefetcher, HomeView, offline.html, manifest.webmanifest, and vite.config.js build plugin.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';

console.log('Testing Domain 22: Offline Vault, Service Worker & PWA Architecture...');

function saveAndInstallGlobals(patch) {
  const prev = new Map();
  for (const [k, v] of Object.entries(patch)) {
    prev.set(k, Object.getOwnPropertyDescriptor(globalThis, k));
    Object.defineProperty(globalThis, k, {
      value: v,
      configurable: true,
      writable: true
    });
  }
  return () => {
    for (const [k, desc] of prev.entries()) {
      if (desc) Object.defineProperty(globalThis, k, desc);
      else delete globalThis[k];
    }
  };
}

function createStorageMock() {
  const store = new Map();
  return {
    _store: store,
    getItem: (k) => (store.has(String(k)) ? store.get(String(k)) : null),
    setItem: (k, v) => { store.set(String(k), String(v)); },
    removeItem: (k) => { store.delete(String(k)); },
    clear: () => store.clear(),
    get length() { return store.size; },
    key: (i) => Array.from(store.keys())[i] ?? null
  };
}

/**
 * Evaluates a Service Worker file in an isolated mock ServiceWorkerGlobalScope
 * with Map-backed CacheStorage, cloneable Response, QuotaExceededError injection, and fast timers.
 */
function createServiceWorkerHarness(swPath, { connection } = {}) {
  const swSource = fs.readFileSync(swPath, 'utf8');
  const cacheMap = new Map();
  const listeners = new Map();
  const fetchedUrls = [];
  let skipWaitingCalled = false;
  let clientsClaimCalled = false;
  let navPreloadEnabled = false;
  let quotaErrorOnceOnCache = null;
  let fetchResponder = async (req) => new MockResponse('ok', { status: 200 });
  const activeClients = [];

  class MockHeaders {
    constructor(init = {}) {
      this._map = new Map();
      for (const [k, v] of Object.entries(init || {})) {
        this._map.set(k.toLowerCase(), String(v));
      }
    }
    get(k) { return this._map.get(String(k).toLowerCase()) ?? null; }
    has(k) { return this._map.has(String(k).toLowerCase()); }
    set(k, v) { this._map.set(String(k).toLowerCase(), String(v)); }
  }

  class MockResponse {
    constructor(body = '', init = {}) {
      this.body = body;
      this.status = init.status ?? 200;
      this.headers = new MockHeaders(init.headers);
    }
    clone() {
      const hdrCopy = {};
      for (const [k, v] of this.headers._map.entries()) hdrCopy[k] = v;
      return new MockResponse(this.body, { status: this.status, headers: hdrCopy });
    }
    async text() {
      return typeof this.body === 'string' ? this.body : String(this.body);
    }
    async json() {
      return JSON.parse(await this.text());
    }
  }

  function normalizeKey(reqOrUrl, ignoreSearch = false) {
    const raw = typeof reqOrUrl === 'string' ? reqOrUrl : reqOrUrl.url;
    const u = new URL(raw, 'https://nexoraplay.com');
    return ignoreSearch ? `${u.origin}${u.pathname}` : u.href;
  }

  function getOrCreateBucket(cacheName) {
    if (!cacheMap.has(cacheName)) {
      const entries = new Map();
      cacheMap.set(cacheName, {
        _entries: entries,
        async addAll(urls) {
          for (const u of urls) {
            const key = normalizeKey(u, false);
            entries.set(key, new MockResponse(`cached:${u}`, { status: 200 }));
          }
        },
        async put(req, res) {
          if (quotaErrorOnceOnCache === cacheName) {
            quotaErrorOnceOnCache = null;
            const err = new Error('Quota exceeded');
            err.name = 'QuotaExceededError';
            throw err;
          }
          entries.set(normalizeKey(req, false), res);
        },
        async match(req, opts = {}) {
          const ignoreSearch = Boolean(opts && opts.ignoreSearch);
          const targetFull = normalizeKey(req, false);
          if (!ignoreSearch) {
            return entries.get(targetFull);
          }
          const targetBase = normalizeKey(req, true);
          for (const [k, v] of entries.entries()) {
            if (normalizeKey(k, true) === targetBase) return v;
          }
          return undefined;
        },
        async keys() {
          return Array.from(entries.keys());
        },
        async delete(req) {
          return entries.delete(normalizeKey(req, false));
        }
      });
    }
    return cacheMap.get(cacheName);
  }

  const cachesApi = {
    open: async (name) => getOrCreateBucket(name),
    keys: async () => Array.from(cacheMap.keys()),
    delete: async (name) => cacheMap.delete(name),
    match: async (req, opts = {}) => {
      for (const bucket of cacheMap.values()) {
        const hit = await bucket.match(req, opts);
        if (hit) return hit;
      }
      return undefined;
    }
  };

  const swScope = {
    location: new URL('https://nexoraplay.com/sw.js'),
    caches: cachesApi,
    Response: MockResponse,
    Headers: MockHeaders,
    URL,
    AbortController,
    Uint8Array,
    Promise,
    Set,
    Map,
    Array,
    Object,
    String,
    Number,
    Boolean,
    console: { log() {}, info() {}, warn() {}, error() {} },
    setTimeout: (fn, ms, ...args) => setTimeout(fn, Math.min(Number(ms) || 0, 25), ...args),
    clearTimeout: (id) => clearTimeout(id),
    fetch: async (req, init = {}) => {
      const url = typeof req === 'string' ? req : req.url;
      fetchedUrls.push({ url, init });
      return fetchResponder(req, init);
    },
    skipWaiting: async () => { skipWaitingCalled = true; },
    registration: {
      navigationPreload: {
        enable: async () => { navPreloadEnabled = true; }
      }
    },
    clients: {
      claim: async () => { clientsClaimCalled = true; },
      matchAll: async () => activeClients
    },
    addEventListener: (type, fn) => {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    }
  };
  if (connection) swScope.navigator = { connection };
  swScope.self = swScope;

  const ctx = vm.createContext(swScope);
  vm.runInContext(swSource, ctx, { filename: swPath });

  async function dispatchLifecycle(type, extra = {}) {
    const waits = [];
    const evt = {
      ...extra,
      waitUntil: (p) => waits.push(Promise.resolve(p))
    };
    for (const fn of listeners.get(type) || []) fn(evt);
    await Promise.all(waits);
  }

  async function dispatchFetch(url, { mode = 'cors', method = 'GET', accept = '*/*', destination = '' } = {}) {
    const waits = [];
    let responded = null;
    const req = {
      url,
      method,
      mode,
      destination,
      headers: new MockHeaders({ Accept: accept })
    };
    const evt = {
      request: req,
      preloadResponse: Promise.resolve(null),
      waitUntil: (p) => waits.push(Promise.resolve(p)),
      respondWith: (p) => { responded = Promise.resolve(p); }
    };
    for (const fn of listeners.get('fetch') || []) fn(evt);
    const response = responded ? await responded : null;
    await Promise.allSettled(waits);
    return { response, waitUntilCount: waits.length };
  }

  return {
    ctx,
    cacheMap,
    fetchedUrls,
    activeClients,
    getFlags: () => ({ skipWaitingCalled, clientsClaimCalled, navPreloadEnabled }),
    setFetchResponder: (fn) => { fetchResponder = fn; },
    injectQuotaExceededNextPut: (cacheName) => { quotaErrorOnceOnCache = cacheName; },
    dispatchLifecycle,
    dispatchFetch,
    MockResponse
  };
}

// 0. Data saver or a 2G link: install caches the shell only; games are cached as they are played.
for (const connection of [{ saveData: true, effectiveType: '4g' }, { saveData: false, effectiveType: 'slow-2g' }, { saveData: false, effectiveType: '2g' }]) {
  const lite = createServiceWorkerHarness('sw.js', { connection });
  await lite.dispatchLifecycle('install');
  assert.ok(lite.cacheMap.get('nexora-shell-v2.3.0'), `light install still caches the shell (${JSON.stringify(connection)})`);
  for (const name of ['nexora-shared-v2', 'nexora-games-v1']) {
    const bucket = lite.cacheMap.get(name);
    const keys = bucket ? await bucket.keys() : [];
    assert.strictEqual(keys.length, 0, `light install must not precache ${name} (${JSON.stringify(connection)})`);
  }
  assert.strictEqual(lite.getFlags().skipWaitingCalled, true, 'light install still activates');
}
const full = createServiceWorkerHarness('sw.js', { connection: { saveData: false, effectiveType: '4g' } });
await full.dispatchLifecycle('install');
assert.ok((await full.cacheMap.get('nexora-games-v1').keys()).length > 0, 'a 4G phone without data saver precaches the games');
console.log('✔ Data saver and 2G installs cache only the shell; 4G precaches the games');

// 1. Live ServiceWorkerGlobalScope execution for single sw.js (public/sw.js removed)
assert.strictEqual(fs.existsSync('public/sw.js'), false, 'Duplicate public/sw.js must be deleted');
for (const swPath of ['sw.js']) {
  const sw = createServiceWorkerHarness(swPath);

  // 1a. Install caches lean shell & active shared engines (no og-image, 512px icons, manifest.json, rapier3d, or dead shared modules)
  await sw.dispatchLifecycle('install');
  assert.strictEqual(sw.getFlags().skipWaitingCalled, true, `${swPath}: install must call self.skipWaiting()`);
  const shellInstallBucket = sw.cacheMap.get('nexora-shell-v2.3.0');
  assert(shellInstallBucket, `${swPath}: must populate SHELL_CACHE (nexora-shell-v2.3.0)`);
  const shellInstallKeys = await shellInstallBucket.keys();
  for (const excludedShell of ['og-image.jpg', 'icon-512.png', 'icon-maskable-512.png', 'manifest.json']) {
    assert(!shellInstallKeys.some(k => k.includes(excludedShell)), `${swPath}: install must NOT precache ${excludedShell}`);
  }
  const sharedBucket = sw.cacheMap.get('nexora-shared-v2');
  assert(sharedBucket, `${swPath}: must populate SHARED_CACHE (nexora-shared-v2)`);
  const sharedKeys = await sharedBucket.keys();
  for (const required of ['matter.min.js', 'nexora-sdk.js', 'nexora-engine.js', 'protocol.js', 'nexora-game-ui.css']) {
    assert(sharedKeys.some(k => k.includes(required)), `${swPath}: install must precache ${required}`);
  }
  for (const excludedShared of ['nexora-audio.js', 'nexora-juice.js', 'nexora-touch.js', 'rapier3d-compat.mjs']) {
    assert(!sharedKeys.some(k => k.includes(excludedShared)), `${swPath}: install must NOT precache dead/unused ${excludedShared}`);
  }

  // 1b. Activate preserves N-1 shell cache while live tabs are open, then prunes all old shells once tabs close
  await sw.ctx.caches.open('nexora-shell-v1.0.0');
  await sw.ctx.caches.open('nexora-shell-v2.2.0');
  await sw.ctx.caches.open('nexora-games-v1');
  await sw.ctx.caches.open('nexora-thumbs-v1');
  sw.activeClients.push({ id: 'live-tab-1' });
  await sw.dispatchLifecycle('activate');
  assert.strictEqual(sw.getFlags().clientsClaimCalled, true, `${swPath}: activate must call clients.claim()`);
  assert.strictEqual(sw.getFlags().navPreloadEnabled, true, `${swPath}: activate must enable navigationPreload`);
  assert(!sw.cacheMap.has('nexora-shell-v1.0.0'), `${swPath}: activate must prune N-2 shell cache (nexora-shell-v1.0.0)`);
  assert(sw.cacheMap.has('nexora-shell-v2.2.0'), `${swPath}: activate must preserve N-1 shell cache while live tabs remain open`);
  sw.activeClients.length = 0;
  await sw.dispatchLifecycle('activate');
  assert(!sw.cacheMap.has('nexora-shell-v2.2.0'), `${swPath}: activate must delete obsolete nexora-shell-* caches once 0 tabs are open`);
  assert(sw.cacheMap.has('nexora-games-v1'), `${swPath}: activate must preserve nexora-games-v1`);
  assert(sw.cacheMap.has('nexora-shared-v2'), `${swPath}: activate must preserve nexora-shared-v2`);
  assert(sw.cacheMap.has('nexora-thumbs-v1'), `${swPath}: activate must preserve nexora-thumbs-v1`);

  // 1c. Message PRECACHE_ALL_GAMES & SYNC_OFFLINE_VAULT worker queue + progress reporting
  const clientMessages = [];
  const mockClient = { postMessage: (msg) => clientMessages.push(msg) };
  sw.setFetchResponder(async (req) => {
    const u = typeof req === 'string' ? req : req.url;
    return new sw.MockResponse(`body:${u}`, { status: 200 });
  });

  await sw.dispatchLifecycle('message', {
    data: {
      type: 'PRECACHE_ALL_GAMES',
      urls: [
        '/games/active/neon-drift-3d/index.html',
        '/games/active/neon-knight/index.html',
        '/games/shared/vendor/matter.min.js'
      ]
    },
    source: mockClient
  });

  const gamesBucket = sw.cacheMap.get('nexora-games-v1');
  assert(await gamesBucket.match('https://nexoraplay.com/games/active/neon-drift-3d/index.html'),
    `${swPath}: PRECACHE_ALL_GAMES must store game packages in nexora-games-v1`);
  assert(clientMessages.some(m => m.type === 'VAULT_SYNC_PROGRESS'),
    `${swPath}: vault sync must stream VAULT_SYNC_PROGRESS messages`);
  assert(clientMessages.some(m => m.type === 'VAULT_SYNC_COMPLETE' && m.payload.succeededCount === 3),
    `${swPath}: vault sync must emit VAULT_SYNC_COMPLETE`);
  assert(clientMessages.some(m => m.type === 'NEXORA_OFFLINE_VAULT_READY'),
    `${swPath}: vault sync must emit NEXORA_OFFLINE_VAULT_READY`);

  clientMessages.length = 0;
  await sw.dispatchLifecycle('message', {
    data: { type: 'SYNC_OFFLINE_VAULT', urls: ['/games/active/neon-chess/index.html'] },
    source: mockClient
  });
  assert(await gamesBucket.match('https://nexoraplay.com/games/active/neon-chess/index.html'),
    `${swPath}: SYNC_OFFLINE_VAULT must populate nexora-games-v1`);

  // 1d. Query-agnostic game cache hit (?seed=...&nonce=...) + waitUntil background revalidation
  sw.setFetchResponder(async () => { throw new Error('Offline'); });
  const seededHit = await sw.dispatchFetch('https://nexoraplay.com/games/active/neon-drift-3d/index.html?seed=alpha&nonce=z9');
  assert.strictEqual(seededHit.response.status, 200);
  assert.strictEqual(await seededHit.response.text(), 'body:/games/active/neon-drift-3d/index.html');
  assert(seededHit.waitUntilCount >= 1, `${swPath}: SWR cache hit must lock SW process via event.waitUntil`);

  // 1e. Non-corrupting MIME fallbacks when offline
  const missingImg = await sw.dispatchFetch('https://nexoraplay.com/games/active/unknown/sprite.png');
  assert.strictEqual(missingImg.response.status, 200);
  assert.strictEqual(missingImg.response.headers.get('content-type'), 'image/png');

  const missingJson = await sw.dispatchFetch('https://nexoraplay.com/games/active/unknown/levels.json');
  assert.strictEqual(missingJson.response.status, 200);
  assert.strictEqual(missingJson.response.headers.get('content-type'), 'application/json');
  assert.deepStrictEqual(await missingJson.response.json(), {});

  const missingJs = await sw.dispatchFetch('https://nexoraplay.com/games/active/unknown/engine.js');
  assert.strictEqual(missingJs.response.status, 503);
  assert.strictEqual(missingJs.response.headers.get('content-type'), 'application/javascript');

  // 1f. Isolated thumbnail LRU eviction + QuotaExceededError recovery
  const thumbsBucket = sw.cacheMap.get('nexora-thumbs-v1');
  for (let i = 0; i < 105; i++) {
    await thumbsBucket.put(`https://nexoraplay.com/thumbs/g${i}.webp`, new sw.MockResponse('img', { status: 200 }));
  }
  await sw.ctx.trimThumbnails(100);
  assert.strictEqual((await thumbsBucket.keys()).length, 100, `${swPath}: trimThumbnails must cap THUMBS_CACHE at maxItems`);
  assert(!(await thumbsBucket.match('https://nexoraplay.com/thumbs/g0.webp')), `${swPath}: oldest thumbnail must evict first`);
  assert(await gamesBucket.match('https://nexoraplay.com/games/active/neon-drift-3d/index.html'), `${swPath}: thumbnail trim must never delete GAMES_CACHE`);

  sw.injectQuotaExceededNextPut('nexora-games-v1');
  await sw.ctx.safeCachePut('nexora-games-v1', 'https://nexoraplay.com/games/active/quota-test/index.html', new sw.MockResponse('ok', { status: 200 }));
  assert(!sw.cacheMap.has('nexora-thumbs-v1'), `${swPath}: QuotaExceededError must prune THUMBS_CACHE to reclaim quota`);
  assert(await gamesBucket.match('https://nexoraplay.com/games/active/quota-test/index.html'),
    `${swPath}: safeCachePut must retry write after clearing THUMBS_CACHE`);

  // 1g. Offline /game/<slug> falls back to cached '/' BEFORE /offline.html; cold nav falls back to /offline.html
  const shellBucket = sw.cacheMap.get('nexora-shell-v2.3.0');
  const offlineGameNav = await sw.dispatchFetch('https://nexoraplay.com/game/neon-knight', {
    mode: 'navigate',
    accept: 'text/html'
  });
  assert.strictEqual(offlineGameNav.response.status, 200);
  assert.strictEqual(await offlineGameNav.response.text(), 'cached:/', `${swPath}: offline /game/<slug> must fall back to cached '/' SPA shell BEFORE /offline.html`);

  await shellBucket.delete('https://nexoraplay.com/');
  await shellBucket.delete('https://nexoraplay.com/index.html');
  let abortedObserved = false;
  sw.setFetchResponder((req, init) => new Promise((_, reject) => {
    init.signal?.addEventListener('abort', () => {
      abortedObserved = true;
      reject(new Error('Aborted due to timeout'));
    });
  }));
  const coldNav = await sw.dispatchFetch('https://nexoraplay.com/game/brand-new-route', {
    mode: 'navigate',
    accept: 'text/html'
  });
  assert.strictEqual(abortedObserved, true, `${swPath}: slow navigation fetch must trigger AbortController timeout`);
  assert.strictEqual(coldNav.response.status, 200);
  assert((await coldNav.response.text()).includes('/offline.html'), `${swPath}: timed-out cold navigation must serve /offline.html`);
}
console.log('✔ sw.js runtime ServiceWorker execution verified (single SW pipeline)');

// 2. Verify offline.html & public/offline.html DOM anchors & embedded script syntax
for (const filePath of ['offline.html', 'public/offline.html']) {
  const offlineHtml = fs.readFileSync(filePath, 'utf8');
  assert(!/LOCAL OFFLINE PROTOCOL ENGAGED|Matrix Offline Mode|REBOOT MATRIX/i.test(offlineHtml),
    `${filePath} must be free of AI sci-fi jargon`);
  assert(offlineHtml.includes("You're offline"), `${filePath} must display a plain offline heading`);

  const homeAnchors = [...offlineHtml.matchAll(/<a\b[^>]*href=["']\/["'][^>]*>/gi)].map(m => m[0]);
  assert(homeAnchors.length > 0 && homeAnchors.every(a => /target=["']_top["']/i.test(a)),
    `${filePath} root links must include target="_top" to avoid nested iframe inception`);

  // The page is served under the portal CSP (script-src 'self'), so its arcade script lives in
  // public/offline.js rather than inline. Inline bodies, if any, are still syntax-checked.
  const scriptBodies = [...offlineHtml.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)]
    .map(m => m[1].trim())
    .filter(Boolean);
  const externalScripts = [...offlineHtml.matchAll(/<script\b[^>]*\bsrc=["']\/([^"']+)["'][^>]*>/gi)]
    .map(m => fs.readFileSync(path.join('public', m[1]), 'utf8'));
  scriptBodies.push(...externalScripts);
  assert(scriptBodies.length > 0, `${filePath} must include the interactive offline arcade script`);
  for (const code of scriptBodies) {
    new vm.Script(code, { filename: filePath });
  }
  assert(scriptBodies.some(c => c.includes('AudioContext')),
    `${filePath} script must synthesize procedural Web Audio`);
}
console.log('✔ offline.html and public/offline.html DOM & script verification passed');

// 3. Runtime execution of portal/components/PwaPrompt.js
{
  const ls = createStorageMock();
  const ss = createStorageMock();
  const winListeners = new Map();
  const docListeners = new Map();
  let activeDisplayMode = 'browser';
  let userAgent = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36';
  let navStandalone = false;
  let maxTouchPoints = 0;

  function makeMiniEl(tag) {
    const elListeners = new Map();
    const classes = new Set();
    const el = {
      tagName: String(tag).toUpperCase(),
      id: '',
      className: '',
      style: {},
      children: [],
      attributes: {},
      _html: '',
      parentNode: null,
      classList: {
        contains: (c) => classes.has(c) || el.className.split(/\s+/).includes(c),
        add: (c) => classes.add(c),
        remove: (c) => classes.delete(c)
      },
      setAttribute(k, v) { this.attributes[k] = String(v); },
      focus() { doc.activeElement = this; },
      appendChild(c) { c.parentNode = this; this.children.push(c); return c; },
      removeChild(c) { const idx = this.children.indexOf(c); if (idx >= 0) this.children.splice(idx, 1); c.parentNode = null; },
      contains(c) { return this.children.includes(c); },
      remove() { if (this.parentNode) this.parentNode.removeChild(this); },
      addEventListener(type, fn) {
        if (!elListeners.has(type)) elListeners.set(type, new Set());
        elListeners.get(type).add(fn);
      },
      removeEventListener(type, fn) {
        elListeners.get(type)?.delete(fn);
      },
      dispatchEvent(evt) {
        evt.target = evt.target || this;
        for (const fn of elListeners.get(evt.type) || []) fn(evt);
      },
      click() { this.dispatchEvent({ type: 'click', target: this }); },
      querySelectorAll: () => [],
      set innerHTML(val) {
        el._html = String(val || '');
        const ids = [...el._html.matchAll(/\bid=["']([^"']+)["']/g)].map(m => m[1]);
        for (const id of ids) {
          if (!this.children.some(c => c.id === id)) {
            const child = makeMiniEl('button');
            child.id = id;
            this.appendChild(child);
          }
        }
      },
      get innerHTML() { return el._html; }
    };
    return el;
  }

  const body = makeMiniEl('body');
  const findById = (node, id) => {
    if (node.id === id) return node;
    for (const c of node.children) {
      const hit = findById(c, id);
      if (hit) return hit;
    }
    return null;
  };
  const doc = {
    body,
    activeElement: body,
    createElement: (tag) => makeMiniEl(tag),
    getElementById: (id) => findById(body, id),
    addEventListener(type, fn) {
      if (!docListeners.has(type)) docListeners.set(type, new Set());
      docListeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      docListeners.get(type)?.delete(fn);
    },
    dispatchEvent(evt) {
      for (const fn of docListeners.get(evt.type) || []) fn(evt);
    }
  };
  const win = {
    location: { pathname: '/', search: '', hash: '' },
    navigator: {
      get userAgent() { return userAgent; },
      get standalone() { return navStandalone; },
      get maxTouchPoints() { return maxTouchPoints; }
    },
    matchMedia: (q) => ({ matches: q === `(display-mode: ${activeDisplayMode})` }),
    addEventListener(type, fn) {
      if (!winListeners.has(type)) winListeners.set(type, new Set());
      winListeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      winListeners.get(type)?.delete(fn);
    },
    dispatchEvent(evt) {
      for (const fn of winListeners.get(evt.type) || []) fn(evt);
    }
  };

  const pendingTimers = new Set();
  const realSetTimeout = globalThis.setTimeout;
  const realClearTimeout = globalThis.clearTimeout;
  const restore = saveAndInstallGlobals({
    window: win,
    document: doc,
    navigator: win.navigator,
    localStorage: ls,
    sessionStorage: ss,
    setTimeout: (fn, ms, ...args) => {
      const id = realSetTimeout(() => {
        pendingTimers.delete(id);
        fn(...args);
      }, ms);
      pendingTimers.add(id);
      return id;
    },
    clearTimeout: (id) => {
      pendingTimers.delete(id);
      return realClearTimeout(id);
    },
    CustomEvent: class CustomEvent { constructor(type, init = {}) { this.type = type; this.detail = init.detail; } }
  });

  try {
    const pwa = await import(`../portal/components/PwaPrompt.js?t=${Date.now()}`);

    // Standalone display-mode coverage
    assert.strictEqual(pwa.isStandaloneMode(), false);
    for (const mode of ['minimal-ui', 'fullscreen', 'standalone']) {
      activeDisplayMode = mode;
      assert.strictEqual(pwa.isStandaloneMode(), true, `isStandaloneMode must recognize display-mode: ${mode}`);
    }
    activeDisplayMode = 'browser';

    // iOS Safari detection
    userAgent = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
    assert.strictEqual(pwa.isIosSafari(), true, 'isIosSafari must match iOS WebKit Safari');
    userAgent = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 CriOS/120.0 Mobile/15E148 Safari/604.1';
    assert.strictEqual(pwa.isIosSafari(), false, 'isIosSafari must exclude Chrome on iOS (CriOS)');

    // Legacy permanent dismissal migration to 7-day snooze
    ls.setItem('nexora_pwa_dismissed', 'true');
    pwa.initPwaPrompt();
    assert.strictEqual(ls.getItem('nexora_pwa_dismissed'), null, 'Legacy nexora_pwa_dismissed flag must migrate away');
    const migratedUntil = parseInt(ls.getItem('nexora_pwa_snooze_until') || '0', 10);
    assert(migratedUntil > Date.now() + 6 * 86400000, 'Migrated snooze must span ~7 days');

    // A first-time visitor came to play: no install prompt before the third visit.
    ls.removeItem('nexora_pwa_snooze_until');
    ls.setItem('nexora_session_count', '1');
    win.dispatchEvent({
      type: 'beforeinstallprompt',
      preventDefault: () => {},
      prompt: () => {},
      userChoice: Promise.resolve({ outcome: 'dismissed' })
    });
    assert.strictEqual(doc.getElementById('pwa-install-modal'), null, 'beforeinstallprompt must not mount the install modal on a first visit');

    // Third visit: clear snooze & trigger real beforeinstallprompt + Escape dismissal cleanup
    ls.setItem('nexora_session_count', '3');
    let beforePromptPrevented = false;
    win.dispatchEvent({
      type: 'beforeinstallprompt',
      preventDefault: () => { beforePromptPrevented = true; },
      prompt: () => {},
      userChoice: Promise.resolve({ outcome: 'dismissed' })
    });
    assert.strictEqual(beforePromptPrevented, true, 'beforeinstallprompt handler must preventDefault()');
    assert.strictEqual(pwa.canInstallPwa(), true, 'canInstallPwa must return true once beforeinstallprompt arrives');
    assert(doc.getElementById('pwa-install-modal'), 'beforeinstallprompt must mount #pwa-install-modal on desktop/home');

    const beforeEscapeCount = (docListeners.get('keydown') || new Set()).size;
    assert(beforeEscapeCount >= 1, 'Prompt must register document Escape keydown listener');
    doc.dispatchEvent({ type: 'keydown', key: 'Escape', preventDefault() {}, stopPropagation() {} });
    const afterEscapeCount = (docListeners.get('keydown') || new Set()).size;
    assert.strictEqual(afterEscapeCount, beforeEscapeCount - 1, 'Escape dismissal must unregister keydown listener');
    assert(parseInt(ls.getItem('nexora_pwa_snooze_until') || '0', 10) > Date.now() + 2 * 86400000,
      'Escape dismissal must persist 3-day snooze');

    // iOS Safari sheet render + cleanup
    pwa.showIosSafariSheet();
    assert(doc.getElementById('ios-pwa-sheet'), 'showIosSafariSheet must mount #ios-pwa-sheet');
    assert.strictEqual(ls.getItem('nexora_ios_sheet_shown'), 'true');
    doc.getElementById('ios-sheet-close').click();
    assert.strictEqual((docListeners.get('keydown') || new Set()).size, 0,
      'Closing iOS Safari sheet must clean up document keydown listener');

    // Allow 250ms fade-out removal timers to complete cleanly before restoring globals
    await new Promise(r => realSetTimeout(r, 280));
    assert.strictEqual(doc.getElementById('pwa-install-modal'), null, '#pwa-install-modal must unmount after dismiss animation');
    assert.strictEqual(doc.getElementById('ios-pwa-sheet'), null, '#ios-pwa-sheet must unmount after dismiss animation');
  } finally {
    for (const id of pendingTimers) realClearTimeout(id);
    pendingTimers.clear();
    restore();
  }
}
console.log('✔ portal/components/PwaPrompt.js runtime behavior verified');

// 4. Runtime execution of portal/utils/prefetcher.js
{
  const postedSwMsgs = [];
  const swController = { postMessage: (msg) => postedSwMsgs.push(msg) };
  let saveDataFlag = false;
  const mockNav = {
    serviceWorker: {
      controller: swController,
      ready: Promise.resolve({ active: swController })
    },
    connection: { get saveData() { return saveDataFlag; }, effectiveType: '4g' }
  };

  const restore = saveAndInstallGlobals({
    window: globalThis,
    navigator: mockNav
  });

  try {
    const { Prefetcher } = await import(`../portal/utils/prefetcher.js?t=${Date.now()}`);
    const { GAMES_DATABASE } = await import('../portal/metadata/games-db.js');

    Prefetcher._vaultSyncStarted = false;
    saveDataFlag = true;
    Prefetcher.syncAllGames(GAMES_DATABASE, { force: true });
    assert.strictEqual(postedSwMsgs.length, 0, 'Prefetcher.syncAllGames must respect navigator.connection.saveData');

    saveDataFlag = false;
    Prefetcher._vaultSyncStarted = false;
    Prefetcher.syncAllGames(GAMES_DATABASE, { force: true });
    assert.strictEqual(postedSwMsgs.length, 1, 'Prefetcher.syncAllGames must post PRECACHE_ALL_GAMES once');
    const msg = postedSwMsgs[0];
    assert.strictEqual(msg.type, 'PRECACHE_ALL_GAMES');
    assert(Array.isArray(msg.urls) && msg.urls.length >= GAMES_DATABASE.length + 7);
    assert.strictEqual(new Set(msg.urls).size, msg.urls.length, 'syncAllGames payload URLs must be deduplicated');
    assert(msg.urls.includes('/games/shared/vendor/matter.min.js'), 'syncAllGames must include matter.min.js');
    assert(msg.urls.includes('/games/shared/nexora-sdk.js'), 'syncAllGames must include nexora-sdk.js');
    assert(!msg.urls.some(u => /rapier3d-compat\.mjs|nexora-(?:audio|juice|touch)\.js/.test(u)),
      'syncAllGames must NOT download unused rapier3d-compat.mjs or deprecated shared audio/juice/touch modules');
  } finally {
    restore();
  }
}
console.log('✔ portal/utils/prefetcher.js runtime syncAllGames verified');

// 5. Verify single manifest.webmanifest (public/manifest.json deleted)
assert.strictEqual(fs.existsSync('public/manifest.json'), false, 'Duplicate public/manifest.json must be deleted');
for (const manifestPath of ['public/manifest.webmanifest']) {
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  assert(manifest.id, `${manifestPath} must specify unique id`);
  assert(Array.isArray(manifest.display_override) && manifest.display_override.length > 0,
    `${manifestPath} must specify display_override`);
  assert(manifest.shortcuts && manifest.shortcuts.length >= 3, `${manifestPath} must specify app shortcuts`);

  const offlineShortcut = manifest.shortcuts.find(s => s.url.includes('filter=offline'));
  assert(offlineShortcut, `${manifestPath} must include filter=offline shortcut`);

  const maskableIcon = manifest.icons.find(i => i.purpose && i.purpose.includes('maskable'));
  assert(maskableIcon, `${manifestPath} must specify a maskable icon`);
  const iconPath = path.join('public', maskableIcon.src.replace(/^\//, ''));
  assert(fs.existsSync(iconPath) && fs.statSync(iconPath).size > 0,
    `${manifestPath} maskable icon path must exist and be non-empty: ${iconPath}`);
}
console.log('✔ public/manifest.webmanifest verified (single manifest)');

// 6. Runtime execution of portal/pages/Home.js offline vault filter & ?filter=offline routing
{
  const ls = createStorageMock();
  ls.setItem('nexora_cached_neon-drift-3d', 'true');

  const elementsById = new Map();
  const makeFilterPill = (cat, id = '') => {
    const classes = new Set(cat === 'all' ? ['category-pill-tab', 'active'] : ['category-pill-tab']);
    const listeners = new Map();
    const el = {
      id,
      dataset: { cat },
      attributes: { 'aria-pressed': cat === 'all' ? 'true' : 'false' },
      style: {},
      classList: {
        add: (c) => classes.add(c),
        remove: (c) => classes.delete(c),
        contains: (c) => classes.has(c),
        toggle: (c, force) => {
          const next = force !== undefined ? Boolean(force) : !classes.has(c);
          if (next) classes.add(c);
          else classes.delete(c);
          return next;
        }
      },
      setAttribute(k, v) { this.attributes[k] = String(v); },
      getAttribute(k) { return this.attributes[k] ?? null; },
      addEventListener(type, fn) {
        if (!listeners.has(type)) listeners.set(type, new Set());
        listeners.get(type).add(fn);
      },
      click() {
        const evt = { type: 'click', target: this, preventDefault() {} };
        for (const fn of listeners.get('click') || []) fn(evt);
      }
    };
    if (id) elementsById.set(id, el);
    return el;
  };

  const pillAll = makeFilterPill('all');
  const pillOffline = makeFilterPill('offline', 'pill-filter-offline');
  const homeGridEl = { id: 'home-game-grid', innerHTML: '', querySelectorAll: () => [] };
  const loadMoreClasses = new Set();
  const loadMoreWrapper = {
    style: { display: 'flex' },
    classList: {
      add: (c) => loadMoreClasses.add(c),
      remove: (c) => loadMoreClasses.delete(c),
      contains: (c) => loadMoreClasses.has(c),
      toggle: (c, force) => {
        const next = force !== undefined ? Boolean(force) : !loadMoreClasses.has(c);
        if (next) loadMoreClasses.add(c);
        else loadMoreClasses.delete(c);
        return next;
      }
    }
  };
  elementsById.set('home-game-grid', homeGridEl);

  const doc = {
    title: '',
    hidden: true,
    head: { appendChild: () => {} },
    body: { classList: { contains: () => false, add: () => {}, remove: () => {} } },
    createElement: () => ({ setAttribute() {}, style: {}, appendChild() {} }),
    getElementById: (id) => elementsById.get(id) || null,
    querySelector: (sel) => {
      if (sel === '.load-more-wrapper') return loadMoreWrapper;
      if (sel === '.category-pill-tab[data-cat="offline"]') return pillOffline;
      return null;
    },
    querySelectorAll: (sel) => (sel.includes('.category-pill-tab[data-cat]') ? [pillAll, pillOffline] : []),
    addEventListener: () => {},
    removeEventListener: () => {}
  };

  const win = {
    innerWidth: 1280,
    innerHeight: 720,
    location: { href: 'https://nexoraplay.com/?filter=offline', pathname: '/', search: '?filter=offline', hash: '' },
    history: { state: {} },
    addEventListener: () => {},
    removeEventListener: () => {}
  };

  const restore = saveAndInstallGlobals({
    window: win,
    document: doc,
    localStorage: ls,
    requestAnimationFrame: () => 1,
    cancelAnimationFrame: () => {}
  });

  try {
    const { HomeView } = await import(`../portal/pages/Home.js?t=${Date.now()}`);
    const home = new HomeView({}, { navigateTo: () => {} });
    const markup = await home.render();
    assert(markup.includes('id="pill-filter-offline"'), 'HomeView.render() must output #pill-filter-offline');
    assert(markup.includes('data-cat="offline"'), 'HomeView.render() must attach data-cat="offline"');

    home.init({ isPopState: true });
    assert.strictEqual(pillOffline.classList.contains('active'), true,
      'HomeView.init() with ?filter=offline must activate #pill-filter-offline');
    assert.strictEqual(pillOffline.getAttribute('aria-pressed'), 'true');
    assert(homeGridEl.innerHTML.includes('neon-drift-3d'),
      'Offline vault filter must render cached game cards (neon-drift-3d)');
    assert(!homeGridEl.innerHTML.includes('neon-knight'),
      'Offline vault filter must exclude uncached games (neon-knight)');

    // When zero games are cached, offline pill must show syncing notice cleanly
    ls.removeItem('nexora_cached_neon-drift-3d');
    pillOffline.click();
    assert(homeGridEl.innerHTML.includes('No games saved for offline yet'),
      'Offline vault filter with 0 cached titles must show syncing notice');

    home.unmount();
  } finally {
    restore();
  }
}
console.log('✔ portal/pages/Home.js runtime offline filter and ?filter=offline routing verified');

// 7. Execute vite.config.js copy-static-games-and-sw plugin inside an isolated temp directory
{
  const viteConfigModule = await import('../vite.config.js');
  const viteCfg = viteConfigModule.default;
  const swPlugin = (viteCfg.plugins || []).find(p => p && p.name === 'copy-static-games-and-sw');
  assert(swPlugin && typeof swPlugin.closeBundle === 'function',
    'vite.config.js must configure copy-static-games-and-sw plugin with closeBundle()');

  const origCwd = process.cwd();
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'nexora-vite-sw-test-'));
  try {
    fs.copyFileSync(path.join(origCwd, 'sw.js'), path.join(tempRoot, 'sw.js'));
    fs.copyFileSync(path.join(origCwd, 'offline.html'), path.join(tempRoot, 'offline.html'));
    const assetsDir = path.join(tempRoot, 'dist', 'assets');
    fs.mkdirSync(assetsDir, { recursive: true });
    fs.writeFileSync(path.join(assetsDir, 'main.abc123.js'), 'console.log("main");');
    fs.writeFileSync(path.join(assetsDir, 'view-home.def456.js'), 'export const h=1;');
    fs.writeFileSync(path.join(assetsDir, 'main.ghi789.css'), 'body{}');
    fs.writeFileSync(path.join(assetsDir, 'ignored.js.map'), '{}');

    process.chdir(tempRoot);
    swPlugin.closeBundle();

    const distSwPath = path.join(tempRoot, 'dist', 'sw.js');
    assert(fs.existsSync(distSwPath), 'closeBundle() must emit dist/sw.js');
    const distSw = fs.readFileSync(distSwPath, 'utf8');
    new vm.Script(distSw, { filename: 'dist/sw.js' });
    assert(distSw.includes('/assets/main.abc123.js'), 'dist/sw.js PRECACHE_SHELL must include main bundle');
    assert(distSw.includes('/assets/view-home.def456.js'), 'dist/sw.js PRECACHE_SHELL must include view-home chunk');
    assert(distSw.includes('/assets/main.ghi789.css'), 'dist/sw.js PRECACHE_SHELL must include main stylesheet');
    assert(!distSw.includes('/assets/ignored.js.map'), 'dist/sw.js PRECACHE_SHELL must exclude source maps');
    assert(!distSw.includes("'/portal/main.js'"), 'dist/sw.js must strip dev-only /portal/ paths');
    assert(/const SHELL_VERSION = 'v2\.3\.0-[a-z0-9]+';/.test(distSw),
      'dist/sw.js must stamp unique SHELL_VERSION build hash');
    assert(fs.existsSync(path.join(tempRoot, 'dist', 'offline.html')), 'closeBundle() must copy offline.html to dist/');
  } finally {
    process.chdir(origCwd);
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
}
console.log('✔ vite.config.js copy-static-games-and-sw bundle injection verified');

console.log('\nAll Domain 22 test verifications passed cleanly!');
