# BRUTAL 17 — Merge, Stack & Block Puzzle Polish Audit

> **Scope**: Live Playwright Boot + Active Gameplay Screenshot Inspection (`1280x720`) + Source Forensic Audit  
> **Titles Audited (6)**: `hex-merge`, `hex-stack`, `neon-drops`, `neon-fusion`, `retro-blocks`, `shatter-crush`  
> **Verdict**: Mechanically playable, visually derivative. Every single title in this cohort hides behind the same near-black `#03060f–#0c1022` void, interchangeable `#00f3ff` glowing bevels, colliding floating popups, and zero tactile board atmosphere.

---

## Executive Cohort Scorecard (Uninflated `1–10`)

| Game ID | Portal Title | Start Screen Identity | Visual Craft & Board Feel | Physics, Cascades & Juice | HUD & Layout Clarity | Overall |
|---|---|---:|---:|---:|---:|---:|
| `hex-merge` | HexaMath 2048 | 3/10 | 4/10 | 3/10 | 5/10 | **3.8/10** |
| `hex-stack` | Hex Drop 7 | 3/10 | 4/10 | 4/10 | 3/10 | **3.5/10** |
| `neon-drops` | Orb Drop: Bubble Merge | 4/10 | 4/10 | 6/10 | 5/10 | **4.8/10** |
| `neon-fusion` | Orbital Radial Merge | 4/10 | 5/10 | 5/10 | 3/10 | **4.3/10** |
| `retro-blocks` | Master Blocks | 3/10 | 5/10 | 6/10 | 6/10 | **5.0/10** |
| `shatter-crush` | Shatter Crush | 3/10 | 4/10 | 5/10 | 3/10 | **3.8/10** |

---

## 1. `hex-merge` (HexaMath 2048) — `games/active/hex-merge/index.html`

### Visual & Screenshot Evidence (`start_hex-merge.png`, `active_hex-merge_1.png`)
- **Cookie-Cutter Start Screen**: Rounded dark-navy card (`rgba(...)`), `#00f3ff` glow border, cyan title `"HexaMath 2048"`, bullet list, cyan pill `PLAY`, centered over a dimmed empty hex grid showing only a `4` and a `2`.
- **Flat Vector Hexes & Desktop Touch Clutter**: In `active_hex-merge_1.png` (`1280x720` desktop), four flat `#38bdf8` cyan hexagons with bold black `4`s sit inside a thin `#0f172a` lattice while **6 low-contrast circular `Q / W / E / A / S / D` touch buttons** float permanently in the bottom-right corner even without touch input.
- **No Material Depth**: Tiles are flat single-fill polygons with zero inner bevel, zero ceramic/slate/mineral texture, and zero background atmosphere—over 65% of the 1280x720 frame is empty dark navy.

### Code & Gameplay Failures
1. **Vanishing Slide Illusion (`lines 795–806`)**:
   - Line `802` immediately overwrites `tiles = nextTiles;` before any animation frame runs, while line `795` drops merged source tiles (`if (!mergedKeysThisMove.has(...))`) on frame 0.
   - Result: Instead of two tiles physically sliding across hex rails and colliding into a fused tile, one tile **instantly teleports away** while the survivor pops in place.
2. **180ms Input Swallow Lock (`lines 707, 802, 806`)**:
   - `makeMove()` sets `isMoving = true` (`line 802`) and returns early (`if (isMoving) return;` at `line 707`) until a `180ms` `setTimeout` clears it (`line 806`). Fast keyboard swipers (`D -> W -> A`) drop inputs.
3. **White-Noise Screen Shake (`lines 1110–1112`)**:
   - Uses unsmoothed `(Math.random() - 0.5) * 2 * shakeMag` per frame instead of directional recoil along the swipe axis.

### Phase 2 Overhaul Spec
- Replace instant `tiles = nextTiles` swap with an explicit lerp tween list (`movingTiles[]`) drawing sliding ghost tiles into the merge target over 110ms while queuing up to 1 buffered next move.
- Upgrade hex tiles to tactile beveled gemstones/slate medallions with value-tiered surface sheen, hide `.touch-dpad` on `pointer: fine` devices, and add directional impulse shake matching the hex swipe vector.

---

## 2. `hex-stack` (Hex Drop 7) — `games/active/hex-stack/index.html`

### Visual & Screenshot Evidence (`start_hex-stack.png`, `active_hex-stack.png`)
- **Identical Start Modal Clone**: Visually indistinguishable from `hex-merge` (`#00f3ff` card border, cyan gradient `Hex Drop 7` title, identical cyan `PLAY` button).
- **Colliding Floating Banners (`active_hex-stack.png`)**: In the live active screenshot (after dropping 5 discs, `SCORE: 4000`), **`BOTTOM ROW SURGE!`** in bright yellow renders directly on top of the dashed cyan preview hex AND right above **`ROUND 2 UNLOCKED!`** in green, which overlaps the top `7` disc. The stacked strings are unreadable clutter.
- **Flat Drop Lanes**: Thin 1px vertical guide lines terminate in plain floating hexagons over an empty `#060914` void with zero tray frame or physical chute walls.

### Code & Gameplay Failures
1. **Bottom-Row Overflow Triggers BEFORE Cascade Match (`lines 634–642, 681–688`)**:
   - In `dropDisc()`, `if (dropsSinceLevelUp >= 6) { dropsSinceLevelUp = 0; pushBottomRow(); }` (`lines 635–637`) executes **before** `resolveMatches()` (`line 642`).
   - Inside `pushBottomRow()` (`lines 683–688`), if any column has `grid[c].length >= MAX_ROWS`, it immediately calls `triggerGameOver()`. Thus a legal 6th drop that would have cleared the board via a chain match unfairly kills the player first!
2. **Hex Disguise Over Rectangular Array Math (`lines 712–740`)**:
   - Tiles are drawn as hexagons, yet `resolveMatches()` uses square grid indexing (`c - 1, c + 1` at `r`, plus `c+1/r+1` and `c-1/r+1` in `lines 724–734`) rather than true odd-r / even-r hex coordinates, making diagonal chain counts visually unintuitive relative to staggered hex rows.
3. **Unclamped Banner Queue (`line 696`)**: Simultaneous `BOTTOM ROW SURGE!`, `ROUND X UNLOCKED!`, and `+300` popups share overlapping vertical coordinates near `ch * 0.35`.

### Phase 2 Overhaul Spec
- Move `pushBottomRow()` to run **after** `resolveMatches()` finishes its cascade chain, and only overflow if a column still exceeds `MAX_ROWS` post-clear.
- Build a physical frosted-metal chute frame around the 7 columns with per-column hover rails, fix banner queuing into a dedicated top-banner slot below the HUD, and align diagonal match rules to the exact rendered column geometry.

---

## 3. `neon-drops` (Orb Drop: Bubble Merge) — `games/active/neon-drops/index.html`

### Visual & Screenshot Evidence (`start_neon-drops.png`, `active_neon-drops.png`, `active_neon-drops_1.png`)
- **70% Dead Dark Space**: The play jar occupies only a narrow central rectangle (`~34%` of viewport width at `1280x720`) flanked by enormous empty dark navy void (`#171d33 -> #060814` radial).
- **Thin Plain Container**: The jar itself is a bare 2px grey rounded U-shape with a red dashed overflow line and two glossy circles inside. Despite having `scaleX`/`scaleY` squash-and-stretch (`lines 1337–1338, 1367–1368`) and shockwave rings (`line 1389`), the sterile jar gives no sense of an arcade cabinet or physics lab.
- **Lonely Desktop Floating Button**: Bottom-right pink `BURST 1 READY` circle hangs in empty void far from the central jar.

### Code & Gameplay Failures
1. **Control Lie on Both Start Screen AND `games-db.js` (`start_neon-drops.png`, `db_control_audit.json:346-361`)**:
   - The start screen explicitly tells desktop players: `Controls: [A/D] or [Left/Right] Aim • [SPACE/Down/Enter] Drop`.
   - `db_control_audit.json` confirmed `hasSpace: false` in `games/active/neon-drops/index.html` — pressing `Space` is NOT bound to drop!
2. **Weak Initial Aim/Drop Readability**: `probe_v2_results.json` (`lines 263–285`) recorded `inputPixelDiffPct: 0.33%`, `hudChanged: false` on a canvas drag-drop probe because unless you wait after releasing or release cleanly inside the narrow jar top, the aiming line subtly shifts without clear trajectory landing preview or drop cooldown telegraph.

### Phase 2 Overhaul Spec
- Actually bind `Space` / `ArrowDown` / `Enter` to drop the orb (or update UI & `games-db.js` to match truth—binding Space is strictly better).
- Replace the bare grey wireframe jar with an illustrated botanical/alchemical or translucent crystal containment vessel anchored by flanking visual evolution-tier chart (left) and combo/burst meter (right), eliminating the dead 70% dark margins.

---

## 4. `neon-fusion` (Orbital Radial Merge) — `games/active/neon-fusion/index.html`

### Visual & Screenshot Evidence (`start_neon-fusion.png`, `active_neon-fusion.png`, `active_neon-fusion_1.png`)
- **Overlapping Unreadable Popup Mess (`active_neon-fusion.png`, `active_neon-fusion_1.png`)**:
  - In `active_neon-fusion.png`, `+16` and `COMBO x2!` spawn at almost identical coordinates right over the settled `2`, `4`, `8` orbs and physically overlap into illegible green/gold mud!
  - In `active_neon-fusion_1.png`, `+8` and `COMBO x2!` collide again while the green shockwave ring washes out the numbers underneath.
- **Top HUD Clips the Launcher Ring**: At `1280x720`, the top full-width HUD bar (`SCORE / BEST / NEXT CORE`) physically overlaps the 12-o'clock top arc of the outer launcher circle (`launchRadius` in `lines 1137–1141`), partially clipping the launcher indicator at top-center!
- **Jargon Sub-badges (`start_neon-fusion.png`)**: Uses `"ORBITAL RADIAL PHYSICS"`, `"energy cores"`, `"cosmic 2048+ orbs"` (`CORE` jargon hit in `catalog_static.json`).

### Code & Gameplay Failures
1. **Unstacked Floating Text (`lines 1244–1254`)**: `floatingTexts` renders every popup at raw impact `(ft.x, ft.y)` with `900 18px` font and `shadowBlur: 10`, causing merge score + combo multiplier text spawned on the same frame to collide 100% of the time.
2. **Launcher Radius Ignores Top HUD Clearance**: The arena circle radius does not subtract the top HUD bar height (`~68px`) + bottom hint pill (`~42px`), causing the 12-o'clock launcher orb to slip under the HUD bar.

### Phase 2 Overhaul Spec
- Offset combo callouts (`COMBO xN!`) upward/outward or into a dedicated radial badge outside the gravity well, and stagger simultaneous `floatingTexts` vertically by `24px`.
- Compute `launchRadius = Math.min(width, height - topHudClearance - bottomHintClearance) * 0.43` and shift `centerY` down by `+14px` so the entire 360-degree ring sits cleanly in unobstructed space.

---

## 5. `retro-blocks` (Master Blocks) — `games/active/retro-blocks/index.html`

### Visual & Screenshot Evidence (`start_retro-blocks.png`, `active_retro-blocks.png`)
- **Identical Start Card Template**: `MASTER BLOCKS` sits inside the exact same cyan-bordered dark box over a dimmed canvas (`58.2%` non-zero pixels, mostly invisible behind heavy modal backdrop).
- **Clean Board, Sterile Void Flanking**: In `active_retro-blocks.png`, the 10x20 matrix, `HOLD [C]`, `NEXT` (3-piece preview), `COMBO / B2B / SPEED`, and ghost outline are crisp and readable (`diff: 5.25%`, `SCORE: 62`), **but** everything outside the central 480px cabinet floats in 60% pitch-black void with generic beveled squares and zero retro CRT / arcade cabinet / blueprint visual identity.

### Code & Gameplay Notes
- Strongest mechanical foundation in this group (7-bag, SRS kicks, hold queue, B2B/combo counters, working Space hard drop), **but** visually looks like a CSS wireframe dark-mode clone of `shatter-crush` and `hex-stack`.
- Missing tactile line-clear laser sweep / falling row-collapse anticipation and cabinet framing on desktop widescreen (`1280x720`).

### Phase 2 Overhaul Spec
- Give `retro-blocks` a genuine tactile identity—e.g. a brushed anodized-metal tabletop arcade console or backlit amber/ivory drafting grid with scanline bezel, mechanical piece-lock flash + row-shatter beam, and animated attract-mode falling pieces visible on the start screen.

---

## 6. `shatter-crush` (Shatter Crush) — `games/active/shatter-crush/index.html`

### Visual & Screenshot Evidence (`start_shatter-crush.png`, `active_shatter-crush.png`)
- **HUD Heart Icon Overlap Bug (`active_shatter-crush.png`)**:
  - Look at the top-right `.hud-card` (`Shields` + pause button): the CSS rotated diamond+pseudo-element hearts (`.life-heart` with `::before { left: -8px }` and `::after { top: -8px }` at `lines 81–103`) shift **up and left out of their box**, directly overlapping and obscuring the `SHIELDS` label text and touching the adjacent heart!
- **Generic Neon Brick Grid**: Bricks are plain flat solid rectangles (`cyan`, `purple`, `pink`, `gold`, `orange`, `green`) with thin bevels and literal `// TNT` white text stamped on red bricks (`active_shatter-crush.png`).
- **Stale Start Modal (`start_shatter-crush.png`)**: Exact same dark navy card, cyan-to-magenta `SHATTER CRUSH` gradient title, `"BRICK BREAKER EXTREME"`, cyan `LAUNCH GAME` button.

### Code & Gameplay Failures
1. **CSS Heart Geometry Leaks Outside Flex Bounds (`lines 81–103, 340–348`)**:
   - `.life-heart` (`16x16` rotated `45deg`) extends `8px` left and `8px` above its layout box without top/left margin compensation (`margin: 8px 4px 0 8px`), causing hearts to overlap both `.hud-label` (`"SHIELDS"`) and each other (`gap: 6px` is smaller than the `-8px` pseudo-element overhang!).
2. **Stiff Brick Break Feel**: While the paddle has thruster glow and squash/stretch (`lines 1697–1708`) and a dashed yellow aim vector (`lines 1752–1758`), bricks lack crack decals on multi-hit armor, directional splinter geometry, or distinct brick material silhouettes (glass, hazard crate, armored steel vs TNT).

### Phase 2 Overhaul Spec
- Replace CSS-rotated `.life-heart` pseudo-elements with clean inline `<svg>` shield/heart icons so they never collide with `"SHIELDS"` or overflow on mobile (`max-width: 520px`).
- Overhaul bricks into distinct materials (cracked glass, riveted hazard TNT crates with hazard stripes, metallic multi-hit plates) over a lit synth/arcade backplate instead of dead `#03060f` emptiness.

---

## Phase 2 Wave A Overhaul Log (Verified Fixes)

- **`games/active/hex-stack/index.html` (*Hex Stack*)**:
  - **P1 Gameplay Fix (`pendingBottomSurge`)**: Deferred `pushBottomRow()` surge evaluation until *after* chain reactions in `resolveMatches()` settle, preventing premature false Game Overs on a full column that would have immediately cleared.
  - **Banner Overlap Fix (`statusBanner`)**: Unified `"ROUND X UNLOCKED!"` and `"BOTTOM ROW SURGE!"` into a single non-overlapping status banner slot cleanly positioned above the tray.
  - **Visual & Tactile Overhaul**: Replaced dark void + generic neon rings with a warm amber & walnut honeycomb tray (`#2c1d13 -> #100906`) with beveled jewel hexes (faceted inner table + specular gloss sheen, zero `shadowBlur`), `<h1 class="modal-title">Hex Stack</h1>`, and marimba + octave crystal harmonic Web Audio foley.
- **Verification**: `node scripts/test-games-qa.js` (`601/601`), `node scripts/test-game-feel.js --strict` (`375/375`), `node scripts/test-domain07-hidpi.js` (`12/12`), `node scripts/test-adversarial-challenger.js` (`102/102`), plus Playwright Start + Active PNG inspection at `1280x720` and `390x844` (`0` errors, `0` overflow).

---

## Phase 2 Wave B Overhaul Log (Verified Fixes)

- **`games/active/hex-merge/index.html` (*HexaMath 2048*)**:
  - Fixed P0 `[object Object]` tile serialization guard (`Number(val)` + `String(val)` in `Tile` & `drawSingleMedallion`), replaced instant `tiles = nextTiles` teleport with sliding `ghostSlides` tweens (`110ms`), added 1-move input buffering (`queuedMoveDir`) instead of dropping fast swipes, and added directional shake recoil along the swipe axis.
  - Gated `#hex-dial` (`QWE/ASD`) strictly behind `@media (hover: none) and (pointer: coarse)`, added `<h1 class="modal-title">HexaMath 2048</h1>` (`>= 44px` buttons), purged `"SYNTHESIS"`/`"Quantum"`/`"Core"`/`"Pulse"` jargon, added margin-safe `computeLayout()`, and rebuilt the board as a warm walnut & travertine stone tray with faceted ceramic medallions and acoustic marimba Web Audio foley.
- **`games/active/neon-drops/index.html` (*Orb Drop: Bubble Merge*)**:
  - Preserved `bgCacheCanvas`, `ensureOrbSprites()`, and `releaseRenderCaches()` while transforming `buildBgCache()` into a twilight observatory crystal lab with brass pedestal, beveled jar brackets, and cached widescreen `"EVOLUTION TIERS"` + `"CONTAINMENT LAB"` side cards (eliminating 70% dark void at zero runtime cost).
  - Fixed modal-guarded `Space`/`ArrowDown`/`Enter` keyboard drops (`e.preventDefault()`), stacked `addFloatText`, `<h1 class="modal-title">Orb Drop: Bubble Merge</h1>`, and `>= 44px` `.btn-bubble` targets on mobile.
- **`games/active/neon-fusion/index.html` (*Orbital Radial Merge*)**:
  - Fixed `resize()` clearance (`topClear` + `botClear`) so the 12-o'clock astrolabe ring and launcher pod never clip under `#hud`, staggered `floatingTexts` (`+pts` / `COMBO xN!`) to eliminate text collisions, removed `backdrop-filter` / `shadowBlur` / `"Core"` jargon, put sole `<h1>` on `#startScreen`, and upgraded visuals to a twilight brass celestial orrery with visible start-screen rings.
- **`games/active/retro-blocks/index.html` (*Master Blocks*)**:
  - Preserved `<h1 class="arcade-title">MASTER BLOCKS</h1>` on `#start-modal`, added live attract-mode showcase blocks behind the start card, rebuilt the cabinet as a warm hardwood & anodized brass console (`ctx.shadowBlur` removed), gated `.mobile-controls` strictly to coarse-pointer touch with `>= 44px` `.touch-key` rows, and softened `square` audio waves to warm filtered `triangle`/marimba chiptune synthesis.
- **`games/active/shatter-crush/index.html` (*Shatter Crush*)**:
  - Replaced CSS rotated `.life-heart` pseudo-elements with inline `<svg>` shield hearts (fixing `"SHIELDS"` & adjacent-heart overlap on desktop and `390x844` mobile), promoted `#screenTitle` to `<h1>`, upgraded `.btn-crush` (`>= 44px`), scaled narrow-brick `'TNT'` chevrons/labels cleanly, and rendered faceted stained-glass gemstone bricks, riveted hazard crates, and a titanium-and-brass bumper paddle.
- **Verification (post-final-edit)**: All 5 owned titles passed every check in `node scripts/test-games-qa.js` (`599/601` catalog; 2 failures only in concurrent `cosmic-swarm`), `node scripts/test-game-feel.js --strict` (`5/5` owned at `7/7 S-TIER`), `node scripts/test-domain07-hidpi.js` (`11/12` catalog; 1 failure in concurrent `cosmic-swarm`), `node scripts/test-adversarial-challenger.js` (`100/102`; all 5 owned passed), plus `0`-error Playwright `1280x720` & `390x844` Start + Active screenshot inspections via `read_file`.

---

## Wave E Pre-Overhaul Forensic Audit (`hex-merge`, `hex-stack`, `neon-fusion`, `neon-drops`)

- **Owner**: `@game-critic-c` (Critique-First audit recorded prior to Wave E code edits).
- **Source & Mechanic Findings**:
  1. **`games/active/hex-merge/index.html` (*HexaMath 2048*)**:
     - `spawnRandomTile()` (`L675-686`) only drops flat `2` (`85%`) or `4` (`15%`) tiles, with **zero Combo Fever Meter** rewarding multi-merge turns and **zero Wildcard Prism Hex** (`makeMove()` `L784-825`) capable of bridging any adjacent value on contact when Fever peaks or every 12 merges.
     - `playSound('merge')` (`L364-384`) plays an invariant triad ignoring turn merge streaks rather than an ascending warm marimba chime scale, and `triggerGameOver()` (`L890`) still displays `"HIGHEST SYNTHESIS"`.
  2. **`games/active/hex-stack/index.html` (*Hex Stack*)**:
     - `generateNextDisc()` (`L571-577`) lacks a **Catalyst Nova Gem** capable of clearing matching-number rings and sparking bonus cascades, while near-full danger stacks (`>= MAX_ROWS - 2`) emit **zero escalating Danger Pressure warning chimes** (`playSound` at `L279-355`).
     - Residual audio/render lint: `playSound('over')` (`L340-344`) still uses an unfiltered `sawtooth`, and `drawFloatingTexts()` (`L1185-1186`) still triggers `ctx.shadowBlur = 8`.
  3. **`games/active/neon-fusion/index.html` (*Orbital Radial Merge*)**:
     - `mergeOrbs()` (`L908-923`) grants linear `comboStreak` points without a tiered **Chain Reaction Fever Multiplier (`2x / 3x / 5x`)** meter/badge, lacks a **Golden Nucleus Catalyst** orb that upgrades whichever orb it strikes, and `playSound('merge')` (`L249-278`) lacks a multi-voice harmonic crystal chord progression on chain fusions.
  4. **`games/active/neon-drops/index.html` (*Orb Drop: Bubble Merge*)**:
     - `triggerEMP()` (`L859-887`) only nudges equal-tier bubbles without a **Color-Clear Crystal Wave & Fever Bar** charging across consecutive/combo merges to crystallize and clear low-tier clutter, and `playMergeChime()` (`L354-406`) reserves rich harmonic chords solely for `tier >= 8`.
     - Strict preservation constraint: retain `bgCacheCanvas` (`L238, L981, L1145, L1354`), `ensureOrbSprites()` (`L1149, L1245`), and `releaseRenderCaches()` (`L247, L509, L1617, L1624`) untouched.

### Wave E Overhaul & Verification Log

- **Implemented Overhauls (Exclusive Wave E Files)**:
  1. **`games/active/hex-merge/index.html` (*HexaMath 2048*)**: Added **Combo Fever Meter** (`feverCharge`, `feverTurns`, `2X FEVER` HUD progress bar) + **Wildcard Prism Hex** (`val === 'wild'`, iridescent faceted `✦` medallion spawning every 12 merges or Fever surge that bridges any adjacent tile value) + ascending warm wooden marimba pentatonic chime scale (`MARIMBA_SCALE`) scaling with both tile value and turn combo, plus `"BEST TILE"` copy cleanup.
  2. **`games/active/hex-stack/index.html` (*Hex Stack*)**: Added **Catalyst Nova Gem** (`val === 'nova'`, `triggerCatalystNova()`, clearing all matching-number discs on the tray + cracking adjacent mysteries via unified `crackAdjacentMysteries()` and triggering bonus cascades), escalating **Danger Pressure** warning chimes & crimson pulsing rim at height `>= MAX_ROWS - 2`, warm lowpass-filtered triangle `'over'` audio, and zero-`shadowBlur` outlined floating popups.
  3. **`games/active/neon-fusion/index.html` (*Orbital Radial Merge*)**: Added tiered **Chain Reaction Fever Multiplier (`2x / 3x / 5x`)** HUD counter & popups (`getFeverMultiplier()`), **Golden Nucleus Catalyst** orb (`nextIsCatalyst`, `isCatalyst`, queuing every 10 launches or Fever `4` and upgrading any contacted settled orb +1 tier), and multi-voice harmonic crystal chord progression (`playSound('merge')`).
  4. **`games/active/neon-drops/index.html` (*Orb Drop: Bubble Merge*)**: Added **Color-Clear Crystal Wave & Fever Bar** (`#fever-bar-fill`, `feverMeter`, `triggerCrystalWave()` crystallizing abundant `tier <= 3` orbs on full meter for bonus points) and scaled glassy pentatonic bell + octave shimmer chords across `playMergeChime()`, strictly preserving `bgCacheCanvas`, `ensureOrbSprites()`, and `releaseRenderCaches()`.
- **Verification (Post-Final-Edit)**:
  - Automated suites: `test-codebase.js` (**1118 / 1118**), `test-games-qa.js` (**601 / 601**), `test-game-feel.js --strict` (**375 / 375**, **50 / 50 S-TIER**), `test-domain07-hidpi.js` (**12 / 12**), `tests/test-domain34-audio-dsp.js` (**8 / 8**), `test-adversarial-challenger.js` (**102 / 102**, **50 / 50** catalog games).
  - Live Chromium Playwright verification (`127.0.0.1:0`) at `1280x720`, `390x844`, and `356x199`: `0` console/page errors, `0` horizontal overflow (`scrollWidth === innerWidth`), all Start CTA buttons `>= 44px`, and all 12 active/mobile/embed PNG captures visually inspected via `read_file`.

---

## Wave F Pre-Overhaul Forensic Audit (`retro-blocks`, `cyber-rogue`)

- **Owner**: `@game-critic-c` (Critique-First audit recorded prior to Wave F code edits).
- **Source & Acoustic/Visual Findings**:
  1. **`games/active/retro-blocks/index.html` (*Master Blocks*)**:
     - Wave B previously swapped raw `'square'` waves for `'triangle'`/`'sine'`, leaving **zero raw `'square'` calls**, **but** `playSfx()` (`L639-748`) still routes every SFX oscillator directly `osc -> gain -> sfxGain` with **zero `BiquadFilter` shaping** and **zero tactile noise/wood transient**:
       - `lock` (`L693-702`) and `hard_drop` (`L675-684`) are single bare `triangle` pitch drops lacking crisp **walnut/resin lock-click transients** (`bandpass` noise click + damped body resonance).
       - `clear` (`L702-719`) and `tspin` (`L720-736`) lack filtered **ascending harmonic chord shimmer** (upper octave + fifth resonance through `lowpass`), and `KOROBEINIKI` `bassOsc` (`L813-825`) bypasses `lowpass` shaping.
  2. **`games/active/cyber-rogue/index.html` (*Tactical Hoplite*)**:
     - `SoundSys.shieldBash()` (`L516-519`) and `SoundSys.spearThrust()` (`L511-515`) rely solely on pitched `triangle`/`sine` tones (`playTone`, `L480-505`) with **zero filtered noise-burst impact transients**—missing crunchy stone/bronze shield-bash resonance + metallic clang overtone and crisp spear-thrust air whoosh.
     - `getArenaCache()` (`L1568-1584`) renders uniform checkerboard flagstones without **chiseled travertine corner chips / mineral veins**, and `draw()` (`L1651-1660`) renders magma fissures as flat red/orange boxes without **warm glowing magma rim shimmer** (`#fb923c` ember lip + subtle crust cracks).

### Wave F Overhaul & Verification Log

- **Implemented Overhauls (Exclusive Wave F Files)**:
  1. **`games/active/retro-blocks/index.html` (*Master Blocks*)**: Added cached `_clickNoiseBuf`, `triggerResinClick()` (`bandpass` walnut/resin click transient), and `triggerFilteredTone()` (`lowpass`-swept oscillator helper) across all `playSfx()` cues (`move`, `rotate`, `soft_drop`, `hard_drop`, `hold`, `lock`, `clear`, `tspin`, `gameover`), adding tactile walnut/resin lock-clicks on `lock`/`hard_drop`, ascending harmonic octave-shimmer chords on `clear`/`tspin`, and warm `lowpass`-filtered `KOROBEINIKI` bassline voicing.
  2. **`games/active/cyber-rogue/index.html` (*Tactical Hoplite*)**: Added cached `_foleyNoiseBuf` + `playFilteredNoise()` upgrading `SoundSys` (`step` sandstone tap, `shieldBash` bronze/stone crunch + metallic ring overtone, `spearThrust` / `spearThrow` air-slice whoosh + steel harmonic, `leap`, `lavaSplash`), promoted `#menuModal` title to `<h1 class="modal-title">Tactical Hoplite</h1>`, enriched offscreen `getArenaCache()` flagstones with diagonal travertine mineral veins & chiseled corner notches, and upgraded magma fissures with glowing ember rim shimmer & rising spark motes (`0` `shadowBlur`).
- **Verification (Post-Final-Edit)**:
  - Automated suites: `test-codebase.js` (**1118 / 1118**), `test-games-qa.js` (**601 / 601**), `test-game-feel.js --strict` (**375 / 375**, **50 / 50 S-TIER**), `tests/test-domain34-audio-dsp.js` (**8 / 8**), `test-domain22-framepacing.js` (**27 / 27**), `test-domain07-hidpi.js` (**12 / 12**), `test-adversarial-challenger.js` (**102 / 102**, **50 / 50** catalog games).
  - Live Chromium Playwright verification (`127.0.0.1:0`) at `1280x720`, `390x844`, and `356x199`: `0` console/page errors, `0` horizontal overflow (`scrollWidth === innerWidth`), all Start CTAs `>= 44px`, and all 10 Start/Active/Mobile/Embed PNGs inspected via `read_file`.
