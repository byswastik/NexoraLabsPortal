/**
 * Test Suite: Domain 07 - High-DPI Canvas Calibration, Camera Shake Unprojection,
 * Debounced Resize / Occlusion Throttling & Mobile Aspect-Ratio Preservation.
 * Executes real NexoraSDK, NexoraJuice, portal/styles/main.css, and active games.
 */

import assert from 'assert';
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import { fileURLToPath } from 'url';
import { HeadlessSandbox } from './headless-sandbox.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const sdkSource = fs.readFileSync(path.join(rootDir, 'games/shared/nexora-sdk.js'), 'utf8');
const juiceSource = fs.readFileSync(path.join(rootDir, 'games/shared/nexora-juice.js'), 'utf8');
const mainCssEntry = fs.readFileSync(path.join(rootDir, 'portal/styles/main.css'), 'utf8');
const layerImports = [...mainCssEntry.matchAll(/@import\s+['"]\.\/([^'"]+)['"]\s*;/g)];
const mainCss = [
  mainCssEntry,
  ...layerImports.map(m => fs.readFileSync(path.join(rootDir, 'portal/styles', m[1]), 'utf8'))
].join('\n');

const DIRECT_POINTER_UNPROJECT_GAMES = [
  'water-sort', 'cyber-rogue', 'pixel-gridiron',
  'neon-chess', 'laser-path', 'draw-to-smash',
  'word-block', 'synthwave-tennis'
];

let totalTests = 0;
let passedTests = 0;
let failedTests = 0;

function runCheck(name, fn) {
  totalTests++;
  try {
    fn();
    passedTests++;
    console.log(`✔ [PASS] ${name}`);
  } catch (err) {
    failedTests++;
    console.error(`✖ [FAIL] ${name}: ${err.message}`);
  }
}

function bootSdkSandbox(opts = {}) {
  const sandbox = new HeadlessSandbox({ width: opts.width || 1280, height: opts.height || 720 });
  const resizeObservers = [];
  const intersectionObservers = [];

  class SandboxResizeObserver {
    constructor(cb) {
      this.cb = cb;
      this.targets = [];
      this.disconnected = false;
      resizeObservers.push(this);
    }
    observe(target, options) {
      this.targets.push({ target, options });
    }
    unobserve(target) {
      this.targets = this.targets.filter(t => t.target !== target);
    }
    disconnect() {
      this.disconnected = true;
      this.targets = [];
    }
    trigger(entries) {
      if (!this.disconnected) this.cb(entries, this);
    }
  }

  class SandboxIntersectionObserver {
    constructor(cb, options) {
      this.cb = cb;
      this.options = options;
      this.targets = [];
      this.disconnected = false;
      intersectionObservers.push(this);
    }
    observe(target) {
      this.targets.push(target);
    }
    disconnect() {
      this.disconnected = true;
      this.targets = [];
    }
    trigger(entries) {
      if (!this.disconnected) this.cb(entries, this);
    }
  }

  const ctx = sandbox.createContext({
    ResizeObserver: SandboxResizeObserver,
    IntersectionObserver: SandboxIntersectionObserver
  });

  if (opts.userAgent) ctx.navigator.userAgent = opts.userAgent;
  if (opts.dpr !== undefined) ctx.devicePixelRatio = opts.dpr;
  if (opts.includeJuice !== false) {
    vm.runInContext(juiceSource, ctx, { filename: 'nexora-juice.js' });
  }
  vm.runInContext(sdkSource, ctx, { filename: 'nexora-sdk.js' });

  return { sandbox, ctx, resizeObservers, intersectionObservers };
}

console.log('===========================================================');
console.log('   DOMAIN 07: HIGH-DPI, SHAKE UNPROJECTION & CSS AUDIT     ');
console.log('===========================================================\n');

// ── 1. Fractional DPR Grid Snapping & Mobile/Desktop Clamps ─────────────────
runCheck('NexoraSDK.setupCanvas: Fractional DPR 1.25 / 1.5 snaps integer backing pixels and exact DPR matrix', () => {
  for (const dpr of [1.25, 1.5, 2.0]) {
    const { sandbox, ctx } = bootSdkSandbox({ dpr, width: 393, height: 851 });
    const canvas = ctx.document.createElement('canvas');
    canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 393.3, height: 851.7 });

    const metrics = ctx.NexoraSDK.setupCanvas(canvas, { width: 393.3, height: 851.7 });
    const expectedW = Math.round(393.3 * dpr);
    const expectedH = Math.round(851.7 * dpr);

    assert.strictEqual(canvas.width, expectedW, `backing width mismatch for DPR ${dpr}`);
    assert.strictEqual(canvas.height, expectedH, `backing height mismatch for DPR ${dpr}`);
    assert.strictEqual(metrics.physicalWidth, expectedW);
    assert.strictEqual(metrics.physicalHeight, expectedH);
    assert.strictEqual(canvas.style.touchAction, 'none', 'canvas touchAction must be none');
    assert.strictEqual(canvas.style.userSelect, 'none', 'canvas userSelect must be none');

    const c2d = canvas.getContext('2d');
    const [a, , , d] = c2d._transformMatrix;
    assert(Math.abs(a - expectedW / 393.3) < 1e-6, `scaleX (${a}) must match physical/CSS ratio`);
    assert(Math.abs(d - expectedH / 851.7) < 1e-6, `scaleY (${d}) must match physical/CSS ratio`);

    // Idempotent second call must return cleanly without thrashing
    const second = ctx.NexoraSDK.setupCanvas(canvas, { width: 393.3, height: 851.7 });
    assert.strictEqual(second.physicalWidth, expectedW);
    sandbox.destroy();
  }
});

runCheck('NexoraSDK.setupCanvas: Enforces 2.5x mobile clamp and 3.0x desktop clamp', () => {
  const mobile = bootSdkSandbox({
    dpr: 4.0,
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile/15E148'
  });
  const mCanvas = mobile.ctx.document.createElement('canvas');
  const mRes = mobile.ctx.NexoraSDK.setupCanvas(mCanvas, { width: 400, height: 300 });
  assert.strictEqual(mRes.dpr, 2.5, 'Mobile DPR must clamp to 2.5');
  assert.strictEqual(mCanvas.width, 1000);
  assert.strictEqual(mCanvas.height, 750);
  assert.strictEqual(mCanvas.style.imageRendering, '-webkit-optimize-contrast');
  mobile.sandbox.destroy();

  const desktop = bootSdkSandbox({
    dpr: 4.0,
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
  });
  const dCanvas = desktop.ctx.document.createElement('canvas');
  const dRes = desktop.ctx.NexoraSDK.setupCanvas(dCanvas, { width: 400, height: 300 });
  assert.strictEqual(dRes.dpr, 3.0, 'Desktop DPR must clamp to 3.0');
  assert.strictEqual(dCanvas.width, 1200);
  assert.strictEqual(dCanvas.height, 900);
  desktop.sandbox.destroy();
});

runCheck('NexoraSDK.setupCanvas: Fixed logicalWorld + preserveCssSize scales cleanly (cyber-rogue pattern)', () => {
  const { sandbox, ctx } = bootSdkSandbox({ dpr: 2.0 });
  const canvas = ctx.document.createElement('canvas');
  canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 480, height: 270 });

  const metrics = ctx.NexoraSDK.setupCanvas(canvas, {
    width: 480,
    height: 270,
    logicalWidth: 960,
    logicalHeight: 540,
    preserveCssSize: true
  });

  assert.strictEqual(canvas.width, 960, 'Physical backing width follows 480 * 2');
  assert.strictEqual(canvas.height, 540, 'Physical backing height follows 270 * 2');
  assert.strictEqual(metrics.logicalWidth, 960);
  assert.strictEqual(metrics.logicalHeight, 540);
  assert.strictEqual(canvas.__nexoraLogicalW, 960);
  assert.strictEqual(canvas.__nexoraCssW, 480);

  const c2d = canvas.getContext('2d');
  assert(Math.abs(c2d._transformMatrix[0] - 1.0) < 1e-6, 'scaleX = 960 / 960 = 1');
  sandbox.destroy();
});

runCheck('NexoraSDK.setupCanvas: Never calls getContext("webgl") on 2D canvas and respects WebGL canvas', () => {
  const { sandbox, ctx } = bootSdkSandbox({ dpr: 2.0 });
  const c2dCanvas = ctx.document.createElement('canvas');
  const glCanvas = ctx.document.createElement('canvas');
  const gl = glCanvas.getContext('webgl');
  assert(gl !== null);

  let getContext2dCalls = 0;
  const origGetContext = c2dCanvas.getContext.bind(c2dCanvas);
  const requestedTypes = [];
  c2dCanvas.getContext = (type, opts) => {
    requestedTypes.push(type);
    if (type === '2d') getContext2dCalls++;
    return origGetContext(type, opts);
  };

  ctx.NexoraSDK.setupCanvas(c2dCanvas, { width: 640, height: 360 });
  assert(!requestedTypes.includes('webgl'), 'setupCanvas must not probe getContext("webgl") on 2D canvas');
  assert(getContext2dCalls >= 1);

  const glMetrics = ctx.NexoraSDK.setupCanvas(glCanvas, { width: 640, height: 360, contextType: 'webgl' });
  assert.strictEqual(glMetrics.physicalWidth, 1280);
  assert.strictEqual(glMetrics.physicalHeight, 720);
  assert.strictEqual(glMetrics.ctx, null, 'WebGL canvas must not request 2D context');
  sandbox.destroy();
});

// ── 2. Camera Trauma Shake Matrix Tracking & Pointer Unprojection ────────────
runCheck('NexoraJuice + NexoraSDK: Invertible camera matrix round-trip under translation, rotation & zoom', () => {
  const { sandbox, ctx } = bootSdkSandbox({ dpr: 2.0, width: 960, height: 540 });
  const juice = ctx.NexoraJuice;
  const sdk = ctx.NexoraSDK;

  juice.setShakeTransform(14.5, -9.25, 0.06, 1.04, 480, 270);
  assert.strictEqual(juice.isCameraActive, true);

  const offset = sdk.getShakeOffset();
  assert(Math.abs(offset.x - 14.5) < 1e-6);
  assert(Math.abs(offset.y + 9.25) < 1e-6);
  assert(Math.abs(offset.angle - 0.06) < 1e-6);
  assert(Math.abs(offset.zoom - 1.04) < 1e-6);

  // Forward-project a world point (310, 195) using cameraMatrix, then unprojectPoint back
  const worldPt = { x: 310, y: 195 };
  const m = juice.cameraMatrix;
  const screenX = m.a * worldPt.x + m.c * worldPt.y + m.e;
  const screenY = m.b * worldPt.x + m.d * worldPt.y + m.f;

  const recovered = sdk.unprojectPoint(screenX, screenY);
  assert(Math.abs(recovered.x - worldPt.x) < 1e-6, `Recovered X ${recovered.x} !== ${worldPt.x}`);
  assert(Math.abs(recovered.y - worldPt.y) < 1e-6, `Recovered Y ${recovered.y} !== ${worldPt.y}`);

  // When trauma settles back to 0, unprojectPoint is identity
  juice.setShakeTransform(0, 0, 0, 1, 480, 270);
  assert.strictEqual(juice.isCameraActive, false);
  const idPt = sdk.unprojectPoint(222, 333);
  assert.strictEqual(idPt.x, 222);
  assert.strictEqual(idPt.y, 333);
  sandbox.destroy();
});

// ── 3. Debounced ResizeObserver & IntersectionObserver Occlusion ────────────
runCheck('NexoraSDK.observeResize: Coalesces burst ResizeObserver notifications into 1 rAF-debounced callback', () => {
  const { sandbox, ctx, resizeObservers } = bootSdkSandbox({ dpr: 2.0 });
  const canvas = ctx.document.createElement('canvas');
  canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 320, height: 180 });
  ctx.NexoraSDK.setupCanvas(canvas, { width: 320, height: 180 });

  let resizeCount = 0;
  let lastDims = null;

  const stop = ctx.NexoraSDK.observeResize(canvas, (dims) => {
    resizeCount++;
    lastDims = dims;
  });

  assert.strictEqual(resizeCount, 0, 'observeResize must not double-fire synchronously before resize');
  assert(resizeObservers.length >= 1, 'ResizeObserver must be attached');
  const ro = resizeObservers[resizeObservers.length - 1];

  // Burst 4 rapid resizes before next rAF
  canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 500, height: 300 });
  ro.trigger([{ target: canvas, contentRect: { width: 500, height: 300 } }]);
  canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 520, height: 310 });
  ro.trigger([{ target: canvas, contentRect: { width: 520, height: 310 } }]);
  canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 540, height: 320 });
  ro.trigger([{ target: canvas, contentRect: { width: 540, height: 320 } }]);
  canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 640, height: 360 });
  ro.trigger([{ target: canvas, contentRect: { width: 640, height: 360 } }]);
  assert.strictEqual(resizeCount, 0, 'Resize burst must wait for debounced animation frame');

  sandbox.stepFrames(1, 16.66);
  assert.strictEqual(resizeCount, 1, 'Burst must coalesce to exactly one resize invocation');
  assert.strictEqual(lastDims.physicalWidth, 1280);
  assert.strictEqual(lastDims.physicalHeight, 720);

  // A turned phone reports the same size once more: a game's own scale must survive that.
  let scale = [1, 1];
  const g = canvas.getContext('2d');
  g.setTransform = (a, b, c, d) => { scale = [a, d]; };
  g.getTransform = () => ({ a: scale[0], b: 0, c: 0, d: scale[1], e: 0, f: 0 });
  canvas.getContext = () => g;
  g.setTransform(1.4, 0, 0, 1.4, 0, 0);
  ro.trigger([{ target: canvas, contentRect: { width: 640, height: 360 } }]);
  sandbox.stepFrames(1, 16.66);
  assert.strictEqual(resizeCount, 1, 'the same size is no resize');
  assert.deepStrictEqual(scale, [1.4, 1.4], 'and leaves the scale the game had set');

  stop();
  assert.strictEqual(ro.disconnected, true, 'Cleanup must disconnect ResizeObserver');
  sandbox.destroy();
});

runCheck('NexoraSDK: IntersectionObserver occlusion throttles active RAF loop and resumes on visibility', () => {
  const { sandbox, ctx, intersectionObservers } = bootSdkSandbox({ dpr: 1 });
  assert(intersectionObservers.length >= 1, 'SDK must register IntersectionObserver');
  const io = intersectionObservers[intersectionObservers.length - 1];

  let ticks = 0;
  function tick() {
    ticks++;
    ctx.requestAnimationFrame(tick);
  }
  ctx.requestAnimationFrame(tick);

  sandbox.stepFrames(2, 16.66);
  assert.strictEqual(ticks, 2, 'RAF runs normally while visible');

  // Scroll out of viewport with valid rootBounds
  io.trigger([{
    isIntersecting: false,
    intersectionRatio: 0,
    rootBounds: { width: 1280, height: 720 }
  }]);
  assert.strictEqual(ctx.NexoraSDK.isViewportOccluded, true);

  sandbox.stepFrames(5, 16.66);
  assert.strictEqual(ticks, 2, 'RAF callback must stay paused while viewport-occluded');

  // Scroll back into viewport -> single-flight RAF resume
  io.trigger([{
    isIntersecting: true,
    intersectionRatio: 0.9,
    rootBounds: { width: 1280, height: 720 }
  }]);
  assert.strictEqual(ctx.NexoraSDK.isViewportOccluded, false);

  sandbox.stepFrames(2, 16.66);
  assert.strictEqual(ticks, 4, 'RAF callback must cleanly resume once visible');
  sandbox.destroy();
});

// ── 4. Strictly Nonce-Gated NEXORA_SYNTHETIC_KEY Receiver ───────────────────
runCheck('NexoraSDK: NEXORA_SYNTHETIC_KEY enforces strict sessionNonce validation', () => {
  const { sandbox, ctx } = bootSdkSandbox({ dpr: 1 });
  ctx.NexoraSDK.init('test-game');
  ctx.NexoraSDK.sessionNonce = 'nonce_domain07_secure';

  const keyEvents = [];
  ctx.window.addEventListener('keydown', (e) => keyEvents.push(e.key || e.code));

  // Missing or wrong nonce must be dropped silently
  ctx.window.postMessage({
    type: 'NEXORA_SYNTHETIC_KEY',
    payload: { eventType: 'keydown', key: 'ArrowUp', code: 'ArrowUp' }
  }, '*');
  ctx.window.postMessage({
    type: 'NEXORA_SYNTHETIC_KEY',
    nonce: 'wrong_nonce',
    payload: { eventType: 'keydown', key: 'ArrowDown', code: 'ArrowDown' }
  }, '*');
  assert.strictEqual(keyEvents.length, 0, 'Unauthenticated NEXORA_SYNTHETIC_KEY must be rejected');

  // Valid nonce dispatches synthetic keyboard event cleanly
  ctx.window.postMessage({
    type: 'NEXORA_SYNTHETIC_KEY',
    nonce: 'nonce_domain07_secure',
    payload: { eventType: 'keydown', key: 'Space', code: 'Space' }
  }, '*');
  assert.strictEqual(keyEvents.length, 1);
  assert.strictEqual(keyEvents[0], 'Space');
  sandbox.destroy();
});

// ── 5. Mobile Viewport Aspect-Ratio Preservation in portal/styles/main.css ──
runCheck('portal/styles/main.css: Mobile 768px rule preserves --game-aspect and pseudo-fullscreen override', () => {
  assert(
    /\.iframe-container\s*\{[^}]*aspect-ratio:\s*var\(--game-aspect,\s*16\s*\/\s*9\)/s.test(mainCss),
    '.iframe-container must preserve aspect-ratio: var(--game-aspect, 16 / 9)'
  );
  const mobileMediaMatches = [];
  const mediaStartRe = /@media\s*\(max-width:\s*768px\)\s*\{/g;
  let m;
  while ((m = mediaStartRe.exec(mainCss)) !== null) {
    let depth = 1;
    let idx = m.index + m[0].length;
    while (idx < mainCss.length && depth > 0) {
      if (mainCss[idx] === '{') depth++;
      else if (mainCss[idx] === '}') depth--;
      idx++;
    }
    mobileMediaMatches.push(mainCss.slice(m.index, idx));
  }
  const mobileBlock = mobileMediaMatches.find(b => b.includes('.iframe-container'));
  assert(mobileBlock, 'Expected @media (max-width: 768px) block containing .iframe-container in main.css layers');

  assert(
    /max-height:\s*(?:68vh|70dvh)/.test(mobileBlock),
    'Mobile .iframe-container must constrain height via max-height instead of distorting aspect ratio'
  );
  assert(
    !/\.iframe-container\s*\{[^}]*height:\s*70vh\s*;\s*min-height:\s*400px/i.test(mobileBlock),
    'Legacy distorting height: 70vh; min-height: 400px rule must be removed'
  );
  assert(
    /body\.pseudo-fullscreen\s+\.iframe-container\s*\{[^}]*width:\s*100vw[^}]*height:\s*100dvh[^}]*max-width:\s*none[^}]*max-height:\s*none/s.test(mainCss),
    'body.pseudo-fullscreen .iframe-container must override dimensions cleanly without !important'
  );
});

// ── 6. Active Game Ownership Calibration & Unprojection Audit ───────────────
runCheck('All 16/16 active games: DPR calibration (Math.round + 2.5/3.0 clamp) & valid inline JS', () => {
  const activeDirs = fs.readdirSync(path.join(rootDir, 'games/active')).filter(d => !d.startsWith('.'));
  assert.strictEqual(activeDirs.length, 16, `Expected 16 active games, found ${activeDirs.length}`);

  for (const dir of activeDirs) {
    const html = fs.readFileSync(path.join(rootDir, 'games/active', dir, 'index.html'), 'utf8');
    const usesSetupCanvas = html.includes('NexoraSDK.setupCanvas');
    const hasManualDprMathRound =
      html.includes('devicePixelRatio') &&
      html.includes('Math.round(') &&
      (html.includes('2.5') || html.includes('3.0') || html.includes('setupCanvas'));

    assert(
      usesSetupCanvas || hasManualDprMathRound,
      `${dir} is missing High-DPI Math.round + 2.5/3.0 clamp or NexoraSDK.setupCanvas`
    );

    const hasDebouncedResize =
      html.includes('NexoraSDK.observeResize') ||
      html.includes('requestAnimationFrame') ||
      html.includes('ResizeObserver');
    assert(hasDebouncedResize, `${dir} is missing debounced resize handling`);

    const scripts = [...html.matchAll(/<script\b(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)];
    for (let i = 0; i < scripts.length; i++) {
      new vm.Script(scripts[i][1], { filename: `${dir}#${i}` });
    }
  }
});

runCheck('Direct-pointer games: Shake offset tracking + inverse unprojectPoint wiring', () => {
  for (const dir of DIRECT_POINTER_UNPROJECT_GAMES) {
    const html = fs.readFileSync(path.join(rootDir, 'games/active', dir, 'index.html'), 'utf8');
    assert(html.includes('unprojectPoint'), `${dir} must wire NexoraSDK.unprojectPoint in pointer hit-testing`);
    assert(
      html.includes('setShakeTransform') || html.includes('NexoraSDK.juice.applyCamera'),
      `${dir} must publish shake transform via setShakeTransform or NexoraSDK.juice.applyCamera`
    );
  }
});

runCheck('Hot-loop shadowBlur thermal reduction in top arcade titles (preserving glow sprites)', () => {
  for (const dir of ['grid-overload', 'neon-knight', 'glitch-dungeon', 'pixel-gridiron', 'synthwave-tennis']) {
    const html = fs.readFileSync(path.join(rootDir, 'games/active', dir, 'index.html'), 'utf8');
    const blurCount = (html.match(/\.shadowBlur\s*=/g) || []).length;
    assert(blurCount <= 2, `${dir} still has ${blurCount} hot-loop shadowBlur assignments`);
  }
});

console.log('\n===========================================================');
console.log(`SUMMARY: ${passedTests} / ${totalTests} CHECKS PASSED (${failedTests} FAILED)`);
console.log('===========================================================');

if (failedTests > 0) process.exit(1);
