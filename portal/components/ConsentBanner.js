/**
 * Nexora GDPR / UK GDPR / CCPA / ePrivacy Consent Manager (CMP)
 * Lightweight, accessible, zero-dependency, and non-annoying.
 * Handles granular consent categories: Essential, Analytics, and Advertising.
 */

import { FocusTrap, announcer } from '../utils/a11y.js';
import { i18n } from '../utils/i18n.js';
import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';

const STORAGE_KEY = 'nexora_consent_v1';

export class ConsentManager {
  constructor() {
    this.consent = this.loadConsent();
    this.bannerEl = null;
    this.modalEl = null;
    this.focusTrap = null;
  }

  loadConsent() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        return JSON.parse(raw);
      }
    } catch (e) {
      console.warn('Unable to read consent from localStorage:', e);
    }
    return null;
  }

  saveConsent(consentObj) {
    const payload = {
      version: 1,
      timestamp: Date.now(),
      essential: true, // Always true
      analytics: Boolean(consentObj.analytics),
      advertising: Boolean(consentObj.advertising)
    };

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      this.consent = payload;
    } catch (e) {
      console.warn('Unable to persist consent:', e);
    }

    // Fire custom notification event
    window.dispatchEvent(new CustomEvent('nexora:consent-updated', { detail: payload }));
    const openerWasInBanner = Boolean(
      this.bannerEl &&
      this.focusTrap?.priorActiveElement &&
      this.bannerEl.contains(this.focusTrap.priorActiveElement)
    );
    const hadOpenModal = Boolean(this.modalEl);

    if (openerWasInBanner) {
      this.closeModal({ restoreFocus: false });
      this.closeBanner();
      const fallbackTarget =
        document.querySelector('[data-action="open-consent"]') ||
        document.getElementById('app-viewport-mount') ||
        document.querySelector('h1, main');
      if (fallbackTarget && typeof fallbackTarget.focus === 'function') {
        try {
          fallbackTarget.focus({ preventScroll: true });
        } catch (_) {
          try { fallbackTarget.focus(); } catch (_) {}
        }
      }
    } else {
      this.closeModal({ restoreFocus: true });
      this.closeBanner();
    }

    if (hadOpenModal) {
      announcer.announce('Privacy preferences saved.', 'polite');
    }
  }

  hasConsent(category) {
    if (category === 'essential') return true;
    if (!this.consent) return false;
    return Boolean(this.consent[category]);
  }

  init() {
    // Expose global controller
    window.NexoraConsent = {
      getConsent: () => this.consent,
      hasConsent: (cat) => this.hasConsent(cat),
      openPreferences: () => this.showModal(),
      acceptAll: () => this.acceptAll(),
      rejectNonEssential: () => this.rejectNonEssential()
    };

    // If no prior consent decision, display the banner
    if (!this.consent) {
      this.showBanner();
    }

    // Bind footer / any button with data-action="open-consent"
    document.addEventListener('click', (e) => {
      const trigger = e.target.closest('[data-action="open-consent"]');
      if (trigger) {
        e.preventDefault();
        this.showModal();
      }
    });
  }

  acceptAll() {
    this.saveConsent({ analytics: true, advertising: true });
  }

  rejectNonEssential() {
    this.saveConsent({ analytics: false, advertising: false });
  }

  showBanner() {
    if (this.bannerEl) return;

    this.bannerEl = document.createElement('div');
    this.bannerEl.id = 'nexora-consent-banner';
    this.bannerEl.setAttribute('role', 'region');
    this.bannerEl.setAttribute('aria-label', i18n.t('consent.banner_aria'));
    this.bannerEl.innerHTML = `
      <div class="consent-banner-copy" style="display: flex; align-items: flex-start; gap: 12px;">
          <div style="color: #00f3ff; font-size: 1.4rem; line-height: 1; flex-shrink: 0; margin-top: 2px;">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>
          </div>
          <div>
            <div style="font-weight: 700; color: #fff; font-size: 0.95rem; margin-bottom: 4px; font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
              ${escapeHtml(i18n.t('consent.title'))}
            </div>
            <div class="consent-banner-desc" style="color: #94a3b8; font-size: 0.84rem; font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
              ${escapeHtml(i18n.t('consent.body_prefix'))} <a href="/privacy" data-link style="color: #00f3ff; text-decoration: underline;">${escapeHtml(i18n.t('consent.privacy_policy'))}</a>.
            </div>
          </div>
        </div>

        <div class="consent-banner-actions" style="display: flex; gap: 8px; flex-wrap: wrap; justify-content: flex-end; align-items: center;">
          <button id="consent-btn-pref" style="
            background: transparent;
            color: #94a3b8;
            border: 1px solid rgba(255, 255, 255, 0.15);
            padding: 8px 14px;
            border-radius: 8px;
            font-size: 0.82rem;
            font-weight: 600;
            font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            cursor: pointer;
            transition: background-color 0.2s, border-color 0.2s, opacity 0.2s;
          ">${escapeHtml(i18n.t('consent.customize'))}</button>
          
          <button id="consent-btn-reject" style="
            background: rgba(255, 255, 255, 0.06);
            color: #e2e8f0;
            border: 1px solid rgba(255, 255, 255, 0.2);
            padding: 8px 16px;
            border-radius: 8px;
            font-size: 0.82rem;
            font-weight: 600;
            font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            cursor: pointer;
            transition: background-color 0.2s, border-color 0.2s, opacity 0.2s;
          ">${escapeHtml(i18n.t('consent.essential_only'))}</button>

          <button id="consent-btn-accept" style="
            background: #00f3ff;
            color: #07090e;
            border: none;
            padding: 8px 18px;
            border-radius: 8px;
            font-size: 0.82rem;
            font-weight: 700;
            font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            cursor: pointer;
            box-shadow: 0 0 14px rgba(0, 243, 255, 0.4);
            transition: background-color 0.2s, box-shadow 0.2s, opacity 0.2s;
          ">${escapeHtml(i18n.t('consent.accept_all'))}</button>
        </div>
    `;

    document.body.appendChild(this.bannerEl);

    // Event listeners
    document.getElementById('consent-btn-accept').addEventListener('click', () => this.acceptAll());
    document.getElementById('consent-btn-reject').addEventListener('click', () => this.rejectNonEssential());
    document.getElementById('consent-btn-pref').addEventListener('click', () => this.showModal());
  }

  closeBanner() {
    if (this.bannerEl) {
      this.bannerEl.remove();
      this.bannerEl = null;
    }
  }

  showModal() {
    this.closeModal();

    const currentAnalytics = this.consent ? Boolean(this.consent.analytics) : true;
    const currentAds = this.consent ? Boolean(this.consent.advertising) : true;

    this.modalEl = document.createElement('div');
    this.modalEl.id = 'nexora-consent-modal';
    this.modalEl.setAttribute('role', 'dialog');
    this.modalEl.setAttribute('aria-modal', 'true');
    this.modalEl.setAttribute('aria-label', i18n.t('consent.modal_aria'));
    this.modalEl.style.cssText = `
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.75);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      z-index: 100000;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: max(16px, env(safe-area-inset-top, 16px)) max(16px, env(safe-area-inset-right, 16px)) max(16px, env(safe-area-inset-bottom, 16px)) max(16px, env(safe-area-inset-left, 16px));
    `;
    this.modalEl.innerHTML = `
      <div class="consent-modal-card" style="
          background: #0d121f;
          border: 1px solid rgba(0, 243, 255, 0.3);
          border-radius: 16px;
          max-width: 520px;
          width: 100%;
          max-height: calc(100dvh - 32px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px));
          overflow-y: auto;
          padding: 26px;
          box-shadow: 0 20px 50px rgba(0, 0, 0, 0.8), 0 0 30px rgba(0, 243, 255, 0.15);
          color: #e2e8f0;
          font-family: 'Inter', -apple-system, sans-serif;
        ">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
            <h3 style="font-family: 'Outfit', sans-serif; font-size: 1.3rem; font-weight: 800; color: #fff; margin: 0;">
              ${escapeHtml(i18n.t('consent.modal_title'))}
            </h3>
            <button id="modal-close-x" class="close-btn" aria-label="${escapeAttribute(i18n.t('consent.close_aria'))}" style="background: transparent; border: none; color: #94a3b8; font-size: 1.4rem; cursor: pointer; padding: 4px; min-width: 44px; min-height: 44px; display: inline-flex; align-items: center; justify-content: center;">&times;</button>
          </div>

          <p style="font-size: 0.85rem; color: #94a3b8; margin: 0 0 20px 0; line-height: 1.5;">
            Choose which types of data and storage you permit on NexoraPlay. Essential storage is strictly required to run games and remember your sound settings.
          </p>

          <div style="display: flex; flex-direction: column; gap: 14px; margin-bottom: 24px;">
            <!-- Essential -->
            <div style="background: rgba(255, 255, 255, 0.03); border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 10px; padding: 12px 16px; display: flex; justify-content: space-between; align-items: center;">
              <div>
                <div style="font-weight: 700; color: #fff; font-size: 0.9rem;">Strictly Essential Storage</div>
                <div style="font-size: 0.78rem; color: #94a3b8; margin-top: 2px;">Local high scores, game coin saves, sound volume, active theme.</div>
              </div>
              <span style="font-size: 0.75rem; font-weight: 700; color: #00f3ff; background: rgba(0, 243, 255, 0.1); padding: 4px 8px; border-radius: 6px;">ALWAYS ACTIVE</span>
            </div>

            <!-- Analytics -->
            <div style="background: rgba(255, 255, 255, 0.03); border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 10px; padding: 12px 16px; display: flex; justify-content: space-between; align-items: center;">
              <div>
                <div style="font-weight: 700; color: #fff; font-size: 0.9rem;">Performance & Analytics</div>
                <div style="font-size: 0.78rem; color: #94a3b8; margin-top: 2px;">Anonymized frame rate and game load diagnostics to catch bugs.</div>
              </div>
              <label style="position: relative; display: inline-block; width: 44px; height: 24px; cursor: pointer;">
                <input type="checkbox" id="consent-toggle-analytics" aria-label="Performance and Analytics" ${currentAnalytics ? 'checked' : ''} style="position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; z-index: 2;">
                <span class="toggle-slider" style="position: absolute; inset: 0; background: ${currentAnalytics ? '#00f3ff' : '#334155'}; border-radius: 24px; transition: 0.2s;"></span>
              </label>
            </div>

            <!-- Advertising -->
            <div style="background: rgba(255, 255, 255, 0.03); border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 10px; padding: 12px 16px; display: flex; justify-content: space-between; align-items: center;">
              <div>
                <div style="font-weight: 700; color: #fff; font-size: 0.9rem;">Non-Invasive Advertising</div>
                <div style="font-size: 0.78rem; color: #94a3b8; margin-top: 2px;">Supports developers and keeps games free. No pop-unders.</div>
              </div>
              <label style="position: relative; display: inline-block; width: 44px; height: 24px; cursor: pointer;">
                <input type="checkbox" id="consent-toggle-ads" aria-label="Non-Invasive Advertising" ${currentAds ? 'checked' : ''} style="position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; z-index: 2;">
                <span class="toggle-slider" style="position: absolute; inset: 0; background: ${currentAds ? '#00f3ff' : '#334155'}; border-radius: 24px; transition: 0.2s;"></span>
              </label>
            </div>
          </div>

          <div style="display: flex; gap: 10px; justify-content: flex-end;">
            <button id="modal-btn-reject-all" style="
              background: transparent;
              color: #94a3b8;
              border: 1px solid rgba(255, 255, 255, 0.2);
              padding: 9px 16px;
              border-radius: 8px;
              font-size: 0.85rem;
              font-weight: 600;
              cursor: pointer;
            ">Reject All</button>

            <button id="modal-btn-save" style="
              background: #00f3ff;
              color: #07090e;
              border: none;
              padding: 9px 20px;
              border-radius: 8px;
              font-size: 0.85rem;
              font-weight: 700;
              cursor: pointer;
              box-shadow: 0 0 14px rgba(0, 243, 255, 0.4);
            ">Save Choices</button>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(this.modalEl);

    // Toggle styling interactions
    const analyticsBox = document.getElementById('consent-toggle-analytics');
    const adsBox = document.getElementById('consent-toggle-ads');
    
    analyticsBox.addEventListener('change', () => {
      analyticsBox.nextElementSibling.style.background = analyticsBox.checked ? '#00f3ff' : '#334155';
    });
    adsBox.addEventListener('change', () => {
      adsBox.nextElementSibling.style.background = adsBox.checked ? '#00f3ff' : '#334155';
    });

    // Buttons
    document.getElementById('modal-close-x').addEventListener('click', () => this.closeModal());
    document.getElementById('modal-btn-reject-all').addEventListener('click', () => this.rejectNonEssential());
    document.getElementById('modal-btn-save').addEventListener('click', () => {
      this.saveConsent({
        analytics: analyticsBox.checked,
        advertising: adsBox.checked
      });
    });

    // Backdrop click
    this.modalEl.addEventListener('click', (e) => {
      if (e.target === this.modalEl) {
        this.closeModal();
      }
    });

    // Centralized FocusTrap for strict keyboard containment & Escape dismissal
    this.focusTrap = new FocusTrap(this.modalEl, {
      initialFocus: () => document.getElementById('modal-close-x') || document.getElementById('modal-btn-save'),
      onEscape: () => this.closeModal(),
      returnFocus: true
    });
    this.focusTrap.activate();
  }

  closeModal({ restoreFocus = true } = {}) {
    if (this.focusTrap) {
      this.focusTrap.deactivate({ restoreFocus });
      this.focusTrap = null;
    }
    if (this.modalEl) {
      if (this.modalEl.parentNode) {
        this.modalEl.parentNode.removeChild(this.modalEl);
      } else if (typeof this.modalEl.remove === 'function') {
        this.modalEl.remove();
      }
      this.modalEl = null;
    }
  }
}

export function initConsentManager() {
  const manager = new ConsentManager();
  manager.init();
  return manager;
}
