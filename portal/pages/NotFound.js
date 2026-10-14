/**
 * Nexora 404 Not Found Page View (P1-07)
 * Rendered when a requested route or game slug does not exist in the platform registry.
 */

import { escapeHtml } from '../utils/escapeHtml.js';

export class NotFoundView {
  constructor(params = {}, router = null) {
    this.params = params;
    this.router = router;
  }

  async render() {
    const attemptedPath = window.location.pathname;

    return `
      <div class="page-container" style="max-width: 720px; margin: 40px auto; padding: 32px 16px; text-align: center;">
        <div class="glass-panel" style="padding: 48px 32px; border-radius: 20px; background: rgba(13, 17, 28, 0.8); border: 1px solid rgba(0, 243, 255, 0.3); box-shadow: 0 10px 40px rgba(0,0,0,0.6);">
          <div style="font-family: 'Outfit', sans-serif; font-size: 5rem; font-weight: 900; color: #ff007a; text-shadow: 0 0 30px rgba(255, 0, 122, 0.6); line-height: 1; margin-bottom: 16px;">
            404
          </div>
          <h1 style="font-family: 'Outfit', sans-serif; font-size: 1.8rem; font-weight: 800; color: #fff; margin: 0 0 12px 0;">
            Page Not Found
          </h1>
          <p style="color: var(--text-dim); font-size: 1rem; line-height: 1.6; margin: 0 0 24px 0; max-width: 480px; margin-left: auto; margin-right: auto;">
            Oops! The page or game you are looking for at <code style="background: rgba(255,255,255,0.08); padding: 2px 6px; border-radius: 4px; color: #00f3ff;">${escapeHtml(attemptedPath)}</code> does not exist or may have moved.
          </p>
          <div style="display: flex; gap: 12px; justify-content: center; flex-wrap: wrap;">
            <a href="/" data-link class="btn-cyber" style="padding: 12px 28px; text-decoration: none;">
              Back to Home
            </a>
            <a href="/category/arcade" data-link class="btn-subtle" style="padding: 12px 24px; text-decoration: none; border-radius: 8px;">
              Browse Games
            </a>
          </div>
        </div>
      </div>
    `;
  }

  init() {
    const viewport = document.querySelector('.main-viewport');
    if (viewport) viewport.scrollTop = 0;
  }

  unmount() {}
}
