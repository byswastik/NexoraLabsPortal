# BRUTAL 04: Hero Banner Composition, Dots Collision & Key Art Audit

**Phase 1 Forensic Critique (Zero Code Modifications)**  
**Inspected Screenshots:** `visual-audit-results/01-homepage-neon-cyan.png`, `visual-audit-results/02-theme-hyperpop-daylight.png`, `v3_hero_slide_0.png`, `v3_hero_slide_1.png`, `v3_hero_slide_2.png`, `v3_hero_slide_3.png`, `v3_mobile_390_home.png`  
**Inspected Code:** `portal/pages/Home.js` (`lines 68-97, 243-271, 437-450`), `portal/styles/main.css` (`lines 2342-2550, 2750-2761, 2871-2918, 6734-6737`)  
**Honest Hero Banner Score:** **2.9 / 10**

---

## 1. Executive Summary: Overlapping Dots, Double-Darkened Void & Stale Game Title

The homepage hero carousel (`.carousel-hero`, `Home.js:437-450`) is the single highest-visibility surface on NexoraPlay, yet live Chromium inspection across **all 4 slides** and **both desktop & mobile viewports** proves it is visually broken in four distinct ways:

1. **CSS Bug Pins `.carousel-dot-nav` to `left: 0px` (`x: 293`), Colliding With `PLAY NOW` (`DEF-BRUTAL-HERO-01`)**:
   - Look at `portal/styles/main.css:2493-2497`:
     ```css
     .carousel-dot-nav {
       position: absolute;
       bottom: 20px;
       inset-inline-end: 24px;
       right: auto;
     ```
   - Because `right: auto;` is declared **after** `inset-inline-end: 24px;`, in LTR layouts `right: auto` **overrides `inset-inline-end: 24px` back to `auto`**! With both `left` and `right` resolving to `auto`, Chromium computes `left: 0px; right: 1050px` (`metrics1440.dotNavStyle`).
   - **Desktop (`1440×900` & `1280×720`)**: The 4 dots sit pinned at the far bottom-left (`x: 293..357, y: 341..351`), jammed right against the left edge of `▶ PLAY NOW` (`x: 359, y: 307.6..352.6`).
   - **Mobile (`390×844`, `v3_mobile_390_home.png`)**: Because `.carousel-hero` shrinks to `160px` height (`main.css:6735`), `.carousel-dot-nav` (`x: 17..89, y: 240..252`) **literally overlaps on top of the bottom-left corner of the `▶ PLAY NOW` button!**

2. **55–65% Pitch-Black Empty Right Void Caused by Stacked Double Gradients (`main.css:2363-2423`)**:
   - `.carousel-slide::after` (`lines 2363-2375`) applies `linear-gradient(90deg, rgba(6,9,17,0.94) 0%, rgba(6,9,17,0.78) 48%, rgba(6,9,17,0.22) 100%)`.
   - **AND** `.carousel-gradient-overlay` (`Home.js:248`, `main.css:2417-2423`) stacks a **second** `linear-gradient(90deg, rgba(9,13,22,0.96) 0%, rgba(9,13,22,0.84) 46%, rgba(9,13,22,0.38) 75%, transparent 100%)` directly on top!
   - Combined with `.carousel-bg-image` (`background-size: cover; background-position: center right; opacity: 0.88`), the already-dark canvas screenshots turn into a **black void on the right half**:
     - **Slide 0 (`v3_hero_slide_0.png`)**: Three barely-visible faint magenta specks in a dark grid.
     - **Slide 1 (`v3_hero_slide_1.png` — `Prism Logic`)**: Virtually **100% solid `#060911` black** across the right 600px! Zero visible game art!
     - **Slide 2 (`v3_hero_slide_2.png` — `Quantum Flapper`)**: Two cropped glowing pipes floating in pure black space.
     - **Slide 3 (`v3_hero_slide_3.png` — `Beat Pulse`)**: Empty pitch-black slab with a single cyan line near the top-right edge!
   - On `02-theme-hyperpop-daylight.png`, the bright-white double gradient washes out the right half into muddy grey fog.

3. **Slide 2 Shows Outdated Pre-De-Slop Title (`Home.js:84-86`)**:
   - Slide 2 in `Home.js:85` still displays **`"Quantum Flapper"`**, even though `games-db.js` and the game itself were renamed to **`"Aero Flutter"`** (clearly visible in `12-mobile-responsive-gameplayer.png`). Clicking Slide 2 sends the user to a page titled `AERO FLUTTER`, breaking title continuity.

4. **Cramped Left-Arrow Overlap & Generic Pill Layout (`v3_hero_slide_0.png`..`3.png`)**:
   - The circular `<` prev arrow (`left: 16px`? wait: centered at `top: 50%`) sits right beside the description paragraph (`padding: 24px 66px` eats `132px` of horizontal room), while the right `>` arrow floats alone in a `600px`-wide black emptiness.
   - `★ FEATURED GAME` pill + white heading + 3-line prose + glowing pill CTA feels like a static Bootstrap jumbotron, not an inviting arcade showcase.

---

## 2. Empirical Measurements Across All 4 Slides & Viewports

| Metric | Desktop (`1440×900`) | Desktop (`1280×720`) | Mobile (`390×844`) |
| :--- | :---: | :---: | :---: |
| `.carousel-hero` size | `1116 × 260 px` | `~956 × 260 px` | `358 × 160 px` |
| `.carousel-dot-nav` computed `left` / `right` | `left: 0px`, `right: 1050px` (**broken**) | `left: 0px` (**broken**) | `x: 17..89, y: 240..252` (**overlaps CTA!**) |
| Visible Artwork Brightness (Slides 0–3) | Slide 1 (`laser-path-lg`) ~100% black void; Slides 0/2/3 >80% black | Same | Cropped dark blur behind text |
| Title Continuity (`Slide 2`) | `"Quantum Flapper"` != `"Aero Flutter"` | Same | Same |

---

## 3. Concrete Phase 2 Hero Overhaul Blueprint

1. **Fix `.carousel-dot-nav` Centering & Separation (`main.css:2493-2501`)**:
   - Remove the buggy `right: auto;` override after `inset-inline-end` and center the pager cleanly at the bottom (`left: 50%; transform: translateX(-50%); bottom: 14px;` with active pill bar `width: 22px; border-radius: 999px;`) — or place cleanly in a dedicated bottom-right control cluster paired with compact prev/next buttons, **never** colliding with `PLAY NOW` on mobile (`390px`) or desktop.
2. **Replace the 60% Black Void With Framed Split-Stage Key Art Composition (`Home.js` + `main.css`)**:
   - Remove the redundant `.carousel-slide::after` + `.carousel-gradient-overlay` double-darkening stack!
   - Instead of stretching low-contrast dark `*-lg.webp` thumbnails edge-to-edge under black ink, use a **split-composition showcase** (left: crisp title, 1-line hook, genre/2P chip, confident CTA; right: crisp framed showcase card / angled key-art stage with bespoke SVG/canvas vignette or bright un-darkened thumbnail preview with subtle edge feathering so every slide—especially `Prism Logic` and `Swarm Survivor`—visually pops with real game identity!).
   - Sync Slide 2 title in `Home.js:85` to **`Aero Flutter`** (or derive slide title/description directly from `GAMES_DATABASE` by `id` so metadata never drifts out of sync!).
3. **Mobile Hero (`390×844`) Cleanliness**:
   - Give mobile hero comfortable breathing room (`min-height: 184px; padding: 18px 18px 36px;`) so centered dots sit cleanly below `PLAY NOW` with zero overlap.


## Phase 2 Wave A Remediation & Verification Log

### Changes Implemented
- **`portal/styles/main.css`**:
  - Removed the `right: auto;` override inside `.carousel-dot-nav` so `inset-inline-end: 24px; bottom: 14px;` anchors dots cleanly to the bottom-right in LTR and bottom-left in RTL (`/ar/`).
  - Converted `.carousel-dot.active` to a clean `22px` pill indicator (`8px` inactive).
  - Removed the double dark gradient (`.carousel-slide::after`) + `.carousel-glow-line`, retaining a single `.carousel-gradient-overlay` scrim over subtle blurred backdrop art (`.carousel-bg-image`) and adding a crisp right-side framed preview `.carousel-showcase-stage` / `.carousel-showcase-img`.
  - Replaced the bottom `@media (max-width: 600px)` `.carousel-hero { height: 160px !important; }` clamp with `min-height: 196px !important; height: auto !important;` and `.carousel-content { padding: 18px 18px 42px !important; }` so dots sit cleanly below `PLAY NOW` on `390x844` mobile.
- **`portal/pages/Home.js`**:
  - Added `thumb` and `<div class="carousel-showcase-stage"><img class="carousel-showcase-img" ...></div>` markup to `.carousel-slide` templates, removed `.carousel-glow-line`, and updated Slide 2 (`quantum-flapper`) headline to `"Aero Flutter"`.

### Verification Results (Post-Final-Edit)
- **Visual Inspection (`read_file`) & Telemetry**:
  - Inspected `v3_hero_slide_0.png` (*Swarm Survivor: Overload*), `v3_hero_slide_1.png` (*Prism Logic: Light Router*), `v3_hero_slide_2.png` (*Aero Flutter*), `v3_hero_slide_3.png` (*Beat Pulse: Rhythm Surge*), `v3_desktop_1440_cyan.png`, and `v3_mobile_390_home.png`: verified crisp framed right-side preview artwork on all 4 desktop slides, zero black void, and zero dot/CTA overlap (`1440x900` dotNav `x=1313..1383` vs `playCta` `x=355..510.8`; `390x844` dotNav `x=275..349, y=239..249` cleanly below CTA).
- **Automated Suites**:
  - `node scripts/test-codebase.js` (`1117 / 1117`), `node tests/test-domain22-offline-vault.js`, `node tests/test-domain25-a11y.js` (`8 / 8`), `node tests/test-domain35-a11y-focus-live.js` (`4 / 4` including RTL `/ar/` non-overlapping carousel dots assertion), and `node tests/test-domain40-discovery-search.js` (`4 / 4`) all passed.
- **Follow-up Fix (`portal/pages/Home.js:253`)**: Changed `.carousel-showcase-img` from conditional `loading="${i === 0 ? 'eager' : 'lazy'}"` to `loading="eager"` because all 4 carousel slides occupy above-the-fold layout bounds on `1280x720`; verified with `npm run build` (`vite build && node scripts/generate-seo.js`) and `node tests/test-domain39-cwv-bundle.js` (`3 / 3` checks passed).
