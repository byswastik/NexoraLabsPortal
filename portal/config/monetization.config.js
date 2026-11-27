/**
 * Nexora Monetization & Revenue Configuration
 * High-trust, family-friendly, zero-cost monetization configuration.
 * Optimized for Cloudflare Pages edge delivery (*.pages.dev).
 */

export const MONETIZATION_CONFIG = {
  // Master toggle: Set to false to disable all affiliate/ad slots
  enabled: true,

  // A-ADS and Network Verification Constants (DEF-29-01)
  AADS_PUBLISHER_ID: 2642598,
  AADS_INTERSTITIAL_ID: 2642599,
  CREATOR_REV_SHARE: 0.70,
  OPERA_GX_AFFILIATE_URL: 'https://opera.pxf.io/c/nexora-desktop',
  ADBLOCK_DETECTION_TIMEOUT_MS: 1200,

  // Programmatic Game Ad Networks (Google AFG / H5 Games Ads)
  networks: {
    googleAfg: {
      enabled: false,                  // Set true upon Google AFG approval
      publisherId: '',                 // ca-pub-XXXXXXXXXXXXXXXX
      coppaCompliant: true,            // Enforce TFCD child-directed treatment
      channelId: 'nexora_portal'
    }
  },

  // Verified Gaming & Community Affiliates
  affiliates: {
    operaGx: {
      enabled: true,
      url: 'https://opera.pxf.io/c/nexora-desktop',
      desktopUrl: 'https://opera.pxf.io/c/nexora-desktop',
      androidUrl: 'https://play.google.com/store/apps/details?id=com.opera.gx&referrer=utm_source%3Dnexoraplay',
      iosUrl: 'https://apps.apple.com/app/opera-gx-gaming-browser/id1559740516',
      badgeText: 'Get Opera GX',
      buttonText: 'GET OPERA GX →',
      tagline: 'RECOMMENDED FOR 60FPS: OPERA GX',
      subtext: 'Built-in RAM & CPU limiters for zero browser gaming lag • Free Download'
    },
    nexoraSupporter: {
      enabled: true,
      badgeText: 'Bookmark NexoraPlay',
      buttonText: 'BOOKMARK (Ctrl+D)',
      tagline: '100% CLEAN & AD-FREE • NEXORA SUPPORTER',
      subtext: 'Love fast, pop-up free games? Press Ctrl+D to bookmark NexoraPlay!'
    }
  },

  // Developer Economics & Revenue Sharing Architecture
  economics: {
    developerSharePercent: 75,         // 75% developer / 25% platform split
    payoutThresholdUsd: 25.00,          // Low $25 threshold for students
    directSponsorKeepPercent: 100,      // 100% of direct developer donations kept
    supportedPayoutRails: ['paypal', 'upi', 'stripe_express']
  },

  // Ad-blocker detection & fallback behaviors
  adblock: {
    enabled: true,
    fallbackBadge: true,
    detectionTimeoutMs: 1200,          // Probe cutoff timeout in milliseconds
    showSupporterBadge: true,          // Allow cycling between Opera GX and Nexora Supporter
    activeAffiliate: 'operaGx'         // 'operaGx' or 'nexoraSupporter'
  },

  // Active Placement Zones
  zones: {
    playerBanner: true,                // Banner directly below game player
    intermissionGameOver: true,        // Active non-intrusive break between rounds
    sideScaffolds: false,              // Permanently disabled to avoid layout thrashing
    categoryHeader: false              // Top of category browsing pages
  },

  // AFG Intermission Timing & Safety Frequency Caps
  intermission: {
    minCooldownSeconds: 180,           // S-Tier Policy: 180s minimum between breaks
    countdownSeconds: 3,
    cooldownRounds: 1
  },

  // Rewarded Video Ad Placement Settings (DEF-02-02)
  rewardedAd: {
    displayTimeoutMs: 30000,           // 30s timeout preventing starvation of video ads
    skipOffsetMs: 5000,                // 5s skip grace period
    gracefulResolveOnTimeout: true     // Resolve gracefully rather than killing progress
  }
};

export default MONETIZATION_CONFIG;
