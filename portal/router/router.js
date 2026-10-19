/**
 * Nexora SPA Client-Side Router
 * Lightweight, memory-safe, and dependency-free.
 * Features page transition animations and scroll restoration.
 */

import { NotFoundView } from '../pages/NotFound.js';
import { analytics } from '../utils/analytics.js';

export class Router {
  constructor(routes, mountNode) {
    this.routes = routes;
    this.mountNode = mountNode;
    this.currentView = null;
    this.currentPath = null;
    this.scrollPositions = new Map();
    this._navId = 0;

    // Handle back/forward actions
    window.addEventListener('popstate', () => this.handleRoute({ isPopState: true }));

    // Intercept clicks on links with [data-link] to navigate client-side
    document.addEventListener('click', (e) => {
      const anchor = e.target.closest('a[data-link]');
      if (anchor) {
        e.preventDefault();
        this.navigateTo(anchor.getAttribute('href'));
      }
    });
  }

  /**
   * Navigates to a specific URL path client-side
   */
  navigateTo(path) {
    window.history.pushState(null, null, path);
    this.handleRoute({ isPopState: false });
  }

  /**
   * Resolves current pathname to its matching route handler
   */
  async handleRoute(options = {}) {
    const { isPopState = false } = options;
    const currentNavId = ++this._navId;
    const rawPath = window.location.pathname;
    // Normalize trailing slashes: e.g. /game/water-sort/ -> /game/water-sort (P2-06)
    const path = rawPath.length > 1 ? rawPath.replace(/\/+$/, '') : rawPath;
    const searchParams = new URLSearchParams(window.location.search);

    // Save scroll position of the current page before leaving
    if (this.currentPath) {
      const viewport = document.querySelector('.main-viewport');
      if (viewport) {
        this.scrollPositions.set(this.currentPath, viewport.scrollTop);
      }
    }

    // Call unmount on the active page and clear reference immediately so it can never be unmounted twice
    if (this.currentView) {
      const prevView = this.currentView;
      this.currentView = null;
      if (typeof prevView.unmount === 'function') {
        try {
          prevView.unmount();
        } catch (err) {
          console.error('Error during view unmount cleanup:', err);
        }
      }
    }

    // Exit animation before swapping content
    if (this.mountNode.firstChild) {
      this.mountNode.classList.add('page-transition-exit');
      await new Promise(r => setTimeout(r, 150));
      this.mountNode.classList.remove('page-transition-exit');
    }

    // Race condition guard: if a newer navigation was requested, abort this one
    if (currentNavId !== this._navId) return;

    // Find matching route
    let match = this.routes.find(route => {
      const routePathRatio = route.path.replace(/\/:[^\s/]+/g, '/([^/]+)');
      const matchRegex = new RegExp(`^${routePathRatio}$`);
      return matchRegex.test(path);
    });

    // P1-07: Use NotFoundView instead of silently redirecting to home
    if (!match) {
      match = { path, view: NotFoundView };
    }

    // Parse path parameters and decode URI components (P2-06)
    const routeParams = {};
    if (match.path.includes('/:')) {
      const pathParts = path.split('/');
      const routeParts = match.path.split('/');
      routeParts.forEach((part, index) => {
        if (part.startsWith(':')) {
          routeParams[part.slice(1)] = decodeURIComponent(pathParts[index] || '');
        }
      });
    }

    // Inject Search Parameters if they exist
    if (searchParams.has('q')) {
      routeParams.query = searchParams.get('q');
    }

    // Instantiation
    try {
      const candidateView = new match.view(routeParams, this);
      const renderedHtml = await candidateView.render();

      // Guard check again after async render
      if (currentNavId !== this._navId) {
        if (typeof candidateView.unmount === 'function') candidateView.unmount();
        return;
      }

      this.currentView = candidateView;
      this.currentPath = path;
      this.mountNode.innerHTML = renderedHtml;
      
      if (typeof this.currentView.init === 'function') {
        this.currentView.init();
      }

      // Entrance animation
      this.mountNode.classList.add('page-transition-enter');
      setTimeout(() => this.mountNode.classList.remove('page-transition-enter'), 300);

      // Restore scroll position ONLY on browser back/forward (popstate); otherwise scroll to top
      const viewport = document.querySelector('.main-viewport');
      if (viewport) {
        const savedScroll = this.scrollPositions.get(path);
        if (isPopState && savedScroll !== undefined) {
          viewport.scrollTop = savedScroll;
        } else {
          viewport.scrollTop = 0;
        }
      }

      // P1-06: Emit nexora:route event to notify shell components without re-rendering DOM
      window.dispatchEvent(new CustomEvent('nexora:route', {
        detail: {
          path,
          query: routeParams.query || '',
          view: match.view.name
        }
      }));

      // P1-40: Track privacy-compliant page view
      analytics.trackPageView(path);
    } catch (err) {
      console.error('Failed to resolve route view:', err);
      const safeMessage = (err.message || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
      this.mountNode.innerHTML = `
        <div class="page-container" style="max-width: 600px; margin: 60px auto; text-align: center; padding: 24px;">
          <div class="glass-panel" style="padding: 40px; border-radius: 16px; border: 1px solid rgba(255, 255, 255, 0.1);">
            <div style="font-size: 3rem; margin-bottom: 16px;">🎮</div>
            <h2 style="color: #ffffff; font-size: 1.6rem; font-weight: 700; margin-bottom: 8px;">Oops, Something Went Wrong</h2>
            <p style="color: var(--text-dim); font-size: 0.95rem; line-height: 1.6; margin-bottom: 24px;">
              We had trouble loading this page. Don't worry, your progress and high scores are safe!
            </p>
            <a href="/" data-link class="btn-cyber" style="display: inline-block; padding: 12px 28px; text-decoration: none;">
              Return to Home
            </a>
          </div>
        </div>
      `;
    }

    // Track current path for next navigation's scroll save
    this.currentPath = path;
  }
}
