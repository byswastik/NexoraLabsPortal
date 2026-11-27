# BRUTAL_10 — Racing, Drift & Offroad Visual Craft & Physics Audit

**Scope**: `neon-drift-3d`, `cyber-drifter-2099`, `drive-protocol`, `neon-moto`, `neon-racer`  
**Audit Method**: Headless Chromium live captures at `1280x720` (`deviceScaleFactor: 2`, `2560x1440` backing store) for Start + Active frames (`capture_brutal_09_12.mjs`, zero runtime console/page errors), plus targeted inspection of `games/active/<id>/index.html`.  
**Phase 1 Rule**: Critique only — zero code modifications applied.

---

## Executive Summary & Unsparing Scorecard

This cluster exhibits extreme quality variance—from `neon-drift-3d`'s passable OutRun road curvature down to `drive-protocol` literally **hiding its own start modal on boot (`initGame()` `:635`)** and exposing **sheared vertical cliff geometry (`x=0`)** in both offroad titles:

- **`drive-protocol` ("Hill Climb Offroad") hides `#modal-start` during `initGame()` (`:635`, called on `:1224`)**, leaving players stranded on Frame 0 with no visible instructions/Play CTA while a sheared vertical dirt wall hangs off the left side of the screen against flat `#0284c7` solid-paint sky.
- **`cyber-drifter-2099` ("Sunset Micro-Drift")** drops a razor-edged 10-vertex polygonal dark-purple ribbon onto a **100% empty `#0e051d` void**, with zero sunset, zero barriers, zero trackside scenery, and a broken hyphen line-wrap (`SUNSET MICRO- / DRIFT`).
- **`neon-racer` ("Slot-Car Overdrive")** draws crisp glowing slot rails, yet AI rivals pile up clipping straight through one another on sharp hairpins (`neon-racer_active.png`) over an empty dark grid void.
- **`neon-moto` ("Moto Stunt Trials")** clips terrain cleanly at `x=0` like `drive-protocol` (sheared vertical left wall) and renders the rider as a 2-circle / 2-line stick skeleton with no engine, forks, or tire detail.
- **`neon-drift-3d` ("Touge Legends 3D")** achieves the strongest road sense in this batch, but still bleeds mobile touch buttons (`DRIFT`, `NITRO`, `BRAKE`) onto desktop and leaves roadside grass as near-black stripes with 4px pixel trees and a boxy trapezoid rear car.

| Title (`id`) | Visual Craft | Scenery & Track | Vehicle / Physics Feel | HUD & Flow | Overall | Primary Fatal Defect |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **Touge Legends 3D** (`neon-drift-3d`) | **6 / 10** | **5 / 10** | **5 / 10** | **5 / 10** | **5.3 / 10** | Boxy player wedge; dark empty roadside; desktop touch controls visible |
| **Sunset Micro-Drift** (`cyber-drifter-2099`) | **3 / 10** | **1 / 10** | **4 / 10** | **4 / 10** | **3.0 / 10** | Sharp 10-vertex polygon track in 100% empty `#0f051e` void; no sunset |
| **Hill Climb Offroad** (`drive-protocol`) | **2 / 10** | **1 / 10** | **3 / 10** | **1 / 10** | **1.8 / 10** | `#modal-start` hidden on boot (`:635`); sheer vertical `x=0` cliff edge; flat MS-Paint colors |
| **Moto Stunt Trials** (`neon-moto`) | **3 / 10** | **3 / 10** | **4 / 10** | **5 / 10** | **3.8 / 10** | Sheared vertical left cliff at `x=0`; stick-figure rider & ring wheels |
| **Slot-Car Overdrive** (`neon-racer`) | **5 / 10** | **2 / 10** | **4 / 10** | **6 / 10** | **4.3 / 10** | AI rivals clip/stack inside tight hairpins; empty void surrounds track |

---

## 1. `neon-drift-3d` — "Touge Legends 3D" (`games/active/neon-drift-3d/index.html`)

### Live Screenshot Evidence (`neon-drift-3d_start.png`, `neon-drift-3d_active.png`)
- **Start Screen**: Dark centered modal (`START DOWNHILL`, `GARAGE & CARS`) heavily obscuring the sunset/mountain scene underneath.
- **Active Gameplay (`67m`, `31 km/h`)**: Strong road silhouette with alternating red/white apex curbs, dashed lane divider, glowing horizon sun behind polygon peaks with cyan/pink twin-bar building windows, and a yellow chevron corner sign. However:
  1. **Touch buttons (`DRIFT`, `NITRO`, `BRAKE`) are fully visible on desktop `1280x720`** in the bottom-right corner.
  2. **Player vehicle** looks like an overly simplistic white geometric wedge with a black windshield trapezoid, flat cyan/magenta tail bars, and two square black rear tires—zero taillights, exhaust pipes, spoiler silhouette, brake-light flare, or drift smoke/sparks.
  3. **Roadside environment** (`left`/`right` flanks) reads as dark green-black horizontal scanlines dotted with microscopic 4px pine icons near the horizon; guardrails (`:1456`) and streetlamps (`:1497`) are completely absent on the opening stretch visible in the capture.

### Exact Code Defects & Line Citations
- **`DEF-10-01` [MEDIUM — Minimalist Boxy Rear Car & Flat Roadside] (`games/active/neon-drift-3d/index.html:1430-1525`)**: Pine trees (`:1430-1455`) scale down to tiny triangles in the distance while roadside grass uses alternating flat bands; player car needs multi-plane rear diffuser, twin round/LED taillights with bloom when braking, body lean/counter-steer yaw visual during drift, and thick tire smoke ribbons.
- **`DEF-10-02` [MEDIUM — Touch Controls Shown on Desktop]**: `DRIFT` / `NITRO` / `BRAKE` buttons lack coarse-pointer / touch-only media gating.

---

## 2. `cyber-drifter-2099` — "Sunset Micro-Drift" (`games/active/cyber-drifter-2099/index.html`)

### Live Screenshot Evidence (`cyber-drifter-2099_start.png`, `cyber-drifter-2099_active.png`)
- **Start Screen**: The title **breaks mid-compound with a dangling hyphen**: `SUNSET MICRO-` / `DRIFT`. Background is near-black void.
- **Active Gameplay (`LAP: 1/3`, `TIME: 2.51s`, `DRIFT: 123 pts`)**: Looks like an untextured MS-Paint line loop! Because `TRACK_WAYPOINTS` (`:388-399`) only defines **10 raw polyline vertices** with `lineJoin = 'round'` (`:422`), the inner corners form **sharp angular elbows/creases** instead of sweeping Catmull-Rom racing hairpins (`cyber-drifter-2099_active.png` shows jagged kinked inner kerbs!). Outside the pink-bordered dark-purple ribbon is **100% solid `#0f051e` black emptiness** — zero trees, zero grandstands, zero pit stalls, zero sunset lighting, zero AI ghost/rival cars, and zero checkpoint/start gantry!

### Exact Code Defects & Line Citations
- **`DEF-10-03` [CRITICAL — Unsmoothed 10-Point Polyline Track & Empty Void] (`games/active/cyber-drifter-2099/index.html:388-445`)**: Straight `lineTo` segments between 10 waypoints produce harsh polygonal bends and kinks at inner kerbs (`TRACK_WIDTH = 130`). `trackCanvas` (`:404-445`) paints solid `#0f051e` everywhere outside the road with zero environment props, elevation shading, rumble strips, or sunset ambient light gradient.
- **`DEF-10-04` [HIGH — Missing Sunset Aesthetic & Title Hyphen Break]**: Named "Sunset Micro-Drift", yet uses cold `#0f051e` / `#ff007f` void tones with no warm golden-hour rim lighting or directional shadows; modal `max-width` forces ugly `SUNSET MICRO-` / `DRIFT` wrapping.
- **`DEF-10-05` [MEDIUM — Unnecessary `shadowBlur` Per Car Feature] (`:859-891`)**: Applies `shadowBlur` 3 separate times per frame (`ellipse`, headlights, taillights) on top of a flat rounded rectangle body.

---

## 3. `drive-protocol` — "Hill Climb Offroad" (`games/active/drive-protocol/index.html`)

### Live Screenshot Evidence (`drive-protocol_start.png`, `drive-protocol_active.png`)
- **Start Screen FAILURE (`drive-protocol_start.png`)**: **THERE IS NO START SCREEN!** On initial page load, `drive-protocol` drops straight into the live game canvas with `0 m` and `FUEL TANK 100%` — `#modal-start` is completely missing!
- **Active Gameplay (`86 m`)**: Visually the weakest title in the entire 15-game audit:
  1. **Sheared Vertical Cliff Edge**: Because `terrain[0].x1` begins at `0` while `camera.x` lags behind `car.x - W * 0.35`, the entire left ~23% of the viewport shows the **raw vertical left slice edge of the `#3f2e18` brown polygon** dropping straight down to the bottom of the canvas!
  2. **Flat Vector-Primitive Art**: Solid flat `#3f2e18` brown polygon (`:1007`), a single 7px `#22c55e` green line (`:1017-1023`), solid sky gradient with a single flat `#0369a1` sine-wave mountain ridge (`:981-988`), and a car whose tiny chassis (`BODY_W=62, BODY_H=24`) is visually dwarfed by two giant spoke rings and a yellow circle helmet! Zero clouds, zero trees/fenceposts/rocks, zero mud/grass/snow surface textures, zero wheel suspension struts visible, zero speed lines or exhaust smoke!

### Exact Code Defects & Line Citations
- **`DEF-10-06` [CRITICAL — Start Modal Hidden on Initial Boot] (`games/active/drive-protocol/index.html:635` & `:1224`)**: `initGame()` unconditionally runs `document.getElementById('modal-start').classList.add('hidden')` (`:635`), and bottom boot code immediately invokes `initGame()` (`:1224`) while `state` remains `'title'` (`:523`)! Result: `#modal-start` (`Hit the Gas`, `4x4 Tuning` Garage!) flashes/disappears on frame 0 so players never even see the Garage button or controls guide!
- **`DEF-10-07` [CRITICAL — Exposed World Origin Vertical Cut-Off] (`:999-1013`)**: `drawTerrain()` closes the polygon straight down from `terrain[0].x1` (`x = 0`), visibly exposing the terrain mesh boundary on the left side of the viewport at spawn.
- **`DEF-10-08` [HIGH — Zero Environmental Detail or Vehicle Chassis Readability] (`:951-1045`, `:1064+`)**: No ground strata, rocks, foliage, parallax clouds, or terrain-boundary left extension (`x = -1200` lead-in runway); `drawCar()` needs a distinct rugged 4x4 buggy silhouette (roll cage bars, hood/fenders, mud-tread tires, visible coilover shocks, exhaust puffs).

---

## 4. `neon-moto` — "Moto Stunt Trials" (`games/active/neon-moto/index.html`)

### Live Screenshot Evidence (`neon-moto_start.png`, `neon-moto_active.png`)
- **Start Screen**: Plain dark maroon backdrop (`MOTO STUNT TRIALS`, `START TRIAL`) with zero background canyon silhouette or bike preview visible.
- **Active Gameplay (`2.6s`, `STAGE 1`)**: Just like `drive-protocol`, the left edge of the track (`x=0`) exposes a **sheared vertical cliff wall** (`x ≈ 200px` in `neon-moto_active.png`) dropping into empty dark brown void! Background features thin horizontal scanlines over flat dark canyon polygon silhouettes. The stunt motorcycle is a bare neon wireframe stick-figure (`cyan` torso + single `magenta` bent leg + 2 thin cyan circle rims with a single spinning line spoke) flying in midair with zero bike frame/tank/exhaust/handlebars/rider shadows, and a solid bright-green rectangle flag (`18x12`) on a 1px vertical pole (`:1244-1249`).

### Exact Code Defects & Line Citations
- **`DEF-10-09` [HIGH — Sheared Left Terrain Origin Cliff] (`games/active/neon-moto/index.html:1184-1192`)**: Polygon starts cleanly at `track[0].x1` without a `-1200` offscreen starting pad, leaving the left end of the starting ramp hovering vertically in void.
- **`DEF-10-10` [HIGH — Wireframe Stick Rider & Minimalist Prop Art] (`:1235-1310`)**: `WHEEL_RADIUS` wheels have a single diameter line (`:1291-1294`) rather than hub/knobby treads; rider lacks articulated bike chassis fairing, front mudguard, exhaust muffler + boost flame plume, and procedural canyon props (cacti, wooden jump ramps, rock boulders, dust/pebble kickup).

---

## 5. `neon-racer` — "Slot-Car Overdrive" (`games/active/neon-racer/index.html`)

### Live Screenshot Evidence (`neon-racer_start.png`, `neon-racer_active.png`)
- **Start Screen**: Transparent dimmed overlay revealing the full looping slot-car circuit behind `#startScreen` (`SLOT-CAR OVERDRIVE`, `START ENGINES`) — much better framing than most games!
- **Active Gameplay (`4th`, `LAP 1/3`, `SCORE: 53`)**:
  1. **Rival Car Stacking/Clipping Bug**: On the tight right-side chicane (`neon-racer_active.png`), all **3 AI rival cars (`red`, `purple`, `gold`) are clipped and stacked together** in the hairpin corner, with overlapping headlight triangles colliding visually!
  2. **Empty Grid Surround**: Outside the dark circuit ribbon (`width: 4 slots`), the remaining ~65% of the `1280x720` frame is empty `#040712` faint grid background — no miniature tabletop slot-car scenery (tire barriers, pit garages, trackside billboards, spectators, bridge overpass, corner apex warning curbs).
  3. **Checkered Start Line Alignment**: Checkered strip (`:1200-1209`) has a static cyan slot glow bleeding straight across the squares, slightly offsetting visual alignment at the curve entry.

### Exact Code Defects & Line Citations
- **`DEF-10-11` [HIGH — Rival Slot-Car Stacking & Hairpin Collision Gaps] (`games/active/neon-racer/index.html:1221-1225`)**: AI cars share nearly identical cornering speeds/slot assignments without lateral spacing or overtaking separation, clustering into an overlapping pile on sharp bends.
- **`DEF-10-12` [MEDIUM — Barren Tabletop Arena] (`:1171-1218`)**: Slot track lacks outer guardrail barriers, corner rumble curbs, overpass shadow/tunnels, or miniature diorama trackside props to ground the scale as a true tactile slot-car championship table.

---

## Phase 2 Wave A Overhaul Log (Verified Fixes)

- **`games/active/neon-drift-3d/index.html` (*Touge Legends 3D*)**:
  - Removed CSS `backdrop-filter`, eliminated `.cyber-*` naming and `"Return to Grid"` text (`-> "Return to Pass"`), put `<h1>` on start heading (`TOUGE LEGENDS 3D`), gated `#touch-thumbstick-zone` and `#mobile-controls` strictly behind `@media (hover: none) and (pointer: coarse)` so desktop has zero touch bleed, lifted mobile `#nitro-container` cleanly above mobile touch controls and set portrait `carBaseY = (H > W) ? H - 144 : H - 124` so rocket flames clear `T1/T2/T3`.
  - Overhauled scene palette to golden-hour coastal sunset sky/sun, pine-forested hills, bright turf (`#1e3c2f`/`#264939`), road FIA curbs, rim-lit roadside pines, sculpted coupe with ground shadow, rear diffuser, twin exhausts, taillights, drift tire smoke, and boxer sub-oscillator Web Audio synthesis (`segPool` and zero hot-loop `shadowBlur` preserved).
- **`games/active/cyber-drifter-2099/index.html` (*Sunset Micro-Drift*)**:
  - Moved `<h1>` onto the start screen (`SUNSET MICRO-DRIFT` with `white-space: nowrap` in `560px` card), gated `#touch-controls` behind coarse pointer, replaced the sharp 10-vertex void with a 12-control-point closed Catmull-Rom canyon/coastal hairpin circuit (`TRACK_WAYPOINTS`) baked over sunlit terracotta canyon mesas, scrub bushes, gravel shoulders, FIA curbs, and checkered start strip.
  - Upgraded top-down rally car with counter-steering front wheels, rear wing, cast ground shadow, warm headlight cones, zero `shadowBlur`, drift skid marks + sunset dust particles, and fixed a drift-particle `effectiveAngle` TDZ bug caught during Playwright playtesting (`0` runtime errors across desktop & mobile).
- **`games/active/drive-protocol/index.html` (*Hill Climb Offroad*)**:
  - Fixed `initGame(true)` on boot so `#modal-start` (`HILL CLIMB OFFROAD`) renders immediately on initial load (`startVis: true`), and extended terrain generation back to `x = -1200` with a flat starting paddock (`x < 240`), eliminating the sheared `x = 0` vertical cliff.
  - Added warm offroad slate/amber HUD & modals, layered daylight sky/clouds/hills/subsurface soil strata, visible coilover suspension struts + knobby treads, mud/dirt kickup particles, and Web Audio engine + bounce foley.
- **Verification**: `node scripts/test-games-qa.js` (`601/601`), `node scripts/test-game-feel.js --strict` (`375/375`), `node scripts/test-domain07-hidpi.js` (`12/12`), `node scripts/test-adversarial-challenger.js` (`102/102`), plus real Chromium Playwright Start + Active screenshots inspected at `1280x720` and `390x844` (`0` pageerrors/console errors, `0` horizontal overflow).


---

## Wave B Remediation & Verification Log (`neon-moto`, `neon-racer`)

### 1. `games/active/neon-moto/index.html` (*Moto Stunt Trials*)
- **Spawn Cliff & Clipped Terrain Craft**: Extended Stage 0 dirt paddock back to `x = -1200` (`stageNum === 0`) eliminating the sheared `x = 0` cliff, anchored the starting timber paddock fence and `START` gantry strictly to `track[0].y1`, and clipped sedimentary strata lines strictly inside the terracotta dirt polygon (`ctx.clip()`).
- **Alpine Canyon Diorama & Foley**: Replaced dark dusk stars/mesa void with a golden-hour alpine canyon sky, sun halo, drifting cumulus clouds, parallax pine ridges, knobby tires, inverted gold front forks, articulated leaned rider with flowing scarf (zero `shadowBlur`), and filtered gravel landing/crash bursts (`playNoiseBurst`).

### 2. `games/active/neon-racer/index.html` (*Slot-Car Overdrive*)
- **Rival AI Anti-Stacking & Circuit Geometry**: Added forward lane-occupancy detection (`gap < 68 && Math.abs(other.slot - rival.slot) < 0.65`) with open-slot overtaking (`targetSlot`) and gentle gap braking (`minGap < 40`), plus responsive `laneSpacing` and smoothed chicane control nodes.
- **Emerald Turf Diorama & Mobile Controls**: Replaced `#090f1e` grid void with mowed emerald turf, spectator grandstand canopy, pit lane garage stalls, miniature trees, FIA red/white curbs, and sculpted grounded slot cars (`zero shadowBlur`), boosted mobile start button `min-height: 44px` (`minBtnH: 44`, `minCtrlH: 52` on `390x844`), and warmed spinout SFX with bandpass tire screech + triangle sweep.

### 3. Post-Final-Edit Verification
- **`test-games-qa.js`**: Both titles passed `12/12` checks (`600/601` catalog; 1 unrelated failure in `glitch-typing`).
- **`test-game-feel.js --strict`**: Both titles scored `7/7 S-TIER` (`349/350` catalog).
- **`test-domain07-hidpi.js`**: `12/12` passed.
- **`test-adversarial-challenger.js`**: Both titles passed Challenge 5 (`100/102` catalog).
- **Real Chromium Playwright (`1280x720`, `390x844`, `356x199`)**: `0` console/page errors, `overflowX: false`, `ctrlClippedX: false`, `startBtnVisible: true`, visual PNGs inspected via `read_file`.

---

## Wave D Forensic Findings (`cyber-drifter-2099`, `drive-protocol`, `neon-pulse`, `rhythm-tap`)

*(Appended prior to Wave D code modifications per Critique-First invariant.)*

### 1. `games/active/cyber-drifter-2099/index.html` (*Sunset Micro-Drift* / *Apex Circuit*)
- **`WD-10-01` [HIGH — Harsh Unfiltered Sawtooth Engine & Stuttering Sawtooth Drift Squeal] (`L240-248`, `L297-300`)**: `initAudio()` wires `engineOsc.type = 'sawtooth'` at `65Hz` straight through `engineGain -> masterGain` with **no lowpass filter**, producing fatiguing raw sawtooth buzz; `playDriftSqueal()` polls `Math.random() > 0.3` (polluting seeded gameplay PRNG instead of `cosmeticRand()`) and triggers short `0.08s` `'sawtooth'` chirps (`380-460Hz`) rather than shaped bandpass white-noise tire scrub.
- **`WD-10-02` [HIGH — Single Hardcoded Loop, Solo Hot-Lap Only, No Track Modifiers] (`L388-425`, `L490+`)**: `TRACK_CONTROL_POINTS` defines only a single loop with zero selectable circuits (`Alpine Switchbacks`, `Harbor Chicane`, `Canyon Loops`), zero AI rival cars to overtake/battle, and zero interactive turbo speed pads or high-grip rumble curbs.

### 2. `games/active/drive-protocol/index.html` (*Hill Climb Offroad*)
- **`WD-10-03` [MEDIUM — Uniform Terrain Physics & Missing Offroad Obstacles] (`L544-610`)**: `genTerrainSegment()` generates smooth rolling hills with only decorative props (`tree`/`post`/`cactus`/`rock`) and ice patches (`theme === 3`), lacking tactile interactive obstacles (**destructible crate stacks**, **timber plank bridges** spanning terrain dips, and **mud-bog traction patches**) plus suspension compression / gravel scatter acoustic foley (`L293-351`).

### 3. `games/active/neon-pulse/index.html` (*Pulse Beat*)
- **`WD-10-04` [HIGH — Locked Single 45s / 128 BPM Chart] (`L259`, `L342-345`, `L598`, `L619+`)**: Hardcodes `const BPM = 128; const trackDuration = 45.0;`, denying replayability across distinct tempos, chart densities, and synth grooves (`105 Solar Funk`, `128 Daylight Synth`, `152 Hyper Encore`), and uses pure unshaped sine chimes (`L472-486`) instead of warm filtered harmonic pluck/lead layers.

### 4. `games/active/rhythm-tap/index.html` (*Starlight Chords*)
- **`WD-10-05` [HIGH — Piercing Unfiltered Square Lead Synth & Raw Sawtooth Miss + Single Tempo] (`L399-402`, `L577-597`, `L627-642`)**: `playProceduralLead()` (`L583`) connects a raw `'square'` oscillator directly `osc -> gain -> masterGain` with zero `BiquadFilter` lowpass roll-off (`L583-591`), creating sharp square-wave harshness; `playMissSfx()` (`L634`) similarly emits raw `'sawtooth'` without filtering. Furthermore, `const BPM = 128` (`L399`) locks the stage to one track/tempo instead of selectable arrangements (`Morning Breeze`, `Rooftop Groove`, `Encore Rush`).

### Wave D Remediation & Verification Log (Post-Final-Edit)
- **`cyber-drifter-2099/index.html` (*Sunset Micro-Drift*)**: Added 3 selectable Catmull-Rom circuits (`Canyon Loops`, `Alpine Switchbacks`, `Harbor Chicane` + seamless off-buffer ground fill), 3 competitive AI rival racers (`Azure`, `Amber`, `Violet`) with live race position HUD (`#posEl`), glowing `TURBO_PADS`, tactile FIA rumble curb feedback, lowpass dual-oscillator engine synth + bandpass white-noise tire scrub channel, and `cosmeticRand()`.
- **`drive-protocol/index.html` (*Hill Climb Offroad*)**: Added destructible 3-crate stacks (`obstacles[]` with `+15` coin smash & cedar splinters), timber plank bridges (`isBridge`) over terrain dips, mud-bog traction patches (`isMud`), and filtered acoustic suspension thump, plank clack, mud splash, and crate smash foley.
- **`neon-pulse/index.html` (*Beat Aim*)**: Replaced fixed `45s` / `128 BPM` lock with `PULSE_TRACKS` (`105 Solar Funk`, `128 Daylight Synth`, `152 Hyper Encore`), dynamic chart patterns/chord progressions, and warm lowpass-filtered dual-triangle harmonic chimes (`synthLeadChime`).
- **`rhythm-tap/index.html` (*Beat Pulse*)**: Replaced raw `'square'` `playProceduralLead` with a sweeping `lowpass`-filtered `'triangle'` voice, filtered `'sawtooth'` miss sweep, and added 3 selectable tracks (`Morning Breeze 108 BPM`, `Rooftop Groove 128 BPM`, `Encore Rush 148 BPM`).
- **Verification (post-final-edit)**: `test-codebase.js` (`1117/1117`), `test-games-qa.js` (`601/601`), `test-game-feel.js --strict` (`375/375`, `50/50 S-Tier`), `test-domain07-hidpi.js` (`12/12`), `test-domain34-audio-dsp.js` (`8/8`), `test-adversarial-challenger.js` (`102/102`), plus Chromium Playwright (`1280x720`, `390x844`, `356x199`: `0` errors, `0` overflow, `ctaFits: true/true/true`) and visual PNGs inspected via `read_file`.
