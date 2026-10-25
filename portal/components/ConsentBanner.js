/**
 * Nexora GDPR / UK GDPR / CCPA / ePrivacy Consent Manager (CMP)
 * Lightweight, accessible, zero-dependency, and non-annoying.
 * Handles granular consent categories: Essential, Analytics, and Advertising.
 */

import { FocusTrap } from '../utils/a11y.js';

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
    this.closeBanner();
    this.closeModal();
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
    this.bannerEl.setAttribute('aria-label', 'Cookie and Privacy Consent');
    this.bannerEl.style.cssText = `
      position: fixed;
      bottom: 20px;
      left: 20px;
      right: 20px;
      max-width: 640px;
      margin: 0 auto;
      background: rgba(11, 15, 25, 0.95);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      border: 1px solid rgba(0, 243, 255, 0.3);
      border-radius: 14px;
      padding: 18px 22px;
      box-shadow: 0 10px 40px rgba(0, 0, 0, 0.6), 0 0 20px rgba(0, 243, 255, 0.15);
      z-index: 99999;
      color: #e2e8f0;
      font-family: 'Inter', -apple-system, sans-serif;
      font-size: 0.88rem;
      line-height: 1.5;
      display: flex;
      flex-direction: column;
      gap: 14px;
    `;
    this.bannerEl.innerHTML = `
      <div style="display: flex; align-items: flex-start; gap: 12px;">
          <div style="color: #00f3ff; font-size: 1.4rem; line-height: 1; flex-shrink: 0; margin-top: 2px;">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>
          </div>
          <div>
            <div style="font-weight: 700; color: #fff; font-size: 0.95rem; margin-bottom: 4px; font-family: 'Outfit', sans-serif;">
              Privacy & Cookie Preferences
            </div>
            <div style="color: #94a3b8; font-size: 0.84rem;">
              NexoraPlay stores your gameplay progress, high scores, and audio preferences locally in your browser. With your permission, we also use performance metrics and non-invasive ads to keep all 50+ games 100% free. See our <a href="/privacy" data-link style="color: #00f3ff; text-decoration: underline;">Privacy Policy</a>.
            </div>
          </div>
        </div>

        <div style="display: flex; gap: 8px; flex-wrap: wrap; justify-content: flex-end; align-items: center;">
          <button id="consent-btn-pref" style="
            background: transparent;
            color: #94a3b8;
            border: 1px solid rgba(255, 255, 255, 0.15);
            padding: 8px 14px;
            border-radius: 8px;
            font-size: 0.82rem;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.2s;
          ">Customize</button>
          
          <button id="consent-btn-reject" style="
            background: rgba(255, 255, 255, 0.06);
            color: #e2e8f0;
            border: 1px solid rgba(255, 255, 255, 0.2);
            padding: 8px 16px;
            border-radius: 8px;
            font-size: 0.82rem;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.2s;
          ">Essential Only</button>

          <button id="consent-btn-accept" style="
            background: #00f3ff;
            color: #07090e;
            border: none;
            padding: 8px 18px;
            border-radius: 8px;
            font-size: 0.82rem;
            font-weight: 700;
            cursor: pointer;
            box-shadow: 0 0 14px rgba(0, 243, 255, 0.4);
            transition: all 0.2s;
          ">Accept All</button>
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
    this.modalEl.setAttribute('aria-label', 'Manage Privacy Preferences');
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
      padding: 16px;
    `;
    this.modalEl.innerHTML = `
      <div class="consent-modal-card" style="
          background: #0d121f;
          border: 1px solid rgba(0, 243, 255, 0.3);
          border-radius: 16px;
          max-width: 520px;
          width: 100%;
          padding: 26px;
          box-shadow: 0 20px 50px rgba(0, 0, 0, 0.8), 0 0 30px rgba(0, 243, 255, 0.15);
          color: #e2e8f0;
          font-family: 'Inter', -apple-system, sans-serif;
        ">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
            <h3 style="font-family: 'Outfit', sans-serif; font-size: 1.3rem; font-weight: 800; color: #fff; margin: 0;">
              Privacy & Storage Preferences
            </h3>
            <button id="modal-close-x" class="close-btn" aria-label="Close privacy preferences" style="background: transparent; border: none; color: #94a3b8; font-size: 1.4rem; cursor: pointer; padding: 4px; min-width: 44px; min-height: 44px; display: inline-flex; align-items: center; justify-content: center;">&times;</button>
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
                <input type="checkbox" id="consent-toggle-analytics" ${currentAnalytics ? 'checked' : ''} style="opacity: 0; width: 0; height: 0;">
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
                <input type="checkbox" id="consent-toggle-ads" ${currentAds ? 'checked' : ''} style="opacity: 0; width: 0; height: 0;">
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

  closeModal() {
    if (this.focusTrap) {
      this.focusTrap.deactivate();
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
