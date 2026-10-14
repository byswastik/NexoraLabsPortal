# Changes Log — Worker M3 (Student-Friendly Zero-KYC Cloudflare Monetization)

## Summary of Changes
Implemented student-friendly zero-KYC monetization architecture, rigid zero-CLS ad containers, dual-probe ad-block detection with Opera GX affiliate fallback, standard IAB ads.txt, edge security headers, and edge CSP on Cloudflare Pages.

---

### 1. `portal/config/monetization.config.js` [NEW FILE]
- **Purpose**: Centralized monetization configuration for self-hosters and students.
- **Key Features**:
  - Global `enabled` toggle.
  - Multi-network definitions:
    - **A-ADS**: Zero-KYC Bitcoin/crypto network with default publisher ID `2642598` (desktop/mobile banner) and interstitial ID `2642599`.
    - **Monetag**: Placeholders for `zoneId` and `inPagePushId`.
    - **Adsterra**: Placeholders for `placementId` and `bannerKey`.
  - Affiliates: Opera GX (`https://opera.pxf.io/nexora`) with gaming browser copy, and GitHub Star supporter badge.
  - Adblock settings: `detectionTimeoutMs: 1200`, `fallbackBadge: true`, `activeAffiliate: 'operaGx'`.
  - Zone toggles: `playerBanner: true`, `intermissionGameOver: true`, `sideScaffolds: false`, `categoryHeader: false`.
  - Intermission timing and frequency caps: `countdownSeconds: 3`, `cooldownRounds: 1`.

---

### 2. `public/ads.txt` [NEW FILE]
- **Purpose**: IAB Tech Lab Ads.txt v1.1 authorized digital sellers verification file.
- **Key Features**:
  - Registered seller entry: `a-ads.com, 2642598, DIRECT`.
  - Commented placeholders for Monetag / PropellerAds, Adsterra Network, and Google Ad Manager.
  - Automatically synced to `dist/ads.txt` during Vite production build (`vite build`).

---

### 3. `public/_headers` [MODIFIED]
- **Purpose**: Cloudflare Pages edge HTTP response headers.
- **Key Features**:
  - Injected global security headers for `/*`:
    - `X-Content-Type-Options: nosniff`
    - `Referrer-Policy: strict-origin-when-cross-origin`
    - `X-Frame-Options: SAMEORIGIN`
    - `Permissions-Policy: accelerometer=(), camera=(), geolocation=(), microphone=(), payment=()`
    - `Content-Security-Policy`:
      - `default-src 'self'`
      - `script-src 'self' 'unsafe-inline' 'unsafe-eval' https://fonts.googleapis.com https://*.a-ads.com https://*.monetag.com https://*.alwingulla.com https://*.adsterra.com https://*.pages.dev`
      - `style-src 'self' 'unsafe-inline' https://fonts.googleapis.com`
      - `font-src 'self' https://fonts.gstatic.com`
      - `img-src 'self' data: blob: https:`
      - `frame-src 'self' https://ad.a-ads.com https://*.a-ads.com https://*.monetag.com https://*.adsterra.com https://*.pages.dev`
      - `connect-src 'self' https:`
      - `worker-src 'self' blob:`
  - Added caching headers for `/ads.txt` (`max-age=86400`).
  - Preserved existing immutable caching rules for compiled JS, CSS, MP3, and PNG assets.

---

### 4. `index.html` [MODIFIED]
- **Purpose**: Root HTML template for the portal SPA.
- **Key Features**:
  - Synchronized `<meta http-equiv="Content-Security-Policy">` to mirror edge headers in `public/_headers`, whitelisting A-ADS, Monetag, Adsterra, Google Fonts, and Cloudflare Pages subdomains.

---

### 5. `portal/components/AdContainer.js` [NEW FILE]
- **Purpose**: Reusable zero-CLS ad container component and dual-probe adblock detection system.
- **Key Features**:
  - **Zero-CLS Sizing**: Injects scoped CSS rules with strict dimensions and CSS containment:
    - `.ad-zone-leaderboard`: 728x90 desktop / 320x50 mobile, `aspect-ratio: 728 / 90` (or `320 / 50`), `contain: layout size;`, `overflow: hidden;`.
    - `.ad-zone-intermission`: 300x250, `aspect-ratio: 300 / 250;`, `contain: layout size;`.
    - `.ad-zone-skyscraper`: 160x600, `aspect-ratio: 160 / 600;`.
  - **Dual-Probe Ad-Block Detection (`detectAdBlock`)**:
    - Probe 1 (Network Canary): Fast HEAD request probe to ad server asset (`https://ad.a-ads.com/favicon.ico`) with timeout. Catches DNS and network-level filtering.
    - Probe 2 (DOM Bait): Injects hidden bait element (`.adsbox.banner-ad.pub_300x250...`) to detect cosmetic CSS rule filtering.
    - Caches probe status to eliminate unnecessary overhead on subsequent mounts.
  - **Non-Intrusive Graceful Fallback**:
    - Opera GX micro-banner (desktop 728x90): Cyberpunk gradient card with Opera GX neon icon, 60FPS gaming value proposition, and "GET OPERA GX →" affiliate CTA.
    - Opera GX micro-banner (mobile 320x50): Compact layout with icon, "OPERA GX GAMING", and "GET →".
    - Intermission affiliate card (300x250): Feature list (RAM limiters, zero lag, Discord/Twitch in sidebar) and install CTA.
    - Alternative Supporter badge: GitHub star badge for community support.
    - 0% layout shift, zero game canvas obstruction.
  - **Public APIs**:
    - `mountBannerAd(targetElementOrSelector, options)`
    - `mountIntermissionAd(targetElementOrSelector, options)`
    - `detectAdBlock(options)`
    - `initMonetization()` (mutation observer for dynamic DOM insertion)
    - `AdContainer` class

---

### 6. `portal/pages/GamePlayer.js` [MODIFIED]
- **Purpose**: Integration with AdContainer and centralized config.
- **Key Features**:
  - Imported `MONETIZATION_CONFIG` from `../config/monetization.config.js`.
  - Imported `mountBannerAd` and `mountIntermissionAd` from `../components/AdContainer.js`.
  - Replaced hardcoded `this.AADS_PUBLISHER_ID = '2642598'` and `this.INTERSTITIAL_AADS_ID = '2642599'` with `this.monetizationConfig = MONETIZATION_CONFIG`.
  - Replaced hardcoded banner iframe and naive 1500ms timeout with `mountBannerAd(slot)`.
  - Replaced hardcoded intermission iframe with `mountIntermissionAd(intermissionSlot)`.
  - Zero modification to game player internal logic, iframe postMessage handling, or game engines.

---

### 7. `scripts/test-monetization.js` [NEW FILE]
- **Purpose**: Comprehensive automated test script validating the 6 monetization components:
  1. Centralized config schema and toggles.
  2. IAB ads.txt format and dist synchronization.
  3. Edge CSP and security headers in `_headers` and `index.html`.
  4. Rigid zero-CLS aspect ratios and containment.
  5. Dual-probe detection logic and fallback markup.
  6. GamePlayer integration and removal of hardcoded IDs.
- **Results**: 50/50 test assertions passed (100% pass rate).
