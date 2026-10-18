# NexoraPlay Gaming Platform

> **A high-performance, commercial-grade HTML5 browser gaming platform engineered to outperform traditional web portals through instant loads, zero-theatre authenticity, memory-safe sandboxing, and player-first retention.**

[![Build & Tests](https://img.shields.io/badge/tests-114%20Playwright%20%7C%20284%20QA%20%7C%20900%20Codebase%20%7C%20375%20Game%20Feel-brightgreen)]()
[![Bundle Size](https://img.shields.io/badge/bundle-68%20kB%20gzipped-cyan)]()
[![PWA Ready](https://img.shields.io/badge/PWA-offline%20ready-blue)]()
[![Compliance](https://img.shields.io/badge/compliance-GDPR%20%7C%20CCPA%20%7C%20COPPA-purple)]()
[![Quality Guardrails](https://img.shields.io/badge/guardrails-GEMINI.md%20enforced-orange)](file:///c:/AntigravityProjects/NexoraLabsPortal/GEMINI.md)

---

## 🧭 Executive Overview by Domain

Whether you are a **Software Engineer**, **Game Developer**, **UI/UX Designer**, **Monetization Analyst**, or **Marketing/SEO Specialist**, this guide provides the exact context you need to navigate, understand, and build upon Nexora.

```
                              ┌──────────────────────────────────┐
                              │      NEXORAPLAY GAMING PLATFORM      │
                              └─────────────────┬────────────────┘
                                                │
         ┌──────────────────┬───────────────────┼───────────────────┬──────────────────┐
         ▼                  ▼                   ▼                   ▼                  ▼
   [Engineering]       [Game Dev]           [UI / UX]         [Monetization]         [SEO]
   Vanilla JS SPA      Shared SDK        Dense Masonry       Zero-CLS Ads        15 Tag Routes
   Vite + SW Cache     postMessage       WCAG Modals         CMP Consent         JSON-LD Schema
   Playwright QA       Safe Storage      Instant Load        Google AFG Ready    Pre-rendered HTML
```

---

## 💻 1. For Developers & Software Engineers

### Tech Stack & Core Principles
- **Frontend Architecture**: Vanilla JavaScript (ES Modules) — zero heavy framework dependencies (no React/Vue overhead).
- **Bundler & Tooling**: Vite 5.x with ES2020 target output, building in under 800ms.
- **Routing**: Client-side History API router (`portal/router/router.js`) featuring navigation race guards (`this._navId`), URL normalization, and friendly 404 handling.
- **Sandboxed Security**: Games run in sandboxed `<iframe>` instances with `sandbox="allow-scripts allow-pointer-lock"`. Direct parent DOM/storage access is blocked.
- **Persistence Layer**: Robust storage utility with in-memory fallbacks and parent-proxied `NEXORA_SAVE_STATE` / `NEXORA_LOAD_STATE` messages enforced by strict 100KB quotas.

### Directory Structure

```text
NexoraPlayPortal/
├── portal/                     # Single Page Application (SPA) shell
│   ├── components/             # Reusable modular UI components (Header, Sidebar, Consent, Modals)
│   ├── config/                 # Monetization & platform environment configurations
│   ├── metadata/               # Canonical 50-game catalog database & SEO helpers
│   ├── pages/                  # Route views (Home, GamePlayer, Category, Tag, Search, Legal)
│   ├── router/                 # Memory-safe client-side router
│   ├── styles/                 # Design system, CSS variables, and responsive layout rules
│   └── utils/                  # Analytics, Achievements, Quests, XP rules, and sanitizers
│
├── games/                      # 50 Active standalone HTML5 games
│   ├── active/<slug>/          # Individual game directories (index.html self-contained packages)
│   ├── shared/                 # Universal game SDK (nexora-sdk.js, audio, juice, touch)
│   └── templates/              # Canonical boilerplate for bootstrapping new game titles
│
├── public/                     # Static production edge assets (copied to /dist on build)
│   ├── _headers                # HTTP security headers, CORS, and strict Content-Security-Policy
│   ├── _redirects              # Clean URL rewrites and 301 redirects for renamed legacy slugs
│   ├── ads.txt                 # Authorized digital ad sellers declarations
│   ├── manifest.webmanifest    # Progressive Web App manifest with icons & standalone mode
│   ├── sw.js                   # Service Worker (Network-First nav, Cache-First static assets)
│   └── thumbs/                 # 400x300 and 1200x630 optimized WebP game screenshots
│
├── scripts/                    # Automation scripts
│   ├── generate-seo.js         # Pre-renders static HTML for games, categories, and tags
│   ├── test-codebase.js        # 900-rule codebase syntax, schema, and security verification engine
│   └── test-game-feel.js       # 375-check S-tier game feel verification engine (particles, audio, shake)
│
├── tests/                      # Automated test specs
│   ├── games-qa.spec.js        # Multi-tier boundary and lifecycle integration tests
│   ├── real-browser-smoke.spec.js # Playwright Chromium real-browser smoke tests for all 50 games
│   └── visual-audit.spec.js    # Playwright real-browser full visual screenshot audit (13 screenshots)
│
├── tools/                      # Internal QA utilities
│   └── test-runner.html        # Interactive zero-dependency in-portal browser test harness
│
└── docs/                       # Architectural, SDK, and strategy documentation
    ├── architecture.md         # Comprehensive system and security architecture
    └── sdk-protocol.md         # Full specification of parent-iframe postMessage protocol
```

### Quickstart & Commands

```bash
# Install development dependencies
npm install

# Start local development server (http://localhost:3000)
npm run dev

# Run unit and E2E QA tests (284 checks)
npm test

# Run full Playwright real-browser headless Chromium suite (114 tests)
npx playwright test

# Validate codebase syntax, database integrity, and security rules (900 checks)
node scripts/test-codebase.js

# Validate S-tier game feel across all 50 catalog titles (375 checks)
node scripts/test-game-feel.js --strict

# Build production bundle with pre-rendered SEO routes
npm run build
```

---

## 🕹️ 2. For Game Developers & Creators

Nexora makes it effortless to integrate high-performance web games. Every game communicates with the portal via the **Nexora Game SDK** (`/games/shared/nexora-sdk.js`).

### How to Add a New Game in 3 Steps

1. **Create the Folder**: Create `games/active/<your-slug>/index.html`.
2. **Include the SDK**:
   ```html
   <script src="/games/shared/nexora-sdk.js"></script>
   ```
3. **Hook Lifecycle Events**:
   ```javascript
   // Initialize with your slug
   NexoraSDK.init({ gameId: 'your-slug' });

   // Notify the portal that assets are loaded and the first frame is ready
   NexoraSDK.gameReady();

   // Trigger when the round begins / ends
   NexoraSDK.gameplayStart();
   NexoraSDK.submitScore(score);
   NexoraSDK.gameOver({ score: score });

   // Handle automatic pause when user switches browser tabs
   NexoraSDK.onPause(() => { gameState = 'PAUSED'; });
   NexoraSDK.onResume(() => { gameState = 'RUNNING'; });
   ```

### Storage Best Practices
Never call raw `localStorage` at the top level of your game script! In sandboxed iframes, top-level storage access throws fatal `SecurityError` exceptions. Use `NexoraSDK.storage.get(key)` and `NexoraSDK.storage.set(key, val)`, which securely proxy state through the parent portal.

---

## 🎨 3. For UI, UX, & Product Designers

Nexora's interface is designed around **time-to-fun**: players land on the site and are playing within 2 seconds.

- **Interactive Glassmorphism + Aurora UI**: Cards feature frosted-glass surfaces (`backdrop-filter: blur(16px)`), dynamic cursor spotlight sheens (`--mouse-x`, `--mouse-y`), and subtle depth border highlights (`rgba(255, 255, 255, 0.08)`).
- **Docked Permanent Metadata**: Critical card metadata (badge, title, genre, rating pill) is permanently docked in frosted-glass footers, ensuring titles are visible 100% of the time across mobile, tablet, and desktop without requiring mouse hover.
- **Fluid Micro-Interactions**: Tactile spring hover states (`transform: translateY(-4px) scale(1.01)`), zero Cumulative Layout Shift (CLS), and non-intrusive dismissible drawers.
- **Instant Visual Discovery**: Dense, weighted masonry layout (`grid-auto-flow: dense`) highlighting 2x2 flagship heroes, 2x1 landscape cards, and 1x1 casual games without layout dead zones.
- **Mobile-First UX**: On mobile viewports (<600px), game tiles appear immediately above the fold without tall decorative hero banners or intrusive widgets.
- **Tactile Sound Design**: The portal ambient synth drone is **OFF by default**. Global game mute (`nexora_game_muted`) is decoupled from ambient audio (`nexora_ambient_on`).
- **Accessibility (WCAG 2.1 AA)**:
  - All modals (`CommandPalette`, `DailyQuestsModal`, `LevelUpModal`, `ShareCardModal`, `NextGameDrawer`) feature `role="dialog"`, `aria-modal="true"`, focus trapping, and `Escape` key dismissal.
  - Zero pinch-zoom locking on portal pages.
  - Reduced-motion support (`@media (prefers-reduced-motion: reduce)`) disabling heavy background animations and glows.

---

## 📈 4. For Monetization & Business Analysts

Nexora balances sustainable publisher revenue with user trust, following the guidelines required by premium ad networks like **Google AdSense for Games (AFG)**:

- **Positioning**: Replaced self-limiting claims with the sustainable value proposition: *"No downloads. No pop-ups. Fast."*
- **Zero-CLS Ad Envelopes**: Pre-allocated rigid dimensions (728x90 desktop / 320x50 mobile) positioned outside gameplay coordinates to eliminate Cumulative Layout Shift penalties.
- **Compliance & Privacy**:
  - **GDPR / CCPA / ePrivacy**: Built-in Consent Manager (CMP) at `portal/components/ConsentBanner.js` with granular consent toggles (Essential, Analytics, Advertising).
  - **COPPA & Child Safety**: Non-personalized ad defaults, no external unmoderated links, and zero dark patterns.
  - **Legal Architecture**: Live `/privacy`, `/terms`, `/about`, `/contact`, and `/dmca` pages accessible from footer and sidebar navigation.
- **Rewarded Video & Breaks**: Intermission and rewarded breaks are integrated via SDK hooks (`NexoraSDK.commercialBreak()`, `NexoraSDK.rewardedBreak()`), ensuring video ads only occur at natural round intervals and never during active gameplay.

---

## 🔍 5. For Market Analysts & SEO Specialists

- **15 Controlled Taxonomy Tags**: Standardized across all 50 catalog titles (`2-player`, `action`, `arcade`, `board`, `casual`, `merge`, `physics`, `puzzle`, `racing`, `rhythm`, `runner`, `shooter`, `sports`, `strategy`, `word`).
- **Crawlable Landing Pages**: Each tag has a dedicated indexable page at `/tag/<tag>` with rich keyword copy and structured internal linking.
- **Static Pre-Rendering**: Build automation (`scripts/generate-seo.js`) pre-renders crawlable HTML for all 50 games, 4 categories, 15 tags, and 5 legal pages into `dist/`.
- **Structured Data**: Google Rich Results compliant `VideoGame` and `WebSite` JSON-LD schemas generated automatically for every title.
- **Clean URLs**: All legacy factory slugs (e.g. `neon-snake-7`) and trademarked clone names have been renamed with permanent HTTP 301 redirects in `public/_redirects`.

---

## 🧪 6. Quality Assurance & Verification Standards

Nexora maintains an automated multi-tier verification pipeline:

| Test Suite | Scope | Pass Rate |
|---|---|---|
| **Playwright Chromium Smoke Suite** | 50 live sandboxed games booted in real headless browser, checking for zero console errors, 60fps frame delta, and touch/viewport handling | **114 / 114 (100%)** |
| **Playwright Visual Audit Suite** | Real browser visual screenshot capture verifying layout, typography, glassmorphism, and hero shelves | **13 / 13 (100%)** |
| **Full E2E QA Test Suite** | Feature coverage, boundary/corner cases, cross-feature interactions, and endurance stress runs | **284 / 284 (100%)** |
| **Codebase Integrity Engine** | JavaScript syntax, database schema conformity, CSS variables, and production build checks | **900 / 900 (100%)** |
| **Game Feel & Juice Verification** | Automated verification of particles, screen shake, procedural WebAudio, mobile touch, and clamped dt across all 50 games | **375 / 375 (100%)** |
| **Vite Production Bundler** | Production compilation, static asset compression, and bundle size verification | **0 errors (< 800ms)** |

### 🛡️ Non-Negotiable Quality Guardrails ([`GEMINI.md`](file:///c:/AntigravityProjects/NexoraLabsPortal/GEMINI.md))

The codebase is governed by the permanent invariants codified in [`GEMINI.md`](file:///c:/AntigravityProjects/NexoraLabsPortal/GEMINI.md):
- **Zero Green-Suite Illusions**: Never pad test counts with dummy loops or self-testing mock classes. Every test must execute real application code.
- **Zero Theatre & Fake Telemetry**: Banned fake latency counters, fake boot logs, fake "VERIFIED DEV" badges, and simulated multiplayer feeds.
- **Mandatory Visual Inspection**: Never claim "ready to deploy" without real-browser visual verification via Playwright screenshots.
- **The 5 Poki-Beating Pillars**:
  1. *Sub-150ms Instant Boot*: Zero pre-roll video ads; <50KB raw canvas engines.
  2. *100% Offline Vault*: Entire 50-game hub pre-cached via `sw.js` in <300KB for school Chromebook / airplane Wi-Fi-free play.
  3. *Seeded Challenge Protocol*: 1-click deterministic Base64URL challenge links (`?challenge=...`) with millisecond split timers at $0/month server cost.
  4. *Desk-Mate 2P Mode*: Native split-keyboard (`WASD` vs `Arrows`) and split-touchscreen modes in multiplayer titles.
  5. *Aurora Glassmorphism & S-Tier Game Juice*: Dynamic cursor spotlight sheens, tactile spring physics, camera shake, and procedural Web Audio soundscapes.

---

## 🔒 Proprietary Commercial License & Intellectual Property

All platform architecture, portal code, game SDK, algorithms, graphic assets, and audio designs are **Proprietary & Confidential** property of **NexoraPlay**.

- **Private & Commercial**: This project is private commercial property designed for commercial deployment, monetization, and competitive operation against major web portals.
- **Not Open-Source (UNLICENSED)**: No portion of this codebase may be publicly copied, redistributed, modified, sublicensed, scraped, or republished under MIT or any open-source license without express written permission.
- **GitHub Repository Status**: This repository is designed to be hosted strictly as a **Private Repository** on GitHub or internal git remotes.

### 🌟 How to Showcase This as an AI Project (Without Making It Open-Source)

You can showcase this project as a flagship AI-engineered commercial product in your personal portfolio, LinkedIn, resumes, and client presentations without giving away the source code:

1. **Live Production Demo**: Deploy to a live domain (e.g. `nexora.pages.dev` or custom domain via Cloudflare Pages). Provide the public link so people can play and experience the speed, sound, and design firsthand.
2. **Video Walkthroughs & Case Studies**: Record high-definition gameplay clips and portal tours demonstrating the 60fps performance, instant load times (<500ms), and automated QA metrics.
3. **Architecture Diagrams**: Share high-level system diagrams (such as the architecture charts in this README) showcasing how you engineered multi-agent workflows, sandboxed iframe security, and automated multi-tier testing.
4. **GitHub Profile Pinned Readme**: You can share a public summary or case study repository containing documentation, benchmarks, and screenshots while keeping the actual implementation repository **Private**.
