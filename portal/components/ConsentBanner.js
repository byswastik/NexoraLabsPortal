/**
 * Nexora GDPR / UK GDPR / CCPA / ePrivacy Consent Manager (CMP)
 * Lightweight, accessible, zero-dependency, and non-annoying.
 * Handles granular consent categories: Essential, Analytics, and Advertising.
 */

import { FocusTrap, announcer } from '../utils/a11y.js';
import { i18n } from '../utils/i18n.js';
import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { analytics } from '../utils/analytics.js';
import { MONETIZATION_CONFIG } from '../config/monetization.config.js';
import { hasBannerNetwork } from './NetworkBanner.js';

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
      announcer.announce(i18n.t('consent.saved'), 'polite');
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

    // Strictly essential local storage (saves, high scores, preferences) requires no cookie pop-up.
    // Only auto-show consent banner when non-essential analytics or ad networks are configured.
    const { analyticsOn, adsOn } = this._choices();
    if (!this.consent && (analyticsOn || adsOn)) {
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

  /** What there is to choose at all: a switch for something the site does not do would be a lie. */
  _choices() {
    return {
      analyticsOn: Boolean(typeof analytics?.getTelemetryEndpoint === 'function' && analytics.getTelemetryEndpoint()),
      adsOn: Boolean(MONETIZATION_CONFIG?.partnerSlot?.enabled || MONETIZATION_CONFIG?.sponsoredTile?.enabled || hasBannerNetwork())
    };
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
      <div class="consent-banner-copy">
          <div class="consent-banner-icon">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>
          </div>
          <div>
            <div class="consent-banner-title">
              ${escapeHtml(i18n.t('consent.title'))}
            </div>
            <div class="consent-banner-desc">
              ${escapeHtml(i18n.t('consent.body_prefix'))} <a href="/privacy" data-link>${escapeHtml(i18n.t('consent.privacy_policy'))}</a>.
            </div>
          </div>
        </div>

        <div class="consent-banner-actions">
          <button id="consent-btn-pref" class="consent-btn-pref">${escapeHtml(i18n.t('consent.customize'))}</button>
          
          <button id="consent-btn-reject" class="consent-btn-reject">${escapeHtml(i18n.t('consent.essential_only'))}</button>

          <button id="consent-btn-accept" class="consent-btn-accept">${escapeHtml(i18n.t('consent.accept_all'))}</button>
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
    const { analyticsOn, adsOn } = this._choices();
    const anyChoice = analyticsOn || adsOn;

    const currentAnalytics = this.consent ? Boolean(this.consent.analytics) : false;
    const currentAds = this.consent ? Boolean(this.consent.advertising) : false;

    this.modalEl = document.createElement('div');
    this.modalEl.id = 'nexora-consent-modal';
    this.modalEl.className = 'consent-modal-overlay';
    this.modalEl.setAttribute('role', 'dialog');
    this.modalEl.setAttribute('aria-modal', 'true');
    this.modalEl.setAttribute('aria-label', i18n.t('consent.modal_aria'));
    this.modalEl.innerHTML = `
      <div class="consent-modal-card">
          <div class="consent-modal-header">
            <h3 class="consent-modal-title">
              ${escapeHtml(i18n.t('consent.modal_title'))}
            </h3>
            <button id="modal-close-x" class="close-btn consent-modal-close" aria-label="${escapeAttribute(i18n.t('consent.close_aria'))}">&times;</button>
          </div>

          <p class="consent-modal-intro">
            ${escapeHtml(i18n.t(anyChoice ? 'consent.modal_intro' : 'consent.nothing_to_switch'))}
          </p>

          <div class="consent-categories-list">
            <!-- Essential -->
            <div class="consent-category-row">
              <div>
                <div class="consent-category-title">${escapeHtml(i18n.t('consent.essential_title'))}</div>
                <div class="consent-category-desc">${escapeHtml(i18n.t('consent.essential_desc'))}</div>
              </div>
              <span class="consent-always-active">${escapeHtml(i18n.t('consent.always_active'))}</span>
            </div>

            ${analyticsOn ? `<div class="consent-category-row">
              <div>
                <div class="consent-category-title">${escapeHtml(i18n.t('consent.analytics_title'))}</div>
                <div class="consent-category-desc">${escapeHtml(i18n.t('consent.analytics_desc'))}</div>
              </div>
              <label class="consent-switch">
                <input type="checkbox" class="consent-toggle-input" id="consent-toggle-analytics" aria-label="${escapeAttribute(i18n.t('consent.analytics_title'))}" ${currentAnalytics ? 'checked' : ''}>
                <span class="toggle-slider"></span>
              </label>
            </div>` : ''}
            ${adsOn ? `<div class="consent-category-row">
              <div>
                <div class="consent-category-title">${escapeHtml(i18n.t('consent.ads_title'))}</div>
                <div class="consent-category-desc">${escapeHtml(i18n.t('consent.ads_desc'))}</div>
              </div>
              <label class="consent-switch">
                <input type="checkbox" class="consent-toggle-input" id="consent-toggle-ads" aria-label="${escapeAttribute(i18n.t('consent.ads_title'))}" ${currentAds ? 'checked' : ''}>
                <span class="toggle-slider"></span>
              </label>
            </div>` : ''}
          </div>

          <div class="consent-modal-actions">
            ${anyChoice
              ? `<button id="modal-btn-reject-all" class="consent-modal-btn-reject">${escapeHtml(i18n.t('consent.reject_all'))}</button>
            <button id="modal-btn-save" class="consent-modal-btn-save">${escapeHtml(i18n.t('consent.save_choices'))}</button>`
              : `<button id="modal-btn-done" class="consent-modal-btn-save">${escapeHtml(i18n.t('consent.close'))}</button>`}
          </div>
      </div>
    `;

    document.body.appendChild(this.modalEl);

    const analyticsBox = document.getElementById('consent-toggle-analytics');
    const adsBox = document.getElementById('consent-toggle-ads');

    // Buttons
    document.getElementById('modal-close-x').addEventListener('click', () => this.closeModal());
    document.getElementById('modal-btn-done')?.addEventListener('click', () => this.closeModal());
    document.getElementById('modal-btn-reject-all')?.addEventListener('click', () => this.rejectNonEssential());
    document.getElementById('modal-btn-save')?.addEventListener('click', () => {
      this.saveConsent({
        analytics: Boolean(analyticsBox?.checked),
        advertising: Boolean(adsBox?.checked)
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
