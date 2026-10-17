/**
 * Nexora Virtual Analog Touch Controller Component
 * Mobile-first responsive touch controls with floating virtual analog thumbstick:
 * - Dynamic touch origin with auto-recentering
 * - Deadzone filtering (< 10px) to prevent unwanted drift
 * - Normalized directional vector clamping ([-1.0, 1.0])
 * - Smooth touch-end reset
 * - Dispatches NEXORA_GAMEPAD_INPUT postMessage contract
 * - Dual-maps directional vectors to simulated WASD & ArrowKey KeyboardEvents for standard catalog games
 * - Tactile on-screen action buttons (A, B) with spring compression & haptic feedback
 */

export class TouchController {
  constructor() {
    this.element = document.createElement('div');
    this.element.id = 'touch-controller-hud';
    this.element.className = 'touch-controller hidden';
    this.opacity = 0.65;
    this.flipped = false;

    // Joystick state
    this.isDraggingStick = false;
    this.originX = 0;
    this.originY = 0;
    this.vectorX = 0;
    this.vectorY = 0;
    this.maxRadius = 45;
    this.deadzone = 10;

    // Active button states
    this.activeButtons = {
      a: false,
      b: false,
      action: false
    };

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
    document.body.appendChild(this.element);
    this.bindEvents();
  }

  render() {
    this.element.innerHTML = `
      <div class="tc-container ${this.flipped ? 'flipped' : ''}" style="opacity: ${this.opacity}">
        <!-- Floating Virtual Analog Thumbstick Zone -->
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

        <!-- Controller Configuration Header -->
        <div class="tc-controls">
          <button id="tc-flip" class="tc-hud-btn" title="Flip controller layout">FLIP</button>
          <div class="tc-opacity-wrapper">
            <input type="range" id="tc-opacity" min="0.1" max="1" step="0.05" value="${this.opacity}" title="Controller Opacity">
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

    // ── Virtual Analog Thumbstick Touch Handlers ──────────────────

    const handleStickStart = (clientX, clientY) => {
      this.isDraggingStick = true;
      const rect = base.getBoundingClientRect();
      this.originX = rect.left + rect.width / 2;
      this.originY = rect.top + rect.height / 2;

      handleStickMove(clientX, clientY);
    };

    const handleStickMove = (clientX, clientY) => {
      if (!this.isDraggingStick) return;

      const deltaX = clientX - this.originX;
      const deltaY = clientY - this.originY;
      const distance = Math.hypot(deltaX, deltaY);

      if (distance < this.deadzone) {
        this.vectorX = 0;
        this.vectorY = 0;
        if (knob) knob.style.transform = 'translate(0px, 0px)';
      } else {
        const clampedDist = Math.min(distance, this.maxRadius);
        const angle = Math.atan2(deltaY, deltaX);
        const knobX = Math.cos(angle) * clampedDist;
        const knobY = Math.sin(angle) * clampedDist;

        if (knob) {
          knob.style.transform = `translate(${knobX}px, ${knobY}px) scale(0.95)`;
        }

        // Normalized vectors clamped to [-1.0, 1.0]
        this.vectorX = +(knobX / this.maxRadius).toFixed(3);
        this.vectorY = +(knobY / this.maxRadius).toFixed(3);
      }

      this.syncInputs();
    };

    const handleStickEnd = () => {
      if (!this.isDraggingStick) return;
      this.isDraggingStick = false;
      this.vectorX = 0;
      this.vectorY = 0;

      if (knob) {
        knob.style.transform = 'translate(0px, 0px)';
      }

      this.syncInputs();
    };

    // Touch Event Bindings for Joystick
    if (zone) {
      zone.addEventListener('touchstart', (e) => {
        e.preventDefault();
        const touch = e.touches[0];
        handleStickStart(touch.clientX, touch.clientY);
      }, { passive: false });

      zone.addEventListener('touchmove', (e) => {
        e.preventDefault();
        const touch = e.touches[0];
        handleStickMove(touch.clientX, touch.clientY);
      }, { passive: false });

      zone.addEventListener('touchend', (e) => {
        e.preventDefault();
        handleStickEnd();
      }, { passive: false });

      zone.addEventListener('touchcancel', (e) => {
        e.preventDefault();
        handleStickEnd();
      }, { passive: false });

      // Mouse Fallback for Testing / Debugging
      zone.addEventListener('mousedown', (e) => {
        handleStickStart(e.clientX, e.clientY);
        const onMouseMove = (moveEvt) => handleStickMove(moveEvt.clientX, moveEvt.clientY);
        const onMouseUp = () => {
          handleStickEnd();
          window.removeEventListener('mousemove', onMouseMove);
          window.removeEventListener('mouseup', onMouseUp);
        };
        window.addEventListener('mousemove', onMouseMove);
        window.addEventListener('mouseup', onMouseUp);
      });
    }

    // ── Tactile Action Buttons ────────────────────────────────────

    const setupActionButton = (btn, key, buttonProp) => {
      if (!btn) return;

      const press = (e) => {
        if (e.cancelable) e.preventDefault();
        btn.classList.add('active');
        this.activeButtons[buttonProp] = true;
        this.activeButtons.action = true;

        if (navigator.vibrate) {
          try { navigator.vibrate(15); } catch {}
        }

        this.dispatchKeyEvent(key, 'keydown');
        this.dispatchGamepadInput();
      };

      const release = (e) => {
        if (e.cancelable) e.preventDefault();
        btn.classList.remove('active');
        this.activeButtons[buttonProp] = false;
        this.activeButtons.action = this.activeButtons.a || this.activeButtons.b;

        this.dispatchKeyEvent(key, 'keyup');
        this.dispatchGamepadInput();
      };

      btn.addEventListener('touchstart', press, { passive: false });
      btn.addEventListener('touchend', release, { passive: false });
      btn.addEventListener('touchcancel', release, { passive: false });

      btn.addEventListener('mousedown', press);
      btn.addEventListener('mouseup', release);
      btn.addEventListener('mouseleave', release);
    };

    const btnA = this.element.querySelector('#tc-btn-a');
    const btnB = this.element.querySelector('#tc-btn-b');
    setupActionButton(btnA, ' ', 'a');
    setupActionButton(btnB, 'Shift', 'b');

    // ── Controller Preferences ────────────────────────────────────

    const flipBtn = this.element.querySelector('#tc-flip');
    if (flipBtn) {
      flipBtn.addEventListener('click', () => {
        this.flipped = !this.flipped;
        const container = this.element.querySelector('.tc-container');
        if (container) container.classList.toggle('flipped', this.flipped);
      });
    }

    const opacitySlider = this.element.querySelector('#tc-opacity');
    if (opacitySlider) {
      opacitySlider.addEventListener('input', (e) => {
        this.opacity = e.target.value;
        const container = this.element.querySelector('.tc-container');
        if (container) container.style.opacity = this.opacity;
      });
    }

    const closeBtn = this.element.querySelector('#tc-close');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => this.hide());
    }
  }

  /**
   * Synchronizes virtual thumbstick vector to directional keyboard events and gamepad messages
   */
  syncInputs() {
    const threshold = 0.32;
    const up = this.vectorY < -threshold;
    const down = this.vectorY > threshold;
    const left = this.vectorX < -threshold;
    const right = this.vectorX > threshold;

    const desiredKeys = new Set();
    if (up) { desiredKeys.add('ArrowUp'); desiredKeys.add('w'); }
    if (down) { desiredKeys.add('ArrowDown'); desiredKeys.add('s'); }
    if (left) { desiredKeys.add('ArrowLeft'); desiredKeys.add('a'); }
    if (right) { desiredKeys.add('ArrowRight'); desiredKeys.add('d'); }

    // Release keys no longer active
    for (const key of this.activeKeys) {
      if (!desiredKeys.has(key)) {
        this.dispatchKeyEvent(key, 'keyup');
        this.activeKeys.delete(key);
      }
    }

    // Press new keys
    for (const key of desiredKeys) {
      if (!this.activeKeys.has(key)) {
        this.dispatchKeyEvent(key, 'keydown');
        this.activeKeys.add(key);
      }
    }

    this.dispatchGamepadInput();
  }

  /**
   * Emits simulated keyboard event to iframe contentWindow
   * @param {string} key
   * @param {'keydown'|'keyup'} type
   */
  dispatchKeyEvent(key, type) {
    const iframe = document.getElementById('nexora-game-frame');
    if (!iframe || !iframe.contentWindow) return;

    let code = key;
    if (key === ' ') code = 'Space';
    else if (key === 'Shift') code = 'ShiftLeft';
    else if (key.length === 1) code = `Key${key.toUpperCase()}`;

    try {
      const evt = new KeyboardEvent(type, {
        key: key,
        code: code,
        bubbles: true,
        cancelable: true
      });
      iframe.contentWindow.dispatchEvent(evt);
    } catch {
      // Disregard cross-frame security exceptions if sandboxed
    }
  }

  /**
   * Emits NEXORA_GAMEPAD_INPUT postMessage payload
   */
  dispatchGamepadInput() {
    const iframe = document.getElementById('nexora-game-frame');
    if (!iframe || !iframe.contentWindow) return;

    const payload = {
      x: this.vectorX,
      y: this.vectorY,
      up: this.vectorY < -0.32,
      down: this.vectorY > 0.32,
      left: this.vectorX < -0.32,
      right: this.vectorX > 0.32,
      buttons: { ...this.activeButtons }
    };

    try {
      iframe.contentWindow.postMessage({
        type: 'NEXORA_GAMEPAD_INPUT',
        payload: payload
      }, '*');
    } catch {}
  }

  show() {
    this.element.classList.remove('hidden');
  }

  hide() {
    this.element.classList.add('hidden');
    // Release any lingering active keys
    for (const key of this.activeKeys) {
      this.dispatchKeyEvent(key, 'keyup');
    }
    this.activeKeys.clear();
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
    if (this.element && this.element.parentNode) {
      this.element.parentNode.removeChild(this.element);
    }
  }
}
