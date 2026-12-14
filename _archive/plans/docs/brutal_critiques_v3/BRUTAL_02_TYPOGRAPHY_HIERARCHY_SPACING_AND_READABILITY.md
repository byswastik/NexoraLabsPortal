# BRUTAL 02: Typography Hierarchy, Spacing & Readability Audit

**Phase 1 Forensic Critique (Zero Code Modifications)**  
**Inspected Screenshots:** `v3_desktop_1440_cyan.png`, `v3_mobile_390_home.png`, `visual-audit-results/01-homepage-neon-cyan.png`, `visual-audit-results/02-theme-hyperpop-daylight.png`, `visual-audit-results/12-mobile-responsive-gameplayer.png`  
**Inspected Code:** `index.html`, `portal/styles/main.css` (`lines 95-126, 1444-1486, 1800-1850, 2454-2469, 2904-2914, 2931`), `portal/pages/Home.js`, `portal/components/GameCard.js`, `portal/components/Sidebar.js`  
**Honest Typography & Readability Score:** **4.3 / 10**

---

## 1. Executive Summary

Live Chromium DOM style measurements (`capture_brutal_v3.mjs` at `1440×900`, `1280×720`, and `390×844`) prove that NexoraPlay's typography suffers from **voice monotony (`Outfit` used for almost everything), aggressive uppercase micro-label fatigue, awkward 2-line wrapping in tight flex rows, and weak hierarchy separation**.

---

## 2. Measured Font & Hierarchy Audit (Live Chromium `getComputedStyle`)

| Element | Measured `font-family` | Size (`px`) | Weight | Line-Height | Forensic Problem |
| :--- | :--- | :---: | :---: | :---: | :--- |
| `body` (`main.css:118`) | `'Outfit', 'Inter', system-ui, ...` | `16px` | `400` | normal | **Font-pairing inversion**: `body` defaults to `'Outfit'` (display font!) instead of `--font-body` (`'Inter'`), so display & body copy look identical! |
| `.carousel-title` (`main.css:2455`) | `Outfit, sans-serif` | `36.8px` (`1.2rem` / `19.2px` mobile) | `800` | `42.32px` (`1.15`) | Tight `-0.01em` tracking + heavy `800` weight looks chunky on multi-word titles (`Swarm Survivor: Overload`) |
| `.carousel-desc` (`main.css:2463`) | `Outfit, Inter, ...` | `15.2px` (`0.78rem` / `12.48px` mobile) | `400` | `24.32px` (`1.6`) | Inherited `Outfit` from `body` instead of crisp `Inter` UI readability; `line-height: 1.6` adds extra vertical height to a 260px banner |
| `.card-info-title` (`main.css:1444`) | `Outfit, sans-serif` | `14.08px` (`0.88rem`) | `700` | default | `white-space: nowrap; text-overflow: ellipsis;` truncates 2-word titles in `QUICK PLAY` (`Zen Chess Ma...`, `Sunset Micro-...`) |
| `.card-genre-pill` (`main.css:1468`) | `Outfit, ...` | **`9.92px`** (`0.62rem`) | `700` | default | **Sub-10px uppercase text** (`RACING`, `ARCADE`, `PUZZLE`) with `0.06em` tracking fails crisp legibility on standard DPI screens |
| `.profile-xp-stats` (`v3_desktop_1440_cyan.png`) | `Outfit, ...` | `~10.5px` | — | — | Measured `width: 133px` causes **`ARCADE NOVICE • 0` / `/ 400 XP`** to split across 2 broken lines right before `LVL 1`! |
| Mobile `.shelf-header` (`v3_mobile_390_home.png`) | `Outfit, ...` | — | `700` | — | `🔥 TRENDING TOP` / `PICKS` wraps onto 2 awkward lines squeezed between the `HOT` badge and `<` `>` circular arrows! |

---

## 3. Specific Typographic & Spacing Failures Observed in Screenshots

### A. Display Font (`Outfit`) Hijacked `body` (`main.css:96-97` vs `main.css:118`)
Look at `main.css:96-97` vs `main.css:118`:
- `:root` defines `--font-display: 'Outfit', ...` and `--font-body: 'Inter', ...`.
- Yet line 118 sets `body { font-family: 'Outfit', 'Inter', ...; letter-spacing: 0.015em; }`!
- Because `--font-body` (`Inter`) is never applied to `body`, **paragraphs, descriptions, toast alerts, consent copy, sidebar stats, and card metadata all render in rounded geometric `Outfit`** — eliminating the contrast between punchy display headings (`Outfit`) and clean, neutral UI copy (`Inter`).

### B. All-Caps & Micro-Label Fatigue (`01-homepage-neon-cyan.png`, `v3_mobile_390_home.png`)
Count the all-caps micro-labels screaming simultaneously above the fold:
- Sidebar: `NEXORAPLAY`, `GAME CATEGORIES`, `ARCADE NOVICE • 0 / 400 XP`, `LVL 1`, `HIGH SCORES`, `DAILY QUESTS`, `RESET DATA`, `RECENT RECORDS & ACTIVITY`, `ARCADE STATS`, `GAMES`, `50 TITLES`, `PLAYTIME`, `0 MIN`, `INSTANT PLAY`, `READY`, `STATUS`.
- Header: `QUESTS`, `SHUFFLE`, `INSTALL`, `SYNTH OFF`, `US EN`.
- Main canvas: `★ FEATURED GAME`, `▶ PLAY NOW`, `OPEN QUESTS`, `🔥 TRENDING TOP PICKS`, `HOT`, `RACING`, `ACTION`, `ARCADE`, `PUZZLE`, `🔥 POPULAR & TRENDING GAMES`, `QUICK SEARCH`, `ALL GAMES`, `PLAY OFFLINE`.
Everything is shouting in `text-transform: uppercase` at `9.9px–12px` with wide letter-spacing (`0.06em–0.12em`), flattening visual scannability.

### C. Cramped & Broken Line Wraps (`v3_desktop_1440_cyan.png`, `v3_mobile_390_home.png`)
1. **Sidebar XP Wrap (`133px` container)**: `ARCADE NOVICE • 0` wraps mid-number so `/ 400 XP` sits orphaned on line 2 (`01-homepage-neon-cyan.png` & `v3_desktop_1440_cyan.png`).
2. **Mobile Shelf Header Collision (`v3_mobile_390_home.png`)**: At `390px` width, `🔥 TRENDING TOP PICKS` wraps to 2 lines (`🔥 TRENDING TOP` / `PICKS`) while `[HOT]` and two `34px` nav arrows sit on the right, making the shelf title look broken.
3. **100px Vertical Dead Gap on Mobile GamePlayer (`12-mobile-responsive-gameplayer.png`)**: `GamePlayer.js:464` sets inline `flex: 1 1 220px;` on the title+rating wrapper inside `.control-bar`, which switches to `flex-direction: column` under `@media (max-width: 768px)` (`main.css:2884`). In column flex, `flex-basis: 220px` forces a **220px tall box**, creating a giant ~95px empty black gap between `AERO FLUTTER [ACTION]` and the ❤️/👍/👎 buttons!

### D. Card Dock Crowding (`v3_desktop_1440_cyan.png`)
Inside `160px`-wide cards (`Sunset Micro-Drift`, `Galactic Vanguard`), `.card-info-dock` overlays the bottom `~50px` (31% of a 1:1 square thumbnail!) with title (`14.08px`) + `9.92px` category pill + `11.2px` star rating, while the top-left carries a `32px` favorite star button — leaving the actual thumbnail art cramped and covered at both top and bottom.

---

## 4. Phase 2 Typography & Spacing Blueprint

1. **Fix Font Pairing**: Set `body { font-family: var(--font-body); letter-spacing: normal; }` (`Inter`) and apply `font-family: var(--font-display)` strictly to `h1, h2, h3, .brand-logo, .carousel-title, .section-title`.
2. **Eliminate Sub-10px Uppercase Micro-Slop**: Bump minimum UI label size to `11px–12px` (`0.6875rem–0.75rem`), drop `text-transform: uppercase` from repetitive badges/pills where Title Case reads faster, and enforce consistent `4px / 8px` grid spacing.
3. **Fix Broken Wraps & Mobile Flex-Basis**:
   - Give `.profile-xp-stats` clean 2-column alignment (`Arcade Novice` left, `0 / 400 XP` `white-space: nowrap` right, `LVL 1` pill above or cleanly aligned).
   - Keep mobile shelf headers single-line (`font-size: 0.95rem; white-space: nowrap;`) with compact `HOT` tag or clean `Trending` wording.
   - Replace `flex: 1 1 220px` on `GamePlayer.js:464` with CSS `.control-bar-header` (`flex: 1 1 auto; min-width: 0;`) so mobile `.control-bar` never expands vertically into a 95px dead void.


## Phase 2 Wave A Remediation & Verification Log

### Changes Implemented
- **`portal/styles/main.css`**:
  - Standardized `body` typography on `var(--font-body)` (`Inter`) and `h1, h2, h3, .brand-logo, .section-title, .carousel-title` on `var(--font-display)` (`Outfit`).
  - Removed the vertical glowing `::before` bar beside `.section-title` and bumped `.card-genre-pill` to readable `0.6875rem` (`11px`, `letter-spacing: 0.03em`).
  - Fixed sidebar profile card truncation/wrapping: moved `#profile-open-modal-btn` (`LVL N`) into `.profile-name-row` with `white-space: nowrap; flex-shrink: 0;` on `.profile-level-badge`, set `min-width: 0; font-size: 0.8rem;` on `.profile-username-input`, and stacked `.profile-xp-stats` cleanly (`flex-direction: column; align-items: flex-start; gap: 2px;`) for `.profile-rank-label` + `.profile-xp-text`.
  - Added `@media (max-width: 768px)` rule `.control-bar > div:first-child { flex: 0 0 auto !important; flex-basis: auto !important; }` as a responsive CSS safety net for mobile player headers.

### Verification Results (Post-Final-Edit)
- **Measured Browser Telemetry & Visual Inspection**:
  - `1440x900` (`v3_desktop_1440_cyan.png`): `.carousel-title` computed `Outfit` `36px` (`800` weight, `40.32px` line-height), `.carousel-desc` `Inter` `15.04px` (`23.312px` line-height), `.card-info-title` `14.08px`, `.card-genre-pill` `11px`, `.profile-xp-stats` height `35px` displaying full `"Arcade Novice"` + `"0 / 400 XP"` with zero truncation and single-line `LVL 1` pill.
- **Automated Suites**:
  - `node scripts/test-codebase.js` (`1117 / 1117`), `node tests/test-domain22-offline-vault.js`, `node tests/test-domain25-a11y.js` (`8 / 8`), `node tests/test-domain35-a11y-focus-live.js` (`4 / 4`), and `node tests/test-domain40-discovery-search.js` (`4 / 4`) all passed.
- **Follow-up Visual Audit Fix (`portal/components/Sidebar.js` & `portal/styles/main.css`)**: Gave `#profile-name-input` full width inside `.profile-name-row` (`text-overflow: ellipsis`) and moved `#profile-open-modal-btn` (`LVL N`) into `.profile-rank-row` alongside `.profile-rank-label` (`Arcade Novice`) so 15-character usernames never collide with the level badge; verified in `visual-audit-results/01-homepage-neon-cyan.png` and `08-gameplayer-viewport-running.png`.


---

## Wave F Forensic Audit: Multi-Theme Sub-Pages, Contrast & Heading Hierarchy

> **Inspected Surfaces (`read_file`)**: `wf_pre_hyperpop.png` (*Daylight Paper*), `wf_pre_synthwave.png` (*Twilight Plum*), `wf_pre_matrix.png` (*Forest Canopy*), `wf_pre_cat_daylight.png` (`/category/racing` in *Daylight Paper*), `wf_pre_favs.png` (`/favorites`), and `wf_pre_search_empty.png` (`/search?q=zzznomatch`), plus `portal/pages/Category.js`, `portal/pages/Favorites.js`, `portal/pages/Search.js`, `portal/pages/Home.js`, `portal/components/GameCard.js`, and `portal/styles/main.css`.

### Defects Found Before Code Edits
1. **Broken SVG `<path d>` Throwing Runtime Console Error on `/search` (`Search.js:46, 144`)**:
   - Missing `11.99 14 9.5` coordinates (`"... 14 7.01 14 9.5 14z"`) produces `console: Error: <path> attribute d: Expected number` whenever `/search` displays its empty state (`wf_pre_search_empty.png`).
2. **Missing Semantic `<h1>` & Dead-End Empty States on `/search`, `/favorites`, `/category` (`Search.js:59`, `Favorites.js:46,112`, `Category.js:40,49`)**:
   - `SearchView.render()` uses `<div class="section-title">` (`searchHasH1: false`), leaving `/search` without a page `<h1>`, and renders no recovery links (`Browse All Games` / category chips) when zero matches exist.
   - `FavoritesView.render()` uses an OS `⭐` emoji (`L47, L113`) and `"personal vault"` copy instead of a gold inline `<svg>` icon + `"Browse Games"` CTA link.
   - `CategoryView.render()` hardcodes `padding: 32px; margin-bottom: 40px` (`L49-50`), consuming excessive vertical height on `390x844` mobile, and lacks a recovery button when empty.
3. **Low-Contrast Category Pills in *Daylight Paper* (`wf_pre_cat_daylight.png`, `wf_pre_hyperpop.png`)**:
   - `GameCard.js:58-63` sets pastel foregrounds (`#fbbf24` Racing, `#34d399` Puzzle, `#f87171` Action, `#c084fc` Arcade) directly via inline style for dark glass docks. On *Daylight Paper*'s white dock (`#ffffff`), `#fbbf24` yellow on cream yields `< 2.2:1` contrast.

### Wave F Remediation & Verification Log (Post-Final-Edit)
- **Changed Files & Symbols**:
  - `portal/pages/Search.js` (`SearchView`, `_renderEmptyState()`): Fixed truncated empty-state SVG `<path d="M15.5 14h-.79l-.28-.27...11.99 14 9.5 14z">` eliminating `Error: <path> attribute d: Expected number`; promoted `.section-title` wrapper to `<h1 class="section-title" style="margin-top: 0;">` while preserving child `<span>` order; replaced uppercase empty heading with `<h2>No Games Found</h2>` and added `<a href="/" data-link class="btn-cyber">Browse All Games</a>`.
  - `portal/pages/Favorites.js` (`FavoritesView`, `_renderEmptyState()`): Replaced OS `⭐` emoji with inline gold star `<svg>`, refined heading/copy to `"Saved Collection"`, harmonized hero padding (`clamp(20px, 3vw, 28px)`), `var(--font-display)`, `btn-cyber-3d`, and added a `"Browse Games"` CTA when empty.
  - `portal/pages/Category.js` (`CategoryView`): Harmonized hero padding (`clamp(20px, 3vw, 28px); margin-bottom: 24px;`), `var(--font-display)` heading without forced uppercase, `btn-cyber-3d` pagination button, and `"Browse All Games"` empty-state CTA.
  - `portal/styles/main.css`: Bumped `.game-card-mobile .mobile-card-category` to `0.6875rem` (`padding: 2px 7px; border-radius: 4px;`) and added category-tinted high-contrast WCAG AA overrides for `body.theme-hyperpop .game-card[data-category="action|racing|puzzle|arcade"] .card-genre-pill` (`#991b1b`, `#92400e`, `#065f46`, `#5b21b6`).
- **Observed Verification Outputs (all run post-final-edit)**:
  - `node --check portal/pages/Category.js; node --check portal/pages/Favorites.js; node --check portal/pages/Search.js`: exit `0`.
  - `npm run build`: Vite built 54 modules in `2.53s` (`dist/assets/main.CXpTsTb4.css` `142.17 kB`, `dist/assets/main.ncST4bRZ.js` `127.80 kB`), `generate-seo.js` compiled sitemap, `robots.txt`, `/dist/games`, `sw.js`, and pre-rendered routes across all 8 locales (`400` game, `32` category, `64` tag, `40` legal, `8` homepages).
  - `node scripts/test-codebase.js`: **1118 / 1118 PASSED** (`0` failures).
  - `node tests/test-domain35-a11y-focus-live.js`: **4 / 4 suites PASSED**.
  - `node tests/test-domain39-cwv-bundle.js`: **3 / 3 checks PASSED**.
  - `node tests/test-domain40-discovery-search.js`: **4 / 4 checks PASSED**.
  - Playwright visual & DOM verification (`audit_wavef_themes_subpages.mjs`, post-final-edit): exit `0`, `errs: []`, `searchHasH1: true`, `ovfX: false`; visually inspected via `read_file` across `wf_pre_hyperpop.png` (*Daylight Paper*), `wf_pre_synthwave.png` (*Twilight Plum*), `wf_pre_matrix.png` (*Forest Canopy*), `wf_pre_cat_daylight.png` (`/category/racing`), `wf_pre_favs.png` (`/favorites`), and `wf_pre_search_empty.png` (`/search?q=zzznomatch`).
