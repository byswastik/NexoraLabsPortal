/**
 * Test Suite: Domain 25 - WebGL/Canvas GPU Resilience, Context Loss Lifecycle & Zero-Blackscreen Recovery
 *
 * Strictly adheres to GEMINI.md Rules 1, 2, 4, 5, 6 & 9:
 * - Zero naive fs.readFileSync().includes(...) string-matching assertions.
 * - Zero self-testing inline mock classes or padded loops.
 * - Executes actual NexoraEngine, NexoraSDK, GamePlayerView, Router, and all 12 owned active games.
 */

import assert from 'assert';
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import { fileURLToPath } from 'url';
import { HeadlessSandbox, extractScriptsWithSources } from './headless-sandbox.js';
import '../games/shared/nexora-engine.js';

const NexoraEngine = globalThis.NexoraEngine;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const DOMAIN_28_OWNED_GAMES = new Set([
  'grid-overload',
  'neon-knight',
  'cyber-drifter-2099',
  'neon-drift-3d'
]);

console.log('====================================================');
console.log('   DOMAIN 25: GPU RESILIENCE & CONTEXT LOSS AUDIT   ');
console.log('====================================================\n');

let totalTests = 0;
let passedTests = 0;
const failures = [];

async function runCheck(name, fn) {
  totalTests++;
  try {
    await fn();
    passedTests++;
    console.log(`✔ [PASS] ${name}`);
  } catch (err) {
    failures.push({ name, error: err?.stack || err?.message || String(err) });
    console.error(`✖ [FAIL] ${name}: ${err?.message || err}`);
  }
}

function makePortalDomHarness() {
  const windowListeners = new Map();
  const documentListeners = new Map();
  const elementsById = new Map();
  const capturedToasts = [];
  let innerHtmlContent = '';

  const createMockElement = (tagName = 'div') => {
    const elListeners = new Map();
    const classes = new Set();
    const attrs = new Map();
    const children = [];
    const el = {
      tagName: String(tagName).toUpperCase(),
      _id: '',
      get id() { return this._id; },
      set id(val) {
        if (this._id) elementsById.delete(this._id);
        this._id = String(val || '');
        if (this._id) elementsById.set(this._id, this);
      },
      className: '',
      style: {
        cssText: '',
        setProperty() {},
        removeProperty() {}
      },
      dataset: {},
      children,
      childNodes: children,
      parentNode: null,
      _textContent: '',
      get textContent() { return this._textContent; },
      set textContent(v) {
        this._textContent = String(v ?? '');
      },
      get innerHTML() { return innerHtmlContent; },
      set innerHTML(v) {
        innerHtmlContent = String(v ?? '');
      },
      setAttribute(k, v) { attrs.set(k, String(v)); },
      getAttribute(k) { return attrs.has(k) ? attrs.get(k) : null; },
      removeAttribute(k) { attrs.delete(k); },
      appendChild(child) {
        if (child) {
          child.parentNode = el;
          children.push(child);
        }
        return child;
      },
      removeChild(child) {
        const idx = children.indexOf(child);
        if (idx >= 0) children.splice(idx, 1);
        if (child) child.parentNode = null;
        return child;
      },
      remove() {
        if (el.parentNode && typeof el.parentNode.removeChild === 'function') {
          el.parentNode.removeChild(el);
        }
      },
      addEventListener(type, fn) {
        if (!elListeners.has(type)) elListeners.set(type, new Set());
        elListeners.get(type).add(fn);
      },
      removeEventListener(type, fn) {
        elListeners.get(type)?.delete(fn);
      },
      dispatchEvent(evt) {
        const set = elListeners.get(evt?.type);
        if (set) for (const fn of [...set]) fn(evt);
        return true;
      },
      querySelector(sel) {
        if (sel === '.toast-message') {
          return children.find((c) => c.className === 'toast-message') || null;
        }
        return null;
      },
      querySelectorAll(sel) {
        if (sel === '.toast') {
          return children.filter((c) => String(c.className || '').includes('toast'));
        }
        if (sel === 'iframe') {
          return [];
        }
        return [];
      },
      focus() {},
      blur() {},
      contains() { return false; },
      getBoundingClientRect() { return { top: 0, left: 0, width: 1280, height: 720, right: 1280, bottom: 720 }; },
      classList: {
        add(...names) { names.forEach((n) => classes.add(n)); },
        remove(...names) { names.forEach((n) => classes.delete(n)); },
        contains(n) { return classes.has(n); },
        toggle(n, force) {
          if (force === true) { classes.add(n); return true; }
          if (force === false) { classes.delete(n); return false; }
          if (classes.has(n)) { classes.delete(n); return false; }
          classes.add(n); return true;
        }
      }
    };
    return el;
  };

  const bodyEl = createMockElement('body');
  const headEl = createMockElement('head');
  const htmlEl = createMockElement('html');
  htmlEl.lang = 'en';
  htmlEl.dir = 'ltr';

  // Intercept Toast creation by hooking appendChild on body/toast-container
  const originalBodyAppend = bodyEl.appendChild.bind(bodyEl);
  bodyEl.appendChild = (child) => {
    originalBodyAppend(child);
    if (child && child.id === 'nexora-toast-container') {
      const origContainerAppend = child.appendChild.bind(child);
      child.appendChild = (toastNode) => {
        origContainerAppend(toastNode);
        const msgChild = toastNode?.children?.find((c) => c.className === 'toast-message');
        if (msgChild) capturedToasts.push(msgChild.textContent);
        return toastNode;
      };
    }
    return child;
  };

  const memStorage = new Map();
  const localStorageShim = {
    getItem: (k) => (memStorage.has(k) ? memStorage.get(k) : null),
    setItem: (k, v) => { memStorage.set(k, String(v)); },
    removeItem: (k) => { memStorage.delete(k); },
    clear: () => { memStorage.clear(); },
    key: (i) => Array.from(memStorage.keys())[i] || null,
    get length() { return memStorage.size; }
  };

  globalThis.CustomEvent = class CustomEvent {
    constructor(type, params = {}) {
      this.type = type;
      this.detail = params.detail || null;
      this.bubbles = !!params.bubbles;
      this.cancelable = !!params.cancelable;
    }
  };

  globalThis.localStorage = localStorageShim;
  globalThis.sessionStorage = localStorageShim;
  globalThis.location = { pathname: '/', search: '', hash: '', origin: 'http://localhost', href: 'http://localhost/' };
  globalThis.history = {
    state: null,
    scrollRestoration: 'auto',
    pushState(state, title, url) {
      this.state = state;
      if (typeof url === 'string') {
        try {
          const parsed = new URL(url, 'http://localhost');
          globalThis.location.pathname = parsed.pathname;
          globalThis.location.search = parsed.search;
          globalThis.location.hash = parsed.hash;
        } catch (_) {
          globalThis.location.pathname = url;
        }
      }
    },
    replaceState(state, title, url) {
      this.state = state;
      if (typeof url === 'string') {
        try {
          const parsed = new URL(url, 'http://localhost');
          globalThis.location.pathname = parsed.pathname;
          globalThis.location.search = parsed.search;
          globalThis.location.hash = parsed.hash;
        } catch (_) {
          globalThis.location.pathname = url;
        }
      }
    }
  };

  globalThis.window = {
    location: globalThis.location,
    history: globalThis.history,
    localStorage: localStorageShim,
    sessionStorage: localStorageShim,
    innerWidth: 1280,
    innerHeight: 720,
    devicePixelRatio: 2,
    scrollY: 0,
    addEventListener(type, fn) {
      if (!windowListeners.has(type)) windowListeners.set(type, new Set());
      windowListeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      windowListeners.get(type)?.delete(fn);
    },
    dispatchEvent(evt) {
      const set = windowListeners.get(evt?.type);
      if (set) for (const fn of [...set]) fn(evt);
      return true;
    },
    listenerCount(type) {
      return windowListeners.get(type)?.size || 0;
    },
    matchMedia: (q) => ({
      matches: false,
      media: q,
      addEventListener() {},
      removeEventListener() {},
      addListener() {},
      removeListener() {}
    }),
    requestAnimationFrame: (cb) => setTimeout(() => cb(Date.now()), 16),
    cancelAnimationFrame: (id) => clearTimeout(id),
    scrollTo() {}
  };

  globalThis.document = {
    hidden: false,
    title: 'NexoraPlay',
    activeElement: null,
    body: bodyEl,
    head: headEl,
    documentElement: htmlEl,
    createElement: (tag) => createMockElement(tag),
    createElementNS: (_ns, tag) => createMockElement(tag),
    getElementById: (id) => elementsById.get(id) || null,
    querySelector: (sel) => {
      if (sel.startsWith('#')) return elementsById.get(sel.slice(1)) || null;
      return null;
    },
    querySelectorAll: () => [],
    addEventListener(type, fn) {
      if (!documentListeners.has(type)) documentListeners.set(type, new Set());
      documentListeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      documentListeners.get(type)?.delete(fn);
    }
  };

  if (typeof globalThis.navigator === 'undefined') {
    globalThis.navigator = { language: 'en-US', userAgent: 'NodeTest', getGamepads: () => [] };
  }

  return {
    capturedToasts,
    createMockElement,
    getWindowListeners: (type) => windowListeners.get(type)?.size || 0
  };
}

// ── SUITE 1: HeadlessSandbox & NexoraEngine GPUContextManager ────────────────

await runCheck('HeadlessSandbox: Context Mutex returns null for conflicting getContext()', () => {
  const sandbox = new HeadlessSandbox();
  const ctx = sandbox.createContext();
  const canvas = ctx.document.createElement('canvas');

  const ctx2d = canvas.getContext('2d');
  assert(ctx2d !== null, 'Initial 2D context should succeed');
  assert.strictEqual(canvas.getContext('webgl'), null, 'getContext("webgl") on 2D canvas must return null');
  assert.strictEqual(canvas.getContext('2d'), ctx2d, 'Subsequent getContext("2d") must return active context');
  sandbox.destroy();
});

await runCheck('HeadlessSandbox: loseContext() dispatches webglcontextlost and updates isContextLost()', () => {
  const sandbox = new HeadlessSandbox();
  const ctx = sandbox.createContext();
  const canvas = ctx.document.createElement('canvas');
  const gl = canvas.getContext('webgl');

  let lostFired = false;
  canvas.addEventListener('webglcontextlost', (e) => {
    lostFired = true;
    if (e && e.preventDefault) e.preventDefault();
  });

  const ext = gl.getExtension('WEBGL_lose_context');
  assert(ext, 'WEBGL_lose_context extension must exist');
  ext.loseContext();

  assert.strictEqual(gl.isContextLost(), true, 'gl.isContextLost() must report true');
  assert.strictEqual(lostFired, true, 'webglcontextlost event must fire');
  sandbox.destroy();
});

await runCheck('NexoraEngine: GPUContextManager freezes step(), rebuilds resources in priority order, and resumes', () => {
  const sandbox = new HeadlessSandbox();
  const ctx = sandbox.createContext();
  const canvas = ctx.document.createElement('canvas');
  const gl = canvas.getContext('webgl');

  const rebuiltOrder = [];
  const engine = new NexoraEngine({ canvas, gl, onRender: () => {} });
  assert(engine.gpuManager, 'engine.gpuManager must be instantiated');

  engine.registerOffscreenCanvas('sprite-cache', () => rebuiltOrder.push('offscreen'));
  engine.registerBuffer('car-vbo', () => rebuiltOrder.push('buffer'));
  engine.registerShader('main-shader', () => rebuiltOrder.push('shader'));

  canvas.dispatchEvent({ type: 'webglcontextlost', preventDefault: () => {} });
  assert.strictEqual(engine.isContextLost, true, 'engine.isContextLost must be true');

  let renderedWhileLost = false;
  engine.onRender = () => { renderedWhileLost = true; };
  engine.step(100);
  assert.strictEqual(renderedWhileLost, false, 'engine.step() must skip rendering while context is lost');

  canvas.dispatchEvent({ type: 'webglcontextrestored', preventDefault: () => {} });
  assert.strictEqual(engine.isContextLost, false, 'engine.isContextLost must clear after restore');
  assert.deepStrictEqual(rebuiltOrder, ['shader', 'buffer', 'offscreen'], 'Rebuilders must run in topological order');

  engine.stop();
  sandbox.destroy();
});

// ── SUITE 2: NexoraSDK Runtime Context Loss, Glow Cache, RAF Mutex & Teardown ─

await runCheck('NexoraSDK Runtime: 2D contextlost/contextrestored lifecycle, single-flight RAF, glow invalidation, & verified flag', () => {
  const sdkCode = fs.readFileSync(path.join(rootDir, 'games/shared/nexora-sdk.js'), 'utf8');
  const nonce = 'test-nonce-sdk-001';
  const sandbox = new HeadlessSandbox();
  const ctx = sandbox.createContext({ URLSearchParams });
  ctx.window.devicePixelRatio = 2;
  ctx.window.location.search = `?nonce=${nonce}`;

  vm.runInContext(sdkCode, ctx, { filename: 'nexora-sdk.js' });
  const SDK = ctx.window.NexoraSDK;
  assert(SDK, 'NexoraSDK must initialize in sandbox');

  const canvas = ctx.document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 360;
  const ctx2d = canvas.getContext('2d');
  assert(ctx2d, 'Canvas 2D context must exist');

  let lostCb = 0;
  let restoredCb = 0;
  SDK.setupCanvas(canvas, { width: 640, height: 360, dpr: 2 });
  SDK.registerCanvas(canvas, {
    contextType: '2d',
    onContextLost: () => { lostCb++; },
    onContextRestored: () => { restoredCb++; }
  });

  // Verify NO cargo-culted webglcontextlost listeners were attached to 2D canvas
  assert.strictEqual(canvas.__nexora2dContextLostAttached, true, '2D listener guard must be set');
  assert.strictEqual(canvas.__nexoraWebglContextLostAttached, undefined, 'WebGL listeners must NOT attach to 2D canvas');

  // Cache a glow sprite prior to loss
  const spriteBefore = SDK.graphics.getGlowSprite('#38bdf8', 32);
  assert(spriteBefore, 'getGlowSprite must return an offscreen sprite canvas');

  // Start a RAF loop (simulating game loop + additional restore-triggered RAF to verify single-flight mutex)
  let frames = 0;
  function tick() {
    frames++;
    ctx.window.requestAnimationFrame(tick);
  }
  ctx.window.requestAnimationFrame(tick);
  sandbox.stepFrames(2);
  assert.strictEqual(frames, 2, 'Initial RAF loop should advance normally');

  // Wipe transform matrix & trigger contextlost
  ctx2d._transformMatrix = [1, 0, 0, 1, 0, 0];
  let defaultPrevented = false;
  canvas.dispatchEvent({
    type: 'contextlost',
    preventDefault: () => { defaultPrevented = true; }
  });

  assert.strictEqual(defaultPrevented, true, 'contextlost handler MUST call e.preventDefault()');
  assert.strictEqual(SDK.isGraphicsSuspended, true, 'isGraphicsSuspended must become true on loss');
  assert.strictEqual(lostCb, 1, 'onContextLost callback must fire');

  // Stepping frames while lost must NOT execute simulation loop
  const framesBeforeLostStep = frames;
  sandbox.stepFrames(4);
  assert.strictEqual(frames, framesBeforeLostStep, 'RAF callbacks must be suspended while context is lost');

  const lostMsg = sandbox.parentPostMessages.find((m) => m?.type === 'NEXORA_GPU_CONTEXT_LOST');
  assert(lostMsg && (lostMsg.payload?.nonce ?? lostMsg.nonce) === nonce, 'Must post NEXORA_GPU_CONTEXT_LOST with sessionNonce');

  // Also test game attaching its own listener calling requestAnimationFrame(tick) on restore
  canvas.addEventListener('contextrestored', () => {
    if (!SDK.isDestroyed) ctx.window.requestAnimationFrame(tick);
  });

  canvas.dispatchEvent({ type: 'contextrestored' });
  assert.strictEqual(SDK.isGraphicsSuspended, false, 'isGraphicsSuspended must clear on contextrestored');
  assert.strictEqual(restoredCb, 1, 'onContextRestored callback must fire');

  // Verify glow sprite cache was invalidated and returns a fresh instance
  const spriteAfter = SDK.graphics.getGlowSprite('#38bdf8', 32);
  assert.notStrictEqual(spriteAfter, spriteBefore, 'Offscreen glow sprite cache must invalidate on restore');

  // Verify DPR transform was re-applied on 2D context
  assert(ctx2d._transformMatrix[0] > 1, `Expected scaled DPR transform after restore, got ${JSON.stringify(ctx2d._transformMatrix)}`);

  // Verify verified === true postMessage
  const restoredMsg = sandbox.parentPostMessages.find((m) => m?.type === 'NEXORA_GPU_CONTEXT_RESTORED');
  assert(restoredMsg, 'Must post NEXORA_GPU_CONTEXT_RESTORED');
  assert.strictEqual(restoredMsg.payload?.verified, true, 'Verified flag must be true when canvas dimensions & context are healthy');
  assert.strictEqual(restoredMsg.payload?.isContextLost, false, 'isContextLost must be false when healthy');

  // Verify single-flight RAF: 1 step must increment frames by exactly 1 (never double-looped!)
  const framesAtRestore = frames;
  sandbox.stepFrames(1);
  assert.strictEqual(frames - framesAtRestore, 1, 'Single-flight RAF resume must advance exactly 1 frame per tick');

  // Verify HONEST unverified reporting: if context still reports lost on restore -> verified === false
  sandbox.parentPostMessages.length = 0;
  ctx2d.isContextLost = () => true;
  canvas.dispatchEvent({ type: 'contextrestored' });
  const unverifiedMsg = sandbox.parentPostMessages.find((m) => m?.type === 'NEXORA_GPU_CONTEXT_RESTORED');
  assert(unverifiedMsg, 'contextrestored should report status even if unverified');
  assert.strictEqual(unverifiedMsg.payload?.verified, false, 'Lost context must report verified: false (Rule 4 honesty)');
  assert.strictEqual(unverifiedMsg.payload?.isContextLost, true, 'Lost context must report isContextLost: true');
  assert.strictEqual(SDK.isGraphicsSuspended, true, 'Failed verification must keep isGraphicsSuspended = true');
  ctx2d.isContextLost = () => false;

  // Restore non-zero size then verify NEXORA_DESTROY_GAME zeroes canvases and sends ACK with nonce
  canvas.width = 640;
  canvas.height = 360;
  const audioCtx = new ctx.AudioContext();
  SDK.registerAudioContext(audioCtx);
  sandbox.parentPostMessages.length = 0;

  ctx.dispatchEvent({ type: 'message', data: { type: 'NEXORA_DESTROY_GAME', nonce } });
  assert.strictEqual(canvas.width, 0, 'NEXORA_DESTROY_GAME must zero canvas.width');
  assert.strictEqual(canvas.height, 0, 'NEXORA_DESTROY_GAME must zero canvas.height');
  assert.strictEqual(audioCtx.state, 'closed', 'NEXORA_DESTROY_GAME must close registered AudioContext');
  const ackMsg = sandbox.parentPostMessages.find((m) => m?.type === 'NEXORA_ACK_DESTROY');
  assert(ackMsg && (ackMsg.payload?.nonce ?? ackMsg.nonce) === nonce, 'Must emit NEXORA_ACK_DESTROY with matching sessionNonce');

  sandbox.destroy();
});

// ── SUITE 3: Real GamePlayerView & Router Two-Phase Teardown + Honest Toasts ─

const harness = makePortalDomHarness();
const { GamePlayerView } = await import('../portal/pages/GamePlayer.js');
const { Router } = await import('../portal/router/router.js');

await runCheck('GamePlayerView: Two-phase _teardownIframeRuntime awaits valid ACK, blocks stale nonce, & avoids listener leaks', async () => {
  const player = new GamePlayerView({ id: 'retro-blocks' }, { navigate() {} });
  const sentMessages = [];
  const srcWrites = [];
  let attachedSrc = 'https://local.test/game';
  const cw = {
    postMessage(msg) { sentMessages.push(msg); }
  };
  const fakeFrame = {
    contentWindow: cw,
    get src() { return attachedSrc; },
    set src(v) {
      attachedSrc = v;
      srcWrites.push(v);
    }
  };
  player.iframeElement = fakeFrame;

  const baseMessageListeners = harness.getWindowListeners('message');
  const teardownPromise = player._teardownIframeRuntime(fakeFrame);

  // Verify Phase 1 dispatched DESTROY_GAME with sessionNonce before setting src='about:blank'
  assert.strictEqual(sentMessages.length, 1, 'Phase 1 must post NEXORA_DESTROY_GAME');
  assert.strictEqual(sentMessages[0].type, 'NEXORA_DESTROY_GAME');
  assert.strictEqual(sentMessages[0].nonce, player.sessionNonce);
  assert.strictEqual(srcWrites.length, 0, 'Phase 2 about:blank must wait for ACK or timeout');

  // Wrong-nonce ACK must NOT prematurely resolve teardown
  globalThis.window.dispatchEvent({
    type: 'message',
    source: cw,
    data: { type: 'NEXORA_ACK_DESTROY', nonce: 'wrong-nonce' }
  });
  await Promise.resolve();
  assert.strictEqual(srcWrites.length, 0, 'Stale/wrong nonce ACK must be ignored');

  // Concurrent call on same iframe must share the single-flight teardown promise
  const secondPromise = player._teardownIframeRuntime(fakeFrame);

  // Valid ACK resolves both and triggers Phase 2 about:blank immediately
  globalThis.window.dispatchEvent({
    type: 'message',
    source: cw,
    data: { type: 'NEXORA_ACK_DESTROY', payload: { nonce: player.sessionNonce } }
  });
  await Promise.all([teardownPromise, secondPromise]);

  assert.strictEqual(srcWrites[0], 'about:blank', 'Phase 2 must set iframe.src = "about:blank" after ACK');
  assert.strictEqual(harness.getWindowListeners('message'), baseMessageListeners, 'Window message listener must be removed after ACK');

  // Timeout branch (no ACK within 150ms): must still bound cleanly and remove listener
  let timeoutSrc = 'https://local.test/game2';
  const silentFrame = {
    contentWindow: { postMessage() {} },
    get src() { return timeoutSrc; },
    set src(v) { timeoutSrc = v; }
  };
  await player._teardownIframeRuntime(silentFrame);
  assert.strictEqual(timeoutSrc, 'about:blank', 'Timeout branch must proceed to Phase 2 about:blank');
  assert.strictEqual(harness.getWindowListeners('message'), baseMessageListeners, 'Timeout branch must not leak window message listener');
});

await runCheck('GamePlayerView: Honest Graphics Restored Toast (rejects unverified/bad-nonce payloads, GEMINI.md Rule 4)', () => {
  harness.capturedToasts.length = 0;
  const player = new GamePlayerView({ id: 'retro-blocks' }, { navigate() {} });
  const cw = { postMessage() {} };
  player.iframeElement = { contentWindow: cw };

  // 1. Missing nonce -> blocked
  player.handleSdkMessage({
    source: cw,
    data: { type: 'NEXORA_GPU_CONTEXT_RESTORED', payload: { verified: true, isContextLost: false } }
  });
  assert.strictEqual(harness.capturedToasts.length, 0, 'Missing nonce must never trigger restored toast');

  // 2. Valid nonce, unverified (verified missing or false) -> blocked
  player.handleSdkMessage({
    source: cw,
    data: { type: 'NEXORA_GPU_CONTEXT_RESTORED', payload: { nonce: player.sessionNonce, verified: false, isContextLost: true } }
  });
  player.handleSdkMessage({
    source: cw,
    data: { type: 'NEXORA_WEBGL_CONTEXT_RESTORED', payload: { nonce: player.sessionNonce } }
  });
  assert.strictEqual(harness.capturedToasts.length, 0, 'Unverified restored event must never display Graphics restored toast');

  // 3. Valid nonce + verified context loss -> shows restoring toast, then verified restore -> shows restored toast
  player.handleSdkMessage({
    source: cw,
    data: { type: 'NEXORA_CANVAS2D_CONTEXT_LOST', payload: { nonce: player.sessionNonce } }
  });
  player.handleSdkMessage({
    source: cw,
    data: { type: 'NEXORA_GPU_CONTEXT_RESTORED', payload: { nonce: player.sessionNonce, verified: true, isContextLost: false } }
  });

  assert(
    harness.capturedToasts.some((msg) => msg.includes('Restoring')),
    'Context lost event should display restoring notice'
  );
  assert(
    harness.capturedToasts.some((msg) => msg.includes('Graphics restored')),
    'Verified recovery with valid sessionNonce should display Graphics restored toast'
  );
  const restoredToasts = harness.capturedToasts.filter((msg) => msg.includes('Graphics restored'));
  assert.strictEqual(restoredToasts.length, 1, 'Expected exactly one verified Graphics restored toast');
});

await runCheck('Router: Awaits prev.unmountAsync() completion before executing innerHTML DOM swap', async () => {
  const timeline = [];
  const mountNode = harness.createMockElement('main');
  let capturedInnerHtml = '';
  Object.defineProperty(mountNode, 'innerHTML', {
    get() { return capturedInnerHtml; },
    set(val) {
      capturedInnerHtml = String(val);
      timeline.push(`domSwap:${capturedInnerHtml}`);
    }
  });

  class AsyncMountedView {
    async render() { return '<div id="prev">Prev</div>'; }
    init() { timeline.push('prev:init'); }
    async unmountAsync() {
      timeline.push('prev:unmountAsync:start');
      await new Promise((r) => setTimeout(r, 35));
      timeline.push('prev:unmountAsync:done');
    }
  }

  class NextView {
    async render() { return '<div id="next">Next</div>'; }
    init() { timeline.push('next:init'); }
  }

  const router = new Router([
    { path: '/prev', view: AsyncMountedView },
    { path: '/next', view: NextView }
  ], mountNode);

  await router.navigateTo('/prev', { replace: true });
  await router.navigateTo('/next');

  const startIdx = timeline.indexOf('prev:unmountAsync:start');
  const doneIdx = timeline.indexOf('prev:unmountAsync:done');
  const swapIdx = timeline.indexOf('domSwap:<div id="next">Next</div>');
  assert(startIdx >= 0 && doneIdx > startIdx, 'unmountAsync must start and finish');
  assert(swapIdx > doneIdx, `Router must finish async unmount BEFORE swapping DOM! Timeline: ${JSON.stringify(timeline)}`);
  router.destroy();
});

// ── SUITE 4: All 12 Owned Active Games Headless Runtime Context-Loss & Teardown Audit ──

const activeGamesDir = path.join(rootDir, 'games/active');
const allDirs = fs.readdirSync(activeGamesDir, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
  .sort();
const ownedGames = allDirs.filter((id) => !DOMAIN_28_OWNED_GAMES.has(id));

await runCheck(`Catalog Coverage: Discovered all ${ownedGames.length} Domain-25 owned active games (expected 12)`, () => {
  assert.strictEqual(ownedGames.length, 12, `Expected 12 owned games, found ${ownedGames.length}`);
});

const sdkSource = fs.readFileSync(path.join(rootDir, 'games/shared/nexora-sdk.js'), 'utf8');
const engineSource = fs.readFileSync(path.join(rootDir, 'games/shared/nexora-engine.js'), 'utf8');

for (const gameId of ownedGames) {
  await runCheck(`Game Runtime [${gameId}]: 2D contextlost/contextrestored recovery & zero-VRAM destroy`, () => {
    const gameDir = path.join(activeGamesDir, gameId);
    const htmlPath = path.join(gameDir, 'index.html');
    const html = fs.readFileSync(htmlPath, 'utf8');
    const nonce = `nonce-${gameId}`;

    const sandbox = new HeadlessSandbox({ baseDir: gameDir, html });
    const ctx = sandbox.createContext({ URLSearchParams });
    ctx.window.location.search = `?nonce=${nonce}`;

    // Execute shared scripts referenced by the game, then inline scripts
    const scriptRecords = extractScriptsWithSources(html, gameDir);
    let loadedSdk = false;
    for (const rec of scriptRecords) {
      if (rec.src && rec.src.includes('nexora-sdk.js')) {
        vm.runInContext(sdkSource, ctx, { filename: 'nexora-sdk.js' });
        loadedSdk = true;
      } else if (rec.src && rec.src.includes('nexora-engine.js')) {
        vm.runInContext(engineSource, ctx, { filename: 'nexora-engine.js' });
      } else if (rec.code && rec.code.trim()) {
        if (!loadedSdk) {
          vm.runInContext(sdkSource, ctx, { filename: 'nexora-sdk.js' });
          loadedSdk = true;
        }
        vm.runInContext(rec.code, ctx, { filename: `${gameId}/inline.js` });
      }
    }

    // Step initial frames to ensure game loop boots cleanly
    sandbox.stepFrames(2);

    const canvases = sandbox.domElements.filter((el) => el.tagName === 'CANVAS');
    assert(canvases.length >= 1, `${gameId} must instantiate at least 1 <canvas>`);

    // Verify 2D canvases have NO cargo-culted webglcontextlost/restored listeners
    for (const c of canvases) {
      if (c._contextType !== 'webgl' && c._contextType !== 'webgl2') {
        const wglLost = c._listeners?.get('webglcontextlost');
        const wglRest = c._listeners?.get('webglcontextrestored');
        assert(
          !wglLost || wglLost.size === 0,
          `${gameId} must NOT attach cargo-culted webglcontextlost onto 2D canvas`
        );
        assert(
          !wglRest || wglRest.size === 0,
          `${gameId} must NOT attach cargo-culted webglcontextrestored onto 2D canvas`
        );
      }
    }

    // Dispatch contextlost on every 2D canvas and verify preventDefault() + no throws during RAF steps
    for (const c of canvases) {
      if (c.width === 0) c.width = 480;
      if (c.height === 0) c.height = 360;
      let prevented = false;
      c.dispatchEvent({
        type: 'contextlost',
        preventDefault: () => { prevented = true; }
      });
      assert.strictEqual(prevented, true, `${gameId}: contextlost must call e.preventDefault()`);
    }

    sandbox.stepFrames(3);

    // Clear prior messages, restore contexts, verify verified === true recovery & frame advance
    sandbox.parentPostMessages.length = 0;
    for (const c of canvases) {
      c.dispatchEvent({ type: 'contextrestored' });
    }
    sandbox.stepFrames(2);

    const restoredEvent = sandbox.parentPostMessages.find(
      (m) => m?.type === 'NEXORA_GPU_CONTEXT_RESTORED' && (m?.payload?.nonce ?? m?.nonce) === nonce
    );
    assert(restoredEvent, `${gameId}: must emit NEXORA_GPU_CONTEXT_RESTORED with matching nonce`);
    assert.strictEqual(restoredEvent.payload?.verified, true, `${gameId}: recovery must report verified: true`);
    assert.strictEqual(restoredEvent.payload?.isContextLost, false, `${gameId}: recovery must report isContextLost: false`);

    // Dispatch NEXORA_DESTROY_GAME and verify every canvas is zeroed and ACKed with nonce
    sandbox.parentPostMessages.length = 0;
    ctx.dispatchEvent({ type: 'message', data: { type: 'NEXORA_DESTROY_GAME', nonce } });

    for (const c of canvases) {
      assert(
        c.width === 0 && c.height === 0,
        `${gameId}: canvas #${c.id || '(anon)'} not zeroed on destroy (${c.width}x${c.height})`
      );
    }

    const ackEvent = sandbox.parentPostMessages.find(
      (m) => m?.type === 'NEXORA_ACK_DESTROY' && (m?.payload?.nonce ?? m?.nonce) === nonce
    );
    assert(ackEvent, `${gameId}: must emit NEXORA_ACK_DESTROY with matching nonce`);

    const seriousErrors = sandbox.errors.filter((e) => !String(e).includes('Script error'));
    assert.strictEqual(seriousErrors.length, 0, `${gameId} runtime errors: ${seriousErrors.join('; ')}`);

    sandbox.destroy();
  });
}

console.log('\n====================================================');
console.log(`SUMMARY: ${passedTests} / ${totalTests} CHECKS PASSED`);
console.log('====================================================');

if (failures.length > 0) {
  console.error('\nFailed Checks:');
  for (const f of failures) {
    console.error(`- ${f.name}\n${f.error}`);
  }
  process.exit(1);
}
