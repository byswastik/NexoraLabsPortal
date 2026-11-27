# BRUTAL 24: Mobile Touch Playability & Portrait Ergonomics Audit

**Auditor:** `game-critic-d` (Forensic Phase 1 — Visually Verified via 21 Live `390x844` Playwright Captures)  
**Visual Evidence Directory:** `C:\Users\swast\.gemini\antigravity\brain\cb7320be-7c9c-47c5-9ae4-668271b746e5\scratch\mobile_shots\` (19 standalone games + 2 portal `GamePlayer` frames inspected via `read_file`)  
**Overall Mobile Ergonomics Score:** **3.6 / 10**

---

## Executive Verdict: Unplayable Control Collisions & Tiny Sub-Fitts Buttons

Every game in `portal/metadata/games-db.js` claims `"mobile": true`, and `GamePlayer.js:370` stamps a green badge reading **`KEYBOARD & TOUCH OPTIMIZED`** on every game page. Live `390x844` Playwright testing with `hasTouch: true, isMobile: true` proves that claim false across multiple genres:

1. **0 / 50 Games Use `games/shared/nexora-touch.js`!** (`Uses NexoraTouch: 0` in `forensic_scan.json`). Every game hand-rolls inconsistent touch CSS/listeners—and several break completely at `390px` width.
2. **Severe On-Screen Button Collisions & Horizontal Overflow:**
   - `neon-knight` clips its 6th button off the right edge (`ovfX: true`, verified in `mobile_shots/neon-knight.png`).
   - `plasma-assault` stacks 7 circular buttons over the bottom HUD bar AND over its virtual thumbstick (`mobile_shots/plasma-assault.png`).
   - `neon-drift-3d` renders its `DRIFT` button directly on top of the `T3 ROCKET` nitro gauge (`mobile_shots/neon-drift-3d.png`).
3. **Portal `supportsVirtualPad` Double-Pad Catastrophe (`GamePlayer.js:516, 650-663`):**
   - `games-db.js` marks **10 games** as `supportsVirtualPad: true` (`cyber-rogue`, `cyber-runner`, `drive-protocol`, `galaxy-dash`, `glitch-dungeon`, `neon-drift-3d`, `neon-grid-runner`, `neon-knight`, `neon-snake`, `shadow-tag`).
   - **8 of those 10 ALREADY have their own internal HTML touch buttons/joysticks**, and `neon-drift-3d` is a **racing game**! In `mobile_shots/portal_neon-drift-3d.png`, `GamePlayer` injects a generic `B JUMP` / `A FIRE` / `FLIP` overlay directly on top of the `356x199px` iframe's `START DOWNHILL` button!
4. **Sub-44px Fitts's Law Violations on Portrait Puzzles & Boards:**
   - Top action buttons in `water-sort` (`22px` tall), `laser-path` (`24px` tall), `word-block` (`26px` tall), and `hex-defense` (`24px` tall) are nearly half the `44x44px` minimum comfortable finger target.
5. **199px-Tall Landscape Iframe Postage Stamp (`portal/styles/main.css:2935-2943`):**
   - In portrait mobile (`390x844`), landscape games render inside a **`356 x 199 px` box** (`portal_neon-drift-3d.png`), forcing thumbs onto tiny `46px` buttons inside a 2-inch-tall strip while a cookie banner and portal controls occupy the rest of the screen.

---

## Genre-by-Genre `390x844` Visual & Metric Audit

### 1. Landscape Action & Dual-Stick Shooters — **Score: 2.3 / 10** *(Worst Breakage)*

| Game | Measured `390x844` Findings (`capture_report.json` + PNG Inspection) | Code Root Cause | Score |
| :--- | :--- | :--- | :---: |
| **`plasma-assault`** | **Unplayable Bottom Pileup (`mobile_shots/plasma-assault.png`):** 7 buttons (`⟲`, `⟳`, `PULL`, `WARP`, `BRAKE`, `FIRE`, `THRUST`) overlap each other, overlap the `READY [SHIFT] \| ONLINE` HUD text, AND collide with the virtual joystick circle! | `games/active/plasma-assault/index.html:104-112, 136-153` hardcodes overlapping `bottom`/`left`/`right` offsets for 7 buttons + bottom HUD at 390px width. | **1.5/10** |
| **`neon-knight`** | **Horizontal Overflow & Clipping (`mobile_shots/neon-knight.png`):** `ovfX: true`. All 6 buttons (`◀`, `▶`, `▲`, `⚔️`, `⚡`, `🛡️`) are jammed along the bottom floor; the `🛡️` Parry button is **sliced in half off the right edge** of the 390px screen! Start/GameOver `PLAY` buttons are `85x36px` (`<44px` tall). | `games/active/neon-knight/index.html:219-243, 345-356`: `62*2 + 56*4 + gaps + 40px padding = 436px > 390px`, with zero `@media (max-width: 560px)` shrinkage on `.mBtn`! | **2.0/10** |
| **`cosmic-swarm`** | **Zero Touch Affordance (`mobile_shots/cosmic-swarm.png`):** Top-left HUD (`SCORE \| BEST \| WEAPON: PULSE BLASTER (LV 1)`) wraps into 4 tall lines covering the upper-left corner (partially occluding incoming enemies), and there is **zero visible thumbstick or drag ring** on canvas. | `games/active/cosmic-swarm/index.html:481-498`: listens to `touchstart`/`touchmove` directly on canvas with no visual finger ring or deadzone indicator (`touchUI: false`). | **3.2/10** |
| **`grid-shooter`** | **Clean Sticks, Zero Labels (`mobile_shots/grid-shooter.png`):** Dual glowing blue/red pads at bottom look spacious, **but** have zero `MOVE` / `AIM` iconography/labels, and player ship spawns near right edge on narrow 390px canvas. | `games/active/grid-shooter/index.html` | **5.0/10** |

---

### 2. Landscape Racers & Runners — **Score: 3.1 / 10**

| Game | Measured `390x844` Findings (`capture_report.json` + PNG Inspection) | Code Root Cause | Score |
| :--- | :--- | :--- | :---: |
| **`neon-drift-3d`** | **Button-Over-HUD Overlap (`mobile_shots/neon-drift-3d.png`):** `DRIFT` button directly covers `T3 ROCKET` on `#nitro-container`! Start buttons (`174x34px`, `165x34px`) are `<44px` tall. In portal (`portal_neon-drift-3d.png`), `GamePlayer` dumps `B JUMP / A FIRE / FLIP` right over the `356x199` canvas! | `games/active/neon-drift-3d/index.html:183-187`: `#nitro-container` stays `bottom: 8px` centered (`width: 200px`) right where `#mobile-controls` (`bottom: 8px; right: 8px`) places `DRIFT/NITRO/BRAKE`. `games-db.js` erroneously sets `supportsVirtualPad: true`. | **2.5/10** |
| **`cyber-runner`** | **Lane Clipping in Portrait (`mobile_shots/cyber-runner.png`):** Fixed world-space `LANE_WIDTH` pushes outer track rails **off the left and right edges** of the 390px viewport! Top HUD chip slightly clips skyline text (`CORE`), and only `▼`/`▲` buttons appear (swipe left/right has no visual hint). | `games/active/cyber-runner/index.html:1081-1087` (`project` uses fixed `fov = 280` & fixed `LANE_WIDTH` without responsive width scaling). | **3.5/10** |
| **`cyber-drifter-2099`** | **Zoomed-In Track (`mobile_shots/cyber-drifter-2099.png`):** Car is off-track at bottom while upper track curve fills top; `◀`/`▶` + `DRIFT` circle buttons sit cleanly at bottom (`68x68px`), though `DRIFT` is far right with no brake button. | `games/active/cyber-drifter-2099/index.html:36-62, 135-143` | **4.5/10** |
| **`drive-protocol`** | **Huge Pedals, Empty Sky (`mobile_shots/drive-protocol.png`):** `90x90px` `BRAKE`/`GAS` pedals (`L66-78`) are awesome Fitts targets! However, in portrait (`390x844`), `70%` of the screen is blank blue sky and the tiny 4x4 sits far below center. | `games/active/drive-protocol/index.html:66-78` | **5.2/10** |
| **`neon-racer`** | **Hidden Controls (`mobile_shots/neon-racer.png`):** Look at `mobile_shots/neon-racer.png` — `←`, `→`, and `GAS` buttons are clean (`52x52px`), **yet** `capture_report.json` flagged `touchUI: false` only by class regex, and in-game `52px` buttons sit nicely in corners without overlapping the track. Portrait track fills screen well! | `games/active/neon-racer/index.html:233-235, 295-303` | **6.2/10** |
| **`stickman-rope`** | **1-Second Void Death + Tiny Buttons (`mobile_shots/stickman-rope.png`):** `RETRY RUN` (`134x34px`) and `SKIN WARDROBE` (`180x34px`) fail 44px height; zero on-screen "HOLD TO SWING" visual touch pulse or ring feedback when pressing the canvas. | `games/active/stickman-rope/index.html:206, 649, 933` | **2.5/10** |
| **`quantum-flapper`** | **Tiny Modal Buttons (`mobile_shots/quantum-flapper.png`):** `PLAY` (`66x32px`), `UPGRADES` (`110x32px`), `PLAY AGAIN` (`119x32px`) are only `32px` tall; `SLIPSTREAM 1x` wraps onto a 2nd row under `NODES CLEARED`. | `games/active/quantum-flapper/index.html:107-125` | **4.2/10** |

---

### 3. Portrait Puzzles (`water-sort`, `word-block`, `laser-path`, `grid-connect-4`, `neon-drops`) — **Score: 4.9 / 10**

| Game | Measured `390x844` Findings (`capture_report.json` + PNG Inspection) | Code Root Cause | Score |
| :--- | :--- | :--- | :---: |
| **`water-sort`** | **Microscopic Top Toolbar (`mobile_shots/water-sort.png`):** `+ TUBE` (`61x22px`), `UNDO` (`54x22px`), `RESET` (`59x22px`) are **22px tall**—painful to tap with a thumb near the top notch/status bar! Middle 45% of `390x844` is well-sized tubes, bottom 25% is empty void. | `games/active/water-sort/index.html:232` (`.hud-action-btn { padding: 4px 10px; font-size: 11px; }` shrinks height to 22px!). | **4.8/10** |
| **`word-block`** | **Tiny Top Buttons (`mobile_shots/word-block.png`):** `Puzzle Mode` (`78x26px`), `Shuffle` (`52x26px`), `Restart` (`52x26px`) are **26px tall**. Letter grid (`6x6`) is crisp and very thumb-friendly, **except** there is no haptic pulse or enlarged hovered-tile pop under the thumb so your finger obscures the letter you're dragging over! | `games/active/word-block/index.html:93-96` (`.wood-btn { padding: 5px 8px; }`). | **5.4/10** |
| **`laser-path`** | **24px Header Buttons & Edge-Hugging Toolbox (`mobile_shots/laser-path.png`):** `⚡ FIRE LASER` (`105x24px`) and `↺ RESET` (`69x24px`) are `24px` tall. Bottom toolbox items (`50x50px`) work, **but** dragging a small mirror node under a fingertip hides its 45° angle—needs an elevated finger-offset reticle! | `games/active/laser-path/index.html:200-204` | **4.5/10** |
| **`grid-connect-4`** | **42px Top Buttons (`mobile_shots/grid-connect-4.png`):** `AI: Medium` (`81x42`), `1P vs AI` (`62x42`), `New Match` (`79x42`) wrap awkwardly inside rounded pills; board itself fits 390px cleanly with zero overflow. | `games/active/grid-connect-4/index.html` | **6.0/10** |
| **`neon-drops`** | **Tiny Modal Buttons (`mobile_shots/neon-drops.png`):** `Play Now` (`95x35`), `Bubble Shop` (`115x35`) are `35px` tall. In-game shooter + bottom-right `BURST 1 READY` button fit cleanly, though dragging aim near bottom edge can conflict with iOS Home Indicator swipe. | `games/active/neon-drops/index.html` | **5.5/10** |

---

### 4. Touch Boards & Strategy (`neon-chess`, `pixel-gridiron`, `hex-defense`) — **Score: 3.9 / 10**

| Game | Measured `390x844` Findings (`capture_report.json` + PNG Inspection) | Code Root Cause | Score |
| :--- | :--- | :--- | :---: |
| **`neon-chess`** | **3-Line Squished Top Pills (`mobile_shots/neon-chess.png`):** Look at the top bar—`1P vs AI` wraps vertically into 3 stacked lines (`1P / vs / AI`), `AI: Master` wraps to 2 lines, and `0 PTS` wraps to 2 lines! Buttons are `42px` tall (`<44px`), and tapping small `~44px` squares works, though piece-drag lacks an elevated zoomed preview above the thumb. | `games/active/neon-chess/index.html:80-101` (`.hud-panel` forces 6 elements across `358px` inner width). | **4.6/10** |
| **`pixel-gridiron`** | **HUD Overlap + Hidden In-Play Controls (`mobile_shots/pixel-gridiron.png`):** Top `BEST: 0` chip wraps to row 2 and **collides directly onto `TITANS ENDZONE ★`**! At `390x844`, the 100-yard field becomes very tall/narrow, and drag-to-pass lacks an on-field thumb reticle; `PLAY NEW DRIVE` (`175x36px`) is `<44px` tall. | `games/active/pixel-gridiron/index.html:311-325` | **3.5/10** |
| **`hex-defense`** | **Text Clipping & 24px Wave Button (`mobile_shots/hex-defense.png`):** `▶ SEND WAVE` (`102x24px`) is only **24px tall**! `INVASION` text overflows outside its hexagon border, and bottom turret cards have inconsistent text alignment (`PULSE LASER` centered vs `HEX MORTAR`/`EMP INHIBITOR` left-wrapped). | `games/active/hex-defense/index.html:227-247` | **3.6/10** |

---

## Portal Mobile Shell (`GamePlayer.js` & `main.css`) Failures

1. **`supportsVirtualPad` Mismatch (`portal/metadata/games-db.js` + `GamePlayer.js:650-663`):**
   - `neon-drift-3d` (racing), `drive-protocol` (racing), `cyber-runner` (runner), `galaxy-dash` (shooter), `neon-grid-runner` (runner), `neon-knight` (action), `glitch-dungeon` (platformer), and `shadow-tag` (stealth) already render custom touch controls, yet `games-db.js` flags `supportsVirtualPad: true`, causing `GamePlayer.js` to draw a **second competing virtual gamepad (`B JUMP`, `A FIRE`, `FLIP`) directly over the game** (`mobile_shots/portal_neon-drift-3d.png`)!
   - Meanwhile, `cyber-rogue` (`vpadDb: true, vpadInGame: false`) and `neon-snake` (`vpadDb: true, vpadInGame: false`) rely on the portal overlay, while 40 other games have `supportsVirtualPad: false`.
2. **Portrait Viewport Starvation for Landscape Games (`portal/styles/main.css:2935-2943`):**
   - On `390x844` portrait mobile, `portal_neon-drift-3d.png` shows the game iframe squeezed to **`356 x 199 px`**, while `GamePlayer.js:437-440` renders a small `TAP FOR FULLSCREEN` pill in the corner, and the cookie banner covers the lower controls.
3. **Missing Haptic & Visual Touch Feedback:**
   - Only a handful of games call `navigator.vibrate(10)` (`cyber-runner:1007`), and games using canvas drag (`cosmic-swarm`, `word-block`, `laser-path`, `neon-chess`, `pixel-gridiron`, `singularity-io`) provide **zero finger-ring/ripple visual feedback** or thumb-offset visibility.

---

## Phase 2 Overhaul Mandates
1. **Enforce `>= 44x44px` Minimum Touch Targets & Zero Overflow Across All 50 Games:** Fix `neon-knight` (`6` buttons -> ergonomic 2-row or compact cluster within `390px`), `plasma-assault` (unify onto `NexoraTouch` virtual joystick + 3 clean non-overlapping right-thumb buttons), `water-sort`/`word-block`/`laser-path`/`hex-defense` (`min-height: 44px; min-width: 44px`), and `neon-chess`/`pixel-gridiron` header wrapping.
2. **Fix `neon-drift-3d` Nitro Bar Collision & `supportsVirtualPad` Registry:** Reposition `#nitro-container` above mobile controls on `<= 560px`, and set `supportsVirtualPad: false` in `games-db.js` for the 8 games that already provide native touch controls (eliminating the double-pad collision seen in `portal_neon-drift-3d.png`).
3. **Responsive Portrait Camera & Thumb-Offset Reticles:** Fix `cyber-runner`'s fixed `LANE_WIDTH` FOV clipping in portrait; add visible touch rings (`NexoraTouch.draw`) to `cosmic-swarm`, `singularity-io`, and `stickman-rope`, and add thumb-offset magnifier/reticles to `laser-path`, `word-block`, and `neon-chess`.

---

## Wave F Full 50-Game Mobile & Embed Responsive Sweep Plan

*(Appended prior to Wave F audit execution per Critique-First invariant.)*

- **Methodology (`390x844` Touch Portrait + `356x199` Mini-Embed + `1280x720` Desktop)**:
  - Verify `scrollWidth <= innerWidth` across all 3 viewports on **Start** and **Active** frames for every game (`50 / 50`).
  - Measure visible Start CTA bounding boxes on `390x844` (`height >= 44px`, inside viewport bounds) and `356x199` (unclipped `ctaFits === true`).
  - Inspect Pause (`NEXORA_PAUSE` / `Esc` / `P`) and Restart (`NEXORA_RESTART_GAME` / restart flow) behavior without runtime exceptions or horizontal bleed.

### Wave F Mobile & Embed Remediation & Verification Log (`50 / 50`)

- **Remediation Across 15 Unlocked Titles**:
  - `games/active/grid-claim/index.html`: Compacted `#mobile-controls` (`.control-group` `gap: 6px`, `.action-btn` `48x48px`) under `@media (max-height: 560px), (max-width: 520px)` to eliminate `368/356` overflow at `356x199`, and enforced `min-height: 44px` on `.btn`.
  - Enforced `min-height: 44px` mobile touch targets (and `flex-wrap: wrap` on compact 4-button HUD toolbars where needed) across `cosmic-swarm` (`.cta-btn`), `draw-to-smash` (`.hud-btn`, `.btn-primary`, `.btn-secondary`), `dual-circuit` (`.mode-badge`, `.primary-btn`), `grid-connect-4` (`.arcade-btn`), `grid-overload` (`.btn-swarm`), `hex-defense` (`.hud-btn`, `.inspect-btn`), `hex-merge` (`.hud-btn` + `44x44px` `.dial-btn` inside `146x140` `#hex-dial`), `hex-stack` (`.hud-btn`, `.primary-btn`, `.secondary-btn`), `neon-chess` (`.wood-btn`), `pixel-gridiron` (`.snap-btn`, `.arcade-btn`), `shatter-crush` (`#pause-btn` `44x44px`), `singularity-io` (`.btn-primary`), `synthwave-tennis` (`.mode-btn`, `.court-btn`), and `void-ping` (`.cyber-btn`, `.btn-start`).
- **Playwright Re-Sweep (`sweep_44_wavef.mjs --all`) & Visual PNG Audit**:
  - **50 / 50 PASSED (`failureCount: 0`)** across `1280x720`, `390x844`, and `356x199` (`0` errors, `0` horizontal overflow, `ctaFits: true`, `mobBtnH >= 44`, `pauseRestartOk: true`).
  - Visually inspected rendered PNGs via `read_file`: `wf_grid_claim_ifr.png` (`356x199`), `wf_grid_claim_mob.png` (`390x844`), `wf_hex_merge_mob.png` (`390x844`), `wf_neon_chess_mob.png` (`390x844`), `wf_synthwave_tennis_mob.png` (`390x844`), `wf_draw_to_smash_ifr.png` (`356x199`), `wf_void_ping_mob.png` (`390x844`).
- **Node Verification Suites (Post-Final-Edit)**: `test-codebase.js` **1118/1118**, `test-games-qa.js` **601/601**, `test-game-feel.js --strict` **375/375 (`50/50 S-Tier`)**, `test-domain34-audio-dsp.js` **8/8**, `test-domain22-framepacing.js` **27/27**, `test-adversarial-challenger.js` **102/102**.
