# BRUTAL CRITIQUE 14 — Tower Defense & Dungeon Tactics Visual Depth Audit

**Scope**: `hex-defense`, `tower-defense-neon`, `cyber-rogue`, `glitch-dungeon`, `neon-knight`  
**Verification Method**: Real-browser Playwright capture at `1280x720` (Start screen + Active Gameplay contact sheets `sheet_14_td_dungeon.png` & `sheet_extra_active.png`), pixel darkness/luminance metrics (`brutal_13_16_metrics.json`), and direct line-by-line source inspection in `games/active/<id>/index.html`.  
**Phase Mandate**: Critique-only forensic dossier (zero code changes applied).

---

## Executive Summary

This cohort promises rich tactical worlds—hexagonal citadel fortresses, emerald/volcanic tower defense battlefields, Greco-Roman tactical catacombs, deceptive brick trap crypts, and moonlit rampart siege combat—yet visually delivers **underbaked flat-primitive prototypes**:

1. **Cryptic / Flat Geometry (`hex-defense`, `tower-defense-neon`)**: `hex-defense` renders `93% dark` empty grid cells where turrets are literally an `#0f172a` hex outline with a grey circle (`L1370-1388`) and `"L1"` text, and `"INVASION"` / `"CITADEL"` are tiny text labels inside plain colored hexagons (`L1317, L1329`). `tower-defense-neon` (`Citadel TD`, `100% mid` flat green) fills the entire canvas with a single flat `#0f291e` color (`L1742`), draws a straight uniform grey pipe road (`L1771-1783`) whose `"border trim"` stroke overwrites its interior (`L1782` strokes wider *after* `L1778`!), and plants blocky `#1e293b` square turrets fighting plain colored circle enemies.
2. **Layout Occlusion & Unicode Emoji Crutches (`cyber-rogue`)**: `"TACTICAL HOPLITE"` looks crispest in board framing, **but** its bottom floating action bar (`SHIELD BASH [1]/Q`, `LEAP SLAM [2]/E`, `SPEAR THROW [3]/R`, `WAIT TURN [Space]`) physically **overlaps and occludes the bottom row of playable floor tiles** (`sheet_extra_active.png`), AND renders chest, altar, and descent portal tiles via raw OS Unicode emojis (`🏛️`, `📦`, `🌀`, `L1582, L1587, L1598`) that look discordant and inconsistent across Windows/ChromeOS/macOS!
3. **Sparse Silhouettes & Hot `shadowBlur` (`glitch-dungeon`, `neon-knight`)**: `glitch-dungeon` (`87% dark`) paints a monotonous dark `#0a0d14` wall with faint 4%-alpha rectangles (`L1317`), two blurry orange circles for torches, a boxy orange cube hero, and a flat bright green rectangle door. `neon-knight` (`77% dark`) has a pleasant twilight sky gradient (`L1614-1620`), yet its castle spires are flat `#171c32` rectangles topped by bare triangles (`L1648-1655`), ground battlements lack stone brick/moss depth, enemies are flat `#e2e8f0` / `#0f172a` pixel boxes (`L1811-1893`), and both `neon-knight` (`9x`) and `tower-defense-neon` (`7x`) call `ctx.shadowBlur` in render loops.

---

## Brutal Assessment Scorecard (Uninflated `1-10`)

| Game ID | Display Title | Canvas Size & Dark% | Terrain & Depth | Unit / Turret Artistry | UI Ergonomics & Overlays | Theme & Copy Polish | **Overall Score** |
|---|---|---:|---:|---:|---:|---:|---:|
| `hex-defense` | Citadel Bastion | `1280x720` (`93%` dark, `2%` bright) | 2 / 10 | 2 / 10 | 4 / 10 | 5 / 10 | **3.0 / 10** |
| `tower-defense-neon` | Citadel TD | `1280x720` (`0%` dark, `100%` mid) | 2 / 10 (flat `#0f291e`, inverted road border) | 3 / 10 | 5 / 10 | 4 / 10 (folder/SDK `tower-defense-neon`) | **3.5 / 10** |
| `cyber-rogue` | Tactical Hoplite | `1280x720` (`62%` dark, `6%` bright) | 5 / 10 | 4 / 10 (emoji tiles `🏛️📦🌀`) | 3 / 10 (action bar covers bottom tiles!) | 5 / 10 (folder `cyber-rogue`) | **4.5 / 10** |
| `glitch-dungeon` | Trick Dungeon | `1280x720` (`87%` dark, `3%` bright) | 3 / 10 | 3 / 10 | 6 / 10 | 6 / 10 | **4.0 / 10** |
| `neon-knight` | Aegis Rampart | `1280x720` (`77%` dark, `0%` bright) | 4 / 10 | 4 / 10 | 6 / 10 | 5 / 10 (`neon_knight_highscore`) | **4.5 / 10** |

---

## Forensic Game-by-Game Findings

### 1. `hex-defense` ("Citadel Bastion") — `games/active/hex-defense/index.html`
- **Verified Visual Capture (`sheet_14_td_dungeon.png`, `brutal_13_16_metrics.json`)**:
  - **`darkPct: 93%`, `midPct: 5%`, `brightPct: 2%`**.
  - Active gameplay shows a dark outline hex grid floating in void, two cyan hexes with cryptic small text (`INVASION`), one red hex (`CITADEL`), and plain circle invaders (`L1394-1421`). Nothing visually communicates "citadel", "bastion", or what weapon a `"L1"` circle represents.
- **Code Defects & Line Citations**:
  - `L1285-1305`: Every hex tile shares identical flat `'rgba(18, 28, 52, 0.65)'` fill—zero elevation bevels, zero terrain biomes, zero outer fortress perimeter shadow.
  - `L1308-1330`: Spawn and Citadel are plain `drawHexPolygon` strokes with `10px "Inter"` text (`INVASION`, `CITADEL`). Zero fortified keep silhouette, glowing reactor/crystal gate, or directional arrows showing entry vector.
  - `L1361-1392`: `drawTurrets()` draws the exact same dark `#0f172a` hex + grey `#e2e8f0` circle (`L1378-1380`) + `"L1"` label for every turret type—no rotating cannon barrels, dual plasma coils, cryo prisms, or range/target tracking indicators!
  - `L1493`: Unnecessary `ctx.shadowBlur = 8` in loop.

### 2. `tower-defense-neon` ("Citadel TD") — `games/active/tower-defense-neon/index.html`
- **Verified Visual Capture (`sheet_14_td_dungeon.png`, `brutal_13_16_metrics.json`)**:
  - **`darkPct: 0%`, `midPct: 100%`, `brightPct: 0%`**.
  - The screenshot (`sheet_14_td_dungeon.png`) reveals why it looks like a flat diagram: the ground is one uniform flat `#0f291e` color across `1280x720`, crossed by an unshaded flat `#475569` grey ribbon road, flat blue river strip (`#0369a1`), square `#1e293b` tower blocks, and tiny solid green circle enemies.
- **Code Defects & Line Citations**:
  - `L1741-1761`: `drawMapTerrain()` paints a single `fillRect(0, 0, W, H)` (`#0f291e` grass / `#181119` volcanic) with zero seeded grass tufts, stone patches, trees, cliff drop shadows, water shimmer, or tile micro-variation! The river moat (`L1746-1747`) is a solid flat blue rectangle with no banks, bridge arches, or ripples.
  - `L1770-1784`: **Path stroke order bug!** `L1778` strokes the inner road (`#334155`, width `0.9 * cellSize`) FIRST, then `L1782-1783` strokes the border trim (`#475569`, width `0.9 * cellSize + 4`) **ON TOP OF IT**, completely burying the inner cobblestone color under the wider border color! That is why the road rendered as a flat uniform `#475569` strip in `sheet_14_td_dungeon.png`!
  - `L1788-1800`: Citadel bastion is a `#1e293b` square with a `#f43f5e` red circle (`L1798`).
  - `L1837, L1853, L1892, L1989, L2006, L2038`: **7 hot-loop `ctx.shadowBlur` calls** inside tower/enemy/projectile rendering instead of cached glow sprites.

### 3. `cyber-rogue` ("Tactical Hoplite") — `games/active/cyber-rogue/index.html`
- **Verified Visual Capture (`sheet_extra_active.png`, `brutal_13_16_metrics.json`)**:
  - **`darkPct: 62%`, `midPct: 32%`, `brightPct: 6%`**.
  - In `sheet_extra_active.png`, the bottom ability bar (`SHIELD BASH [1]/Q`, `LEAP SLAM [2]/E`, `SPEAR THROW [3]/R`, `WAIT TURN [Space]`) sits squarely **on top of Row 7's central tiles**, hiding hazards/enemies beneath it! Also, the chest tile (`📦`) renders as a jarring tan Windows emoji box over dark slate catacombs, while enemies are simple red circles with two white dot eyes.
- **Code Defects & Line Citations**:
  - `L1580-1599`: Renders sacred altar (`🏛️`, `L1582`), treasure chest (`📦`, `L1587`), and descent portal (`🌀`, `L1598`) using `24px serif` OS emojis instead of crisp procedural canvas vector art (marble Doric altar, banded oak/gold chest, swirling emerald rune stair).
  - `L1515-1531`: `GRID_Y` / bottom clearance fails to reserve room for the fixed bottom HUD ability dock (`#action-bar`), causing HUD-over-grid occlusion on `1280x720`.
  - `L1543-1561`: Alternating `#141b2c` / `#182136` squares lack subtle stone bevels, cracks, dust motes, or warm torchlight falloff; pillars (`L1554-1561`) are 2 concentric flat rectangles.
  - `L593, L635, L1675, L1723`: 4 hot-loop `ctx.shadowBlur` toggles; `L1499-1500` uses `Math.random()` directly inside `draw()` shake.

### 4. `glitch-dungeon` ("Trick Dungeon") — `games/active/glitch-dungeon/index.html`
- **Verified Visual Capture (`sheet_extra_active.png`, `brutal_13_16_metrics.json`)**:
  - **`darkPct: 87%`, `midPct: 10%`, `brightPct: 3%`**.
  - `sheet_extra_active.png` shows a dark slate screen with barely-visible orange hairline brick seams (`rgba(243, 156, 18, 0.04)`, `L1317`), two flat yellow dot torches, a giant faint `"1"` room number, a tiny boxy orange character on the bottom left, and a bright green neon rectangle exit door on the bottom right.
- **Code Defects & Line Citations**:
  - `L1312-1325`: Flat `#0a0d14` fill + uniform thin `1px` `strokeRect` brick lines at 4% alpha—no stone color variation, no floor/wall contact shadows, no dungeon depth props (chains, cracked mortar, moss, skull alcoves, ceiling beams).
  - `L1343-1356`: Wall torches are 2 rectangles + 2 stacked circles (`L1349-1356`) with zero teardrop flame shape, smoke wisps, or dynamic shadow casting.
  - `L1384-1410`: Platforms (`#171f2e` rectangles with 22%-alpha outline, `L1400-1404`) lack top stone slabs, beveled highlights, or subtle cracks on `crumble` / `disappear` trick blocks (or deceptive visual cues that reward sharp observation!).
  - `L515, L1490`: `shadowBlur` calls; `L1305-1306, L1435`: raw `Math.random()` inside `draw()`.

### 5. `neon-knight` ("Aegis Rampart") — `games/active/neon-knight/index.html`
- **Verified Visual Capture (`sheet_14_td_dungeon.png`, `brutal_13_16_metrics.json`)**:
  - **`darkPct: 77%`, `midPct: 23%`, `brightPct: 0%`**.
  - Active gameplay shows a dark purple/navy gradient sky with flat dark castle tower silhouettes (`L1646-1656`), glowing yellow square lantern heads on poles (`L1693-1694`), and a rectangular white/grey knight floating mid-jump.
- **Code Defects & Line Citations**:
  - `L1633-1673`: Background castle spires (`L1646-1656`) are featureless `#171c32` rectangles + triangles (zero slit windows, battlements, banners, drifting clouds, or star twinkle); foreground rampart (`L1659-1673`) is a plain `#1c2238` slab lacking masonry joints, mortar shading, or torch-lit rim highlights.
  - `L1725-1740`: Knight sprite (`L1725-1740`) and enemy skeletons/gargoyles/archers/gatekeeper (`L1810-1893`) are strictly axis-aligned `fillRect` boxes (`#e2e8f0`, `#cbd5e1`, `#475569`) with minimal limb articulation or weapon swing arcs.
  - `L789`, `L1736-1740`, `L1773-1789`, `L1839-1843`: **9 `ctx.shadowBlur` calls** in render path.

---

## Concrete Phase 2 Remediation Blueprint

1. **`tower-defense-neon` Immediate Render Bug & Terrain Overhaul**:
   - **Fix the inverted road stroke order (`L1770-1784`)**: stroke the wider outer road shoulder/curb (`#475569` / `#451a03`) *first*, then stroke the narrower inner cobblestone road (`#334155` / `#271b26`) *second*, plus procedural cobblestone seams and directional path chevrons!
   - Cache a rich **terrain offscreen canvas** (`terrainCacheCanvas`): subtle turf elevation contours, scattered rock/moss tufts, stone bridge planks across the river moat (`L1746`), animated water shimmer bands, and a true architectural stone keep with towers & banners at `citadelPos` (`L1788`).
   - Replace `7x` hot-loop `shadowBlur` with pre-baked additive glow sprites.
2. **`hex-defense` Architectural Identity**:
   - Upgrade flat hexes into beveled 2.5D basalt tiles with subtle inner hex highlight/shadow edges, an unmistakable fortified **Citadel Keep** SVG/canvas crest on `CORE_HEX`, and distinct multi-part turret silhouettes (twin-rail Pulse emitter, crystalline Frost spire, rotating Mortar drum, Tesla arc coil) that physically rotate toward their active target!
3. **`cyber-rogue` Layout & Vector Polish**:
   - **Adjust `GRID_Y` / board scaling** so the bottom action dock sits cleanly *below* Row 7 with >= `12px` breathing gap on `1280x720` and mobile viewports—zero tile occlusion!
   - Replace raw `🏛️`, `📦`, `🌀` text emojis (`L1582-1598`) with bespoke vector art (chiseled temple altar with cyan brazier, iron-strapped wooden chest, rotating stone stair spiral) and add warm flickering brazier lighting + stone relief shading to pillars and hoplite/enemy helmets/shields.
4. **`glitch-dungeon` & `neon-knight` Depth & Silhouette Upgrade**:
   - **`glitch-dungeon`**: Add pre-cached staggered stone masonry blocks with subtle value variance, floor flagstones with top moss/bevel edge, vaulted archway/chain background props, animated teardrop torch flames + drifting ember motes, and crisp animated knight-thief cloak/horn details + carved iron portal gate.
   - **`neon-knight`**: Add drifting moonlit clouds & flickering distant castle keep windows in parallax sky, chamfered stone blocks along the rampart wall, articulated limb/shield/blade swing animations, and baked glow sprites instead of `shadowBlur`.


---

## Wave A Remediation & Verification Log (`tower-defense-neon`)

- **Owner**: `@game-critic-d` (`tower-defense-neon` only; other 4 titles in this dossier remain assigned to Wave B).
- **Changes Applied (`games/active/tower-defense-neon/index.html`)**:
  - Fixed the inverted road border stroke bug in `getTerrainDioramaCache()` (`drawMapTerrain`): the wider outer earth/curb shoulder now strokes *first*, followed by the narrower sunlit sandstone / basalt cobble road and dashed wheel-track center highlights *on top*.
  - Replaced flat `#0f291e`/`#181119` full-screen fills with a pre-cached offscreen diorama (`getTerrainDioramaCache`) featuring sunlit highland turf, meadow grass tufts, river moat banks with animated water shimmer, volcanic canyon embers, spawn vector markers, and a fortified Citadel Keep with corner watchtowers & hearth core.
  - Upgraded tower pedestals & rotating turrets (oak/steel ballista, ice prism, banded cannon, copper storm coil) and removed all hot-loop `ctx.shadowBlur` calls across terrain, turrets, enemies, projectiles, lightning arcs, and floating damage popups.
  - Replaced harsh raw `sawtooth`/`square` audio (`mortar_launch`, `explosion`, `tesla`, `boss_siren`) with `BiquadFilter` + pre-baked noise buffer (`getTdNoiseBuffer`) foley for bow snap, filtered cannon blast, coil crackle, and brass war-horn.
  - Updated mobile `390x844` CSS & `resize()` padding (`(W - 36) / cols`) so all HUD/modal/inspect buttons meet `>= 44px` height and the right-edge Citadel Keep clears viewport edges cleanly.
- **Verification**:
  - Live Chromium Playwright captures at `1280x720` and `390x844` (Start + Active Gameplay) inspected via `read_file`: `0` console/page errors, `overflowX: false`, `0` buttons `< 44px`, `darkPct: 0%` (`midPct: 92%`, `brightPct: 8%` desktop; `midPct: 97%`, `brightPct: 3%` mobile).
  - Automated suites (post-final-edit): `test-games-qa.js` (`601/601`), `test-game-feel.js --strict` (`375/375`), `test-domain07-hidpi.js` (`12/12`), `test-adversarial-challenger.js` (`102/102`).


---

## Wave B Remediation & Verification Log (`neon-knight`)

### 1. `games/active/neon-knight/index.html` (*Aegis Rampart*)
- **Mobile `390x844` Horizontal Fit**: Compaction of `#mobileControls` (`padding: 0 10px`, `.mBtnGroup { gap: 6px }`, `.mBtn { width: 50px; height: 50px }`, `.mBtn.action { width: 46px; height: 46px }`) and wrapping `#gameOverModal` score chips eliminated the `scrollW: 416` shield-button clip (`scrollW: 390`, `ctrlClippedX: false`, `minBtnH: 44`).
- **Crimson-Dusk Fortress Craft & Zero `shadowBlur`**: Eliminated all 9 hot-loop `shadowBlur` calls (including `FloatNotice.draw`), upgraded the backdrop to a crimson-dusk sky with harvest moon halo, scattered starfield, drifting dusk clouds, lit keep slit-window turrets, stone masonry blocks, and flickering iron wall braziers.
- **Articulated Sprites & Steel Foley**: Replaced boxy knight/enemy primitives with articulated knight plate armor, pauldrons, sallet helm + swept crimson plume, kite shield, flowing cloak, crescent greatsword arc, skeleton ribcages/scimitars, horned gargoyles, hooded archers, and brass-bound Gatekeeper colossus; blended bandpass steel air-whoosh + warm triangle waves for slash and shield-block SFX.

### 2. Post-Final-Edit Verification
- **`test-games-qa.js`**: Passed `12/12` checks (`600/601` catalog; 1 unrelated failure in `glitch-typing`).
- **`test-game-feel.js --strict`**: Scored `7/7 S-TIER` (`349/350` catalog).
- **`test-domain07-hidpi.js`**: `12/12` passed.
- **`test-adversarial-challenger.js`**: Passed Challenge 5 (`100/102` catalog).
- **Real Chromium Playwright (`1280x720`, `390x844`, `356x199`)**: `0` console/page errors, `overflowX: false`, `ctrlClippedX: false`, `minBtnH: 44`, `minCtrlH: 44`, `startBtnVisible: true`, visual PNGs inspected via `read_file`.


---

## Wave B Remediation & Verification Log (`hex-defense`, `cyber-rogue`, `glitch-dungeon`)

- **Owner**: `prng-batchb` (`hex-defense`, `cyber-rogue`, `glitch-dungeon` per `#124`, `#138`).
- **Changes Applied**:
  - **`games/active/hex-defense/index.html` (*Citadel Bastion*)**:
    - Replaced awkward `EMP INHIBITOR` wrap with crisp single-line `.turret-card` sizing (`min-width: 96px` desk / `84px` mob, `empLines: 1`) + vector SVG icons replacing all OS emojis (`⚡💣🌀🛡️🏆💥`), and compacted mobile `#hud-dock` onto 1 clean row.
    - Replaced `93%` dark void & uniform `"L1"` circles with a cached highland canyon vista (`getBackdropCache()` + `releaseRenderCaches()`), 2.5D beveled sandstone/slate hex tiles, carved Siege Gate with animated entry chevron, fortified crimson/brass Citadel Keep with 6 corner bastions, rotating multi-part Pulse Laser / Siege Mortar / EMP Coil turrets with gold rank pips, sculpted enemy craft silhouettes, `cosmeticRand()`, `resetChallengeSeedIfPresent()`, and filtered `triangle`/noise audio foley (`getHdNoiseBuffer`).
  - **`games/active/cyber-rogue/index.html` (*Tactical Hoplite*)**:
    - Compacted board metrics (`TILE_W = 66, TILE_H = 52, GRID_Y = 72`, Row 7 ending at `436/540`) so `#action-bar` sits completely below the arena on both `1280x720` (`row7BottomPx: 581, actionBarTopPx: 656`) and `390x844` (`row7BottomPx: 489, actionBarTopPx: 726`), and wrapped mobile `#hud` + 2x2 `#action-bar` beside `#mobile-dpad` (`scrollW: 390 === 390`).
    - Replaced all OS emojis (`🏛️📦🌀🛡️⚡🗡️⏳⚔️🔥🩸✨`) on board tiles, HUD, and Blessing cards with bespoke vector art (marble Doric altar + sapphire brazier, banded oak & gold chest, swirling emerald descent stairwell) over a cached sunlit travertine & sandstone colosseum floor (`getArenaCache()` + `releaseRenderCaches()`), sculpted underworld enemies, Spartan Hoplite cloak/crest/shield, zero hot-loop `shadowBlur`, `cosmeticRand()`, `resetChallengeSeedIfPresent()`, and filtered `triangle` foley.
  - **`games/active/glitch-dungeon/index.html` (*Trick Dungeon*)**:
    - Replaced `#0a0d14` void & 4% hairline strokes with a cached torchlit limestone masonry crypt (`getMasonryCache()` + `releaseRenderCaches()`), vaulted archways, hanging chains, animated teardrop wall torches with warm radial glow, beveled stone capstones + crack seams on `crumble`/`disappear` blocks, carved vector `RUNE` tablet (zero `'⚡'` emoji), arched emerald exit door (zero `shadowBlur`), hooded delver sprite with fluttering crimson scarf, coarse-pointer-gated `#touchControls`, `cosmeticRand()`, `resetChallengeSeedIfPresent()`, and filtered `triangle` foley.
- **Verification (post-final-edit)**:
  - Automated suites: `node scripts/test-games-qa.js` (`601/601`), `node scripts/test-game-feel.js --strict` (`375/375`, `50/50 S-Tier`), `node scripts/test-domain07-hidpi.js` (`12/12`), `node scripts/test-adversarial-challenger.js` (`102/102`).
  - Live Chromium Playwright (`1280x720` desktop & `390x844` mobile, DPR 2) Start + Active PNGs visually inspected via `read_file`: `0` console/page errors, `scrollWidth === innerWidth` on all 10 captures, `hex-defense` (`credits: "250 Cr"`, `waveBtn: "WAVE ACTIVE"`, `empLines: 1`), `cyber-rogue` (`noOcclusion: true`, `dpadVis: "none"` desk / `"block"` mob), `glitch-dungeon` (`room: "1/15"`, `touchDisplay: "none"` desk / `"flex"` mob).

---

## Wave E Forensic Pre-Upgrade Audit (`plasma-assault`, `neon-strike-force`, `hex-defense`, `tower-defense-neon`)

- **Auditor / Owner**: `@hidpi-batcha` (`#189` Wave E cohort; critique recorded prior to any Wave E code changes).
- **Target Cohort**: `plasma-assault`, `neon-strike-force`, `hex-defense`, `tower-defense-neon`.

### Defect Findings (`WE-14-01` .. `WE-14-08`)

1. **`WE-14-01` (`games/active/plasma-assault/index.html:234-258, 306-315`) — Raw Unfiltered `sawtooth` Audio & Bypassed Plasma Envelopes**:
   - Fallback `'shoot'` (`L248-258`) and `'thrust'` (`L306-315`) instantiate raw `sawtooth` oscillators routed directly to `gain -> bus` without any `BiquadFilterNode`, while `L234-240` delegates `'shoot'`/`'explode'` to `NexoraSDK.audio` with zero custom filtered plasma-cannon or thrust rumble shaping.
2. **`WE-14-02` (`games/active/plasma-assault/index.html:595-825`) — Monotonous Asteroid Loop (Missing Reactor Core Objective, Shield-Ram & Boss Telegraph)**:
   - Every sector spawns identical splitting asteroids (`spawnAsteroidField(4 + level * 2)`, `L822`) with no focal objective to protect, no active Overcharge Shield-Ram shockwave burst, and no boss wave warning telegraph or capital-ship encounter.
3. **`WE-14-03` (`games/active/neon-strike-force/index.html:316-326, 351-376`) — Raw Unfiltered `sawtooth` Launch & Flat Alert/Upgrade Audio**:
   - `playSound('launch')` (`L316-326`) uses an unfiltered `sawtooth` ramp (`320Hz -> 80Hz`), and `'siren'` (`L351-363`) / `'upgrade'` (`L365-376`) lack lowpass/bandpass harmonic shaping and mechanical rotor/cannon foley.
4. **`WE-14-04` (`games/active/neon-strike-force/index.html:650-706, 854-1048`) — Missing Tactical Airstrike & Periodic Armored Walker Boss**:
   - Wave defense relies exclusively on manual flak clicks against missiles/MIRVs, stealth bombers, and orbital satellites; there is no rechargeable/deployable **Tactical Airstrike Beacon** for crowd clearing and no ground-assault **Armored Walker Boss** on interval waves.
5. **`WE-14-05` (`games/active/hex-defense/index.html:250-266, 732-764, 1172-1228`) — Only 3 Turret Archetypes (Missing `Prism Beam` Continuous Refraction Laser)**:
   - `TURRET_DEFS` only defines `laser`, `mortar`, and `emp`, even though `keydown` (`L920`) already checks hotkeys `1-4`. Adding a 4th **Prism Beam** continuous refraction tower fills the `[4]` tactical slot with ramping single-target + refracted split-beam DPS.
6. **`WE-14-06` (`games/active/hex-defense/index.html:301-317, 878, 1290-1295`) — Hard Wave-10 Cap (Missing Endless Overdrive Mode)**:
   - `startWave()` (`L878`) and wave completion (`L1290-1293`) terminate unconditionally at `WAVES.length` (Wave 10) with `triggerVictory()` offering only `PLAY AGAIN` (`L315`) instead of continuing into an **Endless Overdrive Mode** past Wave 10.
7. **`WE-14-07` (`games/active/tower-defense-neon/index.html:1586-1630`) — Isolated Frost & Mortar Systems (No Shatter Synergy)**:
   - `MORTAR` shell impacts (`L1623-1629`) apply identical linear distance falloff damage regardless of enemy cryo state (`e.slowTimer > 0` / `e.stunTimer > 0`), missing a rewarding **Frost + Mortar Shatter Synergy** (`1.6x` splash multiplier + cryo shard particle burst).
8. **`WE-14-08` (`games/active/tower-defense-neon/index.html:342-369, 1039, 1324-1328`) — Hard Wave Cap & Missing Endless Mode Toggle Past Wave 10**:
   - `updateGame()` (`L1324-1328`) forces `handleGameOver(true)` at Wave 15 with zero **Endless Mode toggle** on the HUD/Start/Victory flow to keep escalating past Wave 10+ / Wave 15+.

### Wave E Remediation Blueprint
- **`plasma-assault`**: Add an orbital **Friendly Reactor Core** (`reactorCore`) near center-sector with rotating energy rings and repair/shield pulses (enemy raiders / hunter drones target it or player shields it; losing it breaches hull/triggers crisis or game over cleanly), **Overcharge Shield-Ram Shockwave** (`Space`/`Shift`/`Q`/button or automatic/active discharge at 100% Overcharge via `[F]`/`[C]`/HUD button + mobile tap button, blasting asteroids & reflecting shockwaves!), **Boss Wave Telegraph** (warning banner + siren + Dreadnought Boss every 3rd sector), and `BiquadFilterNode`-shaped plasma/thruster/shockwave audio (replacing raw unfiltered `sawtooth`).
- **`neon-strike-force`**: Add **Tactical Airstrike Beacon drop** (`[A]` / HUD button / canvas call-in when charged by intercepts, sweeping twin stealth jets & carpeting flak shockwaves across incoming threats), **Armored Walker Boss** at wave intervals (`wave % 2 === 0` or `wave % 3 === 0`, plus Wave 2+ cadence so players encounter it quickly, marching along the seawall deck firing skyward plasma flares with multi-hit armored chassis & HP bar), and filtered rotor/cannon/missile foley replacing raw `sawtooth`.
- **`hex-defense`**: Add **4th Tower (`Prism Beam` `[4]` — continuous refraction laser)** with multi-prism crystal turret art, ramping heat beam + secondary refraction arc to nearby foes, and **Endless Overdrive Mode** toggle + post-Wave-10 unlock (`ENDLESS OVERDRIVE` button in HUD & Victory modal generating infinite scaling Wave 11+ formations), preserving `getBackdropCache()` & `releaseRenderCaches()`.
- **`tower-defense-neon`**: Add **Frost + Mortar Shatter Synergy** (chilled/frozen enemies hit by `MORTAR` splash or cluster bomblets take **`1.6x` SHATTER!** damage with icy shard burst particles + crystalline shatter chime) and an **Endless Mode toggle** (`#btn-endless` + Start/Victory continuation past Wave 10/15 with scaling endless waves & periodic Colossus titans).

### Wave E Remediation & Verification Log (`@hidpi-batcha`)
- **Changes Applied**:
  - **`games/active/plasma-assault/index.html`**: Added central orbital **Friendly Reactor Core Objective** (`reactorCore` with rotating stabilizer fins, proximity shield/overcharge aura, and Core-Hunter Raider drones), **Overcharge Shield-Ram Shockwave** (`triggerShieldRam()` on `Q`/`F` or mobile `#btn-ram`, `210px` AoE blast shattering asteroids/raiders/boss orbs + `+8%` Core repair), **2.6s Boss Wave Telegraph** (`bossTelegraphTimer`) leading into Sector Dreadnought encounters every 2nd sector, `BiquadFilterNode`-shaped Web Audio (`triangle`/`sine` + `_paNoiseBuf`, zero raw unfiltered `sawtooth`), and `min-height: 44px` mobile `.btn`.
  - **`games/active/neon-strike-force/index.html`**: Added **Tactical Airstrike Beacon Drop** (`dropAirstrikeBeacon()` on `[A]` or top-sky `#airstrikeBtn` pill summoning twin Strike Jets dropping 5 staggered carpet flak shockwaves), periodic **Armored Siege Walker Boss** (`walkerBosses` marching along the seawall horizon launching high-arc flares), filtered anti-air cannon + rotor/jet/armor-clang audio (`_nsfNoiseBuf` + `BiquadFilter`, eliminating raw `sawtooth`), and `min-height: 44px` mobile `.citadel-btn`.
  - **`games/active/hex-defense/index.html`**: Added **4th Tower (`Prism Beam` `[4]` — `225 Cr`)** firing a continuous heat-ramping refraction laser (`activePrismBeams`) with level-scaled secondary target refraction splits (`1/2/3`) + `'prism'` crystalline chime, and **Endless Overdrive Mode** (`#startEndlessBtn` toggle + `#endlessBtn` Victory continuation via `getWaveDef()` scaling Wave 11+ endlessly), strictly preserving `getBackdropCache()` and `releaseRenderCaches()`.
  - **`games/active/tower-defense-neon/index.html`**: Added **Frost + Mortar Shatter Synergy** (`1.6x` mortar splash + Level 3 bomblet damage against `slowTimer > 0 || stunTimer > 0` enemies with cyan/ice shard particle bursts + `playSound('shatter')` chime) and **Endless Mode Toggle** (`#btn-endless` HUD pill, `#btn-endless-start` Start toggle, and `#btn-continue-endless` Victory continuation scaling infinitely past Wave 10/15).
- **Verification (post-final-edit)**:
  - `node scripts/test-codebase.js`: **1118 / 1118 PASSED** (`0` failures)
  - `node scripts/test-domain07-hidpi.js`: **12 / 12 PASSED** (`0` failures)
  - `node scripts/test-game-feel.js --strict`: **375 / 375 PASSED (`50 / 50 S-Tier`)**
  - `node scripts/test-games-qa.js`: **601 / 601 PASSED** (`0` failures)
  - `node tests/test-domain34-audio-dsp.js`: **8 / 8 PASSED** (`0` failures)
  - `node scripts/test-adversarial-challenger.js`: **102 / 102 PASSED** (`0` failures)
  - Live Chromium Playwright (`verify_wavee.mjs`, `127.0.0.1:0` across `1280x720`, `390x844`, `356x199`, `deviceScaleFactor: 2`; active desktop & mobile PNGs inspected via `read_file`): `0` console/page errors, `overflowX: false` on start & active frames across all 12 runs, `ctaFits: true` (`btnH >= 44` on desktop & `390x844` mobile), zero HUD/battery occlusion.

---

## Wave F Forensic Pre-Upgrade Audit (`glitch-dungeon`, `neon-knight`)

- **Auditor / Owner**: `@game-critic-d` (`#203` Wave F cohort; critique recorded strictly prior to any Wave F code changes).
- **Target Cohort**: `games/active/glitch-dungeon/index.html` (*Trick Dungeon*) & `games/active/neon-knight/index.html` (*Aegis Rampart*).

### Defect Findings (`WF-14-01` .. `WF-14-05`)

1. **`WF-14-01` (`games/active/glitch-dungeon/index.html:402-449`) — Sine-Blip Footsteps, Per-Call Noise Allocations & Silent Torches**:
   - Even after Wave B replaced `'square'` in `sfxJump`/`sfxDeath` (`L402-417`), `sfxFootstep()` (`L410-412`) remains a sterile `155Hz` `'sine'` chirp (`playTone(155 + cosmeticRand() * 40, 0.03, 'sine', 0.04, 60)`) with zero stone boot-thud noise transient.
   - `sfxJump()` and `sfxDeath()` lack filtered cloth-whoosh / rubble-crunch noise layers; `sfxTrap()` (`L430`) allocates a brand-new `createBuffer()` on every trigger; and wall torches (`L724-725`, `L1400-1434`) have zero acoustic ember-crackle cadence in dungeon rooms.
2. **`WF-14-02` (`games/active/neon-knight/index.html:619-663`) — Residual Raw Unfiltered `sawtooth` & `square` Combat SFX**:
   - `playSound('dash')` (`L622`) fires an unfiltered `'sawtooth'` directly into `bus` (`220Hz -> 60Hz`).
   - `playSound('hammerSlam')` (`L652`) fires an unfiltered `'square'` directly into `bus` (`110Hz -> 20Hz`).
   - `playSound('slash')` (`L524`) and `playSound('hit')` (`L583`) allocate fresh white-noise `AudioBuffer` instances per swing/hit instead of sharing a cached noise buffer.
3. **`WF-14-03` (`games/active/neon-knight/index.html:542-580`) — Simple 2-Oscillator Parry & Unlayered Shield Block**:
   - `playSound('parry')` (`L542-564`) uses only a `triangle + sine` octave pair (`880->440Hz` / `1760->880Hz`) without crisp steel clash noise or bronze-bell inharmonic partials (`1 : 1.52 : 2.38` via `BiquadFilter`), and `playSound('shieldBlock')` lacks metallic plate resonance.
4. **`WF-14-04` (`games/active/neon-knight/index.html:1460-1486, 2010-2027`) — Subtle Gatekeeper Telegraph & Unmarked Stagger States**:
   - When the Armored Gatekeeper enters `en.attackPhase = 'telegraph'` (`L1461-1463`), `draw()` (`L2010-2027`) does not render a high-visibility crimson/gold radial slam warning zone or pulsing raised warhammer flare (`attackPhase` also stays `'slam'` without cleanly resetting back to `'walk'`).
   - Staggered enemies (`en.staggerTimer > 0`, `L1370`, `L1594`) lack visual stagger sparks or orbiting stun indicators during their critical vulnerability window.

### Wave F Remediation Blueprint
- **`glitch-dungeon`**: Add cached `_gdNoiseBuf`, replace `sfxFootstep()` with **damped stone boot-thud noise** (`bandpass` grit transient + low `105->44Hz` masonry body thump), upgrade `sfxJump`/`sfxLand`/`sfxDeath` with `BiquadFilter` air-whoosh & stone-rubble foley, reuse `_gdNoiseBuf` in `sfxTrap()`, and add subtle warm **torch crackle cadence** (`sfxTorchCrackle()`) + rising sconce spark motes.
- **`neon-knight`**: Add cached `_nkNoiseBuf`, replace raw `'sawtooth'` (`dash`) and `'square'` (`hammerSlam`) with `BiquadFilter`-shaped wind rush and heavy anvil/stone shockwaves, upgrade `'parry'` & `'shieldBlock'` to **metallic blade clash + shield parry bronze bell harmonic ring**, and render a crisp zero-`shadowBlur` **Boss Phase Telegraph Flare** + **Stagger Sparks** on stunned enemies.

### Wave F Remediation & Verification Log (`@game-critic-d`)
- **Changes Applied**:
  - **`games/active/glitch-dungeon/index.html`**: Added cached `_gdNoiseBuf` (`getGdNoiseBuf`) + `playFilteredNoise()`, replaced `155Hz` `sine` `sfxFootstep()` with **damped stone boot-thud noise** (`bandpass` masonry grit + low `104->42Hz` `triangle` heel thump), added `BiquadFilter` air-whoosh / rubble-crunch foley to `sfxJump()`, `sfxLand()`, `sfxDeath()`, reused `_gdNoiseBuf` in `sfxTrap()`, and added periodic warm **torch crackle cadence** (`sfxTorchCrackle()` + rising sconce amber ember motes in `update()`).
  - **`games/active/neon-knight/index.html`**: Added cached `_nkNoiseBuf` (`getNkNoiseBuf`) + `playNkNoise()`, eliminated the remaining raw unfiltered `'sawtooth'` (`playSound('dash')`) and `'square'` (`playSound('hammerSlam')`) waves via `BiquadFilter`-shaped cloak wind rush and obsidian anvil/stone slam layers, upgraded `'parry'` & `'shieldBlock'` with **metallic blade clash + bronze bell inharmonic partials (`740 / 1125 / 1780Hz`)**, added crisp zero-`shadowBlur` **Boss Phase Telegraph Flare** (pulsing ground slam arc + lifted glaring warhammer + star flare) and **orbiting Stagger Sparks** on stunned enemies.
- **Verification (post-final-edit)**:
  - `node scripts/test-codebase.js`: **1118 / 1118 PASSED** (`0` failures)
  - `node scripts/test-domain22-framepacing.js`: **27 / 27 PASSED** (`0` failures)
  - `node scripts/test-domain07-hidpi.js`: **12 / 12 PASSED** (`0` failures)
  - `node tests/test-domain34-audio-dsp.js`: **8 / 8 PASSED** (`0` failures)
  - `node scripts/test-games-qa.js`: **601 / 601 PASSED** (`0` failures)
  - `node scripts/test-game-feel.js --strict`: **375 / 375 PASSED (`50 / 50 S-Tier`)** (`0` failures)
  - `node scripts/test-adversarial-challenger.js`: **102 / 102 PASSED** (`0` failures)
  - Live Chromium Playwright (`verify_wave_f.mjs`, `127.0.0.1:0` across `1280x720`, `390x844`, `356x199`, `deviceScaleFactor: 2`): `0` console/page errors, `overflowX: false` across all 3 viewports, mobile `minBtnH: 44`, `btnFitsY: true`, compact `startBtnVisible: true`; active desktop & mobile PNGs (`wf_glitch-dungeon_*.png`, `wf_neon-knight_*.png`) inspected via `read_file`.
