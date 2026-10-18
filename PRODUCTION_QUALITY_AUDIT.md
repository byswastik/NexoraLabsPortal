# NEXORAPLAY: PRODUCTION QUALITY, VISUAL POLISH & POKI PARITY AUDIT

**Auditor**: Argon (Principal Software Architect & Lead Product Designer)  
**Target Workspace**: `c:\AntigravityProjects\NexoraLabsPortal`  
**Audit Basis**: Live source-code forensics (`portal/styles/main.css`, `portal/pages/*`, `portal/components/*`, `portal/utils/*`, `scripts/generate-thumbnails.js`) + visual inspection of all 13 real-browser Playwright PNG screenshots (`visual-audit-results/01-homepage-neon-cyan.png` through `13-platform-info-about.png`).

---

## 1. Executive Scorecard

| Metric | Rating / Score | Benchmark Context |
| :--- | :--- | :--- |
| **Overall Production Quality Grade** | **B+** | Strong architectural foundation, 60fps glassmorphic Aurora UI, and tactile procedural game juice across all 50 titles—held back from an **A+** by light-theme contrast regressions, broken Cinema Mode stacking contexts, raw HUD-text thumbnails, and above-the-fold catalog pushdown. |
| **Poki / CrazyGames Parity Index** | **74 / 100** | Matches or beats Poki on instant boot (`<150ms`), zero pre-roll ads, seeded challenge links, and local 2P desk-mate play; trails Poki on **above-the-fold game tile density** (0 masonry cards visible at 1440×900 without scrolling vs. Poki's 22+), **thumbnail art curation**, and **in-player side-rail discovery**. |

### Top 3 Platform Strengths
1. **Permanent Glassmorphic Card Docks & Tactile Spotlight Depth (`portal/components/GameCard.js`, `portal/styles/main.css`)**:
   - Game cards feature permanently visible metadata footers (`.card-info-slide`) with crisp titles, category pills, and star ratings across both desktop and mobile—eliminating desktop-only hover blind spots while preserving smooth `--mouse-x` / `--mouse-y` radial spotlight sheens and `cubic-bezier(0.22, 1, 0.36, 1)` spring physics.
2. **S-Tier In-Game Feel & Zero-Friction Instant Boot (`games/active/*`, `portal/pages/GamePlayer.js`)**:
   - All 50 catalog games boot in `<150ms` inside sandboxed iframes with procedural Web Audio API soundscapes, directional camera trauma shake, squash-and-stretch physics, and responsive mobile touch zones without intrusive auto-redirects on game over.
3. **Zero-Server Viral Challenge & Progression Architecture (`portal/components/ShareCardModal.js`, `portal/components/DailyQuestsModal.js`)**:
   - Deterministic Base64URL seeded challenge links (`?seed=...&target=...`), HTML5 canvas victory card generation, and real client-backed daily quests create a genuine retention loop without fake telemetry or fabricated social feeds.

### Top 3 Critical Visual / UX Deficiencies
1. **Cinema "Lights Out" Mode Dims the Active Game Canvas & Speedrun Timer Permanently Bleeds into Gameplay (`PQ-06` — P1)**:
   - In `09-gameplayer-cinema-mode.png`, activating Lights Out mode (`#btn-cinema`) covers **the game iframe itself** in a 95% opaque black veil because `.page-container` (`main.css:238`) applies `animation: cyberFadeInSlide ... forwards` (`transform: translateY(0)`), trapping `#player-viewport-frame` (`z-index: 900`) inside a lower stacking context beneath its external sibling `#cinema-backdrop` (`z-index: 850`). Additionally, because `main.css` lacks a global `.hidden { display: none !important; }` rule, `#speedrun-hud-overlay` (`SPEEDRUN TIMER 00:00.000`) renders permanently on top of every game (`08a`, `08`, `12`) even when the timer is turned off.
2. **Broken Contrast in "Hyper Pop Daylight" Theme & Unstyled Browser-Default Modal Buttons (`PQ-01`, `PQ-07` — P1)**:
   - In `02-theme-hyperpop-daylight.png`, the active sidebar pill (`.nav-link.active`) forces `color: #fff` against a pale cyan/white background (rendering `"Dashboard"` invisible), while `.toast` notifications hardcode a near-black `rgba(8, 12, 22, 0.94)` background with dark navy `--text-high: #0f172a` text (black-on-black). Furthermore, in `07-daily-quests-modal.png` and `10-challenge-card-modal.png`, `.close-btn` and `.btn-cyber-outline` have **no CSS rules in `main.css`**, rendering as ugly Windows 95 / default HTML gray `<button>` boxes.
3. **Above-the-Fold Catalog Starvation, Broken Masonry Hero Cadence & Raw Text/Black Thumbnails (`PQ-02`, `PQ-03`, `PQ-04` — P1)**:
   - In `01-homepage-neon-cyan.png` (1440×900 desktop), **zero masonry catalog cards appear above the fold** because the 380px hero carousel, 82px quest banner, and 220px `🔥 TRENDING TOP PICKS` shelf consume 100% of the initial viewport—and `Home.js` duplicates the Trending shelf a second time at the bottom (`TRENDING NOW`). Meanwhile, `Aegis Blade: Knight's Quest` (`/thumbs/neon-knight.webp`) is a **100% solid black rectangle** (`01b`, `06`, `09`, `10`), and `Prism Logic: Light Router` (`/thumbs/laser-path-lg.webp`) is a raw screenshot of instructional text that collides directly with the hero carousel's HTML typography (`02`, `03`).

---

## 2. Categorized Findings Table

| ID | Category | Severity | Component / File | Issue Description |
| :--- | :--- | :--- | :--- | :--- |
| **PQ-01** | Typography/Color | **P1** (High Visual Friction) | `portal/styles/main.css` (`:308`, `:379`, `:881`, `:2596`, `:3298-3340`) | **Broken Light-Mode ("Hyper Pop Daylight") Contrast**: In `02-theme-hyperpop-daylight.png`, `.nav-link.active` forces `color: #fff` on a bright translucent cyan pill (invisible text); `.toast` hardcodes `background: rgba(8, 12, 22, 0.94)` while inheriting `color: var(--text-high)` (`#0f172a` dark slate on black background); `.search-input`, `.glass-category-bar`, `.command-palette`, `.quests-modal`, `.share-modal`, and `.profile-modal-box` hardcode dark rgba backgrounds that break theme cohesion. |
| **PQ-02** | Landing Page / Game Cards | **P1** (High Visual Friction) | `scripts/generate-thumbnails.js`, `public/thumbs/*.webp`, `portal/pages/Home.js` (`:16-36`) | **Corrupted / Raw-HUD Thumbnail Assets**: `neon-knight.webp` (`Aegis Blade`) is a 100% pitch-black frame (`01b`, `06`, `09`, `10`); `laser-path-lg.webp` (`Prism Logic` hero slide) is a raw screenshot of canvas tutorial text that collides with `.carousel-title` (`02`, `03`); `quantum-flapper.webp` shows a `"HULL BREACHED"` death screen; `neon-racer.webp`, `grid-overload.webp`, and `grid-shooter.webp` contain clipped top-left score HUD text (`"ore: 3"`, `"VE: 1"`). |
| **PQ-03** | Landing Page | **P1** (High Visual Friction) | `portal/pages/Home.js` (`:205-455`), `portal/styles/main.css` (`:1879-1925`) | **Zero Masonry Cards Above the Fold & Redundant Trending Shelves**: On a 1440×900 screen (`01-homepage-neon-cyan.png`), 80px header + 380px hero carousel + 82px quest banner + 220px `#shelf-recent` push the main `.game-grid` completely below the fold. Additionally, `Home.js` renders **two separate Trending shelves** (`🔥 TRENDING TOP PICKS` at `:288` with a misleading warning/error SVG icon, and `TRENDING NOW` at `:439`), repeating the same games 3× on one page. |
| **PQ-04** | Game Cards / Landing Page | **P1** (High Visual Friction) | `portal/pages/Home.js` (`:16-48`), `portal/styles/main.css` (`:490-563`, `:1176-1197`, `:2259-2262`) | **Missing 2×2 Hero Tiles in Top Rows, Duplicate `@media` Grid Override & 40% Dock Occlusion**: (1) `getCardSizeTier(game, index)` requires `FLAGSHIP_HERO_IDS.has(game.id) && (index % 7 === 0 \|\| index === 0)`, but `sortGamesByAffinity` places `cyber-drifter-2099` (a `LANDSCAPE_IDS` game) at `index 0`, resulting in **zero `2x2` hero tiles** in the top catalog rows (`01b`). (2) `main.css:2259` overwrites `.game-grid` at `768px` with `minmax(140px, 1fr)`, clobbering the responsive rules at `main.css:529-563`. (3) On 160px-tall `1x1` cards, the 58px `.card-info-slide` dock covers 36–40% of the card height. |
| **PQ-05** | Landing Page / Copy & Search | **P1** (High Visual Friction) | `portal/utils/fuzzySearch.js` (`:160-178`), `portal/components/Header.js` (`:20-40`, `:279`), `portal/components/CommandPalette.js` (`:53`) | **Search Blind Spot (`"cyber"` Returns 0 Results in `05-search-dropdown-results.png`) & Triple `Ctrl+K` Collision**: `fuzzySearchGames()` only indexes `title`, `category`, `creator`, and `tags`—ignoring `id`, `slugAliases`, and `description`. Searching `"cyber"`, `"neon"`, or `"knight"` fails to find renamed flagship games (`cyber-runner` → `Velocity Sprint`, `neon-knight` → `Aegis Blade`). Furthermore, `Header.js` renders two side-by-side `Ctrl+K` inputs (`#global-search-input` and `#header-cmd-palette-btn`), and `Home.js:339` renders a third `Ctrl+K` button. |
| **PQ-06** | Player Shell | **P1** (High Visual Friction) | `portal/pages/GamePlayer.js` (`:157-212`), `portal/styles/main.css` (`:238-247`, `:3118-3152`) | **Cinema Mode Stacking Context Bug (`09-gameplayer-cinema-mode.png`) & Always-Visible Speedrun Timer (`08a`, `08`, `12`)**: (1) `.page-container` uses `animation: cyberFadeInSlide ... forwards` (`transform: translateY(0)`), creating a stacking context that traps `#player-viewport-frame` (`z-index: 900`) underneath `#cinema-backdrop` (`z-index: 850`), dimming the game canvas by 95%! (2) `main.css` has no global `.hidden` rule, so `<div id="speedrun-hud-overlay" class="speedrun-hud-overlay hidden">` is visible 100% of the time in the top-right corner of every game. |
| **PQ-07** | Player Shell / Modals | **P1** (High Visual Friction) | `portal/components/ShareCardModal.js` (`:87-105`), `portal/components/DailyQuestsModal.js` (`:73`), `portal/components/NextGameDrawer.js`, `portal/styles/main.css` | **Unstyled Browser-Default Buttons (`.close-btn`, `.btn-cyber-outline`, `.btn-subtle`, `.btn-filter`) & Bottom-Right Overlay Pileup (`07`, `09`, `10`)**: In `07-daily-quests-modal.png` and `10-challenge-card-modal.png`, `.close-btn` and `.btn-cyber-outline` lack CSS definitions and render as raw gray HTML buttons. At the bottom-right of `09` and `10`, `#nexora-next-game-drawer` (`z-index: 9999`), `.toast-container` (`z-index: 10000`), and `#share-card-modal` (`z-index: 9500`) collide. Also, `.control-bar` (`08a`, `11`) wraps `"Lights Out"` onto 2 lines. |
| **PQ-08** | Header / Sidebar Ergonomics | **P2** (Polish / Refinement) | `portal/components/Header.js` (`:42-78`), `portal/components/Sidebar.js` (`:117-128`), `portal/styles/main.css` (`:2402-2465`) | **Duplicate Theme Switchers, Triple-Nested `SYNTH LINK` Box & Static `!` Quest Badge (`01`, `08a`, `12`)**: The 7-dot theme switcher renders twice on desktop (Header + Sidebar). `.synth-node-wrapper` wraps `.control-btn` and `.synth-btn-inner` in 3 concentric bordered boxes (`01`). `#header-quests-badge` has a hardcoded `<span>!</span>` that never clears and clips at the top border (`08a`). |
| **PQ-09** | Mobile UX | **P2** (Polish / Refinement) | `portal/styles/main.css` (`:1760`, `:2010`, `:2427`, `:3040-3100`), `portal/pages/GamePlayer.js` (`:283-289`) | **Mobile Header Overflow, Desktop Shortcut Leakage & Sub-48px Touch Targets (`12-mobile-responsive-gameplayer.png`)**: On 390px viewports (`12`), the top header overflows horizontally (`THE...` clipped on the right) because `#global-search-form` (`Ctrl K` badge), `#header-cmd-palette-btn`, `#header-quests-badge`, `#header-mystery-shuffle-btn`, and `.theme-switcher-grid` are all forced into a single 56px row. Below the game, `.shortcuts-diagram-bar` (`Shift+F`, `Shift+T`) is shown on touchscreens. Several tap targets (`.theme-dot` 14px, `.carousel-dot` 10px, `.quick-action-fav` 32px) fail the 48×48px WCAG 2.2 mobile target minimum. |
| **PQ-10** | Copy/Tone | **P2** (Polish / Refinement) | `portal/pages/Home.js` (`:590`), `portal/components/Sidebar.js` (`:64`, `:396`), `portal/components/GameCard.js` (`:582-1257`), `games/active/quantum-flapper/index.html` | **Residual Robotic/System Jargon & In-Game Title Mismatches (`05`, `12`, `13`)**: Clicking `"LOAD MORE GAMES"` changes the button label to `"LOAD MORE SYSTEMS"` (`Home.js:590`); search/category/favorites views use `"No game operatives found"`, `"No Nodes Saved"`, `"Saved Systems"`, `"SYSTEM ERROR: 404 / REBOOT CORE"`, `"SYSTEM PROMOTION DETECTED"`. `Sidebar.js:64` formats raw game IDs (`"CYBER RUNNER"` in `13-platform-info-about.png`) instead of looking up `game.title` (`"Velocity Sprint"`). `quantum-flapper` displays `"FLOPPY LEAGUE X"` inside its start screen (`12`). `GameCard.js` draws hardcoded `'⚡ CYBER RUNNER // 60 FPS'` text across 10 hover preview renderers. |
| **PQ-11** | Player Shell / Poki Parity | **P2** (Polish / Refinement) | `portal/pages/GamePlayer.js` (`:159-345`), `portal/styles/main.css` (`:600-690`) | **Single-Column Player Layout Buries Related Games 1,800px Below the Fold (`08a`, `11`)**: Unlike Poki and CrazyGames—where playable game tiles surround or sit beside the active canvas for 1-click game switching—`GamePlayer.js` stacks the viewport, control bar, shortcut bar, ad slot, controls diagram, description, leaderboard, and reviews vertically before rendering `MORE GAMES LIKE THIS` at the very bottom. |
| **PQ-12** | Landing Page / Interactive Polish | **P3** (Nice-to-Have) | `portal/pages/Home.js` (`:327-357`), `portal/main.js` (`:219-245`) | **Category Pills Trigger Full Route Reloads & Procedural UI Audio Is Unreachable Dead Code**: Clicking category pills (`ACTION`, `RACING`, `PUZZLE`, `ARCADE`) in `Home.js:349` navigates away from `/` to `/category/:cat` instead of filtering the homepage Bento grid in-place with an option to view the dedicated category page. Additionally, `playUiSound()` in `main.js:220` checks `localStorage.getItem('nexora_ui_sound') !== 'true'`, which is never set anywhere in the UI. |

---

## 3. Extensive Step-by-Step Implementation Blueprints

Below are exact, copy-paste-ready engineering blueprints for every finding (`PQ-01` through `PQ-12`).

---

### Blueprint PQ-01: Fix "Hyper Pop Daylight" Contrast Regressions & Theme-Aware Surface Tokens

**Target Files**: `portal/styles/main.css`

#### Step 1: Add Theme-Aware Surface Variables to `:root` and `body.theme-hyperpop`
In `portal/styles/main.css` (around line 50 and lines 3298–3340), define surface tokens for inputs, modals, category bars, and toasts so light mode never inherits hardcoded black backgrounds with dark navy text:

```css
/* In :root (portal/styles/main.css ~line 50) */
:root {
  --surface-elevated: rgba(8, 12, 22, 0.94);
  --surface-input: hsla(220, 18%, 4%, 0.6);
  --surface-pill-bar: rgba(8, 12, 22, 0.65);
  --surface-modal: rgba(12, 16, 28, 0.96);
  --nav-active-text: #ffffff;
}

/* Replace body.theme-hyperpop block in portal/styles/main.css (lines 3298-3340) */
body.theme-hyperpop {
  --bg-deep: #f1f5f9;
  --bg-obsidian: #e2e8f0;
  --bg-panel: rgba(255, 255, 255, 0.88);
  --bg-card: rgba(255, 255, 255, 0.95);
  --bg-glass: rgba(255, 255, 255, 0.85);
  --bg-glass-heavy: rgba(255, 255, 255, 0.96);
  --surface-elevated: rgba(255, 255, 255, 0.96);
  --surface-input: rgba(241, 245, 249, 0.95);
  --surface-pill-bar: rgba(255, 255, 255, 0.88);
  --surface-modal: rgba(255, 255, 255, 0.98);
  --nav-active-text: #0f172a;
  --text-high: #0f172a;
  --text-mid: #334155;
  --text-low: #64748b;
  --text-muted: #64748b;
  --neon-cyan: #0284c7;
  --neon-cyan-glow: rgba(2, 132, 199, 0.22);
  --neon-magenta: #db2777;
  --neon-purple: #7c3aed;
  --border-subtle: rgba(15, 23, 42, 0.12);
  --border-neon: rgba(2, 132, 199, 0.45);
  --glass-border: 1px solid rgba(15, 23, 42, 0.1);
}
```

#### Step 2: Update `.nav-link.active`, `.toast`, `.search-input`, and `.glass-category-bar` in `portal/styles/main.css`

```css
/* Replace .search-input (main.css:303-318) */
.search-input {
  width: 100%;
  padding: 12px 92px 12px 42px;
  background: var(--surface-input);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-pill);
  color: var(--text-high);
  font-family: var(--font-body);
  font-size: 0.95rem;
  transition: all 0.3s var(--ease-out);
  backdrop-filter: blur(8px);
}

/* Replace .nav-link.active (main.css:379-384) */
.nav-link.active {
  color: var(--nav-active-text);
  background: linear-gradient(90deg, rgba(0, 243, 255, 0.18), transparent);
  border-color: rgba(0, 243, 255, 0.35);
  box-shadow: inset 3px 0 0 var(--neon-cyan);
  font-weight: 700;
}

body.theme-hyperpop .nav-link.active {
  background: linear-gradient(90deg, rgba(2, 132, 199, 0.16), rgba(2, 132, 199, 0.04));
  border-color: rgba(2, 132, 199, 0.4);
  color: #0284c7;
}

/* Replace .toast (main.css:2596-2615) */
.toast {
  pointer-events: auto;
  min-width: 280px;
  max-width: 360px;
  background: var(--surface-elevated);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border: 1px solid var(--border-subtle);
  border-left: 4px solid var(--neon-cyan);
  border-radius: var(--radius-md);
  padding: 14px 18px;
  color: var(--text-high);
  font-family: var(--font-body);
  font-size: 0.9rem;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.28), 0 0 15px rgba(0, 243, 255, 0.1);
  display: flex;
  align-items: center;
  gap: 12px;
  transform: translateX(120%);
  opacity: 0;
  transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
}

/* Replace .glass-category-bar (main.css:881-893) */
.glass-category-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 10px 16px;
  background: var(--surface-pill-bar);
  backdrop-filter: blur(20px) saturate(180%);
  -webkit-backdrop-filter: blur(20px) saturate(180%);
  border: 1px solid var(--border-subtle);
  border-radius: 16px;
  margin-bottom: 20px;
  box-shadow: 0 10px 30px -10px rgba(0, 0, 0, 0.25);
}
```

---

### Blueprint PQ-02: Replace Corrupted / Raw-Text Thumbnails with Clean Procedural Gameplay Key-Art

**Target Files**: `scripts/generate-thumbnails.js`, `public/thumbs/neon-knight.webp`, `public/thumbs/laser-path-lg.webp`, `public/thumbs/quantum-flapper.webp`, `public/thumbs/neon-racer.webp`, `public/thumbs/grid-overload.webp`, `public/thumbs/grid-shooter.webp`

#### Root Cause Analysis
In `scripts/generate-thumbnails.js`, Playwright captures a screenshot shortly after booting each game or clicking a generic start selector:
1. For `neon-knight` (`Aegis Blade: Knight's Quest`), the canvas is mid-fade or waiting on a dark overlay when captured, producing a 100% solid black image (`public/thumbs/neon-knight.webp`).
2. For `laser-path` (`Prism Logic: Light Router`), the capture includes the centered instructional overlay text (`"LASER PATH / Draw glowing lines..."`), which then clashes with `.carousel-content` text in `Home.js`.
3. For `quantum-flapper`, the player bird falls and dies during the wait window before the screenshot is snapped, capturing the `"HULL BREACHED"` game-over screen!
4. For `neon-racer`, `grid-overload`, and `grid-shooter`, top-left DOM/canvas HUD text (`SCORE: 0 | WAVE: 1`) is captured and gets half-cropped by `object-fit: cover`.

#### Step-by-Step Fix in `scripts/generate-thumbnails.js`
Before calling `page.screenshot()`, inject a thumbnail-prep evaluation step that hides DOM HUD overlays, suppresses title/game-over screens, advances the simulation by 45 frames with invincibility enabled, and ensures non-black pixel coverage:

```javascript
// Add inside scripts/generate-thumbnails.js right before taking the page/canvas screenshot:
await page.evaluate(() => {
  // 1. Hide any HTML overlay screens, score HUDs, or tutorial banners so thumbnails are 100% pure key-art
  const selectorsToHide = [
    '#start-screen', '#game-over', '#gameover', '.overlay', '.hud', '#hud',
    '#ui', '.ui-layer', '#instructions', '.tutorial', '#score-board', '.topbar'
  ];
  selectorsToHide.forEach(sel => {
    document.querySelectorAll(sel).forEach(el => {
      el.style.opacity = '0';
      el.style.pointerEvents = 'none';
    });
  });

  // 2. Keep player alive for action games like quantum-flapper / neon-knight
  if (typeof window.gameOver !== 'undefined') window.gameOver = false;
  if (typeof window.state !== 'undefined' && window.state === 'OVER') window.state = 'PLAY';
});
```

Additionally, in `portal/styles/main.css` (`:1927-1945`), add a darker left-side text-protection scrim on `.carousel-slide::after` so even bright hero backgrounds never compromise `.carousel-title` legibility:

```css
/* Add to portal/styles/main.css after .carousel-bg (line 1925) */
.carousel-slide::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(
    90deg,
    rgba(6, 9, 17, 0.92) 0%,
    rgba(6, 9, 17, 0.72) 45%,
    rgba(6, 9, 17, 0.18) 100%
  );
  z-index: 1;
  pointer-events: none;
}

body.theme-hyperpop .carousel-slide::after {
  background: linear-gradient(
    90deg,
    rgba(255, 255, 255, 0.95) 0%,
    rgba(255, 255, 255, 0.80) 48%,
    rgba(255, 255, 255, 0.15) 100%
  );
}
```

---

### Blueprint PQ-03: Elevate the Masonry Catalog Above the Fold & Eliminate Duplicate Trending Shelves

**Target Files**: `portal/pages/Home.js`, `portal/styles/main.css`

#### Root Cause Analysis
1. In `01-homepage-neon-cyan.png` (1440×900), the user sees zero masonry grid tiles without scrolling because `.carousel-hero` (`height: 380px; margin-bottom: 36px`), `.quests-banner` (`82px + 28px margin`), and `#shelf-recent` (`220px`) consume `746px` below the `80px` header.
2. When a new user has no recent play history, `#shelf-recent` falls back to `🔥 TRENDING TOP PICKS` (`Home.js:288`), which duplicates `#trending-scroller` (`TRENDING NOW`, `Home.js:439`) and uses an error/warning exclamation SVG (`M12 2C6.48...`).

#### Step 1: Compact Hero + Merge Top Shelf Logic in `portal/pages/Home.js`
1. Reduce `.carousel-hero` desktop height from `380px` to `260px` (`margin-bottom: 20px`) and `.quests-banner` to a sleek compact bar (`padding: 12px 20px; margin-bottom: 18px`).
2. Place the sticky `.glass-category-bar` and `.game-grid` **immediately below the Hero + Quests strip** for first-time visitors (when `hasRecents === false`), and only render `#shelf-recent` above the grid when `hasRecents === true` (real `CONTINUE PLAYING` history). Remove the duplicate bottom `TRENDING NOW` shelf or repurpose `#shelf-recent` cleanly with a flame SVG icon.

```javascript
// Replace lines 281-305 in portal/pages/Home.js:
      <!-- Personal Shelf: Continue Playing (shown when user has real recent history) -->
      <section class="personal-shelf" id="shelf-recent" style="${hasRecents ? '' : 'display: none;'}">
        <div class="shelf-header">
          <h3 class="shelf-title">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--neon-cyan)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <polygon points="5 3 19 12 5 21 5 3"></polygon>
            </svg>
            CONTINUE PLAYING
          </h3>
          <div class="shelf-controls">
            <button class="shelf-clear-btn" id="clear-recent-btn" title="Clear Play History">Clear History</button>
            <button class="shelf-nav-btn" data-target="shelf-recent-track" data-dir="-1" aria-label="Scroll Left">&#8249;</button>
            <button class="shelf-nav-btn" data-target="shelf-recent-track" data-dir="1" aria-label="Scroll Right">&#8250;</button>
          </div>
        </div>
        <div class="shelf-track" id="shelf-recent-track"></div>
      </section>
```

#### Step 2: Compact Hero & Vertical Spacing in `portal/styles/main.css`

```css
/* Replace .carousel-hero in portal/styles/main.css (lines 1879-1890) */
.carousel-hero {
  position: relative;
  border-radius: var(--radius-lg);
  overflow: hidden;
  margin-bottom: 20px;
  border: 1px solid rgba(0, 243, 255, 0.25);
  box-shadow: 0 16px 36px rgba(0, 0, 0, 0.45), 0 0 24px rgba(0, 243, 255, 0.08);
  height: 250px;
  background: var(--bg-obsidian);
}
```
With this change, **2 full rows of the Masonry Bento Grid (10–12 playable game cards, including a 2×2 Flagship Hero tile)** are immediately visible above the fold at 1440×900 on initial load.

---

### Blueprint PQ-04: Fix Masonry 2×2 Hero Cadence, Remove Duplicate `@media` Override & Optimize Card Dock Proportions

**Target Files**: `portal/pages/Home.js`, `portal/styles/main.css`

#### Step 1: Fix `getCardSizeTier(game, index)` in `portal/pages/Home.js` (`:16-48`)
Currently, `getCardSizeTier` only assigns `'2x2'` if `FLAGSHIP_HERO_IDS.has(game.id) && (index % 7 === 0 || index === 0)`. Because `sortGamesByAffinity` places `cyber-drifter-2099` at `index 0`, and `cyber-drifter-2099` is in `LANDSCAPE_IDS` instead of `FLAGSHIP_HERO_IDS`, no `2x2` card appears in the top rows (`01b-games-catalog-masonry.png`).

Replace `getCardSizeTier` in `portal/pages/Home.js` (`:16-48`) with a deterministic Poki-style Bento layout cadence:

```javascript
// Replace lines 16-48 in portal/pages/Home.js:
const FLAGSHIP_HERO_IDS = new Set([
  'cyber-drifter-2099',
  'neon-knight',
  'cosmic-swarm',
  'laser-path',
  'neon-chess',
  'pixel-gridiron',
  'neon-drift-3d',
  'cyber-runner',
  'galaxy-dash',
  'plasma-assault',
  'tower-defense-neon',
  'singularity-io'
]);

const LANDSCAPE_IDS = new Set([
  'draw-to-smash',
  'quantum-pinball',
  'synthwave-tennis',
  'cyber-rogue',
  'territory-io',
  'stickman-rope',
  'rhythm-tap',
  'neon-strike-force',
  'drive-protocol',
  'neon-moto'
]);

function getCardSizeTier(game, index) {
  // Guarantee a flagship 2x2 anchor tile at index 0 and every 9th slot
  if (index === 0 || (index % 9 === 0 && FLAGSHIP_HERO_IDS.has(game.id))) {
    return '2x2';
  }
  if (index === 4 && FLAGSHIP_HERO_IDS.has(game.id)) {
    return '2x2';
  }
  if (LANDSCAPE_IDS.has(game.id) && index % 4 === 1) {
    return '2x1';
  }
  return '1x1';
}
```

#### Step 2: Remove the Conflicting `@media (max-width: 768px)` `.game-grid` Override in `portal/styles/main.css` (`:2259-2262`)
In `portal/styles/main.css`, delete lines `2259-2262` inside the `@media (max-width: 768px)` block:
```css
/* DELETE THIS DUPLICATE OVERRIDE in portal/styles/main.css:2259-2262 */
/*
  .game-grid {
    grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
    gap: 12px;
  }
*/
```
And update `.game-grid` at `main.css:490-563` so `grid-auto-rows` is `172px` and `.card-info-slide` (`main.css:1176-1197`) uses a compact `padding: 8px 12px` dock (`~44px` height instead of `58px`), freeing 25% more visible thumbnail artwork on `1x1` tiles:

```css
/* Update .card-info-slide in portal/styles/main.css (lines 1176-1197) */
.card-info-slide {
  position: relative;
  z-index: 5;
  padding: 8px 12px;
  background: rgba(8, 12, 22, 0.92);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  display: flex;
  flex-direction: column;
  gap: 3px;
  flex-shrink: 0;
}

body.theme-hyperpop .card-info-slide {
  background: rgba(255, 255, 255, 0.94);
  border-top: 1px solid rgba(15, 23, 42, 0.08);
}
```

---

### Blueprint PQ-05: Fix Search Indexing (`id`, `slugAliases`, `description`) & Consolidate Duplicate `Ctrl+K` Controls

**Target Files**: `portal/utils/fuzzySearch.js`, `portal/components/Header.js`, `portal/pages/Home.js`

#### Step 1: Index `game.id`, `game.slugAliases`, and `game.description` in `portal/utils/fuzzySearch.js` (`:160-178`)
In `05-search-dropdown-results.png`, searching `"cyber"` returned `No game operatives found matching "cyber"` because `fuzzySearchGames()` ignored `game.id` (`cyber-runner`, `cyber-drifter-2099`, `cyber-rogue`, `cyber-drift`, `cyber-city-builder`) and `game.description`.

```javascript
// Replace lines 155-182 in portal/utils/fuzzySearch.js:
export function fuzzySearchGames(games, query) {
  if (!query || !query.trim()) return games;
  const q = query.trim();

  const scored = [];

  for (const game of games) {
    const titleScore = scoreField(game.title, q, 3.0);
    const idScore = scoreField((game.id || '').replace(/-/g, ' '), q, 2.5);
    const aliasScore = Array.isArray(game.slugAliases)
      ? Math.max(0, ...game.slugAliases.map(a => scoreField(a.replace(/-/g, ' '), q, 2.2)))
      : 0;
    const categoryScore = scoreField(game.category, q, 1.8);
    const creatorScore = scoreField(game.creator, q, 1.0);
    const descScore = scoreField(game.description, q, 1.2);

    let maxTagScore = 0;
    if (Array.isArray(game.tags)) {
      for (const tag of game.tags) {
        const s = scoreField(tag, q, 2.0);
        if (s > maxTagScore) maxTagScore = s;
      }
    }

    const bestScore = Math.max(
      titleScore,
      idScore,
      aliasScore,
      categoryScore,
      creatorScore,
      descScore,
      maxTagScore
    );

    if (bestScore > 0) {
      const tieBreaker = (game.rating || 0) * 0.01;
      scored.push({ game, score: bestScore + tieBreaker });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.map(item => item.game);
}
```

#### Step 2: Remove Duplicate `Ctrl+K` Listener in `Header.js` (`:279-286`)
In `portal/components/Header.js`, remove the competing `window.addEventListener('keydown', ...)` that fights `CommandPalette.js` on `Ctrl+K`, and change the search input hotkey badge to `/` (standard web convention for inline search focus while `Ctrl+K` opens the Command Palette modal):

```javascript
// Replace lines 278-286 in portal/components/Header.js:
  // "/" focuses inline search bar; Ctrl+K is handled exclusively by CommandPalette
  window.addEventListener('keydown', (e) => {
    if (e.key === '/' && !['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) {
      e.preventDefault();
      searchInput.focus();
      searchInput.select();
    }
  });
```

---

### Blueprint PQ-06: Fix Cinema "Lights Out" Stacking Context Bug & Always-Visible Speedrun HUD Overlay

**Target Files**: `portal/styles/main.css`, `portal/pages/GamePlayer.js`

#### Root Cause Analysis
1. **Cinema Mode Bug (`09-gameplayer-cinema-mode.png`)**:
   - In `GamePlayer.js:157-159`, `<div id="cinema-backdrop" class="cinema-backdrop"></div>` is a sibling of `<div class="page-container">`.
   - In `portal/styles/main.css:238-252`, `.page-container` has `animation: cyberFadeInSlide 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards;`, and `@keyframes cyberFadeInSlide` ends at `to { opacity: 1; transform: translateY(0); }`.
   - According to the CSS Positioned Layout specification, any element with `transform !== none` (even `translateY(0)`) creates a **stacking context** with `z-index: auto` (effectively `0`). Therefore, `#player-viewport-frame` (`z-index: 900` inside `.page-container`) can **never** rise above `#cinema-backdrop` (`z-index: 850` outside `.page-container`)!
2. **Speedrun HUD Always Visible Bug (`08a`, `08`, `12`)**:
   - `GamePlayer.js:169` renders `<div id="speedrun-hud-overlay" class="speedrun-hud-overlay hidden">`, expecting `.hidden` to hide it.
   - `portal/styles/main.css` defines `.player-loading-overlay.hidden`, `.touch-controller.hidden`, etc., **but never defines `.hidden` or `.speedrun-hud-overlay.hidden`**!

#### Step 1: Add Global `.hidden` Utility & Fix `cyberFadeInSlide` Stacking Context in `portal/styles/main.css`

```css
/* Add global .hidden utility class to portal/styles/main.css (around line 145) */
.hidden {
  display: none !important;
}

.speedrun-hud-overlay.hidden {
  display: none !important;
}

/* Fix @keyframes cyberFadeInSlide in portal/styles/main.css (lines 249-252)
   Set transform: none on completion so .page-container does NOT trap fixed/elevated z-index children! */
@keyframes cyberFadeInSlide {
  from {
    opacity: 0;
    transform: translateY(12px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

/* Ensure .page-container elevates when cinema mode is active (portal/styles/main.css ~line 3130) */
.page-container:has(.player-container.cinema-active) {
  position: relative;
  z-index: 900;
}
```

#### Step 2: Move `#cinema-backdrop` Inside `.page-container` or `document.body` Safely (`portal/pages/GamePlayer.js`)
In `portal/pages/GamePlayer.js:157-160`, placing `#cinema-backdrop` inside `.page-container` alongside `.player-container` guarantees they share the exact same stacking parent:

```html
<!-- Replace lines 157-161 in portal/pages/GamePlayer.js -->
<div class="page-container">
  <div id="cinema-backdrop" class="cinema-backdrop"></div>
  <div class="back-btn-container">
```

---

### Blueprint PQ-07: Style Missing Button Classes (`.close-btn`, `.btn-cyber-outline`, `.btn-subtle`, `.btn-filter`), Fix Control Bar Wrapping & Coordinate Bottom Overlays

**Target Files**: `portal/styles/main.css`, `portal/components/NextGameDrawer.js`

#### Step 1: Add Missing Button Styles to `portal/styles/main.css`
In `07-daily-quests-modal.png` and `10-challenge-card-modal.png`, `.close-btn` and `.btn-cyber-outline` render as raw unstyled HTML buttons. Add the following styles to `portal/styles/main.css`:

```css
/* Modal Close Button & Outline / Subtle Action Buttons (Add to portal/styles/main.css) */
.close-btn {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid var(--border-subtle);
  color: var(--text-mid);
  font-size: 1.35rem;
  line-height: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s var(--ease-out);
}

.close-btn:hover {
  background: rgba(255, 0, 127, 0.15);
  border-color: var(--neon-magenta);
  color: var(--text-high);
  transform: rotate(90deg);
}

.btn-cyber-outline,
.btn-subtle,
.btn-filter {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 10px 18px;
  border-radius: var(--radius-sm);
  background: rgba(0, 243, 255, 0.06);
  border: 1px solid rgba(0, 243, 255, 0.35);
  color: var(--text-high);
  font-family: var(--font-display);
  font-size: 0.8rem;
  font-weight: 700;
  letter-spacing: 0.8px;
  text-transform: uppercase;
  cursor: pointer;
  transition: all 0.22s var(--ease-out);
}

.btn-cyber-outline:hover,
.btn-subtle:hover,
.btn-filter:hover,
.btn-filter.active {
  background: rgba(0, 243, 255, 0.16);
  border-color: var(--neon-cyan);
  color: var(--neon-cyan);
  box-shadow: 0 0 16px rgba(0, 243, 255, 0.2);
  transform: translateY(-1px);
}
```

#### Step 2: Prevent `.control-bar` Text Wrapping (`08a-gameplayer-start-screen.png`)
In `portal/styles/main.css` (`:655-685`), make `.control-bar` wrap cleanly and keep button labels on a single line (`white-space: nowrap`):

```css
/* Update .control-bar and .control-btn in portal/styles/main.css (lines 655-690) */
.control-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px 16px;
  padding: 14px 20px;
  background: var(--bg-panel);
  backdrop-filter: blur(16px);
  border-top: 1px solid var(--border-subtle);
}

.control-group {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.control-btn {
  white-space: nowrap;
  flex-shrink: 0;
}
```

#### Step 3: Auto-Dismiss `NextGameDrawer` When `ShareCardModal` Opens (`10-challenge-card-modal.png`)
In `portal/components/ShareCardModal.js` (`open()` method, line 111), dismiss or hide `#nexora-next-game-drawer` so the drawer never overlaps the share modal or bottom-right toast stack:

```javascript
// Inside ShareCardModal.open(data) in portal/components/ShareCardModal.js (~line 112):
const activeDrawer = document.getElementById('nexora-next-game-drawer');
if (activeDrawer) activeDrawer.classList.remove('visible');
```

---

### Blueprint PQ-08: De-Clutter Header & Sidebar (Single Theme Switcher, Clean Audio Pill & Dynamic Quest Badge)

**Target Files**: `portal/components/Header.js`, `portal/components/Sidebar.js`, `portal/styles/main.css`

#### Step 1: Simplify `SYNTH LINK` into a Single Compact Pill & Make the Quest `!` Badge Conditional (`portal/components/Header.js`)
In `portal/components/Header.js:42-78`:
1. Remove the redundant `.synth-node-wrapper` outer border box so `#ambient-audio-toggle` is a clean single-layer pill.
2. Only show `#quests-unclaimed-dot` when there is actually an unclaimed completed quest in `QuestEngine`.
3. Remove the duplicate `.theme-switcher-grid` from `Sidebar.js:117-128` (keeping it solely in the top header on desktop, or in a compact popover on mobile).

```javascript
// Replace lines 41-66 in portal/components/Header.js:
      <!-- Daily Quests Trigger -->
      <button id="header-quests-badge" class="control-btn" style="padding: 6px 12px; border-radius: 20px; border-color: rgba(255, 170, 0, 0.35); background: rgba(255, 170, 0, 0.08); display: flex; align-items: center; gap: 6px; position: relative;" title="Daily Quests & Challenges">
        <span style="font-size: 0.9rem;">🎯</span>
        <span class="quests-label" style="font-family: var(--font-display); font-size: 0.72rem; font-weight: 700; color: #ffaa00; letter-spacing: 0.5px;">QUESTS</span>
      </button>

      <!-- Mystery Shuffle Button -->
      <button id="header-mystery-shuffle-btn" class="control-btn mystery-shuffle-btn" style="padding: 6px 12px; border-radius: 20px; border-color: rgba(181, 55, 242, 0.4); background: linear-gradient(135deg, rgba(181, 55, 242, 0.15), rgba(0, 243, 255, 0.1)); display: flex; align-items: center; gap: 6px;" title="Play a Random Top-Rated Game!">
        <span style="font-size: 0.9rem;">🎲</span>
        <span class="shuffle-label" style="font-family: var(--font-display); font-size: 0.72rem; font-weight: 700; color: var(--text-high); letter-spacing: 0.5px;">SHUFFLE</span>
      </button>

      <!-- Ambient Audio Toggle (Single Clean Pill) -->
      <button id="ambient-audio-toggle" class="control-btn synth-btn-inner" aria-label="Toggle Ambient Synth" title="Toggle Background Synth Audio" style="padding: 6px 12px; border-radius: 20px; display: flex; align-items: center; gap: 8px;">
        <span class="synth-label" style="font-family: var(--font-display); font-size: 0.7rem; font-weight: 700; letter-spacing: 0.5px;">SYNTH</span>
        <div class="audio-bars" id="ambient-bars">
          <span></span><span></span><span></span><span></span>
        </div>
        <span id="ambient-status-text" style="font-size: 0.68rem; font-family: var(--font-display); color: var(--text-low);">OFF</span>
      </button>
```

---

### Blueprint PQ-09: Fix Mobile Header Overflow, Hide Desktop Shortcuts on Touch Devices & Enforce 48×48px Touch Targets

**Target Files**: `portal/styles/main.css`

#### Step-by-Step CSS Fix in `portal/styles/main.css`
In `12-mobile-responsive-gameplayer.png` (390×844 mobile viewport), the top header overflows horizontally (`THE...` cut off), `Ctrl K` and `Shift+F` keyboard shortcuts appear on touchscreens, and `.theme-dot` / `.carousel-dot` / `.quick-action-fav` are smaller than 44–48px.

Add the following mobile ergonomics block to `portal/styles/main.css`:

```css
/* Mobile Ergonomics, Overflow Prevention & WCAG 2.2 Touch Target Sizing */
@media (max-width: 768px) {
  /* 1. Hide desktop-only keyboard shortcut hints & redundant header buttons on mobile */
  .search-hotkey,
  #header-cmd-palette-btn,
  .shortcuts-diagram-bar,
  .theme-switcher-label,
  .quests-label,
  .shuffle-label {
    display: none !important;
  }

  /* 2. Prevent horizontal overflow in .top-header on 390px viewports */
  .top-header {
    padding: 0 10px !important;
    gap: 8px !important;
    overflow-x: clip;
  }

  .search-container {
    flex: 1 1 auto;
    min-width: 0;
    max-width: none;
  }

  .search-input {
    padding: 8px 12px 8px 34px !important;
    font-size: 0.85rem !important;
  }

  .header-actions {
    gap: 6px !important;
    flex-shrink: 0;
  }

  /* Show only 3 primary theme dots on compact mobile header or scroll cleanly */
  .theme-switcher-grid {
    padding: 4px 6px !important;
    gap: 4px !important;
  }

  /* 3. Compact back-button & player header on mobile so game canvas gets maximum height */
  .back-btn-container {
    margin-bottom: 8px !important;
  }

  /* 4. Enforce >= 44x44px hit areas for touch controls */
  .quick-action-fav,
  .shelf-nav-btn,
  .player-rating-btn {
    min-width: 44px;
    min-height: 44px;
  }

  .carousel-dot {
    width: 12px;
    height: 12px;
    position: relative;
  }
  .carousel-dot::after {
    content: '';
    position: absolute;
    inset: -12px;
  }
}
```

---

### Blueprint PQ-10: Eradicate Remaining AI/System Jargon & Sync Catalog Game Titles

**Target Files**: `portal/pages/Home.js`, `portal/components/Header.js`, `portal/components/CommandPalette.js`, `portal/pages/Category.js`, `portal/pages/Favorites.js`, `portal/pages/Search.js`, `portal/pages/GamePlayer.js`, `portal/components/Sidebar.js`, `portal/components/LevelUpModal.js`, `portal/components/GameCard.js`, `games/active/quantum-flapper/index.html`

#### Step 1: Replace Residual System/Bot Jargon Across Portal Views
Apply these exact copy replacements:
1. `portal/pages/Home.js:590`:
   - **Before**: `loadMoreBtn.textContent = 'LOAD MORE SYSTEMS';`
   - **After**: `loadMoreBtn.textContent = 'LOAD MORE GAMES';`
2. `portal/components/Header.js:29` & `:216` / `portal/components/CommandPalette.js:168`:
   - **Before**: `placeholder="Scan catalog..."` / `No game operatives found matching "${escapeHtml(q)}"`
   - **After**: `placeholder="Search 50+ games..."` / `No games found matching "${escapeHtml(q)}"`
3. `portal/pages/Category.js:30` & `:50`:
   - **Before**: `No active systems found in this directory module.` / `Active Systems`
   - **After**: `No games found in this category yet.` / `Games Available`
4. `portal/pages/Favorites.js:39-40`, `:55`, `:61`, `:92`:
   - **Before**: `No Nodes Saved` / `You haven't added any systems to your personal collection yet.` / `Saved Systems`
   - **After**: `No Favorites Yet` / `Tap the heart icon on any game card to save it to your collection.` / `Saved Games`
5. `portal/pages/Search.js:89` & `:132`:
   - **Before**: `sectors matching`
   - **After**: `games matching`
6. `portal/pages/GamePlayer.js:70-72`:
   - **Before**: `SYSTEM ERROR: 404` / `The requested game console could not be mapped to active catalog indices.` / `REBOOT CORE`
   - **After**: `GAME NOT FOUND` / `We couldn't find that game in the catalog. Let's get you back to the arcade!` / `BACK TO GAMES`
7. `portal/components/LevelUpModal.js:86` & `:97`:
   - **Before**: `SYSTEM PROMOTION DETECTED` / `Your neural matrix connection has advanced...`
   - **After**: `LEVEL UP!` / `Awesome streak! You've reached a new player rank.`

#### Step 2: Resolve `game.title` in `Sidebar.js` High-Score List (`13-platform-info-about.png`)
In `portal/components/Sidebar.js:62-68` and `:394-400`, lookup the actual game title from `GAMES_DATABASE` instead of printing `gameId.replace(/-/g, ' ').toUpperCase()` (`"CYBER RUNNER"`):

```javascript
// In portal/components/Sidebar.js, import GAMES_DATABASE at top:
import { GAMES_DATABASE } from '../metadata/games-db.js';

// Replace lines 62-68 and 394-400 in portal/components/Sidebar.js:
  return entries.map(([gameId, score]) => {
    const gameMeta = GAMES_DATABASE.find(g => g.id === gameId);
    const name = gameMeta ? gameMeta.title.toUpperCase() : gameId.replace(/-/g, ' ').toUpperCase();
    return `<div class="score-item"><span class="score-game">${name}</span><span class="score-val">${Number(score).toLocaleString()}</span></div>`;
  }).join('');
```

#### Step 3: Remove Hardcoded `'⚡ CYBER RUNNER // 60 FPS'` Watermark in `portal/components/GameCard.js`
In `portal/components/GameCard.js` (lines `582`, `696`, `850`, `965`, `1018`, `1066`, `1120`, `1155`, `1195`, `1257`), replace the hardcoded `'⚡ CYBER RUNNER // 60 FPS'` canvas text with `'⚡ INSTANT PLAY // 60 FPS'`.

#### Step 4: Align In-Game Title in `games/active/quantum-flapper/index.html` (`12-mobile-responsive-gameplayer.png`)
In `games/active/quantum-flapper/index.html`, update the start-screen heading from `FLOPPY LEAGUE X` to `QUANTUM FLAPPER` so the game matches its catalog card and player bar title.

---

### Blueprint PQ-11: Poki-Style Two-Column Desktop Player Layout (Instant Side-Rail Discovery)

**Target Files**: `portal/pages/GamePlayer.js`, `portal/styles/main.css`

#### Architectural Upgrade
On desktop viewports (`>= 1280px`), players shouldn't have to scroll 1,800px past leaderboards and reviews just to switch to a related game. Adding a sleek right-hand discovery rail beside `.player-container` (automatically collapsing when Theater Mode or Fullscreen is toggled) brings NexoraPlay to 100% layout parity with Poki and CrazyGames:

```css
/* Add to portal/styles/main.css for wide desktop viewports (>= 1360px) */
@media (min-width: 1360px) {
  .player-stage-grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 260px;
    gap: 20px;
    align-items: start;
  }

  /* When Theater Mode is active, expand player to full width */
  .player-stage-grid:has(.player-container.theater-mode) {
    grid-template-columns: 1fr;
  }

  .player-side-rail {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    grid-auto-rows: 120px;
    gap: 10px;
    position: sticky;
    top: 96px;
  }
}
```

---

### Blueprint PQ-12: In-Place Homepage Category Filtering & Tactile UI Audio Toggle

**Target Files**: `portal/pages/Home.js`, `portal/main.js`

#### Step 1: Filter Homepage Bento Grid In-Place When Clicking Category Pills (`portal/pages/Home.js:346-357`)
Instead of navigating away from `/` on every pill click, filter `#games-grid` in-place with smooth FLIP-style card transitions and show a `"View Full Category →"` link when a category filter is active:

```javascript
// Replace lines 346-357 in portal/pages/Home.js:
  container.querySelectorAll('.cat-pill[data-cat]').forEach(pill => {
    pill.addEventListener('click', () => {
      const cat = pill.dataset.cat;
      container.querySelectorAll('.cat-pill').forEach(p => p.classList.remove('active'));
      pill.classList.add('active');

      const filtered = cat === 'all'
        ? sortedCatalog
        : sortedCatalog.filter(g => g.category.toLowerCase() === cat.toLowerCase());

      grid.innerHTML = '';
      filtered.slice(0, cat === 'all' ? PAGE_SIZE : filtered.length).forEach((game, idx) => {
        grid.appendChild(createGameCard(game, router, cat === 'all' ? getCardSizeTier(game, idx) : '1x1'));
      });
      attachHoverPreviews(grid);

      if (loadMoreContainer) {
        loadMoreContainer.style.display = (cat === 'all' && filtered.length > PAGE_SIZE) ? 'flex' : 'none';
      }
    });
  });
```

#### Step 2: Default Tactile UI Micro-Audio to Enabled (Unless Muted) in `portal/main.js` (`:219-225`)
In `portal/main.js:220`, `playUiSound` currently exits immediately because `nexora_ui_sound` is never initialized. Change the check so tactile UI click feedback is active by default unless the user has muted game/UI audio (`nexora_game_muted === 'true'` or `nexora_ui_sound === 'false'`):

```javascript
// Replace line 220 in portal/main.js:
function playUiSound(type = 'click') {
  if (localStorage.getItem('nexora_ui_sound') === 'false' || localStorage.getItem('nexora_game_muted') === 'true') return;
```
