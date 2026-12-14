# BRUTAL_09 — Flagship Runners: Velocity, Gravity & Phase Visual & Gameplay Audit

**Scope**: `cyber-runner`, `gravity-shift`, `neon-grid-runner`  
**Audit Method**: Headless Chromium live captures at `1280x720` (`deviceScaleFactor: 2`, `2560x1440` backing store) for Start Modal + Active Gameplay (`capture_brutal_09_12.mjs`, zero console/page errors across all 3), followed by line-level forensic inspection of `games/active/<id>/index.html`.  
**Phase 1 Rule**: Critique only — zero code modifications applied.

---

## Executive Summary & Unsparing Scorecard

All three flagship runners suffer from severe visual poverty, geometric perspective errors, or broken HUD/world cohesion that immediately shatter any "AAA arcade runner" illusion within 1 second of pressing Play:

- **`cyber-runner` ("Velocity Sprint") has a mathematically inverted 3D Y-projection (`index.html:1085`)**: the track forms an **upside-down V-funnel** pointing downward from the horizon (`z=0` at `H * HORIZON_RATIO`, `z=1200` near the bottom edge!), leaving the runner standing at the top vanishing apex while 65% of the viewport outside the triangle is dead `#120624` purple void.
- **`gravity-shift` ("Gravity Runner") renders 85% empty navy stripe void (`index.html:799-819`)** with stick-leg silhouette avatars clustered in a synchronized 15m-spaced train (`index.html:1008-1015`), an invisible static Start backdrop, and an active **`100m` telemetry contradiction** between the top-left HUD (`1375m`) and top-right leaderboard (`1475m`).
- **`neon-grid-runner` ("Phase Runner") traps the player inside a narrow central rail corridor (~38% screen width)** flanked by vast pure-black margins, where bright `#00f3ff` solid guideway slabs wash out the tiny dark stick-figure avatar on a hoverboard.

| Title (`id`) | Visual Craft | World & Depth | Silhouette & Juice | HUD & Polish | Overall | Primary Fatal Defect |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **Velocity Sprint** (`cyber-runner`) | **2 / 10** | **2 / 10** | **3 / 10** | **4 / 10** | **2.8 / 10** | Inverted `project()` Y-axis flips 3D runway upside down (`:1085`) |
| **Gravity Runner** (`gravity-shift`) | **2 / 10** | **1 / 10** | **3 / 10** | **4 / 10** | **2.5 / 10** | 85% empty vertical-stripe void; `100m` HUD vs leaderboard mismatch (`:981` vs `:1019`) |
| **Phase Runner** (`neon-grid-runner`) | **4 / 10** | **3 / 10** | **3 / 10** | **5 / 10** | **3.8 / 10** | Harsh cyan track slab glare + 60% empty black lateral margins (`:1197-1263`) |

---

## 1. `cyber-runner` — "Velocity Sprint" (`games/active/cyber-runner/index.html`)

### Live Screenshot Evidence (`cyber-runner_start.png`, `cyber-runner_active.png`)
- **Start Screen**: Generic dark `#0b1120` centered card with glowing cyan border and two oversized rounded buttons (`START SPRINT`, `UPGRADE STATION`) over a heavily blurred, barely legible backdrop.
- **Active Gameplay (`165m`)**: Immediately visible catastrophic perspective inversion. The 3-lane track's wide end sits **at the top horizon**, with lane dividers converging *downward* toward a point near the bottom center (`y ≈ 640px`), while the player character stands at the horizon seam (`y ≈ 270px`) with a crimson horizontal bar slicing right through head level. Both left and right ~30% flanks below the horizon are empty flat `#120624` dark purple. Touch arrow buttons (`▼`, `▲`) remain visible in the bottom-right corner on a `1280x720` desktop viewport.

### Exact Code Defects & Line Citations
1. **`DEF-09-01` [CRITICAL — Inverted 3D Perspective Y-Projection] (`games/active/cyber-runner/index.html:1081-1087`)**:
   ```js
   const scale = fov / (fov + z);
   const px = W / 2 + x * scale;
   const py = H * HORIZON_RATIO + y * scale + (H * (1 - HORIZON_RATIO)) * (1 - scale);
   ```
   Because `scale = 1.0` at `z = 0` (near camera) and `scale = 0.189` at `z = 1200` (far horizon), `(1 - scale)` equals `0` at `z = 0` and `0.811` at `z = 1200`. Thus `z = 0` maps upward to `H * HORIZON_RATIO` (`y = 273px`) while `z = 1200` maps *downward* to `y = 636px`! Meanwhile `px` multiplies `x * scale` correctly (narrow at `z=1200`, wide at `z=0`), producing a geometrically impossible downward V-cone where lanes narrow as they approach the bottom of the screen.
2. **`DEF-09-02` [HIGH — Primitive Stick-Leg Box Runner & Flat Barrier Geometry] (`:1672-1765`)**:
   - Runner (`:1751-1765`) is a plain `#0f` cyan rectangle (`24x30`), black rectangle head (`18x14`), white 4px visor slit, and two 4px stroked lines for legs; jumping (`:1742-1748`) collapses the entire character into a spinning 28x28 square!
   - Low/high barriers (`:1675-1700`) are flat unshaded `#ff2244` / `#ff007f` `fillRect` boxes with zero volumetric side faces, hazard chevrons, or floor cast shadows.
3. **`DEF-09-03` [MEDIUM — Lifeless Flat Skyscraper Row & Dead Side Margins] (`:1490-1540`)**:
   - Buildings (`:1490-1536`) are uniform dark rectangles pinned along `H * HORIZON_RATIO` with tiny 4x4 grid windows (`wx` left/right edges only) and raw 9px rooftop labels (`CORE`, `RUN`), with zero mid-ground bridge structures, elevated monorails, volumetric fog banks, or roadside edge buildings framing the rooftop corridor.
4. **`DEF-09-04` [MEDIUM — Desktop Touch Button Bleed]**:
   - On-screen `▼` and `▲` lane/action buttons render visibly at `1280x720` non-touch desktop (`cyber-runner_active.png` bottom-right).

### Remediation Blueprint (`cyber-runner`)
- Fix `project(x, y, z)` (`:1085`) so `z = 0` maps to the near camera ground (`py = H * 0.92 + y * scale`) and `z -> ∞` converges cleanly onto `H * HORIZON_RATIO` (`py = H * HORIZON_RATIO + (H * (0.92 - HORIZON_RATIO) + y) * scale`), instantly flipping the corridor into proper forward-receding 3D chase perspective.
- Build a proper multi-layer twilight rooftop deck: asphalt/panel surface texture with scrolling edge neon parapets, flanking lower-tier parallax rooftops filling the left/right margins, articulated cyber-sprint silhouette (leaning torso, trailing scarf/thruster ribbon, knee-jointed legs, tuck roll pose on jump instead of a spinning square), and extruded 3D laser pylons with holographic hazard stripes.
- Gate touch button DOM visibility strictly behind `matchMedia('(pointer: coarse)')` or first touch event.

---

## 2. `gravity-shift` — "Gravity Runner" (`games/active/gravity-shift/index.html`)

### Live Screenshot Evidence (`gravity-shift_start.png`, `gravity-shift_active.png`)
- **Start Screen**: A centered generic modal (`GRAVITY RUNNER`, `ENTER RACE`) floating over an **almost completely black/dark-navy blank void** — zero attract-mode runners, zero parallax tunnel, zero visual preview of gravity-flip gameplay.
- **Active Gameplay (`1375m`)**: ~85% of the viewport between the thin top ceiling beam and bottom floor beam is empty `#040714 -> #081128` vertical-striped void! All 7 AI racers are bunched pixel-tight at the exact same x-cluster along the top pink bar, looking like tiny colored stick-figure icons (`cyan`, `orange`, `blue`, `purple`, `green`, `yellow`, `pink`), while the player sits alone near the bottom-left edge above a wide pit. A `SUPER BOOST! ⚡` text floats on the bottom-left while a large dark hint pill (`[SPACE] / [CLICK / TOUCH] TO FLIP GRAVITY (GROUNDED ONLY)`) sits across the bottom-center gap.

### Exact Code Defects & Line Citations
1. **`DEF-09-05` [HIGH — 100m Telemetry Desync Between HUD & Leaderboard] (`games/active/gravity-shift/index.html:981` vs `:1019`)**:
   - `updateLeaderboard()` (`:981`) renders `Math.floor(r.x) + 'm'` (`1475m` for `1. YOU` in `gravity-shift_active.png`).
   - `loop()` (`:1019`) sets `runDistance = player.x - 100;` and writes `1375m` to `#ui-dist`. Players simultaneously see `1375m` top-left and `1. YOU 1475m` top-right!
2. **`DEF-09-06` [HIGH — Cloned AI Train Physics] (`:1008-1015`)**:
   - Every racer advances by `(curSpeed * rSpeedMult) * dtClamped` where `curSpeed` already uses `player.boostTimer > 0` (`:1007-1008`)! Because no per-racer speed variance, drafting, or obstacle slowdown exists cleanly, the 7 AI runners march in a rigid 15px-staggered cluster (`1394m, 1379m, 1364m, 1349m, 1334m, 1319m, 1304m` in the live screenshot).
3. **`DEF-09-07` [CRITICAL — 85% Empty Mid-Screen Void & Crude Stick Silhouettes] (`:799-855`, `:910-930`)**:
   - `drawBackdrop()` (`:799-819`) paints only a flat dark vertical gradient plus faint `rgba(0, 243, 255, 0.05)` 1px vertical lines (`gridSize = 60`). Between `floorPlatforms` and `ceilingPlatforms` there are zero parallax girders, zero magnetic rail conduits, zero speed streaks, zero depth layers, and zero atmospheric nebula/reactor core lighting.
   - Racers (`:910-930`) are 12x14 rectangles + 6px circles + 3px straight line legs — utterly indistinguishable from a 2012 prototype.
4. **`DEF-09-08` [MEDIUM — Dead Static Start Backdrop] (`:1063-1066`)**:
   - `gameState = 'START'` never runs an idle camera/runner attract loop, leaving `gravity-shift_start.png` pitch black around the modal.

### Remediation Blueprint (`gravity-shift`)
- Unify distance readout (`runDistance = Math.max(0, Math.floor(player.x - 100))`) across both `#ui-dist` and `updateLeaderboard()`.
- Decouple AI racer speeds (`r.baseMult` + rubber-banding + boost-pad interaction) so racers overtake, split between ceiling and floor routes, and spread dynamically across the screen.
- Transform the empty tunnel interior into a multi-depth industrial mag-lev reactor corridor: 3 parallax background layers (distant neon skylines/server monoliths, mid-ground diagonal structural trusses and glowing gravity-field emitters, foreground speed-warp lines) plus beveled metallic platform caps with caution stripes, thruster jetpacks, and ribbon trails behind every racer.
- Run a live AI attract-mode camera scroll behind `#modal-start` (subtle backdrop blur `<= 4px` or clean dim so the world breathes on Frame 0).

---

## 3. `neon-grid-runner` — "Phase Runner" (`games/active/neon-grid-runner/index.html`)

### Live Screenshot Evidence (`neon-grid-runner_start.png`, `neon-grid-runner_active.png`)
- **Start Screen**: Blurred synthwave sun visible faintly behind a standard dark card (`PHASE RUNNER`, `PLAY`, skin pills `Laser Blade` / `Plasma Arc` / `Quantum King`).
- **Active Gameplay (`84 m`)**: Top half shows a crisp retro sliced sun above a uniform repetitive fence of dark vertical rectangles (`42px` wide blocks with sparse 2.5px cyan/pink pixels). Below the horizon lies a massive dark `#070b14` slab occupying ~62% of the horizontal viewport width on the left and right edges, squeezing gameplay into a narrow central rail bridge (`[-1.6, 1.6]`). On that bridge, bright cyan track sleepers/slabs flood the lane foreground with flat `#00ffff` glare right underneath the tiny black-and-cyan runner icon and yellow-headlight rectangular trains.

### Exact Code Defects & Line Citations
1. **`DEF-09-09` [HIGH — Blinding Flat Cyan Track Slab Glare & Crude Obstacles] (`games/active/neon-grid-runner/index.html:1229-1242`, `:1447-1595`)**:
   - `drawWorld()` renders bright `#00f3ff` induction ties with huge line widths (`isPulse ? 3 : 1.5` multiplied by `tieScale * 25` on line `1237` -> up to **75px thick solid cyan bars** in the foreground!!). That explains the blinding solid `#00ffff` blocks swallowing the bottom of the rail bed in `neon-grid-runner_active.png`, obliterating contrast under the player and coins!
   - `drawObstacle()` trains (`:1447+`) are flat dark boxes with 2 yellow headlights and a magenta bumper strip; no windshields, roof pantographs, side paneling, or motion-streak headlights.
2. **`DEF-09-10` [MEDIUM — Repetitive Procedural Monolith Horizon & Empty Side Voids] (`:1146-1195`)**:
   - `bldgW = 42` loop (`:1147-1179`) draws an unbroken, monotonous wall of equal-width blocks across the entire horizon with zero multi-layer parallax or silhouette gaps, and below `horizonY` (`:1189-1194`) everything outside `[-1.6, 1.6]` is flat near-black emptiness (`groundGrad` with zero side grid, canyon edges, or light pylons).
3. **`DEF-09-11` [MEDIUM — Small Low-Contrast Runner Silhouette] (`:1647-1675`)**:
   - Hoverboard rider is tiny (`#0f172a` dark jacket with thin 2px outline on top of a neon cyan oval) sitting on top of those giant cyan ground flashes, making the player's stance/jump height hard to read at speed.

### Remediation Blueprint (`neon-grid-runner`)
- Cap `tieScale` stroke thickness (`Math.min(8, Math.max(1, ...))`) and darken rail bed surface values (`#0b1528` with crisp `2px` pulse rails instead of `75px` cyan bars) so coins, trains, and the rider pop with clean luminance hierarchy.
- Add receding horizon grid lines + cantilevered neon catenary arches / trackside speed pylons spanning into the left/right ground flanks so the full `1280x720` frame feels like a high-speed maglev canyon rather than a tiny central strip in black space.
- Upgrade player rig with articulated leaning limbs, contrasting visor/shoulder armor highlights, and detailed armored freight/bullet train cars with glowing side vents and angled windshields.


---

## Wave A Remediation & Verification Log (`cyber-runner`)

- **Owner**: `prng-batchb` (`cyber-runner`; sibling titles in this dossier owned by other Wave A/B workers).
- **Changes Applied (`games/active/cyber-runner/index.html`, *Velocity Sprint*)**:
  - Fixed inverted 3D `project(x, y, z)` Y-axis projection (`horizonY + ((groundNearY - horizonY) + y) * scale`) and gated `#mobile-controls` / `#touch-thumbstick-zone` strictly behind `@media (pointer: coarse)` / `.touch-active` (`mobileControlsVis: "none"` on desktop, `"flex"` on mobile).
  - Scrubbed `.cyber-*` CSS & `NEX` / `2099` / `CORE` sign slop; rebuilt atmosphere into a golden sunset twilight metropolitan skyline (`buildingsFar` + `buildings`, sun disc gap), full-width flanking rooftop decks with beveled concrete/amber parapets, 3D caution barriers & skyline hover drones, and an articulated runner with billowing scarf + vault/slide poses.
  - Added rhythmic filtered footstep/synth foley, `cosmeticRand()`, and `releaseRenderCaches()`.
- **Verification (post-final-edit)**:
  - Automated suites: `node scripts/test-games-qa.js` (`601/601`), `node scripts/test-game-feel.js --strict` (`375/375`), `node scripts/test-domain07-hidpi.js` (`12/12`), `node scripts/test-adversarial-challenger.js` (`102/102`).
  - Live Playwright Chromium (`1280x720` desktop & `390x844` mobile, DPR 2) Start + Active PNGs (`sheet_wave_a_desk.png`, `sheet_wave_a_mob.png`) inspected via `read_file`: `0` console/page errors, `scrollW === innerW` on both viewports, active progress `87m` (desk) / `90m` (mob).


---

## Wave B Remediation & Verification Log (`gravity-shift`, `neon-grid-runner`)

### 1. `games/active/gravity-shift/index.html` (*Gravity Runner*)
- **HUD / Leaderboard Sync & AI Pacing**: Unified distance readout across `loop()` and `updateLeaderboard()` (`Math.max(0, Math.floor(r.x - 100))`), decoupled AI speeds via persistent `aiPace` and soft gap rubber-banding, and added an active attract-mode scrolling background on `'START'`.
- **Visual Craft & Zero `shadowBlur`**: Replaced dark `#050510` empty void with a twilight sky-citadel corridor (`drawBackdrop` + `drawCourse`): sunset horizon halo, grounded citadel towers with lit windows over a distant skyline ridge, diagonal corridor trusses, beveled decks, and articulated caped sprinters (zero hot-loop `shadowBlur`).
- **Audio & Responsive Fit**: Added bandpass air-whoosh gravity foley (`getGsNoise`) layered over warm triangle chimes, shortened mobile `#tap-hint` so `390x844` renders without ellipsis truncation, and ensured `minBtnH: 44` (`356x199` start button visible, `0px` horizontal overflow).

### 2. `games/active/neon-grid-runner/index.html` (*Phase Runner*)
- **Glare Elimination & Corridor Craft**: Clamped perspective sleeper line width (`Math.min(4.5, ...)`), fixed consecutive `arc()` subpath chords on train headlights, replaced pitch-black sky and repetitive fence with a sunset horizon disc, varied glass-rooftop skyline, and elevated flanking decks spanning full viewport width.
- **Sprinter & Audio Polish**: Upgraded `drawPlayer` to an articulated hover-sprinter with flowing scarf and boots, and added bandpass noise whooshes + warm triangle bass (`playFilteredSwoosh`).

### 3. Post-Final-Edit Verification
- **`test-games-qa.js`**: Both titles passed `12/12` checks (`600/601` catalog; 1 unrelated failure in `glitch-typing`).
- **`test-game-feel.js --strict`**: Both titles scored `7/7 S-TIER` (`349/350` catalog).
- **`test-domain07-hidpi.js`**: `12/12` passed.
- **`test-adversarial-challenger.js`**: Both titles passed Challenge 5 (`100/102` catalog).
- **Real Chromium Playwright (`1280x720`, `390x844`, `356x199`)**: `0` console/page errors, `overflowX: false`, `minBtnH: 44`, `startBtnVisible: true`, visual PNGs inspected via `read_file`.


---

## Wave E Forensic Pre-Overhaul Audit (`quantum-flapper`, `neon-grid-runner`, `shadow-tag`, `grapple-node`)

Before implementing Wave E enhancements, static and runtime line inspection identified the exact remaining gameplay loop and acoustic gaps across these four titles:

1. **`games/active/quantum-flapper/index.html` (*Aero Flutter*)**:
   - **Static Sky-Gate Gaps (`L848–871`, `L942–982`)**: `spawnPipe()` spawns fixed `topHeight` / `bottomY` columns with zero vertical oscillation at higher scores, and `update()` includes zero rising/sinking wind updraft currents for aerial recovery or routing dilemmas.
   - **Understated Slipstream Combo Hook (`L957–981`)**: Near-misses already increment `combo` (`combo++`) and add `runShards`, yet lack a visible live **Slipstream Combo Multiplier banner/aura** and escalating score payout on consecutive gate passes/grazes.

2. **`games/active/neon-grid-runner/index.html` (*Phase Runner*)**:
   - **Unfiltered BGM & Monotone Pre-300m Obstacle Mix (`L344–415`, `L616–701`)**: `playTone()` routes oscillators directly to `getAudioBus()` without a `BiquadFilter` lowpass envelope, and `stepSynthwaveBGM()` lacks crisp filtered noise snare backbeats; meanwhile `spawnWorldPattern()` spawns only static `TRAIN` / `HURDLE_LOW` / `BARRIER_HIGH` lanes past `300m`, missing **Express Lane Hazard Warnings** (telegraphed high-speed express bullet trains) and **hover-ramp jump sections** launching the rider onto upper coin arcs.

3. **`games/active/shadow-tag/index.html` (*Shadow Tag*)**:
   - **No Active Evasion Gadget (`L1104–1151`)**: Players only have crouch (`Shift`) and pebble lures (`throwPebbleAt`) — there is no **Decoy Holo-Clone / Smoke-Decoy** emergency stealth gadget on cooldown to break guard pursuit or camera lock.
   - **Predictable Fixed-Pivot Cameras (`L1255–1275`)**: Cameras sweep back and forth along walls without central **Rotator Spotlight Cones** sweeping `360°` across later museum galleries (`level >= 2`), and stealth tension lacks lowpass suspense bass/chime cues.

4. **`games/active/grapple-node/index.html` (*Slingshot Orb*)**:
   - **Linear Bounce Scoring & Static Goals (`L489–559`, `L768–820`)**: Levels only feature line-segment rebound rails and fixed targets with zero **2x/3x Score Multiplier Pin Bumpers** or **moving Golden Goal Pockets** in mid/late stages, and `playBandSnap()` (`L255–266`) needs richer acoustic rubber-sling tension + filtered wood/brass bounce harmonics.

---

## Wave E Remediation & Verification Log

### Implemented Overhauls (Strictly Owned 4 Titles)
1. **`games/active/quantum-flapper/index.html` (*Aero Flutter*)**:
   - Added oscillating moving gate columns (`moving: true` unlocked past gate 4), vertical updraft/gust wind currents (`windCurrents` + animated `windLeaves` trails), and a live Slipstream Near-Miss Combo multiplier aura (`slipstreamPulse`) with escalating `SLIPSTREAM {N}X!` score popups.
2. **`games/active/neon-grid-runner/index.html` (*Phase Runner*)**:
   - Routed `playTone()` through a dynamic `BiquadFilter` lowpass envelope and upgraded `stepSynthwaveBGM()` with `480Hz` lowpass bass + filtered noise snare backbeats.
   - Added post-`300m` Express Lane Hazard Warnings (`EXPRESS!` bullet trains) and Hover-Ramp jump sections launching the runner onto upper coin arcs.
3. **`games/active/shadow-tag/index.html` (*Shadow Tag*)**:
   - Implemented Holo-Clone / Smoke-Decoy gadget (`triggerSmokeDecoy()` via `KeyQ`/`KeyX`, double-tap `Shift`, or crouching `Space`; 9s cooldown, 1.8s smoke cloak, decoys lure nearby guards).
   - Added `360°` Rotator Spotlight Cones (`rotator: true`) across `Archive 2+` wings and lowpass suspense tension pulse cues (`SoundSys.tensionPulse()`).
4. **`games/active/grapple-node/index.html` (*Slingshot Ricochet*)**:
   - Added `2x`/`3x` circular Score Multiplier Pin Bumpers (`pinBumpers` + `shotMult` boost), moving golden goal pockets along rail slots (`Levels 2–10`), cached `_gnNoiseBuf` acoustic rubber-sling snap (`playBandSnap()`), and `min-height: 44px` mobile `.btn` sizing.

### Post-Final-Edit Verification Ledger
- `node scripts/test-codebase.js`: **1118 / 1118 passed** (`0` failures)
- `node scripts/test-games-qa.js`: **601 / 601 passed** (`0` failures)
- `node scripts/test-game-feel.js --strict`: **375 / 375 passed (`50 / 50 S-TIER`)** (`0` failures)
- `node scripts/test-domain07-hidpi.js`: **12 / 12 passed** (`0` failures)
- `node tests/test-domain34-audio-dsp.js`: **8 / 8 passed** (`0` failures)
- `node scripts/test-adversarial-challenger.js`: **102 / 102 passed** (`0` failures)
- **Live Playwright Chromium (`127.0.0.1:0`, 3 viewports `1280x720`, `390x844`, `356x199`)**:
  - All 4 games (`quantum-flapper`, `neon-grid-runner`, `shadow-tag`, `grapple-node`): `overflowX: false` across all 3 viewports, mobile `minBtnH: 44`, `btnFitsY: true`, compact `startBtnVisible: true`, `errors: []`.
  - Visually inspected desktop & mobile active-gameplay PNGs via `read_file` confirming clean HUD framing, moving targets/bumpers/decoys/wind-currents rendering cleanly with zero overlap or clipping.
