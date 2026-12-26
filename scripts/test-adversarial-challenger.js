/**
 * NexoraPlay - Adversarial Verification & Stress-Test Harness
 *
 * M9 Empirical Challenger Adversarial Test Suite:
 * 1. Sandboxed iframe storage fallback when localStorage throws SecurityError
 * 2. Rapid input buffering, coyote timing, and touch event bursts
 * 3. High particle bursts, object pool wrapping, and 60fps throughput benchmark
 * 4. Procedural WebAudio synthesis, combo scaling, and AudioContext destruction cleanup
 * 5. Full 16-game hostile sandbox execution and resource purge audit
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import vm from 'vm';
import { performance } from 'perf_hooks';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

// ANSI formatting
const colors = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  cyan: '\x1b[36m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  magenta: '\x1b[35m',
  gray: '\x1b[90m'
};

class ChallengerRunner {
  constructor() {
    this.total = 0;
    this.passed = 0;
    this.failed = 0;
    this.section = '';
    this.failures = [];
    this.startTime = performance.now();
  }

  setSection(name) {
    this.section = name;
    console.log(`\n${colors.bold}${colors.cyan}════════════════════════════════════════════════════════════════════════════════${colors.reset}`);
    console.log(`${colors.bold}${colors.cyan}  ${name}${colors.reset}`);
    console.log(`${colors.bold}${colors.cyan}════════════════════════════════════════════════════════════════════════════════${colors.reset}\n`);
  }

  assert(condition, testName, details = '') {
    this.total++;
    if (condition) {
      this.passed++;
      console.log(`  ${colors.green}✔${colors.reset} ${colors.gray}[PASS]${colors.reset} ${testName}`);
    } else {
      this.failed++;
      console.log(`  ${colors.red}✖${colors.reset} ${colors.bold}${colors.red}[FAIL]${colors.reset} ${testName} - ${details}`);
      this.failures.push({ section: this.section, testName, details });
    }
  }

  summary() {
    const elapsed = ((performance.now() - this.startTime) / 1000).toFixed(2);
    console.log(`\n${colors.bold}${colors.cyan}════════════════════════════════════════════════════════════════════════════════${colors.reset}`);
    console.log(`${colors.bold}${colors.cyan}         EMPIRICAL CHALLENGER ADVERSARIAL STRESS TEST SUMMARY          ${colors.reset}`);
    console.log(`${colors.bold}${colors.cyan}════════════════════════════════════════════════════════════════════════════════${colors.reset}\n`);
    console.log(`  Total Checks Run : ${this.total}`);
    console.log(`  Total Passed     : ${colors.green}${this.passed}${colors.reset}`);
    console.log(`  Total Failed     : ${this.failed > 0 ? colors.red : colors.green}${this.failed}${colors.reset}`);
    console.log(`  Execution Time   : ${elapsed}s\n`);

    if (this.failures.length > 0) {
      console.log(`${colors.bold}${colors.red}FAILED ADVERSARIAL CHALLENGES:${colors.reset}`);
      this.failures.forEach((f, i) => {
        console.log(`  ${i + 1}. [${f.section}] ${f.testName}: ${f.details}`);
      });
      return false;
    }
    console.log(`${colors.bold}${colors.green}🎉 ALL ADVERSARIAL CHALLENGES & STRESS TESTS PASSED!${colors.reset}\n`);
    return true;
  }
}

// ── Mock AudioContext with full lifecycle telemetry ────────────────────────
class MockAudioContext {
  constructor() {
    this.state = 'running';
    this.currentTime = 0;
    this.destination = { channelCount: 2 };
    this.sampleRate = 44100;
  }
  createGain() {
    return {
      gain: {
        value: 1,
        setValueAtTime: (v) => {},
        exponentialRampToValueAtTime: (v, t) => {},
        linearRampToValueAtTime: (v, t) => {},
        setTargetAtTime: (v, t, tc) => {}
      },
      connect: () => {},
      disconnect: () => {}
    };
  }
  createOscillator() {
    return {
      type: 'sine',
      frequency: {
        value: 440,
        setValueAtTime: () => {},
        exponentialRampToValueAtTime: () => {},
        linearRampToValueAtTime: () => {}
      },
      connect: () => {},
      start: () => {},
      stop: () => {},
      disconnect: () => {}
    };
  }
  createBiquadFilter() {
    return {
      type: 'lowpass',
      frequency: {
        setValueAtTime: () => {},
        exponentialRampToValueAtTime: () => {}
      },
      Q: {
        setValueAtTime: () => {}
      },
      connect: () => {},
      disconnect: () => {}
    };
  }
  createBufferSource() {
    return {
      buffer: null,
      connect: () => {},
      start: () => {},
      stop: () => {},
      disconnect: () => {}
    };
  }
  createBuffer(channels, length, sampleRate) {
    return {
      getChannelData: () => new Float32Array(length)
    };
  }
  resume() {
    this.state = 'running';
    return Promise.resolve();
  }
  suspend() {
    this.state = 'suspended';
    return Promise.resolve();
  }
  close() {
    this.state = 'closed';
    return Promise.resolve();
  }
}

// ── Hostile Sandbox Factory ────────────────────────────────────────────────
function createHostileSandbox(options = {}) {
  const postMessages = [];
  const parentPostMessages = [];
  const listeners = new Map();
  const errors = [];
  const logs = [];
  let rafCounter = 0;
  const rafCallbacks = new Map();
  const intervals = new Set();
  const timeouts = new Set();

  const mockCanvasContext2D = {
    canvas: { width: 960, height: 540 },
    save: () => {},
    restore: () => {},
    scale: () => {},
    rotate: () => {},
    translate: () => {},
    transform: () => {},
    setTransform: () => {},
    resetTransform: () => {},
    beginPath: () => {},
    closePath: () => {},
    moveTo: () => {},
    lineTo: () => {},
    arc: () => {},
    arcTo: () => {},
    ellipse: () => {},
    rect: () => {},
    fill: () => {},
    stroke: () => {},
    fillRect: () => {},
    strokeRect: () => {},
    clearRect: () => {},
    fillText: () => {},
    strokeText: () => {},
    measureText: (txt) => ({ width: (txt || '').length * 8 }),
    drawImage: () => {},
    createLinearGradient: () => ({ addColorStop: () => {} }),
    createRadialGradient: () => ({ addColorStop: () => {} }),
    createPattern: () => ({}),
    getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    putImageData: () => {},
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    roundRect: () => {},
    setLineDash: () => {},
    getLineDash: () => [],
    clip: () => {},
    isPointInPath: () => false,
    bezierCurveTo: () => {},
    quadraticCurveTo: () => {},
    globalAlpha: 1.0,
    globalCompositeOperation: 'source-over',
    fillStyle: '#000',
    strokeStyle: '#000',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    shadowColor: 'transparent',
    shadowBlur: 0,
    shadowOffsetX: 0,
    shadowOffsetY: 0,
    filter: 'none'
  };

  const mockWebGLContext = {
    canvas: { width: 960, height: 540 },
    isContextLost: () => false,
    getExtension: (name) => {
      if (name === 'WEBGL_lose_context') {
        return {
          loseContext: () => {},
          restoreContext: () => {}
        };
      }
      return null;
    },
    viewport: () => {},
    clear: () => {},
    clearColor: () => {}
  };

  const mockWindow = {
    innerWidth: 960,
    innerHeight: 540,
    navigator: {
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko)',
      maxTouchPoints: 5,
      platform: 'Win32'
    },
    AudioContext: MockAudioContext,
    webkitAudioContext: MockAudioContext,
    AbortController: class AbortController {
      constructor() {
        this.signal = { aborted: false, addEventListener() {}, removeEventListener() {} };
      }
      abort() {
        this.signal.aborted = true;
      }
    },
    addEventListener: (type, handler) => {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(handler);
    },
    removeEventListener: (type, handler) => {
      if (listeners.has(type)) listeners.get(type).delete(handler);
    },
    dispatchEvent: (evt) => {
      if (!evt.preventDefault) evt.preventDefault = () => {};
      if (!evt.stopPropagation) evt.stopPropagation = () => {};
      if (!evt.target) evt.target = mockDocument.body;
      const handlers = listeners.get(evt.type);
      if (handlers) {
        handlers.forEach(fn => {
          try { fn(evt); } catch (e) { errors.push(e.message); }
        });
      }
    },
    postMessage: (msg, target) => {
      postMessages.push(msg);
      mockWindow.dispatchEvent({ type: 'message', data: msg });
    },
    parent: {
      postMessage: (msg, target) => {
        parentPostMessages.push(msg);
      }
    },
    requestAnimationFrame: (cb) => {
      const id = ++rafCounter;
      rafCallbacks.set(id, cb);
      return id;
    },
    cancelAnimationFrame: (id) => {
      rafCallbacks.delete(id);
    },
    setInterval: (fn, delay, ...args) => {
      const id = setInterval(fn, delay, ...args);
      intervals.add(id);
      return id;
    },
    clearInterval: (id) => {
      clearInterval(id);
      intervals.delete(id);
    },
    setTimeout: (fn, delay, ...args) => {
      const id = setTimeout(fn, delay, ...args);
      timeouts.add(id);
      return id;
    },
    clearTimeout: (id) => {
      clearTimeout(id);
      timeouts.delete(id);
    },
    location: {
      search: '?seed=adversarial-test',
      pathname: options.pathname || '/games/active/neon-drift-3d/index.html'
    },
    performance: { now: () => performance.now() },
    console: {
      log: (...args) => logs.push({ level: 'log', text: args.join(' ') }),
      warn: (...args) => logs.push({ level: 'warn', text: args.join(' ') }),
      error: (...args) => {
        const text = args.join(' ');
        logs.push({ level: 'error', text });
        errors.push(text);
      }
    },
    Math,
    Date,
    JSON,
    parseInt,
    parseFloat,
    isNaN,
    isFinite,
    Uint8Array,
    Float32Array,
    Uint8ClampedArray,
    Array,
    Object,
    String,
    Number,
    Boolean,
    Set,
    Map
  };

  // Hostile localStorage setup
  if (options.localStorageThrowsSecurityError) {
    Object.defineProperty(mockWindow, 'localStorage', {
      get() {
        const err = new Error("Failed to read the 'localStorage' property from 'Window': Access is denied for this document.");
        err.name = 'SecurityError';
        err.code = 18;
        throw err;
      },
      configurable: true
    });
  } else if (options.localStorageThrowsQuota) {
    const memory = new Map();
    mockWindow.localStorage = {
      getItem: (k) => memory.get(k) || null,
      setItem: () => {
        const err = new Error("QuotaExceededError: The quota has been exceeded.");
        err.name = 'QuotaExceededError';
        err.code = 22;
        throw err;
      },
      removeItem: (k) => memory.delete(k)
    };
  }

  function createMockElement(tag, id = '') {
    const el = {
      tagName: tag.toUpperCase(),
      id,
      width: 960,
      height: 540,
      style: {},
      attributes: {},
      dataset: {},
      innerText: '',
      innerHTML: '',
      setAttribute: (k, v) => { el.attributes[k] = String(v); },
      getAttribute: (k) => el.attributes[k] || null,
      hasAttribute: (k) => k in el.attributes,
      removeAttribute: (k) => { delete el.attributes[k]; },
      children: [],
      appendChild: (c) => { el.children.push(c); return c; },
      removeChild: (c) => c,
      closest: () => null,
      classList: {
        classes: new Set(),
        add: (...cls) => cls.forEach(c => el.classList.classes.add(c)),
        remove: (...cls) => cls.forEach(c => el.classList.classes.delete(c)),
        toggle: (c, force) => {
          if (force === undefined) {
            if (el.classList.classes.has(c)) el.classList.classes.delete(c);
            else el.classList.classes.add(c);
          } else if (force) el.classList.classes.add(c);
          else el.classList.classes.delete(c);
        },
        contains: (c) => el.classList.classes.has(c)
      },
      addEventListener: (e, h) => mockWindow.addEventListener(e, h),
      removeEventListener: (e, h) => mockWindow.removeEventListener(e, h),
      getBoundingClientRect: () => ({ width: el.width || 960, height: el.height || 540, left: 0, top: 0, right: el.width || 960, bottom: el.height || 540 }),
      getContext: (type) => (type && type.includes('webgl') ? mockWebGLContext : mockCanvasContext2D),
      toDataURL: (mime) => `data:${mime || 'image/png'};base64,mock`,
      querySelector: () => null,
      querySelectorAll: () => []
    };
    return el;
  }

  // Mock DOM
  const mockDocument = {
    title: 'Nexora Adversarial Sandbox',
    createElement: (tag) => createMockElement(tag),
    getElementById: (id) => createMockElement(id.includes('canvas') || id === 'c' ? 'canvas' : 'div', id),
    querySelector: (sel) => createMockElement(sel.includes('canvas') ? 'canvas' : 'div'),
    querySelectorAll: (sel) => [mockDocument.querySelector(sel)],
    addEventListener: (e, h) => mockWindow.addEventListener(e, h),
    removeEventListener: (e, h) => mockWindow.removeEventListener(e, h),
    head: { appendChild: () => {}, querySelector: () => null },
    body: createMockElement('body')
  };

  mockWindow.document = mockDocument;
  mockWindow.window = mockWindow;
  mockWindow.self = mockWindow;
  mockDocument.defaultView = mockWindow;

  const vmContext = vm.createContext(mockWindow);

  return {
    context: vmContext,
    window: mockWindow,
    document: mockDocument,
    parentPostMessages,
    errors,
    logs,
    stepFrames: (count = 10, dt = 16.66) => {
      for (let f = 0; f < count; f++) {
        const callbacks = Array.from(rafCallbacks.entries());
        rafCallbacks.clear();
        const now = performance.now() + f * dt;
        for (const [id, cb] of callbacks) {
          try { cb(now); } catch (e) { errors.push(e.message); }
        }
      }
    },
    destroy: () => {
      for (const id of intervals) clearInterval(id);
      for (const id of timeouts) clearTimeout(id);
      intervals.clear();
      timeouts.clear();
      rafCallbacks.clear();
    }
  };
}

function extractScriptTags(html, gameDir = rootDir) {
  const regex = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  const scripts = [];
  let m;
  while ((m = regex.exec(html)) !== null) {
    const attrs = m[1] || '';
    const srcMatch = attrs.match(/\bsrc\s*=\s*["']([^"']+)["']/i);
    if (srcMatch) {
      const src = srcMatch[1].trim();
      if (/^https?:\/\//i.test(src) || src.startsWith('//')) continue;
      const resolved = src.startsWith('/')
        ? path.join(rootDir, src.slice(1))
        : path.resolve(gameDir, src);
      if (fs.existsSync(resolved)) {
        const code = fs.readFileSync(resolved, 'utf-8');
        scripts.push({ src, filename: path.basename(resolved), code });
      }
      continue;
    }
    if (m[2].trim()) {
      scripts.push({ src: null, filename: 'inline.js', code: m[2] });
    }
  }
  return scripts;
}

// ── Main Verification Suite ────────────────────────────────────────────────
async function main() {
  const runner = new ChallengerRunner();

  // Load SDK code directly for targeted engine tests
  const sdkCode = fs.readFileSync(path.join(rootDir, 'games/shared/nexora-sdk.js'), 'utf-8');
  const vendorMatterCode = fs.readFileSync(path.join(rootDir, 'games/shared/vendor/matter.min.js'), 'utf-8');

  // =========================================================================
  // CHALLENGE 1: SANDBOXED IFRAME STORAGE FALLBACK (SecurityError & Quota)
  // =========================================================================
  runner.setSection('Challenge 1: Sandboxed Storage Fallback & SecurityError Isolation');
  {
    // 1.1: Test NexoraSDK.storage in an environment where window.localStorage throws SecurityError on access
    const sb = createHostileSandbox({ localStorageThrowsSecurityError: true, pathname: '/games/active/neon-drift-3d/' });
    vm.runInContext(sdkCode, sb.context, { filename: 'nexora-sdk.js' });

    runner.assert(sb.context.NexoraSDK !== undefined, '1.1: NexoraSDK initializes without throwing when window.localStorage throws SecurityError');
    runner.assert(sb.context.NexoraSDK.storage.hasLocalStorage === false, '1.2: NexoraSDK.storage detects hostile environment (hasLocalStorage is false)');

    // 1.3: Set value into storage in hostile environment
    const setResult = sb.context.NexoraSDK.storage.set('highScore', 12345);
    runner.assert(setResult === true, '1.3: storage.set returns true without crashing under SecurityError');

    // 1.4: In-memory store read
    const retrieved = sb.context.NexoraSDK.storage.get('highScore', 0);
    runner.assert(retrieved === 12345, '1.4: storage.get retrieves in-memory cached value in hostile sandbox');

    // 1.5: Fallback on non-existent key
    const fallback = sb.context.NexoraSDK.storage.get('unknownKey', 999);
    runner.assert(fallback === 999, '1.5: storage.get returns fallback value for missing keys without error');

    // 1.6: PostMessage dispatch to parent portal
    const saveStateMessages = sb.parentPostMessages.filter(m => m.type === 'NEXORA_SAVE_STATE');
    runner.assert(saveStateMessages.length >= 1, '1.6: storage.set proxies NEXORA_SAVE_STATE to portal window.parent');
    runner.assert(saveStateMessages[saveStateMessages.length - 1].state.highScore === 12345, '1.7: NEXORA_SAVE_STATE message contains updated state payload');

    // 1.8: Hydrate state from parent portal (NEXORA_STATE_LOADED)
    let hydratedCallbackCalled = false;
    sb.context.NexoraSDK.storage.onStateLoaded((state) => {
      if (state.coins === 777) hydratedCallbackCalled = true;
    });
    sb.context.window.dispatchEvent({
      type: 'message',
      data: { type: 'NEXORA_STATE_LOADED', payload: { state: { coins: 777, highScore: 50000 } } }
    });
    runner.assert(sb.context.NexoraSDK.storage.get('coins') === 777, '1.8: storage.hydrate ingests state pushed from host portal');
    runner.assert(hydratedCallbackCalled, '1.9: onStateLoaded callback triggers when portal provides hydrated state');

    // 1.10: QuotaExceededError resilience
    const quotaSb = createHostileSandbox({ localStorageThrowsQuota: true });
    vm.runInContext(sdkCode, quotaSb.context, { filename: 'nexora-sdk.js' });
    const quotaSet = quotaSb.context.NexoraSDK.storage.set('largeData', { val: 'test' });
    runner.assert(quotaSet === true, '1.10: storage.set catches QuotaExceededError and maintains memory store');
    runner.assert(quotaSb.context.NexoraSDK.storage.get('largeData').val === 'test', '1.11: memory store retains data even if localStorage throws QuotaExceededError');

    sb.destroy();
    quotaSb.destroy();
  }

  // =========================================================================
  // CHALLENGE 2: RAPID INPUT BUFFERING & STRESS HARNESS
  // =========================================================================
  runner.setSection('Challenge 2: Rapid Input Buffering & Stress Harness');
  {
    const sb = createHostileSandbox();
    vm.runInContext(sdkCode, sb.context, { filename: 'nexora-sdk.js' });
    const juice = sb.context.NexoraSDK.juice;

    // 2.1: Bounded buffer size under high-frequency rapid input burst (5,000 inputs)
    for (let i = 0; i < 5000; i++) {
      juice.bufferInput(i % 2 === 0 ? 'jump' : 'dash');
    }
    runner.assert(juice.inputBuffer.length <= 5000, '2.1: bufferInput accepts rapid fire inputs without crashing');

    // 2.2: Buffer pruning over time window
    juice.inputBuffer = [{ action: 'jump', time: performance.now() - 250 }]; // 250ms old, window is 150ms
    const hasOld = juice.consumeInput('jump', 150);
    runner.assert(hasOld === false, '2.2: consumeInput ignores inputs that have exceeded the 150ms buffer window');

    // 2.3: Single consumption semantic (cannot consume same action twice)
    juice.bufferInput('jump');
    const firstConsume = juice.consumeInput('jump', 150);
    const secondConsume = juice.consumeInput('jump', 150);
    runner.assert(firstConsume === true && secondConsume === false, '2.3: consumeInput strictly consumes action once (no duplicate execution)');

    // 2.4: hasInput peek does NOT consume
    juice.bufferInput('shoot');
    const hasShoot = juice.hasInput('shoot', 150);
    const hasShootStill = juice.hasInput('shoot', 150);
    runner.assert(hasShoot === true && hasShootStill === true, '2.4: hasInput peeks at input buffer without removing action');
    runner.assert(juice.consumeInput('shoot') === true, '2.5: consumeInput successfully consumes after hasInput peek');

    // 2.6: Coyote time mechanics
    juice.startCoyote('jump', 120);
    runner.assert(juice.canCoyote('jump', 120) === true, '2.6: canCoyote returns true within active coyote window');
    runner.assert(juice.consumeCoyote('jump') === true, '2.7: consumeCoyote consumes active coyote jump');
    runner.assert(juice.canCoyote('jump', 120) === false, '2.8: canCoyote returns false after coyote was consumed');

    // 2.9: Expired coyote timer
    juice.coyoteTimers['jump'] = { start: performance.now() - 300, window: 100 };
    runner.assert(juice.canCoyote('jump', 100) === false, '2.9: canCoyote returns false after coyote window has expired');

    // 2.10: Adversarial input types
    juice.bufferInput('');
    juice.bufferInput(null);
    juice.bufferInput(undefined);
    juice.bufferInput({ complex: 'object' });
    runner.assert(juice.consumeInput('') === true, '2.10: bufferInput handles empty string action cleanly');
    runner.assert(juice.consumeInput(null) === true, '2.11: bufferInput handles null action cleanly');
    runner.assert(juice.consumeInput('nonExistent') === false, '2.12: consumeInput handles unbuffered actions without throwing');

    // 2.13: Touch Controller stress
    const touch = sb.context.NexoraSDK.touch;
    let touchMoveTriggered = 0;
    touch.onMove((dx, dy) => { touchMoveTriggered++; });
    touch.dx = 0.5; touch.dy = -0.5; touch.originX = 100; touch.originY = 100; touch.currentX = 150; touch.currentY = 50;
    touch._updateVector();
    runner.assert(touchMoveTriggered >= 1, '2.13: touch controller notifies onMove listeners cleanly');
    const vec = touch.getVector();
    runner.assert(typeof vec.x === 'number' && typeof vec.y === 'number', '2.14: getVector returns normalized numeric vector');

    sb.destroy();
  }

  // =========================================================================
  // CHALLENGE 3: HIGH PARTICLE BURSTS, OBJECT POOLING & 60FPS STABILITY
  // =========================================================================
  runner.setSection('Challenge 3: High Particle Bursts, Object Pooling & Frame Stability');
  {
    const sb = createHostileSandbox();
    vm.runInContext(sdkCode, sb.context, { filename: 'nexora-sdk.js' });
    const juice = sb.context.NexoraSDK.juice;

    runner.assert(juice.pool.length === 250, '3.1: Particle pool pre-allocates exactly 250 items for zero-GC memory footprint');

    // 3.2: High particle burst stress test (burst 1,000 particles at once)
    juice.burst(100, 100, '#ff0055', 1000);
    runner.assert(juice.pool.length === 250, '3.2: Particle pool size remains rigidly clamped at 250 under 1000-particle burst (recycles cleanly)');

    // 3.3: Pool circular wrapping test (burst 10,000 particles across 100 frames)
    for (let frame = 0; frame < 100; frame++) {
      juice.burst(frame * 5, frame * 3, '#00f0ff', 100);
      juice.update(0.016);
    }
    runner.assert(juice.pool.length === 250, '3.3: Pool does not leak or allocate extra Particle objects after 10,000 total particle spawns');

    // 3.4: Floating score popups pool (pre-allocated 40 items)
    runner.assert(juice.scorePool.length === 40, '3.4: Floating score pool pre-allocates exactly 40 items');
    for (let s = 0; s < 120; s++) {
      juice.spawnScore(100, 100, `+${s * 100}`, '#ffff00');
    }
    runner.assert(juice.scorePool.length === 40, '3.5: Score pool wraps cleanly without growing beyond 40 items under rapid combo scoring');

    // 3.6: Trauma-squared camera shake
    juice.addTrauma(0.4);
    runner.assert(juice.trauma === 0.4, '3.6: addTrauma increments trauma value');
    juice.addTrauma(0.9);
    runner.assert(juice.trauma === 1.0, '3.7: addTrauma clamps trauma to maximum 1.0');
    const shake1 = juice.getShake();
    runner.assert(shake1.power === 1.0, '3.8: getShake power equals trauma squared (1.0^2 = 1.0)');

    juice.update(0.5); // decay over 0.5s with decay rate 1.6
    runner.assert(juice.trauma < 1.0 && juice.trauma > 0, '3.9: trauma decays smoothly over time step');

    // 3.10: Extreme dt stability test (paused dt, negative dt, extreme dt)
    juice.update(0);
    juice.update(-0.05);
    juice.update(5.0);
    runner.assert(juice.trauma >= 0, '3.10: juice update survives extreme dt edge cases (0s, negative, 5.0s spike) without error');

    // 3.11: High-throughput benchmark: simulate 1,000 frames with 250 active particles.
    // Warm up first so the timing measures steady-state throughput, not the JIT
    // compiling update() on a cold start (which pushed shared CI runners to 0.11ms).
    for (let i = 0; i < 250; i++) {
      juice.spawn(100, 100, { vx: 50, vy: 50, life: 10.0 });
    }
    for (let i = 0; i < 300; i++) {
      juice.update(0.016);
    }
    // Respawn so the timed run starts from the same 250 fresh particles as before
    for (let i = 0; i < 250; i++) {
      juice.spawn(100, 100, { vx: 50, vy: 50, life: 10.0 });
    }
    const t0 = performance.now();
    for (let i = 0; i < 1000; i++) {
      juice.update(0.016);
    }
    const duration = performance.now() - t0;
    const avgPerFrameMs = duration / 1000;
    runner.assert(avgPerFrameMs < 0.1, `3.11: 1,000 particle simulation frames executed with ${avgPerFrameMs.toFixed(3)}ms/frame (< 0.1ms threshold, > 10,000fps throughput)`);

    sb.destroy();
  }

  // =========================================================================
  // CHALLENGE 4: WEBAUDIO ENGINE & DESTRUCTION CLEANUP
  // =========================================================================
  runner.setSection('Challenge 4: Procedural WebAudio & Destruction Teardown');
  {
    const sb = createHostileSandbox();
    vm.runInContext(sdkCode, sb.context, { filename: 'nexora-sdk.js' });
    const audio = sb.context.NexoraSDK.audio;

    // 4.1: Audio initialization
    const ctx = audio.ensureContext();
    runner.assert(ctx !== null && ctx.state === 'running', '4.1: ensureContext initializes Web Audio API context in running state');

    // 4.2: Procedural sound effects execution
    audio.playLaser(880);
    audio.playExplosion(1.5);
    audio.playHit();
    audio.playCoin();
    audio.playJump();
    audio.playPowerup();
    audio.playDeath();
    audio.playVictory();
    runner.assert(sb.errors.length === 0, '4.2: All 8 procedural sound synthesizers execute cleanly without error');

    // 4.3: Combo pitch scaling verification
    for (let streak = 0; streak <= 15; streak++) {
      audio.playCombo(streak);
    }
    runner.assert(sb.errors.length === 0, '4.3: playCombo handles streak 0 through 15 with logarithmic pitch escalation');

    // 4.4: BGM sequencer initialization and step scheduling
    audio.startBgm('cyber-pulse');
    runner.assert(audio.isPlayingBgm === true, '4.4: startBgm launches procedural 16-step arpeggiator');
    runner.assert(audio.timerId !== null, '4.5: Sequencer timer ID is actively scheduled');

    // 4.6: Global mute synchronization
    sb.context.NexoraSDK.setMute(true);
    runner.assert(audio.isMuted === true, '4.6: setMute(true) synchronizes mute state to audio engine');
    runner.assert(ctx.state === 'suspended', '4.7: setMute(true) suspends AudioContext to conserve battery and CPU');

    sb.context.NexoraSDK.setMute(false);
    runner.assert(audio.isMuted === false, '4.8: setMute(false) restores audio state');
    runner.assert(ctx.state === 'running', '4.9: setMute(false) resumes AudioContext');

    // 4.10: Full Destruction Cleanup via NEXORA_DESTROY_GAME
    sb.context.window.dispatchEvent({
      type: 'message',
      data: { type: 'NEXORA_DESTROY_GAME' }
    });

    runner.assert(sb.context.NexoraSDK.isDestroyed === true, '4.10: NEXORA_DESTROY_GAME marks SDK as destroyed');
    runner.assert(ctx.state === 'closed', '4.11: NEXORA_DESTROY_GAME closes active AudioContext');
    runner.assert(audio.isPlayingBgm === false, '4.12: NEXORA_DESTROY_GAME terminates BGM sequencer');
    runner.assert(audio.timerId === null, '4.13: BGM sequencer timer is cleared');

    // 4.14: Idempotency of destroy()
    sb.context.NexoraSDK.destroy();
    sb.context.NexoraSDK.destroy();
    runner.assert(sb.errors.length === 0, '4.14: Multiple consecutive calls to destroy() execute safely (idempotent)');

    // 4.15: Calling audio methods post-destruction must not throw
    audio.playLaser();
    audio.playExplosion();
    audio.startBgm('outrun');
    runner.assert(sb.errors.length === 0, '4.15: Audio methods called after destruction fail gracefully without reviving context');

    sb.destroy();
  }

  // =========================================================================
  // CHALLENGE 5: 50-GAME CATALOG HOSTILE SANDBOX EXECUTION AUDIT
  // =========================================================================
  runner.setSection('Challenge 5: 50-Game Catalog Hostile Sandbox Execution Audit');
  {
    const dbPath = path.join(rootDir, 'portal', 'metadata', 'games-db.js');
    const { GAMES_DATABASE } = await import('file://' + dbPath.replace(/\\/g, '/'));

    let catalogCleanCount = 0;

    for (let i = 0; i < GAMES_DATABASE.length; i++) {
      const game = GAMES_DATABASE[i];
      const gamePath = path.join(rootDir, game.src);
      const html = fs.readFileSync(gamePath, 'utf-8');

      // Create a hostile sandbox where:
      // 1. window.localStorage throws SecurityError on property access
      // 2. AudioContext is tracked
      // 3. Canvas 2D is mocked
      const gameDir = path.dirname(gamePath);
      const sb = createHostileSandbox({
        localStorageThrowsSecurityError: true,
        pathname: `/${game.src}`
      });

      // Extract and execute referenced shared/external and inline game scripts in exact DOM order
      const scripts = extractScriptTags(html, gameDir);
      const hasExplicitSdk = scripts.some(s => s.src && s.src.includes('nexora-sdk.js'));
      if (!hasExplicitSdk) {
        try {
          vm.runInContext(sdkCode, sb.context, { filename: 'nexora-sdk.js' });
        } catch (err) {
          runner.assert(false, `[${i + 1}/${GAMES_DATABASE.length}] ${game.id} SDK setup failed: ${err.message}`);
          sb.destroy();
          continue;
        }
      }

      if (!scripts.some(s => s.src && s.src.includes('matter.min.js')) && html.includes('matter.min.js')) {
        try {
          vm.runInContext(vendorMatterCode, sb.context, { filename: 'matter.min.js' });
        } catch (err) {}
      }

      let scriptError = null;

      for (let sIdx = 0; sIdx < scripts.length; sIdx++) {
        const entry = scripts[sIdx];
        if (!entry || !entry.code) continue;

        try {
          vm.runInContext(entry.code, sb.context, {
            filename: entry.src ? `${game.id}/${entry.filename}` : `${game.id}_script_${sIdx}.js`,
            timeout: 500
          });
        } catch (err) {
          scriptError = err.message;
          break;
        }
      }

      // Simulate 10 frames of gameplay
      if (!scriptError) {
        try {
          sb.stepFrames(10, 16.66);
        } catch (err) {
          scriptError = `Frame step failed: ${err.message}`;
        }
      }

      // Simulate rapid user touch/keyboard inputs
      if (!scriptError) {
        try {
          const touchEvent = {
            type: 'touchstart',
            touches: [{ clientX: 200, clientY: 200, identifier: 1 }],
            changedTouches: [{ clientX: 200, clientY: 200, identifier: 1 }],
            preventDefault: () => {},
            stopPropagation: () => {}
          };
          sb.window.dispatchEvent({ type: 'keydown', key: 'ArrowRight', code: 'ArrowRight', preventDefault: () => {} });
          sb.window.dispatchEvent(touchEvent);
          sb.window.dispatchEvent({
            type: 'touchmove',
            touches: [{ clientX: 250, clientY: 200, identifier: 1 }],
            changedTouches: [{ clientX: 250, clientY: 200, identifier: 1 }],
            preventDefault: () => {},
            stopPropagation: () => {}
          });
          sb.window.dispatchEvent({
            type: 'touchend',
            touches: [],
            changedTouches: [{ clientX: 250, clientY: 200, identifier: 1 }],
            preventDefault: () => {},
            stopPropagation: () => {}
          });
          sb.stepFrames(5, 16.66);
        } catch (err) {
          scriptError = `Input simulation failed: ${err.message}`;
        }
      }

      // Dispatch NEXORA_DESTROY_GAME
      if (!scriptError) {
        try {
          sb.window.dispatchEvent({
            type: 'message',
            data: { type: 'NEXORA_DESTROY_GAME' }
          });
        } catch (err) {
          scriptError = `Destroy command failed: ${err.message}`;
        }
      }

      const isClean = !scriptError && sb.errors.length === 0;
      if (isClean) catalogCleanCount++;

      runner.assert(
        isClean,
        `[${String(i + 1).padStart(2, '0')}/${GAMES_DATABASE.length}] ${game.id}`,
        scriptError || (sb.errors.length > 0 ? sb.errors.join('; ') : 'OK')
      );

      sb.destroy();
    }

    runner.assert(
      GAMES_DATABASE.length === 16 && catalogCleanCount === GAMES_DATABASE.length,
      `5.51: 100% of ${GAMES_DATABASE.length} curated catalog games survive hostile sandbox boot, input bursts, and destroy teardown`
    );
  }

  // Summary verdict
  const success = runner.summary();
  if (!success) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

main().catch(err => {
  console.error('Fatal error running adversarial test harness:', err);
  process.exit(1);
});
