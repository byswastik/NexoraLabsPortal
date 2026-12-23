/**
 * Domain 30 Verification Suite: Sandboxed Frame-0 State Hydration, Mute Sync,
 * Pause/Resume Clock Clamping & Mobile HUD Placement.
 *
 * Strictly executes real project source modules (`portal/pages/GamePlayer.js`,
 * `games/shared/nexora-sdk.js`, `portal/styles/main.css`) in Node VM + real
 * Chromium via Playwright + Vite (no self-testing mocks, GEMINI.md Rule 2).
 */

import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

// ── Minimal Node DOM/Storage shims to import GamePlayerView directly ─────────
const makeStorage = () => {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear()
  };
};

if (typeof globalThis.localStorage === 'undefined') globalThis.localStorage = makeStorage();
if (typeof globalThis.sessionStorage === 'undefined') globalThis.sessionStorage = makeStorage();
if (typeof globalThis.window === 'undefined') globalThis.window = globalThis;
if (!globalThis.window.localStorage) globalThis.window.localStorage = globalThis.localStorage;
if (!globalThis.window.sessionStorage) globalThis.window.sessionStorage = globalThis.sessionStorage;
if (!globalThis.window.location) {
  globalThis.window.location = { pathname: '/game/neon-drift-3d', search: '', hash: '', origin: 'http://127.0.0.1:4173', href: 'http://127.0.0.1:4173/game/neon-drift-3d' };
}
if (!globalThis.window.matchMedia) {
  globalThis.window.matchMedia = () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} });
}

const { GamePlayerView } = await import('../portal/pages/GamePlayer.js');
const { StorageVault } = await import('../portal/utils/storageEngine.js');

const rootDir = process.cwd();
const sdkCode = fs.readFileSync(path.join(rootDir, 'games/shared/nexora-sdk.js'), 'utf8');

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log(`✔ [PASS] ${name}`);
}
async function checkAsync(name, fn) {
  await fn();
  passed++;
  console.log(`✔ [PASS] ${name}`);
}

console.log('===============================================================');
console.log('  DOMAIN 30: SANDBOX HYDRATION, MUTE, RESUME & MOBILE HUD TEST ');
console.log('===============================================================\n');

// ── 1. GamePlayerView._getIframeSrc() Frame-0 query param injection ───────────
check('DEF-30-01 / DEF-30-02: GamePlayerView._getIframeSrc() unwraps envelope, enforces <=8192 limit, and injects &muted=1|0', () => {
  globalThis.localStorage.clear();
  const gp = new GamePlayerView({ id: 'neon-drift-3d' }, { navigateTo: () => {} });

  // Case A: Unmuted + no saved state
  let src = gp._getIframeSrc();
  let url = new URL(src, 'http://127.0.0.1:4173');
  assert.strictEqual(url.searchParams.get('muted'), '0', 'Expected muted=0 when nexora_game_muted is unset');
  assert.strictEqual(url.searchParams.get('initialState'), null, 'Expected no initialState when savestate is absent');

  // Case B: Muted + { state, updatedAt, version } envelope
  globalThis.localStorage.setItem('nexora_game_muted', 'true');
  globalThis.localStorage.setItem('nexora_savestate_neon-drift-3d', JSON.stringify({
    state: { coins: 350, unlockedSkin: 'void-wing', highScore: 98, note: '100% clear' },
    updatedAt: 1730000000000,
    version: 3
  }));
  src = gp._getIframeSrc();
  url = new URL(src, 'http://127.0.0.1:4173');
  assert.strictEqual(url.searchParams.get('muted'), '1', 'Expected muted=1 when nexora_game_muted is true');
  const rawInit = url.searchParams.get('initialState');
  assert(rawInit, 'Expected initialState query parameter to be present');
  const parsedInit = JSON.parse(rawInit);
  assert.strictEqual(parsedInit.coins, 350);
  assert.strictEqual(parsedInit.unlockedSkin, 'void-wing');
  assert.strictEqual(parsedInit.highScore, 98);
  assert.strictEqual(parsedInit.note, '100% clear');

  // Case C: Payload > 8192 chars is omitted safely
  globalThis.localStorage.setItem('nexora_savestate_neon-drift-3d', JSON.stringify({
    state: { blob: 'x'.repeat(8200) },
    updatedAt: Date.now(),
    version: 4
  }));
  src = gp._getIframeSrc();
  url = new URL(src, 'http://127.0.0.1:4173');
  assert.strictEqual(url.searchParams.get('initialState'), null, 'Payloads > 8192 chars must not be injected into URL');
  assert.strictEqual(url.searchParams.get('muted'), '1');

  // Case D: Corrupt JSON in localStorage never throws
  globalThis.localStorage.setItem('nexora_savestate_neon-drift-3d', '{not-valid-json');
  src = gp._getIframeSrc();
  url = new URL(src, 'http://127.0.0.1:4173');
  assert.strictEqual(url.searchParams.get('initialState'), null);

  // Case E: lists and tables kept as JSON text arrive whole (Touge's garage was empty again on every visit),
  // but not when anything inside them would be refused by itself
  const garage = {
    nexora_drift_cars: '["retro","wedge","gt"]',
    nexora_drift_upgrades: '{"engine":3,"nitroTank":1,"grip":0,"kers":2}',
    nexora_drift_credits: '640'
  };
  globalThis.localStorage.setItem('nexora_savestate_neon-drift-3d', JSON.stringify({
    state: { ...garage, trick: '["<img src=x onerror=alert(1)>"]', scheme: '{"a":"javascript:alert(1)"}', nested: '["[1]"]' },
    updatedAt: Date.now(),
    version: 5
  }));
  url = new URL(gp._getIframeSrc(), 'http://127.0.0.1:4173');
  assert.deepStrictEqual(JSON.parse(url.searchParams.get('initialState')), garage);
});

// ── Helper: boot real NexoraSDKClient in an isolated sandboxed VM ─────────────
function createSandboxedSdkVm(searchQuery, { throwLocalStorage = true } = {}) {
  let perfNow = 1000;
  let nextRafId = 1;
  const rafQueue = new Map();
  const windowListeners = new Map();
  const dispatchedEvents = [];
  const postedMessages = [];

  class FakeCustomEvent {
    constructor(type, init = {}) {
      this.type = type;
      this.detail = init.detail;
    }
  }

  const fakeWindow = {
    location: { search: searchQuery, pathname: '/games/active/neon-drift-3d/index.html', origin: 'null' },
    parent: {
      postMessage: (msg, origin) => postedMessages.push({ msg, origin })
    },
    addEventListener: (type, fn) => {
      if (!windowListeners.has(type)) windowListeners.set(type, new Set());
      windowListeners.get(type).add(fn);
    },
    removeEventListener: (type, fn) => {
      const set = windowListeners.get(type);
      if (set) set.delete(fn);
    },
    dispatchEvent: (evt) => {
      dispatchedEvents.push(evt);
      const set = windowListeners.get(evt.type);
      if (set) {
        for (const fn of Array.from(set)) {
          fn(evt);
        }
      }
      return true;
    },
    requestAnimationFrame: (cb) => {
      const id = nextRafId++;
      rafQueue.set(id, cb);
      return id;
    },
    cancelAnimationFrame: (id) => {
      rafQueue.delete(id);
    },
    performance: { now: () => perfNow }
  };

  if (throwLocalStorage) {
    Object.defineProperty(fakeWindow, 'localStorage', {
      get() {
        const err = new Error('The operation is insecure.');
        err.name = 'SecurityError';
        throw err;
      }
    });
  }

  const ctx = {
    window: fakeWindow,
    document: {
      hidden: false,
      addEventListener: () => {},
      removeEventListener: () => {},
      createElement: () => ({ getContext: () => null })
    },
    CustomEvent: FakeCustomEvent,
    URLSearchParams,
    URL,
    performance: fakeWindow.performance,
    Math: Object.create(Math),
    Date,
    Set,
    Map,
    Array,
    Object,
    Number,
    String,
    Boolean,
    JSON,
    Promise,
    Uint8Array,
    Float32Array,
    Error,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    console: { log: () => {}, warn: () => {}, error: () => {} }
  };

  vm.runInNewContext(sdkCode, ctx);
  const sdk = ctx.window.NexoraSDK;

  return {
    sdk,
    ctx,
    dispatchedEvents,
    postedMessages,
    setPerfNow: (v) => { perfNow = v; },
    stepRaf: (nativeTs) => {
      const entries = Array.from(rafQueue.entries());
      rafQueue.clear();
      for (const [, cb] of entries) {
        cb(nativeTs);
      }
    },
    triggerMessage: (data) => {
      const listeners = windowListeners.get('message');
      if (listeners) {
        for (const fn of Array.from(listeners)) {
          fn({ data, source: fakeWindow.parent, origin: 'http://127.0.0.1:4173' });
        }
      }
    }
  };
}

// ── 2. Frame-0 ?initialState= hydration + ?muted=1 under opaque origin="null" ─
check('DEF-30-01 / DEF-30-02: NexoraSDKClient hydrates ?initialState= (with %) and sets isMuted + audio.isMuted on Frame 0 without postMessage', () => {
  const payload = { coins: 920, note: '100% rank', upgrades: { shield: 2 } };
  const query = `?seed=s1&nonce=abc123&muted=1&initialState=${encodeURIComponent(JSON.stringify(payload))}`;
  const env = createSandboxedSdkVm(query, { throwLocalStorage: true });

  assert.strictEqual(env.sdk.isMuted, true, 'NexoraSDK.isMuted must be true on Frame 0 when ?muted=1');
  assert.strictEqual(env.sdk.audio.isMuted, true, 'NexoraSDK.audio.isMuted must be synced to true on Frame 0');
  assert.strictEqual(env.sdk.storage.hasLocalStorage, false, 'Sandboxed origin=null must detect SecurityError cleanly');
  assert.strictEqual(env.sdk.storage._isHydrated, true, 'Storage must already be hydrated synchronously on Frame 0');
  assert.strictEqual(env.sdk.storage.get('coins'), 920);
  assert.strictEqual(env.sdk.storage.get('note'), '100% rank');
  assert.strictEqual(JSON.stringify(env.sdk.storage.get('upgrades')), JSON.stringify({ shield: 2 }));

  // Also test ?muted=true variant
  const envTrue = createSandboxedSdkVm('?muted=true');
  assert.strictEqual(envTrue.sdk.isMuted, true, 'NexoraSDK.isMuted must be true when ?muted=true');
  assert.strictEqual(envTrue.sdk.audio.isMuted, true);

  // Also test default ?muted=0 stays unmuted
  const envUnmuted = createSandboxedSdkVm('?muted=0');
  assert.strictEqual(envUnmuted.sdk.isMuted, false);
  assert.strictEqual(envUnmuted.sdk.audio.isMuted, false);
});

// ── 3. NexoraStorageEngine.hydrate() dispatches nexora:state_hydrated ────────
check('DEF-30-01: NexoraStorageEngine.hydrate() populates memStore/map and dispatches window "nexora:state_hydrated" with { detail: { state } }', () => {
  const env = createSandboxedSdkVm('?seed=s1&nonce=n1&muted=0', { throwLocalStorage: true });
  let receivedEvent = null;
  env.ctx.window.addEventListener('nexora:state_hydrated', (e) => {
    receivedEvent = e;
  });

  env.triggerMessage({
    type: 'NEXORA_LOAD_STATE_RESPONSE',
    nonce: 'n1',
    payload: { state: { highScore: 1440, level: 7 } }
  });

  assert(receivedEvent, 'nexora:state_hydrated event must be dispatched on window');
  assert(receivedEvent.detail && receivedEvent.detail.state, 'Event detail must wrap { state }');
  assert.strictEqual(receivedEvent.detail.state.highScore, 1440);
  assert.strictEqual(receivedEvent.detail.state.level, 7);
  assert.strictEqual(env.sdk.storage.get('highScore'), 1440);
});

// ── 4. Pause/Resume RAF delta clamp <= 16.67ms & nexora:resume event ─────────
check('DEF-30-03: Pause/Resume clamps first resumed RAF virtual timestamp delta <= 16.67ms and dispatches nexora:resume { pausedDurationMs }', () => {
  const env = createSandboxedSdkVm('?seed=s2&nonce=n2&muted=0');
  const seenTimestamps = [];
  let running = true;

  function tick(ts) {
    seenTimestamps.push(ts);
    if (running) {
      env.ctx.window.requestAnimationFrame(tick);
    }
  }

  env.ctx.window.requestAnimationFrame(tick);
  env.setPerfNow(1000);
  env.stepRaf(1000); // Frame 1: 1000
  env.setPerfNow(1016);
  env.stepRaf(1016); // Frame 2: 1016

  // Pause happens 184ms after last RAF frame (simulating backgrounded tab / stalled frame before pause)
  env.setPerfNow(1200);
  env.sdk.setPause(true);

  // User stays paused for 5000ms
  let resumeEvent = null;
  env.ctx.window.addEventListener('nexora:resume', (e) => {
    resumeEvent = e;
  });

  env.setPerfNow(6200);
  env.sdk.setPause(false);

  assert(resumeEvent, 'setPause(false) must dispatch nexora:resume on window');
  assert.strictEqual(resumeEvent.detail.pausedDurationMs, 5000, 'pausedDurationMs must report 5000ms');

  // First RAF after resume arrives 60ms later at nativeTs=6260 (raw delta would be 244ms without clamp!)
  env.setPerfNow(6260);
  env.stepRaf(6260);

  // Subsequent normal frame 16ms later at nativeTs=6276
  env.setPerfNow(6276);
  env.stepRaf(6276);
  running = false;

  assert.strictEqual(seenTimestamps.length, 4);
  const prePauseTs = seenTimestamps[1];
  const firstResumeTs = seenTimestamps[2];
  const secondResumeTs = seenTimestamps[3];

  const resumeDelta = firstResumeTs - prePauseTs;
  const followUpDelta = secondResumeTs - firstResumeTs;

  assert(resumeDelta >= 0 && resumeDelta <= 16.670001, `First post-resume delta (${resumeDelta}ms) must be clamped to <= 16.67ms`);
  assert(Math.abs(followUpDelta - 16) < 0.01, `Subsequent frame delta (${followUpDelta}ms) must continue smoothly at 16ms without snapping forward`);
});

// ── 5. Real Chromium Playwright check (Mobile HUD, Frame-0 Hydration & Mute) ─
await checkAsync('DEF-30-01..04: Real Chromium 390x844 mobile GamePlayer verifies Frame-0 sandboxed hydration, ?muted=1, and zero overlapping #mobile-fs-prompt', async () => {
  const server = await createServer({
    root: rootDir,
    server: { port: 0, host: '127.0.0.1', strictPort: false },
    logLevel: 'silent'
  });
  await server.listen();
  const port = server.httpServer.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;
  const browser = await chromium.launch({ headless: true });

  try {
    // Part A: Mobile 390x844 GamePlayer HUD + _getIframeSrc() verification
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true
    });
    const page = await context.newPage();

    // Seed localStorage on portal origin BEFORE navigating to /game/neon-drift-3d
    await page.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => {
      localStorage.setItem('nexora_game_muted', 'true');
      localStorage.setItem('nexora_savestate_neon-drift-3d', JSON.stringify({
        state: { coins: 777, bestScore: 42 },
        updatedAt: Date.now(),
        version: 2
      }));
    });

    await page.goto(`${baseUrl}/game/neon-drift-3d`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#nexora-game-frame', { timeout: 10000 });
    await page.waitForSelector('#ctrl-fs-btn', { timeout: 10000 });

    const iframeSrc = await page.getAttribute('#nexora-game-frame', 'src');
    const parsedSrc = new URL(iframeSrc, baseUrl);
    assert.strictEqual(parsedSrc.searchParams.get('muted'), '1', 'Iframe src must include muted=1');
    assert.deepStrictEqual(
      JSON.parse(parsedSrc.searchParams.get('initialState')),
      { coins: 777, bestScore: 42 },
      'Iframe src must include unwrapped initialState'
    );

    // P0-5: Floating #mobile-fs-prompt overlay must be removed; bottom control bar #ctrl-fs-btn remains accessible
    const fsLayout = await page.evaluate(() => {
      const pill = document.getElementById('mobile-fs-prompt');
      const ctrlBtn = document.getElementById('ctrl-fs-btn');
      const stage = document.getElementById('player-viewport-frame')?.getBoundingClientRect();
      const btnRect = ctrlBtn?.getBoundingClientRect();
      return {
        hasFloatingPrompt: Boolean(pill),
        hasControlBarBtn: Boolean(ctrlBtn),
        btnWidth: btnRect?.width || 0,
        btnHeight: btnRect?.height || 0,
        belowStage: Boolean(stage && btnRect && btnRect.top >= stage.bottom - 2)
      };
    });
    assert.strictEqual(fsLayout.hasFloatingPrompt, false, 'Floating #mobile-fs-prompt must be removed from mobile game stage');
    assert.strictEqual(fsLayout.hasControlBarBtn, true, '#ctrl-fs-btn must exist in GamePlayer control bar');
    assert(fsLayout.btnWidth > 0 && fsLayout.btnHeight > 0, '#ctrl-fs-btn must be visible with non-zero dimensions on mobile');
    assert.strictEqual(fsLayout.belowStage, true, '#ctrl-fs-btn must sit cleanly below game stage without overlapping HUD');

    // Part B: Verify Split-Trust sandboxed iframe (allow-scripts allow-pointer-lock allow-same-origin for curated /games/active/*)
    // still hydrates Frame-0 state + mute cleanly before postMessage without touching parent cookies/dom
    const frameElement = await page.locator('#nexora-game-frame').elementHandle();
    const frameSandboxAttr = await frameElement.getAttribute('sandbox');
    const frame = await frameElement.contentFrame();
    await frame.waitForFunction(() => Boolean(window.NexoraSDK), { timeout: 10000 });
    const frameZeroState = await frame.evaluate(() => ({
      origin: window.origin,
      isMuted: window.NexoraSDK.isMuted,
      audioMuted: window.NexoraSDK.audio ? window.NexoraSDK.audio.isMuted : null,
      coins: window.NexoraSDK.storage.get('coins'),
      bestScore: window.NexoraSDK.storage.get('bestScore'),
      isHydrated: window.NexoraSDK.storage._isHydrated
    }));

    assert.strictEqual(frameSandboxAttr, 'allow-scripts allow-pointer-lock allow-same-origin', 'Curated first-party game iframe uses Split-Trust sandbox attributes');
    assert.strictEqual(frameZeroState.origin, baseUrl, 'Curated first-party game iframe resolves portal same-origin under Split-Trust');
    assert.strictEqual(frameZeroState.isMuted, true, 'Sandboxed Frame-0 NexoraSDK.isMuted must be true');
    assert.strictEqual(frameZeroState.audioMuted, true, 'Sandboxed Frame-0 NexoraAudio.isMuted must be true');
    assert.strictEqual(frameZeroState.isHydrated, true, 'Sandboxed Frame-0 storage must be hydrated immediately');
    assert.strictEqual(frameZeroState.coins, 777, 'Sandboxed Frame-0 storage must contain coins=777');
    assert.strictEqual(frameZeroState.bestScore, 42, 'Sandboxed Frame-0 storage must contain bestScore=42');

    await context.close();
  } finally {
    await browser.close();
    await server.close();
  }
});

// ── 6. P0-01 & P0-03: Map.prototype shadowing keys & double .state unwrap ─────
check('P0-01 / P0-03: NexoraStorageEngine handles has/get/set/state keys cleanly without Map shadowing or sibling-key wipe', () => {
  const initPayload = { has: 1, set: 2, get: 'v', delete: false, state: { stage: 3 }, coins: 99 };
  const query = `?seed=s3&nonce=n3&muted=1&initialState=${encodeURIComponent(JSON.stringify(initPayload))}`;
  const env = createSandboxedSdkVm(query, { throwLocalStorage: true });

  assert.strictEqual(env.sdk.storage.get('has'), 1, 'Key "has" must not shadow Map.prototype.has');
  assert.strictEqual(env.sdk.storage.get('set'), 2, 'Key "set" must not shadow Map.prototype.set');
  assert.strictEqual(env.sdk.storage.get('get'), 'v', 'Key "get" must not shadow Map.prototype.get');
  assert.strictEqual(env.sdk.storage.get('delete'), false, 'Key "delete" must not shadow Map.prototype.delete');
  assert.deepStrictEqual(env.sdk.storage.get('state'), { stage: 3 }, 'Plain key "state" must not be double-unwrapped');
  assert.strictEqual(env.sdk.storage.get('coins'), 99, 'Sibling keys alongside "state" must survive');

  assert.strictEqual(env.sdk.storage.set('has', 42), true, 'Setting key "has" must keep Map.prototype.set intact');
  assert.strictEqual(env.sdk.storage.get('has'), 42);
  assert.strictEqual(env.sdk.storage.remove('delete'), true);
  assert.strictEqual(env.sdk.storage.get('delete', 'fallback'), 'fallback');

  // Also test pre-hydration dirty write + hydrate() with plain key "state": "menu" + "has"/"set"
  const envHydrate = createSandboxedSdkVm('?seed=s3b&nonce=n3b&muted=1', { throwLocalStorage: true });
  assert.strictEqual(envHydrate.sdk.storage.set('has', 42), true, 'Pre-hydration set on key "has" must succeed');
  assert.strictEqual(envHydrate.sdk.storage.remove('delete'), true, 'Pre-hydration remove on key "delete" must succeed');
  envHydrate.triggerMessage({
    type: 'NEXORA_STATE_LOADED',
    nonce: 'n3b',
    payload: { state: { has: 'h2', set: 's2', delete: 'should-stay-deleted', state: 'menu', coins: 150 } }
  });
  assert.strictEqual(envHydrate.sdk.storage.get('state'), 'menu', 'hydrate() must preserve string value at key "state"');
  assert.strictEqual(envHydrate.sdk.storage.get('coins'), 150, 'hydrate() must preserve sibling keys');
  assert.strictEqual(envHydrate.sdk.storage.get('set'), 's2', 'hydrate() must populate non-Map-shadowing keys');
  assert.strictEqual(envHydrate.sdk.storage.get('has'), 42, 'Frame-0 pre-hydration dirty write to "has" must beat older hydrated value');
  assert.strictEqual(envHydrate.sdk.storage.get('delete', 'gone'), 'gone', 'Frame-0 pre-hydration remove("delete") must beat older hydrated value');
});

// ── 7. P0-03: Frame-0 set() before hydration emits partial save & preserves >8 KB persisted state ──
check('P0-03: Frame-0 set() before hydration emits partial:true save without wiping >8 KB persisted state', () => {
  const env = createSandboxedSdkVm('?seed=s4&nonce=n4&muted=0', { throwLocalStorage: true });
  assert.strictEqual(env.sdk.storage._isHydrated, false);

  // Frame-0 mutation before async NEXORA_STATE_LOADED arrives
  env.sdk.storage.set('launches', 1);
  const preHydrateSaves = env.postedMessages.filter(m => m.msg?.type === 'NEXORA_SAVE_STATE');
  assert.strictEqual(preHydrateSaves.length, 1, 'Pre-hydration set() must emit partial NEXORA_SAVE_STATE');
  assert.strictEqual(preHydrateSaves[0].msg.payload.partial, true, 'Pre-hydration save must set partial: true');
  assert.deepStrictEqual(preHydrateSaves[0].msg.payload.dirtyKeys, ['launches']);
  assert.deepStrictEqual(preHydrateSaves[0].msg.payload.deletedKeys, []);

  const largeBlob = 'z'.repeat(9000);
  env.triggerMessage({
    type: 'NEXORA_STATE_LOADED',
    nonce: 'n4',
    payload: { state: { bigBlob: largeBlob, coins: 400, launches: 0 } }
  });

  assert.strictEqual(env.sdk.storage._isHydrated, true);
  assert.strictEqual(env.sdk.storage.get('bigBlob'), largeBlob, 'Persisted >8 KB key must be preserved');
  assert.strictEqual(env.sdk.storage.get('coins'), 400, 'Persisted sibling key must be preserved');
  assert.strictEqual(env.sdk.storage.get('launches'), 1, 'Frame-0 dirty write must survive hydration');

  const postHydrateSaves = env.postedMessages.filter(m => m.msg?.type === 'NEXORA_SAVE_STATE');
  assert(postHydrateSaves.length >= 2, 'Dirty Frame-0 keys must flush via NEXORA_SAVE_STATE once hydrated');
  const lastSaved = postHydrateSaves[postHydrateSaves.length - 1].msg.payload.state;
  assert.strictEqual(lastSaved.bigBlob.length, 9000);
  assert.strictEqual(lastSaved.launches, 1);
  assert.notStrictEqual(postHydrateSaves[postHydrateSaves.length - 1].msg.payload.partial, true, 'Post-hydration flush must not be marked partial');
});

// ── 8. P0-02 & P2-04: StorageVault.loadGameState() split-brain reconciliation ─
await checkAsync('P0-02: StorageVault.loadGameState() lets newer smaller localStorage beat older larger IndexedDB', async () => {
  const idbStore = new Map();
  idbStore.set('split-brain-game', {
    gameId: 'split-brain-game',
    payload: {
      state: { score: 100, blob: 'a'.repeat(500) },
      updatedAt: 1000,
      version: 1
    }
  });
  idbStore.set('envelope-nested-state', {
    gameId: 'envelope-nested-state',
    payload: {
      state: { state: { stage: 2 }, coins: 50 },
      updatedAt: 3000,
      version: 3
    }
  });

  const mockDb = {
    transaction: (storeName) => {
      let txRef = null;
      const tx = {
        oncomplete: null,
        onerror: null,
        onabort: null,
        objectStore: () => ({
          keyPath: 'gameId',
          get: (key) => {
            const req = { result: idbStore.get(key) || null, onsuccess: null };
            queueMicrotask(() => {
              if (req.onsuccess) req.onsuccess({ target: req });
              if (txRef.oncomplete) txRef.oncomplete();
            });
            return req;
          },
          put: (record) => {
            idbStore.set(record.gameId, record);
            queueMicrotask(() => {
              if (txRef.oncomplete) txRef.oncomplete();
            });
          }
        })
      };
      txRef = tx;
      return tx;
    }
  };

  const prevDb = StorageVault.db;
  const prevInit = StorageVault._initPromise;
  const prevSupported = StorageVault.isIdbSupported;
  StorageVault.db = mockDb;
  StorageVault._initPromise = Promise.resolve(mockDb);
  StorageVault.isIdbSupported = true;
  globalThis.localStorage.clear();

  try {
    globalThis.localStorage.setItem('nexora_savestate_split-brain-game', JSON.stringify({
      state: { score: 900 },
      updatedAt: 2000,
      version: 2
    }));

    const loaded = await StorageVault.loadGameState('split-brain-game');
    assert.deepStrictEqual(loaded, { score: 900 }, 'Newer smaller localStorage save must beat older larger IndexedDB save');
    await new Promise(r => setTimeout(r, 10));
    assert.strictEqual(idbStore.get('split-brain-game')?.payload?.state?.score, 900, 'IndexedDB must be reconciled to newer localStorage');

    const loadedNested = await StorageVault.loadGameState('envelope-nested-state');
    assert.deepStrictEqual(loadedNested, { state: { stage: 2 }, coins: 50 }, 'Envelope must unwrap only outer layer once');
  } finally {
    StorageVault.db = prevDb;
    StorageVault._initPromise = prevInit;
    StorageVault.isIdbSupported = prevSupported;
    globalThis.localStorage.clear();
  }
});

// ── 9. P0-03 (Host), P1-04 & P2-04: Single LOAD_STATE, Quota/SecurityError resilience ─
await checkAsync('P0-03 / P1-04 / P2-04: GamePlayerView emits single STATE_LOADED & survives host QuotaExceededError / SecurityError', async () => {
  const gp = new GamePlayerView({ id: 'neon-drift-3d', title: 'Touge Legends 3D', category: 'racing', src: '/games/active/neon-drift-3d/index.html' }, { navigateTo: () => {} });
  const postedToIframe = [];
  const fakeCw = {
    postMessage: (msg, origin) => postedToIframe.push({ msg, origin })
  };
  gp.iframeElement = { contentWindow: fakeCw };

  // Seed StorageVault fallback via localStorage and trigger NEXORA_LOAD_STATE
  globalThis.localStorage.clear();
  globalThis.localStorage.setItem('nexora_savestate_neon-drift-3d', JSON.stringify({
    state: { coins: 333, state: 'world-2' },
    updatedAt: Date.now(),
    version: 5
  }));

  gp.handleSdkMessage({
    source: fakeCw,
    data: { type: 'NEXORA_LOAD_STATE', nonce: gp.sessionNonce }
  });
  await new Promise(r => setTimeout(r, 30));

  const loadResponses = postedToIframe.filter(p =>
    p.msg?.type === 'NEXORA_STATE_LOADED' ||
    p.msg?.type === 'NEXORA_LOAD_STATE' ||
    p.msg?.type === 'NEXORA_LOAD_STATE_RESPONSE'
  );
  assert.strictEqual(loadResponses.length, 1, `Expected exactly 1 hydration response, got ${loadResponses.length}`);
  assert.strictEqual(loadResponses[0].msg.type, 'NEXORA_STATE_LOADED');
  assert.deepStrictEqual(loadResponses[0].msg.payload.state, { coins: 333, state: 'world-2' });

  // Oversized >512 KB save must return NEXORA_SAVE_STATE_ERROR
  postedToIframe.length = 0;
  gp.handleSdkMessage({
    source: fakeCw,
    data: {
      type: 'NEXORA_SAVE_STATE',
      nonce: gp.sessionNonce,
      payload: { txId: 'tx-big', state: { huge: 'b'.repeat(530000) } }
    }
  });
  assert.strictEqual(postedToIframe.length, 1);
  assert.strictEqual(postedToIframe[0].msg.type, 'NEXORA_SAVE_STATE_ERROR');
  assert.strictEqual(postedToIframe[0].msg.txId, 'tx-big');

  // Partial pre-hydration NEXORA_SAVE_STATE must merge over existing >8 KB save without clobbering
  await StorageVault.saveGameState('neon-drift-3d', {
    state: { bigBlob: 'p'.repeat(9000), coins: 400, oldTemp: 'drop', launches: 0 },
    updatedAt: Date.now(),
    version: 6
  });
  postedToIframe.length = 0;
  gp._saveStateLastSentAt = 0;
  gp.handleSdkMessage({
    source: fakeCw,
    data: {
      type: 'NEXORA_SAVE_STATE',
      nonce: gp.sessionNonce,
      payload: {
        txId: 'tx-partial',
        partial: true,
        dirtyKeys: ['launches'],
        deletedKeys: ['oldTemp'],
        state: { launches: 1 }
      }
    }
  });
  await gp._saveStateChain;
  assert.strictEqual(postedToIframe.some(p => p.msg.type === 'NEXORA_SAVE_STATE_ACK' && p.msg.txId === 'tx-partial'), true, 'Partial save must ACK');
  const mergedSave = await StorageVault.loadGameState('neon-drift-3d');
  assert.strictEqual(mergedSave.bigBlob?.length, 9000, 'Partial save must preserve >8 KB sibling key');
  assert.strictEqual(mergedSave.coins, 400, 'Partial save must preserve existing sibling keys');
  assert.strictEqual(mergedSave.launches, 1, 'Partial save must apply dirtyKeys');
  assert.strictEqual(Object.prototype.hasOwnProperty.call(mergedSave, 'oldTemp'), false, 'Partial save must apply deletedKeys');

  // Test QuotaExceededError + SecurityError on host localStorage during toggleMute() and init()
  const origStorage = globalThis.localStorage;
  const origDoc = globalThis.document;
  const origWinAdd = globalThis.window.addEventListener;
  const origWinRemove = globalThis.window.removeEventListener;
  let addedNavigatorStub = false;
  const addedWinListeners = [];

  try {
    globalThis.localStorage = {
      getItem: () => { const e = new Error('SecurityError'); e.name = 'SecurityError'; throw e; },
      setItem: () => { const e = new Error('QuotaExceededError'); e.name = 'QuotaExceededError'; throw e; },
      removeItem: () => { const e = new Error('SecurityError'); e.name = 'SecurityError'; throw e; }
    };
    globalThis.window.localStorage = globalThis.localStorage;

    // Stub minimal DOM before toggleMute() & init() so UI/Toast + IPC wiring execute cleanly under QuotaExceededError
    const fakeEl = () => ({
      classList: { add: () => {}, remove: () => {}, toggle: () => {}, contains: () => false },
      setAttribute: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      appendChild: () => {},
      querySelector: () => fakeEl(),
      querySelectorAll: () => [],
      style: { setProperty: () => {} },
      dataset: {},
      innerHTML: '',
      textContent: ''
    });
    const prevWinHead = globalThis.document?.head;
    globalThis.document = {
      hidden: false,
      documentElement: { lang: 'en' },
      body: fakeEl(),
      head: prevWinHead || fakeEl(),
      createElement: () => fakeEl(),
      createElementNS: () => fakeEl(),
      getElementById: () => fakeEl(),
      querySelector: () => fakeEl(),
      querySelectorAll: () => [],
      addEventListener: () => {},
      removeEventListener: () => {}
    };
    globalThis.window.addEventListener = (t, fn) => addedWinListeners.push({ t, fn });
    globalThis.window.removeEventListener = () => {};

    postedToIframe.length = 0;
    const prevMuted = gp.isMuted;
    gp.toggleMute();
    assert.strictEqual(gp.isMuted, !prevMuted, 'toggleMute() must still toggle state under QuotaExceededError');
    assert.strictEqual(
      postedToIframe.some(p => p.msg?.type === 'NEXORA_SDK_MUTE_TOGGLE' && p.msg?.payload?.isMuted === !prevMuted),
      true,
      'toggleMute() must still post NEXORA_SDK_MUTE_TOGGLE even when localStorage throws'
    );

    // Node 20 (used in CI) has no global navigator; Node 21+ does. init() reads navigator.getGamepads.
    if (typeof globalThis.navigator === 'undefined') {
      Object.defineProperty(globalThis, 'navigator', { value: { userAgent: 'node' }, configurable: true, writable: true });
      addedNavigatorStub = true;
    }
    const gpInit = new GamePlayerView({ id: 'neon-drift-3d', title: 'Touge Legends 3D', category: 'racing', src: '/games/active/neon-drift-3d/index.html' }, { navigateTo: () => {} });
    gpInit.init();
    assert.strictEqual(gpInit.isMounting, false, 'init() must finish cleanly when localStorage throws');
    assert(addedWinListeners.some(l => l.t === 'message' && l.fn === gpInit.onMessageReceived), 'init() must still bind IPC message listener');
    if (gpInit.playtimeHeartbeat) clearInterval(gpInit.playtimeHeartbeat);
    if (gpInit.mountWatchdogTimer) clearTimeout(gpInit.mountWatchdogTimer);
  } finally {
    if (addedNavigatorStub) delete globalThis.navigator;
    globalThis.localStorage = origStorage;
    globalThis.window.localStorage = origStorage;
    globalThis.document = origDoc;
    globalThis.window.addEventListener = origWinAdd;
    globalThis.window.removeEventListener = origWinRemove;
  }
});

// ── 10. P1-01, P1-03, P2-02, P2-03 & P2-05: Host Security & Pause/XP Hardening ─
check('P1-01 / P1-03 / P2-02 / P2-03 / P2-05: GamePlayerView clamps durationMs, rejects bad screenshot URLs/null source & syncs pause/XP', () => {
  globalThis.localStorage.clear();
  const gp = new GamePlayerView({ id: 'neon-drift-3d', title: 'Touge Legends 3D', category: 'racing', src: '/games/active/neon-drift-3d/index.html' }, { navigateTo: () => {} });

  // P1-01: Spoofed 1-hour durationMs at boot with valid tickCount must clamp to host uptime + 250ms and fail rate limit
  const spoofRateRejected = gp.registerNewScore(50000000, {
    durationMs: 3600000,
    tickCount: 5,
    inputDigest: 'a'.repeat(32)
  });
  assert.strictEqual(spoofRateRejected, false, 'Spoofed 1-hour durationMs with low tickCount must clamp to boot uptime & fail score rate check');

  // P1-01: Impossible tick density must also be rejected
  const spoofTickRejected = gp.registerNewScore(50, {
    durationMs: 3600000,
    tickCount: 6000,
    inputDigest: 'a'.repeat(32)
  });
  assert.strictEqual(spoofTickRejected, false, 'Implausible tickCount density vs clamped uptime must be rejected');

  // P1-01: durationMs=0 with high score must also be rejected (no rate bypass)
  gp.gameplayStartTime = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
  const zeroDurRejected = gp.registerNewScore(999999999, { tickCount: 1, inputDigest: 'a'.repeat(32) });
  assert.strictEqual(zeroDurRejected, false, 'High score with near-zero fallback duration must be rejected');

  // P2-03: Valid score awards Personal-Best XP synchronously (before 500ms toast)
  let awardedXp = 0;
  const prevAddXp = globalThis.window.addPlayerXp;
  const prevDoc10 = globalThis.document;
  const prevDispatch10 = globalThis.window.dispatchEvent;
  const prevCustomEvent10 = globalThis.CustomEvent;
  const makeNode10 = () => ({
    classList: { add: () => {}, remove: () => {}, toggle: () => {}, contains: () => false },
    setAttribute: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    appendChild: () => {},
    remove: () => {},
    querySelector: () => makeNode10(),
    querySelectorAll: () => [],
    style: { setProperty: () => {} },
    textContent: '',
    innerHTML: ''
  });
  globalThis.document = {
    body: makeNode10(),
    getElementById: () => makeNode10(),
    createElement: () => makeNode10(),
    createElementNS: () => makeNode10()
  };
  globalThis.window.dispatchEvent = () => true;
  if (typeof globalThis.CustomEvent !== 'function') {
    globalThis.CustomEvent = class { constructor(type, init) { this.type = type; this.detail = init?.detail; } };
  }
  globalThis.window.addPlayerXp = (amt) => { awardedXp += amt; };
  try {
    gp._bootPerfNow = ((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now()) - 10000;
    const accepted = gp.registerNewScore(250, { durationMs: 5000, tickCount: 300, inputDigest: 'b'.repeat(32) });
    assert.strictEqual(accepted, true, 'Plausible personal best must succeed');
    assert(awardedXp > 0, 'Personal-best XP must be awarded synchronously inside registerNewScore()');
    if (gp.highScoreToastTimeout) clearTimeout(gp.highScoreToastTimeout);
  } finally {
    globalThis.window.addPlayerXp = prevAddXp;
    globalThis.document = prevDoc10;
    globalThis.window.dispatchEvent = prevDispatch10;
    globalThis.CustomEvent = prevCustomEvent10;
  }

  // P1-03: Detached iframe (contentWindow === null) + event.source === null must be ignored, and non-raster screenshot rejected
  const receivedShots = [];
  gp.shareCardModal = { setScreenshot: (u) => receivedShots.push(u) };
  gp.iframeElement = { contentWindow: null };
  gp.handleSdkMessage({
    source: null,
    data: { type: 'NEXORA_SCREENSHOT_CAPTURED', nonce: gp.sessionNonce, payload: { dataUrl: 'data:image/png;base64,AAAA' } }
  });
  assert.strictEqual(receivedShots.length, 0, 'Detached iframe null source must be rejected');

  const msgs = [];
  const fakeCw = { postMessage: (m) => msgs.push(m) };
  gp.iframeElement = { contentWindow: fakeCw };
  gp.handleSdkMessage({
    source: fakeCw,
    data: { type: 'NEXORA_SCREENSHOT_CAPTURED', nonce: gp.sessionNonce, payload: { dataUrl: 'https://attacker.example/beacon.png' } }
  });
  gp.handleSdkMessage({
    source: fakeCw,
    data: { type: 'NEXORA_SCREENSHOT_CAPTURED', nonce: gp.sessionNonce, payload: { dataUrl: 'data:image/svg+xml;base64,PHN2Zz4=' } }
  });
  assert.strictEqual(receivedShots.length, 0, 'External URL and SVG dataUrl screenshots must be rejected');

  gp.handleSdkMessage({
    source: fakeCw,
    data: { type: 'NEXORA_SCREENSHOT_CAPTURED', nonce: gp.sessionNonce, payload: { dataUrl: 'data:image/png;base64,iVBORw0KGgo=' } }
  });
  assert.strictEqual(receivedShots.length, 1, 'Valid raster PNG dataUrl from live iframe must be accepted');

  // P2-02: Unified pause flags prevent premature RESUME_GAME while tab is still hidden
  msgs.length = 0;
  gp._isTabHidden = true;
  gp._isScrolledOut = true;
  gp._syncPauseState({ allowResume: true });
  gp._isScrolledOut = false;
  gp._syncPauseState({ allowResume: true });
  assert.strictEqual(msgs.some(m => m.type === 'NEXORA_RESUME_GAME'), false, 'RESUME_GAME must not fire while _isTabHidden is true');
  gp._isTabHidden = false;
  gp._syncPauseState({ allowResume: true });
  assert.strictEqual(msgs.some(m => m.type === 'NEXORA_RESUME_GAME'), true, 'RESUME_GAME must fire once all pause flags clear');

  // P2-05: Duplicate SDK_READY + GAME_READY emits CHALLENGE_INIT at most once per session
  msgs.length = 0;
  gp.challenge = { seed: 's1', targetScore: 500, challenger: 'Rival', isVerified: true };
  gp._hasTrackedReady = false;
  gp._hasSentChallengeInit = false;
  const prevDocReady = globalThis.document;
  globalThis.document = { hidden: false, getElementById: () => null };
  try {
    gp.handleSdkMessage({ source: fakeCw, data: { type: 'NEXORA_SDK_READY', nonce: gp.sessionNonce } });
    gp.handleSdkMessage({ source: fakeCw, data: { type: 'NEXORA_GAME_READY', nonce: gp.sessionNonce } });
  } finally {
    globalThis.document = prevDocReady;
  }
  assert.strictEqual(gp._hasTrackedReady, true);
  assert.strictEqual(
    msgs.filter(m => m.type === 'NEXORA_CHALLENGE_INIT').length,
    1,
    'CHALLENGE_INIT must be emitted once across duplicate READY signals'
  );
  assert.strictEqual(
    msgs.filter(m => m.type === 'NEXORA_CHALLENGE_DATA').length,
    0,
    'Deprecated duplicate NEXORA_CHALLENGE_DATA must not be emitted'
  );
});

console.log(`\n===============================================================`);
console.log(`🎉 DOMAIN 30 VERIFICATION PASSED (${passed} / ${passed} checks)`);
console.log(`===============================================================`);
