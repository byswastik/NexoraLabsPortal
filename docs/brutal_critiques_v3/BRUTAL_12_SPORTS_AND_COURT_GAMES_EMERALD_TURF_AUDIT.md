# BRUTAL_12 — Sports & Court Games: Emerald Turf, 3D Court & Table Audit

**Scope**: `pixel-gridiron`, `synthwave-tennis`, `void-ping`  
**Audit Method**: Headless Chromium live captures at `1280x720` (`deviceScaleFactor: 2`, `2560x1440` backing store) for Start + Active frames (`capture_brutal_09_12.mjs`, zero runtime console/page errors), plus targeted inspection of `games/active/<id>/index.html`.  
**Phase 1 Rule**: Critique only — zero code modifications applied.

---

## Executive Summary & Unsparing Scorecard

Every single sports & court game in this audit contains **immediately visible HUD/canvas collisions or physics-breaking scoring bugs** verified directly in the live Chromium screenshots:

- **`pixel-gridiron` ("Gridiron Blitz")** paints `BALL ON: 20 YD` **directly on top of `★ TITANS ENDZONE ★`** (`:1510` vs HTML HUD), **slices every painted yardage number (`10..50..10`) right through its middle with the horizontal yard line** (`:1507` `textBaseline='middle'` + `:1548` `ly - 6`), and renders players as 18px flat rectangles with two white leg sticks.
- **`synthwave-tennis` ("Cyber Court Tennis")** still bears the **forbidden `"CYBER"` AI-slop title (`:6`)**, contains a **fatal missing point-cooldown physics bug (`:668-694`, `:949-970`)** where a bouncing ball awards points **60 times per second** during the 1-second serve delay (exploding the score to **`3 : 3`** in 2.5s and **stacking `ACE! POINT P1` + `POINT P2` banners directly on top of each other** in `synthwave-tennis_active.png`!), and leaves the top 50% of the viewport pure empty black.
- **`void-ping` ("Void Ping")** draws its full-height bright cyan center net line (`:1497-1498`) **straight through the `CAMPAIGN` badge, `SERIES` badge, and bottom controls hint**, while its Magnus curve trail breaks into 10 disconnected floating circles across an empty black box.

| Title (`id`) | Visual Craft | Court / Turf Quality | Physics & Gameplay Hygiene | HUD & Overlay Integrity | Overall | Primary Fatal Defect |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **Gridiron Blitz** (`pixel-gridiron`) | **4 / 10** | **4 / 10** | **5 / 10** | **2 / 10** | **3.8 / 10** | `BALL ON: 20 YD` covers `TITANS ENDZONE`; yard lines strike straight through `10-50` numbers (`:1548`) |
| **Cyber Court Tennis** (`synthwave-tennis`) | **3 / 10** | **3 / 10** | **1 / 10** | **1 / 10** | **2.0 / 10** | Missing `isServing` guard fires `awardPoint` every frame (`3:3` in 2s) + overlapping banners + `"Cyber"` title |
| **Void Ping** (`void-ping`) | **4 / 10** | **3 / 10** | **5 / 10** | **2 / 10** | **3.5 / 10** | Vertical cyan net line slices straight through top `CAMPAIGN`/`SERIES` pills and bottom footer (`:1497`) |

---

## 1. `pixel-gridiron` — "Gridiron Blitz" (`games/active/pixel-gridiron/index.html`)

### Live Screenshot Evidence (`pixel-gridiron_start.png`, `pixel-gridiron_active.png`)
- **Pre-Snap & Active Pocket (`DOWN: 1st & 10`, `BALL ON: 20 YD`)**:
  1. **HUD Collides with Endzone Text**: Top-center HUD pill `BALL ON: 20 YD` sits right at `y ≈ 20-50px`, **completely obscuring the first half of the yellow `★ TITANS ENDZONE ★` canvas headline** (`y = H * 0.06`, `43px`)! Only `...NS ENDZONE ★` peeks out!
  2. **Yard Lines Strike Through Every Yard Number**: Look closely at the left and right sideline numbers (`10`, `20`, `30`, `40`, `50`, `40`, `30`, `20`, `10`) — **every single yard line cuts horizontally straight across the painted numbers!**
  3. **Minimalist Player Sprites & Missing Field Context**: Players (`drawRetroPlayer`, `:1601-1643`) are 18x14 colored boxes with circle heads, single dark visor bars, and two vertical white trouser rectangles; zero jersey numbers, zero arms/football held by QB, zero route arrows drawn on the turf before snap, zero yellow goalpost fork in the endzone, and zero stadium sidelines/benches/crowd outside the white field border.

### Exact Code Defects & Line Citations
- **`DEF-12-01` [CRITICAL — HUD Pill Occludes Endzone Banner] (`games/active/pixel-gridiron/index.html:1491-1511`)**: Canvas draws `★ TITANS ENDZONE ★` at `H * 0.06` (`43px` at `720p`) directly underneath the HTML `.hud-bar` pills (`BALL ON: 20 YD`). Fix by shifting the field canvas top padding below the HUD bar OR centering the endzone wordmark cleanly inside an unobstructed endzone band (`top HUD bar` docked above `y=0` or offset cleanly).
- **`DEF-12-02` [HIGH — Yard Line Strikethrough Bug on Yard Numbers] (`:1507` & `:1548-1550`)**: Line `1507` sets `ctx.textBaseline = 'middle'` for the endzone banner and never resets it before line `1548` (`fillText(printedNum, 38, ly - 6)`). With `13px` bold monospace centered at `ly - 6`, the glyphs extend to `ly + 0.5px`, colliding squarely with the `2px..3.5px` white yard line drawn at `ly`! Classic football numbers sit straddling/inset 18px away or neatly split (`2 | 0` or offset cleanly inside the field numbers band with `textBaseline = 'bottom'` at `ly - 6` or rotated `±90°` along the hash lanes).
- **`DEF-12-03` [MEDIUM — Bare Box Players & Missing Route Telegraphing] (`:1601-1643`)**: Add shoulder-pad silhouettes, contrasting sleeve stripes, arms, visible brown laced football on ball-carrier/QB, yellow endzone goalpost, and crisp dotted turf route previews (`SLANT`, `POST`, `FLY`) pre-snap.

---

## 2. `synthwave-tennis` — "Cyber Court Tennis" (`games/active/synthwave-tennis/index.html`)

### Live Screenshot Evidence (`synthwave-tennis_start.png`, `synthwave-tennis_active.png`)
- **Start Screen**: Bears the **AI-slop `"CYBER COURT TENNIS"` title** (`<title>Cyber Court Tennis</title>` and `.modal-title`), directly violating GEMINI.md Rule #8 against generic `"cyber-"` branding.
- **Active Gameplay (`P1 (YOU) 3 : 3 AI (NOVICE)`)**:
  1. **RUNAWAY SCORE & STACKED POPUP COLLISION**: Within ~2.5 seconds of starting the match in headless capture (without even finishing a proper rally!), the scoreboard already reads **`3 : 3`**, and the center of the screen displays **BOTH cyan `ACE! POINT P1` AND pink `POINT P2` smeared right on top of each other**!
  2. **50% Empty Black Upper Half + Wireframe Court**: Above the far baseline (`y ≈ 360px`), the entire upper half of `synthwave-tennis_active.png` is pure solid `#04060d` black emptiness (notice `:1072-1082` draws a `#0a0f24` "Stadium Grandstands" polygon, yet fills it with zero stadium tiers, zero crowd dots, zero floodlight towers, zero horizon glow, and zero scoreboard!). The court floor (`:1090`) is dark navy `#06132b` barely distinguishable from the surrounding `#0a0f24` dark floor, making it read as neon cyan wireframe sticks floating in blackness rather than a real hard/clay/emerald court.
  3. **Flat Box Paddles**: `drawPaddle3D` draws simple cyan/pink rounded rectangles (`player1`, `player2`) with no racket frame/strings, player torso shadow, or swing animation arc.

### Exact Code Defects & Line Citations
- **`DEF-12-04` [CRITICAL — Missing Point-Awarded / Serving State Guard Causes Multi-Point Spam] (`games/active/synthwave-tennis/index.html:668-694`, `:949-970`)**:
  - When `ball.bounces >= 2` (`:949`) or net collision occurs (`:960-970`), `awardPoint(...)` increments score and schedules `setTimeout(() => serveBall(!p1Won), 1000)` (`:688-692`), **leaving `gameState === 'PLAYING'` and ball kinematics active for the entire 1000ms delay!**
  - On every subsequent `requestAnimationFrame` tick during that 1-second window, `updatePhysics()` keeps stepping `ball` and firing `awardPoint()` + `addPopup()` repeatedly—exploding scores to `3 : 3` in seconds and stacking overlapping `ACE! POINT P1` / `POINT P2` floating texts at `(width/2, height/2 - 50)`!
  - Fix by introducing a `roundState = 'LIVE' | 'POINT_DELAY'` guard (or `isPointPending` boolean) cleared only inside `serveBall()`, resetting/freezing ball bounce checks immediately on point end, and replacing `setTimeout` with a deterministic paused-frame timer in `updatePhysics(dt)`.
- **`DEF-12-05` [HIGH — Forbidden `"Cyber"` Slop Title & Empty Black Upper Arena] (`:6`, `:1071-1098`)**: Rebrand cleanly (e.g., **"Grand Slam Neon"** or **"Twilight Court Tennis"** — zero `"cyber"` prefix), add true hard-court / emerald-grass / twilight stadium tier geometry with stadium floodlights, crowd light shimmer, contrasting green/blue court surface fill (`#0d3b66` inside lines, `#134e4a` or `#0a2e38` apron), and articulated player + racket swing graphics.

---

## 3. `void-ping` — "Void Ping" (`games/active/void-ping/index.html`)

### Live Screenshot Evidence (`void-ping_start.png`, `void-ping_active.png`)
- **Start Screen**: Clean mode selector (`SOLO CAMPAIGN`, `2P DESK-MATE`, `BRICK PONG` + 4 AI personalities), though backdrop is near-black void.
- **Active Gameplay (`0 - 0`, `CAMPAIGN`)**:
  1. **CENTER NET LINE SLICES THROUGH TOP & BOTTOM UI**: Look down the vertical center (`x = W/2`) of `void-ping_active.png` — the bright glowing `#00f3ff` vertical line (`draw()` `:1497-1498`, spanning `y = 20` to `y = H - 20`) cuts **straight underneath/through the `CAMPAIGN` pill, `SERIES: P1 [0] - [0] P2` pill, AND literally intersects the `P2:` letters of the bottom controls footer**!
  2. **Beaded Trail Dots Instead of Fluid Ribbon**: `ball.trail` (`:1575-1581`) renders as 10 visibly separated circular dots (`arc()`) floating across empty darkness rather than a smooth tapered spline ribbon; and the background (`:1469-1488`) is a bare `#040714` rectangle with 1px borders and zero cyber-table depth, bevels, or impact grid ripples.

### Exact Code Defects & Line Citations
- **`DEF-12-06` [HIGH — Center Net Line & Border Box Intersect HUD/Footer Safe Areas] (`games/active/void-ping/index.html:1479, 1497-1505`)**: Hardcoded `20..H-20` table bounds ignore the top HUD zone (`~86px`) and bottom control legend (`~34px`), letting the neon cyan net line stab right through HUD badges and footer text. Fix by inset-framing the physical cyber table cleanly inside a dedicated safe-play rectangle (`topPad = 92`, `bottomPad = 42`, `sidePad = 32`) with a visible beveled table border, corner posts, and recessed surface sheen.
- **`DEF-12-07` [MEDIUM — Disconnected Bead Ball Trail & Flat Void Arena] (`:1575-1581`)**: Replace discrete dot stamps (`ctx.arc`) with a tapered `lineTo` additive ribbon trail plus subtle table-surface center emblem / grid pulse on paddle smash.

---

## Phase 2 Wave A Remediation & Verification Log (`pixel-gridiron`, `synthwave-tennis`, `void-ping`)

### Implemented Upgrades
1. **`games/active/pixel-gridiron/index.html` (*Gridiron Blitz*)**:
   - Added `getFieldBounds()` reserving a dedicated top stadium scoreboard fascia (`hudClearance = 58px` desktop / `84px` mobile) strictly above `★ TITANS ENDZONE ★`, eliminating the `BALL ON: 20 YD` HUD collision.
   - Anchored the golden goalpost fork cleanly on the back endline above the endzone lettering, added `textBaseline = 'bottom'` yardage numerals (`ly - 4`) eliminating line strikethrough on `10..50..10`, added inner hash rails, midfield `T` crest, sunlit stadium spotlight, pre-snap dotted route preview arrows (`SLANT`/`POST`/`FLY`), and articulated uniformed players with shoulder stripes, arms, facemask cages, and tucked football.
2. **`games/active/synthwave-tennis/index.html` (*Grand Slam Tennis*)**:
   - Fixed the P0 `awardPoint` 60Hz multi-point runaway bug by adding `roundState = 'LIVE' | 'POINT_OVER'` and `serveDelayTimer` inside `updatePhysics(dt)`, stopping instant `3:3` tie explosions and stacked point banners.
   - Scrubbed `"Cyber"` branding (`<title>Grand Slam Tennis</title>`, `.court-*` classes, `GRAND SLAM TENNIS` modal), crafted an open-air golden-hour twilight stadium (tiered bleachers, crowd silhouettes, lit floodlight towers, emerald championship run-off apron, blue acrylic hardcourt with chalk lines, 3D net mesh + tape + strap, optic yellow felt ball with altitude-scaled ground shadow, and articulated athletes with swinging oval rackets), and layered `bandpass` string-bed pop + court bounce foley.
3. **`games/active/void-ping/index.html` (*Void Ping*)**:
   - Added `getTableBounds()` to frame the cobalt/slate ping-pong table inside top HUD and bottom footer safe margins so the center net and clamp posts (`tb.top .. tb.bottom`) and Brick Pong bricks stay cleanly inside the table with zero UI intersection.
   - Replaced disconnected trail dots and hot-loop `shadowBlur` with a smooth tapered gradient polygon ribbon trail and crisp poly-ball `bandpass` click foley (`1850Hz`).

### Observed Verification Outputs
- **`verify_wave_a_batcha.mjs` (Headless Chromium `1280x720` & `390x844`, `deviceScaleFactor: 2`)**:
  - `pixel-gridiron`: `desktop` (`2560x1440` / `1280x720`), `mobile` (`780x1688` / `390x844`), `ovfX=false`, `errs=0`. Visually inspected `pixel-gridiron_desktop_start.png`, `pixel-gridiron_desktop_active.png`, `pixel-gridiron_mobile_active.png`: zero HUD/endzone overlap, clean goalpost clearance, zero yard-number strikethrough, crisp pre-snap routes & uniformed sprites.
  - `synthwave-tennis`: `desktop` (`2560x1440` / `1280x720`), `mobile` (`780x1688` / `390x844`), `ovfX=false`, `errs=0`, `scores={"p1":"0","p2":"1"}` (single clean point per rally!). Visually inspected `synthwave-tennis_desktop_start.png`, `synthwave-tennis_desktop_active.png`, `synthwave-tennis_mobile_active.png`: golden-hour stadium bleachers/lights, emerald apron, blue court, articulated players & rackets, zero stacked popups.
  - `void-ping`: `desktop` (`2560x1440` / `1280x720`), `mobile` (`780x1688` / `390x844`), `ovfX=false`, `errs=0`, `scores={"p1":"0","p2":"1"}` / `{"p1":"0","p2":"2"}`. Visually inspected `void-ping_desktop_active.png`, `void-ping_mobile_active.png`: net bounded cleanly to table clamp posts, zero HUD/footer overlap, smooth continuous polygon ribbon trail.
- **`node scripts/test-domain07-hidpi.js`**: `12 / 12 CHECKS PASSED (0 FAILED)`.
- **`node scripts/test-game-feel.js --strict`**: `375 / 375` checks passed (`50 / 50 S-Tier`).
- **`node scripts/test-games-qa.js`**: `601 / 601` checks passed (`0 FAILED`).
- **`node scripts/test-adversarial-challenger.js`**: `100 / 102` passed (all owned Batch A Wave A titles passed; 2 failures strictly in external `grapple-node` owned by another concurrent Wave A worker).

---

## Wave E Forensic Critique (`synthwave-tennis`, `shatter-crush`, `dual-circuit` — `@ux-critic-b`)

### Exact Gaps Identified Before Wave E Implementation
1. **`games/active/synthwave-tennis/index.html` (*Grand Slam Tennis*)**:
   - **Single Surface Monotony (`DEF-12-08`) (`:232-236`, `:978`, `:1192-1209`)**: Matches lock exclusively to a single blue acrylic hardcourt (`#163d6e -> #205b9e`) with static `0.82` ground restitution and fixed ball speed—zero Clay (high bounce, slower spin rallies) or Grass (low skid bounce, rapid pace) strategic surface selection.
   - **Unfiltered Smash Sawtooth (`DEF-12-09`) (`:490-506`)**: `playSound('smash')` emits an unfiltered `sawtooth` sweep (`520Hz -> 60Hz`) without a `BiquadFilterNode`, sounding harsh compared to the layered acoustic `'hit'` string-bed transient (`:440-472`).
2. **`games/active/shatter-crush/index.html` (*Shatter Crush*)**:
   - **Missing Magnet Pickup & Boss-Brick Wave (`DEF-12-10`) (`:833-903`, `:1002-1090`)**: `POWER_TYPES` omits any Ball Magnet (`M`) catch bonus mechanic, and levels `1-5` lack an Armored Boss-Brick wave formation with visible boss armor bars.
   - **Unfiltered Chime & Brick Transients (`DEF-12-11`) (`:449-595`)**: `'brick'`, `'powerup'`, and `'level_clear'` send tones directly to `dest` without `lowpass` warmth shaping.
3. **`games/active/dual-circuit/index.html` (*Dual Spark Co-op*)**:
   - **No Overload Chain Combo Reward (`DEF-12-12`) (`:1375-1435`)**: Sequential switch triggers, portal syncs, and rapid chamber cooperation yield flat points (`+1000` only on clear) without an active chain-combo multiplier or escalating clockwork brass gear escapement foley.

### Wave E Implementation & Verification Log (`@ux-critic-b`)
- **`games/active/synthwave-tennis/index.html` (*Grand Slam Tennis*)**: Added **3-Court Surface Selector** (`#btn-surface-hard`, `#btn-surface-clay`, `#btn-surface-grass` driving `COURT_SURFACES` physics bounce restitution/pace + live surface apron/court palette in `render()`) and routed `playSound('smash')` through a `lowpass` `BiquadFilterNode` (`1750 -> 360Hz`).
- **`games/active/shatter-crush/index.html` (*Shatter Crush*)**: Added **Magnet Catch (`M`)** powerup (`hasMagnet`, `magnetTimer`, capsule/ball attraction + `+150 MAGNET CATCH!`), **Armored Boss-Brick waves** (`isBoss`, 5 HP with gold crown HP pips), and `lowpass` `BiquadFilterNode` chime shaping on `'brick'` & `'powerup'`.
- **`games/active/dual-circuit/index.html` (*Dual Spark Co-op*)**: Added **`triggerOverloadChain()`** combo multiplier (`4.5s` window up to `x6`, `+100 * chainCount` wired into switches & portals) plus `'chain'` clockwork brass harmonic foley.
- **Verification (post-final-edit)**:
  - `node scripts/test-codebase.js`: **1118 / 1118 PASSED** (`0` failures)
  - `node scripts/test-games-qa.js`: **601 / 601 PASSED** (`0` failures)
  - `node scripts/test-game-feel.js --strict`: **375 / 375 PASSED** (`50 / 50 S-Tier`)
  - `node tests/test-domain34-audio-dsp.js`: **8 / 8 PASSED** (`0` failures)
  - `node scripts/test-domain07-hidpi.js`: **12 / 12 PASSED** (`0` failures)
  - `node scripts/test-adversarial-challenger.js`: **102 / 102 PASSED** (`0` failures)
  - **Playwright Chromium (`verify_wave_e.mjs`, `127.0.0.1:0`, `1280x720`, `390x844`, `356x199`, `wave_e_desktop_sheet.png` & `wave_e_mobile_sheet.png` inspected via `read_file`)**: `0` errors and `overflow: false` (`scrollW === innerW`) across all 9 captures for `synthwave-tennis`, `shatter-crush`, and `dual-circuit`; Clay court, rainbow/TNT brick grid, and mobile twin-bot controls verified crisp with zero HUD clipping.
