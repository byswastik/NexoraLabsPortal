# BRUTAL CRITIQUE 13 — Space & Arena Shooters Visual Depth Audit

**Scope**: `cosmic-swarm`, `galaxy-dash`, `grid-shooter`, `plasma-assault`, `neon-strike-force`  
**Verification Method**: Real-browser Playwright capture at `1280x720` (Start screen + Active Gameplay contact sheets `sheet_13_shooters.png` & `sheet_extra_active.png`), automated luminance/pixel distribution sampling (`brutal_13_16_metrics.json`), and direct source-code inspection of render pipelines in `games/active/<id>/index.html`.  
**Phase Mandate**: Critique-only forensic dossier (zero code changes applied).

---

## Executive Summary

All five space and arena shooters suffer from **near-total void blindness**: between **99% and 100%** of rendered canvas pixels in active gameplay fall below dark-threshold luminance (`darkPct: 99-100%`, `brightPct: 0-1%`). Rather than delivering distinct, tactile sci-fi worlds—nebula dogfights, deep-space dreadnought trenches, spring-mesh arena combat, crystal asteroid fields, or metropolitan air-defense skylines—all five games dump flat single-color polygons or 3px squares onto pitch-black fills (`#020307` to `#04050d`).

Beyond flatness, the batch exposes severe engineering and presentation regressions:
1. **Hot-loop `ctx.shadowBlur` spam (`galaxy-dash`)**: `renderScene()` invokes `ctx.shadowBlur` over 15 times per frame across bullets, enemies, bosses, enemy projectiles, and powerups (`L1059`, `L1361-1430`, `L1447-1514`), tanking software-rasterized Chromebook/mobile frame pacing for minimal visual payoff.
2. **Broken HUD framing & CSS "cyber" slop (`galaxy-dash`, `neon-strike-force`)**: `galaxy-dash` ships `.cyber-card` / `.cyber-title` / `.btn-cyber` (`L81-96`) and renders its top-left `"Sector Score"` badge clipped/illegible at `(0, 0)` in `1280x720` active gameplay (`sheet_extra_active.png`). `neon-strike-force` repeats `.btn-cyber` (`L84-132`) and generic `"Defend futuristic metropolitan sectors..."` copy (`L187`).
3. **Zero silhouette readability & lifeless backdrops**: `cosmic-swarm` draws a lone V-triangle in empty black space; `grid-shooter` slaps giant yellow `"WAVE 1 PREP"` text over an empty `#04050d` grid; `plasma-assault` renders hollow wireframe rocks (`rgba(8, 12, 24, 0.8)` fill + `2.5px` stroke, `L948-960`) indistinguishable from a 1982 Asteroids clone; `neon-strike-force` draws `2x3` yellow pixel rectangles for skyscraper windows (`L1226-1228`) over two faint 5%-alpha triangles masquerading as searchlights (`L1097`).

---

## Brutal Assessment Scorecard (Uninflated `1-10`)

| Game ID | Display Title | Canvas Size & Dark% | Backdrop & Parallax | Craft / Enemy Silhouettes | VFX & Readability | Theme & Copy Polish | **Overall Score** |
|---|---|---:|---:|---:|---:|---:|---:|
| `cosmic-swarm` | Galactic Vanguard | `1280x720` (`99%` dark, `0%` bright) | 2 / 10 | 3 / 10 | 3 / 10 | 5 / 10 | **3.0 / 10** |
| `galaxy-dash` | Galaxy Dash | `1280x720` (`100%` dark, `0%` bright) | 1 / 10 | 2 / 10 | 3 / 10 (hot `shadowBlur`) | 2 / 10 (`.cyber-*` + HUD clip) | **2.0 / 10** |
| `grid-shooter` | Geometry Surge | `1280x720` (`100%` dark, `0%` bright) | 2 / 10 | 2 / 10 | 3 / 10 | 4 / 10 | **2.5 / 10** |
| `plasma-assault` | Nova Inertia 360 | `1280x720` (`99%` dark, `1%` mid, `0%` bright) | 1 / 10 | 2 / 10 | 3 / 10 | 4 / 10 | **2.5 / 10** |
| `neon-strike-force` | Citadel Interceptor | `1280x720` (`99%` dark, `1%` bright) | 2 / 10 | 2 / 10 | 3 / 10 | 3 / 10 (`.btn-cyber`) | **2.5 / 10** |

---

## Forensic Game-by-Game Findings

### 1. `cosmic-swarm` ("Galactic Vanguard") — `games/active/cosmic-swarm/index.html`
- **Verified Visual Capture (`sheet_13_shooters.png`, `brutal_13_16_metrics.json`)**:
  - Body/canvas clears to `#03050a` (`L1281`). Measured `1280x720` screenshot hits **`darkPct: 99%`, `midPct: 0%`, `brightPct: 0%`**.
  - Active gameplay frame shows a lone small cyan-outlined chevron (`L1372-1384`) at bottom-center with 5 tiny cyan dots above it and almost zero readable background detail—neither nebulae nor star depth register meaningfully to the eye.
- **Code Defects & Line Citations**:
  - `L1281-1282`: Flat `#03050a` void clear.
  - `L1295-1314`: Nebulae (`createRadialGradient`, `L1298`) and `fillRect(st.x, st.y, st.size, st.size)` stars (`L1313`) are so dim/sparse that 99% of screen pixels remain near `#03050a`.
  - `L1341-1353`: Drones are 4-vertex triangles (`moveTo(0,-8)` -> `lineTo(-6,6)`) with a `3x3` white thruster box (`L1352`).
  - `L1357-1399`: Player ship (`#0d1829` fill, `#00f3ff` stroke) relies on a single flat orange triangle flame (`L1362-1369`) and lacks hull paneling, dual nacelle plumes, banking foreshortening, or cockpit specular glint.
  - `L1288-1291`: Fallback shake directly translates `ctx` without syncing `NexoraSDK.juice` pointer unprojection when `NexoraSDK.juice` is absent.

### 2. `galaxy-dash` ("Galaxy Dash") — `games/active/galaxy-dash/index.html`
- **Verified Visual Capture (`sheet_13_shooters.png`, `sheet_extra_active.png`, `brutal_13_16_metrics.json`)**:
  - Clears to `#020307` (`L1341`). Measured **`darkPct: 100%`, `midPct: 0%`, `brightPct: 0%`**.
  - `sheet_extra_active.png` shows active gameplay after clicking `LAUNCH FIGHTER`: hundreds of tiny 1-2px cyan/magenta square flecks (`L1345-1348`) on pure black, raw `"EMP SHOCKWAVE DISCHARGED!"` string floating mid-void, a tiny cyan arrow ship, and a **broken/clipped HUD card in the top-left corner** (`Sector Score` label unreadable/cut off at the left viewport edge!).
- **Code Defects & Line Citations**:
  - `L1059`, `L1361-1363`, `L1373-1382`, `L1392-1407`, `L1416-1420`, `L1430`, `L1447-1469`, `L1485`, `L1514`: **Catastrophic `ctx.shadowBlur` hot-loop abuse** (15+ per-frame `shadowBlur` state toggles inside `drawParticles()` and `renderScene()`!). Every bullet, enemy, boss, projectile, powerup, and wingman triggers expensive software Gaussian blur passes.
  - `L81-122`, `L180-235`: Full-featured AI slop CSS naming (`.cyber-card`, `.cyber-title`, `.cyber-subtitle`, `.btn-cyber`) and uninspired copy (`"DREADNOUGHT TITAN V1"`, `"Hull shattered in sector quadrant. Distress beacon synced."`, `L161`, `L216`).
  - `L1367-1409`: Every enemy (`cruiser`, `interceptor`, basic) shares the exact same 4-point arrowhead polygon (`L1375-1380`), differentiated only by flat `fillStyle` (`#ffaa00` / `#ff007f` / `#ff3b30`, `L1371`). Boss (`L1387-1409`) is a 5-point pentagon with a pulsing white circle (`L1405`).
  - `L1424-1434`: Powerups are bare `ctx.strokeRect(-12, -12, 24, 24)` empty boxes with zero icon glyph inside (impossible to distinguish weapon vs shield vs EMP at speed!).

### 3. `grid-shooter` ("Geometry Surge") — `games/active/grid-shooter/index.html`
- **Verified Visual Capture (`sheet_13_shooters.png`, `brutal_13_16_metrics.json`)**:
  - Clears to `#04050d` (`L1236`). Measured **`darkPct: 100%`, `midPct: 0%`, `brightPct: 0%`**.
  - Start screen displays a generic centered `#04050d` modal with a flat blue `PLAY` button. Active gameplay renders oversized plain yellow `"WAVE 1 PREP"` text across an almost invisible thin blue line grid (`drawGridMesh()`, `L450`) with a tiny cyan triangle and 5 flat cyan bullet rectangles.
- **Code Defects & Line Citations**:
  - `L1236-1237`: Flat `#04050d` void background with zero ambient nebula/radar depth or perimeter arena bezel.
  - `L1256-1281`: Black holes use `createRadialGradient` allocated inside the `forEach` render loop (`L1262`) every frame rather than cached offscreen sprites!
  - `L1284-1335`: Mines (`L1287`), geoms (`L1306`), and powerups (`L1321-1335`) are plain unshaded circles, diamonds, and `strokeRect` squares stamped with `10px monospace` substrings (`p.type.substring(0, 3).toUpperCase()`, `L1333`).
  - `L1296`, `L1324`: Uses `performance.now()` directly inside `draw()` for visual ring pulsing instead of simulation/render elapsed time, breaking pause-freeze visual stability.

### 4. `plasma-assault` ("Nova Inertia 360") — `games/active/plasma-assault/index.html`
- **Verified Visual Capture (`sheet_13_shooters.png`, `brutal_13_16_metrics.json`)**:
  - Clears to `#03040a` (`L899`). Measured **`darkPct: 99%`, `midPct: 1%`, `brightPct: 0%`**.
  - Active gameplay shows flat neon-pink hollow polygons (`L944-971`) drifting over pitch black with single white center-to-vertex lines (`L963-968` `"Inner glowing crystal veins"`) and 3.5px cyan dot bullets (`L974-982`).
- **Code Defects & Line Citations**:
  - `L899-914`: Background is `#03040a` + monochrome `fillRect` square stars (`L913`) — zero parallax space dust, zero solar rim lighting, zero planetary horizon.
  - `L944-971`: Asteroids ("Shattering Neon Asteroids" comment slop, `L494-495`, `L943`) look like hollow vector wireframes with one arbitrary straight line from `(0,0)` to `points[0]*0.5` (`L966-967`)—no mineral facets, crater shading, surface bump/crack gradients, or glowing ore core.
  - `L985-1010`: Fighter is a basic triangle with an unblended cyan triangle thruster (`L992-1001`) and tiny yellow retro-thruster stub (`L1005`). No velocity-aligned directional vapor trails or shield rim shader.

### 5. `neon-strike-force` ("Citadel Interceptor") — `games/active/neon-strike-force/index.html`
- **Verified Visual Capture (`sheet_13_shooters.png`, `brutal_13_16_metrics.json`)**:
  - Clears to `#030814` (`L1083`). Measured **`darkPct: 99%`, `midPct: 0%`, `brightPct: 1%`**.
  - Active gameplay looks virtually empty: two faint translucent searchlight wedges (`L1095-1105`) sweep across an unlit `#030814` void, while along the very bottom `35px` (`L1206`) sit miniature `#0f172a` rectangle blocks (`L1217-1230`) labeled `ALPHA`, `BRAVO`, `CHARLIE`.
- **Code Defects & Line Citations**:
  - `L1083-1097`: Pitch-black night sky without atmospheric horizon haze, starlight/moonlit cloud strata, or radar altitude grid lines.
  - `L1097`: `rgba(56, 189, 248, 0.05)` flat triangle beams lack beam-origin lens flares, volumetric linear gradient falloff, or dust motes.
  - `L1108-1140`: Incoming missiles and interceptor shells (`L1110-1139`) are bare `2px` single-segment lines (`moveTo(start)` -> `lineTo(pos)`) with white `3px` circles—zero exhaust smoke ribbon, ember flicker, or warhead cone.
  - `L1160-1201`: Stealth bombers (`L1160`) are flat grey 4-vertex triangles; orbital satellites (`L1177`) are 3 flat rectangles (`#ff0055` center + two `#38bdf8` rectangles).
  - `L1205-1244`: City skyline sits squeezed into the bottom ~35-70px as boxy `#0f172a` outlines (`L1217`) with `2x3` yellow pixel rectangles (`L1227`). Missing layered parallax city depth, articulated AA turret barrels tracking pointer reticle, and scorch/smoke plumes on ruined sectors (`L1242-1243`).
  - `L84-132`, `L195-247`: `.btn-cyber` naming slop.

---

## Concrete Phase 2 Remediation Blueprint

1. **Ban Pitch-Black `#03050a` Voids & Hot-Loop `shadowBlur` Across All 5 Shooters**:
   - Introduce **pre-rendered offscreen background canvases (`bgCacheCanvas`, dirty-flagged on resize)** featuring multi-stop atmospheric gradients (deep twilight navy/indigo/burnt-amber nebula washes instead of `#020307`/`#03050a`), soft parallax cloud strata, subtle faint orbital coordinates, and distant celestial silhouettes (ringed gas giant in `cosmic-swarm`, orbital superstructure ribs in `galaxy-dash`, dark city atmosphere haze + distant radar arcs in `neon-strike-force`).
   - Replace every hot-loop `ctx.shadowBlur` in `galaxy-dash` (`L1059`, `L1361-1514`) with **pre-baked offscreen additive radial glow sprites** (`ensureGlowSprite(color, radius)`) and `globalCompositeOperation = 'lighter'` stamped with `drawImage`, preserving 60/120fps on low-end Chromebooks.
2. **Silhouette & Material Differentiation**:
   - **`cosmic-swarm`**: Multi-part fighter craft (swept wings, recessed intake vents, dual articulated thruster plumes with heat-core white/amber gradient, visible rotating drone orbits); 4 distinct enemy chassis silhouettes (dart bomber, shielded hex carrier, twin-pod interceptor, multi-turret boss) with hit-flash white stencil overlays.
   - **`galaxy-dash`**: Fix clipped top-left `"Sector Score"` HUD container in `1280x720` (`L142` container margin/width); give cruisers armored bridge decks & broadside sponsons, interceptors swept-forward blades, and powerup pickups distinct vector icons (`⚡`, shield crest, twin-barrel glyph) inside rotating chamfered capsules.
   - **`grid-shooter`**: Cache the elastic grid + black-hole accretion sprites offscreen; turn `"WAVE 1 PREP"` into a sleek subtle top-center toast pill instead of giant blocking yellow text; give mines hazard chevrons and geoms faceted inner highlights.
   - **`plasma-assault`**: Replace hollow wireframe rocks (`L944-971`) with shaded multi-faceted mineral asteroids (directional rim highlight, internal rock facet polygons, glowing turquoise ore fissures) plus directional speed-lines and engine heat distortion.
   - **`neon-strike-force`**: Raise the metropolitan ground profile with 2 parallax silhouette skyline layers, volumetric searchlight gradients with dust drift, parabolic smoke-ribbon missile contrails (segmented fading gradient curves instead of 1 straight `lineTo`), articulated rotating AA flak turrets with recoil kick, and persistent rising smoke embers over destroyed cities.
3. **Eradicate `.cyber-*` CSS & Copy Slop**:
   - Rename `.cyber-card`, `.cyber-title`, `.cyber-subtitle`, `.btn-cyber` in `galaxy-dash` (`L81-122`) and `neon-strike-force` (`L53-132`) to domain-authentic classes (`.hangar-card`, `.citadel-btn`, `.mission-subtitle`).

---

## Phase 2 Wave B Remediation & Verification Log

- **`games/active/cosmic-swarm/index.html` (*Galactic Vanguard*)**:
  - Replaced `#03050a` black void with cached offscreen `getCosmicBgCanvas()` (deep cobalt-to-twilight nebula + banded ringed gas giant + radial glow) and `releaseCosmicCaches()` lifecycle purge on `NEXORA_DESTROY_GAME` & `contextlost`/`contextrestored`.
  - Replaced bare geometry with a sculpted Vanguard Interceptor (swept wings, wingtip guns, dual golden-orange nacelle thruster plumes, glowing amber-cyan canopy glass), fixed `NexoraSDK.juice.createSquash` translation/stack pairing (`ctx.translate(player.x, player.y)` + `playerSquash.apply(ctx, 0, 0)` + matching `ctx.restore()`), upgraded all 4 enemy chassis silhouettes (`mothership`, `swooping_manta`, `shield_carrier`, `dive_bomber`/skirmisher), upgraded powerup capsules to rotating faceted hexagonal canisters driven by dt-accumulated `_csRenderTime`, replaced raw OS emoji glyphs in the Start modal with a crisp inline `<svg>` emblem, and defined `cosmeticRand()`.
- **`games/active/galaxy-dash/index.html` (*Galaxy Dash*)**:
  - Added cached offscreen `getGalaxyBgCanvas()` (emerald-teal to burnt-gold nebula + curved orbital ring superstructure with beacon lights) and `ensureGdGlowSprite()` LRU radial sprite stamps (`releaseGdCaches()` hooked into `NEXORA_DESTROY_GAME` and `contextlost`/`contextrestored`), removing all 15+ hot-loop `ctx.shadowBlur` calls across `drawParticles()` and `renderScene()`.
  - Fixed top-left `Sector Score` clipping via `flex-wrap: wrap; gap: 8px;` on `#hud`, gated `#touch-thumbstick-zone` and `#emp-btn` behind `@media (pointer: coarse)` (`0` desktop touch-pad bleed), renamed `.cyber-*` CSS/copy to `.hangar-*` / `"TITAN FLAGSHIP MK-I"`, and differentiated cruiser, interceptor, flagship, and powerup silhouettes.
- **`games/active/grid-shooter/index.html` (*Geometry Surge*)**:
  - Replaced `#04050d` pitch-black background with cached `getGridBgCanvas()` (slate-navy tactical radar wash `#10203a -> #050b16`, concentric range rings, perimeter containment bevel) and cached `getBlackHoleSprite()` (zero per-frame `createRadialGradient`), plus `releaseGsCaches()` teardown on `NEXORA_DESTROY_GAME` and `contextlost`/`contextrestored`.
  - Compacted `#wave-ann` into a non-blocking top pill (`WAVE 1 PREP`), replaced all `performance.now()` draw animations with pause-safe `_gsRenderTime`, added hazard spikes on mines, faceted crystal highlights on geoms, vector weapon glyphs on powerups, and dual-nacelle starfighter silhouettes.
- **`games/active/plasma-assault/index.html` (*Nova Inertia 360*)**:
  - Replaced `#03040a` void with cached `getBeltBgCanvas()` (indigo-to-volcanic-copper asteroid belt horizon + crescent-lit dwarf planet) + initial start-screen preview render + `releasePaCaches()` teardown.
  - Replaced wireframe asteroids with shaded multi-faceted mineral asteroids (basalt body, crisp outer rim stroke before soft lit facet wedge, crater depression, cyan/gold ore fissures) and upgraded the 360 delta ship with twin wing pods and shaded canopy.
  - Gated `#mobile-controls` strictly behind `@media (pointer: coarse)` (`0` desktop bleed), suppressed `#hud-bottom-keys` on mobile/coarse viewports, and repositioned the Tactical Sector Radar to top-right (`radarY = 60`) on narrow/coarse screens so it never collides with bottom touch buttons.
- **`games/active/neon-strike-force/index.html` (*Citadel Interceptor*)**:
  - Replaced `#030814` void with cached `getCitadelBgCanvas()` (golden-dusk twilight sky `#101633 -> #9e4d3b`, upper-atmosphere stars, cloud strata, radar arcs, and distant parallax coastal skyline) + `draw()` on load + `releaseNsfCaches()` teardown.
  - Raised ground seawall (`getGroundY()`) cleanly above `#battery-hud`, upgraded searchlights to volumetric linear gradients, ballistic missiles & flak shells to tapered gradient contrails + conical warheads + target X reticles, ruined sectors to smoking rubble, and batteries to rotating AA flak turrets tracking `(aimX, aimY)`. Renamed `.btn-cyber` -> `.citadel-btn` and `"futuristic metropolitan sectors"` -> `"coastal metropolitan sectors"`.
- **Verification (Post-Final-Edit)**:
  - `node scripts/test-domain07-hidpi.js`: **12 / 12 CHECKS PASSED (0 FAILED)**.
  - `node scripts/test-game-feel.js --strict`: **375 / 375 PASSED (50 / 50 S-Tier titles, 0 FAILED)**.
  - `node scripts/test-games-qa.js`: **601 / 601 PASSED (0 FAILED)**.
  - `node scripts/test-adversarial-challenger.js`: **102 / 102 PASSED (0 FAILED)**.
  - **Playwright Real-Browser Audit (`1280x720` Desktop & `390x844` Mobile, `deviceScaleFactor: 2`)**: All 5 shooters (`10 / 10` Start + Active gameplay sessions) recorded `errors: []` (`0` `pageerror`/`console.error`), `scrollWidth === clientWidth`, `hudClipped: false`, desktop touch controls hidden (`touchDisplay: "none"`), HiDPI backing store `2560x1440` / `780x1688`, and all desktop + mobile PNGs visually inspected via `read_file`.

---

## Wave D Forensic Audit & Differentiation Blueprint (Critique-First)

Cross-inspection of `visual-audit-results/01-homepage-neon-cyan.png` (`TRENDING TOP PICKS`) and source loops across `grid-overload`, `cosmic-swarm`, `galaxy-dash`, and `grid-shooter` reveals remaining loop-variety and visual-pop gaps:

1. **`games/active/grid-overload/index.html` (*Swarm Survivor*)**:
   - **Visual Audit (`01-homepage-neon-cyan.png`)**: On the homepage Trending shelf, *Swarm Survivor* reads slightly quiet/flat teal (`L561`: uniform `#0f2f41` tile fill with low-contrast `0.14` caustics), while player orbital shields (`L1015-1027`) render isolated beads without luminous sweeping orbital weapon arcs.
   - **Gameplay Depth (`L1525-1542`)**: Spawns scale strictly via passive `waveDifficulty` thresholds (`crawler > 2`, `goliath > 4`, `leviathan > 8`) with no timed **30s / 60s / 90s Mini-Boss & Relic Shrine** event cadence.
   - **Blueprint**: Enrich `ensureReefPattern()` & ambient seabed lighting with directional sunlit caustic rays and luminous coral halos, add sweeping orbital arc trails behind rotating orbs, and add a **30s/60s/90s Mini-Boss & Relic Shrine** objective loop with directional beacon indicator + filtered melodic combat pulse.

2. **`games/active/cosmic-swarm/index.html` (*Galactic Vanguard*)**:
   - **Gameplay Depth (`L814-878`, `L1060-1073`)**: Enemies spawn individually rather than coordinated waves, and `mothership` only triggers on score threshold (`L786`).
   - **Blueprint**: Add **Swooping Formation Squadrons** (linked curved flight paths with squadron bonus), a **Tractor-Beam Carrier** enemy projecting a visible pull cone, and a **Wave-4 Dreadnought** mid-boss cycle with filtered audio.

3. **`games/active/galaxy-dash/index.html` (*Galaxy Dash*)**:
   - **Gameplay Depth (`L1239-1363`)**: Spawns uniform top-down enemy waves without spatial flight hazards or risk/reward evasion incentives.
   - **Blueprint**: Add **Hyperspace Asteroid Slalom** drifting gates, a **Near-Miss Graze Ring Multiplier** rewarding tight dodges near enemy hulls/bullets/asteroids, and **Warp Boost Corridors** granting brief speed/fire-rate surge + warm filtered propulsion & synth groove.

4. **`games/active/grid-shooter/index.html` (*Geometry Surge*)**:
   - **Visual & Gameplay Depth (`L454-481`, `L709-743`, `L1070-1096`)**: `drawGridMesh()` uses `rgba(0, 150, 255, 0.16)` 1px lines (`L456`) that read muted against the slate floor, and enemy destruction lacks splitting behavior or player defensive burst.
   - **Blueprint**: Add **Shockwave Nova Pulse** (`Space`/double-tap or charged blast), **Splitting Fractal Polygons** (`fractal` enemy splitting into twin fast shards), and boost vector grid luminance/contrast with stress-tinted spring highlights.

### Wave D Remediation & Verification Log

- **`games/active/grid-overload/index.html` (*Swarm Survivor*)**:
  - Upgraded `ensureReefPattern()` with radial reef seabed lighting (`#16465f -> #0c293a`), seamless modulo-320 diagonal sunlit caustic shafts, brighter sand ripples, and luminous coral-anemone halos (`luma: 24.2 -> 54.5`, `dark: 90% -> 1%`).
  - Added luminous orbital weapon track + sweeping energy crescent arcs behind player orbs, and added a **30s/60s/90s Mini-Boss (`spawnMiniBossEvent`) & Coral Relic Shrine (`spawnRelicShrineEvent`)** loop with directional edge beacon, capture progress ring, `+500` blessing reward, and `updateCombatPulse(dt)` filtered melodic combat pulse (also fixed pre-existing `isPaused` TDZ/ReferenceError in `initAudio()`).
- **`games/active/cosmic-swarm/index.html` (*Galactic Vanguard*)**:
  - Added **Swooping Formation Squadrons** (4-ship curved V-flight with `+200 SQUADRON WIPED!` bonus), **Tractor-Beam Carrier** projecting a glowing blue gravitational pull cone (`tractor_carrier`), and **Wave-4 Dreadnought** mid-boss cadence alongside `stepCosmicSpacePulse(dt)` and `BiquadFilterNode`-shaped `playSound()`.
- **`games/active/galaxy-dash/index.html` (*Galaxy Dash*)**:
  - Added **Hyperspace Asteroid Slalom** drifting gates (`slalomRocks`), **Near-Miss Graze Ring Multiplier** (`1x`–`5x` golden ring bursts + `+credits`), and **Warp Boost Corridors** (`warpZones`, `4.0s` rapid-fire overdrive), with `BiquadFilterNode` shaping across `playTone()`, `playLaser()`, `playExplosion()`, and synth groove.
- **`games/active/grid-shooter/index.html` (*Geometry Surge*)**:
  - Added **Shockwave Nova Pulse** (`Space` key radial energy blast pushing/damaging enemies + pulsing the elastic vector grid), **Splitting Fractal Polygons** (`fractal` octagons splitting into fast `'fractal_shard'` diamonds), boosted `drawGridMesh()` contrast (`rgba(56, 189, 248, 0.28)` + stressed node highlights), filtered `playSnd()`, and `stepGridBass(dt)` bassline.
- **Verification (Post-Final-Edit)**:
  - `node scripts/test-codebase.js`: **1117 / 1117 PASSED (0 FAILED)**.
  - `node scripts/test-domain07-hidpi.js`: **12 / 12 PASSED (0 FAILED)**.
  - `node scripts/test-game-feel.js --strict`: **375 / 375 PASSED (50 / 50 S-Tier, 0 FAILED)**.
  - `node scripts/test-games-qa.js`: **601 / 601 PASSED (0 FAILED)**.
  - `node scripts/test-adversarial-challenger.js`: **102 / 102 PASSED (0 FAILED)**.
  - Playwright Chromium (`1280x720`, `390x844`, `356x199`, `deviceScaleFactor: 2`): all 4 games `err: 0`, `ovf: false`, `ctaFits: true/true/true`, active PNGs inspected via `read_file`.
