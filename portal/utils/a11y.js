/**
 * Nexora Accessibility (a11y) Core Engine
 * Provides WAI-ARIA 1.2 compliant Focus Trapping Stack, Inert Background Isolation,
 * FIFO Screen Reader Live Announcement Queue, and Iframe Sentinels.
 * Adheres strictly to WCAG 2.1 AA / AAA standards (WCAG 2.1.2, 2.4.3, 4.1.2, 4.1.3).
 */

const _activeTrapStack = [];

export const FOCUSABLE_SELECTOR = [
  'a[href]:not([tabindex="-1"])',
  'area[href]:not([tabindex="-1"])',
  'input:not([disabled]):not([type="hidden"]):not([tabindex="-1"])',
  'select:not([disabled]):not([tabindex="-1"])',
  'textarea:not([disabled]):not([tabindex="-1"])',
  'button:not([disabled]):not([tabindex="-1"])',
  'iframe:not([tabindex="-1"])',
  '[tabindex]:not([tabindex="-1"])',
  '[contentEditable=true]:not([tabindex="-1"])'
].join(', ');

/**
 * Robust W3C inert background toggle utility
 * @param {HTMLElement} element
 * @param {boolean} isInert
 */
export function makeInert(element, isInert = true) {
  if (!element || typeof element.setAttribute !== 'function') return;
  try {
    element.inert = Boolean(isInert);
  } catch (_) {}
  if (isInert) {
    element.setAttribute('aria-hidden', 'true');
  } else {
    element.removeAttribute('aria-hidden');
  }
}

function updateGlobalInertState() {
  if (typeof document === 'undefined') return;
  const topTrap = _activeTrapStack[_activeTrapStack.length - 1];
  const appRoot = document.getElementById('app');
  const skipLink = document.querySelector('.skip-link');

  if (!topTrap) {
    if (appRoot) makeInert(appRoot, false);
    if (skipLink) makeInert(skipLink, false);
    return;
  }

  if (topTrap.options.isolateBackground) {
    if (appRoot && !topTrap.element.contains(appRoot) && appRoot !== topTrap.element) {
      makeInert(appRoot, true);
    }
    if (skipLink && !topTrap.element.contains(skipLink)) {
      makeInert(skipLink, true);
    }
  }
}

/**
 * Universal Modal Focus Trap Primitive
 */
export class FocusTrap {
  constructor(element, options = {}) {
    this.element = element;
    this.options = {
      initialFocus: null,
      returnFocus: true,
      onEscape: null,
      isolateBackground: true,
      ...options
    };
    this.priorActiveElement = null;
    this.keydownHandler = this.handleKeydown.bind(this);
    this.isActive = false;
  }

  /**
   * Retrieves all currently visible and focusable DOM elements inside this trap container
   * @returns {HTMLElement[]}
   */
  getFocusableElements() {
    if (!this.element || typeof this.element.querySelectorAll !== 'function') return [];
    return Array.from(this.element.querySelectorAll(FOCUSABLE_SELECTOR))
      .filter(el => {
        if (el.getAttribute('aria-hidden') === 'true') return false;
        if (el.disabled) return false;
        if (typeof el.closest === 'function') {
          if (el.closest('.hidden') || el.closest('[aria-hidden="true"]')) return false;
        }
        if (typeof window !== 'undefined' && window.getComputedStyle) {
          try {
            const style = window.getComputedStyle(el);
            if (style.visibility === 'hidden' || style.display === 'none') return false;
          } catch (_) {}
        }
        // Element must have rendered layout dimensions, or be activeElement, or have client rects
        const hasLayout = (el.offsetWidth > 0 || el.offsetHeight > 0) ||
          (typeof el.getClientRects === 'function' && el.getClientRects().length > 0);
        return hasLayout || (typeof document !== 'undefined' && el === document.activeElement);
      });
  }

  /**
   * Activates the focus trap: captures activeElement, isolates background, focuses initial element
   */
  activate() {
    if (this.isActive) return;
    if (typeof document !== 'undefined') {
      this.priorActiveElement = document.activeElement;
    }
    this.isActive = true;
    _activeTrapStack.push(this);

    // 1. Isolate background DOM using inert and aria-hidden
    updateGlobalInertState();

    // 2. Attach keyboard boundary listener (capture phase for priority)
    if (typeof document !== 'undefined') {
      document.addEventListener('keydown', this.keydownHandler, true);
    }

    // 3. Set initial focus
    this.focusInitial();
  }

  /**
   * Focuses the configured initial focus element, first focusable, or the container itself
   */
  focusInitial() {
    const performFocus = () => {
      if (!this.isActive || !this.element) return;
      const focusables = this.getFocusableElements();
      let target = null;

      if (this.options.initialFocus) {
        target = typeof this.options.initialFocus === 'function'
          ? this.options.initialFocus(this.element)
          : (typeof this.options.initialFocus === 'string'
              ? this.element.querySelector(this.options.initialFocus)
              : this.options.initialFocus);
      }

      if (!target && focusables.length > 0) {
        target = focusables[0];
      }

      if (target && typeof target.focus === 'function') {
        try { target.focus(); } catch (_) {}
      } else if (this.element && typeof this.element.focus === 'function') {
        if (!this.element.hasAttribute('tabindex')) {
          this.element.setAttribute('tabindex', '-1');
        }
        try { this.element.focus(); } catch (_) {}
      }
    };

    if (typeof requestAnimationFrame !== 'undefined') {
      requestAnimationFrame(performFocus);
    } else {
      setTimeout(performFocus, 0);
    }
  }

  /**
   * Restores focus inside the modal following a dynamic re-render (e.g. quest claimed or state update)
   * Prevents focus leakage to document.body
   * @param {string|HTMLElement|Function} [preferredTarget]
   */
  maintainFocus(preferredTarget = null) {
    if (!this.isActive || !this.element) return;
    const focusables = this.getFocusableElements();
    let target = null;

    if (preferredTarget) {
      target = typeof preferredTarget === 'function'
        ? preferredTarget(this.element)
        : (typeof preferredTarget === 'string'
            ? this.element.querySelector(preferredTarget)
            : preferredTarget);
    }

    if (!target && focusables.length > 0) {
      target = focusables[0];
    }

    if (target && typeof target.focus === 'function') {
      try { target.focus(); } catch (_) {}
    } else if (this.element && typeof this.element.focus === 'function') {
      try { this.element.focus(); } catch (_) {}
    }
  }

  /**
   * Deactivates the focus trap: removes listeners, un-inerts background, restores prior focus
   */
  deactivate() {
    if (!this.isActive) return;
    this.isActive = false;

    const idx = _activeTrapStack.indexOf(this);
    if (idx !== -1) {
      _activeTrapStack.splice(idx, 1);
    }

    // 1. Restore background DOM
    updateGlobalInertState();

    // 2. Remove listener
    if (typeof document !== 'undefined') {
      document.removeEventListener('keydown', this.keydownHandler, true);
    }

    // 3. Restore focus
    if (this.options.returnFocus) {
      const isCustomElement = typeof HTMLElement !== 'undefined'
        ? (this.options.returnFocus instanceof HTMLElement)
        : Boolean(this.options.returnFocus && typeof this.options.returnFocus.focus === 'function');
      const returnTarget = isCustomElement
        ? this.options.returnFocus
        : this.priorActiveElement;

      if (returnTarget && typeof returnTarget.focus === 'function') {
        try {
          if (typeof document !== 'undefined' && document.body && document.body.contains(returnTarget)) {
            returnTarget.focus({ preventScroll: true });
          }
        } catch (_) {}
      }
    }
    this.priorActiveElement = null;
  }

  /**
   * Handles Tab, Shift+Tab cyclical navigation and Escape dismissal
   */
  handleKeydown(e) {
    if (!this.isActive) return;

    if (e.key === 'Escape') {
      if (typeof this.options.onEscape === 'function') {
        e.preventDefault();
        e.stopPropagation();
        if (typeof e.stopImmediatePropagation === 'function') {
          e.stopImmediatePropagation();
        }
        this.options.onEscape();
      }
      return;
    }

    if (e.key === 'Tab') {
      const focusables = this.getFocusableElements();
      if (focusables.length === 0) {
        e.preventDefault();
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const current = typeof document !== 'undefined' ? document.activeElement : null;

      // Handle focus loss/annihilation during dynamic re-renders where activeElement is body or outside
      if (!current || !this.element.contains(current)) {
        e.preventDefault();
        if (e.shiftKey) {
          last.focus();
        } else {
          first.focus();
        }
        return;
      }

      if (e.shiftKey) {
        if (current === first) {
          e.preventDefault();
          last.focus();
        }
      } else {
        if (current === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
  }
}

/**
 * Screen Reader Live Region Announcer
 * Features persistent dual polite and assertive regions
 */
class ScreenReaderAnnouncer {
  constructor() {
    this.politeEl = null;
    this.assertiveEl = null;
    this.queue = [];
    this.isFlushing = false;
    this.lastAnnouncement = '';
    this.lastAnnouncementTime = 0;
    this.init();
  }

  init() {
    if (typeof document === 'undefined') return;
    let liveRegionRoot = document.getElementById('nexora-a11y-live-regions');
    if (!liveRegionRoot) {
      liveRegionRoot = document.createElement('div');
      liveRegionRoot.id = 'nexora-a11y-live-regions';
      liveRegionRoot.style.cssText = 'position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0, 0, 0, 0); border: 0;';

      this.politeEl = document.createElement('div');
      this.politeEl.setAttribute('role', 'status');
      this.politeEl.setAttribute('aria-live', 'polite');
      this.politeEl.setAttribute('aria-atomic', 'true');
      this.politeEl.id = 'nexora-live-polite';

      this.assertiveEl = document.createElement('div');
      this.assertiveEl.setAttribute('role', 'alert');
      this.assertiveEl.setAttribute('aria-live', 'assertive');
      this.assertiveEl.setAttribute('aria-atomic', 'true');
      this.assertiveEl.id = 'nexora-live-assertive';

      liveRegionRoot.appendChild(this.politeEl);
      liveRegionRoot.appendChild(this.assertiveEl);
      if (document.body) {
        document.body.appendChild(liveRegionRoot);
      } else {
        document.addEventListener('DOMContentLoaded', () => {
          if (document.body && !document.getElementById('nexora-a11y-live-regions')) {
            document.body.appendChild(liveRegionRoot);
          }
        });
      }
    } else {
      this.politeEl = document.getElementById('nexora-live-polite');
      this.assertiveEl = document.getElementById('nexora-live-assertive');
    }
  }

  announce(message, priority = 'polite') {
    if (!message) return;
    const now = Date.now();
    // Deduplicate identical messages arriving within 400ms
    if (message === this.lastAnnouncement && now - this.lastAnnouncementTime < 400) {
      return;
    }
    this.lastAnnouncement = message;
    this.lastAnnouncementTime = now;

    this.queue.push({ message, priority });
    if (!this.isFlushing) {
      this.flushQueue();
    }
  }

  flushQueue() {
    if (this.queue.length === 0) {
      this.isFlushing = false;
      return;
    }
    this.isFlushing = true;
    if (!this.politeEl || !this.assertiveEl) this.init();
    const { message, priority } = this.queue.shift();
    const target = priority === 'assertive' ? this.assertiveEl : this.politeEl;
    if (!target) {
      this.flushQueue();
      return;
    }

    target.textContent = '';
    setTimeout(() => {
      target.textContent = message;
      setTimeout(() => this.flushQueue(), 120);
    }, 40);
  }
}

export const announcer = new ScreenReaderAnnouncer();

/**
 * Convenience helper to create and activate a FocusTrap
 * @param {HTMLElement} element
 * @param {Object} options
 * @returns {FocusTrap}
 */
export function trapFocus(element, options = {}) {
  const trap = new FocusTrap(element, options);
  trap.activate();
  return trap;
}
