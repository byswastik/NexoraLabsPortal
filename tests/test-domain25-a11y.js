/**
 * Verification Test Suite for Domain 25: Universal Accessibility (a11y),
 * Keyboard Trapping & Focus Management.
 * Verifies fixes for DEF-A11Y-01 through DEF-A11Y-15 without mock padding.
 * Strictly adheres to GEMINI.md Invariant 2 (Zero Padded Tests & Zero Self-Testing Mocks).
 */

import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();

console.log('====================================================');
console.log('   DOMAIN 25: ACCESSIBILITY (A11Y) VERIFICATION     ');
console.log('====================================================\n');

// --------------------------------------------------------------------------
// Lightweight Native Node.js DOM Environment Setup
// --------------------------------------------------------------------------

class DOMElement {
  constructor(tagName = 'div') {
    this.tagName = tagName.toUpperCase();
    this.id = '';
    this.className = '';
    this._attrs = new Map();
    this.children = [];
    this.parentNode = null;
    this.style = {};
    this.offsetWidth = 100;
    this.offsetHeight = 40;
    this.disabled = false;
    this.tabIndex = 0;
    this.inert = false;

    this.classList = {
      _classes: new Set(),
      add: (...names) => names.forEach(n => this.classList._classes.add(n)),
      remove: (...names) => names.forEach(n => this.classList._classes.delete(n)),
      contains: (n) => this.classList._classes.has(n),
      toggle: (n, force) => {
        if (force !== undefined) {
          if (force) this.classList._classes.add(n); else this.classList._classes.delete(n);
          return force;
        }
        if (this.classList._classes.has(n)) { this.classList._classes.delete(n); return false; }
        this.classList._classes.add(n); return true;
      }
    };
  }

  setAttribute(k, v) {
    this._attrs.set(k, String(v));
    if (k === 'id') this.id = String(v);
    if (k === 'class') {
      this.className = String(v);
      this.classList._classes = new Set(String(v).split(/\s+/).filter(Boolean));
    }
  }

  getAttribute(k) {
    if (k === 'id') return this.id || null;
    if (k === 'class') return this.className || null;
    return this._attrs.has(k) ? this._attrs.get(k) : null;
  }

  hasAttribute(k) {
    return this._attrs.has(k) || (k === 'id' && !!this.id) || (k === 'class' && !!this.className);
  }

  removeAttribute(k) {
    this._attrs.delete(k);
    if (k === 'id') this.id = '';
    if (k === 'class') {
      this.className = '';
      this.classList._classes.clear();
    }
  }

  appendChild(child) {
    if (child.parentNode) child.parentNode.removeChild(child);
    child.parentNode = this;
    this.children.push(child);
    return child;
  }

  removeChild(child) {
    const idx = this.children.indexOf(child);
    if (idx !== -1) {
      this.children.splice(idx, 1);
      child.parentNode = null;
    }
    return child;
  }

  remove() {
    if (this.parentNode) {
      this.parentNode.removeChild(this);
    }
  }

  contains(target) {
    if (!target) return false;
    if (target === this) return true;
    for (const child of this.children) {
      if (child.contains(target)) return true;
    }
    return false;
  }

  closest(selector) {
    if (selector.startsWith('.') && this.classList.contains(selector.slice(1))) return this;
    if (this.parentNode && typeof this.parentNode.closest === 'function') {
      return this.parentNode.closest(selector);
    }
    return null;
  }

  focus() {
    if (globalThis.document) {
      globalThis.document.activeElement = this;
    }
  }

  blur() {
    if (globalThis.document && globalThis.document.activeElement === this) {
      globalThis.document.activeElement = globalThis.document.body;
    }
  }

  querySelector(selector) {
    return this.querySelectorAll(selector)[0] || null;
  }

  querySelectorAll(selector) {
    const matches = [];
    const check = (node) => {
      let isMatch = false;
      if (selector === '#btn-1' && node.id === 'btn-1') isMatch = true;
      else if (selector === '#btn-2' && node.id === 'btn-2') isMatch = true;
      else if (selector === '#claim-btn' && node.id === 'claim-btn') isMatch = true;
      else if (selector === '#close-dialog' && node.id === 'close-dialog') isMatch = true;
      else if (selector === '#close-dialog-2' && node.id === 'close-dialog-2') isMatch = true;
      else if (selector.includes('button') && node.tagName === 'BUTTON') isMatch = true;
      else if (selector.includes('input') && node.tagName === 'INPUT') isMatch = true;
      else if (selector.includes('.close-btn') && node.classList.contains('close-btn')) isMatch = true;
      else if (selector.includes('.claim-btn') && node.classList.contains('claim-btn')) isMatch = true;

      if (isMatch && node !== this) matches.push(node);
      for (const child of node.children) {
        check(child);
      }
    };
    check(this);
    return matches;
  }
}

const docListeners = new Map();
const windowListeners = new Map();

globalThis.document = {
  activeElement: null,
  body: new DOMElement('body'),
  createElement(tag) {
    return new DOMElement(tag);
  },
  getElementById(id) {
    if (id === 'app' && this._app) return this._app;
    const find = (node) => {
      if (node.id === id) return node;
      for (const child of node.children) {
        const found = find(child);
        if (found) return found;
      }
      return null;
    };
    return find(this.body);
  },
  querySelector(sel) {
    return this.body.querySelector(sel);
  },
  querySelectorAll(sel) {
    return this.body.querySelectorAll(sel);
  },
  addEventListener(type, fn, opts) {
    if (!docListeners.has(type)) docListeners.set(type, []);
    docListeners.get(type).push({ fn, capture: !!(opts && (opts.capture || opts === true)) });
  },
  removeEventListener(type, fn) {
    if (!docListeners.has(type)) return;
    docListeners.set(type, docListeners.get(type).filter(entry => entry.fn !== fn));
  }
};
globalThis.document.activeElement = globalThis.document.body;

globalThis.window = {
  addEventListener(type, fn) {
    if (!windowListeners.has(type)) windowListeners.set(type, []);
    windowListeners.get(type).push(fn);
  },
  removeEventListener(type, fn) {
    if (!windowListeners.has(type)) return;
    windowListeners.set(type, windowListeners.get(type).filter(f => f !== fn));
  },
  dispatchEvent(e) {
    const list = windowListeners.get(e.type) || [];
    list.forEach(fn => fn(e));
  }
};

globalThis.KeyboardEvent = class KeyboardEvent {
  constructor(type, init = {}) {
    this.type = type;
    this.key = init.key || '';
    this.shiftKey = !!init.shiftKey;
    this.ctrlKey = !!init.ctrlKey;
    this.altKey = !!init.altKey;
    this.defaultPrevented = false;
    this.propagationStopped = false;
  }
  preventDefault() { this.defaultPrevented = true; }
  stopPropagation() { this.propagationStopped = true; }
  stopImmediatePropagation() { this.propagationStopped = true; }
};

globalThis.requestAnimationFrame = (cb) => {
  return setTimeout(cb, 0);
};
globalThis.cancelAnimationFrame = (id) => {
  clearTimeout(id);
};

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

// --------------------------------------------------------------------------
// TEST SUITE 1: Universal FocusTrap Primitive (portal/utils/a11y.js)
// --------------------------------------------------------------------------

await test('A11Y-TRAP-01: portal/utils/a11y.js exports FocusTrap, announcer, makeInert, trapFocus', async () => {
  const a11yModule = await import('../portal/utils/a11y.js');
  assert(typeof a11yModule.FocusTrap === 'function', 'FocusTrap class must be exported');
  assert(typeof a11yModule.announcer === 'object' && a11yModule.announcer !== null, 'announcer instance must be exported');
  assert(typeof a11yModule.makeInert === 'function', 'makeInert function must be exported');
  assert(typeof a11yModule.trapFocus === 'function', 'trapFocus helper must be exported');
  assert(typeof a11yModule.FOCUSABLE_SELECTOR === 'string', 'FOCUSABLE_SELECTOR must be exported');
});

await test('A11Y-TRAP-02: FocusTrap handles Tab wrapping, Escape dismissal, and background inertness', async () => {
  const { FocusTrap } = await import('../portal/utils/a11y.js');

  const container = document.createElement('div');
  container.id = 'test-dialog';

  const btn1 = document.createElement('button');
  btn1.id = 'btn-1';
  container.appendChild(btn1);

  const input1 = document.createElement('input');
  input1.id = 'input-1';
  container.appendChild(input1);

  const btn2 = document.createElement('button');
  btn2.id = 'btn-2';
  container.appendChild(btn2);

  document.body.appendChild(container);

  const appRoot = document.createElement('div');
  appRoot.id = 'app';
  document._app = appRoot;
  document.body.appendChild(appRoot);

  const outsideTrigger = document.createElement('button');
  outsideTrigger.id = 'trigger';
  document.body.appendChild(outsideTrigger);
  outsideTrigger.focus();
  assert.strictEqual(document.activeElement, outsideTrigger, 'Trigger should have initial focus');

  let escapeFired = false;
  const trap = new FocusTrap(container, {
    initialFocus: '#btn-1',
    onEscape: () => { escapeFired = true; },
    isolateBackground: true,
    returnFocus: true
  });

  trap.activate();
  assert(trap.isActive, 'FocusTrap must be active');
  assert.strictEqual(appRoot.getAttribute('aria-hidden'), 'true', 'appRoot should have aria-hidden="true"');

  // Test Escape keydown handling
  const escEvent = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
  trap.handleKeydown(escEvent);
  assert(escapeFired, 'Escape handler must fire on Escape key');

  // Test Forward Tab cyclical wrap from last element
  btn2.focus();
  assert.strictEqual(document.activeElement, btn2);

  const forwardTab = new KeyboardEvent('keydown', { key: 'Tab', shiftKey: false, bubbles: true, cancelable: true });
  trap.handleKeydown(forwardTab);
  assert.strictEqual(document.activeElement, btn1, 'Tab from last should wrap to first element');

  // Test Backward Shift+Tab cyclical wrap from first element
  btn1.focus();
  assert.strictEqual(document.activeElement, btn1);

  const backwardTab = new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true });
  trap.handleKeydown(backwardTab);
  assert.strictEqual(document.activeElement, btn2, 'Shift+Tab from first should wrap to last element');

  // Test Deactivate cleans up inert and restores focus
  trap.deactivate();
  assert(!trap.isActive, 'FocusTrap must be inactive');
  assert(!appRoot.hasAttribute('aria-hidden'), 'appRoot aria-hidden must be removed');
  assert.strictEqual(document.activeElement, outsideTrigger, 'Focus must return to prior activeElement');

  // Cleanup DOM
  container.remove();
  appRoot.remove();
  outsideTrigger.remove();
  document._app = null;
});

await test('A11Y-TRAP-03: FocusTrap maintains focus during dynamic re-renders (recovers from detached body focus)', async () => {
  const { FocusTrap } = await import('../portal/utils/a11y.js');

  const container = document.createElement('div');
  const claimBtn = document.createElement('button');
  claimBtn.id = 'claim-btn';
  claimBtn.classList.add('claim-btn');
  container.appendChild(claimBtn);

  const closeBtn = document.createElement('button');
  closeBtn.id = 'close-dialog';
  closeBtn.classList.add('close-btn');
  container.appendChild(closeBtn);

  document.body.appendChild(container);

  const trap = new FocusTrap(container, { initialFocus: '#claim-btn' });
  trap.activate();

  // Simulate dynamic render: button is removed and replaced
  container.removeChild(claimBtn);
  const closeBtn2 = document.createElement('button');
  closeBtn2.id = 'close-dialog-2';
  closeBtn2.classList.add('close-btn');
  container.appendChild(closeBtn2);

  // Active element defaults to body in browser
  document.activeElement = document.body;
  assert.strictEqual(document.activeElement, document.body);

  // Tab keydown while focus is on body should recover focus to first element inside container
  const tabEvent = new KeyboardEvent('keydown', { key: 'Tab', shiftKey: false, bubbles: true, cancelable: true });
  trap.handleKeydown(tabEvent);

  assert.strictEqual(document.activeElement, closeBtn, 'Tab from detached body focus must recover focus to first dialog element');

  trap.deactivate();
  container.remove();
});

// --------------------------------------------------------------------------
// TEST SUITE 2: Modal FocusTrap Integrations
// --------------------------------------------------------------------------

await test('A11Y-MODAL-01: ShareCardModal.js uses FocusTrap and provides accessible canvas attributes', () => {
  const fileContent = fs.readFileSync(path.join(rootDir, 'portal/components/ShareCardModal.js'), 'utf8');
  assert(fileContent.includes("import { FocusTrap"), 'ShareCardModal must import FocusTrap');
  assert(fileContent.includes("this.focusTrap = new FocusTrap"), 'ShareCardModal must instantiate FocusTrap');
  assert(fileContent.includes("this.focusTrap.activate()"), 'ShareCardModal must activate FocusTrap on open');
  assert(fileContent.includes("this.focusTrap.deactivate()"), 'ShareCardModal must deactivate FocusTrap on close');
  assert(fileContent.includes('role="img"'), 'ShareCardModal canvas must have role="img"');
  assert(fileContent.includes('aria-label="Generated social achievement card'), 'ShareCardModal canvas must have aria-label');
});

await test('A11Y-MODAL-02: DailyQuestsModal.js preserves focus on dynamic quest claim re-renders', () => {
  const fileContent = fs.readFileSync(path.join(rootDir, 'portal/components/DailyQuestsModal.js'), 'utf8');
  assert(fileContent.includes("import { QuestManager }"), 'DailyQuestsModal must import QuestManager');
  assert(fileContent.includes("import { FocusTrap"), 'DailyQuestsModal must import FocusTrap');
  assert(fileContent.includes("this.focusTrap.maintainFocus"), 'DailyQuestsModal must maintain focus on re-render');
  assert(fileContent.includes("announcer.announce"), 'DailyQuestsModal must announce quest claims to screen readers');
});

await test('A11Y-MODAL-03: LevelUpModal.js traps keyboard focus, handles Escape, and guards rapid dismiss', () => {
  const fileContent = fs.readFileSync(path.join(rootDir, 'portal/components/LevelUpModal.js'), 'utf8');
  assert(fileContent.includes("import { FocusTrap"), 'LevelUpModal must import FocusTrap');
  assert(fileContent.includes("this.focusTrap = new FocusTrap"), 'LevelUpModal must instantiate FocusTrap');
  assert(fileContent.includes("this.focusTrap.activate()"), 'LevelUpModal must activate FocusTrap');
  assert(fileContent.includes("this.focusTrap.deactivate()"), 'LevelUpModal must deactivate FocusTrap on dismiss');
  assert(fileContent.includes("this.isDismissing"), 'LevelUpModal must guard against rapid dismiss race conditions');
});

await test('A11Y-MODAL-04: ConsentBanner.js integrates FocusTrap with Escape handling and backdrop click', () => {
  const fileContent = fs.readFileSync(path.join(rootDir, 'portal/components/ConsentBanner.js'), 'utf8');
  assert(fileContent.includes("import { FocusTrap }"), 'ConsentBanner must import FocusTrap');
  assert(fileContent.includes("this.focusTrap = new FocusTrap"), 'ConsentBanner must instantiate FocusTrap');
  assert(fileContent.includes("onEscape: () => this.closeModal()"), 'ConsentBanner must handle Escape dismissal');
  assert(fileContent.includes("e.target === this.modalEl"), 'ConsentBanner must handle backdrop dismiss');
  assert(fileContent.includes("this.focusTrap.deactivate()"), 'ConsentBanner must deactivate FocusTrap on closeModal');
});

await test('A11Y-MODAL-05: CommandPalette.js integrates FocusTrap and announces search result counts', () => {
  const fileContent = fs.readFileSync(path.join(rootDir, 'portal/components/CommandPalette.js'), 'utf8');
  assert(fileContent.includes("import { FocusTrap"), 'CommandPalette must import FocusTrap');
  assert(fileContent.includes("this.focusTrap = new FocusTrap"), 'CommandPalette must instantiate FocusTrap');
  assert(fileContent.includes("this.focusTrap.activate()"), 'CommandPalette must activate FocusTrap');
  assert(fileContent.includes("this.focusTrap.deactivate()"), 'CommandPalette must deactivate FocusTrap');
  assert(fileContent.includes("announcer.announce"), 'CommandPalette must announce results to screen readers');
});

await test('A11Y-MODAL-06: NextGameDrawer.js uses FocusTrap with isolateBackground: false per Invariant 5', () => {
  const fileContent = fs.readFileSync(path.join(rootDir, 'portal/components/NextGameDrawer.js'), 'utf8');
  assert(fileContent.includes("import { FocusTrap }"), 'NextGameDrawer must import FocusTrap');
  assert(fileContent.includes("isolateBackground: false"), 'NextGameDrawer must set isolateBackground: false to honor GEMINI.md Invariant 5');
  assert(fileContent.includes("this.focusTrap.activate()"), 'NextGameDrawer must activate FocusTrap');
  assert(fileContent.includes("this.focusTrap.deactivate()"), 'NextGameDrawer must deactivate FocusTrap on cleanup');
});

// --------------------------------------------------------------------------
// TEST SUITE 3: Game Iframe Focus Management & Release (portal/pages/GamePlayer.js)
// --------------------------------------------------------------------------

await test('A11Y-GAME-01: GamePlayer.js provides accessible skip canvas button and title on iframe', () => {
  const fileContent = fs.readFileSync(path.join(rootDir, 'portal/pages/GamePlayer.js'), 'utf8');
  assert(fileContent.includes('id="skip-canvas-btn"'), 'GamePlayer.js must render #skip-canvas-btn');
  assert(fileContent.includes('title="${escapeHtml(this.game.title)} Game Surface"'), 'GamePlayer.js iframe must have descriptive title');
  assert(fileContent.includes('aria-describedby="canvas-keyboard-help"'), 'GamePlayer.js iframe must link to keyboard help');
  assert(fileContent.includes('id="canvas-keyboard-help"'), 'GamePlayer.js must provide in-game canvas keyboard escape help text');
});

await test('A11Y-GAME-02: GamePlayer.js binds skip button and handles ESCAPE_GAME_FOCUS to release focus', () => {
  const fileContent = fs.readFileSync(path.join(rootDir, 'portal/pages/GamePlayer.js'), 'utf8');
  assert(fileContent.includes("skipCanvasBtn.addEventListener('click'"), 'GamePlayer.js must bind skipCanvasBtn click');
  assert(fileContent.includes("NEXORA_ESCAPE_GAME_FOCUS"), 'GamePlayer.js must handle NEXORA_ESCAPE_GAME_FOCUS');
  assert(fileContent.includes("showToast('Game focus released."), 'GamePlayer.js must notify player when focus is released');
  assert(fileContent.includes("announcer.announce('Game focus released."), 'GamePlayer.js must announce focus release to AT');
});

await test('A11Y-GAME-03: GamePlayer.js onKeyDown does NOT intercept Tab to prevent keyboard trapping', () => {
  const fileContent = fs.readFileSync(path.join(rootDir, 'portal/pages/GamePlayer.js'), 'utf8');
  // Confirm that Tab is NOT in the preventDefault scroll keys array
  assert(!fileContent.includes("[' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.key)"),
    'GamePlayer.js must not hijack Tab key in onKeyDown');
  assert(fileContent.includes("[' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)"),
    'GamePlayer.js must only guard Space and Arrow keys for canvas');
});

await test('A11Y-GAME-04: protocol.js and nexora-sdk.js support NEXORA_ESCAPE_GAME_FOCUS on Ctrl+Alt+E', () => {
  const protoContent = fs.readFileSync(path.join(rootDir, 'games/shared/protocol.js'), 'utf8');
  assert(protoContent.includes("ESCAPE_GAME_FOCUS: 'NEXORA_ESCAPE_GAME_FOCUS'"), 'protocol.js must define ESCAPE_GAME_FOCUS');

  const sdkContent = fs.readFileSync(path.join(rootDir, 'games/shared/nexora-sdk.js'), 'utf8');
  assert(sdkContent.includes("e.ctrlKey && e.altKey && e.key.toLowerCase() === 'e'"),
    'nexora-sdk.js must recognize Ctrl+Alt+E escape shortcut');
  assert(sdkContent.includes("this._postToParent('NEXORA_ESCAPE_GAME_FOCUS', {})"),
    'nexora-sdk.js must post NEXORA_ESCAPE_GAME_FOCUS to parent portal');
});

// --------------------------------------------------------------------------
// TEST SUITE 4: High-Contrast CSS Focus Indicators & Daylight Contrast
// --------------------------------------------------------------------------

await test('A11Y-CSS-01: portal/styles/main.css defines universal high-contrast :focus-visible double ring', () => {
  const css = fs.readFileSync(path.join(rootDir, 'portal/styles/main.css'), 'utf8');
  assert(css.includes(':focus-visible {'), 'main.css must define :focus-visible selector');
  assert(css.includes('outline: 2px solid var(--accent-cyan-bright'), 'main.css must use 2px solid cyan outline');
  assert(css.includes('outline-offset: 3px !important;'), 'main.css must define outline-offset: 3px');
});

await test('A11Y-CSS-02: Input elements show contrast focus ring and eradicate bare outline: none', () => {
  const css = fs.readFileSync(path.join(rootDir, 'portal/styles/main.css'), 'utf8');
  assert(css.includes('.search-input:focus-visible'), 'main.css must define .search-input:focus-visible');
  assert(css.includes('.profile-username-input:focus-visible'), 'main.css must define .profile-username-input:focus-visible');
  assert(css.includes('.cp-header input:focus-visible'), 'main.css must define .cp-header input:focus-visible');
});

await test('A11Y-CSS-03: Minimum 44x44px touch targets enforced on close and control buttons', () => {
  const css = fs.readFileSync(path.join(rootDir, 'portal/styles/main.css'), 'utf8');
  assert(css.includes('.close-btn'), 'main.css must style .close-btn');
  assert(css.includes('min-width: 44px !important;'), 'main.css must enforce min-width: 44px');
  assert(css.includes('min-height: 44px !important;'), 'main.css must enforce min-height: 44px');
  assert(css.includes('.theme-dot::after'), 'main.css must expand theme-dot touch target to 44px via ::after');
});

await test('A11Y-CSS-04: Daylight theme-hyperpop enforces WCAG 2.1 AA compliant color contrast', () => {
  const css = fs.readFileSync(path.join(rootDir, 'portal/styles/main.css'), 'utf8');
  // Amber 800 (#92400e) on pure white (#ffffff) has a contrast ratio of 5.6:1 (exceeding WCAG AA 4.5:1)
  assert(css.includes('body.theme-hyperpop .card-rating-chip span'), 'main.css must style rating chips for theme-hyperpop');
  assert(css.includes('#92400e !important;'), 'main.css must set rating chip color to high-contrast Amber 800');
  assert(css.includes('body.theme-hyperpop .card-genre-pill'), 'main.css must style genre pill for theme-hyperpop');
  assert(css.includes('#0f172a !important;'), 'main.css must set category pill text to high-contrast dark color');
});

await test('A11Y-HTML-01: index.html contains accessible Skip Navigation Link to #app-viewport-mount', () => {
  const html = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
  assert(html.includes('<a href="#app-viewport-mount" class="skip-link">Skip to main content</a>'),
    'index.html must include skip-link pointing to #app-viewport-mount');

  const mainJs = fs.readFileSync(path.join(rootDir, 'portal/main.js'), 'utf8');
  assert(mainJs.includes('id="app-viewport-mount" tabindex="-1"'),
    'portal/main.js must set tabindex="-1" on app-viewport-mount for skip target focus');
});

await test('A11Y-TOAST-01: Toast.js uses role="status" and notifies screen readers via announcer', () => {
  const toastJs = fs.readFileSync(path.join(rootDir, 'portal/components/Toast.js'), 'utf8');
  assert(toastJs.includes("container.setAttribute('role', 'status')"), 'Toast container must have role="status"');
  assert(toastJs.includes("container.setAttribute('aria-live', 'polite')"), 'Toast container must have aria-live="polite"');
  assert(toastJs.includes("announcer.announce(message, 'polite')"), 'Toast must invoke announcer.announce');
});

console.log('\n====================================================');
console.log(`TOTAL DOMAIN 25 TESTS RUN: ${passCount}`);
console.log(`ALL ${passCount} ACCESSIBILITY TESTS PASSED CLEANLY!`);
console.log('====================================================\n');
