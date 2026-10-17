# Project: Nexora Gaming Portal Overhaul

## Architecture
- **Portal Core**: Native ES Modules, Vite 5.2.0, Vanilla JS SPA, zero heavy framework runtime. Production build ~1.1s (<1.5s requirement), deployed statically to Cloudflare Pages free subdomains.
- **Routing & Views**: `portal/router/router.js` managing `HomeView`, `GamePlayerView`, `CategoryView`, `SearchView`, `FavoritesView`.
- **Game Engine Modular Architecture**: Shared game engine utilities (`nexora-particle-fx.js`, `nexora-juice.js`, `nexora-audio.js`, `nexora-touch.js`, `nexora-meta-store.js`, `nexora-sdk-connector.js`) designed to provide AAA effects, screen shake, procedural multi-track audio, virtual joystick/touch controls, and persistent upgrade stores.
- **Portal Shell Experience**:
  - `portal/components/GameCard.js`: Procedural canvas micro-animations on hover (runner jumping, car drifting, space dogfight, suika bobbing, and category procedural loops).
  - `portal/pages/GamePlayer.js` & `portal/styles/main.css`: True Theater Mode (full-bleed wide viewport with accessible controls) and Cinema Lights-Out Mode (ambient 5% backdrop dimming + Ambilight player glow).
  - Player HUD: Graphical controls diagram (WASD / Arrow keycaps & touch gestures mapped from `games-db.js`), developer credits, related games, instant screenshot/share card generator with Web Share API (`navigator.share`) and iframe capture postMessage protocol.
- **Monetization Architecture**:
  - Centralized student config: `portal/config/monetization.config.js` with toggles and clear publisher ID placeholders.
  - Standard `public/ads.txt`.
  - Content Security Policy (CSP) in `public/_headers` and `index.html` configured for A-ADS, Monetag, Adsterra, Google Fonts, and Cloudflare Pages.
  - Reusable `portal/components/AdContainer.js` with rigid aspect-ratio sizing (728x90 desktop / 320x50 mobile, 300x250 intermission) for zero CLS.
  - Dual-probe adblocker detection (network canary + DOM bait) with seamless fallback to Opera GX / Gaming affiliate micro-banners and Supporter badges.
- **Catalog Lifecycle & QA**:
  - 50 active games in `games/active/<slug>/index.html`.
  - Standardized unmount lifecycle: close `AudioContext`, cancel `requestAnimationFrame`, clear timers, release WebGL contexts.
  - Mute sync fix (`payload.isMuted`), score/XP sync (`NEXORA_HIGHSCORE`, `NEXORA_GAME_XP`).
  - Automated QA test harness with 0 console errors, 60fps frame rate benchmarks, and memory leak verification.

## Feature Inventory
| # | Feature | Description | Milestone | Source |
|---|---------|-------------|-----------|--------|
| 1 | Double-Quote Listener Fix | Fix `window.addEventListener("message"` double quotes across flagship titles to pass `test-codebase.js` | M1 | Survey Explorer 1 & 2 |
| 2 | Procedural Particle Engine | Additive blended particle pooling (sparks, explosion rings, thruster ribbons, debris) for flagship games | M1 | R1 / Survey Explorer 1 |
| 3 | Haptic Camera Impact FX | Trauma-based screen shake, chromatic flash on damage/combos, hit-pause frame freezes for flagship games | M1 | R1 / Survey Explorer 1 |
| 4 | Procedural Multi-Track Audio | 16-step procedural synthwave, driving electro, and lo-fi Web Audio music + dynamic sound effects | M1 | R1 / Survey Explorer 1 |
| 5 | Meta-Progression & Upgrade Shop | Persistent economy (coins/gems, exponential tier pricing, upgrades, skin unlocks) in localStorage | M1 | R1 / Survey Explorer 1 |
| 6 | Mobile-First Virtual Controls | Responsive floating analog thumbstick with deadzones, gesture swipes, and GamePlayer touch bridge | M1 | R1 / Survey Explorer 1 |
| 7 | Cyber Runner Overhaul | Apply particle cascades, camera shake, cyber synth BGM, upgrade shop, and mobile controls | M1 | R1 / Survey Explorer 1 |
| 8 | Floppy League X Overhaul | Add particle bursts, goal impact shake, arcade synth BGM, drone upgrade shop, and touch controls | M1 | R1 / Survey Explorer 1 |
| 9 | Galaxy Dash Overhaul | Add thruster ribbons, explosion rings, space synth BGM, ship upgrade shop, and floating thumbstick | M1 | R1 / Survey Explorer 1 |
| 10 | Neon Drift 3D Overhaul | Render roadside scenery, drift smoke particles, electro synth BGM, garage upgrade shop, and steering stick | M1 | R1 / Survey Explorer 1 |
| 11 | Suika Merge Overhaul | Add juice squash/stretch, merge chime chords, lo-fi ambient BGM, juice shop/powerups, and touch drag | M1 | R1 / Survey Explorer 1 |
| 12 | Animated Card Hover Previews | Canvas micro-animations / procedural preview loops on game card tile hover in `GameCard.js` | M2 | R2 / Survey Explorer 2 |
| 13 | True Theater Mode | Full-bleed width viewport expanding within the layout while keeping control bar fully accessible | M2 | R2 / Survey Explorer 2 |
| 14 | Cinema Lights-Out Mode | Ambient 5% opacity backdrop dimming with Ambilight glow highlighting player viewport and HUD | M2 | R2 / Survey Explorer 2 |
| 15 | Visual Controls Diagram HUD | Graphical keycaps and touch icons in game player HUD populated from `games-db.js` controls schema | M2 | R2 / Survey Explorer 2 |
| 16 | Web Share & Screenshot Card | Social share card modal with Web Share API (`navigator.share`), canvas export, and iframe screenshot protocol | M2 | R2 / Survey Explorer 2 |
| 17 | Static Build Benchmark Preservation | Preserve `< 1.5s` production build time and static asset hashing for Cloudflare Pages | M2 | R2 / Survey Explorer 2 |
| 18 | Centralized Monetization Config | `portal/config/monetization.config.js` with clear toggles, publisher ID placeholders, and network settings | M3 | R3 / Survey Explorer 3 |
| 19 | Standard IAB ads.txt | Create `public/ads.txt` containing verified publisher entries for A-ADS and ad exchanges | M3 | R3 / Survey Explorer 3 |
| 20 | Edge CSP & Security Headers | Production CSP in `public/_headers` and `index.html` allowing ad networks, fonts, and scripts safely | M3 | R3 / Survey Explorer 3 |
| 21 | Zero-CLS Ad Containers | Reusable `AdContainer.js` with rigid aspect ratios (728x90 / 320x50, 300x250) for A-ADS, Monetag, Adsterra | M3 | R3 / Survey Explorer 3 |
| 22 | Ad-Block Detection & Affiliate Fallback | Dual-probe canary + DOM bait detector falling back gracefully to Opera GX & Supporter badges | M3 | R3 / Survey Explorer 3 |
| 23 | AudioContext Leak Purge | Standardize `audioCtx.close()` across catalog games on `NEXORA_DESTROY_GAME` | M4 | R4 / Survey Explorer 3 |
| 24 | Animation Frame Loop Purge | Standardize `cancelAnimationFrame` on unmount across catalog games to eliminate background loops | M4 | R4 / Survey Explorer 3 |
| 25 | Drive Protocol Bug Fix | Fix `e.data === 'NEXORA_DESTROY_GAME'` comparison in `drive-protocol/index.html:84` | M4 | R4 / Survey Explorer 3 |
| 26 | Global Mute Synchronization | Standardize mute listener across catalog to properly inspect `event.data.payload?.isMuted` | M4 | R4 / Survey Explorer 3 |
| 27 | Highscore & XP Transmission | Verify all 50 catalog games emit `NEXORA_HIGHSCORE` and `NEXORA_GAME_XP` to portal shell | M4 | R4 / Survey Explorer 3 |
| 28 | Comprehensive E2E Test Suite | 4-tier opaque-box test runner validating 0 console errors, memory cleanup, 60fps benchmarks | M5 | R4 / Survey Explorer 3 |
| 29 | Adversarial Coverage Hardening | Tier 5 white-box stress testing and gap elimination | M5 | Project Pattern Phase 2 |

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|------|-------|-------------|--------|
| M1 | Flagship Games Masterpiece Overhauls | Features 1-11: Procedural particle engine, camera juice, Web Audio BGM, upgrade shops, touch controls for Cyber Runner, Floppy League X, Galaxy Dash, Neon Drift 3D, Suika Merge | none | PLANNED |
| M2 | Poki-Level Portal Experience & HUD | Features 12-17: Canvas card hover previews, True Theater & Cinema Lights-Out modes, visual controls diagram HUD, Web Share & screenshot card, <1.5s build verification | none | PLANNED |
| M3 | Zero-KYC Cloudflare Monetization | Features 18-22: Centralized config, ads.txt, edge CSP headers, rigid zero-CLS AdContainer, dual-probe adblock fallback to Opera GX micro-banners | none | PLANNED |
| M4 | Catalog Game Teardown & Lifecycle Hardening | Features 23-27: AudioContext cleanup, RAF cancellation, drive-protocol fix, global mute sync, highscore/XP dispatch across catalog | M1 | PLANNED |
| M5 | Final Milestone: E2E Test Pass & Adversarial Hardening | Features 28-29: Pass 100% of E2E test suite (Tiers 1-4) published by E2E Testing Track, followed by Phase 2 Tier 5 adversarial stress testing | M1, M2, M3, M4, TEST_READY | PLANNED |

## Interface Contracts

### 1. Game <-> Portal PostMessage Protocol
- **Portal to Game**:
  - `{ type: 'NEXORA_SET_MUTE', payload: { isMuted: boolean } }`
  - `{ type: 'NEXORA_PAUSE_GAME' }`
  - `{ type: 'NEXORA_RESUME_GAME' }`
  - `{ type: 'NEXORA_RESTART_GAME' }`
  - `{ type: 'NEXORA_DESTROY_GAME' }`
  - `{ type: 'NEXORA_REQUEST_SCREENSHOT' }`
  - `{ type: 'NEXORA_GAMEPAD_INPUT', payload: { x: number, y: number, buttons: Object } }`
- **Game to Portal**:
  - `{ type: 'NEXORA_GAME_READY', gameId: string }`
  - `{ type: 'NEXORA_HIGHSCORE', payload: { score: number, gameId: string } }`
  - `{ type: 'NEXORA_GAME_XP', payload: { xp: number, gameId: string } }`
  - `{ type: 'NEXORA_SCREENSHOT_DATA', payload: { dataUrl: string } }`

### 2. Monetization Config Contract (`portal/config/monetization.config.js`)
```javascript
export const MONETIZATION_CONFIG = {
  enabled: true,
  networks: {
    aads: { enabled: true, bannerId: '2642598', interstitialId: '2642599' },
    monetag: { enabled: false, zoneId: '' },
    adsterra: { enabled: false, placementId: '' }
  },
  affiliates: {
    operaGx: { enabled: true, url: 'https://opera.pxf.io/nexora', badgeText: 'Get Opera GX' }
  },
  adblock: {
    fallbackBadge: true,
    detectionTimeoutMs: 1200
  }
};
```

### 3. Game Metadata Controls Contract (`portal/metadata/games-db.js`)
```javascript
// Added to game objects in GAMES_DATABASE:
controls: {
  keyboard: ['WASD', 'Space', 'Shift'],
  touch: 'Virtual Analog Stick + Tap',
  summary: 'Steer with WASD or Left Stick. Nitro with Shift.'
}
```

## Code Layout
- `games/active/<slug>/index.html`: Individual game files (50 games)
- `games/shared/`: Shared game engine utilities (`nexora-particle-fx.js`, `nexora-juice.js`, `nexora-audio.js`, `nexora-touch.js`, `nexora-meta-store.js`, `nexora-sdk-connector.js`)
- `portal/`: Portal SPA application source
  - `portal/components/`: `GameCard.js`, `AdContainer.js`, `ShareCardModal.js`, `Header.js`, `Sidebar.js`, `MobileNav.js`
  - `portal/pages/`: `Home.js`, `GamePlayer.js`, `Category.js`, `Search.js`, `Favorites.js`
  - `portal/config/`: `monetization.config.js`
  - `portal/metadata/`: `games-db.js`
  - `portal/styles/`: `main.css`
  - `portal/router/`: `router.js`
- `public/`: Static files served by Cloudflare Pages (`_headers`, `_redirects`, `ads.txt`, icons)
- `tests/`: Automated QA test suite (`games-qa.spec.js`, `test-e2e.js`)
- `scripts/`: Build and verification scripts (`generate-seo.js`, `test-codebase.js`, `test-games-qa.js`)
