/**
 * Test Suite: Domain 27 - Unified Gamepad Navigation, DualSense Haptics & Mobile Multi-Touch Ergonomics
 * Exercises real project modules:
 * - portal/components/GamepadNavigation.js
 * - portal/pages/GamePlayer.js
 * - portal/components/TouchController.js
 * - games/shared/nexora-touch.js
 * - games/shared/nexora-juice.js
 * - games/shared/nexora-sdk.js
 * - scripts/headless-sandbox.js
 */

import assert from 'assert';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Provide standard Node environment DOM shims before importing portal components
const makeStorage = () => {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear()
  };
};

if (typeof globalThis.localStorage === 'undefined') {
  globalThis.localStorage = makeStorage();
}
if (typeof globalThis.sessionStorage === 'undefined') {
  globalThis.sessionStorage = makeStorage();
}
if (typeof globalThis.window === 'undefined') {
  globalThis.window = globalThis;
}
if (!globalThis.window.localStorage) globalThis.window.localStorage = globalThis.localStorage;
if (!globalThis.window.sessionStorage) globalThis.window.sessionStorage = globalThis.sessionStorage;
if (!globalThis.window.location) {
  globalThis.window.location = { pathname: '/', search: '', hash: '', origin: 'http://localhost:3000', href: 'http://localhost:3000/' };
}
if (!globalThis.window.matchMedia) {
  globalThis.window.matchMedia = () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} });
}
if (typeof globalThis.CustomEvent === 'undefined') {
  globalThis.CustomEvent = class CustomEvent {
    constructor(type, init = {}) {
      this.type = type;
      this.detail = init.detail;
    }
  };
}

const windowListeners = new Map();
globalThis.window.addEventListener = (evt, fn) => {
  if (!windowListeners.has(evt)) windowListeners.set(evt, []);
  windowListeners.get(evt).push(fn);
};
globalThis.window.removeEventListener = (evt, fn) => {
  if (windowListeners.has(evt)) {
    windowListeners.set(evt, windowListeners.get(evt).filter(f => f !== fn));
  }
};
globalThis.window.dispatchEvent = (evt) => {
  const fns = [...(windowListeners.get(evt.type) || [])];
  fns.forEach(fn => fn(evt));
};

const docElementsById = new Map();
const docElementsAll = [];
const makeElement = (tag = 'div') => {
  const classSet = new Set();
  const styleObj = {
    setProperty: (k, v) => { styleObj[k] = v; },
    getPropertyValue: (k) => styleObj[k] || ''
  };
  const attrs = new Map();
  const listeners = new Map();
  const children = [];
  const childMap = new Map();
  let _id = '';
  let _className = '';

  const el = {
    tagName: tag.toUpperCase(),
    get id() { return _id; },
    set id(val) {
      if (_id && docElementsById.get(_id) === el) docElementsById.delete(_id);
      _id = val;
      if (val) docElementsById.set(val, el);
    },
    get className() { return _className; },
    set className(val) {
      _className = String(val || '');
      classSet.clear();
      _className.split(/\s+/).filter(Boolean).forEach(c => classSet.add(c));
    },
    style: styleObj,
    isConnected: true,
    disabled: false,
    hidden: false,
    inert: false,
    classList: {
      add: (...cls) => cls.forEach(c => classSet.add(c)),
      remove: (...cls) => cls.forEach(c => classSet.delete(c)),
      toggle: (c, force) => {
        if (force === undefined) {
          if (classSet.has(c)) classSet.delete(c);
          else classSet.add(c);
        } else if (force) {
          classSet.add(c);
        } else {
          classSet.delete(c);
        }
        return classSet.has(c);
      },
      contains: (c) => classSet.has(c)
    },
    setAttribute: (k, v) => {
      attrs.set(k, String(v));
      if (k === 'id') el.id = String(v);
    },
    getAttribute: (k) => (attrs.has(k) ? attrs.get(k) : null),
    hasAttribute: (k) => attrs.has(k),
    removeAttribute: (k) => attrs.delete(k),
    addEventListener: (evt, fn) => {
      if (!listeners.has(evt)) listeners.set(evt, []);
      listeners.get(evt).push(fn);
    },
    removeEventListener: (evt, fn) => {
      if (listeners.has(evt)) {
        listeners.set(evt, listeners.get(evt).filter(f => f !== fn));
      }
    },
    dispatchEvent: (evt) => {
      const fns = [...(listeners.get(evt.type) || [])];
      fns.forEach(fn => fn(evt));
    },
    click: () => {
      el.clickedCount = (el.clickedCount || 0) + 1;
      el.dispatchEvent({ type: 'click', preventDefault: () => {}, stopPropagation: () => {} });
    },
    focus: () => { globalThis.document.activeElement = el; },
    blur: () => { if (globalThis.document.activeElement === el) globalThis.document.activeElement = null; },
    scrollIntoView: () => {},
    getBoundingClientRect: () => {
      if (el.id === 'tc-btn-a') return { left: 100, top: 100, right: 140, bottom: 140, width: 40, height: 40 };
      if (el.id === 'tc-btn-b') return { left: 200, top: 100, right: 240, bottom: 140, width: 40, height: 40 };
      return { left: 0, top: 0, width: 100, height: 100, right: 100, bottom: 100 };
    },
    appendChild: (c) => {
      c.parentNode = el;
      children.push(c);
      if (c.id) {
        childMap.set('#' + c.id, c);
        docElementsById.set(c.id, c);
      }
      if (c.className) {
        String(c.className).split(/\s+/).filter(Boolean).forEach(cls => childMap.set('.' + cls, c));
      }
      return c;
    },
    contains: (c) => c === el || children.includes(c) || children.some(ch => ch.contains?.(c)),
    removeChild: (c) => {
      const idx = children.indexOf(c);
      if (idx !== -1) children.splice(idx, 1);
      c.parentNode = null;
    },
    querySelector: (sel) => {
      if (childMap.has(sel)) return childMap.get(sel);
      for (const ch of children) {
        if (sel.startsWith('#') && ch.id === sel.slice(1)) return ch;
        if (sel.startsWith('.') && ch.classList?.contains(sel.slice(1))) return ch;
        const nested = ch.querySelector?.(sel);
        if (nested) return nested;
      }
      const child = makeElement(sel.includes('btn') ? 'button' : 'div');
      if (sel.startsWith('#')) child.id = sel.slice(1);
      if (sel.startsWith('.')) child.className = sel.slice(1);
      childMap.set(sel, child);
      children.push(child);
      child.parentNode = el;
      return child;
    },
    querySelectorAll: (sel) => (childMap.has(sel) ? [childMap.get(sel)] : []),
    setPointerCapture: () => {},
    releasePointerCapture: () => {},
    closest: (sel) => {
      if (!sel) return null;
      const parts = sel.split(',').map(s => s.trim());
      let cur = el;
      while (cur) {
        for (const p of parts) {
          if (p.startsWith('.') && cur.classList?.contains(p.slice(1))) return cur;
          if (p === '[hidden]' && (cur.hidden || cur.hasAttribute?.('hidden'))) return cur;
          if (p === '[inert]' && (cur.inert || cur.hasAttribute?.('inert'))) return cur;
          if (p === '[aria-hidden="true"]' && cur.getAttribute?.('aria-hidden') === 'true') return cur;
          if (p === '[role="dialog"]' && cur.getAttribute?.('role') === 'dialog') return cur;
          if (p === 'button' && cur.tagName === 'BUTTON') return cur;
        }
        cur = cur.parentNode || null;
      }
      return null;
    }
  };
  docElementsAll.push(el);
  return el;
};

const bodyEl = makeElement('body');
globalThis.document = {
  hidden: false,
  activeElement: null,
  body: bodyEl,
  documentElement: makeElement('html'),
  createElement: makeElement,
  createElementNS: (_ns, tag) => makeElement(tag),
  getElementById: (id) => docElementsById.get(id) || null,
  querySelector: (sel) => {
    if (sel.startsWith('#')) return docElementsById.get(sel.slice(1)) || null;
    return null;
  },
  querySelectorAll: () => [],
  addEventListener: () => {},
  removeEventListener: () => {}
};

// Trackable RAF queue for verifying zero zombie 120Hz RAF loops
let rafSeq = 1;
const activeRafCallbacks = new Map();
globalThis.requestAnimationFrame = (cb) => {
  const id = rafSeq++;
  const timer = setTimeout(() => {
    activeRafCallbacks.delete(id);
    cb(Date.now());
  }, 16);
  activeRafCallbacks.set(id, timer);
  return id;
};
globalThis.cancelAnimationFrame = (id) => {
  const timer = activeRafCallbacks.get(id);
  if (timer) clearTimeout(timer);
  activeRafCallbacks.delete(id);
};

import { HeadlessSandbox } from './headless-sandbox.js';
import { GamepadNavigation } from '../portal/components/GamepadNavigation.js';
import { TouchController } from '../portal/components/TouchController.js';
import { GamePlayerView } from '../portal/pages/GamePlayer.js';
import '../games/shared/nexora-touch.js';
import '../games/shared/nexora-juice.js';
import '../games/shared/nexora-sdk.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

console.log('====================================================');
console.log('   DOMAIN 27 VERIFICATION: GAMEPAD & MULTI-TOUCH    ');
console.log('====================================================\n');

let totalChecks = 0;
function check(desc, fn) {
  totalChecks++;
  try {
    fn();
    console.log(`  ✔ [PASS] ${desc}`);
  } catch (err) {
    console.error(`  ✖ [FAIL] ${desc}`);
    console.error(`     Error: ${err.message}`);
    process.exit(1);
  }
}

function withMockNavigator(navObj, fn) {
  const origNavDesc = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', {
    value: navObj,
    configurable: true,
    writable: true
  });
  try {
    return fn();
  } finally {
    if (origNavDesc) {
      Object.defineProperty(globalThis, 'navigator', origNavDesc);
    }
  }
}

// ── Test Group 1: GamepadNavigation Spatial Shell Engine & Zombie RAF Fix ─
console.log('▶ Test Group 1: GamepadNavigation Spatial Shell Engine');

check('GamepadNavigation uses 0.18 radial deadzone and kills zombie RAF on /game/* route transitions', () => {
  const mockRouter = { navigateTo: () => {}, localizePath: (p) => p };
  const nav = new GamepadNavigation(mockRouter);
  assert.strictEqual(nav.deadzone, 0.18, 'Deadzone lowered to 0.18');
  assert.strictEqual(nav.isActive, false);

  const mockPad = { axes: [0, 0, 0, 0], buttons: [] };
  withMockNavigator({ getGamepads: () => [mockPad] }, () => {
    window.location.pathname = '/';
    nav.init();
    assert.strictEqual(nav.isActive, true, 'Active on discovery route when gamepad connected');
    assert.ok(nav.rafId !== null, 'RAF scheduled on discovery route');

    // Navigate to /game/:id -> must immediately cancel RAF & stop
    window.location.pathname = '/game/neon-drift-3d';
    window.dispatchEvent(new CustomEvent('nexora:route', { detail: { path: '/game/neon-drift-3d' } }));
    assert.strictEqual(nav.isActive, false, 'Paused immediately on /game/* route');
    assert.strictEqual(nav.rafId, null, 'RAF handle cleared on /game/* route (zero 120Hz zombie loop)');
    assert.strictEqual(nav.currentFocusedElement, null, 'Detached focus reference cleared on route transition');

    // Attempt manual start/tick while on /game/* -> must refuse to schedule RAF
    nav.start();
    assert.strictEqual(nav.isActive, false, 'Refuses to start shell loop on /game/*');
    assert.strictEqual(nav.rafId, null, 'No RAF scheduled on /game/*');

    // Navigate back to / -> must resume automatically when gamepad is connected
    window.location.pathname = '/';
    window.dispatchEvent(new CustomEvent('nexora:route', { detail: { path: '/' } }));
    assert.strictEqual(nav.isActive, true, 'Resumes automatically on non-game discovery route');
    assert.ok(nav.rafId !== null, 'RAF resumed on discovery route');
  });

  nav.destroy();
});

check('GamepadNavigation radial stick threshold accepts diagonal deflections (0.14, 0.14) and rejects (0.10, 0.10)', () => {
  const nav = new GamepadNavigation({});
  let lastDir = null;
  nav.navigate = (dir) => { lastDir = dir; };

  // Diagonal deflection: hypot(0.14, 0.14) = 0.198 > 0.18 (axial > 0.18 would have missed both!)
  nav.lastNavTime = 0;
  nav._processGamepad({ axes: [0.14, 0.14], buttons: [] });
  assert.ok(lastDir !== null, 'Diagonal vector magnitude 0.198 > 0.18 triggers navigation');

  // Sub-deadzone deflection: hypot(0.10, 0.10) = 0.141 <= 0.18
  lastDir = null;
  nav.lastNavTime = 0;
  nav._heldDirection = null;
  nav._processGamepad({ axes: [0.10, 0.10], buttons: [] });
  assert.strictEqual(lastDir, null, 'Sub-deadzone vector magnitude 0.141 is ignored');

  nav.destroy();
});

check('GamepadNavigation W3C Spatial Navigation reaches wide headers, avoids diagonal grid jumps, and caches rects per navigate()', () => {
  let rectCalls = 0;
  const countRect = (rect) => () => { rectCalls++; return rect; };

  const wideHeader = makeElement('button');
  wideHeader.getBoundingClientRect = countRect({ left: 50, top: 20, right: 950, bottom: 70, width: 900, height: 50 });

  const cardRow1Col1 = makeElement('button');
  cardRow1Col1.getBoundingClientRect = countRect({ left: 50, top: 120, right: 250, bottom: 260, width: 200, height: 140 });

  const cardRow1Col2 = makeElement('button');
  cardRow1Col2.getBoundingClientRect = countRect({ left: 280, top: 120, right: 480, bottom: 260, width: 200, height: 140 });

  // Staggered card below Col1-Col2 gap that naive conic dot>0.35 used to jump to on RIGHT
  const cardRow2Col1 = makeElement('button');
  cardRow2Col1.getBoundingClientRect = countRect({ left: 190, top: 280, right: 390, bottom: 420, width: 200, height: 140 });

  const nav = new GamepadNavigation({});
  [wideHeader, cardRow1Col1, cardRow1Col2, cardRow2Col1].forEach(el => document.body.appendChild(el));
  const origQsa = document.querySelectorAll;
  document.querySelectorAll = (sel) => {
    if (sel.includes('a[data-link]')) return [wideHeader, cardRow1Col1, cardRow1Col2, cardRow2Col1];
    return [];
  };

  try {
    nav.setFocus(cardRow1Col1);
    rectCalls = 0;
    // Pressing UP from far-left card must reach wideHeader (center at x=500) via orthogonal overlap
    nav.navigate('up');
    assert.strictEqual(nav.currentFocusedElement, wideHeader, 'Wide header reached from far-left card via W3C overlap');
    assert.strictEqual(rectCalls, 4, 'getBoundingClientRect called only once per element per navigate() (no double reflow)');

    // Pressing RIGHT from cardRow1Col1 must select cardRow1Col2, never diagonal cardRow2Col1
    nav.setFocus(cardRow1Col1);
    nav.navigate('right');
    assert.strictEqual(nav.currentFocusedElement, cardRow1Col2, 'RIGHT stays in row rather than jumping diagonally');
  } finally {
    document.querySelectorAll = origQsa;
    [wideHeader, cardRow1Col1, cardRow1Col2, cardRow2Col1].forEach(el => document.body.removeChild(el));
    nav.destroy();
  }
});

check('GamepadNavigation restricts focus cleanly inside active modals (#nexora-consent-modal / #share-card-modal) and closes via B', () => {
  const bgCard = makeElement('button');
  bgCard.className = 'game-card';
  bgCard.getBoundingClientRect = () => ({ left: 10, top: 10, right: 110, bottom: 110, width: 100, height: 100 });

  const consentModal = makeElement('div');
  consentModal.id = 'nexora-consent-modal';
  consentModal.setAttribute('role', 'dialog');
  consentModal.setAttribute('aria-modal', 'true');
  consentModal.getBoundingClientRect = () => ({ left: 0, top: 0, right: 500, bottom: 400, width: 500, height: 400 });

  const modalCloseBtn = makeElement('button');
  modalCloseBtn.className = 'close-btn';
  modalCloseBtn.getBoundingClientRect = () => ({ left: 420, top: 20, right: 460, bottom: 60, width: 40, height: 40 });
  let modalClosed = false;
  modalCloseBtn.addEventListener('click', () => {
    modalClosed = true;
    consentModal.classList.add('hidden');
  });

  const modalAcceptBtn = makeElement('button');
  modalAcceptBtn.getBoundingClientRect = () => ({ left: 200, top: 300, right: 360, bottom: 340, width: 160, height: 40 });

  consentModal.appendChild(modalCloseBtn);
  consentModal.appendChild(modalAcceptBtn);
  consentModal.querySelector = (sel) => (sel.includes('.close-btn') ? modalCloseBtn : null);
  consentModal.querySelectorAll = () => [modalCloseBtn, modalAcceptBtn];

  const origQsa = document.querySelectorAll;
  document.querySelectorAll = (sel) => {
    if (sel.includes('#nexora-consent-modal')) return [consentModal];
    return [bgCard, modalCloseBtn, modalAcceptBtn];
  };

  const nav = new GamepadNavigation({});
  try {
    const focusables = nav.getFocusableElements();
    assert.strictEqual(focusables.includes(bgCard), false, 'Background card excluded while #nexora-consent-modal is open');
    assert.strictEqual(focusables.includes(modalAcceptBtn), true, 'Modal button is focusable');

    nav.handleBack();
    assert.strictEqual(modalClosed, true, 'Button B closes active modal');
  } finally {
    document.querySelectorAll = origQsa;
    nav.destroy();
  }
});

// ── Test Group 2: GamePlayer Radial Deadzone, Disconnect Reset, Haptic Proxy & Couch HUD ──
console.log('▶ Test Group 2: GamePlayer Radial Deadzone, Haptics & Couch HUD');

check('GamePlayer._applyRadialDeadzone scales continuously without cross-axis snapping or 0.18 step jump', () => {
  const gpView = new GamePlayerView({ id: 'synthwave-tennis' }, { navigateTo: () => {} });

  // Inside radial deadzone -> strictly zero
  const inside = gpView._applyRadialDeadzone(0.10, -0.10, 0.18);
  assert.strictEqual(inside.x, 0);
  assert.strictEqual(inside.y, 0);

  // Subtle steering bias near Y axis (x=0.14, y=-0.90) -> x MUST NOT be snapped to 0!
  const steer = gpView._applyRadialDeadzone(0.14, -0.90, 0.18);
  assert.ok(steer.x > 0.10 && steer.x < 0.16, `Diagonal x preserved smoothly (${steer.x})`);
  assert.ok(steer.y < -0.80, `Diagonal y preserved (${steer.y})`);

  // Just past deadzone (x=0.181, y=0) -> ramps smoothly from 0.0, never jumps to 0.181
  const edge = gpView._applyRadialDeadzone(0.181, 0, 0.18);
  assert.ok(edge.x > 0 && edge.x < 0.01, `Smooth ramp near threshold (${edge.x}), no discontinuous jump`);
});

check('GamePlayer renders --game-aspect and vibrate Permissions-Policy on iframe', async () => {
  const gpView = new GamePlayerView({ id: 'synthwave-tennis' }, { navigateTo: () => {} });
  const html = await gpView.render();
  assert.ok(html.includes('--game-aspect:'), 'render() sets --game-aspect custom property on #player-viewport-frame');
  assert.ok(/allow="[^"]*fullscreen[^"]*gamepad[^"]*autoplay[^"]*vibrate[^"]*"/.test(html), 'Iframe allow attribute includes fullscreen, gamepad, autoplay, vibrate');

  const playerSrc = fs.readFileSync(path.join(rootDir, 'portal/pages/GamePlayer.js'), 'utf8');
  assert.ok(playerSrc.includes("newIframe.setAttribute('allow', 'autoplay; fullscreen; gamepad; vibrate; focus-without-user-activation')"), 'reloadGame() preserves vibrate and gamepad in iframe allow attribute');
});

check('GamePlayer host haptic proxy validates sessionNonce and triggers DualSense trigger-rumble / dual-rumble / vibrate fallback', () => {
  const postedMessages = [];
  const mockIframe = makeElement('iframe');
  mockIframe.id = 'nexora-game-frame';
  const mockContentWindow = { postMessage: (msg) => postedMessages.push(msg) };
  mockIframe.contentWindow = mockContentWindow;

  const gpView = new GamePlayerView({ id: 'synthwave-tennis' }, { navigateTo: () => {} });
  gpView.iframeElement = mockIframe;

  let playedEffects = [];
  let vibratedMs = null;

  const mockPadTrigger = {
    vibrationActuator: {
      effects: ['dual-rumble', 'trigger-rumble'],
      playEffect: (type, opts) => {
        playedEffects.push({ type, opts });
        return Promise.resolve();
      }
    }
  };

  withMockNavigator({
    getGamepads: () => [mockPadTrigger],
    vibrate: (ms) => { vibratedMs = ms; }
  }, () => {
    // Reject forged/missing nonce
    gpView.handleSdkMessage({
      source: mockContentWindow,
      data: { type: 'NEXORA_TRIGGER_HAPTIC', payload: { duration: 140, weakMagnitude: 0.9, strongMagnitude: 0.9, triggerRumble: true }, nonce: 'forged-nonce' }
    });
    assert.strictEqual(playedEffects.length, 0, 'Rejects NEXORA_TRIGGER_HAPTIC with invalid nonce');

    // Accept valid sessionNonce
    gpView.handleSdkMessage({
      source: mockContentWindow,
      data: { type: 'NEXORA_TRIGGER_HAPTIC', payload: { duration: 140, weakMagnitude: 0.8, strongMagnitude: 0.9, triggerRumble: true }, nonce: gpView.sessionNonce }
    });
    assert.strictEqual(playedEffects.length, 1, 'Host haptic proxy invokes playEffect on valid nonce');
    assert.strictEqual(playedEffects[0].type, 'trigger-rumble', 'Uses Chrome 126+ trigger-rumble when supported');
  });

  // Fallback to navigator.vibrate when no gamepad actuator exists
  gpView._lastHapticTime = 0;
  withMockNavigator({
    getGamepads: () => [],
    vibrate: (ms) => { vibratedMs = ms; }
  }, () => {
    gpView.handleSdkMessage({
      source: mockContentWindow,
      data: { type: 'NEXORA_TRIGGER_HAPTIC', payload: { duration: 100, weakMagnitude: 0.6, strongMagnitude: 0.6 }, nonce: gpView.sessionNonce }
    });
    assert.ok(vibratedMs > 0, 'Falls back to host navigator.vibrate() when no controller actuator is present');
  });
});

check('GamePlayer zeroes disconnected gamepad state with sessionNonce and supports 10-foot Couch HUD navigation & home exit', () => {
  const posted = [];
  const mockIframe = makeElement('iframe');
  mockIframe.id = 'nexora-game-frame';
  mockIframe.contentWindow = { postMessage: (msg) => posted.push(msg) };

  const fsBtn = makeElement('button');
  fsBtn.id = 'ctrl-fs-btn';
  const muteBtn = makeElement('button');
  muteBtn.id = 'ctrl-mute-btn';
  const reloadBtn = makeElement('button');
  reloadBtn.id = 'ctrl-reload-btn';

  let navigatedPath = null;
  const mockRouter = {
    localizePath: (p) => p,
    navigateTo: (p) => { navigatedPath = p; }
  };

  const gpView = new GamePlayerView({ id: 'synthwave-tennis' }, mockRouter);
  gpView.iframeElement = mockIframe;
  gpView.lastGamepadStateHashes = ['active-hash', '', '', ''];

  // 1. Neutral disconnect reset with sessionNonce
  gpView._dispatchNeutralGamepadState(0, false);
  assert.strictEqual(posted.length, 1);
  assert.strictEqual(posted[0].type, 'NEXORA_GAMEPAD_INPUT');
  assert.strictEqual(posted[0].payload.connected, false);
  assert.strictEqual(posted[0].payload.x, 0);
  assert.strictEqual(posted[0].payload.triggerR, 0);
  assert.strictEqual(posted[0].nonce, gpView.sessionNonce, 'Neutral reset packet authenticated with sessionNonce');

  // 2. Couch HUD focus routing across host buttons & Home exit
  gpView._enterCouchHudMode();
  assert.strictEqual(gpView._gamepadHudActive, true, 'Couch HUD mode activates');
  assert.strictEqual(gpView._gamepadHudFocusedEl, fsBtn, 'First HUD target (#ctrl-fs-btn) focused');
  assert.ok(fsBtn.classList.contains('gamepad-focused'), 'HUD button highlighted with .gamepad-focused');

  gpView._navigateCouchHud(1);
  assert.strictEqual(gpView._gamepadHudFocusedEl, muteBtn, 'Moves focus to #ctrl-mute-btn');
  gpView._navigateCouchHud(1);
  assert.strictEqual(gpView._gamepadHudFocusedEl, reloadBtn, 'Moves focus to #ctrl-reload-btn');

  gpView._navigateHomeFromGamepad();
  assert.strictEqual(gpView._gamepadHudActive, false, 'Couch HUD mode cleaned up on exit');
  assert.strictEqual(navigatedPath, '/', 'Couch player exits cleanly to Home via router');
});

check('GamePlayer.js preserves hardware slot index and excludes volatile timestamp from stateHash', () => {
  const playerFile = fs.readFileSync(path.join(rootDir, 'portal/pages/GamePlayer.js'), 'utf8');
  assert.ok(playerFile.includes('lastGamepadStateHashes'), 'Tracks lastGamepadStateHashes');
  assert.ok(playerFile.includes('stateHash !== this.lastGamepadStateHashes[slot]'), 'Deduplicates on stateHash per hardware slot');
  const hashDefMatch = playerFile.match(/const stateHash = ([^;]+);/);
  assert.ok(hashDefMatch && !hashDefMatch[1].includes('performance.now()') && !hashDefMatch[1].includes('Date.now()'), 'stateHash excludes timestamps');
  assert.ok(playerFile.includes('for (let slot = 0; slot < Math.min(rawGamepads.length, 2); slot++)'), 'Preserves hardware slot index');
  assert.ok(playerFile.includes('playerIndex: slot'), 'Assigns playerIndex strictly from hardware slot');
});

// ── Test Group 3: TouchController Cross-Origin Safe Dispatch, Layout Cache & Voronoi Thumb-Roll ──
console.log('▶ Test Group 3: TouchController Cross-Origin Safety & Multi-Touch');

check('TouchController.dispatchDeepKey routes via authenticated NEXORA_SYNTHETIC_KEY postMessage on sandboxed iframes', () => {
  const posted = [];
  const sandboxedIframe = makeElement('iframe');
  sandboxedIframe.id = 'nexora-game-frame';
  sandboxedIframe.contentDocument = null; // Opaque origin under sandbox="allow-scripts allow-pointer-lock"
  sandboxedIframe.contentWindow = { postMessage: (msg) => posted.push(msg) };

  const tc = new TouchController({ getSessionNonce: () => 'nonce-xyz-123' });
  tc.dispatchDeepKey(' ', 'keydown');

  assert.strictEqual(posted.length, 1, 'dispatchDeepKey posts message instead of aborting on null contentDocument');
  assert.strictEqual(posted[0].type, 'NEXORA_SYNTHETIC_KEY');
  assert.strictEqual(posted[0].payload.key, ' ');
  assert.strictEqual(posted[0].payload.code, 'Space');
  assert.strictEqual(posted[0].payload.eventType, 'keydown');
  assert.strictEqual(posted[0].nonce, 'nonce-xyz-123', 'Includes dynamic sessionNonce');

  tc.destroy();
});

check('TouchController caches bounding rects on pointerdown and performs zero getBoundingClientRect() calls during pointermove', () => {
  const tc = new TouchController();
  const actionsZone = tc.element.querySelector('.tc-actions');
  const btnA = tc.element.querySelector('#tc-btn-a');
  const btnB = tc.element.querySelector('#tc-btn-b');

  let rectReads = 0;
  btnA.getBoundingClientRect = () => { rectReads++; return { left: 100, top: 100, right: 140, bottom: 140, width: 40, height: 40 }; };
  btnB.getBoundingClientRect = () => { rectReads++; return { left: 200, top: 100, right: 240, bottom: 140, width: 40, height: 40 }; };

  actionsZone.dispatchEvent({ type: 'pointerdown', pointerId: 1, clientX: 120, clientY: 120, cancelable: true, preventDefault: () => {} });
  const readsAfterDown = rectReads;
  assert.ok(readsAfterDown > 0, 'Caches rects on pointerdown');

  // Simulate 15 high-frequency pointermove events rolling across midpoint gap (170, 120) to Button B (220, 120)
  for (let x = 130; x <= 220; x += 6) {
    actionsZone.dispatchEvent({ type: 'pointermove', pointerId: 1, clientX: x, clientY: 120, cancelable: true, preventDefault: () => {} });
    // Pointer must remain latched onto either A or B across the inter-button gap (no null dropout!)
    assert.ok(tc.activeButtons.a || tc.activeButtons.b, `Smooth thumb-roll maintained active button at x=${x}`);
  }
  assert.strictEqual(rectReads, readsAfterDown, 'Zero getBoundingClientRect() calls during pointermove');
  assert.strictEqual(tc.activeButtons.b, true, 'Thumb-roll cleanly handed off to Button B');
  assert.strictEqual(tc.activeButtons.a, false, 'Button A released after rolling to Button B');

  actionsZone.dispatchEvent({ type: 'pointerup', pointerId: 1, cancelable: true, preventDefault: () => {} });
  tc.destroy();
});

check('TouchController isolates multi-touch pointers across Button A and Button B (DEF-27-02)', () => {
  const tc = new TouchController();
  const actionsZone = tc.element.querySelector('.tc-actions');

  actionsZone.dispatchEvent({ type: 'pointerdown', pointerId: 1, clientX: 120, clientY: 120, cancelable: true, preventDefault: () => {} });
  actionsZone.dispatchEvent({ type: 'pointerdown', pointerId: 2, clientX: 220, clientY: 120, cancelable: true, preventDefault: () => {} });
  assert.strictEqual(tc.activeButtons.a, true);
  assert.strictEqual(tc.activeButtons.b, true);

  actionsZone.dispatchEvent({ type: 'pointerup', pointerId: 2, cancelable: true, preventDefault: () => {} });
  assert.strictEqual(tc.activeButtons.a, true, 'Releasing pointer 2 preserves Button A');
  assert.strictEqual(tc.activeButtons.b, false);

  actionsZone.dispatchEvent({ type: 'pointerup', pointerId: 1, cancelable: true, preventDefault: () => {} });
  assert.strictEqual(tc.activeButtons.a, false);
  tc.destroy();
});

check('TouchController suppresses HUD over direct-touch games (DEF-05-01)', () => {
  const tc = new TouchController();
  tc.gameSupportsVirtualPad = false;
  tc.show();
  assert.ok(tc.element.classList.contains('hidden'));
  tc.gameSupportsVirtualPad = true;
  tc.show();
  assert.ok(!tc.element.classList.contains('hidden'));
  tc.destroy();
});

// ── Test Group 4: nexora-touch.js Compliance & Haptics / SDK Integration ─
console.log('▶ Test Group 4: nexora-touch.js Compliance & Haptics / SDK Integration');

check('nexora-touch.js has zero EventTarget.prototype monkey-patching, sets canvas touch-action: none, and skips HTML buttons/modals', () => {
  const touchSrc = fs.readFileSync(path.join(rootDir, 'games/shared/nexora-touch.js'), 'utf8');
  assert.ok(!touchSrc.includes('EventTarget.prototype.addEventListener'), 'Zero EventTarget.prototype monkey-patching (GEMINI.md Rule 7)');
  assert.ok(touchSrc.includes("touchAction = 'none'"), 'Applies CSS touch-action: none on canvas');
  assert.ok(touchSrc.includes('if (isInteractiveHtml(e.target))'), 'Uses isInteractiveHtml guard to avoid hijacking HTML buttons/modals');

  const canvas = makeElement('canvas');
  globalThis.NexoraTouch.attachCanvas(canvas);
  assert.strictEqual(canvas.style.touchAction, 'none');
  assert.strictEqual(canvas.style.userSelect, 'none');

  // Touching an HTML button must NOT trigger preventDefault or activate joystick
  let prevented = false;
  const htmlBtn = makeElement('button');
  window.dispatchEvent({
    type: 'touchstart',
    target: htmlBtn,
    cancelable: true,
    preventDefault: () => { prevented = true; },
    changedTouches: [{ identifier: 99, clientX: 50, clientY: 50 }]
  });
  assert.strictEqual(prevented, false, 'Touch on HTML button is never preventDefault-hijacked');
  assert.strictEqual(globalThis.NexoraTouch.active, false, 'Joystick does not steal HTML button touch');
});

check('NexoraJuice addTrauma triggers gamepad vibrationActuator and mobile vibration fallback', () => {
  let dualRumblePlayed = false;
  let rumbleParams = null;
  let mobileVibratePattern = null;

  const mockGamepad = {
    vibrationActuator: {
      playEffect: (type, params) => {
        if (type === 'dual-rumble') {
          dualRumblePlayed = true;
          rumbleParams = params;
        }
        return Promise.resolve();
      }
    }
  };

  withMockNavigator({
    getGamepads: () => [mockGamepad],
    vibrate: (pattern) => { mobileVibratePattern = pattern; }
  }, () => {
    const juice = new globalThis.NexoraJuiceEngine(100);
    juice.addTrauma(0.8);
    assert.strictEqual(dualRumblePlayed, true);
    assert.strictEqual(rumbleParams.duration, 120);
  });

  withMockNavigator({
    getGamepads: () => [],
    vibrate: (pattern) => { mobileVibratePattern = pattern; }
  }, () => {
    const juice = new globalThis.NexoraJuiceEngine(100);
    juice.addTrauma(0.5);
    assert.strictEqual(mobileVibratePattern, Math.round(0.5 * 80));
  });
});

check('NexoraSDK exposes triggerHaptic API, parses gamepad axes, and eliminates double window.dispatchEvent', () => {
  assert.strictEqual(typeof globalThis.NexoraSDK.triggerHaptic, 'function');
  globalThis.NexoraSDK._handleGamepadInput({
    playerIndex: 0,
    triggerL: 0.85,
    triggerR: 0.95,
    rx: 0.42,
    ry: -0.73,
    btnA: true,
    action: true
  });
  const state = globalThis.NexoraSDK.gamepadStates[0];
  assert.strictEqual(state.triggerL, 0.85);
  assert.strictEqual(state.triggerR, 0.95);
  assert.strictEqual(state.rightStickX, 0.42);
  assert.strictEqual(state.rightStickY, -0.73);

  const sdkFile = fs.readFileSync(path.join(rootDir, 'games/shared/nexora-sdk.js'), 'utf8');
  assert.ok(!sdkFile.includes('if (target !== window) {\n              window.dispatchEvent(evt);\n            }'), 'No duplicate window.dispatchEvent');
});

check('HeadlessSandbox includes getGamepads, addMockGamepad, and vibrationActuator mocks', async () => {
  const sandbox = new HeadlessSandbox();
  sandbox.createContext();
  const ctx = sandbox.context;
  const mockPad = sandbox.addMockGamepad({ id: 'DualSense Wireless Controller' });
  assert.strictEqual(ctx.navigator.getGamepads()[0].id, 'DualSense Wireless Controller');
  await mockPad.vibrationActuator.playEffect('dual-rumble', { duration: 120, weakMagnitude: 0.5, strongMagnitude: 0.8 });
  assert.strictEqual(sandbox.hapticVibrations.length, 1);
  sandbox.destroy();
});

console.log('\n====================================================');
console.log(`TOTAL DOMAIN 27 CHECKS PASSED: ${totalChecks}/${totalChecks}`);
console.log('All Domain 27 Gamepad, Haptics & Multi-Touch Checks Verified!');
console.log('====================================================\n');
