/**
 * NexoraPlay Zero-CLS Supporter & Direct Partner Slot Container
 *
 * Strictly zero third-party ad networks (zero AdSense, zero A-ADS, zero pop-unders),
 * zero inline style attributes, and zero CSS importance overrides.
 * Enforces rigid 728x90 (desktop) / 320x50 (mobile) zero-CLS containment for
 * direct brand partner slots or the theme-native NexoraPlay Supporter / Bookmark banner.
 */

import { MONETIZATION_CONFIG } from '../config/monetization.config.js';
import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { showToast } from './Toast.js';
import { i18n } from '../utils/i18n.js';
import { mountSponsorSlot, hasLiveBanner } from './SponsorSlot.js';
import { liveNetworkUnit, renderNetworkBanner } from './NetworkBanner.js';

export { MONETIZATION_CONFIG };

let stylesInjected = false;

/**
 * Ensures the zero-CLS slot stylesheet marker is present (rules live in layers/player.css).
 */
export function injectZeroClsStyles() {
  if (stylesInjected || typeof document === 'undefined') return;
  const existing = document.getElementById('nexora-ad-zero-cls-styles');
  if (existing) {
    stylesInjected = true;
    return;
  }

  const styleEl = document.createElement('style');
  styleEl.id = 'nexora-ad-zero-cls-styles';
  styleEl.textContent = `
    .nexora-ad-slot-wrapper,
    .ad-zone-leaderboard {
      width: 100%;
      max-width: 728px;
      height: 90px;
      min-height: 90px;
      aspect-ratio: 728 / 90;
      margin: 10px auto;
      contain: layout size;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      box-sizing: border-box;
      position: relative;
      border-radius: var(--radius-md, 12px);
    }
    @media (max-width: 767px) {
      .nexora-ad-slot-wrapper,
      .ad-zone-leaderboard {
        max-width: 320px;
        height: 50px;
        min-height: 50px;
        aspect-ratio: 320 / 50;
        margin: 6px auto;
      }
    }
    .ad-zone-intermission {
      width: 300px;
      height: 250px;
      min-height: 250px;
      aspect-ratio: 300 / 250;
      margin: 0 auto;
      contain: layout size;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      box-sizing: border-box;
      position: relative;
    }
  `;
  if (document.head) {
    document.head.appendChild(styleEl);
  }
  stylesInjected = true;
}

/**
 * Zero third-party programmatic ads run on NexoraPlay.
 * Preserved as a safe no-network async export returning false so offline/PWA visitors are never flagged.
 * @returns {Promise<boolean>}
 */
export async function detectAdBlock() {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return false;
  }
  return false;
}

function getBookmarkIconSvg(size = 20) {
  return `
    <svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="currentColor" aria-hidden="true">
      <path d="M17 3H7c-1.1 0-1.99.9-1.99 2L5 21l7-3 7 3V5c0-1.1-.9-2-2-2z"/>
    </svg>
  `;
}

function getPartnerIconSvg(size = 20) {
  return `
    <svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="currentColor" aria-hidden="true">
      <path d="M12 2l2.4 7.4h7.6l-6.15 4.47 2.35 7.43L12 16.84 5.8 21.3l2.35-7.43L2 9.4h7.6L12 2z"/>
    </svg>
  `;
}

/**
 * Renders an optional direct-sponsorship partner card when configured in MONETIZATION_CONFIG.partnerSlot.
 * Falls back cleanly to renderSupporterMarkup() when no direct partner URL is configured.
 */
export function renderPartnerSlotMarkup(isMobile = false, gameId = 'portal') {
  const slot = MONETIZATION_CONFIG.partnerSlot || {};
  const rawUrl = String(slot.url || '').trim();
  if (!slot.enabled || !/^https:\/\//i.test(rawUrl)) {
    return renderSupporterMarkup(isMobile);
  }

  let href = rawUrl;
  try {
    const parsed = new URL(rawUrl);
    if (!parsed.searchParams.has('ref')) {
      parsed.searchParams.set('ref', 'nexoraplay');
    }
    if (gameId && !parsed.searchParams.has('game')) {
      parsed.searchParams.set('game', String(gameId));
    }
    href = parsed.toString();
  } catch (_) {
    href = rawUrl;
  }

  const title = escapeHtml(slot.title || 'Featured Partner');
  const subtext = escapeHtml(slot.subtext || 'Supporting free pop-up-free browser play');
  const cta = escapeHtml(slot.ctaText || 'Visit →');

  return `
    <a href="${escapeAttribute(href)}" target="_blank" rel="sponsored noopener noreferrer" class="nexora-partner-slot" title="${title}">
      <div class="nexora-slot-main">
        <div class="nexora-slot-icon nexora-slot-icon--partner">
          ${getPartnerIconSvg(isMobile ? 16 : 20)}
        </div>
        <div class="nexora-slot-copy">
          <span class="nexora-slot-title">${title}</span>
          ${isMobile ? '' : `<span class="nexora-slot-subtext">${subtext}</span>`}
        </div>
      </div>
      <span class="nexora-slot-cta">${cta}</span>
    </a>
  `;
}

/**
 * Renders the house slot that asks players to bookmark NexoraPlay (zero inline style attributes).
 */
const bm = (key) => i18n.t(`bookmark.${key}`);

export function renderSupporterMarkup(isMobile = false) {
  const supporter = MONETIZATION_CONFIG.supporter || {};
  const checkoutUrl = String(supporter.checkoutUrl || '').trim();
  const label = escapeHtml(bm('title'));
  const subtext = escapeHtml(bm('sub'));

  if (/^https:\/\//i.test(checkoutUrl)) {
    const cta = escapeHtml(isMobile ? 'GOLD KEY' : (supporter.ctaText || 'Unlock Gold Key'));
    return `
      <a href="${escapeAttribute(checkoutUrl)}" target="_blank" rel="noopener noreferrer" class="nexora-supporter-banner" id="nexora-supporter-btn" aria-label="${escapeAttribute(bm('title'))}">
        <div class="nexora-slot-main">
          <div class="nexora-slot-icon">
            ${getBookmarkIconSvg(isMobile ? 16 : 20)}
          </div>
          <div class="nexora-slot-copy">
            <span class="nexora-slot-title">${label}</span>
            <span class="nexora-slot-subtext">${subtext}</span>
          </div>
        </div>
        <span class="nexora-slot-cta">${cta}</span>
      </a>
    `;
  }

  return `
    <div class="nexora-supporter-banner" id="nexora-supporter-btn" role="button" aria-label="${escapeAttribute(bm('aria'))}" tabindex="0">
      <div class="nexora-slot-main">
        <div class="nexora-slot-icon">
          ${getBookmarkIconSvg(isMobile ? 16 : 20)}
        </div>
        <div class="nexora-slot-copy">
          <span class="nexora-slot-title">${label}</span>
          <span class="nexora-slot-subtext">${subtext}</span>
        </div>
      </div>
      <span class="nexora-slot-cta">${escapeHtml(isMobile ? bm('cta_short') : bm('cta'))}</span>
    </div>
  `;
}

export function renderIntermissionFallbackMarkup(gameId = 'portal') {
  return renderPartnerSlotMarkup(false, gameId);
}

export function bindSupporterEvents(container) {
  if (!container || typeof container.querySelector !== 'function') return;
  const btn = container.querySelector('#nexora-supporter-btn');
  if (!btn || btn.tagName === 'A') return;

  const copyAction = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(window.location.origin);
        showToast(bm('toast_copied'));
      } else {
        showToast(bm('toast_press'));
      }
    } catch (_) {
      showToast(bm('toast_press'));
    }
  };

  btn.addEventListener('click', copyAction);
  btn.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      copyAction();
    }
  });
}

/**
 * True when the slot under a game has something real to show: a direct partner or a booked
 * sponsor or affiliate. With nothing booked the page leaves the slot out entirely.
 */
export function hasBannerToShow() {
  const slot = MONETIZATION_CONFIG.partnerSlot || {};
  if (MONETIZATION_CONFIG.enabled && slot.enabled && /^https:\/\//i.test(String(slot.url || '').trim())) return true;
  return hasLiveBanner('game-below') || Boolean(networkUnitFor(isMobileWidth()));
}

function isMobileWidth() {
  return typeof window !== 'undefined' ? window.innerWidth < 768 : false;
}

/** The ad network's banner for the slot under a game: the phone size on narrow screens. */
function networkUnitFor(isMobile) {
  return liveNetworkUnit(isMobile ? 'mobile' : 'leaderboard');
}

/**
 * Mounts the zero-CLS slot below the player canvas.
 */
export async function mountBannerAd(target, options = {}) {
  injectZeroClsStyles();

  const container = typeof target === 'string' ? document.querySelector(target) : target;
  if (!container) return null;

  container.className = 'nexora-ad-slot-wrapper ad-zone-leaderboard';
  const isMobile = options.isMobile !== undefined
    ? options.isMobile
    : (typeof window !== 'undefined' ? window.innerWidth < 768 : false);
  const gameId = options.gameId || container.dataset?.gameId || 'portal';

  const slot = MONETIZATION_CONFIG.partnerSlot || {};
  if (MONETIZATION_CONFIG.enabled && slot.enabled && /^https:\/\//i.test(String(slot.url || '').trim())) {
    container.innerHTML = renderPartnerSlotMarkup(isMobile, gameId);
    return container;
  }

  // A booked sponsor or affiliate comes first. Then the ad network's banner, in its sandboxed
  // frame, once the player has allowed advertising. Otherwise the sponsor slot (the house banner
  // that sells the slot), never a third-party script outside that frame.
  const unit = hasLiveBanner('game-below') ? null : networkUnitFor(isMobile);
  if (unit) {
    container.innerHTML = renderNetworkBanner(unit);
    return container;
  }
  mountSponsorSlot(container, 'game-below', { isMobile });
  return container;
}

/**
 * Mounts an intermission fallback cleanly inside its rigid envelope.
 */
export async function mountIntermissionAd(target, options = {}) {
  injectZeroClsStyles();
  const container = typeof target === 'string' ? document.querySelector(target) : target;
  if (!container) return null;
  container.className = 'ad-zone-intermission';
  const gameId = options.gameId || container.dataset?.gameId || 'portal';
  container.innerHTML = renderPartnerSlotMarkup(false, gameId);
  bindSupporterEvents(container);
  return container;
}

export class AdContainer {
  constructor(options = {}) {
    this.type = options.type || 'leaderboard';
    this.container = null;
    this.options = options;
    injectZeroClsStyles();
  }

  async mount(target) {
    this.container = typeof target === 'string' ? document.querySelector(target) : target;
    if (!this.container) return null;
    if (this.type === 'intermission') {
      return mountIntermissionAd(this.container, this.options);
    }
    return mountBannerAd(this.container, this.options);
  }
}

export function initMonetization() {
  injectZeroClsStyles();

  const handleExistingSlots = () => {
    const slot = document.getElementById('nexora-banner-slot');
    if (slot && !slot.dataset.nexoraMounted) {
      slot.dataset.nexoraMounted = 'true';
      mountBannerAd(slot);
    }
  };

  if (typeof document !== 'undefined') {
    handleExistingSlots();
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('nexora:consent-updated', () => {
      const slot = document.getElementById('nexora-banner-slot');
      if (slot) {
        mountBannerAd(slot, { force: true });
      }
    });
  }
}

export default {
  MONETIZATION_CONFIG,
  AdContainer,
  detectAdBlock,
  mountBannerAd,
  mountIntermissionAd,
  initMonetization,
  renderPartnerSlotMarkup,
  renderSupporterMarkup,
  renderIntermissionFallbackMarkup
};
