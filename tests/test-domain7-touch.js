/**
 * Behavioral & Runtime Verification Test Suite for Domain 7: Mobile Touch Ergonomics & Virtual Controls
 * Verifies real CSS rule declarations, real NexoraTouchController execution,
 * and live HeadlessSandbox execution of Quantum Flapper & Cyber Runner (DEF-07-05 through DEF-07-09).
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

// 6. DEF-07-07: CSS parser + live HeadlessSandbox execution of cyber-drifter-2099
await test('DEF-07-07: cyber-drifter-2099 enforces canvas-only touch-action, pan-y modal scrolling, and unified pointerdown steering', () => {
  const html = fs.readFileSync(path.join(rootDir, 'games/active/cyber-drifter-2099/index.html'), 'utf8');
  const styleBlocks = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map(m => m[1]).join('\n');
  const rules = parseCssRules(styleBlocks);

  const canvasProps = getComputedRuleProps(rules, '#gameCanvas');
  const fallbackCanvasProps = getComputedRuleProps(rules, 'canvas');
  const cardProps = getComputedRuleProps(rules, '.glass-card');
  const bodyProps = getComputedRuleProps(rules, 'body');

  assert.strictEqual(canvasProps['touch-action'] || fallbackCanvasProps['touch-action'], 'none',
    'cyber-drifter-2099 must set touch-action: none on #gameCanvas / canvas');
  assert((canvasProps['user-select'] || fallbackCanvasProps['user-select']) === 'none',
    'cyber-drifter-2099 must set user-select: none on canvas');
  assert((cardProps['touch-action'] || '').includes('pan-y'),
    `cyber-drifter-2099 .glass-card must allow vertical scrolling (pan-y), got "${cardProps['touch-action']}"`);
  assert.notStrictEqual(bodyProps['touch-action'], 'none',
    'cyber-drifter-2099 must NOT apply touch-action: none globally to body');

  // Execute game scripts in HeadlessSandbox
  const sandbox = new HeadlessSandbox({ html, width: 390, height: 844 });
  const win = sandbox.createContext();
  enablePerElementEventDispatch(sandbox);

  try {
    const scripts = extractScriptsWithSources(html, path.join(rootDir, 'games/active/cyber-drifter-2099'));
    for (const s of scripts) {
      if (s.src === null) {
        const probe = '\n;window.__qaProbe = () => ({ gameState, input: { ...input } });';
        vm.runInContext(s.code + probe, win, { filename: 'cyber-drifter-2099-inline.js' });
      } else {
        vm.runInContext(s.code, win, { filename: s.filename });
      }
    }

    const startBtn = win.document.getElementById('startBtn');
    const btnLeft = win.document.getElementById('btn-left');
    const btnDrift = win.document.getElementById('btn-drift');
    assert(startBtn && btnLeft && btnDrift, 'cyber-drifter-2099 must provide startBtn, btn-left, and btn-drift');

    startBtn.click();
    assert.strictEqual(win.__qaProbe().gameState, 'PLAYING');

    let leftPrevented = false;
    btnLeft.dispatchEvent({
      type: 'pointerdown',
      bubbles: false,
      cancelable: true,
      preventDefault() { leftPrevented = true; }
    });
    assert.strictEqual(leftPrevented, true, 'btn-left pointerdown must call preventDefault()');
    assert.strictEqual(win.__qaProbe().input.left, true, 'btn-left pointerdown must engage left steering');
    btnLeft.dispatchEvent({ type: 'pointerup', bubbles: false });
    assert.strictEqual(win.__qaProbe().input.left, false, 'btn-left pointerup must release left steering');

    let driftPrevented = false;
    btnDrift.dispatchEvent({
      type: 'pointerdown',
      bubbles: false,
      cancelable: true,
      preventDefault() { driftPrevented = true; }
    });
    assert.strictEqual(driftPrevented, true, 'btn-drift pointerdown must call preventDefault()');
    assert.strictEqual(win.__qaProbe().input.drift, true, 'btn-drift pointerdown must engage drift');
    btnDrift.dispatchEvent({ type: 'pointercancel', bubbles: false });
    assert.strictEqual(win.__qaProbe().input.drift, false, 'btn-drift pointercancel must release drift');
  } finally {
    sandbox.destroy();
  }
});

// 7. DEF-07-08 & DEF-07-09: Live HeadlessSandbox execution of neon-knight mobile touch controls
await test('DEF-07-08 & DEF-07-09: neon-knight mobile touch buttons handle directional press/release and jump action cleanly', () => {
  const html = fs.readFileSync(path.join(rootDir, 'games/active/neon-knight/index.html'), 'utf8');
  const sandbox = new HeadlessSandbox({ html, width: 390, height: 844 });
  const win = sandbox.createContext();
  enablePerElementEventDispatch(sandbox);

  try {
    const scripts = extractScriptsWithSources(html, path.join(rootDir, 'games/active/neon-knight'));
    for (const s of scripts) {
      if (s.src === null) {
        const probe = '\n;window.__qaProbe = () => ({ gameState, tLeft, tRight, playerVy: player.vy, jumpsRemaining: player.jumpsRemaining });\n';
        const instrumented = /\}\)\(\);\s*$/.test(s.code)
          ? s.code.replace(/\}\)\(\);\s*$/, `${probe}})();`)
          : (s.code + probe);
        vm.runInContext(instrumented, win, { filename: 'neon-knight-inline.js' });
      } else {
        vm.runInContext(s.code, win, { filename: s.filename });
      }
    }

    win.knightGame.startQuest();
    assert.strictEqual(win.__qaProbe().gameState, 'PLAYING');

    const mbL = win.document.getElementById('mbL');
    const mbR = win.document.getElementById('mbR');
    const mbJump = win.document.getElementById('mbJump');
    assert(mbL && mbR && mbJump, 'neon-knight must provide mbL, mbR, and mbJump mobile controls');

    let leftPrevented = false;
    mbL.dispatchEvent({
      type: 'touchstart',
      bubbles: false,
      cancelable: true,
      preventDefault() { leftPrevented = true; }
    });
    assert.strictEqual(leftPrevented, true, 'mbL touchstart must call preventDefault()');
    assert.strictEqual(win.__qaProbe().tLeft, true, 'mbL touchstart must set tLeft=true');

    let leftEndPrevented = false;
    mbL.dispatchEvent({
      type: 'touchend',
      bubbles: false,
      cancelable: true,
      preventDefault() { leftEndPrevented = true; }
    });
    assert.strictEqual(leftEndPrevented, true, 'mbL touchend must call preventDefault()');
    assert.strictEqual(win.__qaProbe().tLeft, false, 'mbL touchend must reset tLeft=false');

    let jumpPrevented = false;
    mbJump.dispatchEvent({
      type: 'touchstart',
      bubbles: false,
      cancelable: true,
      preventDefault() { jumpPrevented = true; }
    });
    assert.strictEqual(jumpPrevented, true, 'mbJump touchstart must call preventDefault()');
    assert(win.__qaProbe().playerVy < 0, `mbJump touchstart must apply upward jump velocity (got vy=${win.__qaProbe().playerVy})`);
  } finally {
    sandbox.destroy();
  }
});

console.log(`\n====================================================`);
console.log(`   ALL ${passCount} DOMAIN 7 TESTS PASSED WITH 100% SUCCESS!   `);
console.log(`====================================================\n`);
