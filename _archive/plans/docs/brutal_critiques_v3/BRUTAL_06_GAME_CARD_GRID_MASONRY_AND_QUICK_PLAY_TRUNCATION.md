# BRUTAL CRITIQUE 06: Game Card Grid Masonry, Badge Clutter & Quick Play Truncation

**Scope**: `portal/components/GameCard.js`, `portal/pages/Home.js`, `portal/pages/GamePlayer.js`, `portal/styles/main.css`  
**Visual Evidence**: `visual-audit-results/01b-games-catalog-masonry.png`, `visual-audit-results/08-gameplayer-viewport-running.png`, and scratch Playwright capture `live_card_hover_hero.png` (`1440x900`).  
**Verdict**: **3.5 / 10** — The masonry grid suffers from severe overlay collision: bottom metadata docks slice across start-screen buttons inside thumbnails, top-left favorite stars decapitate thumbnail titles, and the GamePlayer `QUICK PLAY` side-rail truncates almost every multi-word game title to `...`.

---

## 1. Scorecard (Uninflated)

| Dimension | Score | Brutal Summary |
| :--- | :---: | :--- |
| `QUICK PLAY` Side-Rail Legibility | **2 / 10** | `134×110px` 2-column micro-tiles leave `106px` for titles; 4/4 titles clip (`Zen Chess Ma...`, `Sunset Micro-...`). |
| Card Overlay & Badge Restraint | **3 / 10** | Top-left star + top-right neon pill + bottom gradient dock cover ~55% of `1x1` cards and slice thumbnail UI. |
| Masonry Sizing & Content Fit | **4 / 10** | `2x2` flagship cards duplicate category tags twice (`RACING` pill + `RACING` tag) and magnify low-res start menus. |
| Hover Feedback & Visual Variety | **4 / 10** | Every card runs the exact same cyan/magenta wireframe doodle over the thumbnail + same centered `▶ PLAY` pill. |
| **Overall** | **3.3 / 10** | Cards fight their own thumbnails instead of framing clean artwork. |

---

## 2. Defect-by-Defect Forensic Roast

### DEF-B06-01 — `QUICK PLAY` Side-Rail Truncates Every Normal Game Title
- **Where**: `portal/pages/GamePlayer.js:296-302, 529-538`, `portal/styles/main.css:5546-5589, 1444-1454`.
- **Math & Empirical Proof**:
  - `.player-stage-grid` allocates `280px` to `.player-side-rail` (`main.css:5549`).
  - `.player-side-rail-grid` forces `grid-template-columns: repeat(2, 1fr); grid-auto-rows: 110px; gap: 12px;` (`main.css:5585-5588`).
  - Each card is `(280 - 12) / 2 = 134px` wide and `110px` tall.
  - Inside `.card-info-dock` (`padding: 8px 12px`, `main.css:1407`), `.card-info-title` (`font-size: 0.88rem`, `white-space: nowrap; overflow: hidden; text-overflow: ellipsis`, `main.css:1446-1452`) gets only **`106px`** of horizontal space (`clientWidth: 106` verified via Playwright).
  - Look at `visual-audit-results/08-gameplayer-viewport-running.png` (on `/game/cyber-runner`) and `11-gameplayer-leaderboard-and-tips.png`: **all 4 out of 4** `QUICK PLAY` cards are truncated:
    - `Zen Chess Ma...` (`Zen Chess Masters`)
    - `Sunset Micro-...` (`Sunset Micro-Drift`)
    - `Slingshot Ric...` (`Slingshot Ricochet`)
    - `Geometry Sur...` (`Geometry Surge`)
  - Meanwhile, on a `134×110px` card, the bottom `.card-info-dock` (~`46px` tall), top-left `32×32px` favorite star, and top-right `2-PLAYER` pill leave less than `30px` of unobstructed artwork in the middle of the tile.

### DEF-B06-02 — Top-Left Star Button & Neon Badge Clutter Decapitating Artwork
- **Where**: `portal/components/GameCard.js:71-80, 136-146`, `portal/styles/main.css:824-877, 920-943, 2864-2869`.
- **Visual proof** (`01-homepage-neon-cyan.png`, `01b-games-catalog-masonry.png`, `live_card_hover_hero.png`):
  - The favorite button (`.quick-action-fav`) is permanently pinned at `top: 10px; left: 10px; z-index: 20` (`32×32px` on desktop, inflated to **`44×44px`** at `<=768px` via `main.css:2864-2869`!). Because it is always visible instead of hover/focus-revealed or docked cleanly in the footer, it physically overlaps the top-left corner of every thumbnail:
    - `COSMIC SWARM` becomes **`[★] OSMIC SWARM`** (`01-homepage-neon-cyan.png` & `01b-games-catalog-masonry.png`).
    - `GALAXY DASH` becomes **`[★] LAXY DASH`** (`01-homepage-neon-cyan.png`).
    - `NEON DEFENSE` becomes **`[★] N DEFENSE`** (`live_card_hover_hero.png`).
  - Top-right badges (`.card-badge` at `top: 10px; right: 10px`) use saturated 2010s neon gradients (`#ffe600 -> #ff8800` for `FLAGSHIP`, `#ff0077 -> #7928ca` for `2-PLAYER`, `#ff0055 -> #ff6600` for `HOT`, `box-shadow: 0 0 18px ...`). Combined with the star button on `1x1` cards (~`190×172px`), the top bar of the card feels like a cluttered mobile ad banner.

### DEF-B06-03 — Bottom Metadata Dock Gradient Slicing Inner Thumbnail UI + Redundant `2x2` Tags
- **Where**: `portal/components/GameCard.js:118-132`, `portal/styles/main.css:1400-1420, 1523-1547`.
- **Visual proof** (`01b-games-catalog-masonry.png` & `live_card_hover_hero.png`):
  - `.card-info-dock` is `position: absolute; bottom: 0` over the thumbnail (`background: linear-gradient(180deg, rgba(8,12,22,0.72) 0%, rgba(3,5,10,0.98) 100%)`).
  - Because `grid-auto-rows: 172px` (`main.css:650`) gives `1x1` cards only `172px` total height and the dock occupies `~54px` (`31%` of the card!), and on `2x2` flagship cards (`~360px` tall) the dock swells to `~96px` (adding `by NexoraPlay` + `.card-info-tags`), it directly slices through key visual elements of the thumbnails:
    - On `#1` flagship `Touge Legends 3D` (`01b-games-catalog-masonry.png`), the dock cuts straight across the middle of the bright cyan `START ENGINE` and orange `GARAGE TUNING` buttons!
    - On `Galaxy Dash` (`01-homepage-neon-cyan.png`), it slices across `LAUNCH FIGHTER` / `SHIP HANGAR`.
    - On `Wave Glider` (`01b-games-catalog-masonry.png`), it turns the bottom `▼ DIVE` / `▲ JUMP` buttons into unreadable dark smudges.
  - **Duplicate taxonomy clutter on `2x2` cards**: Look at `Touge Legends 3D` and `Sunset Micro-Drift` in `01b-games-catalog-masonry.png`—both render a `RACING` category pill *and* right beneath it a `RACING` tag chip (`GameCard.js:123-131`), literally printing `RACING` twice on the same card!

### DEF-B06-04 — Card-Hover Visual Monotony & Canvas Collision
- **Where**: `portal/components/GameCard.js:187-750`, `portal/styles/main.css:763-821, 1495-1521`.
- **Visual proof** (`live_card_hover_hero.png`):
  - Every card in the 50-game catalog shares the exact same hover choreography: `transform: scale(1.04) translateY(-8px)`, cyan border glow, badge tilt `scale(1.15) rotate(-3deg)`, a bright cyan `▶ PLAY` pill centered at `top: 40%`, and `FlyweightHoverController` painting thin `#00f3ff` / `#ff007a` vector wireframe doodles directly on top of the static `<img>`.
  - In `live_card_hover_hero.png`, hovering `Touge Legends 3D` slaps a `▶ PLAY` pill directly over the words `"through sharp curves"` and draws cyan wireframe road triangles right on top of the `NEON DRIFT 3D` modal text and `GARAGE TUNING` button—pure visual chaos.
  - Furthermore, `FlyweightHoverController.determineMode()` (`GameCard.js:245-268`) funnels unrelated games into generic fallback modes (e.g., `drawArcadeMode` or default radar reticle) with identical `#00f3ff` / `#ff007a` colors, ignoring the portal's 7 themes and each game's actual visual palette.

---

## 3. Concrete Overhaul Directives for Phase 2

1. **Fix `QUICK PLAY` side-rail layout (`GamePlayer.js` & `main.css:5549, 5584-5589`)**: Either switch `.player-side-rail-grid` to a clean **1-column horizontal compact card list** (thumbnail left `72×54px`, full untruncated 2-line title + category right, zero overlay badges) OR widen the rail (`300-320px`) with taller `150px` cards and move metadata into a non-overlapping below-image footer strip.
2. **Stop putting `.card-info-dock` ON TOP of the thumbnail**: Use a clean **split card frame** (`media` container with `aspect-ratio: 16/10` or `4/3` on top + solid/frosted metadata footer below it) so artwork is **100% unobstructed** at the bottom edge while staying permanently visible per GEMINI.md Invariant 10.
3. **De-clutter badges & favorite button**: Move `.quick-action-fav` into the metadata footer row (or reveal on hover/focus while keeping a subtle outline icon in the footer) so it NEVER covers thumbnail corners; tone down neon `FLAGSHIP`/`2-PLAYER` pills into sleek translucent chips; stop duplicating `category` inside `.card-info-tags`.
4. **Replace noisy hover wireframe overlays**: Disable `FlyweightHoverController` text/line overlap on cards (or restrict it to clean, unobstructed artwork cards with subtle ambient motion/parallax zoom + clean `PLAY` CTA) instead of scribbling cyan/magenta lines over thumbnail typography.

---

## 4. Phase 2 Wave A Remediation & Verification Log

- **`portal/pages/GamePlayer.js` (`Quick Play` Side-Rail)**: Replaced cramped `134×110px` 2-column grid cards inside `.player-side-rail-grid` with clean horizontal `.quick-play-card` rows (`84×63px` unobstructed 4:3 thumbnail + 2-line title + category + star rating). Measured in Playwright (`1440×900` on `/game/cyber-runner`, visually verified in `after_desktop_gameplayer.png`): **4 / 4** titles (`Zen Chess Masters`, `Sunset Micro-Drift`, `Slingshot Ricochet`, `Geometry Surge`) render completely untruncated (`scrollH: 17 === clientH: 17`).
- **`portal/components/GameCard.js` (Split-Frame Dock, Star/Badge & Hover)**:
  - Converted `.card-thumbnail-wrapper` to a clean flex split frame (`card-media-box` above, `position: relative` `.card-info-dock` below) so thumbnail artwork (`START ENGINE`, `GARAGE TUNING`, etc.) is 100% unobstructed while keeping permanent metadata visible (`GEMINI.md` Invariant 10).
  - Moved `button.quick-action-fav` (kept as sibling of `a.game-card-link` per `test-domain25-a11y.js`) to top-right (`top: 8px; right: 8px;`) and compact translucent `.card-badge` (`FEATURED`, `2P`, `HOT`, `NEW`) to top-left (`top: 8px; left: 8px;`), stopping top-left star clipping (`OSMIC SWARM`, `LAXY DASH`).
  - Filtered redundant category-matching tags on `2x2` cards (`Touge Legends 3D` no longer prints `RACING` twice).
  - Replaced `FlyweightHoverController.renderFrame()` wireframe vector scribbles with subtle cursor-reactive ambient glow & particles (visually verified in `after_home_masonry_hover.png`).
- **Verification**: `node --check`, `test-domain25-a11y.js` (`8/8` passed), `test-domain35-a11y-focus-live.js` (`4/4` passed), plus Playwright visual inspection of `after_home_masonry_hover.png` and `after_desktop_gameplayer.png`.



---

## 5. Wave F Multi-Theme Card & Sub-Page Audit

- **Inspected Captures**: `wf_pre_hyperpop.png` (*Daylight Paper*), `wf_pre_synthwave.png` (*Twilight Plum*), `wf_pre_matrix.png` (*Forest Canopy*), `wf_pre_cat_daylight.png` (`/category/racing`), `wf_pre_favs.png` (`/favorites`), `wf_pre_search_empty.png` (`/search?q=zzznomatch`).
- **Findings**:
  1. Split-frame `.card-media-box` + below-image `.card-info-dock` holds cleanly across *Daylight Paper*, *Twilight Plum*, *Forest Canopy*, and `/category/racing` with zero thumbnail cropping or overflow (`ovfX: false`).
  2. In *Daylight Paper* (`body.theme-hyperpop`), inline category-pill colors (`#fbbf24`, `#34d399`, `#f87171`, `#c084fc` on light translucent washes) fall below `4.5:1` AA contrast on `.card-genre-pill` and `.mobile-card-category`; requires `body.theme-hyperpop [data-category]` dark-ink overrides (`#b45309`, `#047857`, `#b91c1c`, `#6d28d9`) in `portal/styles/main.css`.
  3. Sub-page hero cards & empty states (`Category.js`, `Favorites.js`, `Search.js`) need responsive `clamp()` spacing, valid `<path>` search SVG (`Search.js:46,144`), semantic `<h1>` on `/search`, and crisp browse-all recovery CTAs.

### Wave F Remediation & Verification Log (Post-Final-Edit)
- **CSS & Sub-Page Fixes**:
  - Added dark-ink category-tinted overrides (`#991b1b` Action, `#92400e` Racing, `#065f46` Puzzle, `#5b21b6` Arcade) on light tinted fills for `body.theme-hyperpop .game-card[data-category="..."] .card-genre-pill` in `portal/styles/main.css`, and raised `.game-card-mobile .mobile-card-category` to `0.6875rem` (`padding: 2px 7px; border-radius: 4px;`).
  - Updated `portal/pages/Search.js` (`_renderEmptyState()`, valid `<path>` SVG, semantic `<h1>`), `portal/pages/Favorites.js` (`_renderEmptyState()`, gold `<svg>` star, `clamp()` spacing, `btn-cyber-3d`, `"Browse Games"` link), and `portal/pages/Category.js` (`clamp()` hero spacing, `var(--font-display)`, `btn-cyber-3d`, `"Browse All Games"` fallback).
- **Post-Final-Edit Verification**:
  - `node --check portal/pages/Category.js; node --check portal/pages/Favorites.js; node --check portal/pages/Search.js`: exit `0`.
  - `npm run build` (`vite build && node scripts/generate-seo.js`): **PASSED** (`dist/` compiled in `2.53s`).
  - `node scripts/test-codebase.js`: **1118 / 1118 PASSED** (`0` failures).
  - `node tests/test-domain35-a11y-focus-live.js`: **4 / 4 PASSED**; `node tests/test-domain39-cwv-bundle.js`: **3 / 3 PASSED**; `node tests/test-domain40-discovery-search.js`: **4 / 4 PASSED**.
  - Playwright multi-theme & sub-page run (`audit_wavef_themes_subpages.mjs`) + `read_file` inspection across `wf_pre_hyperpop.png`, `wf_pre_synthwave.png`, `wf_pre_matrix.png`, `wf_pre_cat_daylight.png`, `wf_pre_favs.png`, `wf_pre_search_empty.png`: `errs: []`, `searchHasH1: true`, `ovfX: false`, category pills legible across all inspected themes.
