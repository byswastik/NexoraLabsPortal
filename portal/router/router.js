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
import { i18n, SUPPORTED_LOCALES, DEFAULT_LOCALE } from '../utils/i18n.js';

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
    this._activeHistoryKey = null;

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
      const { locale, cleanPath } = this._decomposeLocalePath(targetUrl.pathname);
      const activeLocale = typeof i18n !== 'undefined' ? i18n.getLocale() : DEFAULT_LOCALE;

      let finalPath = targetUrl.pathname;
      if (activeLocale !== DEFAULT_LOCALE && locale === DEFAULT_LOCALE) {
        finalPath = `/${activeLocale}${cleanPath === '/' ? '' : cleanPath}`;
      }

      this.navigateTo(finalPath + targetUrl.search + targetUrl.hash);
    } catch (_) {}
  }

  _handlePopState() {
    // Save scroll position of the view being left
    this._saveCurrentScroll();
    this._activeHistoryKey = this._ensureHistoryStateKey();
    this.handleRoute({ isPopState: true });
  }

  /**
   * Handles restoration from Back/Forward Cache (bfcache) (DEF-ROUT-01)
   */
  _handlePageShow(e) {
    if (e && e.persisted) {
      if (typeof window !== 'undefined' && window._nexoraUIAudioCtx && window._nexoraUIAudioCtx.state === 'suspended') {
        window._nexoraUIAudioCtx.resume().catch(() => {});
      }
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('nexora:bfcache_restore', {
          detail: { path: this.currentPath, persisted: true }
        }));
      }
    }
  }

  _handlePageHide() {
    this._saveCurrentScroll();
  }

  /**
   * Navigates to a new URL path client-side
   */
  navigateTo(urlPath, options = {}) {
    const { replace = false } = options;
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

    if (firstSeg && SUPPORTED_LOCALES[firstSeg]) {
      const rest = '/' + segments.slice(1).join('/');
      return {
        locale: firstSeg,
        cleanPath: rest === '' ? '/' : rest
      };
    }

    return {
      locale: typeof i18n !== 'undefined' ? i18n.getLocale() : DEFAULT_LOCALE,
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
    const { locale, cleanPath } = this._decomposeLocalePath(rawPath);
    const path = cleanPath;

    // Synchronize i18n state if route explicitly declares locale (DEF-I18N-02)
    if (locale && typeof i18n !== 'undefined' && locale !== i18n.getLocale()) {
      i18n.setLocale(locale);
    }
    
    let searchParams;
    try {
      searchParams = new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '');
    } catch (_) {
      searchParams = new URLSearchParams();
    }

    // 1. Record scroll position of active view into LRU cache before transition if not already saved
    if (this.currentPath && this.currentPath !== path) {
      this._saveCurrentScroll();
    }

    // 2. Find matching compiled route (DEF-02-09)
    let matchedRoute = null;
    let routeParams = { locale };

    for (const route of this.compiledRoutes) {
      const match = path.match(route.regex);
      if (match) {
        matchedRoute = route;
        route.paramKeys.forEach((key, index) => {
          routeParams[key] = this._safeDecode(match[index + 1]);
        });
        break;
      }
    }

    // Fallback to NotFoundView if unmatched
    if (!matchedRoute) {
      matchedRoute = { path, view: NotFoundView, paramKeys: [] };
    }

    // 3. Inject comprehensive query parameters dictionary (DEF-02-11)
    const queryMap = {};
    for (const [key, value] of searchParams.entries()) {
      queryMap[key] = value;
      if (!(key in routeParams)) {
        routeParams[key] = value;
      }
    }
    routeParams.query = searchParams.get('q') || '';
    routeParams.queryMap = queryMap;

    // 4. Instantiate Candidate View (Do NOT unmount current view yet! DEF-02-02)
    let candidateView = null;
    let renderedHtml = '';

    try {
      let ViewClass = matchedRoute.view;
      if (!ViewClass && typeof matchedRoute.loader === 'function') {
        ViewClass = await matchedRoute.loader();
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

      console.error('[Router] Route rendering failed:', err);
      this._renderErrorBoundary(err);
      return;
    }

    // 5. Race condition guard: Check if superseded during async render (DEF-02-03)
    if (abortController.signal.aborted || currentNavId !== this._navId) {
      // Candidate was never mounted; safely discard without unmount() side effects
      return;
    }

    // 6. ATOMIC COMMIT: Safely unmount previous view immediately before DOM swap (DEF-02-02, DEF-02-04)
    if (this.currentView) {
      const prev = this.currentView;
      this.currentView = null;
      if (typeof prev.unmount === 'function') {
        try {
          prev.unmount();
        } catch (unmountErr) {
          console.error('[Router] Error in view unmount:', unmountErr);
        }
      }
    }

    // 7. Execute DOM swap with Modern View Transition API or instant replacement (DEF-02-05)
    const executeDomSwap = () => {
      this.mountNode.innerHTML = renderedHtml;
      this.currentView = candidateView;
      this.currentPath = path;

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
        window.scrollTo(0, 0);
      }
    };

    if (
      typeof document !== 'undefined' &&
      typeof document.startViewTransition === 'function' &&
      typeof window !== 'undefined' &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      document.startViewTransition(() => executeDomSwap());
    } else {
      executeDomSwap();
    }

    // 9. Dispatch Platform Notification Events
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('nexora:route', {
        detail: {
          path,
          rawPath,
          locale,
          query: routeParams.query,
          view: matchedRoute.view?.name || 'View'
        }
      }));
    }

    analytics.trackPageView(path);
  }

  /**
   * Renders resilient error boundary markup (DEF-02-14)
   */
  _renderErrorBoundary(err) {
    const title = (typeof i18n !== 'undefined' && i18n.t('error_boundary.title')) || 'Interface Sync Error';
    const desc = (typeof i18n !== 'undefined' && i18n.t('error_boundary.desc')) || 'We encountered a fault while rendering this interface. Your high scores and progress remain secure.';
    const returnBtn = (typeof i18n !== 'undefined' && i18n.t('error_boundary.return_btn')) || 'Return to Dashboard';
    const returnHref = this.localizePath('/');

    this.mountNode.innerHTML = `
      <div class="page-container" style="max-width: 600px; margin: 60px auto; text-align: center; padding: 24px;">
        <div class="glass-panel" style="padding: 40px; border-radius: 16px; border: 1px solid rgba(255, 0, 122, 0.3);">
          <div style="font-size: 3rem; margin-bottom: 16px;">⚠️</div>
          <h2 style="color: #ffffff; font-size: 1.6rem; font-weight: 700; margin-bottom: 8px;">${title}</h2>
          <p style="color: var(--text-dim); font-size: 0.95rem; line-height: 1.6; margin-bottom: 24px;">
            ${desc}
          </p>
          <a href="${returnHref}" data-link class="btn-cyber" style="display: inline-block; padding: 12px 28px; text-decoration: none;">
            ${returnBtn}
          </a>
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
    if (this.currentView && typeof this.currentView.unmount === 'function') {
      try {
        this.currentView.unmount();
      } catch (err) {
        console.error('[Router] Error during router destroy unmount:', err);
      }
    }
    this.scrollCache.clear();
  }
}
