/**
 * Nexora Zero-CLS AdContainer & Dual-Probe Ad-Block Detection Engine
 * 
 * Provides rigid-dimension ad envelopes (728x90 desktop / 320x50 mobile)
 * to completely eliminate Cumulative Layout Shift (CLS).
 * Incorporates a verified dual-probe (Network Canary + DOM Bait) ad-block detection
 * system with graceful fallback to Opera GX gaming affiliate micro-banners
 * and Nexora Supporter bookmarks.
 */

import { MONETIZATION_CONFIG } from '../config/monetization.config.js';
import { showToast } from './Toast.js';

export { MONETIZATION_CONFIG };

// Module-level cache for ad blocker detection
let cachedAdBlockStatus = null;
let probePromise = null;
let stylesInjected = false;

/**
 * Injects rigid zero-CLS CSS containment styles into the document head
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
    /* ==========================================================================
       Nexora Zero-CLS Unified Ad Container System
       ========================================================================== */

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
      border: 1px solid var(--accent-cyan-dim, rgba(0, 243, 255, 0.2));
      background: rgba(4, 5, 8, 0.55);
      border-radius: 8px;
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

    /* Intermission Modal Envelope (300x250) */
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

    /* Ad Frames & Containment */
    .nexora-ad-frame {
      border: 0;
      padding: 0;
      margin: 0;
      overflow: hidden;
      background: transparent;
      display: block;
    }

    /* Opera GX Micro-Banner */
    .opera-gx-micro-banner {
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      text-decoration: none;
      padding: 0 16px;
      background: linear-gradient(90deg, rgba(255, 0, 85, 0.18) 0%, rgba(13, 20, 36, 0.95) 45%, rgba(0, 243, 255, 0.12) 100%);
      border-radius: 6px;
      box-sizing: border-box;
      transition: background 0.2s ease;
      overflow: hidden;
    }

    .opera-gx-micro-banner:hover {
      background: linear-gradient(90deg, rgba(255, 0, 85, 0.25) 0%, rgba(13, 20, 36, 0.98) 45%, rgba(0, 243, 255, 0.18) 100%);
    }

    .opera-gx-icon-box {
      width: 40px;
      height: 40px;
      border-radius: 8px;
      background: #ff0055;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 0 14px rgba(255, 0, 85, 0.7);
      flex-shrink: 0;
    }

    .opera-gx-text-col {
      display: flex;
      flex-direction: column;
      text-align: left;
      margin-left: 14px;
      flex-grow: 1;
      min-width: 0;
    }

    .opera-gx-title {
      font-family: 'Outfit', sans-serif;
      font-weight: 800;
      font-size: 0.90rem;
      color: #ffffff;
      letter-spacing: 0.04em;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .opera-gx-subtext {
      font-size: 0.72rem;
      color: #00f3ff;
      letter-spacing: 0.02em;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      opacity: 0.9;
    }

    .opera-gx-btn {
      padding: 8px 16px;
      font-size: 0.78rem;
      font-weight: 800;
      background: #ff0055;
      border-radius: 6px;
      color: #ffffff;
      box-shadow: 0 0 14px rgba(255, 0, 85, 0.5);
      white-space: nowrap;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      flex-shrink: 0;
      transition: background 0.15s ease;
    }

    .opera-gx-micro-banner:hover .opera-gx-btn {
      background: #ff1a6b;
    }

    /* Mobile Compact Layout (320x50) */
    @media (max-width: 767px) {
      .opera-gx-micro-banner {
        padding: 0 10px;
      }
      .opera-gx-icon-box {
        width: 30px;
        height: 30px;
        border-radius: 6px;
      }
      .opera-gx-text-col {
        margin-left: 8px;
      }
      .opera-gx-title {
        font-size: 0.75rem;
      }
      .opera-gx-subtext {
        font-size: 0.65rem;
      }
      .opera-gx-btn {
        padding: 4px 10px;
        font-size: 0.68rem;
      }
    }

    /* Supporter Banner */
    .nexora-supporter-banner {
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 16px;
      background: linear-gradient(90deg, rgba(0, 243, 255, 0.12) 0%, rgba(13, 20, 36, 0.95) 50%, rgba(184, 41, 247, 0.12) 100%);
      border-radius: 6px;
      box-sizing: border-box;
      cursor: pointer;
      user-select: none;
    }

    @media (max-width: 767px) {
      .nexora-supporter-banner {
        padding: 0 10px;
      }
    }
  `;
  document.head.appendChild(styleEl);
  stylesInjected = true;
}

/**
 * Verified Dual-Probe Ad-Blocker Detection System
 * Evaluates both DOM cosmetic filtering and Network request blocking.
 * 
 * @param {Object} options
 * @param {number} options.timeoutMs - Maximum probe timeout
 * @param {boolean} options.force - Force re-evaluation
 * @returns {Promise<boolean>} True if ad blocker detected, false otherwise
 */
export async function detectAdBlock(options = {}) {
  const timeoutMs = options.timeoutMs || MONETIZATION_CONFIG.adblock?.detectionTimeoutMs || 1200;
  const force = options.force || false;

  if (cachedAdBlockStatus !== null && !force) {
    return cachedAdBlockStatus;
  }

  if (probePromise && !force) {
    return probePromise;
  }

  // Gracefully handle offline mode (PWA / Airplane mode) - never flag offline as adblock
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    cachedAdBlockStatus = false;
    return false;
  }

  probePromise = (async () => {
    // --- PROBE 1: Network Canary Probe ---
    const networkProbe = new Promise((resolve) => {
      if (typeof fetch === 'undefined') {
        resolve(false);
        return;
      }

      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      let timedOut = false;
      const timeoutId = setTimeout(() => {
        timedOut = true;
        if (controller) {
          try { controller.abort(); } catch (_) {}
        }
        resolve(false); // Bounded timeout fails soft
      }, timeoutMs);

      // Safe canonical endpoint for adtech detection
      const canaryUrl = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js';
      fetch(canaryUrl, {
        method: 'HEAD',
        mode: 'no-cors',
        cache: 'no-store',
        signal: controller ? controller.signal : undefined
      })
        .then(() => {
          if (!timedOut) {
            clearTimeout(timeoutId);
            resolve(false); // Request went through
          }
        })
        .catch((err) => {
          if (!timedOut) {
            clearTimeout(timeoutId);
            if (err && err.name === 'AbortError') {
              resolve(false);
            } else {
              resolve(true); // Network blocked / DNS sinkholed
            }
          }
        });
    });

    // --- PROBE 2: DOM Element Bait Probe ---
    const domProbe = new Promise((resolve) => {
      try {
        if (typeof document === 'undefined' || !document.body) {
          resolve(false);
          return;
        }

        const bait = document.createElement('div');
        bait.className = 'adsbox banner-ad ad-zone-sponsor google-ad pub_300x250 pub_728x90 textads banner_ads';
        bait.setAttribute('aria-hidden', 'true');
        bait.style.cssText = 'position:absolute!important;left:-9999px!important;top:-9999px!important;width:1px!important;height:1px!important;pointer-events:none!important;';

        document.body.appendChild(bait);

        const checkBait = () => {
          try {
            const isBlocked = bait.offsetParent === null ||
              bait.offsetHeight === 0 ||
              bait.offsetWidth === 0 ||
              window.getComputedStyle(bait).display === 'none' ||
              window.getComputedStyle(bait).visibility === 'hidden';

            if (bait.parentNode) bait.parentNode.removeChild(bait);
            resolve(isBlocked);
          } catch (_) {
            if (bait.parentNode) bait.parentNode.removeChild(bait);
            resolve(false);
          }
        };

        if (typeof requestAnimationFrame === 'function') {
          requestAnimationFrame(checkBait);
        } else {
          setTimeout(checkBait, 16);
        }
      } catch (_) {
        resolve(false);
      }
    });

    let networkBlocked = false;
    let domBlocked = false;

    try {
      const results = await Promise.allSettled([networkProbe, domProbe]);
      networkBlocked = results[0].status === 'fulfilled' ? results[0].value : false;
      domBlocked = results[1].status === 'fulfilled' ? results[1].value : false;
    } catch (_) {
      networkBlocked = false;
      domBlocked = false;
    }

    // Mathematical Ground Truth: True if EITHER cosmetic DOM bait OR network canary is blocked (DEF-MON-02)
    const isBlocked = domBlocked || networkBlocked;
    cachedAdBlockStatus = isBlocked;
    probePromise = null;
    return isBlocked;
  })();

  return probePromise;
}

function getOperaGxIconSvg(size = 20) {
  return `
    <svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="#ffffff" aria-hidden="true">
      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm0-13.5c-2.48 0-4.5 2.46-4.5 5.5s2.02 5.5 4.5 5.5 4.5-2.46 4.5-5.5-2.02-5.5-4.5-5.5z"/>
    </svg>
  `;
}

function getBookmarkIconSvg(size = 20) {
  return `
    <svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="#00f3ff" aria-hidden="true">
      <path d="M17 3H7c-1.1 0-1.99.9-1.99 2L5 21l7-3 7 3V5c0-1.1-.9-2-2-2z"/>
    </svg>
  `;
}

export function renderOperaGxBannerMarkup(isMobile = false, gameId = 'portal', creatorId = '') {
  const affiliate = MONETIZATION_CONFIG.affiliates?.operaGx || {};
  
  // Detect Mobile Operating System for Precise Campaign Routing (DEF-MON-04)
  let targetUrl = affiliate.desktopUrl || affiliate.url || 'https://opera.pxf.io/c/nexora-desktop';
  if (typeof navigator !== 'undefined') {
    const ua = navigator.userAgent || '';
    if (/android/i.test(ua)) {
      targetUrl = affiliate.androidUrl || targetUrl;
    } else if (/iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) {
      targetUrl = affiliate.iosUrl || targetUrl;
    }
  }

  // Append Developer SubID Attribution for Verifiable Revshare (DEF-MON-05)
  const subId1 = encodeURIComponent(gameId);
  const subId2 = creatorId ? `&subId2=${encodeURIComponent(creatorId)}` : '';
  const separator = targetUrl.includes('?') ? '&' : '?';
  const finalUrl = `${targetUrl}${separator}subId1=${subId1}${subId2}`;

  if (isMobile) {
    return `
      <a href="${finalUrl}" target="_blank" rel="sponsored noopener noreferrer" class="opera-gx-micro-banner" title="Get Opera GX Gaming Browser">
        <div style="display:flex; align-items:center; min-width:0;">
          <div class="opera-gx-icon-box">
            ${getOperaGxIconSvg(16)}
          </div>
          <div class="opera-gx-text-col">
            <span class="opera-gx-title">OPERA GX GAMING</span>
            <span class="opera-gx-subtext">Zero Lag • Free Download</span>
          </div>
        </div>
        <div class="opera-gx-btn">GET →</div>
      </a>
    `;
  }

  return `
    <a href="${finalUrl}" target="_blank" rel="sponsored noopener noreferrer" class="opera-gx-micro-banner" title="Get Opera GX Gaming Browser for 60FPS">
      <div style="display:flex; align-items:center; min-width:0;">
        <div class="opera-gx-icon-box">
          ${getOperaGxIconSvg(22)}
        </div>
        <div class="opera-gx-text-col">
          <span class="opera-gx-title">${affiliate.tagline || 'RECOMMENDED FOR 60FPS: OPERA GX'}</span>
          <span class="opera-gx-subtext">${affiliate.subtext || 'Built-in RAM & CPU limiters for zero browser gaming lag • Free Download'}</span>
        </div>
      </div>
      <div class="opera-gx-btn">${affiliate.buttonText || 'GET OPERA GX →'}</div>
    </a>
  `;
}

export function renderSupporterMarkup(isMobile = false) {
  const supporter = MONETIZATION_CONFIG.affiliates?.nexoraSupporter || {};

  return `
    <div class="nexora-supporter-banner" id="nexora-supporter-btn" role="banner" aria-label="Nexora Supporter" tabindex="0">
      <div style="display:flex; align-items:center; min-width:0;">
        <div style="width:${isMobile ? '28px' : '36px'}; height:${isMobile ? '28px' : '36px'}; border-radius:6px; background:rgba(0,243,255,0.15); display:flex; align-items:center; justify-content:center; border:1px solid #00f3ff; flex-shrink:0;">
          ${getBookmarkIconSvg(isMobile ? 16 : 20)}
        </div>
        <div class="opera-gx-text-col">
          <span class="opera-gx-title" style="color:#00f3ff;">${supporter.tagline || '100% CLEAN & AD-FREE • NEXORA SUPPORTER'}</span>
          <span class="opera-gx-subtext">${supporter.subtext || 'Love instant pop-up free gaming? Bookmark NexoraPlay!'}</span>
        </div>
      </div>
      <div class="opera-gx-btn" style="background:#00f3ff; color:#07090e;">${isMobile ? 'BOOKMARK' : 'BOOKMARK (Ctrl+D)'}</div>
    </div>
  `;
}

export function renderIntermissionFallbackMarkup(gameId = 'portal', creatorId = '') {
  return renderOperaGxBannerMarkup(false, gameId, creatorId);
}

export function bindSupporterEvents(container) {
  if (!container) return;
  const btn = container.querySelector('#nexora-supporter-btn');
  if (!btn) return;

  const copyAction = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(window.location.origin);
        showToast('Portal link copied! Press Ctrl+D to bookmark!');
      } else {
        showToast('Press Ctrl+D (Cmd+D on Mac) to bookmark NexoraPlay!');
      }
    } catch (_) {
      showToast('Press Ctrl+D to bookmark NexoraPlay!');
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
 * Mounts a rigid zero-CLS leaderboard banner ad into the target element.
 * 
 * @param {HTMLElement|string} target - DOM Element or selector
 * @param {Object} options - Configuration overrides
 * @returns {Promise<HTMLElement>} The mounted container element
 */
export async function mountBannerAd(target, options = {}) {
  injectZeroClsStyles();

  const container = typeof target === 'string' ? document.querySelector(target) : target;
  if (!container) return null;

  // Enforce zero-CLS envelope classes
  container.className = 'nexora-ad-slot-wrapper ad-zone-leaderboard';
  const isMobile = (options.isMobile !== undefined) ? options.isMobile : (typeof window !== 'undefined' ? window.innerWidth < 768 : false);
  const gameId = options.gameId || container.dataset?.gameId || 'portal';
  const creatorId = options.creatorId || container.dataset?.creatorId || '';

  // Check consent state
  const hasAdvertisingConsent = typeof window !== 'undefined' && window.NexoraConsent
    ? window.NexoraConsent.hasConsent('advertising')
    : true;

  const isBlocked = await detectAdBlock({ force: options.force });

  // Clean fallback rendering
  const activeAffiliate = MONETIZATION_CONFIG.adblock?.activeAffiliate || 'operaGx';
  if (isBlocked || !MONETIZATION_CONFIG.enabled || !hasAdvertisingConsent) {
    if (activeAffiliate === 'nexoraSupporter') {
      container.innerHTML = renderSupporterMarkup(isMobile);
      bindSupporterEvents(container);
    } else {
      container.innerHTML = renderOperaGxBannerMarkup(isMobile, gameId, creatorId);
    }
    return container;
  }

  // Fallback to affiliate if programmatic network not active
  container.innerHTML = renderOperaGxBannerMarkup(isMobile, gameId, creatorId);
  return container;
}

/**
 * Mounts an intermission ad (clean stub for backward compatibility;
 * intermissions are non-intrusively handled via NextGameDrawer).
 * 
 * @param {HTMLElement|string} target - DOM Element or selector
 * @param {Object} options - Configuration overrides
 * @returns {Promise<HTMLElement|null>}
 */
export async function mountIntermissionAd(target, options = {}) {
  injectZeroClsStyles();
  const container = typeof target === 'string' ? document.querySelector(target) : target;
  if (!container) return null;
  container.className = 'ad-zone-intermission';
  const gameId = options.gameId || container.dataset?.gameId || 'portal';
  const creatorId = options.creatorId || container.dataset?.creatorId || '';
  container.innerHTML = renderOperaGxBannerMarkup(false, gameId, creatorId);
  return container;
}

/**
 * Reusable AdContainer Component Class
 */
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

/**
 * Initializes ad slots and binds to dynamic consent update events
 */
export function initMonetization() {
  injectZeroClsStyles();

  const handleExistingSlots = () => {
    const slot = document.getElementById('nexora-banner-slot') || document.getElementById('aads-banner-slot');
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
      const slot = document.getElementById('nexora-banner-slot') || document.getElementById('aads-banner-slot');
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
  renderOperaGxBannerMarkup,
  renderSupporterMarkup,
  renderIntermissionFallbackMarkup
};
