/**
 * Nexora Monetization & Revenue Configuration
 * High-trust, family-friendly, zero-cost monetization configuration.
 * Optimized for Cloudflare Pages edge delivery (*.pages.dev).
 */

export const MONETIZATION_CONFIG = {
  // Master toggle: Set to false to disable all affiliate/ad slots
  enabled: true,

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
      url: 'https://opera.pxf.io/nexora',
      affiliateUrl: 'https://opera.pxf.io/nexora',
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
    intermissionGameOver: false,       // Controlled via NextGameDrawer overlay (non-intrusive)
    sideScaffolds: false,              // Permanently disabled to avoid layout thrashing
    categoryHeader: false              // Top of category browsing pages
  },

  // AFG Intermission Timing & Safety Frequency Caps
  intermission: {
    minCooldownSeconds: 120,           // Google Policy: Minimum 120s between interstitials
    countdownSeconds: 3,
    cooldownRounds: 1
  }
};

export default MONETIZATION_CONFIG;
