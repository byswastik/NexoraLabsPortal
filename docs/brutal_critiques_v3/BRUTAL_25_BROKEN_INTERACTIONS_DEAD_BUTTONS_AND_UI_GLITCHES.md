# BRUTAL 25: Broken Interactions, Dead Buttons & Live UI Glitches

> **Audit Mode**: Phase 1 Live Playwright Chromium Probe (`127.0.0.1:0` serving `dist/`, `1280x720` & `390x844`) — ZERO Code Edits  
> **Overall Interaction Integrity Score**: **4.1 / 10**  
> **Console / Page Errors**: `0` uncaught JS exceptions (`errors: []`), yet **9 severe interaction failures, visual collisions, and deceptive UX flows** verified live.

---

## 1. Executive Verdict

Zero JS runtime exceptions do not equal a working UI. Clicking every interactive control across `/` and `/game/cyber-runner` exposed broken SPA localization reactivity, artificial click-delay deadlocks, silent filter lies, z-index layer inversion where toasts paint over active modals, mobile bottom-bar occlusion, and dead-state UI clutter.

---

## 2. Empirical Interaction Audit Matrix

| Control / Flow | Exact Code Location | Live Observed Behavior | Verdict |
| :--- | :--- | :--- | :---: |
| **Language Switcher (`#header-lang-btn` -> `.lang-dropdown-item[data-locale="es"]`)** | `portal/main.js:636-643`, `portal/components/Header.js` | URL updates to `/es`, toast says `Language switched: Español`, **yet `.sidebar` remains frozen in English (`"Dashboard"`, `"Collection"`, `"GAME CATEGORIES"`, `"ARCADE STATS"`)** until full page reload. | **BROKEN** |
| **Mystery Shuffle (`#header-mystery-shuffle-btn`)** | `portal/components/Header.js:275-293` | Unlocks `MYSTERY_GAMBLER` badge *immediately* on click (before any game loads) and freezes navigation inside an artificial `setTimeout(..., 600)`. `500ms` post-click URL is still `/`. | **GLITCH / DECEPTIVE** |
| **Home `PLAY OFFLINE` Pill (`[data-cat="offline"]`)** | `portal/pages/Home.js:618-629` | On a cold browser context before all 50 games are played, clicking `PLAY OFFLINE` reports **50 games** if `nexora_vault_synced_at` is set or `Prefetcher` queued URLs, blurring truly verified cached games vs unverified metadata. | **MISLEADING** |
| **Theme Switcher Toasts (`.theme-dot`)** | `portal/components/Header.js`, `portal/styles/main.css:2969,3623-3631` | Rapidly clicking themes stacks up to 3 theme toasts (`Theme changed: CYAN/MATRIX/SYNTHWAVE`) + `Quest Complete` toast; on `390x844` (`mob-05-toast-stack.png`), `main.css:3625` (`bottom: 28px`) **overrides** `main.css:2969` (`bottom: 76px`) so **toasts cover the mobile bottom navigation bar**. | **VISUAL COLLISION** |
| **Toast vs Modal Z-Index (`DailyQuestsModal` / `CommandPalette`)** | `portal/styles/main.css:3631,4931,5158` | `.toast-container` (`z-index: 10000`) renders **ON TOP OF** `#command-palette-modal` (`z-index: 9999`) and `#daily-quests-modal` (`z-index: 9999`), hiding the streak calendar (`mob-07-daily-quests.png`). | **Z-INDEX BUG** |
| **Favorite Star Toggle (`.quick-action-fav`)** | `portal/components/GameCard.js:1585-1627` | Updates `localStorage` and reveals `#shelf-favorites`, **with zero visual toast confirmation** (`toastTextAfterFav: ""`), while `2-PLAYER`/star buttons sit directly atop thumbnail corners (`01b-games-catalog-masonry.png`). | **INCONSISTENT UX** |
| **Hero Carousel Dot Nav (`.carousel-dot-nav`)** | `portal/styles/main.css:2496-2497` | `right: auto` placed *after* `inset-inline-end: 24px` resets LTR `.carousel-dot-nav` to `left: 0`, jamming dots beside `PLAY NOW` on desktop (`01-homepage-neon-cyan.png`) and **directly over `PLAY NOW`** on `390x844` (`mob-01-consent-banner.png`). | **LAYOUT COLLISION** |
| **GamePlayer Mobile Control Bar (`flex: 1 1 220px`)** | `portal/pages/GamePlayer.js:465`, `portal/styles/main.css:2884` | Inline `flex: 1 1 220px` expands vertically in mobile column flex (`12-mobile-responsive-gameplayer.png`), injecting a **`~100px` empty black gap** between the title and rating buttons (`gp-like-btn`/`gp-fav-btn` aren't even ID-tagged cleanly; `gp-fav-btn`/`ctrl-lights-btn` probe returned `exists: false` due to inconsistent ID naming across buttons). | **LAYOUT GLITCH** |
| **GamePlayer `TouchHUD` on Desktop (`1280x720`)** | `visual-audit-results/08-gameplayer-viewport-running.png`, `portal/pages/GamePlayer.js` | `VELOCITY SPRINT` (`cyber-runner`) renders huge mobile touch buttons (`▼`, `▲`) inside the `1280x720` desktop game canvas (`08-gameplayer-viewport-running.png`), polluting desktop play with mobile controls. | **DESKTOP POLLUTION** |
| **NextGameDrawer + Toast Overlap** | `visual-audit-results/11-gameplayer-leaderboard-and-tips.png`, `portal/styles/main.css:3631,6119` | `NextGameDrawer` slides in below the red Opera GX banner and overlaps the `KEYBOARD COMMANDS` panel, while bottom-right `.toast-container` (`Cinema Lights: Restored`) collides directly over `✕ Keep Playing`. | **OVERLAP** |
| **Sidebar XP Wrap & Hollow Perks** | `portal/components/Sidebar.js:138`, `portal/utils/achievements.js:33,39` | `.profile-xp-stats` splits `ARCADE NOVICE • 0` / `/ 400 XP` across 2 broken lines (`01-homepage-neon-cyan.png`); `RANK_10` and `RANK_20` advertise **nonexistent perks** (`"unlock 8-Bit Audio"`, `"unlock Golden Crown"`). | **LAYOUT + RULE 4 VIOLATION** |

---

## 3. Detailed Failure Breakdown

### 3.1 Broken SPA Language Sync (`portal/main.js:636-643`)
When a user clicks `#header-lang-btn` -> `Español`, `Router` switches the URL to `/es` and calls `i18n.setLocale('es')`. However, `portal/main.js:636` (`nexora:route` listener) only executes `updateSidebarActive(currentPath)` and `updateMobileNavActive(currentPath)`. Because `renderSidebar`, `renderHeader`, `renderMobileNav`, and `renderFooter` are **never re-rendered on locale change**, the entire persistent portal shell remains frozen in English (`"Dashboard"`, `"Collection"`, `"GAME CATEGORIES"`, `"ARCADE STATS"`) across SPA navigation.

### 3.2 CSS Cascade Override Dropping Mobile Toasts onto Bottom Nav (`portal/styles/main.css:2969 vs 3623`)
Line 2972 (`@media (max-width: 768px)`) correctly sets `.toast-container { bottom: calc(76px + var(--sab)); }` to clear the fixed bottom navigation bar. **651 lines later**, global `.toast-container` at `main.css:3623-3625` declares `bottom: max(28px, var(--sab));` at equal specificity, completely wiping out the mobile clearance. Result (`mob-05-toast-stack.png`): `y: 661, h: 155` (`bottom: 816px` on `844px` screen), covering `HOME / ARCADE / SHUFFLE / SEARCH / PROFILE`.

### 3.3 Z-Index Inversion: Toasts Paint Over Modals (`main.css:3631 vs 4931, 5158`)
- `.toast-container` = `z-index: 10000` (`main.css:3631`)
- `.command-palette-overlay` = `z-index: 9999` (`main.css:4931`)
- `.quests-modal-overlay` = `z-index: 9999` (`main.css:5158`)
In `mob-07-daily-quests.png` and `mob-06-command-palette.png`, theme/quest toasts literally sit on top of open modal dialogs, blocking the streak days (`Day 1..Day 7`) and modal controls.

### 3.4 Deceptive / Premature Rewards & Artificial Delay (`Header.js:277-293`, `achievements.js:33,39`)
- Clicking Shuffle unlocks `MYSTERY_GAMBLER` before the game route even resolves, and stalls navigation with a fake `600ms` spin timer.
- `achievements.js:33,39` still promises `"unlock 8-Bit Audio"` and `"unlock Golden Crown"`—features that do not exist anywhere in the codebase (`GEMINI.md` Rule 4 breach).

---

## 4. Wave F Focus-Steal Guard Fix (`GamePlayer.js`)

### Root Cause (`#211`)
- `portal/pages/GamePlayer.js:788-791` called `this.iframeElement.focus()` unconditionally inside `iframe.onload`. If a keyboard user or `tests/test-domain25-a11y.js` moved focus to an interactive control (such as `#rev-input-stars .rev-star-btn`) before the iframe finished loading, `iframe.onload` asynchronously stole focus into `#nexora-game-frame`, causing subsequent `ArrowLeft` star-rating keypresses to miss the review widget.

### Fix Applied
- Guarded `this.iframeElement?.focus?.({ preventScroll: true })` in `portal/pages/GamePlayer.js` so `iframe.onload` focuses the game frame only when `document.activeElement` has not intentionally moved to another control (`!active || active === document.body || active === document.documentElement || active === this.iframeElement`).

### Verification Results (Post-Final-Edit)
- `node --check portal/pages/GamePlayer.js`: exit `0`.
- `npm run build` (`vite build && node scripts/generate-seo.js`): **PASSED** (54 modules in `1.23s`).
- `node scripts/test-codebase.js`: **1118 / 1118 PASSED** (`0` failures).
- `node tests/test-domain25-a11y.js` (2 consecutive post-edit runs): **8 / 8 PASSED** and **8 / 8 PASSED** (`DEF-13-04..15` review `ArrowLeft` star selection passed cleanly on both runs; also note on an earlier run `task-1664`, `CommandPalette.js` hit a rare `260ms` wait vs `180ms` debounce timing jitter before passing on two consecutive runs).
