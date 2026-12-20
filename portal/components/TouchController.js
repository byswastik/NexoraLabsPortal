/**
 * Nexora Universal Mobile Touch Controller Component
 * Mobile-first responsive touch controls with floating virtual analog thumbstick:
 * - Dynamic touch origin with auto-recentering & dynamic follow leash (DEF-05-06, DEF-27-07)
 * - Continuous radial deadzone filtering (0.0 to 1.0 smooth scaling) (DEF-07-04, DEF-27-04)
 * - Multi-touch isolation via Pointer Events & setPointerCapture (DEF-07-02, DEF-27-02)
 * - Cached bounding rects on pointerdown/resize to prevent pointermove layout thrashing (DEF-05-07)
 * - Window-level pointerup/pointercancel safety traps against stuck inputs (DEF-05-05)
 * - Single-flight dispatch via NEXORA_GAMEPAD_INPUT postMessage (DEF-05-03, DEF-27-03)
 * - Cross-origin safe synthetic key dispatch via authenticated NEXORA_SYNTHETIC_KEY postMessage (DEF-27-03)
 * - Tactile on-screen action buttons (A, B) with circular Voronoi hit-testing for smooth thumb-roll (DEF-05-10)
 */

import { i18n } from '../utils/i18n.js';
import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';

function setCssVar(el, prop, value) {
  if (el?.style && typeof el.style.setProperty === 'function') {
    el.style.setProperty(prop, String(value));
  }
}

export class TouchController {
  constructor(options = {}) {
    this.element = document.createElement('div');
    this.element.id = 'touch-controller-hud';
    this.element.className = 'touch-controller hidden';
    this.opacity = 0.75;
    this.flipped = false;

    // Joystick State
    this.stickPointerId = null;
    this.originX = 0;
    this.originY = 0;
    this.currentX = 0;
    this.currentY = 0;
    this.vectorX = 0;
    this.vectorY = 0;
    this.maxRadius = 50;
    this.deadzone = 12;

    // Active Button Pointer Tracking (pointerId -> prop)
    this.activeButtons = { a: false, b: false, action: false };
    this.pointerButtonMap = new Map(); // pointerId -> 'a' | 'b' (DEF-27-02)
    this.buttonPointers = { a: new Set(), b: new Set() };

    // Track active simulated keyboard keys to guarantee keyup pairings
    this.activeKeys = new Set();

    // rAF Batching & Layout Caching (DEF-05-07)
    this.rafScheduled = false;
    this._cachedRectsDirty = true;
    this.cachedZoneRect = null;
    this.cachedActionsRect = null;
    this.cachedBtnARect = null;
    this.cachedBtnBRect = null;
    this.sessionNonce = options.sessionNonce || null;
    this.getSessionNonce = typeof options.getSessionNonce === 'function' ? options.getSessionNonce : null;
    this.onSyntheticKey = typeof options.onSyntheticKey === 'function' ? options.onSyntheticKey : null;
    this.gameSupportsVirtualPad = true; // DEF-05-01: Guard against mounting on direct-touch titles

    this._onResize = null;
    this._releaseStick = null;
    this._releaseActions = null;

    this.init();
  }

  _resolveNonce() {
    if (typeof this.getSessionNonce === 'function') {
      const dynamicNonce = this.getSessionNonce();
      if (dynamicNonce) return dynamicNonce;
    }
    return this.sessionNonce || null;
  }

  init() {
    const existing = document.getElementById('touch-controller-hud');
    if (existing && existing.parentNode) {
      existing.parentNode.removeChild(existing);
    }
    this.render();
    // Mount inside #player-viewport-frame so virtual controls persist in native Fullscreen Top Layer (DEF-TC-01)
    const container = document.getElementById('player-viewport-frame') || document.body;
    container.appendChild(this.element);
    this.bindEvents();
  }

  render() {
    this.element.innerHTML = `
      <div class="tc-container ${this.flipped ? 'flipped' : ''}">
        <!-- Dynamic Floating Virtual Analog Thumbstick Zone -->
        <div class="tc-joystick-zone" id="tc-joystick-zone" aria-label="${escapeAttribute(i18n.t('touch.stick_aria'))}">
          <div class="tc-joystick-base" id="tc-joystick-base">
            <div class="tc-joystick-crosshair"></div>
            <div class="tc-joystick-knob" id="tc-joystick-knob">
              <div class="tc-knob-core"></div>
            </div>
          </div>
        </div>

        <!-- Tactile Action Buttons Zone -->
        <div class="tc-actions" aria-label="${escapeAttribute(i18n.t('touch.buttons_aria'))}">
          <button class="tc-btn tc-action-b" id="tc-btn-b" data-key="Shift" aria-label="${escapeAttribute(i18n.t('touch.b_aria'))}">
            <span class="tc-btn-label">B</span>
            <span class="tc-btn-sub">${escapeHtml(i18n.t('touch.jump'))}</span>
          </button>
          <button class="tc-btn tc-action-a" id="tc-btn-a" data-key=" " aria-label="${escapeAttribute(i18n.t('touch.a_aria'))}">
            <span class="tc-btn-label">A</span>
            <span class="tc-btn-sub">${escapeHtml(i18n.t('touch.fire'))}</span>
          </button>
        </div>

        <!-- Controller Preferences -->
        <div class="tc-controls">
          <button id="tc-flip" class="tc-hud-btn" title="${escapeAttribute(i18n.t('touch.flip'))}" aria-label="${escapeAttribute(i18n.t('touch.flip'))}">${escapeHtml(i18n.t('touch.flip_short'))}</button>
          <div class="tc-opacity-wrapper">
            <input type="range" id="tc-opacity" min="0.2" max="1" step="0.05" value="${this.opacity}" title="${escapeAttribute(i18n.t('touch.opacity'))}" aria-label="${escapeAttribute(i18n.t('touch.opacity'))}">
          </div>
          <button id="tc-close" class="tc-hud-btn tc-close-btn" title="${escapeAttribute(i18n.t('touch.close'))}" aria-label="${escapeAttribute(i18n.t('touch.close'))}">&times;</button>
        </div>
      </div>
    `;
    const container = this.element.querySelector('.tc-container');
    if (container) setCssVar(container, '--tc-opacity', this.opacity);
  }

  _updateCachedRects() {
    const zone = this.element.querySelector('#tc-joystick-zone');
    const actionsZone = this.element.querySelector('.tc-actions');
    const btnA = this.element.querySelector('#tc-btn-a');
    const btnB = this.element.querySelector('#tc-btn-b');
    if (zone && typeof zone.getBoundingClientRect === 'function') this.cachedZoneRect = zone.getBoundingClientRect();
    if (actionsZone && typeof actionsZone.getBoundingClientRect === 'function') this.cachedActionsRect = actionsZone.getBoundingClientRect();
    if (btnA && typeof btnA.getBoundingClientRect === 'function') this.cachedBtnARect = btnA.getBoundingClientRect();
    if (btnB && typeof btnB.getBoundingClientRect === 'function') this.cachedBtnBRect = btnB.getBoundingClientRect();
    this._cachedRectsDirty = false;
  }

  bindEvents() {
    const zone = this.element.querySelector('#tc-joystick-zone');
    const base = this.element.querySelector('#tc-joystick-base');
    const knob = this.element.querySelector('#tc-joystick-knob');
    const actionsZone = this.element.querySelector('.tc-actions');
    const btnA = this.element.querySelector('#tc-btn-a');
    const btnB = this.element.querySelector('#tc-btn-b');

    // Invalidate cached rects on window resize, orientation change, or scroll (DEF-05-07)
    this._onResize = () => { this._cachedRectsDirty = true; };
    window.addEventListener('resize', this._onResize, { passive: true });
    window.addEventListener('orientationchange', this._onResize, { passive: true });
    window.addEventListener('scroll', this._onResize, { passive: true });

    // ── Dynamic Floating Leashed Analog Thumbstick (Pointer Events) ──
    if (zone && base && knob) {
      zone.addEventListener('pointerdown', (e) => {
        if (this.stickPointerId !== null) return; // Disregard extra fingers in zone (DEF-07-02)
        if (e.cancelable) e.preventDefault();
        this.stickPointerId = e.pointerId;
        try { zone.setPointerCapture(e.pointerId); } catch (_) {}

        // Cache zone & button rects once on pointerdown (zero layout thrashing in pointermove)
        this._updateCachedRects();
        const rect = this.cachedZoneRect || { left: 0, top: 0, right: 260, bottom: 260, width: 260, height: 260 };

        this.originX = e.clientX;
        this.originY = e.clientY;
        this.currentX = e.clientX;
        this.currentY = e.clientY;

        setCssVar(base, '--tc-base-x', `${this.originX - rect.left}px`);
        setCssVar(base, '--tc-base-y', `${this.originY - rect.top}px`);
        base.classList.add('tc-active');
        setCssVar(knob, '--tc-knob-x', '0px');
        setCssVar(knob, '--tc-knob-y', '0px');

        this.vectorX = 0;
        this.vectorY = 0;
        this.syncInputs();
      });

      zone.addEventListener('pointermove', (e) => {
        if (e.pointerId !== this.stickPointerId) return;
        if (e.cancelable) e.preventDefault();

        this.currentX = e.clientX;
        this.currentY = e.clientY;

        if (!this.rafScheduled) {
          this.rafScheduled = true;
          requestAnimationFrame(() => this._processStickFrame(zone, base, knob));
        }
      });

      const releaseStick = (e) => {
        if (e.pointerId !== this.stickPointerId) return;
        try { zone.releasePointerCapture(e.pointerId); } catch (_) {}
        this.stickPointerId = null;
        base.classList.remove('tc-active');
        setCssVar(knob, '--tc-knob-x', '0px');
        setCssVar(knob, '--tc-knob-y', '0px');
        this.vectorX = 0;
        this.vectorY = 0;
        this.syncInputs();
      };
      this._releaseStick = releaseStick;

      zone.addEventListener('pointerup', releaseStick);
      zone.addEventListener('pointercancel', releaseStick);
      // Window-level safety trap against lost pointerup/cancel (DEF-05-05)
      window.addEventListener('pointerup', releaseStick);
      window.addEventListener('pointercancel', releaseStick);
    }

    // ── Circular Voronoi Fuzzy-Tolerance Action Buttons (DEF-05-10, DEF-27-02, DEF-TC-06) ──
    const hitTestButton = (clientX, clientY, pointerId = null) => {
      if (this._cachedRectsDirty && (!this.cachedBtnARect && !this.cachedBtnBRect)) {
        this._updateCachedRects();
      }
      const rA = this.cachedBtnARect;
      const rB = this.cachedBtnBRect;
      if (!rA && !rB) return null;

      // Circular hit zones with 16px fuzzy halo to bridge inter-button gaps during thumb-roll
      const pad = 16;
      const cxA = rA ? rA.left + rA.width / 2 : 0;
      const cyA = rA ? rA.top + rA.height / 2 : 0;
      const radA = rA ? (Math.max(rA.width, rA.height) / 2 + pad) : 0;
      const distA = rA ? Math.hypot(clientX - cxA, clientY - cyA) : Infinity;
      const inA = rA ? (distA <= radA) : false;

      const cxB = rB ? rB.left + rB.width / 2 : 0;
      const cyB = rB ? rB.top + rB.height / 2 : 0;
      const radB = rB ? (Math.max(rB.width, rB.height) / 2 + pad) : 0;
      const distB = rB ? Math.hypot(clientX - cxB, clientY - cyB) : Infinity;
      const inB = rB ? (distB <= radB) : false;

      if (inA && !inB) return 'a';
      if (inB && !inA) return 'b';
      if (inA && inB) {
        return distA <= distB ? 'a' : 'b';
      }

      // Smooth thumb-roll Voronoi corridor: if an already-active pointer rolls across the gap between A & B
      if (pointerId !== null && this.pointerButtonMap.has(pointerId) && rA && rB) {
        const abX = cxB - cxA;
        const abY = cyB - cyA;
        const abLenSq = abX * abX + abY * abY;
        if (abLenSq > 0) {
          const t = ((clientX - cxA) * abX + (clientY - cyA) * abY) / abLenSq;
          if (t >= 0 && t <= 1) {
            const projX = cxA + t * abX;
            const projY = cyA + t * abY;
            const perpDist = Math.hypot(clientX - projX, clientY - projY);
            if (perpDist <= Math.max(radA, radB)) {
              return distA <= distB ? 'a' : 'b';
            }
          }
        }
      }

      return null;
    };

    const updatePointerAssignment = (pointerId, newBtn) => {
      const oldBtn = this.pointerButtonMap.get(pointerId) || null;
      if (oldBtn === newBtn) return;

      if (oldBtn) {
        this.buttonPointers[oldBtn].delete(pointerId);
        if (this.buttonPointers[oldBtn].size === 0) {
          this.activeButtons[oldBtn] = false;
          const btnEl = oldBtn === 'a' ? btnA : btnB;
          if (btnEl) btnEl.classList.remove('active');
        }
      }

      if (newBtn) {
        this.pointerButtonMap.set(pointerId, newBtn);
        const wasActive = this.buttonPointers[newBtn].size > 0;
        this.buttonPointers[newBtn].add(pointerId);
        this.activeButtons[newBtn] = true;
        if (!wasActive) {
          const btnEl = newBtn === 'a' ? btnA : btnB;
          if (btnEl) btnEl.classList.add('active');
          if (typeof navigator !== 'undefined' && navigator.vibrate) {
            try { navigator.vibrate(10); } catch (_) {}
          }
        }
      } else {
        this.pointerButtonMap.delete(pointerId);
      }

      this.activeButtons.action = this.buttonPointers.a.size > 0 || this.buttonPointers.b.size > 0;
      this.syncInputs();
    };

    if (actionsZone) {
      actionsZone.addEventListener('pointerdown', (e) => {
        if (e.cancelable) e.preventDefault();
        try { actionsZone.setPointerCapture(e.pointerId); } catch (_) {}
        // Refresh cached button rects once per pointerdown so pointermove never forces reflow
        this._updateCachedRects();
        const target = hitTestButton(e.clientX, e.clientY, e.pointerId);
        updatePointerAssignment(e.pointerId, target);
      });
      actionsZone.addEventListener('pointermove', (e) => {
        const isTracked = this.pointerButtonMap.has(e.pointerId);
        const target = hitTestButton(e.clientX, e.clientY, e.pointerId);
        if (!isTracked && !target) return;
        if (e.cancelable) e.preventDefault();
        updatePointerAssignment(e.pointerId, target);
      });
      const releaseActions = (e) => {
        if (!this.pointerButtonMap.has(e.pointerId)) return;
        try { actionsZone.releasePointerCapture(e.pointerId); } catch (_) {}
        updatePointerAssignment(e.pointerId, null);
      };
      this._releaseActions = releaseActions;
      actionsZone.addEventListener('pointerup', releaseActions);
      actionsZone.addEventListener('pointercancel', releaseActions);
      // Window-level safety trap against lost releases outside action zone (DEF-05-05)
      window.addEventListener('pointerup', releaseActions);
      window.addEventListener('pointercancel', releaseActions);
    }

    // ── Preferences Listeners ──────────────────────────────────────────
    this.element.querySelector('#tc-flip')?.addEventListener('click', () => {
      this.flipped = !this.flipped;
      this.element.querySelector('.tc-container')?.classList.toggle('flipped', this.flipped);
      this._cachedRectsDirty = true;
    });

    this.element.querySelector('#tc-opacity')?.addEventListener('input', (e) => {
      this.opacity = e.target.value;
      const c = this.element.querySelector('.tc-container');
      if (c) setCssVar(c, '--tc-opacity', this.opacity);
    });

    this.element.querySelector('#tc-close')?.addEventListener('click', () => this.hide());

    // NOTE (DEF-05-04): Do NOT auto-hide on window blur; focusing iframe or receiving notifications triggers blur.
  }

  _processStickFrame(zone, base, knob) {
    this.rafScheduled = false;
    if (this.stickPointerId === null) return;

    if (!this.cachedZoneRect) this._updateCachedRects();
    const rect = this.cachedZoneRect || { left: 0, top: 0, right: 260, bottom: 260, width: 260, height: 260 };
    let dx = this.currentX - this.originX;
    let dy = this.currentY - this.originY;
    let dist = Math.hypot(dx, dy);
    let angle = Math.atan2(dy, dx);

    // Clamped Dynamic Leash: Slide origin within zone bounds & re-compute vector (DEF-05-06, DEF-27-07)
    if (dist > this.maxRadius) {
      const excess = dist - this.maxRadius;
      const newOrigX = this.originX + Math.cos(angle) * excess;
      const newOrigY = this.originY + Math.sin(angle) * excess;
      const margin = 20;
      this.originX = Math.max(rect.left + margin, Math.min(rect.right - margin, newOrigX));
      this.originY = Math.max(rect.top + margin, Math.min(rect.bottom - margin, newOrigY));
      setCssVar(base, '--tc-base-x', `${this.originX - rect.left}px`);
      setCssVar(base, '--tc-base-y', `${this.originY - rect.top}px`);

      // Re-compute vector relative to clamped origin to eliminate visual snap (DEF-05-06)
      dx = this.currentX - this.originX;
      dy = this.currentY - this.originY;
      dist = Math.hypot(dx, dy);
      angle = Math.atan2(dy, dx);
    }

    // Continuous Radial Deadzone Normalization (DEF-07-04)
    const clampedDist = Math.min(dist, this.maxRadius);
    if (clampedDist < this.deadzone) {
      this.vectorX = 0;
      this.vectorY = 0;
      setCssVar(knob, '--tc-knob-x', '0px');
      setCssVar(knob, '--tc-knob-y', '0px');
    } else {
      const normalizedMagnitude = (clampedDist - this.deadzone) / (this.maxRadius - this.deadzone);
      const visualDist = this.deadzone + normalizedMagnitude * (this.maxRadius - this.deadzone);
      const knobX = Math.cos(angle) * visualDist;
      const knobY = Math.sin(angle) * visualDist;
      setCssVar(knob, '--tc-knob-x', `${knobX.toFixed(1)}px`);
      setCssVar(knob, '--tc-knob-y', `${knobY.toFixed(1)}px`);

      this.vectorX = +(Math.cos(angle) * normalizedMagnitude).toFixed(3);
      this.vectorY = +(Math.sin(angle) * normalizedMagnitude).toFixed(3);
    }

    this.syncInputs();
  }

  /**
   * Synchronizes inputs via single-flight postMessage protocol (DEF-05-03)
   * Eliminates the triple-fire key event storm caused by dual dispatch paths.
   */
  syncInputs() {
    this.dispatchGamepadInput();
  }

  /**
   * Cross-origin safe synthetic key dispatch (DEF-07-03, DEF-27-03)
   * Routes through authenticated NEXORA_SYNTHETIC_KEY postMessage so sandboxed iframes
   * (without allow-same-origin) receive keyboard events reliably without SecurityError.
   */
  dispatchDeepKey(key, type) {
    const iframe = document.getElementById('nexora-game-frame');
    if (!iframe || !iframe.contentWindow) return;

    const KEY_CODES = {
      'ArrowUp': 38, 'ArrowDown': 40, 'ArrowLeft': 37, 'ArrowRight': 39,
      'w': 87, 's': 83, 'a': 65, 'd': 68, ' ': 32, 'Shift': 16,
      'Enter': 13, 'Escape': 27
    };

    let code = key;
    if (key === ' ') code = 'Space';
    else if (key === 'Shift') code = 'ShiftLeft';
    else if (typeof key === 'string' && key.length === 1) code = `Key${key.toUpperCase()}`;

    const legacy = KEY_CODES[key] || (typeof key === 'string' && key.length === 1 ? key.toUpperCase().charCodeAt(0) : 0);
    const nonce = this._resolveNonce();
    const payload = {
      key,
      code,
      keyCode: legacy,
      which: legacy,
      eventType: type,
      bubbles: true,
      cancelable: true,
      composed: true
    };

    if (typeof this.onSyntheticKey === 'function') {
      this.onSyntheticKey(payload, nonce);
    } else {
      try {
        const msg = {
          type: 'NEXORA_SYNTHETIC_KEY',
          payload
        };
        if (nonce) msg.nonce = nonce;
        iframe.contentWindow.postMessage(msg, '*');
      } catch (_) {}
    }

    // Same-origin fallback ONLY for non-sandboxed frames lacking NexoraSDK
    let target = null;
    try {
      const hasSdk = Boolean(iframe.contentWindow.NexoraSDK);
      if (!hasSdk) {
        const targetDoc = iframe.contentDocument || iframe.contentWindow.document;
        if (targetDoc) {
          target = targetDoc.activeElement || targetDoc.body || targetDoc.documentElement;
        }
      }
    } catch (_) {}

    if (!target || typeof KeyboardEvent === 'undefined') return;

    try {
      const evt = new KeyboardEvent(type, {
        key: key,
        code: code,
        bubbles: true,
        cancelable: true,
        composed: true
      });
      try {
        Object.defineProperty(evt, 'keyCode', { get: () => legacy });
        Object.defineProperty(evt, 'which', { get: () => legacy });
      } catch (_) {}
      target.dispatchEvent(evt);
    } catch (_) {}
  }

  dispatchKeyEvent(key, type) {
    this.dispatchDeepKey(key, type);
  }

  /**
   * Emits NEXORA_GAMEPAD_INPUT postMessage payload
   * Formatted with dual payload schema (top-level and nested buttons) for 100% SDK compatibility (DEF-27-03)
   */
  dispatchGamepadInput() {
    const iframe = document.getElementById('nexora-game-frame');
    if (!iframe || !iframe.contentWindow) return;

    const isDownA = this.buttonPointers.a.size > 0;
    const isDownB = this.buttonPointers.b.size > 0;
    const isAction = isDownA || isDownB;

    const payload = {
      playerIndex: 0,
      x: this.vectorX,
      y: this.vectorY,
      up: this.vectorY < -0.35,
      down: this.vectorY > 0.35,
      left: this.vectorX < -0.35,
      right: this.vectorX > 0.35,
      action: isAction,
      actionA: isDownA,
      actionB: isDownB,
      btnA: isDownA,
      btnB: isDownB,
      buttons: { a: isDownA, b: isDownB, action: isAction },
      timestamp: (typeof performance !== 'undefined' ? performance.now() : Date.now())
    };

    try {
      const msg = {
        type: 'NEXORA_GAMEPAD_INPUT',
        payload: payload
      };
      const nonce = this._resolveNonce();
      if (nonce) {
        msg.nonce = nonce;
      }
      iframe.contentWindow.postMessage(msg, '*');
    } catch (_) {}
  }

  show() {
    if (this.gameSupportsVirtualPad === false) {
      // Direct-touch / tap titles must never be occluded by virtual HUD (DEF-05-01)
      this.element.classList.add('hidden');
      return;
    }
    this.element.classList.remove('hidden');
    this._cachedRectsDirty = true;
    this._updateCachedRects();
  }

  hide() {
    this.element.classList.add('hidden');

    // Reset joystick state
    if (this.stickPointerId !== null) {
      const zone = this.element.querySelector('#tc-joystick-zone');
      if (zone) {
        try { zone.releasePointerCapture(this.stickPointerId); } catch (_) {}
      }
      this.stickPointerId = null;
      const base = this.element.querySelector('#tc-joystick-base');
      if (base) base.classList.remove('tc-active');
      const knob = this.element.querySelector('#tc-joystick-knob');
      if (knob) {
        setCssVar(knob, '--tc-knob-x', '0px');
        setCssVar(knob, '--tc-knob-y', '0px');
      }
      this.vectorX = 0;
      this.vectorY = 0;
    }

    // Release all active buttons (DEF-27-02)
    const actionsZone = this.element.querySelector('.tc-actions');
    if (actionsZone) {
      for (const [pointerId] of this.pointerButtonMap) {
        try { actionsZone.releasePointerCapture(pointerId); } catch (_) {}
      }
    }
    this.pointerButtonMap.clear();
    this.buttonPointers.a.clear();
    this.buttonPointers.b.clear();
    this.activeButtons.a = false;
    this.activeButtons.b = false;
    this.activeButtons.action = false;
    const btns = this.element.querySelectorAll('.tc-btn');
    btns.forEach(b => b.classList.remove('active'));

    // Release active keys
    for (const key of this.activeKeys) {
      this.dispatchDeepKey(key, 'keyup');
    }
    this.activeKeys.clear();
    this.dispatchGamepadInput();
  }

  toggle() {
    if (this.element.classList.contains('hidden')) {
      this.show();
    } else {
      this.hide();
    }
  }

  destroy() {
    this.hide();
    if (this._onResize) {
      window.removeEventListener('resize', this._onResize);
      window.removeEventListener('orientationchange', this._onResize);
      window.removeEventListener('scroll', this._onResize);
      this._onResize = null;
    }
    if (this._releaseStick) {
      window.removeEventListener('pointerup', this._releaseStick);
      window.removeEventListener('pointercancel', this._releaseStick);
      this._releaseStick = null;
    }
    if (this._releaseActions) {
      window.removeEventListener('pointerup', this._releaseActions);
      window.removeEventListener('pointercancel', this._releaseActions);
      this._releaseActions = null;
    }
    if (this.element && this.element.parentNode) {
      this.element.parentNode.removeChild(this.element);
    }
  }
}
