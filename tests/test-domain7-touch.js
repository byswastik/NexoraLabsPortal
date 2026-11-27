/**
 * Behavioral & Runtime Verification Test Suite for Domain 7: Mobile Touch Ergonomics & Virtual Controls
 * Verifies real CSS rule declarations, real TouchController / NexoraTouchController execution,
 * and live HeadlessSandbox execution of Quantum Flapper & Cyber Runner (DEF-07-01 through DEF-07-09).
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { HeadlessSandbox, extractScriptsWithSources } from '../scripts/headless-sandbox.js';

const rootDir = process.cwd();

console.log('====================================================');
console.log('   DOMAIN 7: MOBILE TOUCH CONTROLS VERIFICATION   ');
console.log('====================================================\n');

let passCount = 0;
async function test(name, fn) {
  try {
    await fn();
    console.log(`✔ [PASS] ${name}`);
    passCount++;
  } catch (err) {
    console.error(`✘ [FAIL] ${name}`);
    console.error(err);
    process.exit(1);
  }
}

/**
 * Lightweight CSS rule parser that ignores comments and @media wrappers
 * to extract final cascaded properties for exact selectors.
 */
function parseCssRules(cssSource) {
  const clean = String(cssSource || '').replace(/\/\*[\s\S]*?\*\//g, '');
  const rules = [];
  let i = 0;
  const n = clean.length;

  function readBlock(endLimit) {
    let header = '';
    while (i < endLimit) {
      const ch = clean[i];
      if (ch === '}') {
        i++;
        return;
      }
      if (ch === '{') {
        const selectorText = header.trim();
        header = '';
        i++; // skip '{'
        if (selectorText.startsWith('@')) {
          readBlock(endLimit);
          continue;
        }
        let body = '';
        let depth = 1;
        while (i < endLimit && depth > 0) {
          if (clean[i] === '{') depth++;
          else if (clean[i] === '}') {
            depth--;
            if (depth === 0) { i++; break; }
          }
          body += clean[i++];
        }
        const decls = Object.create(null);
        for (const decl of body.split(';')) {
          const colonIdx = decl.indexOf(':');
          if (colonIdx === -1) continue;
          const prop = decl.slice(0, colonIdx).trim().toLowerCase();
          const val = decl.slice(colonIdx + 1).trim();
          if (prop) decls[prop] = val;
        }
        for (const rawSel of selectorText.split(',')) {
          const sel = rawSel.trim().replace(/\s+/g, ' ');
          if (sel) rules.push({ selector: sel, decls });
        }
      } else {
        header += ch;
        i++;
      }
    }
  }

  readBlock(n);
  return rules;
}

function getComputedRuleProps(rules, exactSelector) {
  const norm = exactSelector.trim().replace(/\s+/g, ' ');
  const merged = Object.create(null);
  for (const r of rules) {
    if (r.selector === norm) {
      Object.assign(merged, r.decls);
    }
  }
  return merged;
}

/**
 * Minimal DOM shim capable of mounting TouchController.render() HTML,
 * supporting querySelector, classList, rect geometry, PointerEvent, and rAF queues.
 */
function installTouchControllerDom() {
  const prevDescriptors = {
    window: Object.getOwnPropertyDescriptor(globalThis, 'window'),
    document: Object.getOwnPropertyDescriptor(globalThis, 'document'),
    KeyboardEvent: Object.getOwnPropertyDescriptor(globalThis, 'KeyboardEvent'),
    requestAnimationFrame: Object.getOwnPropertyDescriptor(globalThis, 'requestAnimationFrame'),
    navigator: Object.getOwnPropertyDescriptor(globalThis, 'navigator')
  };

  const windowListeners = new Map();
  const rafQueue = [];
  const postedMessages = [];
  const dispatchedKeys = [];
  let activeElementDispatches = 0;

  const rectsBySelector = {
    'tc-joystick-zone': { left: 0, top: 300, right: 200, bottom: 600, width: 200, height: 300 },
    'tc-actions': { left: 210, top: 460, right: 380, bottom: 590, width: 170, height: 130 },
    'tc-btn-a': { left: 300, top: 500, right: 360, bottom: 560, width: 60, height: 60 },
    'tc-btn-b': { left: 230, top: 480, right: 290, bottom: 540, width: 60, height: 60 }
  };

  function makeClassList(el) {
    const classes = new Set();
    return {
      _set: classes,
      add: (...cls) => cls.forEach((c) => c && classes.add(c)),
      remove: (...cls) => cls.forEach((c) => classes.delete(c)),
      toggle: (c, force) => {
        if (force === undefined) {
          if (classes.has(c)) classes.delete(c);
          else classes.add(c);
        } else if (force) classes.add(c);
        else classes.delete(c);
      },
      contains: (c) => classes.has(c),
      syncFromString: (str) => {
        classes.clear();
        String(str || '').split(/\s+/).filter(Boolean).forEach((c) => classes.add(c));
      }
    };
  }

  function matchSel(el, sel) {
    if (!el || !sel) return false;
    if (sel.startsWith('#')) return el.id === sel.slice(1);
    if (sel.startsWith('.')) return el.classList.contains(sel.slice(1));
    return el.tagName === sel.toUpperCase();
  }

  function createEl(tag = 'div') {
    const listeners = new Map();
    const el = {
      tagName: String(tag).toUpperCase(),
      id: '',
      style: {},
      attributes: {},
      children: [],
      _parent: null,
      _html: '',
      value: '',
      classList: null,
      setAttribute(k, v) {
        this.attributes[k] = String(v);
        if (k === 'id') this.id = String(v);
        if (k === 'class') this.classList.syncFromString(v);
      },
      appendChild(c) {
        c._parent = this;
        this.children.push(c);
        return c;
      },
      removeChild(c) {
        const idx = this.children.indexOf(c);
        if (idx >= 0) this.children.splice(idx, 1);
        c._parent = null;
        return c;
      },
      addEventListener(type, fn) {
        if (!listeners.has(type)) listeners.set(type, new Set());
        listeners.get(type).add(fn);
      },
      removeEventListener(type, fn) {
        if (listeners.has(type)) listeners.get(type).delete(fn);
      },
      dispatchEvent(evt) {
        evt.target = evt.target || this;
        const set = listeners.get(evt.type);
        if (set) {
          for (const fn of set) fn(evt);
        }
        return !evt.defaultPrevented;
      },
      setPointerCapture() {},
      releasePointerCapture() {},
      getBoundingClientRect() {
        if (this.id && rectsBySelector[this.id]) return rectsBySelector[this.id];
        if (this.classList.contains('tc-actions')) return rectsBySelector['tc-actions'];
        return { left: 0, top: 0, right: 200, bottom: 200, width: 200, height: 200 };
      },
      querySelector(sel) {
        for (const c of this.children) {
          if (matchSel(c, sel)) return c;
          const nested = c.querySelector(sel);
          if (nested) return nested;
        }
        return null;
      },
      querySelectorAll(sel) {
        const out = [];
        for (const c of this.children) {
          if (matchSel(c, sel)) out.push(c);
          out.push(...c.querySelectorAll(sel));
        }
        return out;
      }
    };
    el.classList = makeClassList(el);
    Object.defineProperty(el, 'className', {
      get: () => Array.from(el.classList._set).join(' '),
      set: (v) => el.classList.syncFromString(v),
      enumerable: true
    });
    Object.defineProperty(el, 'parentNode', { get: () => el._parent, enumerable: true });
    Object.defineProperty(el, 'innerHTML', {
      get: () => el._html,
      set: (html) => {
        el._html = String(html || '');
        el.children.length = 0;
        const cleaned = el._html.replace(/<!--[\s\S]*?-->/g, '');
        const tagRe = /<(\/?)([a-zA-Z0-9-]+)([^>]*)>/g;
        const stack = [el];
        let m;
        while ((m = tagRe.exec(cleaned)) !== null) {
          const isClose = m[1] === '/';
          const tagName = m[2].toLowerCase();
          const attrStr = m[3] || '';
          if (isClose) {
            for (let i = stack.length - 1; i >= 1; i--) {
              if (stack[i].tagName.toLowerCase() === tagName) {
                stack.length = i;
                break;
              }
            }
            continue;
          }
          const child = createEl(tagName);
          const attrRe = /([a-zA-Z0-9_-]+)(?:="([^"]*)")?/g;
          let am;
          while ((am = attrRe.exec(attrStr)) !== null) {
            if (am[1]) child.setAttribute(am[1], am[2] || '');
          }
          stack[stack.length - 1].appendChild(child);
          if (tagName !== 'input' && !attrStr.trim().endsWith('/')) {
            stack.push(child);
          }
        }
      },
      enumerable: true
    });
    return el;
  }

  const body = createEl('body');
  const viewportFrame = createEl('div');
  viewportFrame.id = 'player-viewport-frame';
  body.appendChild(viewportFrame);

  const iframeFallbackTarget = createEl('canvas');
  iframeFallbackTarget.addEventListener('keydown', (evt) => {
    activeElementDispatches++;
    dispatchedKeys.push(evt);
  });

  const iframe = createEl('iframe');
  iframe.id = 'nexora-game-frame';
  iframe.contentWindow = {
    NexoraSDK: undefined,
    postMessage: (msg, origin) => postedMessages.push({ msg, origin }),
    document: { activeElement: iframeFallbackTarget, body: iframeFallbackTarget }
  };
  iframe.contentDocument = iframe.contentWindow.document;
  viewportFrame.appendChild(iframe);

  const doc = {
    body,
    createElement: (tag) => createEl(tag),
    getElementById: (id) => {
      if (id === 'player-viewport-frame') return viewportFrame;
      if (id === 'nexora-game-frame') return iframe;
      return body.querySelector(`#${id}`);
    }
  };

  const win = {
    document: doc,
    addEventListener(type, fn) {
      if (!windowListeners.has(type)) windowListeners.set(type, new Set());
      windowListeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      if (windowListeners.has(type)) windowListeners.get(type).delete(fn);
    },
    dispatchEvent(evt) {
      const set = windowListeners.get(evt.type);
      if (set) for (const fn of set) fn(evt);
    }
  };

  class MockKeyboardEvent {
    constructor(type, init = {}) {
      this.type = type;
      this.key = init.key || '';
      this.code = init.code || '';
      this.bubbles = !!init.bubbles;
      this.cancelable = !!init.cancelable;
      this.composed = !!init.composed;
    }
  }

  Object.defineProperty(globalThis, 'window', { value: win, configurable: true, writable: true });
  Object.defineProperty(globalThis, 'document', { value: doc, configurable: true, writable: true });
  Object.defineProperty(globalThis, 'KeyboardEvent', { value: MockKeyboardEvent, configurable: true, writable: true });
  Object.defineProperty(globalThis, 'requestAnimationFrame', {
    value: (cb) => { rafQueue.push(cb); return rafQueue.length; },
    configurable: true,
    writable: true
  });
  Object.defineProperty(globalThis, 'navigator', {
    value: { vibrate: () => true },
    configurable: true,
    writable: true
  });

  return {
    postedMessages,
    dispatchedKeys,
    getActiveElementDispatchCount: () => activeElementDispatches,
    setIframeHasSdk: (flag) => {
      iframe.contentWindow.NexoraSDK = flag ? { version: '2.0.0' } : undefined;
    },
    flushRaf() {
      const pending = rafQueue.splice(0, rafQueue.length);
      for (const cb of pending) cb(performance.now());
    },
    restore() {
      for (const [k, desc] of Object.entries(prevDescriptors)) {
        if (desc) Object.defineProperty(globalThis, k, desc);
        else delete globalThis[k];
      }
    }
  };
}

function makePointerEvt(type, pointerId, clientX, clientY) {
  let defaultPrevented = false;
  return {
    type,
    pointerId,
    clientX,
    clientY,
    cancelable: true,
    get defaultPrevented() { return defaultPrevented; },
    preventDefault() { defaultPrevented = true; }
  };
}

/**
 * Installs per-element event listener isolation on a HeadlessSandbox instance
 * BEFORE game scripts bind handlers to specific DOM buttons and zones.
 */
function enablePerElementEventDispatch(sandbox) {
  const win = sandbox.context;
  const doc = win.document;

  const enhanceElement = (el) => {
    if (!el || el.__perElWrapped) return el;
    el.__perElWrapped = true;
    const elListeners = new Map();
    el.__listeners = elListeners;
    el.addEventListener = (type, fn, opts) => {
      if (!elListeners.has(type)) elListeners.set(type, new Set());
      elListeners.get(type).add({ fn, opts });
    };
    el.removeEventListener = (type, fn) => {
      if (!elListeners.has(type)) return;
      for (const rec of elListeners.get(type)) {
        if (rec.fn === fn) elListeners.get(type).delete(rec);
      }
    };
    el.dispatchEvent = (evt) => {
      if (!evt.target) evt.target = el;
      const set = elListeners.get(evt.type);
      if (set) {
        for (const rec of set) {
          if (typeof rec.fn === 'function') rec.fn(evt);
        }
      }
      if (evt.bubbles !== false) {
        sandbox.dispatchEvent(evt);
      }
      return !evt.defaultPrevented;
    };
    el.click = () => el.dispatchEvent({ type: 'click', target: el, bubbles: true, cancelable: true, preventDefault() {}, stopPropagation() {} });
    el.closest = (selector) => {
      const parts = String(selector || '').split(',').map((s) => s.trim()).filter(Boolean);
      let cur = el;
      while (cur) {
        for (const p of parts) {
          if (p.startsWith('.') && cur.classList?.contains(p.slice(1))) return cur;
          if (p.startsWith('#') && cur.id === p.slice(1)) return cur;
          if (/^[a-zA-Z]+$/.test(p) && cur.tagName === p.toUpperCase()) return cur;
        }
        cur = cur._parent || null;
      }
      return null;
    };
    return el;
  };

  for (const el of sandbox.domElements) enhanceElement(el);
  for (const el of sandbox.elementRegistry.values()) enhanceElement(el);
  enhanceElement(doc.body);
  enhanceElement(doc.documentElement);

  const origCreateElement = doc.createElement;
  doc.createElement = (tag) => enhanceElement(origCreateElement(tag));
}

// 1. DEF-07-01: Parsed CSS Stacking Context in portal/styles/main.css
await test('DEF-07-01: parsed CSS rule blocks enforce .touch-controller z-index above pseudo-fullscreen and hidden state', () => {
  const css = fs.readFileSync(path.join(rootDir, 'portal/styles/main.css'), 'utf8');
  const rules = parseCssRules(css);

  const tcProps = getComputedRuleProps(rules, '.touch-controller');
  const pseudoProps = getComputedRuleProps(rules, '#player-viewport-frame.is-pseudo-fullscreen');
  const hiddenProps = getComputedRuleProps(rules, '.touch-controller.hidden');

  const tcZ = tcProps['z-index'] || '';
  const pseudoZ = pseudoProps['z-index'] || '';
  assert(tcZ.includes('!important'), `.touch-controller z-index must use !important, got: "${tcZ}"`);
  assert(pseudoZ.includes('!important'), `pseudo-fullscreen z-index must use !important, got: "${pseudoZ}"`);

  const tcZVal = parseInt(tcZ, 10);
  const pseudoZVal = parseInt(pseudoZ, 10);
  assert.strictEqual(tcZVal, 100000, 'Expected .touch-controller z-index to equal 100000');
  assert.strictEqual(pseudoZVal, 99990, 'Expected pseudo-fullscreen z-index to equal 99990');
  assert(tcZVal > pseudoZVal, '.touch-controller stacking order must exceed pseudo-fullscreen container');
  assert((hiddenProps.display || '').startsWith('none'), `.touch-controller.hidden must set display: none, got "${hiddenProps.display}"`);
});

// 2, 3, 4: Real TouchController behavioral verification (DEF-07-02, DEF-07-03, DEF-07-04)
await test('DEF-07-02, DEF-07-03, DEF-07-04: real TouchController isolates pointers, sends authenticated deep keys, and ramps deadzone continuously', async () => {
  const dom = installTouchControllerDom();
  try {
    const { TouchController } = await import(`../portal/components/TouchController.js?t=${Date.now()}`);
    const tc = new TouchController({ sessionNonce: 'nonce-d7-test' });
    tc.show();

    const zone = tc.element.querySelector('#tc-joystick-zone');
    const actionsZone = tc.element.querySelector('.tc-actions');
    assert(zone && actionsZone, 'TouchController must render joystick zone and action buttons');

    // DEF-07-02A: Primary stick capture + secondary finger rejection
    zone.dispatchEvent(makePointerEvt('pointerdown', 101, 100, 450));
    assert.strictEqual(tc.stickPointerId, 101, 'Primary finger must claim stickPointerId');
    assert.strictEqual(tc.originX, 100);

    // Secondary rogue touch at another coordinate inside joystick zone must be ignored
    zone.dispatchEvent(makePointerEvt('pointerdown', 202, 30, 330));
    assert.strictEqual(tc.stickPointerId, 101, 'Secondary finger must not hijack active stickPointerId');
    assert.strictEqual(tc.originX, 100, 'Secondary finger must not overwrite stick originX');

    zone.dispatchEvent(makePointerEvt('pointermove', 202, 190, 450));
    dom.flushRaf();
    assert.strictEqual(tc.vectorX, 0, 'Secondary finger move must not alter joystick vectorX');

    // DEF-07-04: Continuous radial deadzone curve driven through real _processStickFrame
    zone.dispatchEvent(makePointerEvt('pointermove', 101, 100 + 11.9, 450));
    dom.flushRaf();
    assert.strictEqual(tc.vectorX, 0, 'Displacement 11.9px (< deadzone 12) must clamp vectorX to 0');

    zone.dispatchEvent(makePointerEvt('pointermove', 101, 100 + 12.5, 450));
    dom.flushRaf();
    assert(tc.vectorX > 0 && tc.vectorX < 0.03,
      `Displacement 12.5px just past deadzone must ramp smoothly from 0, got vectorX=${tc.vectorX}`);

    zone.dispatchEvent(makePointerEvt('pointermove', 101, 100 + 50, 450));
    dom.flushRaf();
    assert(Math.abs(tc.vectorX - 1) < 0.001, `At maxRadius (50px), vectorX must reach 1.0, got ${tc.vectorX}`);
    assert.strictEqual(tc.vectorY, 0);

    // Release stick
    zone.dispatchEvent(makePointerEvt('pointerup', 101, 100 + 50, 450));
    assert.strictEqual(tc.stickPointerId, null);
    assert.strictEqual(tc.vectorX, 0);

    // DEF-07-02B: Simultaneous A + B multi-touch isolation on .tc-actions
    actionsZone.dispatchEvent(makePointerEvt('pointerdown', 301, 330, 530)); // center of btnA
    actionsZone.dispatchEvent(makePointerEvt('pointerdown', 302, 260, 510)); // center of btnB
    assert.strictEqual(tc.activeButtons.a, true, 'Button A must activate on pointer 301');
    assert.strictEqual(tc.activeButtons.b, true, 'Button B must activate simultaneously on pointer 302');

    // Releasing pointer 301 leaves pointer 302 on B intact
    actionsZone.dispatchEvent(makePointerEvt('pointerup', 301, 330, 530));
    assert.strictEqual(tc.activeButtons.a, false, 'Button A must release when pointer 301 lifts');
    assert.strictEqual(tc.activeButtons.b, true, 'Button B must remain pressed while pointer 302 holds');

    const lastPadMsg = dom.postedMessages.filter(m => m.msg.type === 'NEXORA_GAMEPAD_INPUT').pop();
    assert(lastPadMsg, 'TouchController must emit NEXORA_GAMEPAD_INPUT postMessage');
    assert.strictEqual(lastPadMsg.msg.nonce, 'nonce-d7-test', 'Gamepad postMessage must include sessionNonce');
    assert.strictEqual(lastPadMsg.msg.payload.actionA, false);
    assert.strictEqual(lastPadMsg.msg.payload.actionB, true);

    // DEF-07-03: Deep synthetic key postMessage + non-SDK fallback KeyboardEvent bubbling
    dom.setIframeHasSdk(false);
    tc.dispatchDeepKey(' ', 'keydown');
    const keyMsg = dom.postedMessages.find(m => m.msg.type === 'NEXORA_SYNTHETIC_KEY');
    assert(keyMsg, 'dispatchDeepKey must send NEXORA_SYNTHETIC_KEY postMessage');
    assert.strictEqual(keyMsg.msg.nonce, 'nonce-d7-test');
    assert.strictEqual(keyMsg.msg.payload.bubbles, true);
    assert.strictEqual(keyMsg.msg.payload.composed, true);
    assert.strictEqual(keyMsg.msg.payload.keyCode, 32);
    assert.strictEqual(keyMsg.msg.payload.which, 32);
    assert.strictEqual(dom.getActiveElementDispatchCount(), 1, 'Non-SDK same-origin iframe must receive bubbling fallback KeyboardEvent');
    assert.strictEqual(dom.dispatchedKeys[0].composed, true);
    assert.strictEqual(dom.dispatchedKeys[0].bubbles, true);

    tc.destroy();
  } finally {
    dom.restore();
  }
});

// 5. DEF-07-05 & DEF-07-06: Real runtime execution of games/shared/nexora-touch.js
await test('DEF-07-05 & DEF-07-06: NexoraTouchController registers non-passive listeners, isolates claimedIds, and spares HTML UI', () => {
  const touchCode = fs.readFileSync(path.join(rootDir, 'games/shared/nexora-touch.js'), 'utf8');
  const listenerOpts = {};
  const listeners = new Map();

  const mockCanvas = {
    tagName: 'CANVAS',
    width: 800,
    height: 400,
    style: {},
    getBoundingClientRect: () => ({ left: 0, top: 50, width: 400, height: 200 })
  };

  const sandboxCtx = vm.createContext({
    window: null,
    navigator: {},
    performance: { now: () => 100 },
    Math,
    Set,
    Array,
    Object,
    String,
    Number,
    Date,
    console
  });
  sandboxCtx.window = sandboxCtx;
  sandboxCtx.addEventListener = (type, fn, opts) => {
    listenerOpts[type] = opts;
    if (!listeners.has(type)) listeners.set(type, new Set());
    listeners.get(type).add(fn);
  };
  sandboxCtx.removeEventListener = (type, fn) => {
    if (listeners.has(type)) listeners.get(type).delete(fn);
  };

  vm.runInContext(touchCode, sandboxCtx, { filename: 'nexora-touch.js' });
  const controller = new sandboxCtx.NexoraTouchController({ canvas: mockCanvas });

  // Non-passive listener verification
  for (const evtName of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) {
    assert(listenerOpts[evtName] && listenerOpts[evtName].passive === false,
      `NexoraTouchController must register ${evtName} with { passive: false }, got ${JSON.stringify(listenerOpts[evtName])}`);
  }
  assert.strictEqual(mockCanvas.style.touchAction, 'none', 'attachCanvas must set touchAction=none');
  assert.strictEqual(mockCanvas.style.userSelect, 'none', 'attachCanvas must set userSelect=none');

  // Letterbox/CSS coordinate scaling
  const coords = controller.getCanvasCoords(100, 150, mockCanvas);
  assert.strictEqual(coords.x, 200);
  assert.strictEqual(coords.y, 200);

  // Two-finger isolation: finger 1 hits virtual button (canvas 680, 200 => client 340, 150), finger 2 claims joystick
  let fireCount = 0;
  const fireBtn = controller.createButton('fire', 680, 200, 40, 'FIRE', () => { fireCount++; });

  const emitTouch = (type, { changedTouches, touches, target }) => {
    let prevented = false;
    const evt = {
      type,
      target,
      changedTouches,
      touches: touches || changedTouches,
      cancelable: true,
      get defaultPrevented() { return prevented; },
      preventDefault() { prevented = true; }
    };
    for (const fn of listeners.get(type) || []) fn(evt);
    return evt;
  };

  const twoFingerEvt = emitTouch('touchstart', {
    target: mockCanvas,
    changedTouches: [
      { identifier: 1, clientX: 340, clientY: 150 },
      { identifier: 2, clientX: 80, clientY: 150 }
    ]
  });
  assert.strictEqual(twoFingerEvt.defaultPrevented, true, 'Canvas touchstart must preventDefault');
  assert.strictEqual(fireCount, 1, 'Virtual button callback must trigger on finger 1');
  assert.strictEqual(fireBtn.active, true);
  assert.strictEqual(controller.active, true);
  assert.strictEqual(controller.touchId, 2, 'Joystick must bind to unclaimed finger 2, not claimed button finger 1');

  // Release both
  emitTouch('touchend', {
    target: mockCanvas,
    changedTouches: [
      { identifier: 1, clientX: 340, clientY: 150 },
      { identifier: 2, clientX: 80, clientY: 150 }
    ],
    touches: []
  });
  assert.strictEqual(fireBtn.active, false);
  assert.strictEqual(controller.active, false);

  // Interactive HTML button inside modal must NOT be preventDefault()'d or activate joystick
  const htmlBtn = {
    tagName: 'BUTTON',
    closest: (sel) => (sel.includes('button') ? htmlBtn : null)
  };
  const uiTap = emitTouch('touchstart', {
    target: htmlBtn,
    changedTouches: [{ identifier: 9, clientX: 200, clientY: 200 }]
  });
  assert.strictEqual(uiTap.defaultPrevented, false, 'Touches starting on interactive HTML buttons must not be cancelled');
  assert.strictEqual(controller.active, false, 'Touches starting on HTML UI must not activate canvas joystick');

  controller.destroy();
});

// 6. DEF-07-07: CSS parser + live HeadlessSandbox execution of quantum-flapper
await test('DEF-07-07: quantum-flapper enforces canvas-only touch-action, pan-y modal scrolling, and unified pointerdown flap', () => {
  const html = fs.readFileSync(path.join(rootDir, 'games/active/quantum-flapper/index.html'), 'utf8');
  const styleBlocks = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map(m => m[1]).join('\n');
  const rules = parseCssRules(styleBlocks);

  const canvasProps = getComputedRuleProps(rules, '#gameCanvas');
  const fallbackCanvasProps = getComputedRuleProps(rules, 'canvas');
  const cardProps = getComputedRuleProps(rules, '.cyber-card');
  const bodyProps = getComputedRuleProps(rules, 'body');

  assert.strictEqual(canvasProps['touch-action'] || fallbackCanvasProps['touch-action'], 'none',
    'quantum-flapper must set touch-action: none on #gameCanvas / canvas');
  assert((canvasProps['user-select'] || fallbackCanvasProps['user-select']) === 'none',
    'quantum-flapper must set user-select: none on canvas');
  assert((cardProps['touch-action'] || '').includes('pan-y'),
    `quantum-flapper .cyber-card must allow vertical scrolling (pan-y), got "${cardProps['touch-action']}"`);
  assert.notStrictEqual(bodyProps['touch-action'], 'none',
    'quantum-flapper must NOT apply touch-action: none globally to body');

  // Execute game scripts in HeadlessSandbox
  const sandbox = new HeadlessSandbox({ html, width: 400, height: 700 });
  const win = sandbox.createContext();
  enablePerElementEventDispatch(sandbox);

  const registeredWinOpts = {};
  const origWinAdd = win.addEventListener;
  win.addEventListener = (type, fn, opts) => {
    registeredWinOpts[type] = opts;
    return origWinAdd(type, fn, opts);
  };

  try {
    const scripts = extractScriptsWithSources(html, path.join(rootDir, 'games/active/quantum-flapper'));
    for (const s of scripts) {
      if (s.src === null) {
        const probe = '\n;window.__qaProbe = () => ({ gameState, droneVy: drone.vy, droneJump: drone.jump });';
        vm.runInContext(s.code + probe, win, { filename: 'quantum-flapper-inline.js' });
      } else {
        vm.runInContext(s.code, win, { filename: s.filename });
      }
    }

    assert(registeredWinOpts.pointerdown && registeredWinOpts.pointerdown.passive === false,
      `quantum-flapper pointerdown listener must be non-passive, got ${JSON.stringify(registeredWinOpts.pointerdown)}`);

    // Tapping a modal button must NOT trigger preventDefault on pointerdown
    const startBtn = win.document.getElementById('startBtn');
    const modalBtnEvt = {
      type: 'pointerdown',
      target: startBtn,
      cancelable: true,
      defaultPrevented: false,
      preventDefault() { this.defaultPrevented = true; }
    };
    sandbox.dispatchEvent(modalBtnEvt);
    assert.strictEqual(modalBtnEvt.defaultPrevented, false, 'pointerdown on modal startBtn must not be cancelled');

    // Start playing and dispatch pointerdown on canvas -> flap fires & preventDefault called
    startBtn.click();
    assert.strictEqual(win.__qaProbe().gameState, 'PLAYING');

    // Simulate >70ms elapsed after start so 70ms anti-double-flap debounce permits the tap
    win.performance.now = () => 5000;
    const canvasEl = win.document.getElementById('gameCanvas') || win.document.querySelector('canvas');
    const canvasTapEvt = {
      type: 'pointerdown',
      target: canvasEl,
      cancelable: true,
      defaultPrevented: false,
      preventDefault() { this.defaultPrevented = true; }
    };
    sandbox.dispatchEvent(canvasTapEvt);
    assert.strictEqual(canvasTapEvt.defaultPrevented, true, 'Canvas pointerdown must call preventDefault()');
    assert.strictEqual(win.__qaProbe().droneVy, win.__qaProbe().droneJump,
      'Canvas pointerdown must trigger drone flap upward velocity');
  } finally {
    sandbox.destroy();
  }
});

// 7. DEF-07-08 & DEF-07-09: Live HeadlessSandbox execution of cyber-runner thumbstick guard & buttons
await test('DEF-07-08 & DEF-07-09: cyber-runner blocks secondary touch hijack on thumbstick and dispatches pointerdown Jump/Slide', () => {
  const html = fs.readFileSync(path.join(rootDir, 'games/active/cyber-runner/index.html'), 'utf8');
  const sandbox = new HeadlessSandbox({ html, width: 390, height: 844 });
  const win = sandbox.createContext();
  enablePerElementEventDispatch(sandbox);

  try {
    const scripts = extractScriptsWithSources(html, path.join(rootDir, 'games/active/cyber-runner'));
    for (const s of scripts) {
      if (s.src === null) {
        const probe = '\n;window.__qaProbe = () => ({ stickActive, stickTouchId, playerState: player.state, playerVy: player.vy });';
        vm.runInContext(s.code + probe, win, { filename: 'cyber-runner-inline.js' });
      } else {
        vm.runInContext(s.code, win, { filename: s.filename });
      }
    }

    win.startGame();

    const stickZone = win.document.getElementById('touch-thumbstick-zone');
    const jumpBtn = win.document.getElementById('m-jump');
    const slideBtn = win.document.getElementById('m-slide');
    assert(stickZone && jumpBtn && slideBtn, 'cyber-runner must provide stickZone, m-jump, and m-slide elements');

    // DEF-07-08: Primary finger claims thumbstick, secondary finger is ignored by stickActive guard
    let firstPrevented = false;
    stickZone.dispatchEvent({
      type: 'touchstart',
      bubbles: false,
      cancelable: true,
      preventDefault() { firstPrevented = true; },
      changedTouches: [{ identifier: 11, clientX: 60, clientY: 600 }]
    });
    assert.strictEqual(firstPrevented, true, 'Primary stickZone touchstart must call preventDefault()');
    assert.strictEqual(win.__qaProbe().stickActive, true);
    assert.strictEqual(win.__qaProbe().stickTouchId, 11);

    let secondPrevented = false;
    stickZone.dispatchEvent({
      type: 'touchstart',
      bubbles: false,
      cancelable: true,
      preventDefault() { secondPrevented = true; },
      changedTouches: [{ identifier: 22, clientX: 120, clientY: 640 }]
    });
    assert.strictEqual(secondPrevented, false, 'Secondary touchstart while stickActive must bail out immediately');
    assert.strictEqual(win.__qaProbe().stickTouchId, 11, 'Secondary touch must NOT hijack stickTouchId');

    // DEF-07-09: Unified pointerdown on Jump and Slide action buttons
    let jumpPrevented = false;
    jumpBtn.dispatchEvent({
      type: 'pointerdown',
      bubbles: false,
      cancelable: true,
      preventDefault() { jumpPrevented = true; }
    });
    assert.strictEqual(jumpPrevented, true, 'm-jump pointerdown must preventDefault');
    assert.strictEqual(win.__qaProbe().playerState, 'jump', 'm-jump pointerdown must transition player to jump state');
    assert(win.__qaProbe().playerVy > 0, 'm-jump pointerdown must apply upward velocity');

    let slidePrevented = false;
    slideBtn.dispatchEvent({
      type: 'pointerdown',
      bubbles: false,
      cancelable: true,
      preventDefault() { slidePrevented = true; }
    });
    assert.strictEqual(slidePrevented, true, 'm-slide pointerdown must preventDefault');
    assert.strictEqual(win.__qaProbe().playerState, 'slide', 'm-slide pointerdown must transition player to slide state');
  } finally {
    sandbox.destroy();
  }
});

console.log(`\n====================================================`);
console.log(`   ALL ${passCount} DOMAIN 7 TESTS PASSED WITH 100% SUCCESS!   `);
console.log(`====================================================\n`);
