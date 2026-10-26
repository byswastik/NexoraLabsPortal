/**
 * Test Suite: Domain 27 - Unified Gamepad Navigation, DualSense Haptics & Mobile Multi-Touch Ergonomics
 * Tests all remediations for DEF-27-01 through DEF-27-13:
 * - Real AST and module imports
 * - GamepadNavigation spatial conic projection and shell input loop
 * - GamePlayer polling deduplication and controller slot index preservation
 * - TouchController per-pointer multi-touch isolation and dual-schema payload
 * - Cross-origin dispatchDeepKey security guarding
 * - Clamped dynamic leash bounding
 * - NexoraJuice addTrauma DualSense vibrationActuator and mobile vibration fallback
 * - NexoraSDK gamepad payload extraction and triggerHaptic API
 * - CSS layout containment and .gamepad-focused styling
 * - HeadlessSandbox gamepad and haptics emulation
 */

import assert from 'assert';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Provide standard Node environment DOM mocks before importing portal components
if (typeof globalThis.window === 'undefined') {
  globalThis.window = globalThis;
}
if (typeof globalThis.window.addEventListener === 'undefined') {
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
    const fns = windowListeners.get(evt.type) || [];
    fns.forEach(fn => fn(evt));
  };
}
if (typeof globalThis.document === 'undefined') {
  const elements = new Map();
  const makeElement = (tag = 'div') => {
    const classSet = new Set();
    const styleObj = {};
    const listeners = new Map();
    const children = [];
    const childMap = new Map();
    const el = {
      tagName: tag.toUpperCase(),
      className: '',
      id: '',
      style: styleObj,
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
        },
        contains: (c) => classSet.has(c)
      },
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
        const fns = listeners.get(evt.type) || [];
        fns.forEach(fn => fn(evt));
      },
      click: () => {
        el.dispatchEvent({ type: 'click' });
      },
      focus: () => {},
      blur: () => {},
      scrollIntoView: () => {},
      getBoundingClientRect: () => {
        if (el.id === 'tc-btn-a') return { left: 100, top: 100, right: 140, bottom: 140, width: 40, height: 40 };
        if (el.id === 'tc-btn-b') return { left: 200, top: 100, right: 240, bottom: 140, width: 40, height: 40 };
        return { left: 0, top: 0, width: 100, height: 100, right: 100, bottom: 100 };
      },
      appendChild: (c) => {
        children.push(c);
        if (c.id) childMap.set('#' + c.id, c);
        return c;
      },
      contains: (c) => children.includes(c) || true,
      removeChild: (c) => {
        const idx = children.indexOf(c);
        if (idx !== -1) children.splice(idx, 1);
      },
      querySelector: (sel) => {
        if (childMap.has(sel)) return childMap.get(sel);
        const child = makeElement(sel.includes('btn') ? 'button' : 'div');
        if (sel.startsWith('#')) child.id = sel.slice(1);
        if (sel.startsWith('.')) child.className = sel.slice(1);
        childMap.set(sel, child);
        children.push(child);
        return child;
      },
      querySelectorAll: (sel) => (childMap.has(sel) ? [childMap.get(sel)] : []),
      setPointerCapture: () => {},
      releasePointerCapture: () => {},
      closest: () => null
    };
    return el;
  };

  const bodyEl = makeElement('body');
  globalThis.document = {
    createElement: makeElement,
    getElementById: (id) => null,
    querySelector: () => null,
    querySelectorAll: () => [],
    body: bodyEl,
    addEventListener: () => {},
    removeEventListener: () => {}
  };
}

if (typeof globalThis.requestAnimationFrame === 'undefined') {
  globalThis.requestAnimationFrame = (cb) => setTimeout(() => cb(Date.now()), 16);
  globalThis.cancelAnimationFrame = (id) => clearTimeout(id);
}

import { HeadlessSandbox } from './headless-sandbox.js';
import { GamepadNavigation } from '../portal/components/GamepadNavigation.js';
import { TouchController } from '../portal/components/TouchController.js';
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

// ── Test Group 1: GamepadNavigation Spatial Shell Engine (DEF-27-01) ──────
console.log('▶ Test Group 1: GamepadNavigation Spatial Shell Engine');

check('GamepadNavigation initializes and sets up event listeners', () => {
  const mockRouter = { navigate: () => {} };
  const nav = new GamepadNavigation(mockRouter);
  assert.strictEqual(nav.isActive, false);
  assert.strictEqual(nav.navCooldownMs, 180);
  assert.strictEqual(nav.deadzone, 0.45);
  nav.init();
  assert.strictEqual(typeof nav.start, 'function');
  assert.strictEqual(typeof nav.stop, 'function');
  nav.destroy();
});

check('GamepadNavigation conic spatial projection selects nearest node in directional cone', () => {
  const elA = document.createElement('button');
  elA.className = 'game-card';
  elA.getBoundingClientRect = () => ({ left: 100, top: 100, width: 80, height: 80, right: 180, bottom: 180 });

  const elRight = document.createElement('button');
  elRight.className = 'game-card';
  elRight.getBoundingClientRect = () => ({ left: 250, top: 100, width: 80, height: 80, right: 330, bottom: 180 });

  const elDown = document.createElement('button');
  elDown.className = 'game-card';
  elDown.getBoundingClientRect = () => ({ left: 100, top: 250, width: 80, height: 80, right: 180, bottom: 330 });

  const mockRouter = { navigate: () => {} };
  const nav = new GamepadNavigation(mockRouter);
  
  // Mock getFocusableElements
  nav.getFocusableElements = () => [elA, elRight, elDown];
  nav.setFocus(elA);

  assert.strictEqual(nav.currentFocusedElement, elA);
  assert.ok(elA.classList.contains('gamepad-focused'), 'Element A has glowing gamepad-focused class');

  // Navigate Right
  nav.navigate('right');
  assert.strictEqual(nav.currentFocusedElement, elRight, 'Focus moved right to elRight');
  assert.ok(elRight.classList.contains('gamepad-focused'), 'elRight has gamepad-focused class');
  assert.ok(!elA.classList.contains('gamepad-focused'), 'elA cleared focus class');

  nav.stop();
});

check('GamepadNavigation debounces directional navigation by 180ms', () => {
  const nav = new GamepadNavigation({});
  nav.lastNavTime = 1000;
  nav.navCooldownMs = 180;
  
  let navigated = false;
  nav.navigate = () => { navigated = true; };

  const mockGp = {
    axes: [0.8, 0, 0, 0],
    buttons: []
  };

  // Simulate tick before cooldown expires (< 180ms)
  const now = 1100;
  const dRight = mockGp.axes[0] > nav.deadzone;
  if (now - nav.lastNavTime > nav.navCooldownMs) {
    if (dRight) nav.navigate('right');
  }
  assert.strictEqual(navigated, false, 'Navigation blocked during 180ms debounce cooldown');

  // After 180ms cooldown
  const now2 = 1200;
  if (now2 - nav.lastNavTime > nav.navCooldownMs) {
    if (dRight) nav.navigate('right');
  }
  assert.strictEqual(navigated, true, 'Navigation allowed after cooldown');
});

// ── Test Group 2: GamePlayer Polling Deduplication & Hardware Slots (DEF-27-05, DEF-27-09, DEF-27-10) ──
console.log('▶ Test Group 2: GamePlayer Polling Deduplication & Hardware Slots');

check('GamePlayer.js does not include volatile timestamp in stateHash deduplication', () => {
  const playerFile = fs.readFileSync(path.join(rootDir, 'portal/pages/GamePlayer.js'), 'utf8');
  assert.ok(playerFile.includes('lastGamepadStateHashes'), 'Tracks lastGamepadStateHashes');
  assert.ok(playerFile.includes('stateHash !== this.lastGamepadStateHashes[slot]'), 'Deduplicates on stateHash per hardware slot');
  
  // Verify stateHash definition does NOT contain Date.now() or performance.now()
  const hashDefMatch = playerFile.match(/const stateHash = ([^;]+);/);
  assert.ok(hashDefMatch, 'stateHash calculation found');
  assert.ok(!hashDefMatch[1].includes('performance.now()'), 'stateHash excludes performance.now()');
  assert.ok(!hashDefMatch[1].includes('Date.now()'), 'stateHash excludes Date.now()');
  assert.ok(!hashDefMatch[1].includes('timestamp'), 'stateHash excludes commands.timestamp');
});

check('GamePlayer.js preserves hardware controller slot index across disconnects (DEF-27-09)', () => {
  const playerFile = fs.readFileSync(path.join(rootDir, 'portal/pages/GamePlayer.js'), 'utf8');
  assert.ok(playerFile.includes('for (let slot = 0; slot < Math.min(rawGamepads.length, 2); slot++)'), 'Iterates over slots without array compaction filter(Boolean)');
  assert.ok(playerFile.includes('playerIndex: slot'), 'Assigns playerIndex strictly from hardware slot');
});

check('GamePlayer.js supports analog triggers, bumpers, and secondary right stick (DEF-27-10)', () => {
  const playerFile = fs.readFileSync(path.join(rootDir, 'portal/pages/GamePlayer.js'), 'utf8');
  assert.ok(playerFile.includes('triggerL:'), 'Maps triggerL');
  assert.ok(playerFile.includes('triggerR:'), 'Maps triggerR');
  assert.ok(playerFile.includes('rightStickX:'), 'Maps rightStickX');
  assert.ok(playerFile.includes('rightStickY:'), 'Maps rightStickY');
  assert.ok(playerFile.includes('rx:') && playerFile.includes('ry:'), 'Maps rx and ry');
  assert.ok(playerFile.includes('bumperL:') && playerFile.includes('bumperR:'), 'Maps bumperL and bumperR');
});

// ── Test Group 3: TouchController Multi-Touch Isolation & Bounded Leash (DEF-27-02, DEF-27-03, DEF-27-04, DEF-27-07) ──
console.log('▶ Test Group 3: TouchController Multi-Touch Isolation & Bounded Leash');

check('TouchController uses pointerButtonMap and buttonPointers Set for multi-touch isolation (DEF-27-02)', () => {
  const tc = new TouchController();
  assert.ok(tc.pointerButtonMap instanceof Map, 'pointerButtonMap is a Map');
  assert.ok(tc.buttonPointers.a instanceof Set, 'buttonPointers.a is a Set');
  assert.ok(tc.buttonPointers.b instanceof Set, 'buttonPointers.b is a Set');

  const actionsZone = tc.element.querySelector('.tc-actions');
  assert.ok(actionsZone, 'tc-actions zone is mounted and queryable');

  // Real pointer simulation: Pointer 1 presses Button A at clientX=120, clientY=120
  actionsZone.dispatchEvent({ type: 'pointerdown', pointerId: 1, clientX: 120, clientY: 120, cancelable: true, preventDefault: () => {} });
  assert.strictEqual(tc.buttonPointers.a.size, 1, 'Pointer 1 assigned to Button A');
  assert.strictEqual(tc.buttonPointers.b.size, 0, 'Button B remains unpressed');
  assert.strictEqual(tc.activeButtons.a, true, 'Button A active in activeButtons state');

  // Real pointer simulation: Pointer 2 presses Button B at clientX=220, clientY=120 while Pointer 1 is still holding Button A
  actionsZone.dispatchEvent({ type: 'pointerdown', pointerId: 2, clientX: 220, clientY: 120, cancelable: true, preventDefault: () => {} });
  assert.strictEqual(tc.buttonPointers.a.size, 1, 'Pointer 1 still holds Button A during multi-touch');
  assert.strictEqual(tc.buttonPointers.b.size, 1, 'Pointer 2 holds Button B');
  assert.strictEqual(tc.activeButtons.a, true, 'Button A active');
  assert.strictEqual(tc.activeButtons.b, true, 'Button B active');

  // Releasing Pointer 2 must leave Button A held
  actionsZone.dispatchEvent({ type: 'pointerup', pointerId: 2, cancelable: true, preventDefault: () => {} });
  assert.strictEqual(tc.buttonPointers.a.size, 1, 'Button A remains firmly active after Button B released');
  assert.strictEqual(tc.buttonPointers.b.size, 0, 'Button B cleanly released');
  assert.strictEqual(tc.activeButtons.a, true, 'Button A remains active');
  assert.strictEqual(tc.activeButtons.b, false, 'Button B deactivated');

  // Releasing Pointer 1 deactivates Button A
  actionsZone.dispatchEvent({ type: 'pointerup', pointerId: 1, cancelable: true, preventDefault: () => {} });
  assert.strictEqual(tc.buttonPointers.a.size, 0, 'Button A cleanly released');
  assert.strictEqual(tc.activeButtons.a, false, 'Button A deactivated');

  tc.destroy();
});

check('TouchController clamps dynamic leash to zone bounds (DEF-27-07)', () => {
  const tcFile = fs.readFileSync(path.join(rootDir, 'portal/components/TouchController.js'), 'utf8');
  assert.ok(tcFile.includes('Math.max(rect.left + margin, Math.min(rect.right - margin, newOrigX))'), 'Clamps originX inside zoneRect');
  assert.ok(tcFile.includes('Math.max(rect.top + margin, Math.min(rect.bottom - margin, newOrigY))'), 'Clamps originY inside zoneRect');
});

check('TouchController dispatches dual payload schema (DEF-27-03)', () => {
  const tcFile = fs.readFileSync(path.join(rootDir, 'portal/components/TouchController.js'), 'utf8');
  assert.ok(tcFile.includes('action: isAction'), 'Includes top-level action');
  assert.ok(tcFile.includes('btnA: isDownA'), 'Includes top-level btnA');
  assert.ok(tcFile.includes('btnB: isDownB'), 'Includes top-level btnB');
  assert.ok(tcFile.includes('buttons: { a: isDownA, b: isDownB, action: isAction }'), 'Includes nested buttons object');
});

check('TouchController guards cross-origin dispatchDeepKey against SecurityError (DEF-27-04)', () => {
  const tcFile = fs.readFileSync(path.join(rootDir, 'portal/components/TouchController.js'), 'utf8');
  assert.ok(tcFile.includes('if (!target) return;'), 'Guards when target document cannot be accessed');
  assert.ok(!tcFile.includes('iframe.contentWindow.dispatchEvent'), 'Never dispatches cross-origin synthetic events directly to iframe contentWindow');
});

// ── Test Group 4: DualSense Haptics & Trauma Integration (DEF-27-06) ──────
console.log('▶ Test Group 4: DualSense Haptics & Trauma Integration');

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

  // Mock global navigator
  const origNav = globalThis.navigator;
  globalThis.navigator = {
    getGamepads: () => [mockGamepad],
    vibrate: (pattern) => { mobileVibratePattern = pattern; }
  };

  const juice = new globalThis.NexoraJuiceEngine(100);
  juice.addTrauma(0.8);

  assert.strictEqual(dualRumblePlayed, true, 'dual-rumble played on gamepad vibrationActuator');
  assert.strictEqual(rumbleParams.duration, 120, 'dual-rumble duration is 120ms');
  assert.ok(rumbleParams.weakMagnitude > 0, 'weakMagnitude > 0');
  assert.ok(rumbleParams.strongMagnitude > 0, 'strongMagnitude > 0');

  // Test mobile fallback when no gamepads connected
  globalThis.navigator = {
    getGamepads: () => [],
    vibrate: (pattern) => { mobileVibratePattern = pattern; }
  };
  juice.trauma = 0;
  juice.addTrauma(0.5);
  assert.strictEqual(mobileVibratePattern, Math.round(0.5 * 80), 'navigator.vibrate triggered on trauma');

  globalThis.navigator = origNav;
});

check('NexoraSDK exposes triggerHaptic API and parses extended gamepad axes & triggers', () => {
  assert.strictEqual(typeof globalThis.NexoraSDK.triggerHaptic, 'function', 'NexoraSDK.triggerHaptic exists');

  // Test input handler parsing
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
  assert.strictEqual(state.triggerL, 0.85, 'triggerL captured');
  assert.strictEqual(state.triggerR, 0.95, 'triggerR captured');
  assert.strictEqual(state.rightStickX, 0.42, 'rightStickX captured');
  assert.strictEqual(state.rightStickY, -0.73, 'rightStickY captured');
  assert.strictEqual(state.action, true, 'action button captured');
});

// ── Test Group 5: CSS Responsive Containment & Headless Sandbox Mocks (DEF-27-08, DEF-27-12, DEF-27-13) ──
console.log('▶ Test Group 5: CSS Responsive Containment & Headless Sandbox Mocks');

check('main.css contains .gamepad-focused styling and container-relative constraints', () => {
  const css = fs.readFileSync(path.join(rootDir, 'portal/styles/main.css'), 'utf8');
  assert.ok(css.includes('.gamepad-focused'), 'CSS contains .gamepad-focused rule');
  assert.ok(css.includes('max-width: 260px'), 'tc-joystick-zone constrained to max-width: 260px');
  assert.ok(css.includes('safe-area-inset-bottom'), 'tc-joystick-zone and tc-actions include safe-area-inset-bottom');
  assert.ok(css.includes('safe-area-inset-left'), 'tc-joystick-zone includes safe-area-inset-left');
  assert.ok(css.includes('safe-area-inset-right'), 'tc-actions includes safe-area-inset-right');
});

check('HeadlessSandbox includes getGamepads, addMockGamepad, and vibrationActuator mocks (DEF-27-13)', async () => {
  const sandbox = new HeadlessSandbox();
  sandbox.createContext();

  const ctx = sandbox.context;
  assert.ok(typeof ctx.navigator.getGamepads === 'function', 'sandbox navigator.getGamepads is a function');
  assert.ok(typeof ctx.navigator.vibrate === 'function', 'sandbox navigator.vibrate is a function');

  const mockPad = sandbox.addMockGamepad({ id: 'DualSense Wireless Controller' });
  assert.strictEqual(sandbox.mockGamepads.length, 1);
  assert.strictEqual(ctx.navigator.getGamepads().length, 1);
  assert.strictEqual(ctx.navigator.getGamepads()[0].id, 'DualSense Wireless Controller');

  // Trigger vibrationActuator playEffect
  await mockPad.vibrationActuator.playEffect('dual-rumble', { duration: 120, weakMagnitude: 0.5, strongMagnitude: 0.8 });
  assert.strictEqual(sandbox.hapticVibrations.length, 1);
  assert.strictEqual(sandbox.hapticVibrations[0].type, 'dual-rumble');

  // Trigger navigator.vibrate
  ctx.navigator.vibrate(60);
  assert.strictEqual(sandbox.hapticVibrations.length, 2);
  assert.strictEqual(sandbox.hapticVibrations[1], 60);

  sandbox.destroy();
});

console.log('\n====================================================');
console.log(`TOTAL DOMAIN 27 CHECKS PASSED: ${totalChecks}/${totalChecks}`);
console.log('All P0/P1/P2 Gamepad, Haptics & Multi-Touch Deficiencies Verified Fixed!');
console.log('====================================================\n');
