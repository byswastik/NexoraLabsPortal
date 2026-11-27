# BRUTAL CRITIQUE 08: Thumbnail Hall of Shame — Start-Menu Crops, Black Voids & `[object Object]`

**Scope**: All **50** active thumbnails in `public/thumbs/*.webp` mapped against `portal/metadata/games-db.js`.  
**Inspection Method**: Generated 2 full-catalog 5×5 contact sheets (25 games per sheet, zero UI overlays) via scratch Playwright script `C:\Users\swast\.gemini\antigravity\brain\cb7320be-7c9c-47c5-9ae4-668271b746e5\scratch\thumb_sheet.mjs` (`127.0.0.1:0` HTTP server) and visually inspected **every single tile** via `read_file` on:
- `C:\Users\swast\.gemini\antigravity\brain\cb7320be-7c9c-47c5-9ae4-668271b746e5\scratch\thumbs_sheet_1.png` (Games `#01`–`#25`)
- `C:\Users\swast\.gemini\antigravity\brain\cb7320be-7c9c-47c5-9ae4-668271b746e5\scratch\thumbs_sheet_2.png` (Games `#26`–`#50`)

**Verdict**: **2.2 / 10** — Over **75% of the catalog thumbnails fail basic storefront quality**. Instead of bespoke active-gameplay key art, the catalog is plagued by **13 cropped start-screen modals** (including **6 with completely mismatched legacy titles**), **14 near-empty black voids**, **1 literal `[object Object]` rendering bug**, and **16+ HUD-overlap/dev-debug captures**.

---

## 1. Failure Mode Taxonomy (Empirical Counts Across All 50 Games)

| Defect Category | Count | % of Catalog | Worst Offenders |
| :--- | :---: | :---: | :--- |
| **A. Cropped Start Menu / Modal Text Wall** | **13** | 26% | `neon-drift-3d` (Flagship #1!), `galaxy-dash`, `cosmic-swarm`, `neon-drops`, `tower-defense-neon`, `hex-defense` |
| **B. Title Mismatch (Thumb ≠ DB Card Title)** | **6** | 12% | `Touge Legends 3D`→`NEON DRIFT 3D`, `Galactic Vanguard`→`COSMIC SWARM`, `Orb Drop`→`SUIKA MERGE`, `Cosmic Devourer`→`NEON HOLE`, `Citadel TD`→`NEON DEFENSE`, `Hex Drop 7`→`HEX STACK` |
| **C. Black Void / Empty Grid (>80% Blank Dark)** | **14** | 28% | `pixel-gridiron`, `grid-claim`, `grid-shooter`, `quantum-flapper`, `grapple-node`, `neon-moto`, `plasma-assault`, `cyber-city-builder`, `quantum-pinball`, `stickman-rope`, `draw-to-smash` |
| **D. Broken `[object Object]` Render Bug** | **1** | 2% | `hex-merge` (`HexaMath 2048` — 3 white hexes stamped with literal `[object Object]`) |
| **E. HUD Text Collisions / Raw Touch Buttons** | **16** | 32% | `neon-pulse` (`MISSCombo:`), `laser-path` (overlapping top-right text), `void-ping`, `word-block`, `neon-chess` (`REBOOT`) |
| **F. Clean, Storefront-Grade Key Art** | **~6** | 12% | `cyber-drifter-2099`, `cyber-runner`, `neon-grid-runner`, `shatter-crush`, `neon-knight`, `neon-snake` (still need HUD/button cleanup) |

*(Note: Categories A–E overlap on several worst-offender tiles.)*

---

## 2. The Hall of Shame — Top 12 Most Embarrassing Thumbnails

1. **`#46 HexaMath 2048` (`hex-merge.webp`, 9.4 KB) — Score: 1/10**: Literally renders **`[object Object]`** in bold black text inside three white hexagons on an empty black hex grid, with `SCORE: 0` floating in the top right. Also visibly leaks into `NextGameDrawer` (`11-gameplayer-leaderboard-and-tips.png`).
2. **`#32 Touge Legends 3D` (`neon-drift-3d.webp`, 17.2 KB) — Score: 1/10**: This is the **#1 `2x2` FLAGSHIP hero tile** on the homepage (`01b-games-catalog-masonry.png`)! It shows ZERO car and ZERO road—just a giant start-screen modal reading **`NEON DRIFT 3D`** (wrong title!), a paragraph of instructions, huge `START ENGINE` / `GARAGE TUNING` buttons, and clipped bottom text!
3. **`#25 Gridiron Blitz` (`pixel-gridiron.webp`, 4.9 KB) — Score: 1/10**: A pitch-black rectangle with 3 red dots, 2 cyan dots, and tiny text `DRIVES: 1/4`, `ENDZONE`, `SCORE: 0`. Looks like a broken 1978 LED toy, not a football game.
4. **`#34 Citadel Bastion` (`hex-defense.webp`, 7.4 KB) — Score: 1/10**: Pure black box displaying `HEX DEFENSE / Tap to Start / ap empty hex to build turret ($50`—cropped off both left and right edges, wrong title, zero turret/hex artwork!).
5. **`#15 Beat Aim` (`neon-pulse.webp`, 8.0 KB) — Score: 2/10**: `Score: 0` crashes into giant red `MISS` crashing into purple `Combo: 0` (`MISSCombo: 0`) above 4 empty cyan rectangles.
6. **`#03 Galactic Vanguard` (`cosmic-swarm.webp`, 16.5 KB) — Score: 2/10**: Huge `COSMIC SWARM` start screen wall of text (`MOVE: WASD / ARROWS / TOUCH DRAG...`) with clipped bottom `TAP OR PRESS SPACE TO INITIATE`; card star turns it into `OSMIC SWARM`.
7. **`#06 Galaxy Dash` (`galaxy-dash.webp`, 13.8 KB) — Score: 2/10**: Huge `GALAXY DASH` modal box with `LAUNCH FIGHTER` / `SHIP HANGAR` buttons and clipped footer text; card star turns it into `LAXY DASH`.
8. **`#41 Orb Drop: Bubble Merge` (`neon-drops.webp`, 18.9 KB) — Score: 2/10**: Giant `SUIKA MERGE` modal (wrong title!) with `INITIATE FUSION` / `FUSION LAB` buttons and clipped controls, zero visible fruit/orbs.
9. **`#50 Citadel TD` (`tower-defense-neon.webp`, 14.9 KB) — Score: 2/10**: Giant `NEON DEFENSE / CYBER GRID FIREWALL` start modal (wrong title!) with hot-pink `DEPLOY PROTOCOLS` pill and tiny white instruction list on pure black.
10. **`#45 Cosmic Devourer` (`singularity-io.webp`, 7.0 KB) — Score: 2/10**: Pure black void with plain text `NEON HOLE / Eat everything smaller than you / Tap to Start` (wrong title, zero black-hole artwork).
11. **`#33 Gravity Runner` (`gravity-shift.webp`, 8.4 KB) & `#35 Beat Storm` (`rhythm-tap.webp`, 7.7 KB) — Score: 2/10**: Identical bare black rectangles with 3 lines of monospace start text (`GRAVITY SHIFT / Tap or press Space to Start`, `RHYTHM TAP / Tap or press Enter to Start`), zero gameplay graphics.
12. **`#24 Laser Slicer` (`grid-claim.webp`, 5.5 KB) — Score: 2/10**: 95% empty dark grid with `TERRITORY: 0.1%`, `TIME: 01:51`, and `[W/A/S/D] or [Swipe] to Steer | Claim Territory`—zero active slicing action.

---

## 3. Complete 50-Game Thumbnail Forensic Catalogue

| # | Game ID | DB Card Title | Size | Observed Visual Contents in Contact Sheet | Primary Defect(s) | Score |
| :---: | :--- | :--- | :---: | :--- | :--- | :---: |
| 01 | `cyber-drifter-2099` | Sunset Micro-Drift | 7.1 KB | Synthwave sunset sun, pink grid road, low-poly car rear | Slight crop at bottom; passable key art | **7/10** |
| 02 | `neon-knight` | Aegis Rampart | 7.6 KB | Moonlit tower, knight, gargoyles; `KNIGHT GLORY 0 / WAVE 1` HUD | HUD labels slightly tight at top edge | **6/10** |
| 03 | `cosmic-swarm` | Galactic Vanguard | 16.5 KB | `COSMIC SWARM` start screen + wall of control text, clipped bottom | Start-menu crop; title mismatch; star clips `C` | **2/10** |
| 04 | `laser-path` | Prism Logic | 5.7 KB | Black void, 2 small circles, `PRISMS: 3` overlapping `LEVEL: 1 | BEST 0`, grey arrow buttons | Black void; overlapping HUD text; sterile buttons | **2/10** |
| 05 | `grid-overload` | Swarm Survivor | 6.1 KB | Dark grid with glowing cyan/magenta blobs and `+10` floats | Slightly muddy/dark, clipped top green bar | **5/10** |
| 06 | `galaxy-dash` | Galaxy Dash | 13.8 KB | Modal box `GALAXY DASH`, `LAUNCH FIGHTER` / `SHIP HANGAR` buttons | Start-menu crop; dock slices buttons; star clips `GA` | **2/10** |
| 07 | `neon-racer` | Slot-Car Overdrive | 16.9 KB | Glowing curved racetrack with 3 cars + `4th LAP 1/3`, `← → GAS` | Busy HUD & mobile arrow overlays at bottom | **5/10** |
| 08 | `retro-blocks` | Master Blocks | 6.4 KB | Small centered Tetris grid in ~70% dark void, tiny unreadable HUD | Tiny subject; 70% black void; microscopic text | **3/10** |
| 09 | `cyber-runner` | Velocity Sprint | 11.4 KB | Perspective neon skyline, grid floor, cyan runner, `▼ ▲` buttons | Cleanest action composition; minor corner buttons | **7/10** |
| 10 | `neon-chess` | Zen Chess Masters | 12.1 KB | Flat purple/green silhouette pieces, `WHITE'S TURN`, `REBOOT` button | Looks like debug dev UI, not Zen Chess; cropped | **3/10** |
| 11 | `cyber-drift` | Wave Glider | 6.4 KB | Dark sea/sky wave glider with `▼ DIVE` / `▲ JUMP` buttons | Bottom touch buttons collide with card dock | **5/10** |
| 12 | `grid-shooter` | Geometry Surge | 8.5 KB | 90% black grid void, yellow `WAVE 1`, microscopic clipped bottom text | Black void; unreadable tiny HUD | **2/10** |
| 13 | `void-ping` | Void Ping | 11.5 KB | Neon pong arena with colliding text (`AI BOT POINT! SMASH READY`) + `SMASH` button | Overlapping unreadable HUD text; giant button | **3/10** |
| 14 | `quantum-flapper` | Aero Flutter | 5.6 KB | 90% black void, 4 tiny blurred top HUD boxes, 2 vertical neon slits | Black void; nearly invisible player craft | **2/10** |
| 15 | `neon-pulse` | Beat Aim | 8.0 KB | `Score: 0` + giant red `MISS` + purple `Combo: 0` colliding over 4 empty boxes | Broken colliding HUD text (`MISSCombo:`); dull art | **2/10** |
| 16 | `neon-fusion` | Orbital Radial Merge | 13.7 KB | Black hole core + glowing numbered planets + bottom hint text | Passable core art; bottom hint clipped by dock | **5/10** |
| 17 | `drive-protocol` | Hill Climb Offroad | 5.9 KB | Flat blue sky, brown slope, tiny yellow buggy, cropped top HUD | Empty flat sky; tiny focal vehicle | **5/10** |
| 18 | `glitch-dungeon` | Trick Dungeon | 4.5 KB | Pure black box with `GLITCH DUNGEON` + dark `Click / Tap to Start` | Black-void start screen; zero gameplay art | **2/10** |
| 19 | `grapple-node` | Slingshot Ricochet | 7.2 KB | 85% black void, 2 neon lines, 1 yellow dot, clipped bottom text | Black void; sparse placeholder primitives | **2/10** |
| 20 | `hex-stack` | Hex Drop 7 | 6.3 KB | Pure black box with `HEX STACK`, 3 hexagons, `TAP OR PRESS ANY KEY` | Start-menu crop; title mismatch; zero board art | **2/10** |
| 21 | `neon-moto` | Moto Stunt Trials | 5.2 KB | 90% black void, 1 cyan stick-figure bike on 1 cyan line, `0.4s ★0 ♥3` | Black void; barren stick-line art | **2/10** |
| 22 | `orbit-dash` | Orbit Dash | 6.5 KB | Clipped `ORBIT DASH` header at top, 2 faint rings, `TAP / SPACE / CLICK TO START` | Start-menu crop; 85% black void | **2/10** |
| 23 | `shadow-tag` | Phantom Heist | 9.9 KB | Murky dark-green stealth view + `STEP 1: RECOVER SECURITY KEYCARD ALPHA` | Too dark/low-contrast; verbose HUD banner | **4/10** |
| 24 | `grid-claim` | Laser Slicer | 5.5 KB | 95% empty dark grid, `TERRITORY: 0.1%`, `TIME: 01:51`, control hint | Empty black void; zero active gameplay | **2/10** |
| 25 | `pixel-gridiron` | Gridiron Blitz | 4.9 KB | Pure black void + 3 red dots + 2 cyan dots + `ENDZONE` | Black void; no field lines/turf/players | **1/10** |
| 26 | `dual-circuit` | Dual Spark Co-op | 10.6 KB | Two sterile purple/cyan wireframe grids + `L-CIRCUIT / LEVEL 1 / R-CIRCUIT` | Sterile dev-grid look + bottom control text | **4/10** |
| 27 | `grid-connect-4` | Four in a Row | 15.6 KB | Blue Connect-4 board with red/yellow discs + full UI header bar | Clean board, but polluted with `1P vs AI / New Match` UI | **5/10** |
| 28 | `plasma-assault` | Nova Inertia 360 | 11.6 KB | 90% black void, faint red polygons, tiny `FIRE`/`THRUST` corner pads | Black void; unreadable tiny shapes & HUD | **2/10** |
| 29 | `neon-snake` | Slither Surge | 17.9 KB | Glowing green snake + colorful orbs + `GHOST PHASE 1.9S` + `DASH` button | Vibrant gameplay, but cluttered by bottom text & `DASH` | **6/10** |
| 30 | `shatter-crush` | Shatter Crush | 10.7 KB | Bright neon brick-breaker wall + ball sparks + `SCORE: 60 / LVL: 1` | Strong vibrant focal point; minor HUD text | **6/10** |
| 31 | `cyber-rogue` | Tactical Hoplite | 10.6 KB | Clean dungeon tile grid with character & bottom ability toolbar | Readable board, slightly dark & cramped toolbar | **5/10** |
| 32 | `neon-drift-3d` | Touge Legends 3D | 17.2 KB | Giant `NEON DRIFT 3D` modal (`START ENGINE` / `GARAGE TUNING`), clipped footer | Flagship #1 tile! Start-menu crop + title mismatch | **1/10** |
| 33 | `gravity-shift` | Gravity Runner | 8.4 KB | Pure black screen: `GRAVITY SHIFT / Tap or press Space to Start` | Black-void start screen; zero art; title mismatch | **2/10** |
| 34 | `hex-defense` | Citadel Bastion | 7.4 KB | Pure black screen: `HEX DEFENSE / Tap to Start / ap empty hex... ($50` | Cropped start-menu text; zero art; title mismatch | **1/10** |
| 35 | `rhythm-tap` | Beat Storm | 7.7 KB | Pure black screen: `RHYTHM TAP / Tap or press Enter to Start` | Black-void start screen; zero art; title mismatch | **2/10** |
| 36 | `neon-strike-force` | Citadel Interceptor | 20.8 KB | Green missile radar + 5-column top HUD table + `ALPHA/BRAVO/CHARLIE` | Cramped, noisy HUD clutter at top and bottom | **4/10** |
| 37 | `cyber-city-builder` | Skyline Architect | 6.0 KB | 90% dark empty grid + faint blue lines + tiny `ROAD / SECTOR / REACTOR` bar | Empty void; no actual city buildings visible | **2/10** |
| 38 | `synthwave-tennis` | Cyber Court Tennis | 4.9 KB | Sparse magenta perspective court + single paddle + `SCORE: 0` | Very sparse/empty composition; no ball/opponent action | **4/10** |
| 39 | `glitch-typing` | Type Defense | 10.4 KB | 70% dark void + `WARN` badge + small on-screen QWERTY keyboard | Mostly empty void; tiny illegible HUD | **3/10** |
| 40 | `quantum-pinball` | Quantum Pinball | 5.2 KB | 85% black void, 2 cyan guide lines, 3 magenta circles, `SCORE: 0 / BALLS: 3` | Black void; no table bumpers/flippers detail | **2/10** |
| 41 | `neon-drops` | Orb Drop: Bubble Merge | 18.9 KB | Giant `SUIKA MERGE` modal (`INITIATE FUSION` / `FUSION LAB`), clipped footer | Start-menu crop; title mismatch; zero orbs shown | **2/10** |
| 42 | `neon-grid-runner` | Phase Runner | 8.8 KB | Perspective cyber lane with runner, coins, glowing sky | Cleanest runner shot; minor top HUD (`11 m`, `x1`) | **7/10** |
| 43 | `stickman-rope` | Grapple Wire | 6.6 KB | 90% black void, 2 tiny dots, 1 cyan triangle, `39 m / STAGE 1` pills | Black void; microscopic subject | **2/10** |
| 44 | `territory-io` | Hex Conquest | 10.3 KB | Half-screen `ARENA LEADERBOARD` modal blocking tiny teal square | Modal covers 50% of thumbnail; boring empty canvas | **2/10** |
| 45 | `singularity-io` | Cosmic Devourer | 7.0 KB | Pure black screen: hot-pink `NEON HOLE / Eat everything smaller / Tap to Start` | Black-void start screen; title mismatch | **2/10** |
| 46 | `hex-merge` | HexaMath 2048 | 9.4 KB | 3 white hexes literally printing **`[object Object]`** on dark hex grid | **BROKEN CODE BUG** (`[object Object]`) | **1/10** |
| 47 | `water-sort` | Color Fluid Lab | 6.8 KB | 4 tall neon tubes on pure black void, `SCORE: 0` overlapping tube #3 | Black void; HUD overlapping tube; sparse scene | **3/10** |
| 48 | `word-block` | Cipher Blocks | 12.6 KB | 6×6 letter grid on black void, `SCORE: 0` overlapping letter `F` | HUD overlaps grid tile `F`; stark black background | **4/10** |
| 49 | `draw-to-smash` | Draw & Smash | 5.8 KB | 90% black void, 1 tiny cyan chevron, microscopic top toolbar | Black void; no smashable physics scene visible | **2/10** |
| 50 | `tower-defense-neon` | Citadel TD | 14.9 KB | Giant `NEON DEFENSE` modal (`DEPLOY PROTOCOLS` + clipped white instructions) | Start-menu crop; title mismatch; zero towers | **2/10** |

---

## 4. Concrete Overhaul Directives for Phase 2

1. **Fix `hex-merge` (`[object Object]`) immediately** in the game's tile renderer *and* regenerate `public/thumbs/hex-merge.webp` + `-lg.webp`.
2. **Ban start-screen thumbnails completely**: Every thumbnail must be captured *mid-action* (with the game's start modal dismissed, `PLAY` clicked, and 1–3 seconds of live gameplay/entities/particles on screen—or rendered from a dedicated clean key-art mode with **zero UI modals, zero touch arrows, and zero `SCORE: 0` / tutorial text clutter**).
3. **Eliminate all 14 Black Voids**: Games like `pixel-gridiron`, `grid-claim`, `grid-shooter`, `quantum-flapper`, `grapple-node`, `neon-moto`, `plasma-assault`, `cyber-city-builder`, `quantum-pinball`, `stickman-rope`, and `draw-to-smash` need real environmental backgrounds (turf/yard lines, rich arenas, parallax skylines, glowing pinball tables) *before* re-capturing thumbnails—otherwise a screenshot of a black void just faithfully exposes a barren game canvas.
4. **Update `*-lg.webp` hero variants in lockstep**: Ensure `Home.js` carousel slides and `2x2` flagship cards (`neon-drift-3d`, `cosmic-swarm`, `galaxy-dash`, `tower-defense-neon`, `neon-chess`, `pixel-gridiron`) receive crisp, title-free, action-packed `4:3` / `16:9` key art.
