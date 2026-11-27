# BRUTAL 28: Master Visual & Gameplay Transformation Blueprint (Phase 2 Synthesis)

> **Audit Mode**: Phase 1 Master Synthesis Across Portal UI, Overlays, 50 Thumbnails & 50 Games — ZERO Code Edits  
> **Target Standard**: Genuine Poki.com / CrazyGames Craft — Warm Tactile Playfulness, Zero AI Cyberpunk Slop, Zero Broken States, Real-Time Visual Verification

---

## 1. North Star: Kill the "Tron Terminal" Cliché

NexoraPlay currently looks and reads like a **2022 AI-generated crypto/cyber-ops dashboard**: pitch-black `#090d16` voids, glowing `#00f3ff` hairline borders everywhere, `ARCADE STATS: PORTAL ONLINE`, `Rank Tier: Operative`, `43` blurred neon boxes, and 40+ dark-void vector games.

To reach genuine **Poki-caliber craft**, Phase 2 must replace generic cyberpunk boilerplate with **distinct material worlds, crisp spatial hierarchy, and tactile motion**:
- **Portal Shell**: Trade cluttered dark-glass hairlines and telemetry filler for clean, high-contrast arcade surfaces (rich deep slate `#121726` / crisp daylight `#f4f7fb` / warm twilight `#1a162b` — genuinely distinct palettes per theme, not 6 clones of `#090d16`), uncluttered header chrome, unclipped 16:9/4:3 game artwork, and zero overlapping toasts/drawers.
- **50 Thumbnails**: **0 cropped start menus, 0 `[object Object]` bugs, 0 dark black voids, 0 mismatched titles**—every thumbnail must depict bright, unmistakable, unobstructed mid-action artwork matching its game title.
- **50 Games**: Distinct thematic environments (sunlit botanical glass for `water-sort`, Scandinavian birch wood for `neon-chess`, emerald stadium turf with chalk lines for `pixel-gridiron`, tactile letterpress paper/wood for `word-block`, sunset asphalt/alpine touge for racing, rich parallax worlds for runners/platformers) with crisp physics, hit-stop, squash-stretch, and zero desktop touch-button pollution.

---

## 2. Prioritized Phase 2 Transformation Roadmap

### Pillar A — Portal Shell, Layout & Typography Fixes (`Header.js`, `Sidebar.js`, `Home.js`, `GamePlayer.js`, `main.css`)

1. **Unclutter the Top Header & Mobile Bar (`BRUTAL_03`, `BRUTAL_25`)**:
   - Move the 7 theme dots + `SYNTH` visualizer toggle out of the main bar into a clean **Appearance / Audio popover** (keeping `.theme-dot` and `#header-synth-btn` selectors intact in the DOM so existing tests/XP hooks work cleanly) — giving `#global-search-input` generous breathing room on desktop and shrinking mobile header height from 2 crowded rows (`101px`) to 1 crisp `56px` bar.
   - Remove redundant `>_` terminal button (`#header-cmd-palette-btn`) next to the search bar (the `/` hotkey & `Ctrl+K` badge inside Search/Filter already invoke Command Palette).
   - Remove `header-mystery-shuffle-btn` artificial `600ms` delay (`Header.js:285`) and award `MYSTERY_GAMBLER` cleanly on navigation rather than pre-navigation.
2. **Purge Sidebar Boilerplate & Fix XP / Language Sync (`BRUTAL_05`, `BRUTAL_25`)**:
   - Remove the fake admin `ARCADE STATS` telemetry box (`50 TITLES / PLAYTIME 0 MIN / INSTANT PLAY READY / Portal Online`, `Sidebar.js:193-215`) and empty `RECENT RECORDS & ACTIVITY` dead box (`Sidebar.js:183-191`) when zero records exist.
   - Fix `.profile-xp-stats` (`main.css:1809`) so `Level 1 • 0 / 400 XP` fits cleanly on **one** crisp line without `0 /` wrapping.
   - Fix `portal/main.js:636` (`nexora:route`) to re-render `Sidebar`, `Header`, `MobileNav`, and `Footer` whenever `i18n.getLocale()` changes during SPA navigation (fixing frozen English `"Dashboard"` on `/es`, `/ar`, etc.).
3. **Hero Composition & Zero Gradient Mud (`BRUTAL_04`, `BRUTAL_25`)**:
   - Fix `main.css:2496-2497` (`right: auto` overriding `inset-inline-end: 24px`) so `.carousel-dot-nav` sits cleanly in the bottom-end corner, **never overlapping `PLAY NOW`** on desktop or mobile.
   - Replace double-stacked dark gradients (`.carousel-slide::after` + `.carousel-gradient-overlay`) with one clean directional scrim so featured key art pops brightly (and fix Slide 2's stale `"Quantum Flapper"` title in `Home.js:85` -> `"Aero Flutter"`).
4. **Fix GamePlayer Mobile 100px Dead Gap, Quick Play Truncation & Desktop TouchHUD (`BRUTAL_06`, `BRUTAL_07`, `BRUTAL_25`)**:
   - Fix `GamePlayer.js:465` (`flex: 1 1 220px` -> `flex: 1 1 auto; min-width: 0;`) so mobile `.control-bar` has **0px** dead vertical gap (`12-mobile-responsive-gameplayer.png`).
   - Widen `.player-side-rail` / switch `QUICK PLAY` to horizontal media rows or `16:10` mini-cards (`line-clamp: 2`) so **0/4 Quick Play titles truncate** (`Zen Chess Masters`, `Sunset Micro-Drift`, `Slingshot Ricochet`, `Geometry Surge`).
   - Consolidate the 8-button two-row control bar + 5-pill shortcut footer into a crisp **1-row action bar** with clean SVG tooltips, hide `#ctrl-touch-btn` & in-game virtual touch buttons (`cyber-runner` `▼`/`▲`) on desktop `(hover: hover) and (pointer: fine)` pointers, and tone down the `#ff0055` Opera GX ad card (`AdContainer.js`).

---

### Pillar B — Overlays, Z-Index Hygiene & Copy Purge (`BRUTAL_26`, `BRUTAL_27`)

1. **Fix Z-Index & Mobile Toast Clearance (`main.css:2969, 3623-3631, 4931, 5158`)**:
   - Set `.toast-container` `z-index: 9500` (strictly *below* modals at `9999–100000`) and move mobile `.toast-container { bottom: calc(76px + var(--sab)); }` **after** the global `.toast-container` rule (so toasts NEVER overlap MobileNav or active modals), plus coalesce duplicate `Theme changed:` spam toasts (`replace` active theme toast instead of stacking 3).
2. **Fix Mobile Overlay Clipping & Overflow (`CommandPalette.js`, `DailyQuestsModal.js`, `Header.js`, `ShareCardModal.js`)**:
   - `CommandPalette`: On `<= 600px`, shrink `.cp-header input` `font-size: 0.95rem`, `min-width: 0` so `#cp-close` stays inside the modal (`0px` horizontal overflow!), wrap/scroll `.cp-categories` cleanly with fade edges, keep `Launch` `white-space: nowrap`, and hide keyboard-only `↑ ↓ Enter Esc` footer on coarse-pointer mobile.
   - `DailyQuestsModal` & `ProfileModal`: Give modals solid elevated surfaces (`rgba(15, 20, 34, 0.97)` instead of see-through `0.72` glass), add `white-space: nowrap` on `Claim +100 XP`, compact vertical spacing so mobile (`<= 768px`) fits cleanly below `90dvh`, and add subtle scroll fade when `scrollH > clientH`.
   - `Language Dropdown`: Widen `.header-lang-dropdown` from `170px` to `210px` with `white-space: nowrap` so `Português (Brasil)` + `PT-BR` fit on 1 line, and render crisp circular SVG/CSS country pills instead of plain ASCII `US SA JP`.
   - `ShareCardModal`: Remove `[ NEXORA ARCADE // LOCAL RUN ]`, `Rank Tier: Operative`, `NEXORAPLAY // INSTANT PLAY`, and `🎯` emoji -> replace with clean human arcade copy (`"Personal Best"`, `"Player Rank"`, `"NexoraPlay"`), pull real stored high score when `score === 0` if one exists, and fix mobile action button layout (`SHARE`, `SAVE PNG`, `CHALLENGE`).
3. **Purge Hollow Perks (`portal/utils/achievements.js:33, 39`)**:
   - Remove fabricated `"and unlock 8-Bit Audio"` and `"and unlock Golden Crown"` claims from `RANK_10` and `RANK_20` (replace with truthful milestone descriptions like `"Attain Player Rank Level 10"` / `"Score 10+ top finishes and reach Level 20"`).

---

### Pillar C — 50-Thumbnail Art Direction & Zero-Slop Game Overhaul (`BRUTAL_08`..`BRUTAL_24`)

1. **Fix `[object Object]` & Purge All Cropped Menu / Dark-Void Thumbnails (`public/thumbs/*.webp`)**:
   - Fix `hex-merge` node label serialization (`String(node.val)` instead of object interpolation causing `[object Object]`!).
   - Re-capture / paint bespoke high-contrast mid-action thumbnails for all menu-cropped, stale-titled (`neon-drift-3d` showing `NEON DRIFT 3D` instead of `Touge Legends 3D`, `cosmic-swarm`, `galaxy-dash`, `neon-chess`, `neon-pulse`), and dark-void (`pixel-gridiron`, `cyber-drift`, `grid-claim`, etc.) titles — with clean margins keeping the top-left `44px` favorite star zone and bottom `40px` dock zone unobstructed!
   - Replace `GameCard.js` `FlyweightHoverController`'s monochrome cyan/magenta vector slop (`activeWord: ['N','E','O','N']`) with genre-matched palette previews (birch wood for board games, emerald turf for sports, warm paper for word games).
2. **Enforce Distinct Genre Worlds & Real-Browser Visual Gate**:
   - Break the 42-game cyan/magenta dark-void monoculture across high-visibility flagship titles (`neon-chess`, `pixel-gridiron`, `water-sort`, `word-block`, `cyber-runner`, `neon-drift-3d`, `laser-path`, `draw-to-smash`).
   - Expand `scripts/visual-browser-audit.js` to capture and inspect **desktop + mobile overlays** (Language Dropdown, Command Palette, Daily Quests, Profile Modal, Share Card, Toast Stack, NextGameDrawer) alongside Home & GamePlayer, asserting `0px` horizontal overflow and `0` z-index modal/toast collisions before any future round signs off.
