# BRUTAL 18 — Reflex, Stealth, Co-op & `.io` Arenas Audit

> **Scope**: Live Playwright Boot + Targeted Input Playtests + Active Gameplay Screenshot Inspection (`1280x720`) + Source Forensic Audit  
> **Titles Audited (10)**: `quantum-flapper`, `orbit-dash`, `rhythm-tap`, `shadow-tag`, `dual-circuit`, `grid-claim`, `grid-overload`, `neon-pulse`, `neon-snake`, `singularity-io`  
> **Verdict**: This cohort exposes the worst sins of the catalog: **one 100% fatal launch crash (`neon-snake`)**, **desktop UI leakage (`rhythm-tap`, `shadow-tag`, `singularity-io`)**, **overlapping HUD pills**, **control-hint lies (`dual-circuit`, `grid-overload`)**, **sub-1.5s zero-grace deaths**, and **thin geometric dots/lines floating in pitch-black voids**.

---

## Executive Cohort Scorecard (Uninflated `1–10`)

| Game ID | Portal Title | Start Screen & Identity | Visual Environment Craft | Responsiveness & Controls | HUD & Playtest Stability | Overall |
|---|---|---:|---:|---:|---:|---:|
| `neon-snake` | Slither Surge | 3/10 | 0/10 (Crashes) | 0/10 (Dead) | 0/10 (`TypeError`) | **0.8/10** |
| `grid-claim` | Laser Slicer | 2/10 | 2/10 | 5/10 | 5/10 | **3.5/10** |
| `dual-circuit` | Dual Spark Co-op | 3/10 | 3/10 | 4/10 (`SPACE` lie) | 6/10 | **4.0/10** |
| `shadow-tag` | Phantom Heist | 3/10 | 4/10 | 4/10 (Instant bust) | 3/10 (HUD overlap) | **3.5/10** |
| `rhythm-tap` | Beat Storm | 3/10 | 4/10 | 4/10 (`-8 HP` trap) | 2/10 (Desktop bar leak) | **3.3/10** |
| `quantum-flapper` | Aero Flutter | 3/10 | 3/10 | 5/10 (Zero grace) | 6/10 | **4.3/10** |
| `grid-overload` | Swarm Survivor | 3/10 | 3/10 | 5/10 (DB lie) | 6/10 | **4.3/10** |
| `neon-pulse` | Beat Aim | 3/10 | 4/10 | 6/10 | 6/10 | **4.8/10** |
| `orbit-dash` | Orbit Dash | 3/10 | 4/10 | 5/10 (Zero grace) | 4/10 (Hint overlap) | **4.0/10** |
| `singularity-io` | Cosmic Devourer | 3/10 | 5/10 | 6/10 | 4/10 (Crowd clutter) | **4.5/10** |

---

## 1. `neon-snake` (Slither Surge) — `games/active/neon-snake/index.html` [P0 BROKEN]

### Playtest & Screenshot Evidence (`active_neon-snake_1.png`, `live_probe_50.json`, `probe_v2_results.json:548-575`)
- **100% Fatal Launch Crash**: Clicking `PLAY` (and `NEXORA_RESTART_GAME`) throws an uncaught `TypeError`:
  > `Cannot read properties of null (reading 'state')` (`pageErrors: 2` in Probe 1, `errs: 1` in Probe 2).
- **Root Cause (`lines 170, 584–586, 608`)**:
  - `line 170`: `let audioCtx = null;`
  - `line 585`: `screens.style.display = 'none';` hides the start modal.
  - `line 586`: `if (audioCtx.state === 'suspended') audioCtx.resume().catch(()=>{});` **dereferences `audioCtx` while it is still `null`** — BEFORE `_ensureSnakeAudio()` is ever called and BEFORE `engine.start()` on `line 608`!
- **Visual Result (`active_neon-snake_1.png`)**: Players see a **100% pitch-black dead screen** (`startCanvasNonDarkPct: 0%`, `afterInputCanvasNonDarkPct: 0%`) with frozen `SCORE: 0 / LENGTH: 24` pills and a dead `DASH` button!

---

## 2. `rhythm-tap` (Beat Storm) — `games/active/rhythm-tap/index.html`

### Screenshot & Code Evidence (`active_rhythm-tap.png`, `active_rhythm-tap_1.png`, `lines 184–196`)
- **Desktop Touch Bar CSS Leak (`lines 184–196`)**:
  - `.mobile-touch-bar` declares `display: none;` at `line 185`, then **re-declares `display: flex;` at `line 192`** inside the exact same rule!
  - Result in `active_rhythm-tap_1.png` (`1280x720` desktop): Four huge `[D] [F] [J] [K]` touch buttons (`height: 64px`) float at `bottom: 12px`, `z-index: 30` **directly over the highway judgment receptor bar**, physically obscuring the blue `[D]` note and receptor!
- **Delayed Spawn + Punishing Early-Tap Drain (`live_probe_50.json`, `active_rhythm-tap.png`)**:
  - Notes spawn with a `TRAVEL_TIME (1.6s) + 0.5s = 2.1s` delay before reaching the receptor; tapping keys while settling (`Probe 1`) drained HP via miss penalties into immediate `TRACK FAILED`. Even in `Probe 2` (waiting `2200ms` before tapping `D/F/J/K`), `hudChanged` stayed `false` (`SCORE: 0`) because off-beat taps miss entirely with zero visual tap-feedback ripple on receptors.

---

## 3. `shadow-tag` (Phantom Heist) — `games/active/shadow-tag/index.html`

### Screenshot & Code Evidence (`active_shadow-tag_1.png`, `active_shadow-tag.png`, `lines 70–91, 138–159`)
- **HUD Collision (`active_shadow-tag_1.png`)**: The centered `#objective-banner` pill (`STEP 1: RECOVER SECURITY KEYCARD ALPHA`) sits so close to `#hud` that it **literally clips and overlaps the bottom border of the `INFILTRATION LEVEL: Archive 1` card** at `1280x720`.
- **Desktop Touch Buttons Leaked (`lines 71–91`)**: Three circular mobile buttons (`CROUCH`, `PEBBLE`, `ACTION`) stay permanently visible in the bottom-right on desktop (`1280x720`), duplicating `[C/Shift]`, `[Space]`, and `[E]`.
- **Hair-Trigger Instant Detection (`active_shadow-tag.png`, `probe_v2` `diff: 24.58%`)**: Moving `D + W` at spawn immediately walks into a guard's giant red vision cone (`Archive 1`), triggering `DETECTED & BUSTED!` within ~1.2s with minimal reaction window and sparse grid-line walls (`#04060c`) that lack architectural props (crates, desks, floor tiles).

---

## 4. `dual-circuit` (Dual Spark Co-op) — `games/active/dual-circuit/index.html`

### Screenshot & Code Evidence (`start_dual-circuit.png`, `active_dual-circuit_1.png`, `lines 235, 828`, `edge_case_audit.json:2-6`)
- **Documented Tutorial Lie (`line 235` vs `line 828`)**:
  - Start modal (`line 235`) instructs: `1-Player: Press TAB or SPACE to switch control, or use A/D/W.`
  - `line 828` only binds `Tab`, `e`, `q`, `Shift` (`SPACE` is jump, never bot swap!).
  - Verified empirically in `edge_case_audit.json`: `bot0: "RED (1P)"` -> press `Space` -> `botAfterSpace: "RED (1P)"` -> press `Tab` -> `botAfterTab: "BLUE (1P)"`.
- **Bare Primitive Platformer Art (`active_dual-circuit_1.png`)**:
  - Both bots are tiny rounded `24px` dark squares with 2 white pixel eyes (`1px` cyan/red outline), doors are hollow rounded rectangles with center dots, and platforms are plain grey/blue-lined bars over a `1px` dark graph grid (`CHAMBER 1: ORIENTATION GRID`). Looks like a 10-minute physics prototype, not a finished Poki-tier puzzle platformer.
- **Jargon Spam**: `catalog_static.json` flagged `GRID` + `QUANTUM` (`Quantum Convergence`, `Orientation Grid`).

---

## 5. `grid-claim` (Laser Slicer) — `games/active/grid-claim/index.html`

### Screenshot & Code Evidence (`start_grid-claim.png`, `active_grid-claim.png`, `active_grid-claim_1.png`, `lines 820–918`)
- **Peak Visual Minimalism Failure (`active_grid-claim_1.png`)**:
  - The entire playable arena is a **single 1px cyan wireframe rectangle** over pitch-black `#040814` void, containing 1 glowing cyan player dot and 2 glowing magenta dots (`sparks`). Zero background grid texture, zero territory reveal imagery/pattern underneath, zero wall bevels, zero drone sprite silhouette!
- **Dead Start Backdrop & Broken `<h1>` Semantics (`start_grid-claim.png`, `edge_case_audit.json:228-230`)**:
  - `startNonZeroPct: 0%` — behind the centered `LASER SLICER` card, the canvas is completely blank black (`0.0%` painted pixels).
  - The start card uses a `<div class="modal-title">`, leaving the hidden Game Over `<h1>GAME OVER</h1>` as the document's only `<h1>`.
- **Clumsy Stiff Cut Feel**: `probe_v2` movement + cut yielded only `0.75%` canvas diff (`hudChanged: false` in Probe 2; `Space + Direction` chord is unintuitive on desktop compared to auto-slice on leaving perimeter).

---

## 6. `grid-overload` (Swarm Survivor) — `games/active/grid-overload/index.html`

### Screenshot & Code Evidence (`start_grid-overload.png`, `active_grid-overload_1.png`, `db_control_audit.json:230-242`, `games-db.js:287-318`)
- **Metadata Control Lie**:
  - `portal/metadata/games-db.js` advertises `"Click: Aim & Fire Weapons"`, `"Space: Dash / Dodge"`, `"Dual Virtual Thumbsticks (Move & Aim)"` and lists `["WASD", "Mouse", "Click", "Space"]`.
  - Actual HTML (`lines 1215, 1612`) is **auto-fire Vampire-Survivors style** with a **single** virtual joystick (`joystick`), and pressing `Space` does zero dashing (`inputPixelDiffPct: 0.03%` in `probe_v2`).
- **Generic Neon Void Visuals (`active_grid-overload_1.png`)**:
  - Player is a flat cyan circle with an off-center black pupil; enemies are small magenta circles with tiny blue dots (`1px` line grid with corner dots over `#030712` void); the weapon icon under HEALTH is a raw emoji `🔫` with a tiny cyan `1` badge. Zero distinct alien/bot silhouettes, zero floor biome texture!

---

## 7. `quantum-flapper` (Aero Flutter) — `games/active/quantum-flapper/index.html`

### Screenshot & Code Evidence (`start_quantum-flapper.png`, `active_quantum-flapper.png`, `active_quantum-flapper_1.png`)
- **Derivative Graph-Paper Void (`active_quantum-flapper_1.png`)**:
  - Player is a 3-vertex cyan triangle; pipes are translucent vertical dark bars with flat `#ff007f` magenta horizontal bars at the gap mouths; shards are yellow glowing dots; background is `#030408` with faint grid lines.
- **Unforgiving Spawn Drop (`active_quantum-flapper.png`)**:
  - Clicking `PLAY` drops the drone immediately with zero gentle hover grace period or start-gate visual runway—a player pausing for 0.8s hits the floor (`"Crashed into the barrier."`) before orienting.
- **Chassis Selector Illusion (`start_quantum-flapper.png`)**: 5 pill buttons (`AERO DART`, `NEON FALCON`, `VOID WING`, `SOLAR PHOENIX`, `APEX WING`) clutter the start modal with near-identical dark cyan styling and `NEON`/`VOID` jargon (`catalog_static.json`).

---

## 8. `orbit-dash` (Orbit Dash) — `games/active/orbit-dash/index.html`

### Screenshot & Code Evidence (`start_orbit-dash.png`, `active_orbit-dash.png`, `active_orbit-dash_1.png`)
- **Hint Text Intersects Play Ring (`active_orbit-dash_1.png`)**:
  - At `1280x720`, the outer ring's bottom arc (`y ~ 680px`) passes **directly through** `"TAP SCREEN OR PRESS SPACE TO SWITCH ORBITS"` at the bottom center! The ship's cyan dot trail literally crosses over the `"TO"` in the hint text.
- **Thin Primitives & Instant Collision (`active_orbit-dash.png`)**:
  - Center is one flat radial-gradient blue circle; tracks are 2 thin concentric `1.5px` strokes; hazards are red arc segments (`sweepers`) and green diamonds (`shards`). Switching tracks blindly during the first 1.5s triggers `ORBITAL COLLISION` (`active_orbit-dash.png`).

---

## 9. `neon-pulse` (Beat Aim) — `games/active/neon-pulse/index.html`

### Screenshot & Code Evidence (`start_neon-pulse.png`, `active_neon-pulse.png`, `lines 1102–1180`)
- **Empty Void Backdrop (`active_neon-pulse.png`)**:
  - Osu-style numbered circles (`2`, `3`, `4`) with `#ff00aa` shrinking approach rings render over an almost completely dark (`#03040a`) canvas with faint dark-blue equalizer bars at the bottom edge and a tiny `8px` cyan ring cursor (`lines 1103–1108`).
- **Harsh Timing Penalty on Probe (`probe_v2` `diff: 14.61%`)**: Clicking near targets drops accuracy from `100.0% PERFECT` (`hud0`) straight to `0.0% MISS` (`hud1`) with weak feedback connecting why a click missed vs hit early/late.

---

## 10. `singularity-io` (Cosmic Devourer) — `games/active/singularity-io/index.html`

### Screenshot & Code Evidence (`start_singularity-io.png`, `active_singularity-io_1.png`, `lines 203–260`)
- **Building Pile-Ups & Flat 2D Props (`active_singularity-io_1.png`)**:
  - Top-down skyscrapers render as tilted flat dark squares dotted with tiny yellow window squares and flat red rooftop circles; **several buildings overlap/intersect each other on the bottom-left and top-center**, breaking spatial readability.
- **Crowded HUD Overlaps Arena (`active_singularity-io_1.png`)**:
  - Top-right `DEVOURER MASS` leaderboard card covers a giant chunk of the street (`#1..#9` entries), while an oversized orange `BOOST` mobile circle sits in the bottom-right on desktop (`1280x720`) directly over streets/props.
- **Dead Start Screen (`start_singularity-io.png`)**: Only faint black squares are barely visible behind the heavy modal blur (`COSMIC DEVOURER`), giving no preview of the bustling city devouring hook.

---

## Priority Overhaul Checklist (BRUTAL_18)
1. **P0**: Fix `neon-snake/index.html:586` by calling `_ensureSnakeAudio()` before checking `audioCtx.state` (`if (!audioCtx) _ensureSnakeAudio();`).
2. **P0**: Fix `rhythm-tap/index.html:184-196` duplicate `display: flex` on `.mobile-touch-bar` so touch lane buttons only appear on `(pointer: coarse)` / touchscreens, and add receptor press flashes.
3. **P1**: Fix HUD overlaps in `shadow-tag` (`#objective-banner` top clearance), `orbit-dash` (shrink outer orbit radius above bottom hint text), and `singularity-io` (hide `BOOST` on desktop, prevent overlapping skyscraper spawns).
4. **P1**: Fix tutorial/DB lies in `dual-circuit` (`Space` vs `Tab` text) and `grid-overload` (`games-db.js` auto-fire + single-stick accuracy).
5. **P1**: Give every arena a real bespoke surface environment (tactical blueprint/concrete stealth floors in `shadow-tag`, glowing circuit motherboard + masked under-image reveal in `grid-claim`, sunlit/industrial city blocks in `singularity-io`, dynamic atmospheric parallax sky/corridor in `quantum-flapper`).

---

## Phase 2 Wave A Overhaul Log (Verified Fixes)

- **`games/active/rhythm-tap/index.html` (*Beat Pulse*)**:
  - **Desktop Touch Bar Leak Fixed**: Removed the duplicate trailing `display: flex;` rule on `.mobile-touch-bar`, restoring strict `@media (hover: none) and (pointer: coarse)` gating so `[D] [F] [J] [K]` touch pads never bleed over the desktop `[D]` receptor.
  - **Lead-In & Early-Tap Ergonomics**: Cut dead 2.1s runway lead-in down to a snappy 2-beat groove (`TRAVEL_TIME = 1.25`, `nextNoteSpawnTime` at `max(0.85, SECONDS_PER_BEAT * 2)`), added an early-tap warm-up guard (`hasNearbyNote` within `0.42s` before penalizing `-8 HP`), reset `receptorRings` cleanly in `startGame()`, and dissolved passed notes smoothly past `v > 1.02` so nothing floats under the judgment bar.
  - **Concert Stage Identity**: Rebranded start/UI chrome to *Beat Pulse* (`stage-card`, `stage-title`, `stage-btn`), added sweeping concert stage spotlights, flanking beat-reactive equalizer towers, key-labeled `[D] [F] [J] [K]` receptors, and expanding receptor timing rings.
- **Verification**: `node scripts/test-games-qa.js` (`601/601`), `node scripts/test-game-feel.js --strict` (`375/375`), `node scripts/test-domain07-hidpi.js` (`12/12`), `node scripts/test-adversarial-challenger.js` (`102/102`), plus Playwright Start + Active PNG inspection at `1280x720` and `390x844` (`0` errors, `0` overflow).


---

## Wave A Remediation & Verification Log (`quantum-flapper`)

- **Owner**: `@game-critic-d` (`quantum-flapper` only; other titles in this dossier belong to sibling Wave A/B owners).
- **Changes Applied (`games/active/quantum-flapper/index.html`, *Aero Flutter*)**:
  - Transformed the `#030408` void & `"Quantum Hull"` / `"Plasma Shards"` / `"laser pylon"` copy into a sunlit golden-hour sky sanctuary (`#2c6fb8 -> #6cb6e6 -> #fbd38d -> #fef3c7`) with radiant sun halo, 3 parallax layers (distant mountain ridges, drifting sunlit cumulus clouds with clean multi-arc subpaths, foreground foothills), limestone & burnished-copper sky gates, faceted sun shard gems, and a sculpted biplane/glider silhouette with upper/lower wings, struts, goggles canopy, spinning propeller, and air-ribbon contrail (zero `ctx.shadowBlur`, zero `Math.random()` inside `draw()`).
  - Added a `1.2s` opening glide grace window (`glideGraceTimer` + `TAP / SPACE TO CLIMB` cue until first flap) so players never plunge on frame 1, plus `>= 44px` mobile Start/Hangar/Glider buttons.
  - Replaced dry `sawtooth` BGM & crash beeps with bandpass air-whoosh wingbeat foley (`playWingFlap`), filtered crash thud (`playCrashFoley`), and gentle pentatonic marimba/harp sky ambience.
- **Verification**:
  - Live Chromium Playwright captures at `1280x720` and `390x844` (Start + Active Gameplay) inspected via `read_file`: `0` console/page errors, `overflowX: false`, `0` buttons `< 44px`, `darkPct: 0%` (`brightPct: 61%` desktop / `76%` mobile), cloud puff seam artifact resolved.
  - Automated suites (post-final-edit): `test-games-qa.js` (`601/601`), `test-game-feel.js --strict` (`375/375`), `test-domain07-hidpi.js` (`12/12`), `test-adversarial-challenger.js` (`102/102`).


---

## Wave A Remediation & Verification Log (`neon-snake`)

- **Owner**: `prng-batchb` (`neon-snake`; sibling titles in this dossier owned by other Wave A/B workers).
- **Changes Applied (`games/active/neon-snake/index.html`, *Slither Surge*)**:
  - Fixed P0 `audioCtx.state` `null` crash by calling `_ensureSnakeAudio()` before state check in `initGame()`; fixed `resize()` TDZ ordering; gated `#dash-btn` & `#touch-hint` strictly behind coarse pointer.
  - Replaced the 500-rect per-frame checkerboard & hot-loop `shadowBlur` with offscreen `bgCacheCanvas` sunlit botanical terrazzo courtyard + corner leaves + `releaseRenderCaches()`, leaf/stem orchard fruits, scaled emerald serpent with cast shadows, `cosmeticRand()`, and pentatonic marimba foley + `BiquadFilterNode`.
- **Verification (post-final-edit)**:
  - Automated suites: `node scripts/test-games-qa.js` (`601/601`), `node scripts/test-game-feel.js --strict` (`375/375`), `node scripts/test-domain07-hidpi.js` (`12/12`), `node scripts/test-adversarial-challenger.js` (`102/102`).
  - Live Playwright Chromium (`1280x720` & `390x844`, DPR 2) Start + Active PNGs (`sheet_wave_a_desk.png`, `sheet_wave_a_mob.png`) inspected via `read_file`: `0` console/page errors, `scrollW === innerW` both, live score `10` (desk) / `145` (mob).

---

## Wave B Remediation & Verification Log (`dual-circuit`, `grid-claim`, `grid-overload`, `neon-pulse`, `singularity-io`)

- **Owner**: `@ux-critic-b` (Wave B exclusive ownership per `#128`; zero `portal/**` edits).
- **Changes Applied**:
  1. **`games/active/dual-circuit/index.html` (*Dual Spark Co-op*)**:
     - Fixed the `SPACE` bot-swap tutorial lie (`<h1>` semantic modal title now states `TAB`, `Q`, or `E` to swap, `A/D/W` or `SPACE` to jump).
     - Transformed bare wireframe rails & square boxes into a warm **clockwork & copper-relay workshop**: cached riveted brass-slate backdrop (`ensureBgCache`, `releaseRenderCaches()`), articulated copper & cobalt clockwork bots (rotating dorsal wind-up keys, animated brass feet, recessed visors, filament antenna bulbs, active 1P indicator pip), riveted cast-iron girders, pulsing copper/cobalt relay tracks, cable-driven piston lifts, iris energy gates, and rotating gear extraction capsules with zero hot-loop `shadowBlur`, `cosmeticRand()`, and `BiquadFilterNode`-warmed relay foley.
     - Adjusted mobile `#level-banner` (`top: 96px`) so it sits cleanly below the wrapped `#hud-dock` on `390x844`.
  2. **`games/active/grid-claim/index.html` (*Laser Slicer*)**:
     - Fixed touchscreen laptop control bleed by replacing the JS `ontouchstart` / `maxTouchPoints` check with strict `@media (pointer: coarse)` CSS gating for `#mobile-controls`.
     - Promoted Start screen title to `<h1>` (Game Over to `<h2>`), added a live stained-glass studio render loop during `'START'` so the blurred backdrop is alive on frame 1, and built a **stained-glass & jeweled mosaic studio board** (`bgCacheCanvas`, `mosaicCacheCanvas` clipped into sealed polygons with gilt brass lead-came frames, rotating faceted crystal sentinels with velocity trails, diamond cutter carriage, zero hot-loop `shadowBlur`, `cosmeticRand()`, and filtered crystal foley).
  3. **`games/active/grid-overload/index.html` (*Swarm Survivor*)**:
     - Replaced `"ABYSSAL ARENA SURVIVAL"` / `🔫` emoji slop with **bioluminescent tidepool & coral reef** copy/icons, fixed mobile `@media (max-width: 520px)` `#hud-header` + static `#weapons-tray` wrapping so top-right badges & weapon icons never clip or overlap on `390x844`.
     - Crafted a cached repeating sand-ripple & coral seabed tile (`reefTileCanvas`, `releaseRenderCaches()`), sculpted bathysphere submersible player sprite, distinct sea-creature silhouettes per enemy archetype (medusa jellyfish, crab/trilobite, armored nautilus, crowned manta boss), pearlescent XP orbs, vector horseshoe magnet pickup, `cosmeticRand()`, and lowpass-filtered aquatic foley.
  4. **`games/active/neon-pulse/index.html` (*Beat Aim*)**:
     - Replaced stale `"128 BPM SYNTHWAVE"` / `"Cyber Cosmic Background"` branding with a **128 BPM Concert Stage** (sweeping spotlights, horizon equalizer bars, chrome-rimmed percussion drum-pad targets, zero hot-loop `shadowBlur`).
     - Expanded `scheduleMusicLoop` from a single repetitive loop into a 3-section concert progression (`intro`, `chorus`, `bridge`, `finale` with turnaround snare fills & double hats), positioned `#judgementDisplay` cleanly clear of top HUD (`top: 19%`), and distinguished `EARLY` / `LATE` / `MISS` timing feedback.
  5. **`games/active/singularity-io/index.html` (*Cosmic Devourer*)**:
     - Fixed desktop `#btn-boost` leak (`display: none;` gated strictly to `@media (pointer: coarse)`) and widened mobile `.lb-header` spacing (`gap: 8px; min-width: 126px`).
     - Rewrote `spawnCityProps()` & `addRandomProp()` to anchor buildings/fountains/trees inside city blocks (`CELL = 320`, `ROAD = 60`) with minimum radial separation (zero overlapping skyscraper pile-ups) and align vehicles to road lanes; pre-populated diorama on boot behind Start modal.
     - Upgraded `drawCityGrid` & `drawCityProps` to a **sunlit miniature diorama city & park world** (`cityTileCanvas` repeating pattern with green parks, sidewalks, crosswalks, yellow centerlines; z-sorted buildings with helipads/skylights/AC units; zero hot-loop `shadowBlur`; filtered bass foley).
- **Verification (post-final-edit)**:
  - Automated suites: `test-domain07-hidpi.js` (`12/12` passed); `test-games-qa.js` (`599/601` catalog, 100% pass across all 5 owned games; 2 failures in concurrent `cosmic-swarm`/`glitch-typing`), `test-game-feel.js --strict` (`5/5` owned at `7/7 S-TIER`; `348/350` Tier 1), `test-adversarial-challenger.js` (`99/102`, all 5 owned passed Challenge 5).
  - Real Chromium Playwright (`1280x720` & `390x844` Start + Active Gameplay captures across all 5 owned titles, inspected via `read_file` on `wave_b_desktop_sheet.png` & `wave_b_mobile_sheet.png`): `0` console errors, `0` page errors, `0` horizontal overflow, `h1Visible: true`, `desktopHiddenOk: true`.


---

## Wave B Remediation & Verification Log (`shadow-tag`, `glitch-typing`, `orbit-dash`)

- **Owner**: `@portal-hydration` (Phase 2 Wave B exclusive ownership per `#127` / `#136`; zero `portal/**` edits).
- **Changes Applied**:
  1. **`games/active/shadow-tag/index.html` (*Shadow Tag*)**:
     - Upgraded the dark grid void to a **Moonlit Grand Museum Heist**: cached offscreen `getMuseumCache()` (`releaseRenderCaches()` purge on destroy/`contextlost`), alternating moonlit marble tiles, crimson velvet gallery runners with gold trim, skylight shafts, beveled gallery walls, ornate pillars, glass artifact display cases, curator lockers, brass keycard pedestal, articulated caped burglar & flashlight guards, zero hot-loop `shadowBlur`, SVG status/action icons replacing raw OS emojis, and filtered footstep/alert/door foley.
     - Fixed `#objective-banner` HUD clearance (`hudBottom: 63, objTop: 74` desktop; `48, 58` mobile), strictly gated `#mobile-controls` to coarse-pointer viewports (`mobCtrlVis: "none"` desktop / `"block"` mobile), added `spawnGraceTimer = 1.6` + `0.35s` sight `spotCharge` ramp (`earlyBust: false`), and fixed `_rebaseShadowTagClock`.
  2. **`games/active/glitch-typing/index.html` (*Type Defense*)**:
     - Scrubbed `.cyber-*` CSS slop (`bastion-card`, `btn-bastion`), strictly gated `#keyboard` behind `@media (hover: none) and (pointer: coarse)` (`kbDisplay: "none"` desktop / `"flex"` mobile), replaced matrix rain with **Twilight Brass Sky Bastion Defense** (`getSkyBastionCache()`, `releaseRenderCaches()`, drifting twilight clouds, stone/brass battlement wall, rotating twin-barrel brass arc-cannon, hovering clockwork airship word drones with `#fef3c7` parchment placards & dark ink, zero `shadowBlur`, bandpass mechanical typewriter clack + arc-cannon foley).
     - Fixed `skyCacheKey` TDZ ordering and adjusted `spawnDrone()` vertical entry (`y = 98` + smooth `d.age / 0.35` fade-in) so airship hulls & parchment placards materialize cleanly below the top `#hud` scoreboard pill on `390x844` mobile and `1280x720` desktop.
  3. **`games/active/orbit-dash/index.html` (*Orbit Dash*)**:
     - Replaced dark blue void with a **Warm Twilight Astronomical Brass Orrery**: brightened `getOrreryCache()` twilight plum-indigo sky & golden sun halo (`releaseRenderCaches()` purge on destroy/`contextlost`), engraved brass degree bezel, equatorial planetary sun core, rotating gimbal moonlet, dual orbital brass tracks cleared from top HUD (`54px`) and bottom hint (`54px`), spiked mines, solar-flare barriers, faceted emerald gems, ivory/brass shuttle, zero hot-loop `shadowBlur`, and filtered chime/gong foley.
     - Fixed `earlyDead` in `startGame()` by extending `spawnGraceTimer = 1.8`, placing the 2 opening obstacles at `[Math.PI * 1.28, Math.PI * 1.68]` (opposite orbits well ahead of spawn `0`), and capping live replenishment at `obstacles.length < 4` (`earlyDead: false` across desktop & mobile).
- **Verification (post-final-edit)**:
  - Automated suites: `node scripts/test-games-qa.js` (**601 / 601 PASSED**), `node scripts/test-game-feel.js --strict` (**375 / 375 PASSED**, **50 / 50 S-Tier**), `node scripts/test-domain07-hidpi.js` (**12 / 12 PASSED**), `node scripts/test-adversarial-challenger.js` (**102 / 102 PASSED**).
  - Live Chromium Playwright captures (`1280x720` desktop & `390x844` mobile, DPR 2; Start + Active Gameplay inspected via `read_file`): `errs: []`, `ovfX: false` (`scrollW === innerW`), `smallBtns: []`, `earlyBust: false`, `earlyDead: false`, coarse-pointer gating verified (`none` desktop / `block`/`flex` mobile), and zero HUD overlap across all 3 titles.

---

## Wave E Forensic Findings (`singularity-io`, `territory-io`, `glitch-typing`, `pixel-gridiron`, `void-ping`)

*(Appended prior to Wave E code modifications per Critique-First invariant.)*

### 1. `games/active/singularity-io/index.html` (*Cosmic Devourer*)
- **`WE-18-01` [HIGH — Homogeneous AI Black Holes & Static Late-Match Mass Economy] (`L426-508`, `L780-925`)**: AI rival black holes (`aiHoles`) share uniform movement logic without a terrifying **Rival Titan Gravity Vortex** rival pulling nearby small props and chasing top contenders, and the final 60s of the 2-minute match lacks high-stakes **Golden Vault Relic clusters** (+mass burst) or continuous warm gravitational resonance/relic-chime audio (`L435-508`).

### 2. `games/active/territory-io/index.html` (*Hex Arena*)
- **`WE-18-02` [HIGH — Static Territory Loop & Predictable Bot Patrols] (`L436-518`)**: Once territory borders stabilize, the arena lacks a contested focal objective (**King-of-the-Hill Crown Shrine** awarding `2x` territory trickle while held) and flanking trail-cut intelligence among bots; `playSound('claim')` triggers a single triangle ramp without shrine-capture harmonic resonance.

### 3. `games/active/glitch-typing/index.html` (*Type Defense*)
- **`WE-18-03` [HIGH — Single-Stage Words Only, Missing Slow-Mo Chrono & Typewriter Thock] (`L400-455`, `L651-695`)**: Falling airship drones (`FallingDrone`) use single plain strings without multi-stage **Armored Boss Shield Words** (2-stage hyphen/shield break), lack an active **Overdrive Chrono Slow-Mo** bar triggered via streak/combo, and `SoundSys.typeLaser` (`L426-431`) relies solely on a `1.9kHz` high burst without a warm wooden bottom-out thock (`190Hz` bandpass/lowpass body).

### 4. `games/active/pixel-gridiron/index.html` (*Gridiron Blitz*)
- **`WE-18-04` [HIGH — Quiet Stadium Celebrations] (`L571-695`, `L1070-1095`)**: `playSound('touchdown')` (`L667-684`) plays 4 thin unaccompanied `'triangle'` notes with **no stadium crowd roar noise swell** and **no warm filtered brass fanfare chords** (`BiquadFilter` horn harmonics); First Downs (`L1083-1095`) have visual floating text without celebratory crowd/brass punch.

### 5. `games/active/void-ping/index.html` (*Void Ping*)
- **`WE-18-05` [HIGH — Single AI Match Loop & Under-Exploited Paddle Spin Curve] (`L490-608`, `L730-800`)**: Players face a single static opponent without a **3-Rival Tournament Ladder** (`Challenger -> Tactician -> Grandmaster`) progression, Magnus curve-spin velocity lacks overt lateral paddle-velocity curve/trail visual + acoustic ping-pock wood resonance, and `playAudio('smash')` (`L532-547`) uses an unfiltered `'sawtooth'` oscillator.

### Wave E Remediation & Verification Log (Post-Final-Edit)
- **`singularity-io/index.html` (*Cosmic Devourer*)**: Upgraded `"Titan"` (`isTitanVortex: true`) to a **Rival Titan Gravity Vortex AI** with `4.4x` radius pull halo and `580px` hunter range, added **Golden Vault Relic clusters** (`VAULT_RELIC_ARCHETYPE`) spawning in the final 60s (`<= 60s` and `<= 30s`) for `+360` pts and `2.4x` area mass bursts, plus deep sub-bass gravity + crystalline vault chord audio (`playSound('relic')`).
- **`territory-io/index.html` (*Hex Arena*)**: Added 3 rotating golden **King-of-the-Hill Crown Shrine zones** (`CROWN_SHRINES`) awarding `2x` perimeter tile trickle and score ticks while held, smarter flanking lead-prediction AI (`updateBotAI`), fifth-harmonic capture chimes (`playSound('claim')`), and royal shrine fanfare (`playSound('shrine')`).
- **`glitch-typing/index.html` (*Type Defense*)**: Added 2-stage **Armored Boss Shield Words** (`ARMORED_BOSS_PAIRS`: shattering stage 1 shield awards `+120` and exposes inner parchment word), **Overdrive Chrono Slow-Mo** HUD meter (`#chronoStat`, `4.5s` `0.36x` slow-mo via `Tab`/`Enter` or click at `100%`), and dual-layer **mechanical keycap clack + woody thock** foley (`SoundSys.typeLaser`).
- **`pixel-gridiron/index.html` (*Gridiron Blitz*)**: Upgraded `'touchdown'`, `'firstDown'`, and `'kickGood'` audio with a shaped pink-noise **Stadium Crowd Roar** (`bandpass` `520 -> 980 -> 420Hz`) and **warm lowpass-filtered brass horn fanfare chords**.
- **`void-ping/index.html` (*Void Ping*)**: Enhanced lateral paddle-velocity **Curve-Spin Physics** (`0.028` velocity transfer + `0.85` Magnus bend + violet curve ribbon trail), added the **3-Rival Tournament Ladder** (`Challenger -> Tactician -> Grandmaster` advancing on victory with `LADDER` / `RIVAL X/3` HUD), and upgraded `'hit'`/`'smash'` with authentic celluloid-ball ping + wooden blade pock + filtered smash thwack.
- **Verification (post-final-edit)**: `test-codebase.js` (`1118/1118`), `test-games-qa.js` (`601/601`), `test-game-feel.js --strict` (`375/375`, `50/50 S-Tier`), `test-domain07-hidpi.js` (`12/12`), `test-domain34-audio-dsp.js` (`8/8`), `test-adversarial-challenger.js` (`102/102`), plus Chromium Playwright (`verify_wavee.mjs`, `127.0.0.1:0` across `1280x720`, `390x844`, `356x199`: `5/5` `errs: 0`, `ovf: false`, `ctaFits: true/true/true`, `changed: true`) and all Start/Active PNGs visually inspected via `read_file`.
