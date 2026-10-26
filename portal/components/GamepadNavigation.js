/**
 * File: portal/components/GamepadNavigation.js
 * Nexora Spatial Gamepad Navigation Engine
 * Provides 10-foot console & Steam Deck couch browsing for the NexoraPlay portal shell.
 * (Domain 27: DEF-27-01)
 */

export class GamepadNavigation {
  constructor(router) {
    this.router = router;
    this.isActive = false;
    this.rafId = null;
    this.currentFocusedElement = null;
    this.lastNavTime = 0;
    this.navCooldownMs = 180; // Input debounce for stick/D-Pad to prevent runaway navigation
    this.deadzone = 0.45;
    this.lastButtonState = {};

    this._onGamepadConnected = this._onGamepadConnected.bind(this);
    this._onGamepadDisconnected = this._onGamepadDisconnected.bind(this);
    this._tick = this._tick.bind(this);
  }

  init() {
    window.addEventListener('gamepadconnected', this._onGamepadConnected);
    window.addEventListener('gamepaddisconnected', this._onGamepadDisconnected);

    // Check if a gamepad is already plugged in at boot
    const initialPads = (typeof navigator !== 'undefined' && navigator.getGamepads) ? navigator.getGamepads() : [];
    if ([...initialPads].some(Boolean)) {
      this.start();
    }
  }

  _onGamepadConnected(e) {
    console.info(`[GamepadNav] Controller connected: ${e.gamepad?.id || 'Unknown Gamepad'}`);
    this.start();
  }

  _onGamepadDisconnected(e) {
    console.info(`[GamepadNav] Controller disconnected: ${e.gamepad?.id || 'Unknown Gamepad'}`);
    const remaining = (typeof navigator !== 'undefined' && navigator.getGamepads) ? navigator.getGamepads() : [];
    if (![...remaining].some(Boolean)) {
      this.stop();
    }
  }

  start() {
    if (this.isActive) return;
    this.isActive = true;
    if (typeof document !== 'undefined' && document.body) {
      document.body.classList.add('gamepad-mode-active');
    }
    this.ensureFocus();
    this.rafId = requestAnimationFrame(this._tick);
  }

  stop() {
    this.isActive = false;
    if (typeof document !== 'undefined' && document.body) {
      document.body.classList.remove('gamepad-mode-active');
    }
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.clearVisualFocus();
  }

  _tick() {
    if (!this.isActive) return;

    // Do not intercept if user is currently inside an active game iframe
    if (typeof window !== 'undefined' && window.location && window.location.pathname.startsWith('/game/')) {
      this.rafId = requestAnimationFrame(this._tick);
      return;
    }

    const raw = (typeof navigator !== 'undefined' && navigator.getGamepads) ? navigator.getGamepads() : [];
    const gp = [...raw].find(Boolean);

    if (gp) {
      this._processGamepad(gp);
    }

    this.rafId = requestAnimationFrame(this._tick);
  }

  _processGamepad(gp) {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const buttons = gp.buttons || [];
    const axes = gp.axes || [];

    // 1. Directional Navigation (D-Pad & Left Stick)
    const ax0 = axes[0] || 0;
    const ax1 = axes[1] || 0;
    const dUp = !!buttons[12]?.pressed || ax1 < -this.deadzone;
    const dDown = !!buttons[13]?.pressed || ax1 > this.deadzone;
    const dLeft = !!buttons[14]?.pressed || ax0 < -this.deadzone;
    const dRight = !!buttons[15]?.pressed || ax0 > this.deadzone;

    if (now - this.lastNavTime > this.navCooldownMs) {
      if (dUp) { this.navigate('up'); this.lastNavTime = now; }
      else if (dDown) { this.navigate('down'); this.lastNavTime = now; }
      else if (dLeft) { this.navigate('left'); this.lastNavTime = now; }
      else if (dRight) { this.navigate('right'); this.lastNavTime = now; }
    }

    // 2. Button A: Activate / Click
    const btnA = !!buttons[0]?.pressed;
    if (btnA && !this.lastButtonState.btnA) {
      this.activateCurrent();
    }
    this.lastButtonState.btnA = btnA;

    // 3. Button B: Back / Close Modal
    const btnB = !!buttons[1]?.pressed;
    if (btnB && !this.lastButtonState.btnB) {
      this.handleBack();
    }
    this.lastButtonState.btnB = btnB;

    // 4. Bumpers: LB (4) / RB (5) Category Cycling
    const btnLB = !!buttons[4]?.pressed;
    if (btnLB && !this.lastButtonState.btnLB) {
      this.cycleCategory(-1);
    }
    this.lastButtonState.btnLB = btnLB;

    const btnRB = !!buttons[5]?.pressed;
    if (btnRB && !this.lastButtonState.btnRB) {
      this.cycleCategory(1);
    }
    this.lastButtonState.btnRB = btnRB;

    // 5. Triggers: LT (6) / RT (7) Page Scrolling
    const lt = (buttons[6]?.value !== undefined) ? buttons[6].value : (buttons[6]?.pressed ? 1 : 0);
    const rt = (buttons[7]?.value !== undefined) ? buttons[7].value : (buttons[7]?.pressed ? 1 : 0);
    const scrollTarget = document.querySelector('.main-viewport') || window;
    if (lt > 0.15) {
      scrollTarget.scrollBy({ top: -Math.round(lt * 25), behavior: 'auto' });
    }
    if (rt > 0.15) {
      scrollTarget.scrollBy({ top: Math.round(rt * 25), behavior: 'auto' });
    }

    // 6. Start / Options (9): Open Command Palette / Search
    const btnStart = !!buttons[9]?.pressed;
    if (btnStart && !this.lastButtonState.btnStart) {
      if (window.commandPalette && typeof window.commandPalette.toggle === 'function') {
        window.commandPalette.toggle();
      }
    }
    this.lastButtonState.btnStart = btnStart;
  }

  getFocusableElements() {
    const selector = [
      'a[data-link]',
      'button:not([disabled])',
      '.game-card',
      '.category-pill',
      '.theme-dot',
      'input:not([disabled])',
      '[tabindex="0"]'
    ].join(', ');

    if (typeof document === 'undefined') return [];
    return Array.from(document.querySelectorAll(selector)).filter(el => {
      if (el.closest('.hidden') || el.style.display === 'none' || el.style.visibility === 'hidden') return false;
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    });
  }

  ensureFocus() {
    if (this.currentFocusedElement && document.body && document.body.contains(this.currentFocusedElement)) return;
    const focusables = this.getFocusableElements();
    if (focusables.length > 0) {
      this.setFocus(focusables[0]);
    }
  }

  setFocus(el) {
    if (this.currentFocusedElement) {
      this.currentFocusedElement.classList.remove('gamepad-focused');
    }
    this.currentFocusedElement = el;
    if (el) {
      el.classList.add('gamepad-focused');
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
      try { el.focus({ preventScroll: true }); } catch (_) {}
    }
  }

  clearVisualFocus() {
    if (this.currentFocusedElement) {
      this.currentFocusedElement.classList.remove('gamepad-focused');
      this.currentFocusedElement = null;
    }
  }

  navigate(direction) {
    this.ensureFocus();
    if (!this.currentFocusedElement) return;

    const currentRect = this.currentFocusedElement.getBoundingClientRect();
    const curCenter = {
      x: currentRect.left + currentRect.width / 2,
      y: currentRect.top + currentRect.height / 2
    };

    const dirVectors = {
      up: { x: 0, y: -1 },
      down: { x: 0, y: 1 },
      left: { x: -1, y: 0 },
      right: { x: 1, y: 0 }
    };
    const targetDir = dirVectors[direction];
    if (!targetDir) return;

    const focusables = this.getFocusableElements().filter(el => el !== this.currentFocusedElement);
    let bestNode = null;
    let bestScore = Infinity;

    for (const node of focusables) {
      const r = node.getBoundingClientRect();
      const nodeCenter = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      const vx = nodeCenter.x - curCenter.x;
      const vy = nodeCenter.y - curCenter.y;
      const dist = Math.hypot(vx, vy);
      if (dist < 1) continue;

      const normVx = vx / dist;
      const normVy = vy / dist;
      const dot = normVx * targetDir.x + normVy * targetDir.y;

      // Must be within forward 120-degree cone (dot > 0.35)
      if (dot > 0.35) {
        const angularPenalty = (1.0 - dot) * 2.5;
        const score = dist * (1.0 + angularPenalty);
        if (score < bestScore) {
          bestScore = score;
          bestNode = node;
        }
      }
    }

    if (bestNode) {
      this.setFocus(bestNode);
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        try { navigator.vibrate(8); } catch (_) {}
      }
    }
  }

  activateCurrent() {
    if (!this.currentFocusedElement) return;
    this.currentFocusedElement.click();
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      try { navigator.vibrate(12); } catch (_) {}
    }
  }

  handleBack() {
    // 1. Close open modal or command palette overlay
    const openModal = document.querySelector('.modal.show, .command-palette-overlay.show, .profile-modal.show, .daily-quests-modal.show');
    if (openModal) {
      const closeBtn = openModal.querySelector('.close-btn, [data-close], #cp-close-btn');
      if (closeBtn) closeBtn.click();
      else openModal.classList.remove('show');
      return;
    }

    // 2. Close focused search or input
    if (document.activeElement && (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA')) {
      document.activeElement.blur();
      return;
    }

    // 3. Return to home if on secondary view
    if (window.location && window.location.pathname !== '/') {
      if (this.router && typeof this.router.navigate === 'function') {
        this.router.navigate('/');
      } else {
        window.history.back();
      }
    }
  }

  cycleCategory(offset) {
    const categoryLinks = Array.from(document.querySelectorAll('.nav-menu a[data-link], .filter-pills a, .category-pill'));
    if (categoryLinks.length === 0) return;
    const activeIdx = categoryLinks.findIndex(l => l.classList.contains('active'));
    let nextIdx = (activeIdx + offset + categoryLinks.length) % categoryLinks.length;
    categoryLinks[nextIdx].click();
    this.setFocus(categoryLinks[nextIdx]);
  }

  destroy() {
    this.stop();
    window.removeEventListener('gamepadconnected', this._onGamepadConnected);
    window.removeEventListener('gamepaddisconnected', this._onGamepadDisconnected);
  }
}
