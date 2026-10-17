# Nexora Portal — Monetization Architecture & QA Test Suite Survey Report

**Author**: Explorer 3 (Monetization & Test Suite Specialist)  
**Date**: 2026-10-01  
**Project**: NexoraLabsPortal (`c:/AntigravityProjects/NexoraLabsPortal`)  
**Scope**: In-depth survey of monetization architecture (ad zones, CSP, Cloudflare headers, multi-network containers, adblock fallback, student config) and automated QA test runner (game inventory, test framework gaps, iframe runner, memory purge, 60fps benchmarks).

---

## Executive Summary

Nexora is poised to become a commercial-grade HTML5 browser gaming ecosystem with 50 active games cataloged on disk. However, the current monetization architecture and QA testing systems have critical structural gaps that must be resolved:

1. **Monetization Architecture**:
   - Monetization is currently restricted to hardcoded A-ADS placements inside `portal/pages/GamePlayer.js` (lines 254-255, 310-319, 933-968, 1000-1008).
   - There is **no root-level `public/ads.txt`**, violating the platform's own specification (`docs/monetization-guide.md:35`).
   - Cloudflare headers (`public/_headers`) lack any `Content-Security-Policy` or security headers; CSP is only declared in `index.html:6` via a `<meta>` tag.
   - Zone A (Portal Header/Footer on Home/Category) and Zone B (Side Scaffolds/Skyscrapers) are completely missing from the markup.
   - There is no support for multi-network ad containers (Monetag, Adsterra).
   - Ad blocker detection is a naive 1500ms timeout checking `rect.height === 0`, which fails against modern DNS/network-level blocking.
   - Revenue configuration is hardcoded; no student/self-hoster configuration file exists.

2. **QA & Test Suite**:
   - The game catalog consists of **exactly 50 playable HTML5 games** in `games/active/<slug>/index.html`, all registered in `portal/metadata/games-db.js`.
   - **Zero formal testing frameworks** (no Vitest, Jest, Playwright, or Puppeteer) are installed in `package.json` or `node_modules`.
   - The existing test scripts (`scripts/test-codebase.js` and `scripts/test-games-qa.js`) are shallow static string matchers (`fs.readFileSync().includes()`). `scripts/test-codebase.js` currently **fails with 5 errors** due to double-quote vs single-quote mismatches, and contains artificial loop padding.
   - **Critical runtime bugs discovered across games**:
     - **32 out of 50 games (64%) fail to close `AudioContext` on unmount**, creating massive audio resource leaks.
     - **18 out of 50 games (36%) fail to cancel `requestAnimationFrame` on unmount**, running headless physics loops indefinitely.
     - **23 out of 50 games (46%) have mute payload mismatches** (`event.data.muted` instead of `event.data.payload.isMuted`), breaking the portal's global mute control.
     - **`games/active/drive-protocol/index.html:84` contains a fatal logic bug** (`e.data === 'NEXORA_DESTROY_GAME'` instead of checking `e.data.type`), preventing game destruction entirely.
     - **20 out of 50 games** fail to emit `NEXORA_HIGHSCORE` or `NEXORA_GAME_XP`.

---

# Part 1: Monetization Architecture Survey

## 1. Audit of Existing Monetization & Placeholders

### Current Codebase Evidence
| Location | File & Line | Content & Behavior | Status / Defect |
| :--- | :--- | :--- | :--- |
| **Hardcoded Ad IDs** | `portal/pages/GamePlayer.js:254-255` | `this.AADS_PUBLISHER_ID = '2642598';`<br>`this.INTERSTITIAL_AADS_ID = '2642599';` | Hardcoded inside view instance method; impossible for self-hosters to configure without editing core code. |
| **Player Banner Slot** | `portal/pages/GamePlayer.js:178-195` | `#aads-banner-container` with inner `#aads-banner-slot`. Embeds 728x90 iframe `//ad.a-ads.com/...`. | Fixed 728x90 desktop banner; causes horizontal overflow or clipping on mobile viewports (<768px). |
| **Intermission Ad** | `portal/pages/GamePlayer.js:954-968, 998-1008` | `#aads-intermission-slot` embedding 300x250 iframe `//ad.a-ads.com/...`. | Modal overlay triggered on `NEXORA_GAME_OVER`. Hardcoded to A-ADS only. |
| **Opera GX Fallback** | `portal/pages/GamePlayer.js:338-352` | Affiliate card linking to `https://opera.pxf.io/nexora`. | Injected via `slot.innerHTML` replacement when ad blocker is suspected. Hardcoded affiliate URL. |
| **Ad CSS Styles** | `portal/styles/main.css:2347-2525` | `.ad-cyber-frame`, `.ad-slot-container`, `.ad-cyber-corners`, `.ad-cyber-header`. | Well-designed cyberpunk themed CSS frames exist, but need strict CLS containment. |
| **Root ads.txt** | `public/ads.txt` | **MISSING** (File does not exist). | Direct violation of `docs/monetization-guide.md:35`. |
| **Portal Header/Footer (Zone A)** | `portal/pages/Home.js`, `portal/pages/Category.js` | **MISSING** (Zero ad containers). | Specified in `docs/monetization-guide.md:19-22`, but not implemented in page views. |
| **Desktop Side Scaffolds (Zone B)** | `portal/pages/GamePlayer.js` | **MISSING** (Zero skyscraper containers). | Specified in `docs/monetization-guide.md:23-26` (160x600 skyscrapers for viewports >1200px), but not implemented. |

---

## 2. CSP (Content Security Policy) and Cloudflare Headers

### Current CSP Configuration
In `index.html` (line 6):
```html
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline' https:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https:; frame-src 'self' https:; connect-src 'self' https:;">
```

In `public/_headers` (lines 1-29):
```
/index.html
  Cache-Control: no-cache, no-store, must-revalidate
  Cloudflare-CDN-Cache-Control: no-cache
/assets/*.js
  Cache-Control: public, max-age=31536000, immutable
...
```

### Critical Analysis & Gaps:
1. **Edge vs Meta Tag**: Cloudflare Pages serves static files directly from edge nodes. HTTP response headers in `public/_headers` take precedence over `<meta>` tags. Furthermore, critical directives like `frame-ancestors` **cannot** be declared in `<meta>` tags (ignored by W3C specification).
2. **Ad Network Compatibility**:
   - **A-ADS**: Pure iframe delivery (`https://ad.a-ads.com`). Requires `frame-src https://ad.a-ads.com https://*.a-ads.com;`.
   - **Monetag**: Uses JavaScript tags from dynamic CDNs (`alwingulla.com`, `vemtoutcheeg.com`), In-Page Push (IPP), vignettes, and service workers. Requires `script-src https://*.alwingulla.com https://*.monetag.com;`, `connect-src https:;`, and `worker-src 'self' blob:;`.
   - **Adsterra**: Uses native script tags (`pl...adsterra.com`) and iframes. Requires `script-src` and `frame-src`.
3. **Recommended Production CSP Header for `public/_headers`**:
```
/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: SAMEORIGIN
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: accelerometer=(), camera=(), geolocation=(), microphone=(), payment=()
  Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://fonts.googleapis.com https://*.a-ads.com https://*.monetag.com https://*.alwingulla.com https://*.adsterra.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob: https:; frame-src 'self' https://ad.a-ads.com https://*.a-ads.com https://*.monetag.com https://*.adsterra.com; connect-src 'self' https:; worker-src 'self' blob:;
```

---

## 3. Multi-Network Ad Containers with Zero Layout Shift (CLS)

### The CLS Challenge
Cumulative Layout Shift occurs when:
1. Ad containers initialize with `min-height: 50px` or `0px`, then pop to `90px` or `250px` when loaded.
2. Ad requests fail or are blocked, collapsing the element and shifting the game canvas upward.
3. Mobile viewports attempt to display a desktop 728x90 banner, forcing horizontal re-flow.

### Architectural Solution: Strict Sizing & CSS Containment
Ad containers must enforce rigid dimension envelopes via CSS aspect ratio and containment:

```css
/* Zero-CLS Responsive Ad Zones */
.ad-zone-leaderboard {
  width: 100%;
  max-width: 728px;
  min-height: 90px;
  height: 90px;
  margin: 16px auto;
  contain: layout size;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

@media (max-width: 767px) {
  .ad-zone-leaderboard {
    max-width: 320px;
    min-height: 50px;
    height: 50px;
  }
}

.ad-zone-skyscraper {
  width: 160px;
  height: 600px;
  min-height: 600px;
  contain: layout size;
  position: absolute;
  top: 100px;
}
.ad-zone-skyscraper.left { left: 16px; }
.ad-zone-skyscraper.right { right: 16px; }

@media (max-width: 1280px) {
  .ad-zone-skyscraper { display: none !important; }
}

.ad-zone-intermission {
  width: 300px;
  height: 250px;
  min-height: 250px;
  margin: 16px auto;
  contain: layout size;
}
```

### Multi-Network Waterfall Flow
Each ad container should implement a sequential fallback chain:
```
[ Mount Container with Fixed Bounding Box ]
                   │
                   ▼
       [ Check AdBlocker Canary ]
         ├── Active ──────────────► [ Render Affiliate / Supporter Card ]
         └── Clean                                │ (Zero Shift)
               │                                  │
               ▼                                  │
   [ Network 1: A-ADS Iframe ]                    │
         ├── Success ─────────────► [ Display ]   │
         └── Timeout / Error                      │
               │                                  │
               ▼                                  │
   [ Network 2: Monetag / Adsterra ]              │
         ├── Success ─────────────► [ Display ]   │
         └── Timeout / Error                      │
               │                                  │
               └──────────────────────────────────┘
```

---

## 4. Ad-Blocker Detection & Graceful Fallback

### Deficiencies of Current Detection
In `portal/pages/GamePlayer.js:322-334`:
```javascript
setTimeout(() => {
  const aadsIframe = slot.querySelector('iframe');
  let isBlocked = false;
  if (aadsIframe) {
    const rect = aadsIframe.getBoundingClientRect();
    if (rect.height === 0 || aadsIframe.style.display === 'none' || aadsIframe.offsetParent === null) {
      isBlocked = true;
    }
  } else {
    isBlocked = true;
  }
  ...
}, 1500);
```
- **Flaw 1**: 1500ms delay causes a visible pop-in and flash of unstyled content.
- **Flaw 2**: uBlock Origin, Brave Shield, and AdGuard block the network DNS/HTTP connection to `ad.a-ads.com`, leaving the iframe with `rect.height === 90` containing `about:blank` or an internal error page. The check marks it as NOT blocked, leaving an empty box!

### Recommended Dual-Probe Detection System
Implement `portal/utils/adBlockDetector.js`:
1. **Network Probe**: Execute a sub-millisecond probe fetch against a known blocked ad script URL (`fetch('https://ad.a-ads.com/favicon.ico', { mode: 'no-cors', cache: 'no-store' })`). If the promise rejects with `TypeError: Failed to fetch`, ad blocking is immediately detected within ~80ms.
2. **DOM Bait Element**: Inject a hidden element `<div class="adsbox banner-ad ad-zone-sponsor google-ad pub_300x250 pub_300x250m pub_728x90" style="position:absolute;left:-9999px;top:-9999px;width:1px;height:1px;"></div>`. If `offsetParent === null` or `getComputedStyle().display === 'none'`, cosmetic filtering is detected.

### Clean Fallback UI Components
When ad-blocking is detected:
- **Never** display aggressive anti-adblock modals, nags, or paywalls.
- Instantly mount the fallback inside the pre-reserved bounding box:
  1. **Opera GX Micro-Banner**: Performance-oriented affiliate card with one-click install link.
  2. **Nexora Supporter Badge**: "Ad-blocker detected — enjoy the uninterrupted gameplay! Consider starring Nexora on GitHub to support free indie games."
  3. **Daily Quest / XP Booster Tile**: Show current daily quest progress.

---

## 5. Student / Self-Hoster Revenue Configuration

To make Nexora genuinely "student-friendly" and zero-KYC ready on Cloudflare Pages, all monetization identifiers and toggles must be isolated into a single configuration file.

### Proposed File: `portal/config/monetization.config.js`
```javascript
/**
 * Nexora Monetization & Revenue Configuration
 * Zero-KYC student-ready ad network and affiliate configurations.
 */

export const MONETIZATION_CONFIG = {
  // Master toggle: Set to false to disable all ads and run 100% ad-free
  enabled: true,

  // Network Identifiers & Toggles
  networks: {
    // A-ADS (Bitcoin/Crypto, zero-KYC, no personal info required)
    aads: {
      enabled: true,
      bannerIdDesktop: '2642598',      // 728x90
      bannerIdMobile: '2642598',       // 320x50
      interstitialId: '2642599',       // 300x250
    },

    // Monetag (High CPM, optional push/in-page widgets)
    monetag: {
      enabled: false,
      zoneId: '',
      inPagePushId: '',
    },

    // Adsterra (Alternative multi-ad format)
    adsterra: {
      enabled: false,
      bannerKey: '',
    },

    // Gaming Affiliates
    affiliates: {
      operaGx: {
        enabled: true,
        affiliateUrl: 'https://opera.pxf.io/nexora',
        buttonText: 'GET OPERA GX →',
        tagline: 'Recommended for 60FPS: Opera GX gaming browser'
      },
      githubStar: {
        enabled: true,
        repoUrl: 'https://github.com/NexoraLabs/portal',
        badgeText: 'Star Nexora on GitHub'
      }
    }
  },

  // Placement Zones Active
  zones: {
    playerBanner: true,         // Banner directly below game player
    intermissionGameOver: true,  // 300x250 overlay on game-over
    sideScaffolds: false,        // Desktop 160x600 skyscrapers (>1280px)
    categoryHeader: false        // Top of category browsing pages
  },

  // Intermission Timing
  intermission: {
    countdownSeconds: 3,         // Seconds before skip button unlocks
    cooldownRounds: 1            // Minimum game rounds between interstitials
  }
};
```

### Static `public/ads.txt`
Must be created in `public/ads.txt`:
```text
# Nexora Platforms Seller Verification
# Replace placeholders with your registered publisher IDs
a-ads.com, 2642598, DIRECT
# adsterra.com, PUBLISHER_ID, DIRECT
# monetag.com, PUBLISHER_ID, DIRECT
```

---

# Part 2: QA & Test Suite Architecture Survey

## 1. Complete Game Inventory (50 Titles)

Every title is located at `games/active/<slug>/index.html` and cataloged in `portal/metadata/games-db.js`:

| # | ID / Directory Slug | Title | Category | Creator | Render Type |
| :-: | :--- | :--- | :--- | :--- | :--- |
| 1 | `cyber-drifter-2099` | Cyber Drifter 2099 | racing | Antigravity Premium | Canvas 2D |
| 2 | `neon-knight` | Neon Knight: Grid Quest | action | Antigravity Premium | Canvas 2D |
| 3 | `cosmic-swarm` | Cosmic Swarm: Defender | arcade | Antigravity Premium | Canvas 2D |
| 4 | `laser-path` | Laser Path | puzzle | Antigravity Core | Canvas 2D |
| 5 | `grid-overload` | Grid Overload | action | Antigravity Core | Canvas 2D |
| 6 | `galaxy-dash` | Galaxy Dash | action | Nexora Labs | Canvas 2D |
| 7 | `neon-racer` | Neon Racer | racing | Apex Systems | Canvas 2D |
| 8 | `retro-blocks` | Retro Blocks | puzzle | Pixel Forge | Canvas 2D |
| 9 | `cyber-runner` | Cyber Runner | action | Ghost Networks | Canvas 2D |
| 10 | `neon-chess` | Neon Chess | puzzle | Grandmaster AI | Canvas 2D |
| 11 | `cyber-drift` | Cyber Drift | racing | Vector Wheels | Canvas 2D |
| 12 | `grid-shooter` | Grid Shooter | arcade | Retro Synapse | Canvas 2D |
| 13 | `void-ping` | Void Ping | arcade | Quantum Byte | Canvas 2D |
| 14 | `floppy-league-x` | Floppy League X | action | Antigravity Core | Canvas 2D |
| 15 | `neon-pulse` | Neon Pulse | arcade | Antigravity Core | Canvas 2D |
| 16 | `neon-fusion` | Neon Fusion | puzzle | Antigravity Core | Canvas 2D |
| 17 | `drive-protocol` | Drive Protocol | racing | Antigravity Premium | Canvas 2D |
| 18 | `glitch-dungeon` | Glitch Dungeon | action | Antigravity Premium | Canvas 2D |
| 19 | `grapple-node` | Grapple Node | action | Antigravity Premium | Canvas 2D |
| 20 | `hex-stack` | Hex Stack | puzzle | Antigravity Premium | Canvas 2D |
| 21 | `neon-moto` | Neon Moto | racing | Antigravity Premium | Canvas 2D |
| 22 | `orbit-dash` | Orbit Dash | arcade | Antigravity Premium | Canvas 2D |
| 23 | `shadow-tag` | Shadow Tag | action | Antigravity Premium | Canvas 2D |
| 24 | `grid-claim` | Grid Claim | arcade | Antigravity Premium | Canvas 2D |
| 25 | `pixel-gridiron` | Pixel Gridiron | arcade | Antigravity Premium | Canvas 2D |
| 26 | `dual-circuit` | Dual Circuit | puzzle | Antigravity Premium | Canvas 2D |
| 27 | `grid-connect-4` | Grid Connect | puzzle | Apex Systems | Canvas 2D |
| 28 | `plasma-assault-5` | Plasma Assault | arcade | Neon Labs | Canvas 2D |
| 29 | `neon-snake-7` | Neon Snake | arcade | Vector Wheels | Canvas 2D |
| 30 | `shatter-crush-8` | Shatter Crush | arcade | Neon Labs | Canvas 2D |
| 31 | `cyber-rogue` | Cyber Rogue | action | Nexora Deep Core | Canvas 2D |
| 32 | `neon-drift-3d` | Neon Drift 3D | racing | Nexora Deep Core | Canvas 2D |
| 33 | `gravity-shift` | Gravity Shift | puzzle | Nexora Deep Core | Canvas 2D |
| 34 | `hex-defense` | Hex Defense | puzzle | Nexora Deep Core | Canvas 2D |
| 35 | `rhythm-tap` | Rhythm Tap | arcade | Nexora Deep Core | Canvas 2D |
| 36 | `neon-strike-force` | Neon Strike Force | action | Nexora Deep Core | Canvas 2D |
| 37 | `cyber-city-builder` | Cyber City Builder | puzzle | Nexora Deep Core | Canvas 2D |
| 38 | `synthwave-tennis` | Synthwave Tennis | arcade | Nexora Deep Core | Canvas 2D |
| 39 | `glitch-typing` | Glitch Typing | arcade | Nexora Deep Core | Canvas 2D |
| 40 | `quantum-pinball` | Quantum Pinball | arcade | Nexora Deep Core | Canvas 2D |
| 41 | `suika-merge` | Neon Drops: Merge | puzzle | Antigravity Casual | Canvas 2D |
| 42 | `subway-runner` | Neon Grid Runner | action | Antigravity Action | Canvas 2D |
| 43 | `stickman-rope` | Grapple Wire | arcade | Antigravity Core | Canvas 2D |
| 44 | `paper-io-clone` | Territory.io | action | Antigravity Network | Canvas 2D |
| 45 | `hole-io-clone` | Singularity.io | arcade | Antigravity Network | Canvas 2D |
| 46 | `hex-merge` | HexaMath 2048 | puzzle | Antigravity Brain | Canvas 2D |
| 47 | `water-sort` | Liquid Logic | puzzle | Antigravity Brain | Canvas 2D |
| 48 | `word-block` | Cipher Blocks | puzzle | Antigravity Brain | Canvas 2D |
| 49 | `draw-to-smash` | Gravity Smasher | puzzle | Antigravity Core | Canvas 2D |
| 50 | `tower-defense-neon` | Grid Sentinel TD | puzzle | Antigravity Tactics | Canvas 2D |

---

## 2. Current Testing Framework & Gap Analysis

### Testing Stack Overview
- `package.json` dependencies:
  - `devDependencies`: `"vite": "^5.2.0"`
  - **No test runners installed**.
- Existing scripts:
  - `scripts/test-codebase.js`
  - `scripts/test-games-qa.js`

### Defects & Discrepancies Found in Existing Tests
1. **Syntax & Quote-Matching Failures**:
   Running `node scripts/test-codebase.js` fails with exit code 1:
   ```
   [FAIL] Game [galaxy-dash] missing message listener
   [FAIL] Game [cyber-runner] missing message listener
   [FAIL] Game [floppy-league-x] missing message listener
   [FAIL] Game [neon-drift-3d] missing message listener
   [FAIL] Game [suika-merge] missing message listener
   ```
   *Root Cause*: `test-codebase.js:95` searches for `window.addEventListener("message"`, failing when games write `window.addEventListener('message'`.
2. **Artificial Padding**:
   `scripts/test-codebase.js:157-159` executes an empty while loop (`while (totalTests < 605) assert(true, ...);`) to fake test counts.
3. **No Execution / Sandbox Verification**:
   Neither script boots a browser or evaluates JavaScript. They cannot detect unhandled runtime exceptions (`TypeError`, `ReferenceError`), audio hardware failure, or memory leaks.

### Deep Scan Results of Game Codebases (All 50 Games Audited)
| Metric | Compliant Games | Non-Compliant Games | Critical Risk / Impact |
| :--- | :---: | :---: | :--- |
| **AudioContext Active** | 50 / 50 (100%) | 0 | Every game initializes Web Audio. |
| **Closes AudioContext on Destroy** | **18 / 50 (36%)** | **32 / 50 (64%)** | **Critical Memory Leak**: Browsers limit concurrent active AudioContexts to 6. Navigating through games exhausts the audio subsystem. |
| **Cancels RAF on Destroy** | **32 / 50 (64%)** | **18 / 50 (36%)** | **CPU/Battery Drain**: Background frames continue rendering inside detached iframe contexts. |
| **Mute Payload Contract** | **27 / 50 (54%)** | **23 / 50 (46%)** | **Broken UX**: 23 games expect `event.data.muted` instead of `event.data.payload.isMuted`, ignoring portal mute toggles. |
| **Destruction Logic Bugs** | 49 / 50 | **1 (`drive-protocol`)** | `drive-protocol/index.html:84` tests `e.data === 'NEXORA_DESTROY_GAME'`, which is always false because `e.data` is an object. |
| **Score / XP Telemetry** | 30 / 50 (60%) | 20 / 50 (40%) | 20 games do not fire `NEXORA_HIGHSCORE` or `NEXORA_GAME_XP`, breaking profile leveling. |

---

## 3. Automated QA Verification Specifications

To satisfy Requirement R4, the test suite must execute three automated test suites:

### Suite A: Clean Iframe Boot & Zero Console Errors
- **Objective**: Verify that 100% of the 50 games boot cleanly inside sandboxed iframes without unhandled errors.
- **Execution Mechanism**:
  1. Boot game at `http://localhost:3000/games/active/<slug>/index.html`.
  2. Capture `page.on('pageerror')` and `page.on('console')` for messages with level `'error'`.
  3. Wait for postMessage `{ type: 'NEXORA_SDK_READY' }` within a 3000ms timeout.
  4. Verify canvas element renders without 0-dimension collapse.
  5. Assert total unhandled error count === 0.

### Suite B: Memory Purge & Lifecycle Cleanup Verification
- **Objective**: Guarantee zero memory retention across consecutive game plays.
- **Execution Mechanism**:
  1. Initialize game inside iframe.
  2. Send teardown signal: `iframe.contentWindow.postMessage({ type: 'NEXORA_DESTROY_GAME' }, '*')`.
  3. Evaluate inside iframe context:
     - `audioCtx.state === 'closed'` (or `audioCtx === null`).
     - If WebGL present: `gl.isContextLost() === true` (obtained via `WEBGL_lose_context`).
     - RAF loop terminated: record timestamps over 300ms; frame count delta must be 0.
     - Global intervals/timeouts: verify `clearInterval` was invoked.
  4. Unmount iframe: `iframe.src = 'about:blank'`; `iframe.remove()`.
  5. Execute 10 consecutive game mount/unmount cycles; assert JS heap memory does not monotonically expand by > 15MB.

### Suite C: 60fps Frame Stability & Mobile Touch Responsiveness
- **Objective**: Benchmark rendering throughput and touch responsiveness across simulated mobile viewports.
- **Execution Mechanism**:
  1. **Frame Stability Benchmark**:
     - Record `requestAnimationFrame` delta times ($\Delta t$) over 180 frames (approx. 3 seconds).
     - Calculate:
       - **Mean FPS**: Target $\ge 58.0\text{ fps}$.
       - **1% Low FPS**: 99th percentile frame delta $\le 25.0\text{ms}$ ($\ge 40.0\text{ fps}$).
       - **Jank Count**: Total frames where $\Delta t > 20.0\text{ms}$ ($\le 3$ frames allowed).
  2. **Mobile Viewport Emulation**:
     - Test across standard viewport profiles:
       - Compact: `375 x 667` (iPhone SE)
       - Standard: `390 x 844` (iPhone 14)
       - Android: `412 x 915` (Pixel 7)
     - Simulate `touchstart`, `touchmove`, `touchend` gestures.
     - Confirm viewport scaling: `window.innerWidth === canvas.width` and `document.scrollingElement.scrollLeft === 0` (no horizontal scroll leakage).

---

## 4. Recommended Test Harness Blueprints

Two complementary test harnesses are recommended:

### Harness 1: Playwright E2E Headless Runner (`tests/games-qa.spec.js`)
Install `@playwright/test` and run via `npm run test:qa`:
```javascript
import { test, expect } from '@playwright/test';
import { GAMES_DATABASE } from '../portal/metadata/games-db.js';

test.describe('Nexora 50-Game Headless QA Matrix', () => {
  for (const game of GAMES_DATABASE) {
    test(`[${game.id}] Boot, Memory Purge, and 60fps Benchmark`, async ({ page }) => {
      const errors = [];
      page.on('pageerror', err => errors.push(err.message));
      page.on('console', msg => {
        if (msg.type() === 'error') errors.push(msg.text());
      });

      // 1. Boot Verification
      await page.goto(game.src);
      await page.waitForSelector('canvas', { timeout: 4000 });
      expect(errors).toHaveLength(0);

      // 2. 60fps Stability Benchmark
      const fpsStats = await page.evaluate(async () => {
        return new Promise(resolve => {
          const deltas = [];
          let last = performance.now();
          function sample(now) {
            deltas.push(now - last);
            last = now;
            if (deltas.length < 120) requestAnimationFrame(sample);
            else {
              const avgDelta = deltas.reduce((a, b) => a + b, 0) / deltas.length;
              resolve({ fps: 1000 / avgDelta, maxDelta: Math.max(...deltas) });
            }
          }
          requestAnimationFrame(sample);
        });
      });
      expect(fpsStats.fps).toBeGreaterThanOrEqual(55);

      // 3. Teardown & Purge Verification
      const purgeClean = await page.evaluate(() => {
        window.postMessage({ type: 'NEXORA_DESTROY_GAME' }, '*');
        const audioClosed = typeof audioCtx === 'undefined' || !audioCtx || audioCtx.state === 'closed';
        return audioClosed;
      });
      expect(purgeClean).toBe(true);
    });
  }
});
```

### Harness 2: In-Portal Zero-Dependency Live QA Dashboard (`/test-runner.html`)
For self-hosters and Cloudflare Pages staging where Playwright/Node cannot be executed:
- A lightweight static HTML page (`test-runner.html`) that loads each game sequentially inside an iframe.
- Uses postMessage event tracking, performance timing, and Web Audio inspection.
- Displays a real-time cyberpunk telemetry dashboard showing green/red badges for each game across **Boot**, **Audio Purge**, **RAF Purge**, **FPS**, and **Touch**.
- Exports full QA audit results as downloadable `qa-report.json`.

---

# Part 3: Actionable Recommendations for Orchestrator

1. **Monetization Engine Implementation**:
   - Create `portal/config/monetization.config.js` with centralized toggles and placeholders.
   - Create `public/ads.txt` with A-ADS, Monetag, and Adsterra placeholders.
   - Update `public/_headers` to declare production edge CSP and Cloudflare security headers.
   - Build `portal/components/AdContainer.js` with zero-CLS rigid aspect ratio and dual-probe adblocker detection.
   - Connect `AdContainer` into `GamePlayer.js`, `Home.js`, and `Category.js`.

2. **Game Teardown & Contract Standardization**:
   - Implement a standardized lifecycle listener snippet across all 50 games:
     - Standardize mute handler: read `e.data.payload?.isMuted`.
     - Standardize teardown: `cancelAnimationFrame(rafId)`, `if (audioCtx) audioCtx.close()`, `window.removeEventListener(...)`.
     - Fix `drive-protocol/index.html:84` object comparison bug.
     - Add `NEXORA_HIGHSCORE` and `NEXORA_GAME_XP` to the 20 missing games.

3. **Automated QA Runner Integration**:
   - Add `@playwright/test` to `package.json` `devDependencies` and configure `playwright.config.js`.
   - Add `npm run test:qa` script.
   - Add `test-runner.html` for in-browser visual verification.

---
*End of Survey Report.*
