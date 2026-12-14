# BRUTAL_11 — Board & Strategy: Tactile Materiality, Legibility & Spatial Craft

**Scope**: `neon-chess`, `grid-connect-4`, `territory-io`, `cyber-city-builder`  
**Audit Method**: Headless Chromium live captures at `1280x720` (`deviceScaleFactor: 2`, `2560x1440` backing store) for Start + Active frames (`capture_brutal_09_12.mjs`, zero runtime console/page errors), plus targeted source inspection of `games/active/<id>/index.html`.  
**Phase 1 Rule**: Critique only — zero code modifications applied.

---

## Executive Summary & Unsparing Scorecard

While `neon-chess` and `grid-connect-4` stand far above the arcade shooters in structural cleanliness, **every single title in this batch suffers from wasted desktop canvas margins, clashing UI layers, or broken theme promises**:

- **`territory-io` ("Hex Conquest")** has a **live HUD text collision (`ARENA RANKDOMAIN %`)** in the top-right leaderboard card (`:235-238`), renders **100% square blocks** despite being named *"Hex Conquest"*, and strands the player in 85% empty dark grid void.
- **`cyber-city-builder` ("Skyline Architect")** renders an overlapping/clipped `NEXT` badge directly across the corner border of the `PARK` tile card (`:80-86`, `:255`), relies on **raw OS color emojis (`🏙️🌿✨`, `🌳`, `🏡`, `🌊`)**, and renders the entire starter city as a **120px cluster occupying ~1.5% of a 98% empty dark screen**.
- **`grid-connect-4` ("Four in a Row")** crowds the hovering red preview checker straight against the bottom lip of the top HUD bar, lacks rack stand legs / vertical column dividers / table surface, and leaves ~60% of the frame pitch black.
- **`neon-chess` ("Zen Chess Masters")** paints flat solid `#f2e8dc` / `#825232` squares without real woodgrain materiality, clashes aesthetically by drawing a **neon `#00f3ff` cyan keyboard-cursor box** stuck on `e2` (`:1148-1153`), and strands captured pieces/move notation instead of using the huge empty side margins for tactile clock/captured-piece trays.

| Title (`id`) | Materiality & Art | Spatial Layout | UI / Typography Hygiene | Tactile Feedback | Overall | Primary Fatal Defect |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **Zen Chess Masters** (`neon-chess`) | **6 / 10** | **5 / 10** | **6 / 10** | **6 / 10** | **5.8 / 10** | Neon cyan `#00f3ff` cursor box stuck on `e2` (`:1150`); flat squares; unused wide side margins |
| **Four in a Row** (`grid-connect-4`) | **6 / 10** | **5 / 10** | **5 / 10** | **6 / 10** | **5.5 / 10** | Hover checker crowds top HUD bar; no rack legs/slot ribs/tabletop surface |
| **Hex Conquest** (`territory-io`) | **3 / 10** | **3 / 10** | **2 / 10** | **4 / 10** | **3.0 / 10** | `ARENA RANKDOMAIN %` text collision (`:235-238`); square grid contradicts "HEX" title |
| **Skyline Architect** (`cyber-city-builder`) | **3 / 10** | **2 / 10** | **2 / 10** | **4 / 10** | **2.8 / 10** | Clipped `NEXT` badge (`:80-86`); raw OS emojis; city shrinks to ~1.5% of empty dark screen |

---

## 1. `neon-chess` — "Zen Chess Masters" (`games/active/neon-chess/index.html`)

### Live Screenshot Evidence (`neon-chess_start.png`, `neon-chess_active.png`)
- **Initial Board & After `1. e4 Nf6`**: Crisp, legible vector chessmen and clean mahogany frame with gold inlay fillet and rank/file labels (`a-h`, `1-8`). However:
  1. **Stuck `#00f3ff` Neon Cyan Cursor Box on `e2`**: Both BEFORE any move (`neon-chess_start.png`) AND AFTER White plays `1. e4` and Black plays `...Nf6` (`neon-chess_active.png`), square `e2` displays a jarring electric `#00f3ff` cyan square outline! That cyber-cyan rectangle clashes against warm classical mahogany/birch and misleads mouse users into thinking `e2` is still selected.
  2. **Flat Solid Board Squares**: Despite the comment `Subtle natural wood grain texture overlay` (`:1128`), lines `1129-1130` only paint a single 2px darker strip along the very top edge of each square — visually reading as flat solid cream/brown blocks rather than rich walnut/birch woodgrain.
  3. **Wasted `55%` Horizontal Margins**: On `1280x720`, huge empty `#140d08` dark flanks sit idle on the left and right while move history is squeezed into a single bottom line (`MOVES: 1. e4 Nf6`) and captured trays have nowhere roomy to breathe.

### Exact Code Defects & Line Citations
- **`DEF-11-01` [HIGH — Always-On Neon Cyan Keyboard Cursor Highlight] (`games/active/neon-chess/index.html:1148-1153`)**: Renders `#00f3ff` unconditionally whenever `gameState === 'PLAYING'`, even when input came from mouse/touch rather than keyboard/gamepad navigation, and clashes directly with the warm Zen wood aesthetic.
- **`DEF-11-02` [MEDIUM — Pseudo-Woodgrain Reduced to 2px Top Line] (`:1124-1130`)**: A 2px horizontal line (`fillRect(sx, sy, cellSize, 2)`) fails to create birch/walnut grain; needs subtle procedural multi-strand grain lines cached in an offscreen board texture.
- **`DEF-11-03` [MEDIUM — Cramped Move Log & Unused Desktop Flanks] (`:1222-1240`)**: Desktop viewports should render side-by-side wooden captured-piece trays / turn indicator / algebraic move list instead of leaving >50% of the canvas empty `#140d08`.

---

## 2. `grid-connect-4` — "Four in a Row" (`games/active/grid-connect-4/index.html`)

### Live Screenshot Evidence (`grid-connect-4_start.png`, `grid-connect-4_active.png`)
- **Board & Play State**: The deep blue board with gold corner screws and glossy red/yellow beveled tokens has solid tactile potential, **except**:
  1. **Top HUD Crowds Hover Disc (`grid-connect-4_start.png` & `_active.png`)**: The hovering red preview checker (`hy = offsetY - cellSize * 0.54`, `:802`) touches/clips almost flush against the bottom shadow of the top `.hud-bar` (`Your Turn (Red)`), creating uncomfortable vertical tangent tension!
  2. **Floating Rack Without Support or Slot Separators**: The blue board floats in solid `#060a12` black void with no plastic side rails/feet holding it upright, no subtle vertical slot channels between columns, and no tabletop surface reflection underneath.

### Exact Code Defects & Line Citations
- **`DEF-11-04` [MEDIUM — HUD / Hover Checker Vertical Tangent Crowding] (`games/active/grid-connect-4/index.html:801-802`)**: `offsetY` leaves too little clearance beneath `.hud-bar` for `hy = offsetY - cellSize * 0.54` plus checker radius `cellSize * 0.38`.
- **`DEF-11-05` [MEDIUM — Missing Physical Frame Feet, Side Chutes & Table Surface] (`:823-878`)**: Board stops at a rounded rectangle without classic vertical stand legs, tabletop horizon/wood/felt base reflection, or subtle molded channel ridges between the 7 columns.

---

## 3. `territory-io` — "Hex Conquest" (`games/active/territory-io/index.html`)

### Live Screenshot Evidence (`territory-io_start.png`, `territory-io_active.png`)
- **Start Screen**: Standard dark modal over pitch-dark backdrop; zero arena attract preview.
- **Active Gameplay (`DOMAIN: 0.4%`, `KILLS: 0`)**:
  1. **BROKEN LEADERBOARD HEADER TEXT COLLISION (`ARENA RANKDOMAIN %`)**: In the top-right `.leaderboard-card`, `ARENA RANK` and `DOMAIN %` literally collide into one unreadable word **`ARENA RANKDOMAIN %`**! Look at `:88-89` (`min-width: 170px;`) + `:96` (`letter-spacing: 1.5px;`) + `:102-103` (`display: flex; justify-content: space-between;`) + `:235-238` (`<span>ARENA RANK</span><span>DOMAIN %</span>`): the fixed narrow `170px` card width with `1.5px` tracking exceeds `170px` so the two spans touch with `0px` gap!
  2. **Title vs Geometry Contradiction**: Named **`HEX CONQUEST`**, yet `drawTerritoryTiles()` (`:1260-1280`) and `drawPlayersAndCrowns()` (`:1320-1335`) draw **plain axis-aligned squares (`fillRect`)**! Zero hexagons anywhere!
  3. **Empty Dark Arena & Flat Ribbon**: 85% of the active viewport is empty `#0a0f1d` dark grid with an unshaded bright cyan line trail (`lineWidth = TILE_SIZE * 0.7`, `:1289`) and a plain square player avatar.

### Exact Code Defects & Line Citations
- **`DEF-11-06` [CRITICAL — Leaderboard Header Text Collision (`ARENA RANKDOMAIN %`)] (`games/active/territory-io/index.html:89, 96, 102-103, 235-238`)**: `min-width: 170px` with `letter-spacing: 1.5px` is too narrow for `ARENA RANK` + `DOMAIN %`, eliminating all flex space between them. Fix with `min-width: 215px; gap: 14px;` and tighter tracking (`0.08em`).
- **`DEF-11-07` [HIGH — Square Grid Contradicts "Hex Conquest" Identity] (`:1260-1335`)**: Replace plain `fillRect` squares with crisp axial/offset hex-grid tiles (or rename/style into tactile beveled tactical sectors with directional glow seams, territory pulsing edges, and animated hover-craft/rover player sprites instead of a 1px white-bordered square).
- **`DEF-11-08` [MEDIUM — Empty Start Modal Backdrop & Sparse Battlefield] (`:1240-1258`)**: Render subtle ambient terrain grid cells, contested neutral sector nodes, and directional edge glow so the arena doesn't feel like an empty void.

---

## 4. `cyber-city-builder` — "Skyline Architect" (`games/active/cyber-city-builder/index.html`)

### Live Screenshot Evidence (`cyber-city-builder_start.png`, `cyber-city-builder_active.png`)
- **Start Screen**: Relies heavily on **raw OS color emojis (`🏙️🌿✨`, `🏡`, `🏢`, `🌀`, `🌊`, `🚆`)**, immediately signaling low-craft AI template UI rather than custom vector iconography.
- **Active Gameplay (`TILES LEFT 39`, `SCORE 10`)**:
  1. **CLIPPED `NEXT` BADGE COLLISION (`cyber-city-builder_active.png` bottom dock)**: On `#currentTileCard`, the cyan circular `#cardNextBadge` (`width: 22px; height: 22px`, `:80-86`) is **too small for the 4-letter word `NEXT`**, causing `N` and `T` to spill outside the cyan circle across the card corner border!
  2. **OS Emoji Inside Game HUD Card**: `#cardIcon` (`:256`) renders a chunky OS tree emoji (`🌳`) inside a futuristic neon tile dock.
  3. **Microscopic Starter Island in 98% Black Void**: At spawn, 4 flat isometric tiles (`PARK`, `RESIDENTIAL`, `WATERWAY`, blank amber diamond) sit clustered in a **~120x120px patch (~1.5% of the `1280x720` screen)** surrounded by **98.5% completely empty `#050a14` black void**! Buildings inside tiles (`:1057-1128`) are ultra-simple primitives (3 green dots for a park, a 16x12 teal rectangle with two 3x3 yellow squares for residential, a flat wireframe rectangle for commercial, and an unplaced hover slot dashed outline).

### Exact Code Defects & Line Citations
- **`DEF-11-09` [CRITICAL — Clipped `NEXT` Badge & OS Emoji Icon Slop] (`games/active/cyber-city-builder/index.html:80-87, 255-256, 274-293`)**: `.tile-badge` is fixed `22x22px` `border-radius: 50%` so `NEXT` overflows its circular container; replace with a clean pill (`width: auto; padding: 2px 7px; border-radius: 9999px;`). Strip all OS emojis (`🏙️`, `🏡`, `🌳`, etc.) from modals and `#cardIcon`, replacing them with crisp inline SVG architectural icons.
- **`DEF-11-10` [CRITICAL — 98% Empty Void & Low-Detail Isometric Tiles] (`:990-1160`)**: Default `camZoom` / starter city footprint is far too zoomed out, and the background lacks an isometric ocean/land terrain grid, atmospheric clouds/skyline glow, extruded 3D isometric building roofs/windows/shadows, and road/canal connection blends.

---

## Phase 2 Wave A Remediation & Verification Log (`neon-chess`, `grid-connect-4`)

### Implemented Upgrades
1. **`games/active/neon-chess/index.html` (*Zen Chess Masters*)**:
   - Added cached sunlit study oak desk surface + multi-strand procedural birch (`#f3dfc1` -> `#e7cca4`) and walnut (`#bc8e67` -> `#9f7049`) woodgrain squares inside a beveled mahogany frame with brass corner pins (`getBoardBgCanvas`).
   - Eliminated the stuck `#00f3ff` cursor highlight (`showCursor` gated strictly to keyboard/gamepad input, hidden on pointer interaction, recolored to warm gold `#f5c542` / copper `#e76f51`).
   - Upgraded `drawVectorPiece` with ground contact shadow ellipses (removing hot-loop `shadowBlur`) and added smooth `140ms` ease-out cubic `moveAnim` piece sliding interpolation.
   - Replaced `'✜'` Unicode text in `drawCapturedTrays` with real scaled vector mini-pieces in dedicated desktop flanking trays (`CAPTURED BLACK`, `CAPTURED WHITE`).
   - Added `white-space: nowrap; flex-shrink: 0;` mobile HUD button rules (`@media (max-width: 480px)`) eliminating the 3-line squished `1P vs AI` pill on `390x844`, and layered a `bandpass`-filtered acoustic wood-clack transient over resonant lowpassed board thumps (`_playWoodTap`).
2. **`games/active/grid-connect-4/index.html` (*Four in a Row*)**:
   - Built a warm parlor slate & walnut tabletop horizon with physical rack stand legs/feet and molded vertical column channel dividers.
   - Fixed `getBoardMetrics()` HUD clearance (`topPad = isCompact ? 116 : 86`) so the hovering preview token cleanly clears `.hud-bar` on both `1280x720` and `390x844`.
   - Removed hot-loop `shadowBlur` on tokens and winning line (warm radiant gold `#fbbf24` win line), and layered a crisp `1450Hz` acrylic click transient on `playC4Sound('land')`.

### Observed Verification Outputs
- **`verify_wave_a_batcha.mjs` (Headless Chromium `1280x720` & `390x844`, `deviceScaleFactor: 2`)**:
  - `neon-chess`: `desktop` (`2560x1440` / `1280x720`), `mobile` (`780x1688` / `390x844`), `ovfX=false`, `errs=0`, `moves="1. e4 Nf6"`. Visually inspected `neon-chess_desktop_active.png` and `neon-chess_mobile_active.png`: oak desk grain, birch/walnut squares, side capture trays, zero cyan box, crisp single-line mobile buttons.
  - `grid-connect-4`: `desktop` (`2560x1440` / `1280x720`), `mobile` (`780x1688` / `390x844`), `ovfX=false`, `errs=0`, `c4Score="25"`. Visually inspected `grid-connect-4_desktop_active.png` and `grid-connect-4_mobile_active.png`: stand feet grounded on walnut table, vertical column dividers, clear gap below `.hud-bar`.
- **`node scripts/test-domain07-hidpi.js`**: `12 / 12 CHECKS PASSED (0 FAILED)`.
- **`node scripts/test-game-feel.js --strict`**: `375 / 375` checks passed (`50 / 50 S-Tier`).
- **`node scripts/test-games-qa.js`**: `601 / 601` checks passed (`0 FAILED`).
- **`node scripts/test-adversarial-challenger.js`**: `100 / 102` passed (all owned Batch A Wave A titles passed; 2 failures strictly in external `grapple-node` owned by another concurrent Wave A worker).


---

## Wave B Remediation & Verification Log (`territory-io`, `cyber-city-builder`)

- **Owner**: `prng-batchb` (`territory-io`, `cyber-city-builder` per `#124`, `#138`; sibling titles in this dossier belong to Wave A Batch A).
- **Changes Applied**:
  - **`games/active/territory-io/index.html` (*Hex Conquest*)**:
    - Fixed `ARENA RANKDOMAIN %` leaderboard header collision (`.leaderboard-card` `min-width: 226px` desktop / `166px` mobile, `.lb-header` `gap: 16px` / `10px`, `letter-spacing: 0.08em`, verified `lbGapPx: 51` desktop & `29` mobile), replaced OS emojis (`🌐⚔️⭐👑`) with inline vector SVGs.
    - Replaced `#050811` void & plain `fillRect` tiles with a cached sunlit cartographic parchment archipelago (`getMapCache()` + `releaseRenderCaches()`), interlocking true pointy-top hexagonal terrain lattice, coastal cerulean ocean surround, viewport-culled territory fills with internal hex mosaic seams and bold outer perimeter bevels, sculpted directional heraldic vanguard craft, live attract-mode orbit on Start, zero hot-loop `shadowBlur`, and filtered blade/drum foley (`getTioNoiseBuffer`).
  - **`games/active/cyber-city-builder/index.html` (*Skyline Architect*)**:
    - Fixed clipped circular `NEXT` badge (`tile-badge` widened into a `padding: 2px 8px; border-radius: 9999px` pill), purged all OS emojis (`🏙️🌿✨🌳🏡🏢🌀🌊🚆⚡🌆`) for inline architectural SVG badges, fixed mobile `#quest-panel` placement (`top: 56px`, 2-column grid cleanly beneath `#hud-dock`), and guarded modal/HUD pointer events.
    - Transformed the 1.5%-area starter cluster in `#020409` void into a sunlit morning coastal bay diorama (`getBackdropCache()` + `releaseRenderCaches()`), seeded a 7-tile lakeside starter district (`camZoom` `1.42` desktop / `1.12` mobile), added dashed buildable waterfront frontier slots, upgraded all 7 tile types to multi-part 3D isometric structures (cypress park fountain, terracotta gable homes, tiered glass skyscraper, canal footbridges, moving commuter rail shuttle, spinning turbine, copper power stacks), zero hot-loop `shadowBlur`, `cosmeticRand()`, `resetChallengeSeedIfPresent()`, and filtered `triangle` warning tone.
- **Verification (post-final-edit)**:
  - Automated suites: `node scripts/test-games-qa.js` (`601/601`), `node scripts/test-game-feel.js --strict` (`375/375`, `50/50 S-Tier`), `node scripts/test-domain07-hidpi.js` (`12/12`), `node scripts/test-adversarial-challenger.js` (`102/102`).
  - Live Chromium Playwright (`1280x720` desktop & `390x844` mobile, DPR 2) Start + Active PNGs visually inspected via `read_file`: `0` console/page errors, `scrollWidth === innerWidth` on all captures, `territory-io` (`lbGapPx: 51` desk / `29` mob), `cyber-city-builder` (`tilesLeft: 40 -> 39`, `score: "10"`, `badgeFits: true`).

---

## Wave D Forensic Critique (Pre-Overhaul Audit — `@ux-critic-b`)

**Scope**: `neon-chess`, `grid-connect-4`, `neon-snake`, `grid-claim` (`#176`).

### Exact Gaps Identified Before Wave D Implementation
1. **`games/active/neon-chess/index.html` (*Zen Chess Masters*)**:
   - **Shallow Acoustic Piece Tap (`DEF-11-11`) (`:277-315`)**: `_playWoodTap` drives only a single `340Hz -> 130Hz` triangle sweep plus a `1050Hz` burst; real Staunton birch-on-mahogany placement produces a crisp `1.6kHz` lacquer transient paired with dual damped modal wood resonances (`~190Hz` & `~410Hz`). Furthermore, `playChessSound('check')` and `'win'` (`:331-355`) lack `BiquadFilterNode` shaping.
   - **Single-Mode Repetition (`DEF-11-12`) (`:200-205`, `:1766-1772`)**: Players only have `1P vs AI` or `2P LOCAL` full games from the starting rank — no timed tactical puzzle sprint to test forks, back-rank mates, or skewers.
2. **`games/active/grid-connect-4/index.html` (*Horizon Four*)**:
   - **Single-Impulse Disc Land & Raw Waveforms (`DEF-11-13`) (`:223-299`)**: `playC4Sound('land')` plays a single impulse without the characteristic secondary micro-rebound clack (`~45ms` settle bounce) of weighted parlor chips; `'drop'` is an unfiltered sine sweep and `'loss'` uses an unfiltered `sawtooth` (`:290`).
   - **No Championship Match Structure (`DEF-11-14`) (`:156-160`, `:1090-1156`)**: Every drop-in match ends after 1 board with no Best-of-3 series tension or championship victory progression.
3. **`games/active/neon-snake/index.html` (*Garden Serpent*)**:
   - **Zero Environmental Escalation or Rival Threat (`DEF-11-15`) (`:686-748`, `:880-953`)**: After eating orchard fruit, the garden stays static indefinitely — no timed golden blossom gates for risk/reward routing, no bramble hazards emerging once the serpent grows past length `36` (`+12` growth), and no rival garden viper competing for fruit.
   - **Static Audio Spectrum (`DEF-11-16`) (`:332-340`)**: `playSound('eat')` uses a fixed 10-step scale without harmonic bloom layers or blossom-gate arpeggio feedback.
4. **`games/active/grid-claim/index.html` (*Laser Slicer* / *Mosaic Territory*)**:
   - **Perimeter Camping Safe Zone & Monomorphic Sparks (`DEF-11-17`) (`:534-547`, `:766-795`)**: All `sparks` bounce exclusively inside unclaimed rectangles, allowing risk-free perimeter camping, and every sentinel shares identical linear bounce physics.
   - **Unscaled Seal Reward (`DEF-11-18`) (`:284-288`, `:840-857`)**: `resolveSlice` awards flat formula points and plays the identical C-E-G triad whether a slice claims `1%` or a risky `>= 10%` cut across multiple sparks.

### Wave D Implemented Upgrades & Post-Final-Edit Verification (`@ux-critic-b`)
- **`games/active/neon-chess/index.html` (*Zen Chess Masters*)**:
  - Upgraded `_playWoodTap` with multi-layer Staunton wood foley (`bandpass` `1.62kHz` lacquer transient + dual damped `190Hz` & `410Hz` modal body oscillators through `lowpass`) and added `lowpass` shaping to `'check'`/`'win'` chimes.
  - Added `#puzzleBtn` (**2m Tactics** mode) with 5 curated Mate-in-1 tactical positions (`CHESS_PUZZLES`), live `2:00` countdown clock, `+250 TACTIC SOLVED!` bonus, and automatic puzzle progression alongside `1P vs AI` and `2P LOCAL`.
- **`games/active/grid-connect-4/index.html` (*Horizon Four*)**:
  - Upgraded `playC4Sound('land')` with a **dual-bounce weighted disc clack** (primary `1450Hz` snap + `48ms` settle bounce at `0.42x`), bandpass/lowpass `'drop'`, and lowpass-warm `'loss'`.
  - Added `#seriesBtn` (**Best of 1** / **Best of 3** Championship toggle) tracking round wins, modal progression (`NEXT ROUND`), and `+1,000 CHAMPIONSHIP!` bonus.
- **`games/active/neon-snake/index.html` (*Garden Serpent*)**:
  - Added copper-amber **Rival Garden Viper AI** (`rivalSnake` chasing fruit + `+150 VIPER CUTOFF!` outmaneuver reward), **Timed Golden Blossom Gates** (`blossomGate` awarding `+180 BLOSSOM GATE!` + streak boost), **Rose-Bramble Hazards** (`brambles` emerging after length `>= 36`), and `'blossom'` pentatonic arpeggio + fifth-bloom marimba layers.
- **`games/active/grid-claim/index.html` (*Mosaic Territory*)**:
  - Added **Perimeter Wall-Nibbler Spark** (`kind: 'nibbler'` patrolling the gilt rim clockwise with safe `1.6s` spawn grace, excluded from interior `resolveSlice` containment checks), **Magnet Pulse Sentinel** (`kind: 'pulse'` emitting violet pulse rings + periodic speed surges), `>= 10%` **2x Mega-Slice** bonus, and ascending stained-glass chime scale (`playSealChime`).
- **Observed Verification Outputs (post-final-edit)**:
  - `node scripts/test-codebase.js`: **1117 / 1117 PASSED** (`0` failures)
  - `node scripts/test-games-qa.js`: **601 / 601 PASSED** (`0` failures)
  - `node scripts/test-game-feel.js --strict`: **375 / 375 PASSED** (`50 / 50 S-Tier`)
  - `node scripts/test-domain07-hidpi.js`: **12 / 12 PASSED** (`0` failures)
  - `node tests/test-domain34-audio-dsp.js`: **8 / 8 PASSED** (`0` failures)
  - `node scripts/test-adversarial-challenger.js`: **102 / 102 PASSED** (`0` failures)
  - `verify_wave_d.mjs` (Headless Chromium `1280x720` & `390x844` DPR 2, inspected via `read_file` on `wave_d_desktop_sheet.png` & `wave_d_mobile_sheet.png`): **8 / 8 PASSED**, `0` console/page errors, `scrollW === innerW` on all captures (`1280` desktop, `390` mobile).
