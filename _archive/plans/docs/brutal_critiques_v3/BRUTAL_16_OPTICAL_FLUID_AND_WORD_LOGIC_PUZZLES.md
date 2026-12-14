# BRUTAL CRITIQUE 16 — Optical, Fluid & Word Logic Puzzles Visual Depth Audit

**Scope**: `laser-path`, `water-sort`, `word-block`, `glitch-typing`  
**Verification Method**: Real-browser Playwright capture at `1280x720` (Start screen + Active Gameplay contact sheet `sheet_16_puzzles.png`), automated luminance/pixel distribution sampling (`brutal_13_16_metrics.json`), and direct line-by-line inspection of `games/active/<id>/index.html`.  
**Phase Mandate**: Critique-only forensic dossier (zero code changes applied).

---

## Executive Summary

Puzzle games live or die on **tactile surface polish, inviting lighting, and effortless figure-ground clarity**. Three of these four titles instead trap clean puzzle mechanics inside oppressive, near-pitch-black sci-fi voids (`darkPct: 95-100%`!), while the fourth (`word-block`) surrounds a genuinely warm wooden tile board with **85% empty black margin** and cramped HUD controls:

1. **`water-sort` ("Color Fluid Lab") — Dark Void Instead of Sunlit Botanical Glass**: Instead of a bright, crisp apothecary/ceramic laboratory bench with frosted sunlit glass refraction, `water-sort` floats 3 test tubes in an oppressive `#080d1a` black void (`95% dark`, `1% bright`), places floating `POUR` text in harsh dark red (`sheet_16_puzzles.png`), and renders liquid layers as flat vertical strips (`L980`) against a bare 1px white outline stand (`L1120-1141`).
2. **`word-block` ("Cipher Blocks") — Tactile Board Stranded in an 85% Black Margin**: The central `6x6` ivory tile tray (`L577-700`) is legitimately warm and legible, **but** at `1280x720` (`85% dark`) it occupies a narrow centered column flanked by huge empty `#0a0604` black voids (`L552`) on left and right, topped by a narrow `max-width: 640px` bar (`L38`) and clipped/cramped bottom status pill (`sheet_16_puzzles.png`), plus an invisible hidden `<div class="modal-title">LEVEL COMPLETE!</div>` (`L192`) that exposes stale DOM headings if queried without visibility filters.
3. **`laser-path` ("Prism Logic") — Invisible Level 1 Dark Void**: Measured **`darkPct: 100%`, `midPct: 0%`, `brightPct: 0%`** in active gameplay (`sheet_16_puzzles.png`)! The optical bench is `#03050a` void with `3%` alpha grid lines (`L1480`), a tiny dark grey square emitter on the far left (`L1499`), a tiny hexagon on top (`L1567-1583`), and a bottom inventory dock with 6 mostly empty dark cells. Without clicking `"⚡ FIRE LASER"`, the screen looks almost completely blank!
4. **`glitch-typing` ("Type Defense") — Monochrome Matrix Void & Bare Text Plates**: Measured **`darkPct: 100%`, `midPct: 0%`, `brightPct: 0%`** (`sheet_16_puzzles.png`). `draw()` clears to `#03050b` (`L958`), sprinkles dim cyan matrix characters (`L962-974`), plants a half-circle turret (`L998-1006`) on a glowing pink line (`L986-994`), and drops plain rounded rectangles with text (`BIT`)—zero incoming enemy drone hulls, thruster trails, or radar threat depth, plus `.cyber-card` / `.btn-cyber` slop (`L79-159`) and **6+ `ctx.shadowBlur` calls per frame** (`L476-1066`).

---

## Brutal Assessment Scorecard (Uninflated `1-10`)

| Game ID | Display Title | Canvas Size & Dark% | Material & Lighting Craft | Spatial Framing & Contrast | VFX & Tactility | Theme & Copy Polish | **Overall Score** |
|---|---|---:|---:|---:|---:|---:|---:|
| `laser-path` | Prism Logic | `1280x720` (`100%` dark, `0%` bright) | 2 / 10 | 2 / 10 (tiny pieces in black void) | 4 / 10 (8x `shadowBlur`) | 5 / 10 | **3.0 / 10** |
| `water-sort` | Color Fluid Lab | `1280x720` (`95%` dark, `1%` bright) | 4 / 10 (tube specular vs void bg) | 3 / 10 (huge empty dark bench) | 4 / 10 | 6 / 10 | **4.0 / 10** |
| `word-block` | Cipher Blocks | `1280x720` (`85%` dark, `12%` bright) | 7 / 10 (ivory/wood tiles) | 3 / 10 (85% empty margin!) | 6 / 10 | 7 / 10 | **5.5 / 10** |
| `glitch-typing` | Type Defense | `1280x720` (`100%` dark, `0%` bright) | 2 / 10 | 3 / 10 | 3 / 10 (8x `shadowBlur`) | 2 / 10 (`.cyber-card`, `.btn-cyber`) | **2.5 / 10** |

---

## Forensic Game-by-Game Findings

### 1. `laser-path` ("Prism Logic") — `games/active/laser-path/index.html`
- **Verified Visual Capture (`sheet_16_puzzles.png`, `brutal_13_16_metrics.json`)**:
  - **`darkPct: 100%`, `midPct: 0%`, `brightPct: 0%`**.
  - `sheet_16_puzzles.png` shows an almost pitch-black canvas (`radial-gradient(... #03050a)` CSS at `L15`, `rgba(255,255,255,0.03)` grid lines at `L1480`) where only two tiny objects (one left emitter, one top target) and a dark empty inventory strip at the bottom are barely discernible.
- **Code Defects & Line Citations**:
  - `L1478-1490`: Optical table looks like empty black space rather than a precision **Optical Laboratory Bench** (machined anodized aluminum breadboard with M6 tapped mounting holes, crisp coordinate rulers, subtle brushed-metal sheen, and illuminated placement slots).
  - `L1492-1516`, `L1540-1586`: Emitters (`#1e293b` rounded rectangle, `L1503`) and targets (simple octagon, `L1574-1583`) are tiny at `1280x720` and have zero initial standby pilot beam/sightline showing emitter direction before firing!
  - `L1509, L1559, L1569, L1657, L1669, L1703, L1763`: **7+ `ctx.shadowBlur` calls** inside emitter/target/component/ray rendering.
  - `L732, L780`: `"solve the matrix"`, `"Chromatic Splitter Matrix"`.

### 2. `water-sort` ("Color Fluid Lab") — `games/active/water-sort/index.html`
- **Verified Visual Capture (`sheet_16_puzzles.png`, `brutal_13_16_metrics.json`)**:
  - **`darkPct: 95%`, `midPct: 4%`, `brightPct: 1%`**.
  - Screenshot (`sheet_16_puzzles.png`) confirms the mismatch: 3 glass tubes float in pitch-black `#080d1a` darkness (`L1069`), sitting atop a nearly invisible 4%-alpha thin line (`L1120`) instead of a tactile ceramic/maple lab bench; floating red `"POUR"` helper text sits unframed in empty space.
- **Code Defects & Line Citations**:
  - `L21`, `L1069-1070`: Both body CSS (`#172036 -> #060913`) and `render()` canvas (`ctx.fillStyle = '#080d1a'`) force an artificial dark-sci-fi dungeon mood onto what should be a **bright, sunlit ceramic & botanical glass chemistry table** (warm alabaster/slate studio backdrop, dappled window light, crisp wooden/brass tube rack with recessed circular sockets!).
  - `L1113-1141`: Comment promises `"Draw Laboratory Wooden Rack Stands"`, yet `L1120, L1133` actually draw `'rgba(255, 255, 255, 0.04)'` ghost outlines! There is literally zero wood grain, rack depth, or drop shadow!
  - `L974-1022`: While tube specular streak (`L1053-1059`) and tick marks (`L1025-1033`) are thoughtful touches, liquid segments lack rising micro-bubbles, poured-stream foam collar, and bright studio rim highlights against a light/neutral bench.
  - `L1175, L1219`: `shadowBlur` in render path.

### 3. `word-block` ("Cipher Blocks") — `games/active/word-block/index.html`
- **Verified Visual Capture (`sheet_16_puzzles.png`, `brutal_13_16_metrics.json`)**:
  - **`darkPct: 85%`, `midPct: 3%`, `brightPct: 12%`**.
  - `sheet_16_puzzles.png` shows crisp, readable cream Scrabble-style tiles (`L644-696`) inside a warm walnut tray (`L577-591`). **However**, on `1280x720` widescreen, the board sits isolated inside a massive dark `#0a0604` void (`L552`) consuming >75% of viewport width; the top bar (`Puzzle Mode | Shuffle | Restart`) is squeezed above it (`max-width: 640px`, `L38`), and the bottom pill `"Drag across letters to spell"` sits clipped/flush near the bottom edge.
- **Code Defects & Line Citations**:
  - `L552-553`: Flat `#0a0604` black-brown void wipes the entire `1280x720` canvas every frame (`ctx.fillRect(0, 0, width, height)`), wasting the widescreen canvas instead of painting a warm **parchment/desk mat surface, subtle brass corner inlays, warm lamp spotlight gradient, and side score/found-words ledger card**!
  - `L575, L599, L640, L721`: **4+ `ctx.shadowBlur` calls** inside `draw()`, including per-tile shadow blur (`L640`) inside a `6x6` (`36x` per frame!) tile loop! Pre-rendering a single tile drop-shadow sprite or soft alpha `roundRect` eliminates 36 Gaussian blur passes per frame!
  - `L171-190`: Check `word-block` HUD spacing and bottom preview bar clearance on `720px` height (`sheet_16_puzzles.png` shows top & bottom HUD bars crowding tightly against screen edges).

### 4. `glitch-typing` ("Type Defense") — `games/active/glitch-typing/index.html`
- **Verified Visual Capture (`sheet_16_puzzles.png`, `brutal_13_16_metrics.json`)**:
  - **`darkPct: 100%`, `midPct: 0%`, `brightPct: 0%`**.
  - Active gameplay (`sheet_16_puzzles.png`) renders near-total blackness: ultra-dim falling cyan characters (`12%` alpha, `L969`), a tiny half-circle turret at bottom-center (`L1002`), and a single isolated rounded box `"BIT"` near top-right. Zero sense of kinetic aerial interception or enemy drones!
- **Code Defects & Line Citations**:
  - `L958-981`: Pitch-black `#03050b` void + generic `"Digital Rain"` (`L961`) matrix backdrop.
  - `L1025-1071`: Falling "drones" aren't drones at all—they have **no aircraft/missile/drone hull**, just a rectangular text pill (`ctx.roundRect(-10, -6, wordW + 20, 36, 6)`, `L1045`)! There's no nose cone, thruster exhaust, radar sweep beam, or threat urgency tint as words descend near the barrier!
  - `L476, L517, L988, L1014, L1057, L1062`: **6+ `ctx.shadowBlur` calls per frame**, including per-drone `shadowBlur` inside the word loop (`L1057, L1062`)!
  - `L79, L112, L127-160`: `.cyber-card`, `.btn-cyber`, `/* Cyber On-Screen Touch Keyboard */` CSS slop.

---

## Concrete Phase 2 Remediation Blueprint

1. **Pivot `water-sort` to Sunlit Botanical / Ceramic Studio Daylight**:
   - Replace dark `#080d1a` void (`L21`, `L1069`) with a warm **sunlit alabaster & soft sage studio backdrop** (`#f4efe6 -> #e6dfd3`) with subtle window-light shafts, a true **warm walnut & brass test-tube rack** (`L1113-1141`) featuring bevel shading and recessed tube wells, crisp outer dark-tinted borosilicate rim shadows so clear glass pops against light studio walls, and rising micro-bubbles inside poured flasks.
   - Replace dark red unframed `POUR` label with an animated dashed pouring arc & crisp floating status pill.
2. **Transform `laser-path` Into a Illuminated Precision Optical Breadboard**:
   - Cache an anodized slate-steel optical bench (`#162235` with machined M6 hole grid, subtle chamfered arena border, and brushed directional lighting) so the playfield immediately reads clearly at `1280x720`.
   - Render a subtle **low-power dotted standby alignment guide** (`0.25` alpha) emerging from inactive emitters so players immediately see emitter facing before firing, make optical mirrors/splitters/prisms larger & jewel-faceted with brass/titanium mounts, and strip hot-loop `shadowBlur` (`L1509-1763`) via cached bloom sprites.
3. **Give `word-block` a True Letterpress Desk Environment & Kill Per-Tile `shadowBlur`**:
   - Replace flat `#0a0604` canvas void (`L552`) with a cached warm green-baize / walnut writing-desk texture with soft warm overhead reading-lamp vignette, decorative brass framing, and improved HUD vertical breathing room.
   - Replace the **36x/frame `ctx.shadowBlur` (`L640`)** on tiles with a single pre-baked `roundRect` soft shadow offset (`rgba(0,0,0,0.28)` offset `+2, +4`) for locked 120Hz responsiveness.
4. **Rebuild `glitch-typing` From "Matrix Void" Into Kinetic Airspace Defense**:
   - Replace matrix rain void (`L958-974`) with a deep twilight radar sky + concentric tactical range rings centered on the defense cannon; attach articulated swept-wing **interceptor drone/rocket sprites** directly above/behind each word plate with pulsing thruster plumes and escalating amber/crimson proximity alert glow near `bottomLimit` (`L983`); strip `.cyber-*` CSS classes (`L112-160`) and replace per-word `shadowBlur` (`L1057-1062`) with crisp 2-pass text outline/glow sprites.


---

## Wave A Remediation & Verification Log (`water-sort`, `laser-path`, `word-block`)

- **Owner**: `@game-critic-d` (`water-sort`, `laser-path`, `word-block` only; `glitch-typing` remains assigned to Wave B).
- **Changes Applied**:
  - **`games/active/water-sort/index.html` (*Color Fluid Lab*)**: Replaced the `#080d1a` void with a sunlit botanical apothecary glass studio (`#f8f4ea -> #ede5d5 -> #dcd3c0`), diagonal window sunlight shafts, warm bench horizon, carved oak/walnut tube rack (`drawWoodenRack`), slate-teal borosilicate glass rims with window specular streaks, tapered cork stoppers on completed pure-color tubes, crisp stroked popups (zero `shadowBlur`), `>= 44px` mobile toolbar/modal targets, and twin-partial crystal glass clink + bandpass-filtered water-pour foley (`getPourNoiseBuffer`).
  - **`games/active/laser-path/index.html` (*Prism Logic*)**: Replaced the `#03050a` void with a cached anodized slate-steel & brushed-brass optical breadboard (`getBenchCache`) featuring engraved grid lines, M6 bore dots, brass bezel framing, standby dashed alignment sightlines before beam activation, brushed-brass emitter housings, multi-pass additive rays without `shadowBlur`, a flex `#hud-stack` wrapper preventing mobile `#level-banner` / `RESET` overlap, `>= 44px` buttons, and bandpass brass detent + optical shutter foley.
  - **`games/active/word-block/index.html` (*Cipher Blocks*)**: Added `#startModal` (`#startGameBtn` `PLAY`) and fixed `.wood-btn` `pointer-events: auto` override so invisible modals never intercept clicks; replaced the `#0a0604` void with a cached walnut & green-baize letterpress tabletop (`getDeskBackground`), eliminated `36x/frame` per-tile `ctx.shadowBlur` via fast layered offset drop shadows, enforced `>= 44px` mobile HUD buttons, and added damped bandpass wood-tile clack foley along a pentatonic scale.
- **Verification**:
  - Live Chromium Playwright captures at `1280x720` and `390x844` (Start + Active Gameplay) inspected via `read_file`: `0` console/page errors, `overflowX: false`, `0` buttons `< 44px` across all 3 games (`water-sort` active luminance `0%` dark / `97%` bright desktop, `88%` bright mobile; `laser-path` mobile stack overlap resolved).
  - Automated suites (post-final-edit): `test-games-qa.js` (`601/601`), `test-game-feel.js --strict` (`375/375`), `test-domain07-hidpi.js` (`12/12`), `test-adversarial-challenger.js` (`102/102`).

---

## Wave D Pre-Overhaul Forensic Audit (`laser-path`, `water-sort`, `word-block`, `cyber-city-builder`)

- **Owner**: `@game-critic-c` (Critique-First audit executed prior to Wave D code edits).
- **Screenshot & Source Findings**:
  1. **`games/active/laser-path/index.html` (*Prism Logic*)**:
     - Visually verified in `visual-audit-results/01-homepage-neon-cyan.png` (`TRENDING TOP PICKS` card #4): the optical bench (`L1533-1536`, `#223452 -> #0c1422`) still reads fairly dim/low-contrast across wide viewport margins, lacking warm optical lab spotlight contrast, emitter/target lens flare halos, and crisp bloom on active beams (`L1870-1904`).
     - Progression & mastery gaps: `LEVELS` (`L662-885`) stops after 15 static layouts (`victoryModal` at `L1489-1491`) with zero **Endless Procedural Optics** replayability, and `checkLevelComplete()` (`L1460-1494`) grants a flat bonus without tracking placed components against a par mirror count (**zero `★ / ★★ / ★★★` efficiency ratings**).
  2. **`games/active/water-sort/index.html` (*Color Fluid Lab*)**:
     - Depth & mastery gaps: `createSolvableLevel()` (`L638-737`) reveals 100% of every reagent layer on all 25 levels from move 0—missing higher-level **mystery sealed `?` layers** (`>= Level 5`) that stay masked until the fluid above is poured away (`render` / `drawBorosilicateTube` at `L997-1139`).
     - Victory scoring (`L1425-1431`) ignores `levelMoves` par efficiency (**no `★ / ★★ / ★★★` par-move star ratings**) and lacks cork/unseal crystalline chime feedback when mystery layers unlock (`playSound` at `L430-561`).
  3. **`games/active/word-block/index.html` (*Cipher Blocks*)**:
     - Dead-board risk: `randomLetter()` (`L416-418`) draws purely uniformly from `LETTER_BAG` during `initializeGrid()` (`L428-443`) and `applyFallingGravityAndRefill()` (`L1033-1058`), allowing consecutive cascades to starve the 6×6 grid of vowels (`A/E/I/O/U`) and soft-lock players into shuffling.
     - Tactility & progression gaps: tiles only carry flat corner badges (`DL`/`DW`/`TW` at `L794-805`) with zero **Frozen `2x` Ice Bonus Tiles** that thaw when cleared nearby, and `playWordSound('valid')` (`L327-341`) plays an invariant C-major triad rather than an ascending wooden marimba progression keyed to `comboStreak`.
  4. **`games/active/cyber-city-builder/index.html` (*Skyline Architect*)**:
     - Synergy & challenge feedback (`L871-971`): simultaneous neighbor synergies (`L891-938`) spawn loose hardcoded y-offsets (`-20`, `-35`) rather than clean, readable adjacency popups (`+2 Park`, `+3 Harbor`, `+4 Transit` style clarity), and `quests` (`L689-694`) lack timed **City Challenge Milestones** (cycle-countdown Transit/Green balance targets) accompanied by gentle ambient civic chimes (`playSound`, `L432-529`).

### Wave D Overhaul & Verification Log

- **Implemented Overhauls (Exclusive Wave D Files)**:
  1. **`games/active/laser-path/index.html` (*Prism Logic*)**: Brightened cached optical bench gradients (`#2e466e -> #1b2c49 -> #101a2e` + brass bench trim), added emitter aperture halos + cross-star specular lens flares + crisp laser beam bloom + endpoint flares, promoted start title to `<h1>`, added par-mirror star efficiency ratings (`★ / ★★ / ★★★` on `#winStarsEl` + `+500`/`+250` bonuses), and added **`∞ ENDLESS OPTICS`** procedural optics mode (`#endlessStartBtn`, `#endlessVictoryBtn`, `generateEndlessOpticsLevel()`).
  2. **`games/active/water-sort/index.html` (*Color Fluid Lab*)**: Added **Mystery Sealed `?` Reagent Layers** on `Level >= 5` (`hiddenMasks`, frosted `#475569` slate + `?` glyph, unsealing on top reveal with crystalline `'unseal'` chimes + undo mask restoration), added par-move `★ / ★★ / ★★★` efficiency bonuses on win, and unified responsive layout via `getTubeLayout()` eliminating narrow `390x844` edge clipping.
  3. **`games/active/word-block/index.html` (*Cipher Blocks*)**: Promoted title to `<h1>`, added `ensureVowelBalance()` guaranteeing `>= 11` vowels on board init, gravity refills, and shuffles (preventing consonant-locked dead boards), added **Frozen `2x` Ice Bonus Tiles** (doubling word multiplier and thawing with `'thaw'` chimes when used or orthogonally adjacent), and replaced the static triad with ascending wooden marimba chord progression keyed to `comboStreak`.
  4. **`games/active/cyber-city-builder/index.html` (*Skyline Architect*)**: Promoted title to `<h1>`, added collision-staggered floating adjacency popups (`+2 Park (+15)`, `+3 Harbor (+20)`, `+4 Transit (+25)`, `+4 Ridge (+30)`), added timed **City Challenge Cycles** (`Green Belt`, `Harbor Boom`, `Transit Surge`) in `#cycle-banner` with `'chime'` ambient foley and `+250..350` + bonus-tile rewards, and compacted `356x199` embed overlays cleanly.
- **Verification (Post-Final-Edit)**:
  - Automated suites: `test-codebase.js` (**1117 / 1117**), `test-games-qa.js` (**601 / 601**), `test-game-feel.js --strict` (**375 / 375**, all 4 owned games **7/7 S-TIER**), `test-domain07-hidpi.js` (**12 / 12**), `test-adversarial-challenger.js` (**102 / 102**, **50 / 50** catalog games).
  - Live Chromium Playwright visual & layout verification at `1280x720`, `390x844`, and `356x199` (Start + Active Gameplay, **20** PNGs captured & inspected via `read_file`): `0` console/page errors, `0` horizontal overflow (`scrollWidth === innerWidth`), all buttons `>= 44px`, and verified `word-block` grid balance (`vowels: 14, frozen: 1`).
