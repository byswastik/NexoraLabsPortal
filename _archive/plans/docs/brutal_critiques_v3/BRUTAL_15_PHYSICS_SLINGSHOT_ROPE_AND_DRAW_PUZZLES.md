# BRUTAL CRITIQUE 15 — Physics, Slingshot, Rope & Draw Puzzles Visual Depth Audit

**Scope**: `draw-to-smash`, `grapple-node`, `stickman-rope`, `quantum-pinball`, `cyber-drift`  
**Verification Method**: Real-browser Playwright capture at `1280x720` (Start screen + Active Gameplay contact sheet `sheet_15_physics.png`, mid-level `b_extra_draw-to-smash.png`, and `sheet_extra_active.png`), automated pixel luminance metrics (`brutal_13_16_metrics.json`), and direct source-code inspection in `games/active/<id>/index.html`.  
**Phase Mandate**: Critique-only forensic dossier (zero code changes applied).

---

## Executive Summary

Across this physics-driven cohort, **94% to 98% of active pixels are black/near-black void** (`darkPct: 94-98%`, `brightPct: 0-1%`), starving kinetic gameplay of spatial reference points, material tactility, and atmospheric worldbuilding. Worse, one title suffers a **game-breaking Level 1 physics regression** uncovered directly in headless Playwright verification:

1. **CRITICAL GAMEPLAY DEFECT (`draw-to-smash`)**: Clicking `START MISSION` immediately spawns Level 1's egg at `(w * 0.5, h * 0.75 - 28)` (`L929`) above a static stone plinth (`L927`)—the egg drops 4 pixels under Matter.js gravity, strikes its own stone plinth, and triggers `impactSpeed > 2.8` (`L1368`)? Even more clearly, verified in **`b_extra_draw-to-smash.png`** within **500ms of clicking `START MISSION` with ZERO mouse drawing**, the Level 1 egg **self-cracks (`+250 CRACKED!`) and opens the `"EGGS CRACKED! Level 1 Cleared"` victory modal (`sheet_15_physics.png` / `sheet_extra_active.png`)**! You literally win Level 1 without touching the screen!
2. **1995 Vector Wireframe Void (`quantum-pinball`)**: `96% dark` (`L702` `#040508`), zero playfield art, zero lane guides/ramps/spinner mechanisms/plunger channel detail—just a bare `strokeRect` outline (`L711`), 3 giant magenta circles (`L728-737`), cyan walls (`L716-725`), and two stick flippers (`L743-755`).
3. **Bare Dots & Minimalist Silhouettes (`grapple-node`, `stickman-rope`, `cyber-drift`)**:
   - `grapple-node` (`98% dark`) draws `2x2` grid dots on `#060914 -> #0c162e` (`L760-772`), neon-pink line segments for bumpers (`L775-790`), and orange circle targets (`L794-823`). Zero arena rails, mechanical bumper mounts, or glass-chamber depth.
   - `stickman-rope` (`97% dark`) features `"Cyber Ninja"` / `"Neon Superhero"` / `"Cyber Skeleton"` skin copy (`L433-439`) and floats a tiny cyan stick figure between 1px circles and flat green rectangle trampolines (`L1131-1195`) over faint grid lines (`L1112-1123`), with zero foreground architecture or city/tower silhouettes to convey vertical fall & speed.
   - `cyber-drift` (`Wave Glider`, `94% dark`) has a dynamic twilight gradient (`L882-888`) and one curved cyan terrain ribbon (`L931-949`), yet the foreground wave fill is nearly flat dark navy (`#0c1b33 -> #030712`, `L932-934`), parallax mountains are a single dim `rgba(12, 22, 45, 0.7)` sine silhouette (`L901-910`), and zero speed-streaks, surf spray, or horizon sun/cloud layers sell velocity.

---

## Brutal Assessment Scorecard (Uninflated `1-10`)

| Game ID | Display Title | Canvas Size & Dark% | Environment & Materials | Physics Entity Craft | VFX & Speed Readability | Theme & Mechanics Integrity | **Overall Score** |
|---|---|---:|---:|---:|---:|---:|---:|
| `draw-to-smash` | Draw & Smash | `1280x720` (`98%` dark, `1%` bright) | 3 / 10 (faint blueprint lines) | 5 / 10 | 4 / 10 | **1 / 10** (Level 1 auto-wins on spawn!) | **2.5 / 10** |
| `grapple-node` | Slingshot Ricochet | `1280x720` (`98%` dark, `0%` bright) | 2 / 10 | 3 / 10 | 4 / 10 (hot `shadowBlur`) | 3 / 10 (`Cyber Kinetic Chamber`) | **3.0 / 10** |
| `stickman-rope` | Grapple Wire | `1280x720` (`97%` dark, `0%` bright) | 2 / 10 | 4 / 10 | 3 / 10 (hot `shadowBlur`) | 3 / 10 (`Cyber Ninja`, `Cyber Skeleton`) | **3.0 / 10** |
| `quantum-pinball` | Quantum Pinball | `1280x720` (`96%` dark, `0%` bright) | 1 / 10 | 2 / 10 | 2 / 10 | 3 / 10 | **2.0 / 10** |
| `cyber-drift` | Wave Glider | `1280x720` (`94%` dark, `0%` bright) | 4 / 10 | 4 / 10 | 4 / 10 (hot `shadowBlur`) | 5 / 10 (folder `cyber-drift`) | **4.0 / 10** |

---

## Forensic Game-by-Game Findings

### 1. `draw-to-smash` ("Draw & Smash") — `games/active/draw-to-smash/index.html`
- **Verified Visual Capture (`sheet_15_physics.png`, `sheet_extra_active.png`, `b_extra_draw-to-smash.png`)**:
  - Within `500ms` of clicking `START MISSION` **with zero pointer drawing** (`b_extra_draw-to-smash.png`), the egg has already vanished into yellow shards + `+250 CRACKED!` popup below the static plinth, immediately launching `#modal-victory` (`EGGS CRACKED! Level 1 Cleared`, `87% INK SAVED`, `3 stars`).
  - Visually, the blueprint canvas (`#0c1527 -> #080d19`, `L1769-1772`) renders faint `5%` alpha grid lines (`L1778`) and `3.5%` alpha compass circles (`L1789`)—in `b_extra_draw-to-smash.png` it reads as near-solid black (`darkPct: 98%`) with one small dark-grey rectangle in the middle!
- **Code Defects & Line Citations**:
  - `L927-929`, `L1368`: In `LEVEL_DEFS[0]`, `plinth` sits at `h * 0.75` (`height: 24`, top at `h * 0.75 - 12`), and `spawnEgg` spawns at `h * 0.75 - 28` (`size: 26`, bottom below or overlapping/dropping straight onto stone!). Combined with `L1368` (`const isLethalHitter = (otherLabel === 'drawn' || otherLabel === 'boulder' || otherLabel === 'spike' || otherLabel === 'domino' || impactSpeed > 2.8);`), a newly spawned egg settling or rebounding off `'stone'` exceeds `2.8` or falls off/self-shatters immediately! Even worse, `L1327` triggers `shatterEgg` without checking if gameplay actually began or ignoring initial rest-settling on static `'stone'` platforms (`impactSpeed > 2.8` should require much higher fall height or never trigger on gentle spawn settlement!).
  - `L1769-1796`: Blueprint aesthetic is too timid (`0.05` grid alpha, `0.035` compass circles, dark `#080d19` base). True architectural drafting blueprint style uses rich Prussian blueprint blue (`#0d254f` / `#102e5e`), crisp `10-18%` major/minor drafting rules, corner coordinate ticks, and textured pencil/chalk drawn bodies.
  - `L1748`, `L1948`, `L2083`: `shadowBlur` calls during frame rendering.

### 2. `grapple-node` ("Slingshot Ricochet") — `games/active/grapple-node/index.html`
- **Verified Visual Capture (`sheet_15_physics.png`, `brutal_13_16_metrics.json`)**:
  - **`darkPct: 98%`, `midPct: 2%`, `brightPct: 0%`**.
  - Active gameplay renders an almost empty black void dotted by tiny `2x2` cyan pixels (`L767-772`), one thick glowing pink line segment (`L775-790`), one orange circle (`L794-823`), and a cyan ball + trajectory dots (`L847-860`).
- **Code Defects & Line Citations**:
  - `L759`: Comment slop (`// 1. Cyber Kinetic Chamber Backdrop`); `L428`: `Multi-Bounce Kinetic Matrix`.
  - `L760-772`: Flat 2-stop gradient `#060914 -> #0c162e` + `2x2` pixel loop every frame instead of cached chamfered pinball/ricochet wall framing, bank-angle markers, or chamber corner brackets.
  - `L775-790`: Bumpers are single straight `lineTo` strokes with white inner line—no end-cap mounting rivets, spring-recoil animation on impact, or directional normal indicators.
  - `L779, L803, L835, L887, L925`: **5 `ctx.shadowBlur` toggles** every frame inside `render()`.
  - `L747-748`: Raw `Math.random()` inside `render()` shake.

### 3. `stickman-rope` ("Grapple Wire") — `games/active/stickman-rope/index.html`
- **Verified Visual Capture (`sheet_15_physics.png`, `brutal_13_16_metrics.json`)**:
  - **`darkPct: 97%`, `midPct: 2%`, `brightPct: 0%`**.
  - Gameplay shows a dark grid void with a tiny stick figure, 4 simple rings (`L1183-1195`), hollow circle anchor nodes (`L1131-1148`), and flat green rectangle trampolines (`L1169-1180`).
- **Code Defects & Line Citations**:
  - `L433-439`: Generic AI slop skin names/copy (`Cyber Ninja`, `Neon Superhero`, `Cyber Skeleton`, `Glow-in-the-dark radioactive bones`).
  - `L1096-1123`: Sky gradient `#07122b -> #040818` + `28` `1.5px` stars + `7%` alpha grid lines (`L1112`). Zero midground skyline spires, girders, canyon walls, or wind speed lines to convey swinging momentum and altitude!
  - `L1138, L1156, L1173, L1189`: **4 `ctx.shadowBlur` calls** inside `drawGame()`.
  - `L1169-1180`: Trampolines are plain flat `#00ff88` `fillRect` boxes with white borders—no spring coils, support posts, or bounce chevron emblems.

### 4. `quantum-pinball` ("Quantum Pinball") — `games/active/quantum-pinball/index.html`
- **Verified Visual Capture (`sheet_15_physics.png`, `brutal_13_16_metrics.json`)**:
  - **`darkPct: 96%`, `midPct: 4%`, `brightPct: 0%`**.
  - `sheet_15_physics.png` looks unmistakably like an unfinished bare-bones prototype: pitch-black `#040508` canvas (`L702`), thin cyan rectangle outline (`L711`), flat cyan lines (`L716-725`), 3 flat magenta circles (`L728-737`), and 2 flat pink flipper sticks (`L740-755`).
- **Code Defects & Line Citations**:
  - `L702-711`: Zero pinball table cabinet, zero playfield recessed lighting art/decals/arrows/multiplier rollovers, zero plunger lane spring visual, zero brushed-metal rails or glass table reflections!
  - `L728-737`: Bumpers lack concentric cap rings, central score text (`100`), radial shockwave ring on hit, or inner rim shading.
  - `L740-755`: Flippers are uniform-width rounded sticks (`lineWidth = 8 * scaleX`) rather than tapered pinball bat silhouettes with rubber sleeve rim and metallic pivot caps.
  - `L718, L766`: `shadowBlur` calls in `draw()`.

### 5. `cyber-drift` ("Wave Glider") — `games/active/cyber-drift/index.html`
- **Verified Visual Capture (`sheet_15_physics.png`, `brutal_13_16_metrics.json`)**:
  - **`darkPct: 94%`, `midPct: 6%`, `brightPct: 0%`**.
  - Active gameplay shows a smooth cyan wave line with a small delta glider + fading dot trail and 2 small diamonds over a mostly dark void.
- **Code Defects & Line Citations**:
  - `L899-911`: Distant mountains are a single monochromatic dark blob (`rgba(12, 22, 45, 0.7)`) with zero atmospheric ridge mist or multi-depth parallax layers.
  - `L930-936`: Foreground dunes are nearly uniform black-navy (`#0c1b33 -> #030712`, `L932-934`), missing internal contour/strata lines, grid/dune shading ribs, or glowing orbital horizon sun!
  - `L947, L958, L992, L1033, L1048`: **5+ per-frame `ctx.shadowBlur` calls** inside terrain/collectible/glider rendering.
  - `L876-877`: Raw `Math.random()` inside `draw()` shake.

---

## Concrete Phase 2 Remediation Blueprint

1. **Fix `draw-to-smash` Critical Level 1 Auto-Win Bug (`L927-929`, `L1368`)**:
   - Inspect all 15 `LEVEL_DEFS` egg spawn Y-offsets so eggs rest cleanly atop static stone plinths with `0` initial drop gap (flush contact, not dropping onto hard stone at frame 1!).
   - Fix `L1368`: Require `otherLabel === 'drawn' || otherLabel === 'boulder' || otherLabel === 'spike' || otherLabel === 'domino' || otherLabel === 'tnt_barrel' || impactSpeed > 5.5` (with a `0.25s` spawn grace period per level) so static stone plinth settling NEVER self-shatters eggs!
   - Brighten the Blueprint canvas from `#080d19` void to rich **Prussian Blueprint Indigo (`#0e2752 -> #091a38`)** cached offscreen with crisp millimeter/centimeter drafting grid lines, architect title-block watermark, and tactile chalk/graphite stroke styling on player drawings.
2. **Overhaul `quantum-pinball` Into a Tactile Arcade Cabinet**:
   - Pre-render an offscreen playfield cabinet canvas: recessed dark-cobalt textured table deck, glowing painted orbital lane chevrons (`2X`, `3X`, `LOCK`), illuminated lane guides, brushed steel side rails, visible coiled plunger spring, tapered rubber-wrapped flippers, and multi-ring pop-bumpers with spring flash sprites.
3. **Add Environmental Architecture & Strip Slop Across `grapple-node`, `stickman-rope`, `cyber-drift`**:
   - **`grapple-node`**: Enclose arenas inside chamfered metallic chamber walls with corner emitters, animated bumper mount springs, glowing recoil flashes, and pre-baked glow sprites (eliminating 5 `shadowBlur` calls).
   - **`stickman-rope`**: Add parallax twilight city girders/rooftops below the swing line, dynamic motion wind-streaks at high speed, coiled trampoline frames, articulated scarf/cape ribbon on the acrobat, and rename `Cyber Ninja` / `Cyber Skeleton` (`L433-439`) to `Shadow Acrobat` / `Phantom Bones`.
   - **`cyber-drift`**: Add a glowing horizon synth sun/moon disc with scan-slice reflections, 2 parallax ridge layers + atmospheric mist band, internal topographic contour ribbons inside the dunes, and Mach-cone shockwave rings when diving cleanly onto a downward slope.


---

## Wave A Remediation & Verification Log (`draw-to-smash`, `grapple-node`, `stickman-rope`)

- **Owner**: `prng-batchb` (`draw-to-smash`, `grapple-node`, `stickman-rope`; sibling titles in this dossier owned by other Wave A/B workers).
- **Changes Applied**:
  - **`games/active/draw-to-smash/index.html` (*Draw & Smash*)**: Fixed P0 Level 1 self-crack auto-win by aligning all 15 `LEVEL_DEFS` egg/barrel spawn Y coordinates flush atop plinths (`py - ph/2 - r - 1`), gating `Engine.update` during `'START'`/`'LEVEL_SELECT'`, adding `levelGraceTimer = 0.45`, and raising passive stone collision threshold to `impactSpeed > 6.5` (while `'drawn'`/`'boulder'`/`'domino'`/`'tnt_barrel'` shatter at `> 1.35`). Added offscreen `paperCacheCanvas` warm sunlit architect's drafting sheet on oak desk + `releaseRenderCaches()`, `cosmeticRand()`, zero `shadowBlur`, and low-passed `triangle` fail foley.
  - **`games/active/grapple-node/index.html` (*Slingshot Ricochet*)**: Fixed silent center drag dead-zone via relative anywhere-on-table drag (`handleDragStart`/`Move`), scaled `loadLevel` `(cx, cy, sx, sy)` cleanly for both `390x844` mobile and `1280x720` desktop, added offscreen `tableCacheCanvas` warm brushed-slate & chamfered brass pin-table + `releaseRenderCaches()`, ruby rebound rails with brass pins, faceted citrine jewel medallions, resting pearl ball cradle + bounce sightline, zero `shadowBlur`, `cosmeticRand()`, and `BiquadFilterNode` marimba/glass chime foley.
  - **`games/active/stickman-rope/index.html` (*Grapple Wire*)**: Fixed `sfx.ring` swapped args, raw `square` tone crash, and 1-second un-tethered void death via generous Stage 1 trampolines, guaranteed opening anchors, and `1.2s` opening grace cushion. Replaced `Cyber Ninja`/`Neon Superhero`/`Cyber Skeleton` slop with `Shadow Acrobat`/`Sunburst Hero`/`Phantom Bones`. Added offscreen `skyCacheCanvas` golden-hour canyon sky + `releaseRenderCaches()`, layered canyon mesas, stone grapple pillars + target sightline, coiled trampolines, serrated saws, hooded cloaked acrobat with billowing scarf, `cosmeticRand()`, and zero `shadowBlur`.
- **Verification (post-final-edit)**:
  - Automated suites: `node scripts/test-games-qa.js` (`601/601`), `node scripts/test-game-feel.js --strict` (`375/375`), `node scripts/test-domain07-hidpi.js` (`12/12`), `node scripts/test-adversarial-challenger.js` (`102/102`).
  - Live Playwright Chromium (`1280x720` desktop & `390x844` mobile, DPR 2) Start + Active PNGs (`sheet_wave_a_desk.png`, `sheet_wave_a_mob.png`) inspected via `read_file`: `0` console/page errors, `scrollW === innerW` on all viewports, `draw-to-smash` `vicBeforeDraw: false` both, `grapple-node` `shotsAfterCenterDrag: "1"` both, `stickman-rope` `overEarly: false` both (`70` desk / `64` mob).


---

## Wave B Remediation & Verification Log (`quantum-pinball`, `cyber-drift`)

- **Owner**: `@portal-hydration` (Phase 2 Wave B exclusive ownership per `#127` / `#136`; zero `portal/**` edits).
- **Changes Applied**:
  1. **`games/active/quantum-pinball/index.html` (*Quantum Pinball*)**:
     - Replaced the bare dark void with a **Retro Enamel & Brushed-Brass Arcade Pinball Cabinet**: cached offscreen `getPlayfieldCache()` (`playfieldCacheCanvas`) + `releaseRenderCaches()` purge on `contextlost`/`NEXORA_DESTROY_GAME`, beveled walnut/mahogany cabinet apron, deep cobalt enamel playfield with sunburst/chevron/rollover inlays, top orbital arch, shooter lane + visible coiled plunger spring, ruby/gold 3-target drop bank, rebound slingshots, `A/B/C` rollover lamps, tapered crimson/cream flippers with brass pivot rivets, chrome steel ball speculars + motion trail, zero hot-loop `ctx.shadowBlur`, and clamped/staggered `spawnPinballPopup()` floating score banners so mobile `390x844` combo text never clips off the left edge.
     - Fixed `resize()` to call `draw(1)` on the Start screen, wired full `NexoraSDK` mute/pause/resume/destroy cleanup, and replaced raw `square`/`sawtooth` SFX with filtered mechanical solenoid clack + bell chime foley via `_pinballAudioBus`.
  2. **`games/active/cyber-drift/index.html` (*Wave Glider*)**:
     - Transformed the dark `#02040d` void into a **Sunlit Coral-Dawn Ocean & Alpine Swell**: animated coral-dawn-to-golden-dusk sky gradient (`skyGrad`), radiant horizon sun, drifting cumulus clouds, 2 parallax alpine coastal ridge layers, turquoise-cobalt rolling swells with 3 internal current contour ribbons, dual-stroke whitecap foam crest, wake spray particles, faceted sun-shell gems, coral-ivory hydro-glider with wake trail, zero `shadowBlur`, and deterministic trauma shake.
     - Strictly gated `#controls` (`#btnDown`) behind `@media (hover: none) and (pointer: coarse)` (`display: none` desktop, `flex` mobile), wired `NexoraSDK` pause/resume/mute/score hooks, and replaced raw `sawtooth` crash SFX with bandpass splash + triangle thud foley.
- **Verification (post-final-edit)**:
  - Automated suites: `node scripts/test-games-qa.js` (**601 / 601 PASSED**), `node scripts/test-game-feel.js --strict` (**375 / 375 PASSED**, **50 / 50 S-Tier**), `node scripts/test-domain07-hidpi.js` (**12 / 12 PASSED**), `node scripts/test-adversarial-challenger.js` (**102 / 102 PASSED**).
  - Live Chromium Playwright captures (`1280x720` desktop & `390x844` mobile, DPR 2; Start + Active Gameplay inspected via `read_file`): `errs: []`, `ovfX: false` (`scrollW === innerW`), `smallBtns: []`, `cyber-drift` `diveDisplay: "none"` on desktop / `"flex"` on mobile, and clean mobile `quantum-pinball` popup clamping (`5x COMBO!` / `BANK CLEAR! 3X` / `+600` unclipped).

---

## Wave E Forensic Critique (`draw-to-smash`, `cyber-drift`, `neon-moto` — `@ux-critic-b`)

### Exact Gaps Identified Before Wave E Implementation
1. **`games/active/draw-to-smash/index.html` (*Draw & Smash*)**:
   - **No Live 3-Star Ink Par Readout (`DEF-15-01`) (`:346-354`, `:1307-1313`, `:1626-1630`)**: Star thresholds (`>= 65%` for 3★, `>= 30%` for 2★) are hidden until after the victory modal opens, leaving players blind to real-time par efficiency while sketching; additionally, `'sketch'` (`:576, 581`) uses raw `Math.random()` and `'crack'`/`'boom'` (`:602, 641`) send unfiltered `sawtooth` oscillators straight to `audioDest`.
2. **`games/active/cyber-drift/index.html` (*Wave Glider*)**:
   - **Uniform Wave Topography & Static Wind Loop (`DEF-15-02`) (`:581-595`, `:794-852`)**: Terrain swells lack interactive **Wave-Crest Boost Ramps** along wave peaks, and ocean spray/crest launches rely on a single tonal chime without dedicated filtered **sea-spray ocean surf foley**.
3. **`games/active/neon-moto/index.html` (*Moto Stunt Trials*)**:
   - **Missing Pace Benchmark & Aerial Stunt Rings (`DEF-15-03`) (`:654-726`, `:1081-1093`, `:1123-1166`)**: Infinite canyon runs track `bestScore` without a spatial **Personal-Best Ghost Pace Marker** (`bestDist`) on the trail or aerial **Stunt Nitro Rings** above ramps/gaps, and landing gravel bursts (`:496`) lack suspension spring resonance.

### Wave E Implementation & Verification Log (`@ux-critic-b`)
- **`games/active/draw-to-smash/index.html` (*Draw & Smash*)**: Added live **`#hud-ink-par`** (`★★★ / ★★☆ / ★☆☆` inside `updateInkMeter()`), dual-band filtered graphite-on-vellum `'sketch'` scratch noise via `cosmeticRand()`, and `lowpass` shaping on `'crack'`.
- **`games/active/cyber-drift/index.html` (*Wave Glider*)**: Added surfable **Wave-Crest Boost Ramps** (`boostRamps` along wave slopes, `+240` surge, `+250 CREST BOOST!`) and filtered sea-spray ocean surf foley (`playSynthSound('spray')`).
- **`games/active/neon-moto/index.html` (*Moto Stunt Trials*)**: Added persisted **Personal-Best Ghost Pace Marker** (`bestDist` trail flag + `NEW PB PACE! +250`), aerial **Stunt Nitro Rings** (`nitroRings` granting `+35` nitro + `+300 NITRO RING!` + `sfx.ring()`), and suspension spring resonance on `sfx.land`.
- **Verification (post-final-edit)**:
  - `node scripts/test-codebase.js`: **1118 / 1118 PASSED** (`0` failures)
  - `node scripts/test-games-qa.js`: **601 / 601 PASSED** (`0` failures)
  - `node scripts/test-game-feel.js --strict`: **375 / 375 PASSED** (`50 / 50 S-Tier`)
  - `node tests/test-domain34-audio-dsp.js`: **8 / 8 PASSED** (`0` failures)
  - `node scripts/test-domain07-hidpi.js`: **12 / 12 PASSED** (`0` failures)
  - `node scripts/test-adversarial-challenger.js`: **102 / 102 PASSED** (`0` failures)
  - **Playwright Chromium (`verify_wave_e.mjs`, `127.0.0.1:0`, `1280x720`, `390x844`, `356x199`, `wave_e_desktop_sheet.png` & `wave_e_mobile_sheet.png` inspected via `read_file`)**: `0` errors and `overflow: false` (`scrollW === innerW`) across all 9 captures for `draw-to-smash`, `cyber-drift`, and `neon-moto`; live `INK ★★★ 91%` bar, surfable wave-crest boost ramps, and canyon mountain/rider HUD verified clean on desktop and `390x844` mobile.
