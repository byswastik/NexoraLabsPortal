/**
 * Nexora SPA Client-Side Router (Production Hardened)
 * - Atomic transaction pipeline with AbortController race guard
 * - Zero artificial latency (eradicated fake 150ms timeout)
 * - Pre-compiled static route patterns with safe regex escaping
 * - Safe URI component decoding with URIError containment
 * - Bounded LRU history-state scroll restoration (manual restoration mode)
 * - Standard compliant anchor click interception (honors Ctrl/Cmd/middle click)
 */

import { NotFoundView } from '../pages/NotFound.js';
import { analytics } from '../utils/analytics.js';
import { i18n, SUPPORTED_LOCALES, DEFAULT_LOCALE, normalizeLocaleCode } from '../utils/i18n.js';
import { announceRouteChange } from '../utils/a11y.js';

export class Router {
  /**
   * @param {Array<{path: string, view: Function}>} routes 
   * @param {HTMLElement} mountNode 
   */
  constructor(routes, mountNode) {
    this.routes = routes || [];
    this.mountNode = mountNode;
    this.currentView = null;
    this.currentPath = null;
    this._navId = 0;
    this._activeAbortController = null;
    this._activeViewTransition = null;
    this._activeHistoryKey = null;
    this._hasMountedInitialRoute = false;
    this._pendingCardMorph = false;

    // Bounded LRU Scroll Cache (Max 50 entries)
    this.scrollCache = new Map();
    this.MAX_SCROLL_CACHE_ENTRIES = 50;

    // Enforce manual browser scroll restoration to prevent native window jitter (DEF-02-07)
    if (typeof window !== 'undefined' && 'scrollRestoration' in window.history) {
      try {
        window.history.scrollRestoration = 'manual';
      } catch (_) {}
    }

    // Ensure initial history state has a unique key
    if (typeof window !== 'undefined') {
      this._activeHistoryKey = this._ensureHistoryStateKey();
    }

    // Pre-compile routes once at initialization (DEF-02-09)
    this.compiledRoutes = this._compileRoutes(this.routes);

    // Bound listeners for clean destruction (DEF-02-15)
    this._onPopState = this._handlePopState.bind(this);
    this._onDocumentClick = this._handleDocumentClick.bind(this);
    this._onPageShow = this._handlePageShow.bind(this);
    this._onPageHide = this._handlePageHide.bind(this);

    if (typeof window !== 'undefined') {
      window.addEventListener('popstate', this._onPopState);
      document.addEventListener('click', this._onDocumentClick);
      window.addEventListener('pageshow', this._onPageShow);
      window.addEventListener('pagehide', this._onPageHide);
    }
  }

  /**
   * Backwards-compatible getter for legacy scrollPositions map
   */
  get scrollPositions() {
    return this.scrollCache;
  }

  /**
   * Pre-compiles route definitions into static regular expressions and param keys (DEF-02-09)
   */
  _compileRoutes(routes) {
    return routes.map(route => {
      const paramKeys = [];
      // Escape literal regex characters except '/' and ':'
      const patternString = route.path
        .replace(/([.+*?^$()[\]{}|\\])/g, '\\$1')
        .replace(/:([a-zA-Z0-9_]+)/g, (_, key) => {
          paramKeys.push(key);
          return '([^/]+)';
        });

      return {
        path: route.path,
        view: route.view,
        loader: route.loader,
        regex: new RegExp(`^${patternString}$`),
        paramKeys
      };
    });
  }

  /**
   * Generates or retrieves a unique navigation state key for history entries
   */
  _ensureHistoryStateKey() {
    if (typeof window === 'undefined') return 'nx_init';
    let state = window.history.state;
    if (!state || typeof state !== 'object' || !state.key) {
      const key = `nx_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      state = { ...(state || {}), key };
      try {
        const fullUrl = window.location.pathname + window.location.search + window.location.hash;
        window.history.replaceState(state, '', fullUrl);
      } catch (_) {}
    }
    return state.key;
  }

  /**
   * Saves current viewport scroll position into bounded LRU cache
   */
  _saveCurrentScroll() {
    if (typeof document === 'undefined') return;
    const viewport = document.querySelector('.main-viewport');
    if (!viewport) return;
    const scrollY = viewport.scrollTop;

    const key = this._activeHistoryKey || (typeof window !== 'undefined' ? window.history.state?.key : null) || this.currentPath;
    if (key) {
      this.scrollCache.set(key, scrollY);
    }
    if (this.currentPath) {
      this.scrollCache.set(this.currentPath, scrollY);
    }

    // Prune oldest entries if cache exceeds bound (DEF-02-12)
    while (this.scrollCache.size > this.MAX_SCROLL_CACHE_ENTRIES) {
      const oldestKey = this.scrollCache.keys().next().value;
      this.scrollCache.delete(oldestKey);
    }
  }

  /**
   * Intercepts standard link clicks adhering to Web UX standards (DEF-02-06)
   */
  _handleDocumentClick(e) {
    // Ignore modified clicks or non-primary mouse buttons (Ctrl/Cmd/Shift/Alt/middle-click)
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
      return;
    }

    const anchor = e.target.closest('a[data-link]');
    if (!anchor) return;

    // Respect target="_blank" and download links
    if (anchor.target && anchor.target !== '_self') return;
    if (anchor.hasAttribute('download')) return;

    const href = anchor.getAttribute('href');
    if (!href || href.startsWith('#') || href.startsWith('javascript:')) return;

    // Resolve URL relative to origin
    try {
      const targetUrl = new URL(href, window.location.origin);
      // Strictly prevent cross-origin pushState security errors
      if (targetUrl.origin !== window.location.origin) return;

      e.preventDefault();

      // Auto-prefix relative links with active locale if not in default English (DEF-I18N-02)
      const { explicitLocale, cleanPath } = this._decomposeLocalePath(targetUrl.pathname);

      // View Transitions API shared-element morph tagging (clear old tags first)
      this._pendingCardMorph = false;
      if (typeof document !== 'undefined') {
        document.querySelectorAll('.game-card').forEach(el => {
          if (el.style?.viewTransitionName) el.style.viewTransitionName = '';
        });
        const sourceCard = typeof anchor.closest === 'function' ? anchor.closest('.game-card') : null;
        if (sourceCard && cleanPath.startsWith('/game/')) {
          sourceCard.style.viewTransitionName = 'active-game-stage';
          this._lastGameIdForTransition = cleanPath.split('/').filter(Boolean).pop() || null;
          this._pendingCardMorph = true;
        }
      }

      const activeLocale = typeof i18n !== 'undefined' ? i18n.getLocale() : DEFAULT_LOCALE;

      let finalPath = targetUrl.pathname;
      if (activeLocale !== DEFAULT_LOCALE && explicitLocale === null) {
        finalPath = `/${activeLocale}${cleanPath === '/' ? '' : cleanPath}`;
      }

      const target = finalPath + targetUrl.search + targetUrl.hash;
      if (this.newRelease) window.location.assign(target); // set in main.js: this page belongs to the release before
      else this.navigateTo(target);
    } catch (_) {}
  }

  _handlePopState() {
    // Save scroll position of the view being left
    this._saveCurrentScroll();
    this._activeHistoryKey = this._ensureHistoryStateKey();
    this.handleRoute({ isPopState: true });
  }

  /**
   * Handles restoration from Back/Forward Cache (bfcache) (DEF-ROUT-01, DEF-ROUT-02, DEF-21-01)
   */
  _handlePageShow(e) {
    if (e && e.persisted) {
      const rearmAudio = () => {
        if (typeof window !== 'undefined' && window._nexoraUIAudioCtx && window._nexoraUIAudioCtx.state === 'suspended') {
          window._nexoraUIAudioCtx.resume().catch(() => {});
        }
        if (typeof window !== 'undefined' && window._nexoraUiSfxAudioCtx && window._nexoraUiSfxAudioCtx.state === 'suspended') {
          window._nexoraUiSfxAudioCtx.resume().catch(() => {});
        }
        if (typeof window !== 'undefined') {
          window.removeEventListener('pointerdown', rearmAudio, { capture: true });
        }
      };
      if (typeof window !== 'undefined') {
        window.addEventListener('pointerdown', rearmAudio, { capture: true, passive: true });
      }

      if (this.currentView && typeof this.currentView.onBfcacheRestore === 'function') {
        try {
          this.currentView.onBfcacheRestore();
        } catch (err) {
          console.error('[Router] View bfcache restore error:', err);
        }
      }

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('nexora:bfcache_restore', {
          detail: { path: this.currentPath, persisted: true }
        }));
      }
    }
  }

  _handlePageHide(e) {
    this._saveCurrentScroll();
    if (this.currentView && typeof this.currentView.onBfcacheFreeze === 'function') {
      try {
        this.currentView.onBfcacheFreeze(e?.persisted);
      } catch (_) {}
    }
  }

  /**
   * Navigates to a new URL path client-side
   */
  navigateTo(urlPath, options = {}) {
    const { replace = false } = options;

    // Prevent duplicate consecutive history push if already on target URL (DEF-21-02)
    if (typeof window !== 'undefined') {
      try {
        const fullTarget = new URL(urlPath, window.location.origin);
        const currentFull = window.location.pathname + window.location.search + window.location.hash;
        if (!replace && fullTarget.pathname + fullTarget.search + fullTarget.hash === currentFull) {
          return Promise.resolve();
        }
      } catch (_) {}
    }

    this._saveCurrentScroll();

    const historyKey = `nx_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const historyState = { ...(typeof window !== 'undefined' ? window.history.state || {} : {}), key: historyKey };

    if (typeof window !== 'undefined') {
      if (replace) {
        window.history.replaceState(historyState, '', urlPath);
      } else {
        window.history.pushState(historyState, '', urlPath);
      }
    }
    this._activeHistoryKey = historyKey;

    // Someone who follows a link before the first page has finished drawing has still changed page:
    // the new page gets the focus and is read out, unlike a page that merely loads.
    if (!replace) this._hasMountedInitialRoute = true;

    return this.handleRoute({ isPopState: false });
  }

  /**
   * Normalizes path and extracts active locale prefix (DEF-I18N-02)
   * Converts "/es/game/cyber-drifter-2099" -> { cleanPath: "/game/cyber-drifter-2099", locale: "es" }
   */
  _decomposeLocalePath(rawPath) {
    const normalized = this._normalizePath(rawPath);
    const segments = normalized.split('/').filter(Boolean);
    const firstSeg = segments[0]?.toLowerCase();
    const resolvedSeg = normalizeLocaleCode(firstSeg);

    if (firstSeg && resolvedSeg && SUPPORTED_LOCALES[resolvedSeg] && (firstSeg === resolvedSeg || firstSeg === 'pt' || firstSeg.startsWith('pt-'))) {
      const rest = '/' + segments.slice(1).join('/');
      return {
        locale: resolvedSeg,
        explicitLocale: resolvedSeg,
        cleanPath: rest === '' ? '/' : rest
      };
    }

    return {
      locale: DEFAULT_LOCALE,
      explicitLocale: null,
      cleanPath: normalized
    };
  }

  /**
   * Reconstructs localized path preserving active language
   */
  localizePath(cleanPath, targetLocale = null) {
    const locale = targetLocale || (typeof i18n !== 'undefined' ? i18n.getLocale() : DEFAULT_LOCALE);
    const normalized = this._normalizePath(cleanPath);
    if (!locale || locale === DEFAULT_LOCALE) {
      return normalized;
    }
    return normalized === '/' ? `/${locale}` : `/${locale}${normalized}`;
  }

  /**
   * Normalizes pathname, handling edge cases like multiple slashes and trailing slashes (DEF-02-10)
   */
  _normalizePath(rawPath) {
    if (!rawPath || rawPath === '/') return '/';
    // Collapse consecutive slashes and remove trailing slashes
    const cleaned = rawPath.replace(/\/+/g, '/').replace(/\/+$/, '');
    return cleaned.length === 0 ? '/' : cleaned;
  }

  /**
   * Safely decodes URI components with fallback to unencoded string (DEF-02-01)
   */
  _safeDecode(segment) {
    if (!segment) return '';
    try {
      return decodeURIComponent(segment);
    } catch (_) {
      return segment;
    }
  }

  /**
   * Strips control characters & BiDi overrides and bounds untrusted route/query parameters.
   */
  _sanitizeRouteValue(val, maxLen = 512) {
    if (val === null || val === undefined) return '';
    const cleaned = String(val)
      .replace(/[\x00-\x1F\x7F-\x9F\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, '');
    return cleaned.length > maxLen ? cleaned.slice(0, maxLen) : cleaned;
  }

  /**
   * Resolves and renders the current route atomically
   */
  async handleRoute(options = {}) {
    const { isPopState = false } = options;
    const currentNavId = ++this._navId;

    // Abort previous in-flight async operations
    if (this._activeAbortController) {
      this._activeAbortController.abort();
    }
    const abortController = new AbortController();
    this._activeAbortController = abortController;

    const historyKey = this._activeHistoryKey || this._ensureHistoryStateKey();
    this._activeHistoryKey = historyKey;

    const rawPath = typeof window !== 'undefined' ? window.location.pathname : '/';
    const { locale: pathLocale, explicitLocale, cleanPath } = this._decomposeLocalePath(rawPath);
    const path = cleanPath;

    let searchParams;
    try {
      searchParams = new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '');
    } catch (_) {
      searchParams = new URLSearchParams('');
    }

    // Synchronize i18n state ONLY when route path explicitly declares a locale prefix or ?lang= query param;
    // unprefixed URLs preserve persisted localStorage and navigator.languages detection cleanly.
    let activeLocale = explicitLocale || (typeof i18n !== 'undefined' ? i18n.getLocale() : pathLocale);
    if (explicitLocale && typeof i18n !== 'undefined' && explicitLocale !== i18n.getLocale()) {
      await i18n.setLocaleReady(explicitLocale);
    } else if (!explicitLocale && typeof i18n !== 'undefined') {
      const queryLang = normalizeLocaleCode(searchParams.get('lang'));
      if (queryLang) {
        activeLocale = queryLang;
        if (queryLang !== i18n.getLocale()) {
          await i18n.setLocaleReady(queryLang);
        }
      }
    }

    // 1. Record scroll position of active view into LRU cache before transition if not already saved
    if (this.currentPath && this.currentPath !== path) {
      this._saveCurrentScroll();
    }

    // 2. Find matching compiled route (DEF-02-09)
    let matchedRoute = null;
    let routeParams = { locale: activeLocale };

    for (const route of this.compiledRoutes) {
      const match = path.match(route.regex);
      if (match) {
        matchedRoute = route;
        route.paramKeys.forEach((key, index) => {
          if (key === '__proto__' || key === 'constructor' || key === 'prototype') return;
          routeParams[key] = this._sanitizeRouteValue(this._safeDecode(match[index + 1]), 512);
        });
        break;
      }
    }

    // Fallback to NotFoundView if unmatched
    if (!matchedRoute) {
      matchedRoute = { path, view: NotFoundView, paramKeys: [] };
    }

    // 3. Inject comprehensive sanitized query parameters dictionary (DEF-02-11, DEF-ROUT-05, DEF-23-12)
    const queryMap = {};
    const FORBIDDEN_KEYS = new Set([
      '__proto__', 'constructor', 'prototype',
      '__defineGetter__', '__defineSetter__', '__lookupGetter__', '__lookupSetter__'
    ]);
    for (const [rawKey, rawValue] of searchParams.entries()) {
      const key = this._sanitizeRouteValue(rawKey, 64);
      if (!key || FORBIDDEN_KEYS.has(key)) continue;
      const value = this._sanitizeRouteValue(rawValue, 2048);
      queryMap[key] = value;
      if (!Object.prototype.hasOwnProperty.call(routeParams, key)) {
        routeParams[key] = value;
      }
    }
    routeParams.query = this._sanitizeRouteValue(searchParams.get('q') || '', 256);
    routeParams.queryMap = queryMap;

    // 4. Instantiate Candidate View (Do NOT unmount current view yet! DEF-02-02)
    let candidateView = null;
    let renderedHtml = '';
    let leaving = false;

    try {
      let ViewClass = matchedRoute.view;
      if (!ViewClass && typeof matchedRoute.loader === 'function') {
        const onLeave = () => { leaving = true; };
        window.addEventListener?.('beforeunload', onLeave);
        try {
          ViewClass = await matchedRoute.loader();
        } finally {
          window.removeEventListener?.('beforeunload', onLeave);
        }
        // Check race condition guard after dynamic import
        if (abortController.signal.aborted || currentNavId !== this._navId) return;
        matchedRoute.view = ViewClass; // Cache resolved constructor
      }
      if (!ViewClass) {
        throw new Error(`Route at ${path} did not resolve to a valid View constructor.`);
      }

      candidateView = new ViewClass(routeParams, this);
      renderedHtml = await candidateView.render();
    } catch (err) {
      // Aborted or superseded render
      if (abortController.signal.aborted || currentNavId !== this._navId) return;

      // Safari and Firefox drop a page's code the moment the visitor goes elsewhere: a reload now
      // would pull them back. Only someone still here ten seconds later gets it.
      if (leaving) {
        setTimeout(() => this._reloadForMissingCode(err), 10000);
        return;
      }
      if (this._reloadForMissingCode(err)) return;

      console.error('[Router] Route rendering failed:', err);
      analytics.trackCrash('portal-router', err, {
        path,
        route: matchedRoute?.path || 'unknown'
      });
      // Tear down the view that is still mounted (a game iframe, timers, listeners) before its DOM is
      // replaced by the error card, or it keeps running in the background.
      if (this.currentView) {
        const prev = this.currentView;
        this.currentView = null;
        try {
          if (typeof prev.unmountAsync === 'function') prev.unmountAsync()?.catch?.(() => {});
          else if (typeof prev.unmount === 'function') prev.unmount();
        } catch (unmountErr) {
          console.error('[Router] Error unmounting view before error boundary:', unmountErr);
        }
      }
      this._renderErrorBoundary(err);
      return;
    }

    // 5. Race condition guard: Check if superseded during async render (DEF-02-03)
    if (abortController.signal.aborted || currentNavId !== this._navId) {
      // Candidate was never mounted; safely discard without unmount() side effects
      return;
    }

    // 6. ATOMIC COMMIT: Safely unmount previous view immediately before DOM swap (DEF-02-02, DEF-02-04, DEF-11-02)
    if (this.currentView) {
      const prev = this.currentView;
      this.currentView = null;
      const runBoundedUnmount = async (fn) => {
        const res = fn();
        if (res && typeof res.then === 'function') {
          let timerId = null;
          try {
            await Promise.race([
              res,
              new Promise(resolve => {
                // Slightly exceeds GamePlayer's 150ms ACK timeout so Phase 2 about:blank completes cleanly
                timerId = setTimeout(resolve, 185);
              })
            ]);
          } finally {
            if (timerId !== null) clearTimeout(timerId);
          }
        }
      };

      if (typeof prev.unmountAsync === 'function') {
        try {
          await runBoundedUnmount(() => prev.unmountAsync());
        } catch (unmountErr) {
          console.error('[Router] Error in view unmountAsync:', unmountErr);
        }
      } else if (typeof prev.unmount === 'function') {
        try {
          await runBoundedUnmount(() => prev.unmount());
        } catch (unmountErr) {
          console.error('[Router] Error in view unmount:', unmountErr);
        }
      }
    }

    // Race condition guard: Check if navigation was superseded during async unmount (DEF-02-03, DEF-11-02)
    if (abortController.signal.aborted || currentNavId !== this._navId) {
      return;
    }

    // 7. Execute DOM swap with Modern View Transition API or instant replacement (DEF-02-05)
    const executeDomSwap = () => {
      // Guard against race condition inside async View Transition callback
      if (abortController.signal.aborted || currentNavId !== this._navId) return;

      // Blank any remaining attached iframes to flush VRAM/audio before subtree detachment (DEF-11-02)
      try {
        const remainingIframes = this.mountNode.querySelectorAll('iframe');
        remainingIframes.forEach(f => {
          try { f.src = 'about:blank'; } catch (_) {}
        });
      } catch (_) {}

      // The page came finished from the server, and somebody may already have scrolled down in it
      const readAlready = !this._hasMountedInitialRoute && typeof window !== 'undefined' && this.mountNode.childElementCount > 0 ? window.scrollY || 0 : 0;

      this.mountNode.innerHTML = renderedHtml;
      this.currentView = candidateView;
      this.currentPath = path;

      // Return morph: if returning from /game/:id to a grid containing that game card, tag it for reverse morph
      if (!path.startsWith('/game/') && this._lastGameIdForTransition && typeof this.mountNode.querySelector === 'function') {
        const safeId = String(this._lastGameIdForTransition).replace(/[^a-zA-Z0-9_-]/g, '');
        const returnCard = this.mountNode.querySelector(`.game-card[data-game-id="${safeId}"]`);
        if (returnCard) {
          returnCard.style.viewTransitionName = 'active-game-stage';
        }
        this._lastGameIdForTransition = null;
      }

      // Initialize view logic
      if (typeof this.currentView.init === 'function') {
        try {
          this.currentView.init({ isPopState });
        } catch (initErr) {
          console.error('[Router] Error in view init:', initErr);
        }
      }

      // 8. Restore scroll position atomically (DEF-02-07)
      const viewport = document.querySelector('.main-viewport');
      if (viewport) {
        const savedScroll = this.scrollCache.get(historyKey) ?? this.scrollCache.get(path);
        if (isPopState && savedScroll !== undefined) {
          viewport.scrollTop = savedScroll;
        } else {
          viewport.scrollTop = 0;
        }
      }
      if (typeof window !== 'undefined') {
        window.scrollTo(0, readAlready);
      }

      // 8b. Move focus to destination heading/landmark on SPA route transitions and announce politely (DEF-13-03)
      // Skip initial cold page load so first landmark reading order is preserved cleanly
      const isInitialColdLoad = !this._hasMountedInitialRoute;
      this._hasMountedInitialRoute = true;
      if (!isInitialColdLoad) {
        this._restoreRouteFocus(path);
      }
    };

    const dispatchRouteSignals = () => {
      if (abortController.signal.aborted || currentNavId !== this._navId) return;
      // 9. Dispatch Platform Notification Events
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('nexora:route', {
          detail: {
            path,
            rawPath,
            locale: activeLocale,
            query: routeParams.query,
            view: matchedRoute.view?.name || 'View'
          }
        }));
      }
      analytics.trackPageView(path);
    };

    const isInitialColdLoad = !this._hasMountedInitialRoute;
    const useCardMorph = Boolean(!path.startsWith('/game/') && (this._pendingCardMorph || this._lastGameIdForTransition));
    this._pendingCardMorph = false;

    if (
      !isInitialColdLoad &&
      useCardMorph &&
      typeof document !== 'undefined' &&
      document.visibilityState === 'visible' &&
      typeof document.startViewTransition === 'function' &&
      typeof window !== 'undefined' &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      if (this._activeViewTransition && typeof this._activeViewTransition.skipTransition === 'function') {
        try { this._activeViewTransition.skipTransition(); } catch (_) {}
        this._activeViewTransition = null;
      }
      try {
        const vt = document.startViewTransition(() => {
          executeDomSwap();
          dispatchRouteSignals();
        });
        this._activeViewTransition = vt;
        if (vt) {
          if (vt.updateCallbackDone && typeof vt.updateCallbackDone.catch === 'function') {
            vt.updateCallbackDone.catch(() => {});
          }
          if (vt.ready && typeof vt.ready.catch === 'function') {
            vt.ready.catch(() => {});
          }
          if (vt.finished && typeof vt.finished.catch === 'function') {
            vt.finished.catch(() => {}).finally(() => {
              if (this._activeViewTransition === vt) {
                this._activeViewTransition = null;
              }
            });
          }
          if (vt.updateCallbackDone) {
            await Promise.race([
              vt.updateCallbackDone.catch(() => {}),
              new Promise(r => setTimeout(r, 80))
            ]);
          }
        }
      } catch (_) {
        this._activeViewTransition = null;
        executeDomSwap();
        dispatchRouteSignals();
      }
    } else {
      executeDomSwap();
      dispatchRouteSignals();
    }
  }

  /**
   * Moves focus to the primary route heading or main container after SPA transitions
   * and announces the updated route title politely to screen readers (DEF-13-03).
   * @param {string} path
   */
  _restoreRouteFocus(path) {
    const mount = this.mountNode;
    if (!mount) return;

    const qs = (node, selector) =>
      node && typeof node.querySelector === 'function' ? node.querySelector(selector) : null;
    const qsa = (node, selector) =>
      node && typeof node.querySelectorAll === 'function' ? Array.from(node.querySelectorAll(selector)) : [];

    // Locate visible primary heading / focus target
    let focusTarget = qs(mount, '[data-focus-target]') || qs(mount, '.carousel-slide.active h1');
    if (!focusTarget) {
      const headings = qsa(mount, 'h1');
      focusTarget = headings.find(h => {
        if (typeof h.closest === 'function' && h.closest('.hidden, [hidden], [aria-hidden="true"]')) {
          return false;
        }
        return true;
      }) || headings[0] || null;
    }

    if (!focusTarget) {
      const docAppMount = typeof document !== 'undefined' && typeof document.getElementById === 'function'
        ? (document.getElementById('app-viewport-mount') || document.getElementById('app'))
        : null;
      focusTarget = docAppMount || mount;
    }

    const rawTitleText = focusTarget && focusTarget !== mount && typeof focusTarget.textContent === 'string'
      ? focusTarget.textContent.replace(/\s+/g, ' ').trim()
      : '';

    let routeTitle = rawTitleText;
    if (!routeTitle) {
      const fallbackHeading = qs(mount, 'h1, h2, .section-title span:first-child, .section-title');
      if (fallbackHeading && typeof fallbackHeading.textContent === 'string') {
        routeTitle = fallbackHeading.textContent.replace(/\s+/g, ' ').trim();
      }
    }
    if (!routeTitle && typeof document !== 'undefined' && typeof document.title === 'string' && document.title.trim()) {
      routeTitle = document.title.replace(/\s*[-|—]\s*Nexora.*$/i, '').trim() || document.title.trim();
    }
    if (!routeTitle) {
      const cleanedPath = String(path || '/').replace(/^\/+|\/+$/g, '');
      routeTitle = cleanedPath ? cleanedPath.replace(/[-/]+/g, ' ') : 'Home';
    }

    if (focusTarget && typeof focusTarget.focus === 'function') {
      const tag = String(focusTarget.tagName || '').toUpperCase();
      const nativelyFocusable = ['A', 'BUTTON', 'INPUT', 'SELECT', 'TEXTAREA', 'IFRAME'].includes(tag);
      const hasTabIndex = typeof focusTarget.hasAttribute === 'function' && focusTarget.hasAttribute('tabindex');
      if (!nativelyFocusable && !hasTabIndex && typeof focusTarget.setAttribute === 'function') {
        focusTarget.setAttribute('tabindex', '-1');
      }
      try {
        focusTarget.focus({ preventScroll: true });
      } catch (_) {
        try { focusTarget.focus(); } catch (_) {}
      }
    }

    announceRouteChange(routeTitle);
  }

  /**
   * A tab left open over a release asks for code that is no longer there, and a shaky line can lose
   * a piece of code too. Loading the page once from the start mends both. Once, not for ever.
   */
  _reloadForMissingCode(err) {
    if (!/dynamically imported module|importing a module script|module script failed|unable to preload/i.test(String(err?.message || err))) return false;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
    try {
      const last = Number(sessionStorage.getItem('nexora_code_reload')) || 0;
      if (Date.now() - last < 60000) return false;
      sessionStorage.setItem('nexora_code_reload', String(Date.now()));
    } catch (_) {
      return false; // nowhere to note it: better an error card than a loop
    }
    window.location.reload();
    return true;
  }

  /**
   * Renders resilient error boundary markup (DEF-02-14)
   */
  _renderErrorBoundary(err) {
    const title = (typeof i18n !== 'undefined' && i18n.t('error_boundary.title')) || 'Interface Sync Error';
    const desc = (typeof i18n !== 'undefined' && i18n.t('error_boundary.desc')) || 'We encountered a fault while rendering this interface. Your high scores and progress remain secure.';
    const returnBtn = (typeof i18n !== 'undefined' && i18n.t('common.back_to_home')) || 'Return to Home';
    const returnHref = this.localizePath('/');

    const again = (typeof i18n !== 'undefined' && i18n.t('labels.try_again')) || 'Try again';
    this.mountNode.innerHTML = `
      <div class="page-container legal-page-container">
        <div class="glass-panel empty-state-panel" role="alert">
          <h1 class="player-section-heading">${title}</h1>
          <p class="player-sheet-body">${desc}</p>
          <button type="button" class="btn-cyber" data-try-again="code">${again}</button>
          <a href="${returnHref}" data-link class="btn-cyber-outline">${returnBtn}</a>
        </div>
      </div>
    `;
  }

  /**
   * Cleans up all router listeners (DEF-02-15)
   */
  destroy() {
    if (this._activeAbortController) {
      this._activeAbortController.abort();
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('popstate', this._onPopState);
      document.removeEventListener('click', this._onDocumentClick);
      window.removeEventListener('pageshow', this._onPageShow);
      window.removeEventListener('pagehide', this._onPageHide);
    }
    if (this.currentView) {
      if (typeof this.currentView.unmountAsync === 'function') {
        try { this.currentView.unmountAsync(); } catch (_) {}
      } else if (typeof this.currentView.unmount === 'function') {
        try { this.currentView.unmount(); } catch (err) {
          console.error('[Router] Error during router destroy unmount:', err);
        }
      }
      this.currentView = null;
    }
    this.scrollCache.clear();
  }
}
