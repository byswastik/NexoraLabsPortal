# BRUTAL 22: Procedural Sprites, Silhouettes & Lighting Craft Audit

**Auditor:** `game-critic-d` (Forensic Phase 1 — Visually Verified via Live Playwright `1280x720` Captures)  
**Visual Evidence Directory:** `C:\Users\swast\.gemini\antigravity\brain\cb7320be-7c9c-47c5-9ae4-668271b746e5\scratch\desktop_shots\` (19 live active-gameplay PNGs inspected via `read_file`)  
**Overall Art & Lighting Score:** **3.8 / 10**

---

## Executive Verdict: The Dark-Void + Neon-Box Plague

Static scanning across all 50 active games (`catalog_matrix.json`, `deep_audit.json`) combined with live Playwright active-gameplay screenshot inspection exposes an overwhelming visual uniformity crisis:

- **20 / 50 games** paint onto pitch-black / dark-navy void backgrounds (`#020307`, `#030408`, `#03050c`, `#03060f`, `#040508`, `#060814`, `#060a12`, `#070913`, `#080d1a`, `#090b14`, `#0a0d14`).
- **26 / 50 games** lean on the exact same `#00f3ff` / `#00e5ff` cyan + `#ff007f` / `#ff00ff` magenta neon crutch (`37` games total contain `#00f3ff`/`#00f0ff`).
- **32 / 50 games** lack multi-layer parallax environments (`hasParallax: false`), leaving game pieces floating in sterile dead air.
- **31 / 50 games** lack real dynamic lighting (`hasDynamicLighting: false`), faking depth with uniform `shadowBlur` outlines on raw `fillRect` boxes and `arc` dots.

---

## Live Screenshot-Verified Forensic Roast (All 18 Representative Games)

### 1. `cyber-runner` (Velocity Sprint) — **Visual Score: 3.0 / 10**
- **Observed Screenshot (`desktop_shots/cyber-runner.png`):**
  - The protagonist is a **floating cyan `fillRect` torso** with a white 1px-tall visor bar and **two bare stick-X legs**, hovering unconvincingly above a flat black oval shadow!
  - The "highway" is 5 thin cyan/magenta perspective lines over an empty `#1b0b2e` / `#090b14` dark void—there is no asphalt texture, no curb, no reflections, no guardrails, and no speed lines.
  - The skyline consists of flat dark rectangles with uniform square window dots (`CORE`, `RUN`), and **mobile touch buttons (`▼ ▲`) render permanently on `1280x720` desktop**.
- **Code Evidence:** `games/active/cyber-runner/index.html:19` (`background: #090b14`), `:67-79` (unhidden `#mobile-controls`), `:1398-1401` (flat sky gradient).

### 2. `quantum-flapper` (Aero Flutter) — **Visual Score: 2.5 / 10**
- **Observed Screenshot (`desktop_shots/quantum-flapper.png`):**
  - 95% of the screen is pitch-black `#030408` void (`samp: rgb(2,4,8) rgb(3,5,11)`) with a barely visible 1px faint grid.
  - Obstacles are **two plain vertical rectangles** with flat `#ff007f` end-caps and a 1px cyan stripe—zero mechanical detail, emitter coils, warning chevrons, or parallax clouds/structures.
  - The player "drone" is a tiny 3-triangle cyan arrow (`~20px`) with a faint line trail.
- **Code Evidence:** `games/active/quantum-flapper/index.html:22` (`background: #030408`), top `#00f3ff` (`24` occurrences) + `#ffd700` (`14`) + `#ff007f` (`9`).

### 3. `neon-drift-3d` (Touge Legends 3D) — **Visual Score: 4.5 / 10**
- **Observed Screenshot (`desktop_shots/neon-drift-3d.png`):**
  - Has a nice synthwave sunset disc + mountain silhouette + curved segmented road, **but**:
    - The player car is a **tiny flat white trapezoid** (`45` `fillRect` calls in file) with a black windshield rectangle, cyan/pink bar taillights, and generic radial dot sparks (`arc`). Zero wheel tilt, zero body roll silhouette, zero brake light flare, zero chassis shading!
    - Flanking terrain is an almost empty dark-green striped void with microscopic 6px triangle trees.
    - Mobile `DRIFT / NITRO / BRAKE` buttons render on `1280x720` desktop!
- **Code Evidence:** `games/active/neon-drift-3d/index.html:9, 84-97, 357-365`.

### 4. `neon-chess` (Zen Chess Masters) — **Visual Score: 6.8 / 10** *(Best Aesthetic Identity, Flawed Environment)*
- **Observed Screenshot (`desktop_shots/neon-chess.png`):**
  - Warm walnut/birch wood board (`#2c1e16 -> #0a0604` radial CSS backdrop, `#d4a373`, `#f5c542`), crisp piece silhouettes, clean green legal-move dots.
  - **Critique:** Outside the board frame, the surrounding `60%` of the `1280x720` viewport is a completely flat dark-brown `#0f0a07` void—no wooden desk grain, no captured-piece tray, no warm overhead lamp vignette or subtle wood bevel shadows.
- **Code Evidence:** `games/active/neon-chess/index.html:16, 145-171`.

### 5. `pixel-gridiron` (Gridiron Blitz) — **Visual Score: 3.8 / 10**
- **Observed Screenshot (`desktop_shots/pixel-gridiron.png`):**
  - Players are **tiny pill/box sprites** (`fillRect` jersey + white/grey circle helmet + 2px black visor slit + white stick legs) with zero shoulder pads, zero jersey numbers, zero drop shadows on the turf, and zero tackle/dive poses.
  - **HUD Collision:** Top HUD chip `BALL ON: 20 YD` literally covers the `TITANS ENDZONE ★` banner text!
  - Yardage numbers (`10, 20, 30, 40, 50`) sit awkwardly over the horizontal hash marks and get clipped by the white sideline ticks.
- **Code Evidence:** `games/active/pixel-gridiron/index.html:19, 35-63`.

### 6. `grid-connect-4` (Four in a Row) — **Visual Score: 5.5 / 10**
- **Observed Screenshot (`desktop_shots/grid-connect-4.png`):**
  - Glossy red/gold tokens with specular arcs and bevelled navy board look clean, **but** the board floats in a flat `#060a12` dark void with zero table stand, zero slot depth drop-shadows, and zero ambient reflection.
- **Code Evidence:** `games/active/grid-connect-4/index.html:241-250` (`#ffc72c`, `#ff3b4e`, `4` `fillRect`, `8` `arc`).

### 7. `water-sort` (Color Fluid Lab) — **Visual Score: 5.8 / 10**
- **Observed Screenshot (`desktop_shots/water-sort.png`):**
  - Test tubes have nice borosilicate glass rims, tick marks, and curved meniscuses.
  - **Critique:** Surrounded by `~80%` dead `#080d1a` void (`samp: rgb(8,13,26)`). The tube rack is a single dark horizontal pill (`fillRect`/rounded rect). No lab counter surface, no ambient caustics, no glass specular refraction streaks, no background lab shelves/bokeh.
- **Code Evidence:** `games/active/water-sort/index.html:21` (`#172036 -> #060913`).

### 8. `laser-path` (Prism Logic) — **Visual Score: 2.8 / 10**
- **Observed Screenshot (`desktop_shots/laser-path.png`):**
  - Looks like a bare developer wireframe: a `#000` grid (`samp: rgb(0,0,0)`), a rounded-square emitter, a thin vertical wall line, and a hollow red octagon target.
  - Zero optical glass bevels, zero metallic emitter housing, zero bloom/flare at beam impact points, zero dust motes in the laser path.
- **Code Evidence:** `games/active/laser-path/index.html:1860L` (`1` `fillRect`, `0` `gradients`).

### 9. `word-block` (Cipher Blocks) — **Visual Score: 6.2 / 10**
- **Observed Screenshot (`desktop_shots/word-block.png`):**
  - Warm wood tray (`#3d2518 -> #1b0f09`, `L577-581`) and ivory letter tiles with clean `DW`/`DL` badges and point subscripts.
  - **Critique:** Surrounding `65%` of screen is flat `#0a0604` void (`L552`) with zero wood grain texture on the tray or tabletop lighting.

### 10. `cosmic-swarm` (Galactic Vanguard) — **Visual Score: 2.2 / 10**
- **Observed Screenshot (`desktop_shots/cosmic-swarm.png`):**
  - An **orange 4-point chevron outline** (`V`), a **purple chevron outline** clipped at the left edge, and 5 cyan circles floating in a pitch-black `#03050a` void (`samp: rgb(3,5,10)`) with faint dots!
  - Zero hull plating, zero thruster exhaust cones, zero nebula layers, zero enemy wing articulation.
- **Code Evidence:** `games/active/cosmic-swarm/index.html:321-464` (`#00f3ff` `35x`, `#ff0055` `11x`, only `2` gradients).

### 11. `galaxy-dash` (Galaxy Dash) — **Visual Score: 2.4 / 10**
- **Observed Screenshot (`desktop_shots/galaxy-dash.png`):**
  - Virtually identical to `cosmic-swarm`! A cyan chevron ship with a white circle cockpit firing cyan pill rectangles in a pitch-black `#020307` void (`samp: rgb(28,2,15)`), with 2px colored dots as stars and the mobile `EMP` button stuck in the bottom-right on desktop.
- **Code Evidence:** `games/active/galaxy-dash/index.html:16, 172-175` (`#020307`, `0` gradients!).

### 12. `neon-knight` (Aegis Rampart) — **Visual Score: 3.4 / 10**
- **Observed Screenshot (`desktop_shots/neon-knight.png`):**
  - Look at `games/active/neon-knight/index.html:1724-1750`: the knight is literally **7 stacked `fillRect` boxes** (grey helmet box, orange visor slit, red crest box, grey torso box, gold vertical line, two grey stick boots, and a red triangle cape)!
  - On the right edge, an enemy is a dark grey `fillRect` with an orange stroke arc.
  - Background castles are flat un-shaded triangles/rectangles (`L1646-1656`) repeated at fixed `220px` intervals; torches are plain `6x30` grey rectangles topped with a `12x12` orange square and a raw radial circle (`L1680-1694`). No stone texture, no banner/window depth, no mist.

### 13. `stickman-rope` (Grapple Wire) — **Visual Score: 2.0 / 10**
- **Observed Screenshots (`desktop_shots/stickman-rope.png` & `desktop_shots/stickman-rope-swing.png`):**
  - **Confirmed Stickman Slop:** `drawStickman()` (`games/active/stickman-rope/index.html:996-1086`) draws a 7px circle head and **3px-thick single-line stick limbs** (`moveTo`/`lineTo`) swinging from glowing magenta/cyan dots over a `#040818` faint grid (`L1097-1123`) with a flat green `fillRect` trampoline! Zero biome art, zero foreground parallax silhouettes, zero rope tension sparks.

### 14. `drive-protocol` (Hill Climb Offroad) — **Visual Score: 3.2 / 10**
- **Observed Screenshot (`desktop_shots/drive-protocol.png`):**
  - Solid flat `#0ea5e9` blue sky (`samp: rgb(12,143,208)`), a solid `#3f2e18` flat brown hill polygon topped with a thick `#22c55e` green stroke, and a microscopic 2-wheel buggy (`~45px` wide) whose chassis is barely visible behind two giant spoked circles!
  - Zero clouds, zero trees/rocks/fenceposts, zero soil strata/shading inside the dirt polygon, zero suspension struts or exhaust puffs.

### 15. `shatter-crush` (Shatter Crush) — **Visual Score: 3.5 / 10**
- **Observed Screenshot (`desktop_shots/shatter-crush.png`):**
  - Flat `fillRect` neon bricks (`15` `fillRect` calls) floating in an empty `#03060f` void (`samp: rgb(4,7,21)`).
  - **HUD Bug on Desktop:** Top-right `SHIELDS` label is visually overlapped by the 3 CSS pink heart icons (`L340-349`).
  - Zero arena side-walls/bumpers, zero metallic paddle end-caps, zero brick crack overlays on multi-hit bricks.

### 16. `hex-defense` (Citadel Bastion) — **Visual Score: 3.3 / 10**
- **Observed Screenshot (`desktop_shots/hex-defense.png`):**
  - Flat dark-navy hexagons over pure `#000000` black (`samp: rgb(0,0,0)`). `L1` turret is a flat white circle inside a cyan hex; `INVASION` and `CITADEL` are plain outlined hexes with text; path is a 1px dotted line.
  - Bottom card `EMP INHIBITOR` wraps awkwardly to 2 left-aligned lines while `PULSE LASER` and `HEX MORTAR` are centered (`L232-246`). Zero turret barrels/muzzle flashes, zero terrain relief.

### 17. `glitch-dungeon` (Trick Dungeon) — **Visual Score: 2.9 / 10**
- **Observed Screenshot (`desktop_shots/glitch-dungeon.png`):**
  - Look at the player character: a **24x24 orange `fillRect` square goblin** with two white square eyes and two pixel horns, standing on a flat dark-slate floor in an almost empty `#0a0d14` stone-line room (`L1312-1325`).
  - Torches are tiny 6x14 grey rectangles (`L1343-1346`) with an orange circle and soft gradient. No wall pillars, chains, cobwebs, dust motes, or floor tile variation.

### 18. `singularity-io` (Cosmic Devourer) — **Visual Score: 3.6 / 10**
- **Observed Screenshot (`desktop_shots/singularity-io.png`):**
  - **Severe Z-Sorting / Extrusion Glitch:** Large skyscraper roofs (squares with yellow window dots and a red helipad circle) are drawn as rotated floating squares that **overlap cars, trees, and roads chaotically**! Look at the top-center and bottom-right of `singularity-io.png`—cars (`yellow`/`blue` rectangles) and green tree circles poke directly underneath or through tilted 2.5D building roofs with zero sidewalk curbs or consistent painter's sorting!

---

## Systemic Art & Lighting Root Causes
1. **Primitive Shape Laziness:** Characters and vehicles across `cyber-runner`, `neon-knight`, `glitch-dungeon`, `pixel-gridiron`, `stickman-rope`, `cosmic-swarm`, and `galaxy-dash` are built from 2–6 unshaded `fillRect`s, chevrons, or 3px stick strokes instead of articulated multi-part vector silhouettes with shading, rim highlights, and secondary motion.
2. **Void Syndrome (20/50 Games):** Half the catalog treats `#030408`–`#0a0d14` + a 1px grid as an "environment." Even good board/puzzle games (`neon-chess`, `water-sort`, `word-block`, `grid-connect-4`) sit inside empty black/brown voids on `1280x720` widescreen.
3. **Zero Lighting Hierarchy:** `createRadialGradient` / `lighter` compositing is absent in **31/50 games** (`catalog_matrix.json`). Most games use uniform `ctx.shadowBlur` everywhere, turning scenes into muddy neon soup with zero focal contrast between background, playfield, hazards, and player.
4. **Desktop Touch-Control Bleed:** `cyber-runner`, `neon-drift-3d`, and `galaxy-dash` leave mobile touch overlays visible at `1280x720` on desktop (`desktop_shots/cyber-runner.png`, `neon-drift-3d.png`, `galaxy-dash.png`).

## Phase 2 Overhaul Mandates
1. **Eradicate Stickmen & Bare-Box Sprites:** Replace `stickman-rope` stick limbs, `cyber-runner` floating torso, `neon-knight` boxy armor, `glitch-dungeon` square sprite, `pixel-gridiron` capsule men, and `cosmic-swarm`/`galaxy-dash` bare chevrons with multi-part layered vector silhouettes (arm/leg IK or articulated joints, metallic rim shading, cloth/exhaust ribbons, ground contact shadows).
2. **Enforce 3-Layer Environment & Tabletop Framing:** Every action game gets at least 3 distinct parallax layers (sky/horizon + mid architecture/nebula + foreground ground/rails); every board/puzzle game (`neon-chess`, `water-sort`, `word-block`, `grid-connect-4`, `laser-path`) gets a textured tabletop/lab-bench surface with soft vignette lighting instead of `#000`/`#080d1a` dead voids.
3. **Break the `#050510` + Cyan/Magenta Monoculture:** Assign bespoke color scripts per genre (e.g., warm copper/teal optical lab for `laser-path`, twilight amber/slate gothic stone for `neon-knight`/`glitch-dungeon`, sunlit alpine sky + layered soil strata + clouds for `drive-protocol`).
4. **Hide Mobile Touch Overlays on Non-Touch Desktop:** Gate `#mobile-controls` / `#touch-controls` / `#emp-btn` cleanly behind pointer-coarse or active touch input so `1280x720` desktop screenshots stay clean.


---

## Wave A Remediation & Verification Log (Craft Cohort: 5 Games)

- **Owner**: `@game-critic-d` (`quantum-flapper`, `water-sort`, `laser-path`, `word-block`, `tower-defense-neon`).
- **Visual & Render Craft Upgrades**:
  - **Eliminated `#050510` / `#080d1a` Void & Hot-Loop `shadowBlur`**: Replaced raw dark-void clears across all 5 owned games with bespoke, pre-cached studio/environmental canvases (`getBenchCache`, `getDeskBackground`, `getTerrainDioramaCache`, golden-hour sky & parallax ridges/clouds, sunlit apothecary studio). Stripped `shadowBlur` loops (`36x/frame` in `word-block`, `7x` in `laser-path`, `7+` in `tower-defense-neon`, `10+` in `quantum-flapper`).
  - **True Multi-Part Silhouettes & Bug Fixes**: Sculpted biplanes with wings/struts/spinning propeller (`quantum-flapper`), refractive flasks with cork stoppers on solved tubes + carved oak racks (`water-sort`), brass emitters + standby sightlines (`laser-path`), green-baize & walnut letterpress board (`word-block`), and fixed the inverted road-stroke bug in `tower-defense-neon` alongside octagonal pedestals, multi-part rotating turrets, and a fortified Citadel Keep.
- **Playwright Visual Verification**: All 20 desktop (`1280x720`) + mobile (`390x844`) Start and Active Gameplay PNGs inspected via `read_file`; fixed `word-block` invisible `#gameOverModal` button interception, `quantum-flapper` cloud subpath seam, `laser-path` mobile `#level-banner` overlap, and `tower-defense-neon` mobile Citadel Keep margin.

---

## Wave F Forensic Pre-Upgrade Audit (`neon-drift-3d`, `neon-racer`)

- **Auditor / Owner**: `@hidpi-batcha` (`#203` Wave F cohort; critique recorded prior to any Wave F code edits, cross-referenced with `BRUTAL_23` audio audit).
- **Target Cohort**: `neon-drift-3d` (*Touge Legends 3D*), `neon-racer` (*Slot-Car Overdrive*).

### Defect Findings (`WF-22-01` .. `WF-22-04`)
1. **`WF-22-01` (`games/active/neon-drift-3d/index.html:501-515, 547-555`) — Synthetic Sawtooth Tire Screech**:
   - `tireScreechOsc` routes a single raw `'sawtooth'` (`820Hz`) through one bandpass filter (`Q = 3.0`), creating a thin synth whistle during drifts instead of physical asphalt tire scrub (bandpass white-noise roar blended with a subtle slip harmonic).
2. **`WF-22-02` (`games/active/neon-drift-3d/index.html:558-631, 1383-1384, 1818`) — Unfiltered `OUTRUN_BASS`, `square` Lead & Triangle Snare**:
   - `scheduleBGMNote()` connects `'sawtooth'` (`OUTRUN_BASS`, `L618`) and `'square'` (`L626`) straight to `gain -> masterGain` with zero `BiquadFilterNode` lowpass shaping, uses a `340Hz` `triangle` blip (`L623`) instead of a crisp noise snare, and `playTone()` (`L1383-1384`, `L1818`) emits unfiltered `'sawtooth'`/`'square'` impacts/nitro blasts.
3. **`WF-22-03` (`games/active/neon-racer/index.html:1206-1226`) — Static Lighting Across All 3 Laps**:
   - `draw()` renders identical midday turf luminance across Laps 1, 2, and 3, missing a dynamic lap lighting progression (sunlit emerald Lap 1 -> warm golden-hour amber Lap 2 -> twilight dusk stadium floodlight beams Lap 3) that builds final-lap championship drama.
4. **`WF-22-04` (`games/active/neon-racer/index.html:397-433, 1075-1107`) — Missing Rival Overtake Chime & Slipstream Wind Swirl**:
   - Drafting behind a rival (`L1075-1097`) and passing rivals (`playerRank` changes at `L1102`) are silent until the 1.2s slingshot burst; adding continuous filtered slipstream wind swirl while drafting plus a harmonic overtake chime makes slot-car passes tactile and readable.

### Wave F Remediation Blueprint
- **`neon-drift-3d`**: Upgrade `tireScreechOsc` to a looped bandpass white-noise scrub channel (`1150..1850Hz`) layered with a low-level slip harmonic (`triangle`); add optional `BiquadFilterNode` lowpass shaping inside `scheduleBGMNote()` & `playTone()` for all `'sawtooth'`/`'square'` notes (`OUTRUN_BASS` swept lowpass, warm filtered synth lead); add `scheduleBGMSnare()` using cached white-noise through `highpass` (`1100Hz`) + `bandpass` (`2400Hz`), **strictly preserving `segPool`**.
- **`neon-racer`**: Add smooth dynamic **lap lighting progression** (`lap 1` sunlit emerald -> `lap 2` warm late-afternoon amber -> `lap 3` twilight dusk glow + stadium spotlight cones), **rival overtake detection** (`prevPlayerRank > playerRank` -> `'overtake'` harmonic triad chime + `+200 OVERTAKE!` popup), and continuous bandpass **slipstream wind swirl** (`slipNoise`/`slipGain` modulated by `player.draftTimer` during drafting).

### Wave F Remediation & Verification Log (`@hidpi-batcha`)
- **Changes Applied**:
  - **`games/active/neon-drift-3d/index.html` (*Touge Legends 3D*)**: Upgraded `tireScreechOsc` into a looped bandpass white-noise asphalt scrub channel (`tireScreechNoise` + `tireScreechFilter` `1280..1720Hz`) layered with a filtered `triangle` slip harmonic (`0.24x`), routed `OUTRUN_BASS` `'sawtooth'` (`980 -> 260Hz`) and lead `'square'` (`1650 -> 540Hz`) + `'sawtooth'`/`'square'` `playTone()` calls through `BiquadFilterNode` lowpass sweeps, replaced the `340Hz` triangle snare with a highpass+bandpass white-noise snare (`scheduleBGMSnare()`), and preserved `segPool` untouched.
  - **`games/active/neon-racer/index.html` (*Slot-Car Overdrive*)**: Added dynamic lap-progress lighting progression across Laps 1–3 (`lapFrac`: sunlit emerald -> golden-hour amber sky wash -> twilight dusk vignette with stadium floodlight cones, zero `shadowBlur`), rival overtake harmonic chime (`playAudioSFX('overtake')` + `+200 OVERTAKE!` when `playerRank < prevPlayerRank`), and continuous bandpass slipstream wind noise swirl (`slipNoise`/`slipFilter`/`slipGain` modulated by `draftTimer`, cleanly silenced on mute/finish/destroy).
- **Verification (post-final-edit)**:
  - `node scripts/test-codebase.js`: **1118 / 1118 PASSED** (`0` failures)
  - `node scripts/test-domain22-framepacing.js`: **27 / 27 PASSED** (`0` failures)
  - `node scripts/test-domain07-hidpi.js`: **12 / 12 PASSED** (`0` failures)
  - `node tests/test-domain34-audio-dsp.js`: **8 / 8 PASSED** (`0` failures)
  - `node scripts/test-games-qa.js`: **601 / 601 PASSED** (`0` failures)
  - `node scripts/test-game-feel.js --strict`: **375 / 375 PASSED (`50 / 50 S-Tier`)**
  - Live Chromium Playwright (`verify_wavef.mjs`, `127.0.0.1:0` across `1280x720`, `390x844`, `356x199`, `deviceScaleFactor: 2`; active desktop & mobile PNGs inspected via `read_file`): `0` console/page errors, `overflowX: false` across all 6 runs, `ctaFits: true` (`btnH: 48/44` for `neon-drift-3d`, `54/44` for `neon-racer`), `cvsW: 2560/780/712`.
