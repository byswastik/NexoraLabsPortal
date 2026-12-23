/**
 * Nexora Accessibility (a11y) Core Engine
 * Provides WAI-ARIA 1.2 compliant Focus Trapping Stack, Inert Background Isolation,
 * FIFO Screen Reader Live Announcement Queue, Route Announcements, and Visibility Guards.
 * Adheres strictly to WCAG 2.1/2.2 AA & AAA standards (WCAG 2.1.2, 2.4.3, 4.1.2, 4.1.3).
 */

import { i18n } from './i18n.js';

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
 * Checks whether a candidate DOM element is currently visible, enabled, and eligible for Tab focus.
 * Filters hidden, disabled, inert, sentinel, and display:none elements without activeElement bypasses.
 * @param {HTMLElement} el
 * @param {HTMLElement|null} [container]
 * @returns {boolean}
 */
export function isElementFocusable(el, container = null) {
  if (!el || typeof el.getAttribute !== 'function') return false;
  if (typeof el.hasAttribute === 'function' && el.hasAttribute('data-a11y-sentinel')) return false;
  if (el.disabled || (typeof el.hasAttribute === 'function' && el.hasAttribute('disabled'))) return false;
  if (el.getAttribute('tabindex') === '-1') return false;
  if (el.hidden || (typeof el.hasAttribute === 'function' && el.hasAttribute('hidden'))) return false;
  if (el.inert || (typeof el.hasAttribute === 'function' && el.hasAttribute('inert'))) return false;
  if (el.getAttribute('aria-hidden') === 'true') return false;

  if (typeof el.closest === 'function') {
    if (el.closest('.hidden, [hidden], [inert], [aria-hidden="true"]')) return false;
  }

  // Walk ancestor chain inside container for hidden/inline display:none without relying solely on CSS
  let node = el;
  while (node && node !== container) {
    if (node.hidden || (typeof node.hasAttribute === 'function' && node.hasAttribute('hidden'))) return false;
    if (node.inert || (typeof node.hasAttribute === 'function' && node.hasAttribute('inert'))) return false;
    if (typeof node.getAttribute === 'function' && node.getAttribute('aria-hidden') === 'true') return false;
    if (node.classList && typeof node.classList.contains === 'function' && node.classList.contains('hidden')) return false;
    if (node.style && (node.style.display === 'none' || node.style.visibility === 'hidden')) return false;
    node = node.parentNode || null;
  }

  if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
    try {
      const style = window.getComputedStyle(el);
      if (style && (style.visibility === 'hidden' || style.visibility === 'collapse' || style.display === 'none')) {
        return false;
      }
    } catch (_) {}
  }

  // Real geometry visibility check: offsetParent !== null OR getClientRects().length > 0
  // (Supports fixed-position visible elements where offsetParent is null while rejecting display:none subtrees)
  const hasOffsetParentProp = 'offsetParent' in el;
  const hasClientRectsFn = typeof el.getClientRects === 'function';
  if (hasOffsetParentProp || hasClientRectsFn) {
    const visibleByOffsetParent = el.offsetParent !== null && el.offsetParent !== undefined;
    const visibleByRects = hasClientRectsFn && el.getClientRects().length > 0;
    if (!visibleByOffsetParent && !visibleByRects) {
      return false;
    }
    return true;
  }

  // Fallback only for minimal synthetic objects lacking layout properties
  return (el.offsetWidth || 0) > 0 || (el.offsetHeight || 0) > 0;
}

/**
 * Checks if a node is connected in the current document and can receive focus
 * @param {HTMLElement} el
 * @returns {boolean}
 */
function isConnectedFocusableTarget(el) {
  if (!el || typeof el.focus !== 'function') return false;
  if (el.isConnected === false) return false;
  if (typeof document !== 'undefined' && document.body && typeof document.body.contains === 'function') {
    if (!document.body.contains(el)) return false;
  }
  if (el.disabled || (typeof el.hasAttribute === 'function' && el.hasAttribute('disabled'))) return false;
  if (typeof el.closest === 'function' && el.closest('[inert], [aria-hidden="true"]')) return false;
  return true;
}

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
  } else if (typeof element.removeAttribute === 'function') {
    element.removeAttribute('aria-hidden');
  }
}

function updateGlobalInertState() {
  if (typeof document === 'undefined') return;

  // Locate topmost active trap that requests background isolation
  let isolatingTrap = null;
  for (let i = _activeTrapStack.length - 1; i >= 0; i--) {
    if (_activeTrapStack[i] && _activeTrapStack[i].options.isolateBackground !== false) {
      isolatingTrap = _activeTrapStack[i];
      break;
    }
  }

  const bodyChildren = document.body && document.body.children
    ? Array.from(document.body.children)
    : [];

  const isLiveRegionNode = (node) => {
    if (!node) return false;
    if (node.id === 'nexora-a11y-live-regions') return true;
    const liveRoot = typeof document.getElementById === 'function'
      ? document.getElementById('nexora-a11y-live-regions')
      : null;
    return Boolean(liveRoot && typeof node.contains === 'function' && node.contains(liveRoot));
  };

  if (!isolatingTrap) {
    bodyChildren.forEach(child => {
      if (!isLiveRegionNode(child)) {
        makeInert(child, false);
      }
    });
    const appRoot = typeof document.getElementById === 'function' ? document.getElementById('app') : null;
    const skipLink = typeof document.querySelector === 'function' ? document.querySelector('.skip-link') : null;
    if (appRoot) makeInert(appRoot, false);
    if (skipLink) makeInert(skipLink, false);
    return;
  }

  bodyChildren.forEach(child => {
    if (isLiveRegionNode(child)) return;
    const containsTrap = child === isolatingTrap.element ||
      (typeof child.contains === 'function' && child.contains(isolatingTrap.element));
    const insideTrap = typeof isolatingTrap.element.contains === 'function' && isolatingTrap.element.contains(child);
    if (containsTrap || insideTrap) {
      makeInert(child, false);
    } else {
      makeInert(child, true);
    }
  });

  // Fallback for lightweight mocks or non-body-child nodes
  const appRoot = typeof document.getElementById === 'function' ? document.getElementById('app') : null;
  const skipLink = typeof document.querySelector === 'function' ? document.querySelector('.skip-link') : null;
  if (appRoot && !isolatingTrap.element.contains?.(appRoot) && appRoot !== isolatingTrap.element && !appRoot.contains?.(isolatingTrap.element)) {
    makeInert(appRoot, true);
  }
  if (skipLink && !isolatingTrap.element.contains?.(skipLink) && skipLink !== isolatingTrap.element) {
    makeInert(skipLink, true);
  }
}

/**
 * Something that opened over the page closes with the Back button of an Android phone, before the page does.
 * Where a browser cannot tell (an iPhone's swipe back), it closes as the page changes, so nothing stays open
 * over the page that comes. Returns what to call once it is closed.
 */
export function onBack(close) {
  if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return () => {};
  let watcher = null;
  try {
    if (window.CloseWatcher) {
      watcher = new window.CloseWatcher();
      watcher.onclose = () => close();
    }
  } catch (_) { watcher = null; }
  const moved = () => close();
  window.addEventListener('popstate', moved);
  return () => {
    watcher?.destroy();
    window.removeEventListener('popstate', moved);
  };
}

/**
 * Universal Modal Focus Trap Primitive
 * Uses clean container-edge Tab wrapping without focus-stealing sentinel bounce loops.
 */
export class FocusTrap {

  constructor(element, options = {}) {
    this.element = element;
    this.options = {
      initialFocus: null,
      returnFocus: true,
      returnFocusElement: null,
      onEscape: null,
      isolateBackground: true,
      ...options
    };
    this.priorActiveElement = null;
    this.keydownHandler = this.handleKeydown.bind(this);
    this.focusinHandler = this.handleFocusin.bind(this);
    this.isActive = false;
    this._initialFocusRaf = null;
    this._initialFocusTimer = null;
  }

  /**
   * Retrieves all currently visible, enabled, and keyboard-focusable elements inside this trap container
   * @returns {HTMLElement[]}
   */
  getFocusableElements() {
    if (!this.element || typeof this.element.querySelectorAll !== 'function') return [];
    return Array.from(this.element.querySelectorAll(FOCUSABLE_SELECTOR))
      .filter(el => isElementFocusable(el, this.element));
  }

  /**
   * Activates the focus trap: captures activeElement before mutation, isolates background, attaches listeners, focuses initial element
   */
  activate() {
    if (this.isActive) return;

    if (this.options.returnFocusElement) {
      this.priorActiveElement = this.options.returnFocusElement;
    } else if (typeof document !== 'undefined') {
      this.priorActiveElement = document.activeElement;
    }

    this.isActive = true;
    _activeTrapStack.push(this);

    // 1. Isolate background DOM using inert and aria-hidden
    updateGlobalInertState();

    // 2. Attach keyboard boundary and containment listeners (capture phase for priority)
    if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      document.addEventListener('keydown', this.keydownHandler, true);
      document.addEventListener('focusin', this.focusinHandler, true);
    }

    if (typeof this.options.onEscape === 'function') this._letGoOfBack = onBack(() => { if (this.isActive) this.options.onEscape(); });

    // 3. Set initial focus synchronously (with post-frame check for animated mounts)
    this.focusInitial();
  }

  /**
   * Focuses the configured initial focus element, first visible focusable, or container itself
   */
  focusInitial() {
    const cancelScheduled = () => {
      if (this._initialFocusRaf !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(this._initialFocusRaf);
        this._initialFocusRaf = null;
      }
      if (this._initialFocusTimer !== null) {
        clearTimeout(this._initialFocusTimer);
        this._initialFocusTimer = null;
      }
    };
    cancelScheduled();

    const performFocus = () => {
      if (!this.isActive || !this.element) return;
      const focusables = this.getFocusableElements();
      let target = null;

      if (this.options.initialFocus) {
        const candidate = typeof this.options.initialFocus === 'function'
          ? this.options.initialFocus(this.element)
          : (typeof this.options.initialFocus === 'string' && typeof this.element.querySelector === 'function'
              ? this.element.querySelector(this.options.initialFocus)
              : this.options.initialFocus);
        if (candidate && isElementFocusable(candidate, this.element)) {
          target = candidate;
        }
      }

      if (!target && focusables.length > 0) {
        target = focusables[0];
      }

      if (target && typeof target.focus === 'function') {
        try {
          target.focus({ preventScroll: true });
        } catch (_) {
          try { target.focus(); } catch (_) {}
        }
      } else if (this.element && typeof this.element.focus === 'function') {
        if (typeof this.element.hasAttribute === 'function' && !this.element.hasAttribute('tabindex')) {
          this.element.setAttribute('tabindex', '-1');
        }
        try {
          this.element.focus({ preventScroll: true });
        } catch (_) {
          try { this.element.focus(); } catch (_) {}
        }
      }
    };

    // Execute immediately so callers/tests inspecting document.activeElement right after open() succeed synchronously
    performFocus();

    // Schedule a post-frame confirmation for transitions/display toggles
    const ensureInsideAfterPaint = () => {
      this._initialFocusRaf = null;
      this._initialFocusTimer = null;
      if (!this.isActive || !this.element || typeof document === 'undefined') return;
      const active = document.activeElement;
      const inside = active && (active === this.element || this.element.contains?.(active));
      if (!inside) {
        performFocus();
      }
    };

    if (typeof requestAnimationFrame === 'function') {
      this._initialFocusRaf = requestAnimationFrame(ensureInsideAfterPaint);
    } else {
      this._initialFocusTimer = setTimeout(ensureInsideAfterPaint, 0);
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
      const candidate = typeof preferredTarget === 'function'
        ? preferredTarget(this.element)
        : (typeof preferredTarget === 'string' && typeof this.element.querySelector === 'function'
            ? this.element.querySelector(preferredTarget)
            : preferredTarget);
      if (candidate && isElementFocusable(candidate, this.element)) {
        target = candidate;
      }
    }

    if (!target && focusables.length > 0) {
      target = focusables[0];
    }

    if (target && typeof target.focus === 'function') {
      try {
        target.focus({ preventScroll: true });
      } catch (_) {
        try { target.focus(); } catch (_) {}
      }
    } else if (this.element && typeof this.element.focus === 'function') {
      if (typeof this.element.hasAttribute === 'function' && !this.element.hasAttribute('tabindex')) {
        this.element.setAttribute('tabindex', '-1');
      }
      try {
        this.element.focus({ preventScroll: true });
      } catch (_) {
        try { this.element.focus(); } catch (_) {}
      }
    }
  }

  /**
   * Deactivates the focus trap: removes listeners, un-inerts background, restores prior focus cleanly
   * @param {Object} [options]
   * @param {boolean} [options.restoreFocus=true]
   */
  deactivate({ restoreFocus = true } = {}) {
    if (!this.isActive) return;
    this.isActive = false;
    this._letGoOfBack?.();
    this._letGoOfBack = null;

    if (this._initialFocusRaf !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this._initialFocusRaf);
      this._initialFocusRaf = null;
    }
    if (this._initialFocusTimer !== null) {
      clearTimeout(this._initialFocusTimer);
      this._initialFocusTimer = null;
    }

    const idx = _activeTrapStack.indexOf(this);
    if (idx !== -1) {
      _activeTrapStack.splice(idx, 1);
    }

    // 1. Remove listeners before restoring focus
    if (typeof document !== 'undefined' && typeof document.removeEventListener === 'function') {
      document.removeEventListener('keydown', this.keydownHandler, true);
      document.removeEventListener('focusin', this.focusinHandler, true);
    }

    // 2. Restore background DOM inertness BEFORE returning focus so target is focusable
    updateGlobalInertState();

    // 3. Restore focus to opener if requested and still connected
    const shouldRestore = Boolean(this.options.returnFocus) && restoreFocus !== false;
    if (shouldRestore) {
      const isCustomElement = this.options.returnFocus &&
        this.options.returnFocus !== true &&
        typeof this.options.returnFocus.focus === 'function';

      const returnTarget = this.options.returnFocusElement ||
        (isCustomElement ? this.options.returnFocus : this.priorActiveElement);

      if (isConnectedFocusableTarget(returnTarget)) {
        try {
          returnTarget.focus({ preventScroll: true });
        } catch (_) {
          try { returnTarget.focus(); } catch (_) {}
        }
      }
    }

    this.priorActiveElement = null;
  }

  /**
   * Guards against screen reader or programmatic focus escaping an active isolating trap
   */
  handleFocusin(e) {
    if (!this.isActive || !this.element || this.options.isolateBackground === false) return;
    const topTrap = _activeTrapStack[_activeTrapStack.length - 1];
    if (topTrap !== this) return;

    const target = e?.target;
    if (!target) return;
    if (target === this.element || (typeof this.element.contains === 'function' && this.element.contains(target))) {
      return;
    }
    if (target.id === 'nexora-a11y-live-regions' || target.closest?.('#nexora-a11y-live-regions')) {
      return;
    }

    const focusables = this.getFocusableElements();
    const fallback = focusables[0] || this.element;
    if (fallback && typeof fallback.focus === 'function') {
      if (fallback === this.element && typeof this.element.hasAttribute === 'function' && !this.element.hasAttribute('tabindex')) {
        this.element.setAttribute('tabindex', '-1');
      }
      try {
        fallback.focus({ preventScroll: true });
      } catch (_) {}
    }
  }

  /**
   * Handles Tab, Shift+Tab cyclical navigation (0, 1, N focusables) and Escape dismissal
   */
  handleKeydown(e) {
    if (!this.isActive || !this.element) return;

    // Only the topmost trap on the stack owns keyboard interception
    const topTrap = _activeTrapStack[_activeTrapStack.length - 1];
    if (topTrap && topTrap !== this) return;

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

      // 0 focusables: lock focus on container itself
      if (focusables.length === 0) {
        e.preventDefault();
        if (typeof this.element.hasAttribute === 'function' && !this.element.hasAttribute('tabindex')) {
          this.element.setAttribute('tabindex', '-1');
        }
        if (typeof this.element.focus === 'function') {
          try { this.element.focus({ preventScroll: true }); } catch (_) {}
        }
        return;
      }

      // 1 focusable: retain focus squarely on that single element without sentinel loops
      if (focusables.length === 1) {
        e.preventDefault();
        try {
          focusables[0].focus({ preventScroll: true });
        } catch (_) {
          try { focusables[0].focus(); } catch (_) {}
        }
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const current = typeof document !== 'undefined' ? document.activeElement : null;

      // Focus landed on container itself, outside container, or on an element no longer in focusables (e.g. just disabled/hidden)
      if (!current || current === this.element || !this.element.contains?.(current) || !focusables.includes(current)) {
        e.preventDefault();
        const edge = e.shiftKey ? last : first;
        try {
          edge.focus({ preventScroll: true });
        } catch (_) {
          try { edge.focus(); } catch (_) {}
        }
        return;
      }

      if (e.shiftKey) {
        if (current === first) {
          e.preventDefault();
          try { last.focus({ preventScroll: true }); } catch (_) { try { last.focus(); } catch (_) {} }
        }
      } else if (current === last) {
        e.preventDefault();
        try { first.focus({ preventScroll: true }); } catch (_) { try { first.focus(); } catch (_) {} }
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
    let liveRegionRoot = typeof document.getElementById === 'function'
      ? document.getElementById('nexora-a11y-live-regions')
      : null;

    if (!liveRegionRoot) {
      if (typeof document.createElement !== 'function') return;
      liveRegionRoot = document.createElement('div');
      liveRegionRoot.id = 'nexora-a11y-live-regions';
      if (liveRegionRoot.style) {
        liveRegionRoot.style.cssText = 'position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0, 0, 0, 0); border: 0;';
      }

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

      if (typeof liveRegionRoot.appendChild === 'function') {
        liveRegionRoot.appendChild(this.politeEl);
        liveRegionRoot.appendChild(this.assertiveEl);
      }

      if (document.body && typeof document.body.appendChild === 'function') {
        document.body.appendChild(liveRegionRoot);
      } else if (typeof document.addEventListener === 'function') {
        document.addEventListener('DOMContentLoaded', () => {
          if (document.body && typeof document.body.appendChild === 'function' && !document.getElementById('nexora-a11y-live-regions')) {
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
    let text = String(message).trim();
    try {
      text = text.replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}\uFE0F\u200D]/gu, '').replace(/\s+/g, ' ').trim();
    } catch (_) {}
    if (!text) return;

    const now = Date.now();
    // Deduplicate identical messages arriving within 400ms
    if (text === this.lastAnnouncement && now - this.lastAnnouncementTime < 400) {
      return;
    }
    this.lastAnnouncement = text;
    this.lastAnnouncementTime = now;

    this.queue.push({ message: text, priority });
    if (!this.isFlushing) {
      this.flushQueue();
    }
  }

  /**
   * Politely announces SPA view changes for assistive technologies
   * @param {string} title
   */
  announceRouteChange(title) {
    const cleanTitle = String(title || '').replace(/\s+/g, ' ').trim();
    if (!cleanTitle) return;
    this.announce(i18n.t('common.navigated', { title: cleanTitle }), 'polite');
  }

  flushQueue() {
    if (this.queue.length === 0) {
      this.isFlushing = false;
      return;
    }
    this.isFlushing = true;

    const politeDisconnected = !this.politeEl ||
      this.politeEl.isConnected === false ||
      (typeof document !== 'undefined' && document.body && typeof document.body.contains === 'function' && !document.body.contains(this.politeEl));

    if (politeDisconnected || !this.assertiveEl) {
      this.init();
    }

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
 * Announces a route transition to screen readers via the polite status region
 * @param {string} title
 */
export function announceRouteChange(title) {
  announcer.announceRouteChange(title);
}

/**
 * Returns true if any modal dialog or active FocusTrap is currently open.
 * @returns {boolean}
 */
export function isModalOpen() {
  if (_activeTrapStack.length > 0) return true;
  if (typeof document === 'undefined') return false;
  if (document.body && document.body.classList && document.body.classList.contains('modal-open')) return true;
  return Boolean(
    typeof document.querySelector === 'function' &&
    document.querySelector('[role="dialog"][aria-modal="true"]:not(.hidden), .profile-modal-overlay, #nexora-consent-modal, #nexora-reset-confirm-modal, #nexora-level-up-overlay')
  );
}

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
