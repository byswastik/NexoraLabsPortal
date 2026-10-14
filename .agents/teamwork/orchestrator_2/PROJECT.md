# Project: Nexora Gaming Empire (Poki-Surpassing Overhaul)

## Architecture
- **Portal Core**: Native ES Modules, Vite 5.2.0, Vanilla JS SPA, zero heavy framework runtime. Production build benchmark < 1.5s on Cloudflare Pages (`*.pages.dev`).
- **Dynamic Masonry Grid & Frictionless Discovery (R2)**:
  - `portal/pages/Home.js` & `portal/styles/main.css`: Organic weighted masonry grid featuring 2x2 hero cards (flagship games), 2x1 landscape cards, 1x1 standard cards, `grid-auto-flow: dense`, 160px row tracks, 0 layout gaps.
  - Persistent carousel shelves: "Recently Played" and "Pinned Favorites" shelves at top of feed backed by `localStorage` with scroll chevrons and real-time event updates (`nexora_favorites_updated`).
  - Instant fuzzy search: `portal/utils/fuzzySearch.js` with subsequence matching and cyan letter query highlighting powering instant floating dropdown in `Header.js` and upgraded search in `CommandPalette.js`.
- **Cyber-Juicy Hybrid Aesthetics & Spring Micro-Interactions (R3)**:
  - `portal/styles/main.css`: Poki-style bouncy jelly spring physics (`--spring-jelly: cubic-bezier(0.34, 1.56, 0.64, 1)`), 9999px pill badges, ambient glow, active squashes (`scale(0.95)`).
  - `portal/components/GameCard.js`: Multi-aspect ratio canvas hover micro-previews, quick-action overlays ("★ Favorite" with `stopPropagation`, "▶ Play").
  - `portal/utils/confetti.js`: Lightweight native canvas celebration confetti/starburst engine for high scores and level-up milestones.
- **Habit-Forming Psychological Retention & Next Game Loop (R4)**:
  - `portal/components/NextGameDrawer.js`: Sliding bottom spring drawer triggered on `NEXORA_GAME_OVER` featuring 5s animated circular SVG countdown timer, related game teaser via `RecommendationEngine`, [Play Now] instant action, [Cancel] button, and auto-navigation.
  - `portal/components/Header.js`: "🎲 Mystery Shuffle" roulette button with 720° spin animation routing to a random top game.
  - `portal/utils/xpManager.js`: Daily streak multipliers ($1.0\times - 2.5\times$), streak celebratory toasts, full-screen level-up celebration overlays with confetti, and expanded achievement badges in `localStorage`.
- **Universal Accessibility, Edge Monetization & Game Engine (R1 & R5)**:
  - `games/shared/`: Modular shared game engine utilities (`nexora-sdk.js`, `nexora-juice.js`, `nexora-audio.js`, `nexora-touch.js`) providing object-pooled particles, additive blending (`lighter`), trauma screen shake, procedural Web Audio BGM/sfx, and standardized teardown.
  - 50 Catalog Games (`games/active/*/index.html`): 100% clean boot, 60fps stability, zero runtime exceptions, unmount teardown releasing 100% AudioContext (`audioCtx.close()`), cancelling animation frames (`cancelAnimationFrame`), clearing intervals, and losing WebGL/2D contexts on `NEXORA_DESTROY_GAME`.
  - `portal/pages/GamePlayer.js`: Non-verbal visual icon guides (directional arrows, leap glyph, blast icon, touch pointer) for all-ages instant play without reading; fix line 941 XP bug (`data.payload.xp`).
  - `portal/components/TouchController.js`: Responsive virtual analog thumbstick with deadzone filtering (< 10px) and normalized vector output.
  - `portal/components/AdContainer.js`: Zero-CLS ad container stability (`contain: layout size`, 728/90 desktop, 320/50 mobile) with dual-probe adblock fallback to Opera GX affiliate cards.

## Feature Inventory
| # | Feature | Description | Milestone | Source |
|---|---------|-------------|-----------|--------|
| 1 | Shared Game Engine Architecture | Create `games/shared/` utilities (`nexora-sdk.js`, `nexora-juice.js`, `nexora-audio.js`, `nexora-touch.js`) | M1 | R1 Survey Explorer 1 |
| 2 | Runtime Crash Bugs Elimination | Fix `draw-to-smash` (bundle/local Matter.js, remove blocked CDN script, fix TDZ), `grid-claim` (fix `gameOver`), `neon-fusion` (fix TDZ `gameState`), `drive-protocol` (fix object vs string postMessage comparison), `grapple-node` (fix `cancelAnimationFrame`) | M1 | R1 Survey Explorer 1 |
| 3 | AudioContext Leak Purge | Standardize `audioCtx.close()` across 23 leaking games on `NEXORA_DESTROY_GAME` | M1 | R1 Survey Explorer 1 |
| 4 | Animation Frame Loop Purge | Standardize `cancelAnimationFrame` and loop guards across 14 leaking games (including flagship titles) | M1 | R1 Survey Explorer 1 |
| 5 | Bidirectional SDK Sync Normalization | Replace legacy `NEXORA_SUBMIT_SCORE` with `NEXORA_HIGHSCORE` and emit `NEXORA_GAME_XP` across 20 desynced games | M1 | R1 Survey Explorer 1 |
| 6 | Secondary Catalog Game Juice | Elevate 45 secondary catalog games with pooled particles, camera shake, and WebAudio BGM/sfx | M1 | R1 Survey Explorer 1 |
| 7 | Dummy Message Listener Normalization | Remove 40 fake dummy listeners and standardize primary message listener with double quotes | M1 | R1 Survey Explorer 1 |
| 8 | Dynamic Weighted Masonry Grid | Implement 2x2 hero, 2x1 landscape, 1x1 standard cards with `grid-auto-flow: dense`, 160px row tracks, and 0 gaps in `Home.js` & `main.css` | M2 | R2 Survey Explorer 2 |
| 9 | Persistent Shelf Carousels | "Recently Played" and "Pinned Favorites" carousel shelves backed by `localStorage` with scroll chevrons and real-time reactive event synchronization | M2 | R2 Survey Explorer 2 |
| 10 | Instant Fuzzy Command Search | `portal/utils/fuzzySearch.js` with subsequence matching and cyan letter query highlighting in Header live dropdown and CommandPalette | M2 | R2 Survey Explorer 2 |
| 11 | Poki Jelly Spring Physics & Pill Badges | `--spring-jelly: cubic-bezier(0.34, 1.56, 0.64, 1)` on hover/active states; true 9999px pill badges with ambient glow | M2 | R3 Survey Explorer 2 |
| 12 | Quick-Action Overlays & Canvas Previews | "★ Favorite" (with `stopPropagation`) and "▶ Play" overlay buttons on game card hover; adapt canvas previews to multi-aspect ratios | M2 | R3 Survey Explorer 2 |
| 13 | Celebratory Confetti Engine | Native self-cleaning canvas confetti engine (`portal/utils/confetti.js`) triggered on high scores and level-up milestones | M2 | R3 Survey Explorer 2 |
| 14 | Next Game in 5s Retention Drawer | `portal/components/NextGameDrawer.js` on `NEXORA_GAME_OVER` with spring sliding drawer, 5s circular countdown SVG timer, teaser, Play Now / Cancel, auto-navigate | M3 | R4 Survey Explorer 3 |
| 15 | Mystery Shuffle Roulette Header Button | "🎲 Mystery Shuffle" roulette button in `Header.js` and `MobileNav.js` with 720° spin animation routing to a random top game | M3 | R4 Survey Explorer 3 |
| 16 | Streak Multipliers & Profile Loop | Daily streak multipliers ($1.0\times - 2.5\times$), streak celebratory toasts, level-up celebration overlays with confetti, and expanded badges in `xpManager.js` | M3 | R4 Survey Explorer 3 |
| 17 | GamePlayer XP Receiver Fix | Fix line 941 in `portal/pages/GamePlayer.js` to extract `data.payload.xp` instead of `data.payload.score` | M3 | R1/R4 Survey Explorer 1 & 3 |
| 18 | Non-Verbal Visual Icon Guides HUD | Directional cross, leap stickman, blast glyph, and touch pointer pictograms in `GamePlayer.js` HUD for universal all-ages play | M3 | R5 Survey Explorer 3 |
| 19 | Responsive Virtual Analog Thumbstick | Virtual analog thumbstick with deadzone filtering (< 10px) and normalized vector output in `TouchController.js` | M3 | R5 Survey Explorer 3 |
| 20 | Static Build Optimization | Standardize `Toast.js` imports to clear Vite dynamic import warnings and guarantee `< 1.5s` build time | M3 | R5 Survey Explorer 3 |
| 21 | Test Suite Expansion & 100% Pass | Update `scripts/test-e2e.js` (F21-F25) and `scripts/test-codebase.js`; verify all 4 test suites pass 100% with exit code 0 | M4 | R5 Survey Explorer 3 |
| 22 | Adversarial Stress & Forensic Integrity | White-box stress testing and forensic integrity verification across all 50 catalog games and portal shell | M4 | Project Pattern Phase 2 |

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|------|-------|-------------|--------|
| M1 | Game Engine Shared Architecture & 50-Game Catalog Polish | Features 1-7: `games/shared/` utilities, fix 4 runtime crashes, AudioContext close on 23 games, cancelAnimationFrame on 14 games, SDK highscore/XP sync on 20 games, secondary juice, remove dummy listeners | none | PLANNED |
| M2 | Dynamic Masonry Grid, Frictionless Discovery & Cyber-Juicy Aesthetics | Features 8-13: 2x2/2x1/1x1 dense masonry grid, persistent Recent & Favorites shelves, instant fuzzy search dropdown, Poki spring physics cubic-bezier(0.34, 1.56, 0.64, 1), pill badges, quick-actions, celebratory confetti | none | PLANNED |
| M3 | Habit-Forming Retention Loops, All-Ages Accessibility & Edge Monetization | Features 14-20: Next Game in 5s drawer with circular SVG timer, Mystery Shuffle roulette button, daily streak multipliers & celebration overlays, fix GamePlayer XP bug, non-verbal icon guides, virtual thumbstick, build < 1.5s | M1, M2 | PLANNED |
| M4 | Comprehensive E2E Verification, 100% Suite Pass & Adversarial Hardening | Features 21-22: Expand test-e2e.js & test-codebase.js, verify 100% pass on all 4 suites (test-codebase.js, test-games-qa.js, test-monetization.js, test-e2e.js), adversarial stress testing, and forensic audit | M1, M2, M3 | PLANNED |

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
  - `{ type: 'NEXORA_GAME_OVER', payload: { score: number, gameId: string } }`
  - `{ type: 'NEXORA_SCREENSHOT_DATA', payload: { dataUrl: string } }`

### 2. Next Game Drawer Contract (`portal/components/NextGameDrawer.js`)
- **Trigger**: Called in `GamePlayer.js` when `NEXORA_GAME_OVER` is received.
- **Interface**:
  - `NextGameDrawer.show({ currentGameId, score, onPlayNow, onCancel })`
  - Animated circular SVG timer: 5 seconds duration, circumference $2\pi r = 100.5$, auto-navigates on completion unless canceled.

### 3. Fuzzy Search Contract (`portal/utils/fuzzySearch.js`)
- `fuzzySearch(query, gamesList)` -> returns sorted array of `{ game, score, matches, highlightedTitle }`
- Subsequence score weighted by word starts and consecutive runs.

### 4. Confetti Engine Contract (`portal/utils/confetti.js`)
- `fireConfetti({ count = 100, origin = { x: 0.5, y: 0.5 }, colors = ['#00f0ff', '#ff0055', '#ffe600'] })`
- Self-cleaning canvas appended to body, cleans up DOM after animation completes.

### 5. XP Manager Daily Streak Contract (`portal/utils/xpManager.js`)
- `XPManager.getStreakMultiplier()` -> returns float ($1.0 - 2.5$) based on consecutive daily logins.
- `XPManager.addXP(amount)` -> applies multiplier: `effectiveXP = Math.round(amount * getStreakMultiplier())`. Triggers level-up celebration overlay and confetti when rank increases.

## Code Layout
- `games/active/<slug>/index.html`: 50 individual catalog games
- `games/shared/`: Shared game engine utilities (`nexora-sdk.js`, `nexora-juice.js`, `nexora-audio.js`, `nexora-touch.js`)
- `portal/`: Portal SPA application source
  - `portal/components/`: `GameCard.js`, `AdContainer.js`, `NextGameDrawer.js`, `TouchController.js`, `Header.js`, `Sidebar.js`, `MobileNav.js`, `CommandPalette.js`, `LevelUpModal.js`
  - `portal/pages/`: `Home.js`, `GamePlayer.js`, `Category.js`, `Search.js`, `Favorites.js`
  - `portal/utils/`: `fuzzySearch.js`, `confetti.js`, `xpManager.js`, `recommendations.js`
  - `portal/config/`: `monetization.config.js`
  - `portal/metadata/`: `games-db.js`
  - `portal/styles/`: `main.css`
  - `portal/router/`: `router.js`
- `public/`: Static files (`_headers`, `_redirects`, `ads.txt`, icons)
- `tests/`: Automated QA test suite (`games-qa.spec.js`)
- `scripts/`: Build and verification scripts (`generate-seo.js`, `test-codebase.js`, `test-games-qa.js`, `test-monetization.js`, `test-e2e.js`)
