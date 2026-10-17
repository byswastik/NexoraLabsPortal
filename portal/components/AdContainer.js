/**
 * Nexora Zero-CLS AdContainer & Dual-Probe Ad-Block Detection Engine
 * 
 * Provides rigid-dimension ad envelopes (728x90 desktop / 320x50 mobile, 300x250 intermission)
 * to completely eliminate Cumulative Layout Shift (CLS).
 * Incorporates a dual-probe (Network Canary + DOM Element Bait) ad-block detection system
 * that gracefully falls back to non-intrusive Opera GX gaming affiliate micro-banners
 * and Nexora Supporter badges without breaking canvas coordinates or interrupting gameplay.
 */

import { MONETIZATION_CONFIG } from '../config/monetization.config.js';

export { MONETIZATION_CONFIG };

// Module-level cache for ad blocker detection
let cachedAdBlockStatus = null;
let probePromise = null;
let stylesInjected = false;

/**
 * Injects required rigid zero-CLS CSS containment styles into the document head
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
       Nexora Zero-CLS Ad Container System
       ========================================================================== */

    /* Leaderboard Banner Envelope (728x90 Desktop / 320x50 Mobile) */
    .ad-zone-leaderboard {
      width: 100%;
      max-width: 728px;
      height: 90px;
      min-height: 90px;
      aspect-ratio: 728 / 90;
      margin: 0 auto;
      contain: layout size;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      box-sizing: border-box;
      position: relative;
    }

    @media (max-width: 767px) {
      .ad-zone-leaderboard {
        max-width: 320px;
        height: 50px;
        min-height: 50px;
        aspect-ratio: 320 / 50;
      }
    }

    /* Intermission Modal Overlay Envelope (300x250) */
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

    /* Skyscraper / Side Scaffold Envelope (160x600) */
    .ad-zone-skyscraper {
      width: 160px;
      height: 600px;
      min-height: 600px;
      aspect-ratio: 160 / 600;
      contain: layout size;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      box-sizing: border-box;
      position: relative;
    }

    @media (max-width: 1280px) {
      .ad-zone-skyscraper {
        display: none !important;
      }
    }

    /* Ad Frames & Common Containment */
    .nexora-ad-frame {
      border: 0;
      padding: 0;
      margin: 0;
      overflow: hidden;
      background: transparent;
      display: block;
    }

    /* ==========================================================================
       Non-Intrusive Opera GX Affiliate & Supporter Micro-Banners
       ========================================================================== */

    .opera-gx-micro-banner {
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      text-decoration: none;
      padding: 0 16px;
      background: linear-gradient(90deg, rgba(255, 0, 85, 0.18) 0%, rgba(13, 20, 36, 0.95) 45%, rgba(0, 243, 255, 0.12) 100%);
      border: 1px solid rgba(255, 0, 85, 0.45);
      border-radius: 8px;
      box-shadow: 0 0 20px rgba(255, 0, 85, 0.2);
      box-sizing: border-box;
      transition: border-color 0.2s ease, transform 0.2s ease, box-shadow 0.2s ease;
      overflow: hidden;
    }

    .opera-gx-micro-banner:hover {
      border-color: #ff0055;
      box-shadow: 0 0 28px rgba(255, 0, 85, 0.35);
      transform: translateY(-1px);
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
      font-size: 0.92rem;
      color: #ffffff;
      letter-spacing: 0.04em;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .opera-gx-subtext {
      font-size: 0.73rem;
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
      transition: background 0.15s ease, box-shadow 0.15s ease;
    }

    .opera-gx-micro-banner:hover .opera-gx-btn {
      background: #ff1a6b;
      box-shadow: 0 0 20px rgba(255, 0, 85, 0.85);
    }

    /* Mobile Compact Layout for 320x50 Banner */
    @media (max-width: 767px) {
      .opera-gx-micro-banner {
        padding: 0 10px;
      }
      .opera-gx-icon-box {
        width: 30px;
        height: 30px;
        border-radius: 6px;
      }
      .opera-gx-icon-box svg {
        width: 18px;
        height: 18px;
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
        padding: 5px 10px;
        font-size: 0.7rem;
      }
    }

    /* Intermission Card (300x250) */
    .opera-gx-intermission-card {
      width: 100%;
      height: 100%;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      text-decoration: none;
      padding: 16px;
      background: linear-gradient(180deg, rgba(255, 0, 85, 0.15) 0%, rgba(13, 20, 36, 0.95) 40%, rgba(0, 243, 255, 0.1) 100%);
      border: 1px solid rgba(255, 0, 85, 0.45);
      border-radius: 10px;
      box-shadow: 0 0 24px rgba(255, 0, 85, 0.22);
      box-sizing: border-box;
      transition: transform 0.2s ease, box-shadow 0.2s ease;
    }

    .opera-gx-intermission-card:hover {
      border-color: #ff0055;
      transform: translateY(-2px);
      box-shadow: 0 0 32px rgba(255, 0, 85, 0.35);
    }

    .intermission-card-header {
      display: flex;
      align-items: center;
      gap: 12px;
      text-align: left;
    }

    .intermission-features {
      list-style: none;
      padding: 0;
      margin: 10px 0;
      text-align: left;
      font-size: 0.76rem;
      color: var(--text-medium, #94a3b8);
      line-height: 1.6;
    }

    .intermission-features li {
      display: flex;
      align-items: center;
      gap: 6px;
      color: #e2e8f0;
    }

    .intermission-features li span.check {
      color: #00f3ff;
      font-weight: bold;
    }

    .intermission-card-btn {
      width: 100%;
      padding: 10px 14px;
      font-size: 0.82rem;
      font-weight: 800;
      background: #ff0055;
      border-radius: 6px;
      color: #ffffff;
      text-align: center;
      box-shadow: 0 0 16px rgba(255, 0, 85, 0.55);
      letter-spacing: 0.05em;
      text-transform: uppercase;
      box-sizing: border-box;
    }

    /* Supporter Badge Alternative (GitHub Star) */
    .nexora-supporter-banner {
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      text-decoration: none;
      padding: 0 16px;
      background: linear-gradient(90deg, rgba(0, 243, 255, 0.12) 0%, rgba(13, 20, 36, 0.95) 50%, rgba(184, 41, 247, 0.12) 100%);
      border: 1px solid rgba(0, 243, 255, 0.4);
      border-radius: 8px;
      box-sizing: border-box;
      box-shadow: 0 0 20px rgba(0, 243, 255, 0.15);
      transition: all 0.2s ease;
    }

    .nexora-supporter-banner:hover {
      border-color: #00f3ff;
      box-shadow: 0 0 28px rgba(0, 243, 255, 0.3);
    }
  `;
  document.head.appendChild(styleEl);
  stylesInjected = true;
}

/**
 * Dual-Probe Ad-Blocker Detection System
 * Probe 1: Network Canary (Fetch probe to ad server asset)
 * Probe 2: DOM Element Bait (Class-filtered bait element inspection)
 * 
 * @param {Object} options
 * @param {number} options.timeoutMs - Maximum probe timeout before resolving
 * @param {boolean} options.force - Force re-evaluation instead of using cache
 * @returns {Promise<boolean>} True if ad blocker is active, false if clean
 */
export async function detectAdBlock(options = {}) {
  const timeoutMs = options.timeoutMs || MONETIZATION_CONFIG.adblock.detectionTimeoutMs || 1200;
  const force = options.force || false;

  if (cachedAdBlockStatus !== null && !force) {
    return cachedAdBlockStatus;
  }

  if (probePromise && !force) {
    return probePromise;
  }

  // If monetization is globally disabled or ad networks are off, fallback to supporter/affiliate badge
  if (!MONETIZATION_CONFIG.enabled || !MONETIZATION_CONFIG.networks?.aads?.enabled) {
    cachedAdBlockStatus = true;
    return true;
  }

  probePromise = (async () => {
    let networkBlocked = false;
    let domBlocked = false;

    // --- PROBE 1: Network Canary Fetch Probe ---
    const networkProbePromise = new Promise((resolve) => {
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timeoutId = setTimeout(() => {
        if (controller) controller.abort();
        // Slow mobile network or CDN latency should not falsely penalize user as ad blocker (P1-20)
        resolve(false);
      }, timeoutMs);

      // Canary URL pointing to known ad network favicon / tracker endpoint
      const canaryUrl = 'https://ad.a-ads.com/favicon.ico';
      fetch(canaryUrl, {
        method: 'HEAD',
        mode: 'no-cors',
        cache: 'no-store',
        signal: controller ? controller.signal : undefined
      })
        .then(() => {
          clearTimeout(timeoutId);
          resolve(false); // Clean network response
        })
        .catch(() => {
          clearTimeout(timeoutId);
          resolve(true); // Network blocked / DNS sinkholed
        });
    });

    // --- PROBE 2: DOM Element Bait Probe ---
    const domProbePromise = new Promise((resolve) => {
      try {
        if (typeof document === 'undefined') {
          resolve(false);
          return;
        }

        const bait = document.createElement('div');
        bait.className = 'adsbox banner-ad ad-zone-sponsor google-ad pub_300x250 pub_300x250m pub_728x90 textads banner_ads';
        bait.setAttribute('aria-hidden', 'true');
        bait.style.cssText = 'position:absolute!important;left:-9999px!important;top:-9999px!important;width:1px!important;height:1px!important;pointer-events:none!important;';
        
        document.body.appendChild(bait);

        // Allow layout pass for cosmetic blockers (uBlock, AdGuard) to apply display:none
        requestAnimationFrame(() => {
          try {
            const isBlocked = bait.offsetParent === null ||
              bait.offsetHeight === 0 ||
              bait.offsetWidth === 0 ||
              window.getComputedStyle(bait).display === 'none' ||
              window.getComputedStyle(bait).visibility === 'hidden';

            bait.remove();
            resolve(isBlocked);
          } catch (e) {
            if (bait.parentNode) bait.remove();
            resolve(false);
          }
        });
      } catch (e) {
        resolve(false);
      }
    });

    // Execute both probes concurrently with bounded race
    try {
      const [netResult, domResult] = await Promise.all([networkProbePromise, domProbePromise]);
      networkBlocked = netResult;
      domBlocked = domResult;
    } catch (e) {
      networkBlocked = false;
    }

    // Ground truth: DOM bait is reliable; require DOM bait confirmation to avoid false positives (P1-20)
    const isBlocked = domBlocked || (networkBlocked && domBlocked);
    cachedAdBlockStatus = isBlocked;
    probePromise = null;
    return isBlocked;
  })();

  return probePromise;
}

/**
 * Creates SVG icon string for Opera GX gaming browser
 */
function getOperaGxIconSvg(size = 22) {
  return `
    <svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="#ffffff" aria-hidden="true">
      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm0-13.5c-2.48 0-4.5 2.46-4.5 5.5s2.02 5.5 4.5 5.5 4.5-2.46 4.5-5.5-2.02-5.5-4.5-5.5z"/>
    </svg>
  `;
}

/**
 * Creates SVG icon string for Nexora Supporter Star / Bookmark
 */
function getGitHubStarIconSvg(size = 22) {
  return `
    <svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="#00f3ff" aria-hidden="true">
      <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/>
    </svg>
  `;
}

/**
 * Renders the HTML markup for non-intrusive Opera GX affiliate micro-banner
 * Fits strictly into either 728x90 (desktop) or 320x50 (mobile)
 * 
 * @param {boolean} isMobile - Render mobile-compact layout
 * @returns {string} HTML markup
 */
export function renderOperaGxBannerMarkup(isMobile = false) {
  const affiliate = MONETIZATION_CONFIG.affiliates.operaGx;
  const targetUrl = affiliate.url || affiliate.affiliateUrl || 'https://opera.pxf.io/nexora';

  if (isMobile) {
    return `
      <a href="${targetUrl}" target="_blank" rel="sponsored noopener noreferrer" class="opera-gx-micro-banner" title="Get Opera GX Gaming Browser">
        <div style="display:flex; align-items:center; min-width:0;">
          <div class="opera-gx-icon-box">
            ${getOperaGxIconSvg(18)}
          </div>
          <div class="opera-gx-text-col">
            <span class="opera-gx-title">OPERA GX GAMING</span>
            <span class="opera-gx-subtext">Zero Lag &bull; Free Download</span>
          </div>
        </div>
        <div class="opera-gx-btn">GET &rarr;</div>
      </a>
    `;
  }

  return `
    <a href="${targetUrl}" target="_blank" rel="sponsored noopener noreferrer" class="opera-gx-micro-banner" title="Get Opera GX Gaming Browser for 60FPS">
      <div style="display:flex; align-items:center; min-width:0;">
        <div class="opera-gx-icon-box">
          ${getOperaGxIconSvg(24)}
        </div>
        <div class="opera-gx-text-col">
          <span class="opera-gx-title">${affiliate.tagline || 'RECOMMENDED FOR 60FPS: OPERA GX'}</span>
          <span class="opera-gx-subtext">${affiliate.subtext || 'Built-in RAM & CPU limiters for zero browser gaming lag &bull; Free Download'}</span>
        </div>
      </div>
      <div class="opera-gx-btn">${affiliate.buttonText || 'GET OPERA GX &rarr;'}</div>
    </a>
  `;
}

/**
 * Renders the HTML markup for Nexora Supporter micro-banner
 * @returns {string} HTML markup
 */
export function renderSupporterMarkup(isMobile = false) {
  const supporter = MONETIZATION_CONFIG.affiliates.nexoraSupporter || MONETIZATION_CONFIG.affiliates.githubStar || {};

  return `
    <div class="nexora-supporter-banner" role="banner" aria-label="Nexora Supporter" style="cursor: pointer;" onclick="if(navigator.clipboard){navigator.clipboard.writeText(window.location.origin);if(window.showToast)window.showToast('Portal link copied! Press Ctrl+D to bookmark!');}else{alert('Press Ctrl+D (or Cmd+D on Mac) to bookmark NexoraPlay!');}">
      <div style="display:flex; align-items:center; min-width:0;">
        <div style="width:36px; height:36px; border-radius:8px; background:rgba(0,243,255,0.15); display:flex; align-items:center; justify-content:center; border:1px solid #00f3ff; flex-shrink:0;">
          ${getGitHubStarIconSvg(20)}
        </div>
        <div class="opera-gx-text-col">
          <span class="opera-gx-title" style="color:#00f3ff;">${supporter.tagline || 'AD-FREE GAMING ACTIVE • NEXORA SUPPORTER'}</span>
          <span class="opera-gx-subtext">${supporter.subtext || 'Love fast, pop-up free games? Press Ctrl+D to bookmark NexoraPlay!'}</span>
        </div>
      </div>
      <div class="opera-gx-btn" style="background:#00f3ff; color:#07090e; box-shadow:0 0 14px rgba(0,243,255,0.5);">${supporter.buttonText || 'BOOKMARK (Ctrl+D)'}</div>
    </div>
  `;
}

/**
 * Renders the HTML markup for 300x250 intermission card
 * @returns {string} HTML markup
 */
export function renderIntermissionFallbackMarkup() {
  const affiliate = MONETIZATION_CONFIG.affiliates.operaGx;
  const targetUrl = affiliate.url || affiliate.affiliateUrl || 'https://opera.pxf.io/nexora';

  return `
    <a href="${targetUrl}" target="_blank" rel="sponsored noopener noreferrer" class="opera-gx-intermission-card" title="Install Opera GX Gaming Browser">
      <div class="intermission-card-header">
        <div class="opera-gx-icon-box" style="width:44px; height:44px;">
          ${getOperaGxIconSvg(26)}
        </div>
        <div>
          <div style="font-family:'Outfit', sans-serif; font-weight:800; font-size:1rem; color:#ffffff;">OPERA GX GAMING</div>
          <div style="font-size:0.75rem; color:#00f3ff;">The Browser Built for Gamers</div>
        </div>
      </div>
      <ul class="intermission-features">
        <li><span class="check">&#10003;</span> CPU, RAM &amp; Network Bandwidth Limiters</li>
        <li><span class="check">&#10003;</span> Zero Frame Drops on HTML5 Games</li>
        <li><span class="check">&#10003;</span> Built-in Free VPN &amp; Ad Blocker</li>
        <li><span class="check">&#10003;</span> Discord &amp; Twitch in Sidebar</li>
      </ul>
      <div class="intermission-card-btn">
        INSTALL OPERA GX FREE &rarr;
      </div>
    </a>
  `;
}

/**
 * Mounts a rigid zero-CLS leaderboard banner ad into the target element.
 * Respects MONETIZATION_CONFIG toggles and initiates dual-probe adblock detection.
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
  container.classList.add('ad-zone-leaderboard');
  const isMobile = (options.isMobile !== undefined) ? options.isMobile : (window.innerWidth < 768);

  // Check ad-block status via dual probe
  const isBlocked = await detectAdBlock();
  const hasAdvertisingConsent = typeof window !== 'undefined' && window.NexoraConsent ? window.NexoraConsent.hasConsent('advertising') : true;
  const aadsConfig = MONETIZATION_CONFIG.networks?.aads;
  const aadsEnabled = Boolean(aadsConfig && aadsConfig.enabled && hasAdvertisingConsent);

  // If ad blocker is active, ads disabled globally, network disabled, or no consent, mount fallback immediately
  if (isBlocked || !MONETIZATION_CONFIG.enabled || !MONETIZATION_CONFIG.zones.playerBanner || !aadsEnabled) {
    const activeAffiliate = MONETIZATION_CONFIG.adblock.activeAffiliate || 'operaGx';
    if (activeAffiliate === 'githubStar' || activeAffiliate === 'nexoraSupporter') {
      container.innerHTML = renderSupporterMarkup(isMobile);
    } else {
      container.innerHTML = renderOperaGxBannerMarkup(isMobile);
    }
    return container;
  }

  // --- Render Ad Network Placement ---
  if (aadsConfig && aadsConfig.enabled) {
    const bannerId = isMobile ? (aadsConfig.bannerIdMobile || aadsConfig.bannerId) : (aadsConfig.bannerIdDesktop || aadsConfig.bannerId);
    const size = isMobile ? '320x50' : '728x90';
    const width = isMobile ? '320' : '728';
    const height = isMobile ? '50' : '90';

    container.innerHTML = `
      <iframe
        data-aa="${bannerId}"
        src="https://ad.a-ads.com/${bannerId}?size=${size}"
        class="nexora-ad-frame"
        style="width: 100%; max-width: ${width}px; height: ${height}px;"
        loading="lazy"
        sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation"
        title="Sponsored Advertisement"
      ></iframe>
    `;

    // Secondary fallback guard in case the iframe encounters an inline error or collapses
    const iframe = container.querySelector('iframe');
    if (iframe) {
      iframe.onerror = () => {
        container.innerHTML = renderOperaGxBannerMarkup(isMobile);
      };
    }
  } else {
    // No networks enabled: fallback to affiliate
    container.innerHTML = renderOperaGxBannerMarkup(isMobile);
  }

  return container;
}

/**
 * Mounts a rigid zero-CLS intermission ad into the target element.
 * 
 * @param {HTMLElement|string} target - DOM Element or selector
 * @param {Object} options - Configuration overrides
 * @returns {Promise<HTMLElement>} The mounted container element
 */
export async function mountIntermissionAd(target, options = {}) {
  injectZeroClsStyles();

  const container = typeof target === 'string' ? document.querySelector(target) : target;
  if (!container) return null;

  // Enforce rigid zero-CLS dimension envelope
  container.classList.add('ad-zone-intermission');

  const isBlocked = await detectAdBlock();
  const hasAdvertisingConsent = typeof window !== 'undefined' && window.NexoraConsent ? window.NexoraConsent.hasConsent('advertising') : true;
  const aadsConfig = MONETIZATION_CONFIG.networks?.aads;
  const aadsEnabled = Boolean(aadsConfig && aadsConfig.enabled && hasAdvertisingConsent);

  if (isBlocked || !MONETIZATION_CONFIG.enabled || !MONETIZATION_CONFIG.zones.intermissionGameOver || !aadsEnabled) {
    container.innerHTML = renderIntermissionFallbackMarkup();
    return container;
  }

  // --- Render Ad Network Placement (300x250) ---
  if (aadsConfig && aadsConfig.enabled && aadsConfig.interstitialId) {
    const interstitialId = aadsConfig.interstitialId;

    container.innerHTML = `
      <iframe
        data-aa="${interstitialId}"
        src="https://ad.a-ads.com/${interstitialId}?size=300x250"
        class="nexora-ad-frame"
        style="width: 300px; height: 250px;"
        loading="lazy"
        sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation"
        title="Intermission Advertisement"
      ></iframe>
    `;

    const iframe = container.querySelector('iframe');
    if (iframe) {
      iframe.onerror = () => {
        container.innerHTML = renderIntermissionFallbackMarkup();
      };
    }
  } else {
    container.innerHTML = renderIntermissionFallbackMarkup();
  }

  return container;
}

/**
 * Reusable AdContainer Component Class
 */
export class AdContainer {
  constructor(options = {}) {
    this.type = options.type || 'leaderboard'; // 'leaderboard', 'intermission', 'skyscraper'
    this.container = null;
    this.options = options;
    injectZeroClsStyles();
  }

  /**
   * Mounts the ad container into a parent or attaches to existing element
   * @param {HTMLElement|string} target
   */
  async mount(target) {
    this.container = typeof target === 'string' ? document.querySelector(target) : target;
    if (!this.container) return;

    if (this.type === 'intermission') {
      await mountIntermissionAd(this.container, this.options);
    } else {
      await mountBannerAd(this.container, this.options);
    }
    return this.container;
  }
}

/**
 * Automatically initializes and hooks into any ad slots present in the DOM
 */
export function initMonetization() {
  injectZeroClsStyles();

  const handleExistingSlots = () => {
    // 1. Leaderboard Banner Slot in GamePlayer or Portal
    const bannerSlot = document.getElementById('aads-banner-slot');
    if (bannerSlot && !bannerSlot.dataset.nexoraMounted) {
      bannerSlot.dataset.nexoraMounted = 'true';
      mountBannerAd(bannerSlot);
    }

    // 2. Intermission Slot in Game-Over Modal
    const intermissionSlot = document.getElementById('aads-intermission-ad-container');
    if (intermissionSlot && !intermissionSlot.dataset.nexoraMounted) {
      intermissionSlot.dataset.nexoraMounted = 'true';
      mountIntermissionAd(intermissionSlot);
    }
  };

  // Run on current DOM state
  if (typeof document !== 'undefined') {
    handleExistingSlots();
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
