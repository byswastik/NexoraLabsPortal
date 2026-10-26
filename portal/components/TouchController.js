/**
 * Nexora Virtual Analog Touch Controller Component
 * Mobile-first responsive touch controls with floating virtual analog thumbstick:
 * - Dynamic touch origin with auto-recentering & dynamic follow leash
 * - Continuous radial deadzone filtering (0.0 to 1.0 smooth scaling) (DEF-07-04)
 * - Multi-touch isolation via Pointer Events & setPointerCapture (DEF-07-02)
 * - Deep-tree synthetic keyboard event dispatch to iframe document/activeElement (DEF-07-03)
 * - Dispatches NEXORA_GAMEPAD_INPUT postMessage contract
 * - Tactile on-screen action buttons (A, B) with spring compression & haptic feedback
 */

export class TouchController {
  constructor() {
    this.element = document.createElement('div');
    this.element.id = 'touch-controller-hud';
    this.element.className = 'touch-controller hidden';
    this.opacity = 0.75;
    this.flipped = false;

    // Joystick State
    this.stickPointerId = null;
    this.originX = 0;
    this.originY = 0;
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

    this.init();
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
      <div class="tc-container ${this.flipped ? 'flipped' : ''}" style="opacity: ${this.opacity}">
        <!-- Dynamic Floating Virtual Analog Thumbstick Zone -->
        <div class="tc-joystick-zone" id="tc-joystick-zone" aria-label="Analog Thumbstick">
          <div class="tc-joystick-base" id="tc-joystick-base">
            <div class="tc-joystick-crosshair"></div>
            <div class="tc-joystick-knob" id="tc-joystick-knob">
              <div class="tc-knob-core"></div>
            </div>
          </div>
        </div>

        <!-- Tactile Action Buttons Zone -->
        <div class="tc-actions" aria-label="Action Buttons">
          <button class="tc-btn tc-action-b" id="tc-btn-b" data-key="Shift" aria-label="Button B Jump">
            <span class="tc-btn-label">B</span>
            <span class="tc-btn-sub">JUMP</span>
          </button>
          <button class="tc-btn tc-action-a" id="tc-btn-a" data-key=" " aria-label="Button A Fire">
            <span class="tc-btn-label">A</span>
            <span class="tc-btn-sub">FIRE</span>
          </button>
        </div>

        <!-- Controller Preferences -->
        <div class="tc-controls">
          <button id="tc-flip" class="tc-hud-btn" title="Flip controller layout">FLIP</button>
          <div class="tc-opacity-wrapper">
            <input type="range" id="tc-opacity" min="0.2" max="1" step="0.05" value="${this.opacity}" title="Controller Opacity">
          </div>
          <button id="tc-close" class="tc-hud-btn tc-close-btn" title="Close touch HUD">&times;</button>
        </div>
      </div>
    `;
  }

  bindEvents() {
    const zone = this.element.querySelector('#tc-joystick-zone');
    const base = this.element.querySelector('#tc-joystick-base');
    const knob = this.element.querySelector('#tc-joystick-knob');

    // ── Dynamic Floating Leashed Analog Thumbstick (Pointer Events) ──
    if (zone && base && knob) {
      zone.addEventListener('pointerdown', (e) => {
        if (this.stickPointerId !== null) return; // Disregard extra fingers in zone (DEF-07-02)
        if (e.cancelable) e.preventDefault();
        this.stickPointerId = e.pointerId;
        try { zone.setPointerCapture(e.pointerId); } catch (_) {}

        // Anchor base dynamically to touch contact relative to zone bounds
        this.zoneRect = zone.getBoundingClientRect();
        this.originX = e.clientX;
        this.originY = e.clientY;
        const rect = this.zoneRect;
        base.style.left = `${this.originX - rect.left}px`;
        base.style.top = `${this.originY - rect.top}px`;
        base.style.display = 'flex';
        knob.style.transform = 'translate(-50%, -50%)';

        this.vectorX = 0;
        this.vectorY = 0;
        this.syncInputs();
      });

      zone.addEventListener('pointermove', (e) => {
        if (e.pointerId !== this.stickPointerId) return;
        if (e.cancelable) e.preventDefault();

        const dx = e.clientX - this.originX;
        const dy = e.clientY - this.originY;
        const dist = Math.hypot(dx, dy);
        const angle = Math.atan2(dy, dx);

        // Clamped Dynamic Leash: Slide origin within zone bounds (DEF-27-07)
        if (dist > this.maxRadius) {
          const excess = dist - this.maxRadius;
          const rect = this.zoneRect || zone.getBoundingClientRect();
          const newOrigX = this.originX + Math.cos(angle) * excess;
          const newOrigY = this.originY + Math.sin(angle) * excess;
          const margin = 30;
          this.originX = Math.max(rect.left + margin, Math.min(rect.right - margin, newOrigX));
          this.originY = Math.max(rect.top + margin, Math.min(rect.bottom - margin, newOrigY));
          base.style.left = `${this.originX - rect.left}px`;
          base.style.top = `${this.originY - rect.top}px`;
        }

        // Continuous Radial Deadzone Normalization (DEF-07-04)
        const clampedDist = Math.min(dist, this.maxRadius);
        if (clampedDist < this.deadzone) {
          this.vectorX = 0;
          this.vectorY = 0;
          knob.style.transform = 'translate(-50%, -50%)';
        } else {
          const normalizedMagnitude = (clampedDist - this.deadzone) / (this.maxRadius - this.deadzone);
          const visualDist = this.deadzone + normalizedMagnitude * (this.maxRadius - this.deadzone);
          const knobX = Math.cos(angle) * visualDist;
          const knobY = Math.sin(angle) * visualDist;
          knob.style.transform = `translate(calc(-50% + ${knobX}px), calc(-50% + ${knobY}px))`;

          this.vectorX = +(Math.cos(angle) * normalizedMagnitude).toFixed(3);
          this.vectorY = +(Math.sin(angle) * normalizedMagnitude).toFixed(3);
        }

        this.syncInputs();
      });

      const releaseStick = (e) => {
        if (e.pointerId !== this.stickPointerId) return;
        try { zone.releasePointerCapture(e.pointerId); } catch (_) {}
        this.stickPointerId = null;
        base.style.display = 'none';
        knob.style.transform = 'translate(-50%, -50%)';
        this.vectorX = 0;
        this.vectorY = 0;
        this.syncInputs();
      };

      zone.addEventListener('pointerup', releaseStick);
      zone.addEventListener('pointercancel', releaseStick);
    }

    // ── Sliding Button Zone: Multi-Touch Isolation & Thumb-Rolling Support (DEF-27-02, DEF-TC-06) ──
    const actionsZone = this.element.querySelector('.tc-actions');
    const btnA = this.element.querySelector('#tc-btn-a');
    const btnB = this.element.querySelector('#tc-btn-b');

    const hitTestButton = (clientX, clientY) => {
      if (btnA) {
        const rA = btnA.getBoundingClientRect();
        if (clientX >= rA.left && clientX <= rA.right && clientY >= rA.top && clientY <= rA.bottom) return 'a';
      }
      if (btnB) {
        const rB = btnB.getBoundingClientRect();
        if (clientX >= rB.left && clientX <= rB.right && clientY >= rB.top && clientY <= rB.bottom) return 'b';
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
          this.dispatchDeepKey(oldBtn === 'a' ? ' ' : 'Shift', 'keyup');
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
          this.dispatchDeepKey(newBtn === 'a' ? ' ' : 'Shift', 'keydown');
          if (typeof navigator !== 'undefined' && navigator.vibrate) {
            try { navigator.vibrate(10); } catch (_) {}
          }
        }
      } else {
        this.pointerButtonMap.delete(pointerId);
      }

      this.activeButtons.action = this.buttonPointers.a.size > 0 || this.buttonPointers.b.size > 0;
      this.dispatchGamepadInput();
    };

    if (actionsZone) {
      actionsZone.addEventListener('pointerdown', (e) => {
        if (e.cancelable) e.preventDefault();
        try { actionsZone.setPointerCapture(e.pointerId); } catch (_) {}
        const target = hitTestButton(e.clientX, e.clientY);
        updatePointerAssignment(e.pointerId, target);
      });
      actionsZone.addEventListener('pointermove', (e) => {
        if (!this.pointerButtonMap.has(e.pointerId) && !hitTestButton(e.clientX, e.clientY)) return;
        if (e.cancelable) e.preventDefault();
        const target = hitTestButton(e.clientX, e.clientY);
        updatePointerAssignment(e.pointerId, target);
      });
      const releaseActions = (e) => {
        try { actionsZone.releasePointerCapture(e.pointerId); } catch (_) {}
        updatePointerAssignment(e.pointerId, null);
      };
      actionsZone.addEventListener('pointerup', releaseActions);
      actionsZone.addEventListener('pointercancel', releaseActions);
    }

    // ── Preferences Listeners ──────────────────────────────────────────
    this.element.querySelector('#tc-flip')?.addEventListener('click', () => {
      this.flipped = !this.flipped;
      this.element.querySelector('.tc-container')?.classList.toggle('flipped', this.flipped);
    });

    this.element.querySelector('#tc-opacity')?.addEventListener('input', (e) => {
      this.opacity = e.target.value;
      const c = this.element.querySelector('.tc-container');
      if (c) c.style.opacity = this.opacity;
    });

    this.element.querySelector('#tc-close')?.addEventListener('click', () => this.hide());

    this._onBlur = () => this.hide();
    window.addEventListener('blur', this._onBlur);
  }

  /**
   * Synchronizes virtual thumbstick vector to directional keyboard events and gamepad messages
   */
  syncInputs() {
    const threshold = 0.35;
    const up = this.vectorY < -threshold;
    const down = this.vectorY > threshold;
    const left = this.vectorX < -threshold;
    const right = this.vectorX > threshold;

    const desiredKeys = new Set();
    if (up) desiredKeys.add('ArrowUp');
    if (down) desiredKeys.add('ArrowDown');
    if (left) desiredKeys.add('ArrowLeft');
    if (right) desiredKeys.add('ArrowRight');

    // Release unpressed keys
    for (const key of this.activeKeys) {
      if (!desiredKeys.has(key)) {
        this.dispatchDeepKey(key, 'keyup');
        this.activeKeys.delete(key);
      }
    }

    // Press new keys
    for (const key of desiredKeys) {
      if (!this.activeKeys.has(key)) {
        this.dispatchDeepKey(key, 'keydown');
        this.activeKeys.add(key);
      }
    }

    this.dispatchGamepadInput();
  }

  /**
   * Deep-tree keyboard event dispatch targeting iframe document/activeElement (DEF-07-03, DEF-27-04)
   * Cross-origin security guarded to eliminate Realm SecurityError DOMException.
   */
  dispatchDeepKey(key, type) {
    const iframe = document.getElementById('nexora-game-frame');
    if (!iframe || !iframe.contentWindow) return;

    let target = null;
    try {
      const targetDoc = iframe.contentDocument || iframe.contentWindow.document;
      if (targetDoc) {
        target = targetDoc.activeElement || targetDoc.body || targetDoc.documentElement;
      }
    } catch (_) {}

    // Security Guard (DEF-27-04): If iframe is cross-origin or sandboxed without allow-same-origin,
    // accessing contentDocument throws or returns null. Dispatching an event constructed in the
    // parent realm via contentWindow.dispatchEvent throws a fatal SecurityError DOMException.
    // In cross-origin scenarios, inputs are securely transferred via postMessage in dispatchGamepadInput().
    if (!target) return;

    const KEY_CODES = {
      'ArrowUp': 38, 'ArrowDown': 40, 'ArrowLeft': 37, 'ArrowRight': 39,
      'w': 87, 's': 83, 'a': 65, 'd': 68, ' ': 32, 'Shift': 16,
      'Enter': 13, 'Escape': 27
    };

    let code = key;
    if (key === ' ') code = 'Space';
    else if (key === 'Shift') code = 'ShiftLeft';
    else if (key.length === 1) code = `Key${key.toUpperCase()}`;

    try {
      const evt = new KeyboardEvent(type, {
        key: key,
        code: code,
        bubbles: true,
        cancelable: true,
        composed: true
      });

      const legacy = KEY_CODES[key] || (key.length === 1 ? key.toUpperCase().charCodeAt(0) : 0);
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
      iframe.contentWindow.postMessage({
        type: 'NEXORA_GAMEPAD_INPUT',
        payload: payload
      }, '*');
    } catch (_) {}
  }

  show() {
    this.element.classList.remove('hidden');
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
      if (base) base.style.display = 'none';
      const knob = this.element.querySelector('#tc-joystick-knob');
      if (knob) knob.style.transform = 'translate(-50%, -50%)';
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
    if (this._onBlur) {
      window.removeEventListener('blur', this._onBlur);
      this._onBlur = null;
    }
    if (this.element && this.element.parentNode) {
      this.element.parentNode.removeChild(this.element);
    }
  }
}
