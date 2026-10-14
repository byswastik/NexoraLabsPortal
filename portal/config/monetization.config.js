/**
 * Nexora Monetization & Revenue Configuration
 * Centralized, student-friendly, zero-KYC ad network and affiliate configurations.
 * Optimized for Cloudflare Pages edge delivery (*.pages.dev).
 */

export const MONETIZATION_CONFIG = {
  // Master toggle: Set to false to disable all ads and run 100% ad-free
  enabled: true,

  // Network Identifiers & Toggles
  networks: {
    // A-ADS (Bitcoin/Crypto, zero-KYC, no personal information or banking credentials required)
    aads: {
      enabled: true,
      bannerId: '2642598',             // Default banner ID (728x90)
      bannerIdDesktop: '2642598',      // 728x90 desktop leaderboard
      bannerIdMobile: '2642598',       // 320x50 mobile banner
      interstitialId: '2642599'        // 300x250 intermission / game-over overlay
    },

    // Monetag (High CPM alternative; zero-KYC optional web push/interstitial)
    monetag: {
      enabled: false,
      zoneId: '',                      // Monetag direct zone ID
      inPagePushId: ''                 // In-Page Push widget ID
    },

    // Adsterra (Alternative multi-format network)
    adsterra: {
      enabled: false,
      placementId: '',                 // Adsterra banner placement key
      bannerKey: ''
    }
  },

  // Gaming & Community Affiliates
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
    githubStar: {
      enabled: true,
      url: 'https://github.com/NexoraLabs/portal',
      repoUrl: 'https://github.com/NexoraLabs/portal',
      badgeText: 'Star Nexora on GitHub',
      tagline: 'AD-FREE GAMING ACTIVE • NEXORA SUPPORTER',
      subtext: 'Enjoying uninterrupted gameplay? Consider starring Nexora on GitHub!'
    }
  },

  // Ad-blocker detection & non-intrusive fallback behaviors
  adblock: {
    enabled: true,
    fallbackBadge: true,
    detectionTimeoutMs: 1200,          // Probe cutoff timeout in milliseconds
    showSupporterBadge: true,          // Allow cycling between Opera GX and Nexora Supporter
    activeAffiliate: 'operaGx'         // 'operaGx' or 'githubStar'
  },

  // Active Placement Zones
  zones: {
    playerBanner: true,                // Banner directly below game player
    intermissionGameOver: true,        // 300x250 overlay on game over
    sideScaffolds: false,              // Desktop 160x600 skyscrapers (>1280px)
    categoryHeader: false              // Top of category browsing pages
  },

  // Intermission Timing & Frequency Cap
  intermission: {
    countdownSeconds: 3,               // Seconds before skip button unlocks
    cooldownRounds: 1                  // Minimum game rounds between intermission modals
  }
};

export default MONETIZATION_CONFIG;
