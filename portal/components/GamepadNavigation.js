/**
 * File: portal/components/GamepadNavigation.js
 * Nexora Spatial Gamepad Navigation Engine
 * Provides 10-foot console & Steam Deck couch browsing for the NexoraPlay portal shell.
 * (Domain 27: DEF-27-01, DEF-27-06, DEF-27-12, DEF-27-13)
 */

import { showToast } from './Toast.js';
import { i18n } from '../utils/i18n.js';
import { padWords } from '../utils/padNames.js';

export class GamepadNavigation {
  constructor(router) {
    this.router = router;
    this.isActive = false;
    this.rafId = null;
    this.currentFocusedElement = null;
    this.lastNavTime = 0;
    this.navCooldownMs = 180; // Legacy compatibility reference
    this.initialNavDelayMs = 380; // Two-stage typematic initial hold delay
    this.repeatNavIntervalMs = 95; // Two-stage typematic rapid repeat interval
    this._heldDirection = null;
    this._hasRepeated = false;
    this.deadzone = 0.18; // Radial console-standard deadzone
    this.lastButtonState = {};
    // The marker shows only while the controller is what the player uses, not merely plugged in
    this.shown = true;
    this._told = false;
    this._lastLook = 0;

    this._onOtherInput = this._onOtherInput.bind(this);
    this._onGamepadConnected = this._onGamepadConnected.bind(this);
    this._onGamepadDisconnected = this._onGamepadDisconnected.bind(this);
    this._onRouteChange = this._onRouteChange.bind(this);
    this._onVisibilityChange = this._onVisibilityChange.bind(this);
    this._tick = this._tick.bind(this);
  }

  _isGameRoute(pathOverride = null) {
    const p = pathOverride !== null
      ? String(pathOverride)
      : (typeof window !== 'undefined' && window.location ? String(window.location.pathname || '') : '');
    return /^\/(?:(?:pt-br|[a-z]{2})\/)?game(?:\/|$)/i.test(p);
  }

  _hasConnectedGamepad() {
    if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return false;
    try {
      const raw = navigator.getGamepads() || [];
      return [...raw].some(Boolean);
    } catch (_) {
      return false;
    }
  }

  init() {
    if (typeof window !== 'undefined') {
      window.addEventListener('gamepadconnected', this._onGamepadConnected);
      window.addEventListener('gamepaddisconnected', this._onGamepadDisconnected);
      window.addEventListener('nexora:route', this._onRouteChange);
      window.addEventListener('popstate', this._onRouteChange);
    }
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this._onVisibilityChange);
    }
    this.shown = false;
    for (const type of ['pointermove', 'pointerdown', 'keydown']) window.addEventListener?.(type, this._onOtherInput, { passive: true });

    // Check if a gamepad is already plugged in at boot on a non-game discovery view
    if (!this._isGameRoute() && this._hasConnectedGamepad()) {
      this.start();
    }
  }

  /** A hand on the mouse or the keyboard: the marker leaves until the controller is pressed again. */
  _onOtherInput(e) {
    if (!this.shown || e.isTrusted === false) return;
    this.shown = false;
    if (this.isActive) document.body?.classList.remove('gamepad-mode-active');
    delete document.getElementById?.('nexora-cartridge-frame')?.dataset.pad;
  }

  /** True when the marker was already on the page; a first press only brings it, so nothing opens by surprise. */
  _show() {
    if (this.shown) return true;
    this.shown = true;
    document.body?.classList.add('gamepad-mode-active');
    this.ensureFocus();
    if (this.currentFocusedElement) this.setFocus(this.currentFocusedElement);
    if (!this._told) {
      this._told = true;
      showToast(i18n.t('player.pad_site', padWords()));
    }
    return false;
  }

  _onRouteChange(e) {
    // Release any detached DOM reference immediately on route transition (DEF-27-13)
    this.clearVisualFocus();

    const routePath = e?.detail?.path || null;
    if (this._isGameRoute(routePath)) {
      this.stop();
      return;
    }

    if (this._hasConnectedGamepad()) {
      this.start();
    }
  }

  _onVisibilityChange() {
    if (typeof document !== 'undefined' && document.hidden) {
      this.stop();
      return;
    }
    if (!this._isGameRoute() && this._hasConnectedGamepad()) {
      this.start();
    }
  }

  _onGamepadConnected(e) {
    console.info(`[GamepadNav] Controller connected: ${e.gamepad?.id || 'Unknown Gamepad'}`);
    if (!this._isGameRoute()) {
      this.start();
    }
  }

  _onGamepadDisconnected(e) {
    console.info(`[GamepadNav] Controller disconnected: ${e.gamepad?.id || 'Unknown Gamepad'}`);
    this._heldDirection = null;
    this._hasRepeated = false;
    this.lastButtonState = {};
    if (!this._hasConnectedGamepad()) {
      this.stop();
    }
  }

  start() {
    if (this.isActive) return;
    if (this._isGameRoute()) return;
    if (typeof document !== 'undefined' && document.hidden) return;

    this.isActive = true;
    if (this.shown) document.body?.classList.add('gamepad-mode-active');
    this.ensureFocus();
    this.rafId = requestAnimationFrame(this._tick);
  }

  stop() {
    this.isActive = false;
    this._heldDirection = null;
    this._hasRepeated = false;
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
    if (!this.isActive) {
      this.rafId = null;
      return;
    }

    // Halt shell RAF loop immediately when on /game/* or hidden tab (zero 120Hz zombie RAF)
    if (this._isGameRoute() || (typeof document !== 'undefined' && document.hidden)) {
      this.stop();
      return;
    }

    const raw = (typeof navigator !== 'undefined' && navigator.getGamepads) ? navigator.getGamepads() : [];
    const gp = [...raw].find(Boolean);

    if (!gp) {
      // Stop loop cleanly when no controller is active; resumes on gamepadconnected / route change
      this.stop();
      return;
    }

    if (this._pageHolds(gp)) {
      this._processGamepad(gp);
      // A new page or a window that opened or closed: the marker goes there without a press
      const now = performance.now();
      if (this.shown && this.isActive && now - this._lastLook > 200) {
        this._lastLook = now;
        this.ensureFocus();
      }
    }

    if (this.isActive) {
      this.rafId = requestAnimationFrame(this._tick);
    }
  }

  /**
   * On the page of a made game the controller is the game's. Both shoulder buttons (or Select and Start)
   * together hand it to the page, for its buttons and the way out; the same or B hands it back.
   */
  _pageHolds(gp) {
    const frame = document.getElementById?.('nexora-cartridge-frame');
    if (!frame) return true;
    const down = (n) => Boolean(gp.buttons?.[n]?.pressed);
    const both = down(16) || (down(4) && down(5)) || (down(8) && down(9));
    const pressed = both && !this._both;
    this._both = both;
    if (pressed) {
      if (frame.dataset.pad === 'page') {
        this._giveBack(frame);
      } else {
        frame.dataset.pad = 'page';
        this.shown = true;
        document.body.classList.add('gamepad-mode-active');
        this.setFocus(document.getElementById('cartridge-fullscreen-btn') || this.getFocusableElements()[0]);
        showToast(i18n.t('player.pad_menu', padWords()));
      }
    } else if (frame.dataset.pad === 'page' && document.activeElement === frame) {
      this._giveBack(frame); // the player went back into it with the mouse
    } else if (!this._toldGame && frame.dataset.pad !== 'page' && gp.buttons?.some((b) => b?.pressed)) {
      this._toldGame = true;
      showToast(i18n.t('player.pad_game'));
    }
    if (both || frame.dataset.pad !== 'page') {
      // What is held now is no fresh press for the page later
      ['btnA', 'btnB', 'btnLB', 'btnRB', 'btnStart'].forEach((name) => { this.lastButtonState[name] = true; });
      return false;
    }
    return true;
  }

  _giveBack(frame) {
    delete frame.dataset.pad;
    this.clearVisualFocus();
    this.shown = false;
    document.body.classList.remove('gamepad-mode-active');
    frame.focus({ preventScroll: true });
  }

  _processGamepad(gp) {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const buttons = gp.buttons || [];
    const axes = gp.axes || [];

    // 1. Directional Navigation (D-Pad & Continuous Radial Left Stick)
    const ax0 = axes[0] || 0;
    const ax1 = axes[1] || 0;
    const stickMag = Math.hypot(ax0, ax1);
    const stickActive = stickMag > this.deadzone;
    const stickHoriz = stickActive && Math.abs(ax0) >= Math.abs(ax1);
    const stickVert = stickActive && Math.abs(ax1) > Math.abs(ax0);

    const dUp = !!buttons[12]?.pressed || (stickVert && ax1 < 0);
    const dDown = !!buttons[13]?.pressed || (stickVert && ax1 > 0);
    const dLeft = !!buttons[14]?.pressed || (stickHoriz && ax0 < 0);
    const dRight = !!buttons[15]?.pressed || (stickHoriz && ax0 > 0);

    const dir = dUp ? 'up' : (dDown ? 'down' : (dLeft ? 'left' : (dRight ? 'right' : null)));

    if (!dir) {
      this._heldDirection = null;
      this._hasRepeated = false;
    } else if (dir !== this._heldDirection) {
      if (now - this.lastNavTime > 40 && this._show()) {
        this.navigate(dir);
        this.lastNavTime = now;
      }
      this._heldDirection = dir;
      this._hasRepeated = false;
    } else {
      const delay = this._hasRepeated ? this.repeatNavIntervalMs : this.initialNavDelayMs;
      if (now - this.lastNavTime >= delay) {
        this.navigate(dir);
        this.lastNavTime = now;
        this._hasRepeated = true;
      }
    }

    // 2. Button A: Activate / Click
    const btnA = !!buttons[0]?.pressed;
    if (btnA && !this.lastButtonState.btnA && this._show()) {
      this.activateCurrent();
    }
    this.lastButtonState.btnA = btnA;

    // 3. Button B: Back / Close Modal
    const btnB = !!buttons[1]?.pressed;
    if (btnB && !this.lastButtonState.btnB) {
      this.handleBack();
    }
    this.lastButtonState.btnB = btnB;

    // 4. Bumpers: LB (4) / RB (5) Category Cycling (suppressed while a modal is open)
    const btnLB = !!buttons[4]?.pressed;
    if (btnLB && !this.lastButtonState.btnLB && !this._getActiveModal()) {
      this.cycleCategory(-1);
    }
    this.lastButtonState.btnLB = btnLB;

    const btnRB = !!buttons[5]?.pressed;
    if (btnRB && !this.lastButtonState.btnRB && !this._getActiveModal()) {
      this.cycleCategory(1);
    }
    this.lastButtonState.btnRB = btnRB;

    // 5. Triggers: LT (6) / RT (7) Page Scrolling
    const lt = (buttons[6]?.value !== undefined) ? buttons[6].value : (buttons[6]?.pressed ? 1 : 0);
    const rt = (buttons[7]?.value !== undefined) ? buttons[7].value : (buttons[7]?.pressed ? 1 : 0);
    const activeModal = this._getActiveModal();
    const scrollTarget = activeModal || document.querySelector('.main-viewport') || window;
    if (lt > 0.15 && typeof scrollTarget?.scrollBy === 'function') {
      scrollTarget.scrollBy({ top: -Math.round(lt * 25), behavior: 'auto' });
    }
    if (rt > 0.15 && typeof scrollTarget?.scrollBy === 'function') {
      scrollTarget.scrollBy({ top: Math.round(rt * 25), behavior: 'auto' });
    }

    // 6. Start / Options (9): Open Command Palette / Search
    const btnStart = !!buttons[9]?.pressed;
    if (btnStart && !this.lastButtonState.btnStart) {
      if (window.commandPalette && typeof window.commandPalette.toggle === 'function') {
        window.commandPalette.toggle();
      } else if (typeof window.openCommandPalette === 'function') {
        window.openCommandPalette();
      }
    }
    this.lastButtonState.btnStart = btnStart;
  }

  _isNodeVisible(el) {
    if (!el) return false;
    if (el.disabled || el.hidden || el.inert) return false;
    if (typeof el.hasAttribute === 'function' && (el.hasAttribute('disabled') || el.hasAttribute('hidden') || el.hasAttribute('inert'))) return false;
    if (typeof el.getAttribute === 'function' && el.getAttribute('aria-hidden') === 'true') return false;
    if (el.classList?.contains('hidden')) return false;
    if (el.style?.display === 'none' || el.style?.visibility === 'hidden') return false;
    if (el.closest?.('.hidden, [hidden], [inert], [aria-hidden="true"]')) return false;
    if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
      try {
        const cs = window.getComputedStyle(el);
        if (cs && (cs.display === 'none' || cs.visibility === 'hidden')) return false;
      } catch (_) {}
    }
    return true;
  }

  _getActiveModal() {
    if (typeof document === 'undefined' || typeof document.querySelectorAll !== 'function') return null;
    const modalSelector = [
      '#nexora-consent-modal',
      '#share-card-modal',
      '#command-palette-modal',
      '#daily-quests-modal',
      '#nexora-level-up-overlay',
      '[role="dialog"][aria-modal="true"]',
      '.modal.show',
      '.command-palette-overlay.show',
      '.profile-modal.show',
      '.daily-quests-modal.show'
    ].join(', ');

    const candidates = Array.from(document.querySelectorAll(modalSelector));
    let active = null;
    for (const modal of candidates) {
      if (!this._isNodeVisible(modal)) continue;
      if (typeof modal.getBoundingClientRect === 'function') {
        const rect = modal.getBoundingClientRect();
        if (rect && (rect.width <= 0 || rect.height <= 0)) continue;
      }
      active = modal;
    }
    return active;
  }

  _getFocusableEntries() {
    if (typeof document === 'undefined') return [];
    const selector = [
      'a[data-link]',
      'a[href]:not([tabindex="-1"])',
      'button:not([disabled])',
      '.game-card',
      '.category-pill',
      '.theme-dot',
      'input:not([disabled]):not([type="hidden"])',
      'select:not([disabled])',
      'textarea:not([disabled])',
      '[tabindex="0"]'
    ].join(', ');

    const activeModal = this._getActiveModal();
    const root = activeModal || document;
    if (typeof root.querySelectorAll !== 'function') return [];

    const entries = [];
    for (const el of Array.from(root.querySelectorAll(selector))) {
      if (el.classList?.contains('skip-link')) continue;
      if (el.classList?.contains('game-card') && el.querySelector?.('a.game-card-link')) continue;
      if (typeof el.getAttribute === 'function' && el.getAttribute('tabindex') === '-1') continue;
      if (!this._isNodeVisible(el)) continue;
      const rect = typeof el.getBoundingClientRect === 'function' ? el.getBoundingClientRect() : null;
      if (!rect || rect.width <= 0 || rect.height <= 0) continue;
      entries.push({ el, rect });
    }
    return entries;
  }

  getFocusableElements() {
    return this._getFocusableEntries().map(entry => entry.el);
  }

  ensureFocus() {
    const activeModal = this._getActiveModal();
    const isConnected = this.currentFocusedElement &&
      this.currentFocusedElement.isConnected !== false &&
      (!document.body || document.body.contains(this.currentFocusedElement)) &&
      this._isNodeVisible(this.currentFocusedElement) &&
      (!activeModal || (typeof activeModal.contains === 'function' && activeModal.contains(this.currentFocusedElement)));

    if (isConnected) return;

    if (this.currentFocusedElement) {
      this.clearVisualFocus();
    }

    // Where the page put the focus (the button of a window that closed), else the page's own first
    // choice, not the logo above it
    const focusables = this.getFocusableElements();
    const page = document.getElementById?.('app-viewport-mount');
    const target = focusables.find((el) => el === document.activeElement)
      || (!activeModal && page && focusables.find((el) => page.contains(el)))
      || focusables[0];
    if (target) this.setFocus(target);
  }

  setFocus(el) {
    if (this.currentFocusedElement) {
      this.currentFocusedElement.classList.remove('gamepad-focused');
    }
    this.currentFocusedElement = el || null;
    if (el) {
      el.classList.add('gamepad-focused');
      if (!this.shown) return; // only noted: a controller lying on the table moves neither page nor focus
      try { el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' }); } catch (_) {}
      try { el.focus({ preventScroll: true }); } catch (_) {}
      // A shelf that fills in while the page glides can push the marker off the screen: bring it back
      clearTimeout(this._settle);
      this._settle = setTimeout(() => {
        if (this.currentFocusedElement !== el || !this.shown || !el.isConnected) return;
        const r = el.getBoundingClientRect?.();
        if (r && (r.bottom <= 0 || r.top >= window.innerHeight)) { try { el.scrollIntoView({ behavior: 'auto', block: 'center', inline: 'nearest' }); } catch (_) {} }
      }, 700);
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
    if (!['up', 'down', 'left', 'right'].includes(direction)) return;

    const allEntries = this._getFocusableEntries();
    const curEntry = allEntries.find(entry => entry.el === this.currentFocusedElement);
    const cur = curEntry ? curEntry.rect : this.currentFocusedElement.getBoundingClientRect();
    const entries = allEntries.filter(entry => entry.el !== this.currentFocusedElement);
    let bestNode = null;
    let bestScore = Infinity;

    // On a made game's page the frame parts the bar from the way back above it: up leads there from every button
    if (direction === 'up' && this.currentFocusedElement.closest?.('.control-btn')) {
      const back = document.querySelector('.cartridge-top-bar .player-back-link');
      if (back && entries.some((entry) => entry.el === back)) { this.setFocus(back); return; }
    }

    for (const { el: node, rect: cand } of entries) {
      let primaryDist = 0;
      let orthoDisplacement = 0;
      let overlap = 0;

      if (direction === 'left') {
        if (cand.right > cur.left + 2) continue;
        primaryDist = Math.max(0, cur.left - cand.right);
        overlap = Math.max(0, Math.min(cur.bottom, cand.bottom) - Math.max(cur.top, cand.top));
        orthoDisplacement = overlap > 0 ? 0 : Math.min(Math.abs(cur.top - cand.bottom), Math.abs(cur.bottom - cand.top));
      } else if (direction === 'right') {
        if (cand.left < cur.right - 2) continue;
        primaryDist = Math.max(0, cand.left - cur.right);
        overlap = Math.max(0, Math.min(cur.bottom, cand.bottom) - Math.max(cur.top, cand.top));
        orthoDisplacement = overlap > 0 ? 0 : Math.min(Math.abs(cur.top - cand.bottom), Math.abs(cur.bottom - cand.top));
      } else if (direction === 'up') {
        if (cand.bottom > cur.top + 2) continue;
        primaryDist = Math.max(0, cur.top - cand.bottom);
        overlap = Math.max(0, Math.min(cur.right, cand.right) - Math.max(cur.left, cand.left));
        orthoDisplacement = overlap > 0 ? 0 : Math.min(Math.abs(cur.left - cand.right), Math.abs(cur.right - cand.left));
      } else if (direction === 'down') {
        if (cand.top < cur.bottom - 2) continue;
        primaryDist = Math.max(0, cand.top - cur.bottom);
        overlap = Math.max(0, Math.min(cur.right, cand.right) - Math.max(cur.left, cand.left));
        orthoDisplacement = overlap > 0 ? 0 : Math.min(Math.abs(cur.left - cand.right), Math.abs(cur.right - cand.left));
      }

      // W3C CSS Spatial Navigation Metric: edge distance + orthogonal penalty - overlap bonus
      const overlapBonus = Math.sqrt(overlap);
      const score = primaryDist + (orthoDisplacement * 2.5) - overlapBonus;

      if (score < bestScore) {
        bestScore = score;
        bestNode = node;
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
    this.ensureFocus();
    if (!this.currentFocusedElement) return;
    const pressed = this.currentFocusedElement;
    pressed.click();
    // Full screen and Restart are about the game: it gets the controller back
    const frame = document.getElementById?.('nexora-cartridge-frame');
    if (frame && /^cartridge-(?:fullscreen|restart)-btn$/.test(pressed.id)) this._giveBack(frame);
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      try { navigator.vibrate(12); } catch (_) {}
    }
  }

  handleBack() {
    // 1. Close topmost open modal or command palette overlay
    const openModal = this._getActiveModal();
    if (openModal) {
      const closeBtn = openModal.querySelector('.close-btn, #cp-close, #cp-close-btn, #modal-close-x, [data-close], #level-up-claim-btn');
      if (closeBtn && typeof closeBtn.click === 'function') {
        closeBtn.click();
      } else {
        openModal.classList.remove('show');
        if (!openModal.classList.contains('hidden')) {
          openModal.classList.add('hidden');
        }
      }
      this.clearVisualFocus();
      return;
    }

    // 2. Close focused search or input
    if (typeof document !== 'undefined' && document.activeElement && (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA')) {
      document.activeElement.blur();
      return;
    }

    const frame = document.getElementById?.('nexora-cartridge-frame');
    if (frame?.dataset.pad === 'page') {
      this._giveBack(frame);
      return;
    }

    // 3. Return to home if on secondary view (exclude root '/' and localized home '/<locale>/')
    if (typeof window !== 'undefined' && window.location) {
      const rawPath = String(window.location.pathname || '/');
      const cleanPath = (this.router && typeof this.router._decomposeLocalePath === 'function')
        ? (this.router._decomposeLocalePath(rawPath)?.cleanPath || '/')
        : (rawPath.replace(/^\/(?:en|es|pt-br|de|fr|tr|ar|ja|hi)(?=\/|$)/i, '') || '/');
      const normalizedClean = cleanPath.replace(/\/+$/, '') || '/';
      if (normalizedClean !== '/') {
        if (this.router && typeof this.router.navigateTo === 'function') {
          const homePath = typeof this.router.localizePath === 'function' ? this.router.localizePath('/') : '/';
          this.router.navigateTo(homePath);
        } else if (this.router && typeof this.router.navigate === 'function') {
          this.router.navigate('/');
        } else {
          window.history.back();
        }
      }
    }
  }

  cycleCategory(offset) {
    if (typeof document === 'undefined') return;
    const kinds = ['.filter-pills .category-pill-tab[data-cat]', '.category-chip', '.header-nav-pill[data-link]'];
    const row = kinds.map((sel) => [...document.querySelectorAll(sel)].filter((el) => this._isNodeVisible(el) && el.getClientRects().length)).find((list) => list.length > 1);
    if (!row) return;
    this._show();
    const at = row.findIndex((el) => el.classList.contains('active') || el.getAttribute('aria-current') === 'page');
    const next = row[(Math.max(at, 0) + offset + row.length) % row.length];
    next.click();
    if (next.isConnected) this.setFocus(next);
  }

  destroy() {
    clearTimeout(this._settle);
    this.stop();
    if (typeof window !== 'undefined') {
      for (const type of ['pointermove', 'pointerdown', 'keydown']) window.removeEventListener?.(type, this._onOtherInput);
      window.removeEventListener('gamepadconnected', this._onGamepadConnected);
      window.removeEventListener('gamepaddisconnected', this._onGamepadDisconnected);
      window.removeEventListener('nexora:route', this._onRouteChange);
      window.removeEventListener('popstate', this._onRouteChange);
    }
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this._onVisibilityChange);
    }
  }
}
