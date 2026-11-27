# BRUTAL 20 — Game Controls, Responsiveness & Real Playtest Failures (All 50 Active Games)

> **Scope**: Live 3-Pass Interactive Playwright Gameplay Audit across **all 50 active games** (`live_probe_50.json` full 50-game sweep + `probe_v2_results.json` tailored 27-game deep probe + `edge_case_audit.json` exact-input & `390x844` mobile probe + `db_control_audit.json` portal contract verification).  
> **Verdict**: Headless smoke tests miss real playability. Live interactive probing caught **1 fatal P0 launch crash**, **7 metadata/tutorial control lies**, **dead/unintuitive drag zones**, **0-grace instant deaths**, **false-start/missing start gates**, and **stiff input locks**.

---

## 1. Critical Playtest Failures by Severity

### Tier P0 — Fatal Crash / Unplayable Broken Loop
1. **`neon-snake` (`games/active/neon-snake/index.html:170, 584–586`)**:
   - **Failure**: Clicking `PLAY` (and `NEXORA_RESTART_GAME`) throws `TypeError: Cannot read properties of null (reading 'state')` at `line 586` (`if (audioCtx.state === 'suspended')`) because `audioCtx` is `null` (`line 170`) until `_ensureSnakeAudio()` runs later.
   - **Observed Impact**: `#screens` hides at `line 585`, `engine.start()` at `line 608` NEVER executes, `idleDiffPct: 0%`, `inputDiffPct: 0%`, `pageErrors: 2`. Players stare at a pitch-black screen forever (`active_neon-snake_1.png`).

### Tier P1 — Tutorial & Portal Metadata Control Lies (Verified Live)
2. **`dual-circuit` (`games/active/dual-circuit/index.html:235, 828` | `edge_case_audit.json:2-6`)**:
   - Start modal (`line 235`) promises: `Press TAB or SPACE to switch control`.
   - Live test result: `bot0: "RED (1P)"` -> `keyboard.press('Space')` -> **`botAfterSpace: "RED (1P)"`** -> `keyboard.press('Tab')` -> **`botAfterTab: "BLUE (1P)"`**. `SPACE` jumps/does not swap (`line 828` only checks `Tab / E / Q / Shift`).
3. **`neon-drops` (`games/active/neon-drops/index.html` + `games-db.js` | `db_control_audit.json:346-361`)**:
   - Both `start_neon-drops.png` (`[SPACE/Down/Enter] Drop`) AND `games-db.js` (`controls: [..., "Space"]`) claim Spacebar drops bubbles, yet **`hasSpace: false`** in `neon-drops/index.html`.
4. **`grid-overload` (`portal/metadata/games-db.js:287-318` vs `games/active/grid-overload/index.html:1215, 1612`)**:
   - Portal DB lists `"Click: Aim & Fire Weapons"`, `"Space: Dash / Dodge"`, `"Dual Virtual Thumbsticks (Move & Aim)"`. Actual game is auto-fire only with a single thumbstick, and pressing `Space` during Probe 2 produced `0.03%` diff (no dash exists).
5. **5 More Portal `Space` Control Lies (`db_control_audit.json`)**:
   - `cyber-drifter-2099`, `cyber-runner`, `glitch-dungeon`, `neon-drift-3d`, and `plasma-assault` all declare `"Space"` in `games-db.js` `controls`, yet **zero Space listeners (`hasSpace: false`) exist in their HTML**.

### Tier P1 — Stiff / Dead-Zone / Unresponsive Input UX
6. **`grapple-node` (`games/active/grapple-node/index.html:396-404`, `probe_v2:185-208`, `edge_case_audit:7-9`)**:
   - Dragging anywhere across the center/right canvas (`cx - 160, cy + 40`) produced **`inputPixelDiffPct: 0.0%`**, `hudChanged: false`, `SHOTS: 0` because the slingshot perch sits far left at `(width * 0.16, height * 0.5) = (205, 360)` with a tiny grab hitbox and no `"CLICK & DRAG HERE"` pull ring. Dragging directly at `(205, 360)` worked (`shotsAfterExactAnchorDrag: "1"` in `grapple_shot.png`), proving first-time players dragging near the middle get **zero response**.
7. **`hex-merge` (`games/active/hex-merge/index.html:707, 802, 806`)**:
   - Input locks (`isMoving = true`) for `180ms` per slide (`Probe 1` blind rapid taps dropped inputs; spaced `240ms` taps in `Probe 2` moved cleanly at `10.17%` diff), and merged tiles vanish instantaneously (`line 802`) instead of sliding smoothly.
8. **`hex-stack` (`games/active/hex-stack/index.html:634–642, 681–688`)**:
   - `pushBottomRow()` triggers `triggerGameOver()` on the 6th drop **before** `resolveMatches()` can clear matching chains—unfairly terminating valid survival combos.
9. **`laser-path` (`probe_v2:211-234`, `0.22%` diff) & `cyber-city-builder` (`probe_v2:3-26`, `0.06%` diff)**:
   - Both require hunting/dragging from a bottom dock (`#toolbox-dock`, `#deck-dock`) or exact build-grid adjacency without clear canvas-wide ghost snap previews; clicking near center without first inspecting the dock produces minimal/no visual feedback (`hudChanged: false`).
10. **`word-block` (`probe_v2:341-365`, `0.03%` diff) & `neon-chess` (`edge_case_audit:10-18`)**:
    - Both boot **directly into live gameplay with ZERO start screen**, causing generic click-to-play flows (`Probe 1`) to accidentally hit **`Restart` (`#resetBtn`)** or **`New Game` (`#restartBtn`)**! In `word-block`, blind wheel dragging yielded `0.03%` diff because tiny letter-node hitboxes require exact node centers without magnetic snap forgiveness.

### Tier P1 — Zero-Grace Instant Deaths & Unfair Pacing
11. **`rhythm-tap` (`probe_1` & `probe_v2:159-182`)**:
    - `TRAVEL_TIME = 1.6s` + `0.5s` spawn delay (`line 1053`) means the screen has zero reachable notes for the first `2.1s`, yet pressing `D/F/J/K` early subtracts `-8` HP per tap—killing an eager player (`TRACK FAILED`) before beat 1 even arrives (`active_rhythm-tap.png`)! Even waiting `2200ms` before tapping in `Probe 2` scored `0` (`hudChanged: false`) due to tight windows + missing receptor feedback.
12. **`quantum-flapper`, `orbit-dash`, `shadow-tag`, `gravity-shift`**:
    - All 4 died within `< 1.5s` of clicking `PLAY` in `Probe 1` (`GAME OVER`, `ORBITAL COLLISION`, `DETECTED & BUSTED!`, `FALLEN INTO VOID!`). `quantum-flapper` drops immediately on click instead of hovering until first flap; `shadow-tag` spawns guards patrolling close enough to bust immediate `W+D` movement (`active_shadow-tag_1.png`).
13. **`draw-to-smash`**:
    - Level 1 completed in `Probe 1` (`"EGGS CRACKED!"`) passively/immediately on trivial downward line strokes (`1.56%` diff) without requiring real puzzle thought.
14. **`grid-shooter` (`active_grid-shooter_1.png`, `probe_v2:237-260`)**:
    - `WAVE 1 PREP` banner lingers with tiny corner enemies yielding only `0.22%` canvas change and `hudChanged: false` during a full move+hold-fire burst.

---

## 2. Full 50-Game Playtest Telemetry Matrix

*(Metrics below are verbatim from `live_probe_50.json` + `probe_v2_results.json` overrides where Probe 1 mis-clicked a HUD button instead of the start modal.)*

| # | Game ID | Boot (ms) | Start Clicked | Idle Diff% | Input Diff% | HUD Chg | Errs | Playtest Verdict |
|---:|---|---:|---|---:|---:|---|---:|---|
| 1 | `cosmic-swarm` | 1437 | `LAUNCH FIGHTER` | 0.35% | 0.48% | `true` | 0 | Works (auto-fire, slow bullets) |
| 2 | `cyber-city-builder` | 843 | `CONSTRUCT METROPOLIS` *(v2)* | 0.00% | 0.06% *(v2)* | `false` *(v2)* | 0 | Tight/picky tile snap; dead empty background |
| 3 | `cyber-drift` | 1384 | `SURF THE WAVES` | 20.01% | 16.49% | `true` | 0 | Responsive motion & HUD update |
| 4 | `cyber-drifter-2099` | 1327 | `START RACE` | 42.66% | 34.33% | `true` | 0 | Responsive (`Space` DB lie; `0%` start canvas) |
| 5 | `cyber-rogue` | 730 | `DESCEND TO FLOOR 1` | 0.82% | 4.77% | `true` | 0 | Responsive on desktop; **390px HUD clips right** |
| 6 | `cyber-runner` | 720 | `START SPRINT` | 5.21% | 10.50% | `true` | 0 | Responsive (`Space` DB lie) |
| 7 | `draw-to-smash` | 732 | `START MISSION` | 0.61% | 1.56% | `true` | 0 | Level 1 trivial auto-win |
| 8 | `drive-protocol` | 708 | Canvas click (`Space`) | 5.25% | 3.39% | `true` | 0 | Responsive terrain & physics |
| 9 | `dual-circuit` | 689 | `START CO-OP` *(v2)* | 0.00% | 1.33% *(v2)* | `true` *(v2)* | 0 | **Tutorial `SPACE` swap lie** |
| 10 | `galaxy-dash` | 738 | `LAUNCH FIGHTER` | 1.04% | 2.17% | `true` | 0 | Works (`0.3%` start canvas) |
| 11 | `glitch-dungeon` | 736 | `ENTER THE CRYPT` | 0.17% | 0.35% | `true` | 0 | Slow feedback (`Space` DB lie) |
| 12 | `glitch-typing` | 722 | `START DEFENSE` | 0.52% | 0.87% | `false` | 0 | Works (requires matching word first letters) |
| 13 | `grapple-node` | 703 | `PLAY NOW` | 0.26% | 0.00% *(center)* | `false` | 0 | **Silent drag dead-zone** outside `(205, 360)` |
| 14 | `gravity-shift` | 690 | `ENTER RACE` | 2.34% | 5.95% | `true` | 0 | Instant void fall if unguided |
| 15 | `grid-claim` | 712 | `START SLICING` | 0.87% | 1.48% / 0.75% | `true`/`false` | 0 | Stiff slice chord; dead wireframe |
| 16 | `grid-connect-4` | 720 | Canvas click (`Space`) | 1.00% | 1.69% | `true` | 0 | Works cleanly |
| 17 | `grid-overload` | 744 | `SURVIVE THE SWARM` | 0.04% | 0.95% / 0.03% | `true` | 0 | **DB lies about Click Aim & Space Dash** |
| 18 | `grid-shooter` | 725 | `PLAY` | 0.00% | 0.22% *(v2)* | `false` | 0 | Slow `WAVE 1 PREP` entry |
| 19 | `hex-defense` | 726 | `PLAY` *(v2)* | 0.00% | 0.81% *(v2)* | `true` *(v2)* | 0 | Works (placed L1 towers, spent 200 Cr) |
| 20 | `hex-merge` | 725 | `PLAY` *(v2)* | 0.00% | 10.17% *(v2)* | `true` *(v2)* | 0 | Works spaced; **vanish teleport + 180ms lock** |
| 21 | `hex-stack` | 740 | `PLAY` | 5.47% | 9.51% / 4.97% | `true` | 0 | **Overflow triggers before match check** |
| 22 | `laser-path` | 728 | `PLAY` | 0.17% | 0.22% *(v2)* | `false` | 0 | Needs dock drag; zero initial feedback |
| 23 | `neon-chess` | 730 | None (`New Game` HUD) | 0.00% | `1. e4 Nf6` *(v3)* | `true` *(v3)* | 0 | **No start modal**; board play works cleanly |
| 24 | `neon-drift-3d` | 722 | `START DOWNHILL` | 10.33% | 13.89% | `true` | 0 | Responsive (`Space` DB lie) |
| 25 | `neon-drops` | 713 | `Play Now` | 0.00% | 0.39% / 0.33% | `false` | 0 | **`[SPACE]` drop lie** on start card + DB |
| 26 | `neon-fusion` | 723 | `PLAY` | 0.13% | 2.43% / 1.17% | `true` | 0 | Responsive merges; HUD/popup collisions |
| 27 | `neon-grid-runner` | 688 | `PLAY` | 4.77% | 11.89% | `true` | 0 | Responsive |
| 28 | `neon-knight` | 743 | `PLAY` | 0.00% | 0.74% / 1.36% | `false` | 0 | Responsive dash/jump; **390px horizontal bleed** |
| 29 | `neon-moto` | 736 | `START TRIAL` | 9.42% | 3.52% | `true` | 0 | Responsive bike physics |
| 30 | `neon-pulse` | 712 | `START SESSION` | 2.00% | 10.29% / 14.61% | `true` | 0 | Works (harsh 100%->0% accuracy drop) |
| 31 | `neon-racer` | 727 | `START ENGINES` | 1.43% | 1.74% | `true` | 0 | Responsive |
| 32 | `neon-snake` | 718 | `PLAY` | **0.00%** | **0.00%** | `false` | **2** | **P0 CRASH (`audioCtx.state` null)** |
| 33 | `neon-strike-force` | 727 | `PLAY` | 21.01% | 29.47% | `true` | 0 | Responsive (`0%` start canvas) |
| 34 | `orbit-dash` | 731 | `PLAY` | 11.63% | 21.09% / 19.64% | `true` | 0 | Zero-grace instant crash |
| 35 | `pixel-gridiron` | 737 | Playbook `SNAP` *(v2)* | 0.39% | 0.78% *(v2)* | `true` *(v2)* | 0 | Works (HUD overlaps `TITANS ENDZONE`) |
| 36 | `plasma-assault` | 741 | `LAUNCH FIGHTER` | 2.56% | 5.95% | `false` | 0 | Works (`Space` DB lie; `0%` start canvas) |
| 37 | `quantum-flapper` | 748 | `PLAY` | 100%* | 5.42% *(v2)* | `false` | 0 | Drops instantly on click (`0` hover grace) |
| 38 | `quantum-pinball` | 714 | `LAUNCH` | 3.30% | 3.43% | `true` | 0 | Works (`0%` start canvas) |
| 39 | `retro-blocks` | 720 | `START GAME` | 0.00% | 4.43% / 5.25% | `true` | 0 | Crisp Tetris controls + SRS |
| 40 | `rhythm-tap` | 734 | `START TRACK` | 0.00% | 4.86% *(v2)* | `false` | 0 | **2.1s dead lead-in + desktop bar leak** |
| 41 | `shadow-tag` | 724 | `PLAY HEIST` | 6.94% | 24.13% / 24.58% | `true`/`false` | 0 | Instant guard bust near spawn |
| 42 | `shatter-crush` | 714 | `LAUNCH GAME` | 0.04% | 1.13% / 7.81% | `true` | 0 | Responsive paddle/launch; heart HUD bug |
| 43 | `singularity-io` | 729 | `ENTER SINGULARITY` | 0.26% | 2.26% / 2.19% | `true` | 0 | Responsive steering; cluttered overlap |
| 44 | `stickman-rope` | 725 | `LAUNCH HOOK` | 3.91% | 5.51% | `true` | 0 | Responsive grapple swing |
| 45 | `synthwave-tennis` | 746 | `SERVE BALL` *(v2)* | 0.00% | 5.89% *(v2)* | `true` *(v2)* | 0 | Responsive rally; blurry `NET FAULT!` |
| 46 | `territory-io` | 735 | `CLAIM THE ARENA` | 2.17% | 8.77% | `false` | 0 | Responsive hex expansion |
| 47 | `tower-defense-neon` | 710 | `DEPLOY CITADEL DEFENSES` | 0.04% | 0.69% | `true` | 0 | Works |
| 48 | `void-ping` | 714 | `SERVE BALL` | 0.39% | 2.52% | `true` | 0 | Responsive paddle |
| 49 | `water-sort` | 716 | `ENTER LAB` | 0.09% | 2.39% / 1.69% | `true` | 0 | Clean tube selection & pour |
| 50 | `word-block` | 711 | None (`Restart` HUD) | 0.00% | 0.09% / 0.03% | `false` | 0 | **No start screen**; tiny drag wheel |

*\*`quantum-flapper` Probe 1 `idleDiffPct: 100%` reflects canvas resizing / crash transition between first sample and idle check; Probe 2 confirmed `5.42%` live flap movement.*

---

## 3. Top Remediation Actions Before Any Phase 2 Polish Sign-Off
1. **Fix `neon-snake` boot crash immediately** (`_ensureSnakeAudio()` before `audioCtx.state`).
2. **Enforce Start-to-Control Truth**: Add `Space` drop to `neon-drops`, fix `dual-circuit` `SPACE` swap text, and scrub all 6 false `"Space"` / `"Click"` / `"Dual Stick"` claims from `portal/metadata/games-db.js`.
3. **Eliminate Input Dead-Zones & Start Traps**:
   - `grapple-node`: Allow dragging anywhere on the left half of the screen (with elastic slingshot tether to anchor) + pulsing `"PULL BACK"` ring.
   - `quantum-flapper` / `orbit-dash` / `rhythm-tap`: Add a 1-second hover/grace or `"TAP TO FLAP"` ready state and prevent early-key penalty drain before beat 1 reaches the receptor.
   - `hex-stack`: Run `resolveMatches()` before `pushBottomRow()` overflow check.
   - `hex-merge`: Add true visual slide tweens and 1-move input buffering instead of swallowing moves for `180ms`.
4. **Standardize Start Gates**: Give `neon-chess` and `word-block` lightweight non-blocking play pills or clean start overlays so automated/keyboard users don't accidentally hit `New Game` / `Restart`.


---

## Wave A Remediation & Verification Log (`neon-snake`, `draw-to-smash`, `grapple-node`, `stickman-rope`)

- **Owner**: `prng-batchb` (control/ergonomics fixes for these 4 assigned Wave A titles; sibling titles belong to other Wave A/B workers).
- **Changes Verified**:
  - `neon-snake`: `_ensureSnakeAudio()` before `audioCtx.state` check eliminates boot crash (`0` errors across desktop/mobile); coarse-pointer-gated `#dash-btn`.
  - `draw-to-smash`: Flush Level 1–15 plinth egg alignment + `Engine.update` gate during `'START'`/`'LEVEL_SELECT'` + `levelGraceTimer = 0.45` eliminates instant auto-win (`vicBeforeDraw: false` desktop & mobile).
  - `grapple-node`: Relative anywhere-on-table drag + responsive level scaling eliminates center drag dead-zone (`shotsAfterCenterDrag: "1"` desktop & mobile).
  - `stickman-rope`: Opening Stage 1 trampolines, anchor spacing, and `1.2s` opening grace eliminate 1-second void death (`overEarly: false` desktop & mobile).
- **Verification (post-final-edit)**: `test-games-qa.js` (`601/601`), `test-game-feel.js --strict` (`375/375`), `test-domain07-hidpi.js` (`12/12`), `test-adversarial-challenger.js` (`102/102`), plus desktop/mobile Playwright PNG inspections (`sheet_wave_a_desk.png`, `sheet_wave_a_mob.png`).

---

## Wave F Full 50-Game Audio-DSP & Interactive Playtest Sweep Methodology

*(Appended prior to Wave F audit execution per Critique-First invariant.)*

- **Objective**: Execute an exhaustive two-layer audit across **all 50 active games** (`games/active/<id>/index.html`, sequenced cleanly after `@hidpi-batcha`, `@game-critic-d`, and `@game-critic-c` finalize the 6 Wave F flagship files: `neon-drift-3d`, `neon-racer`, `glitch-dungeon`, `neon-knight`, `retro-blocks`, `cyber-rogue`):
  1. **Static Audio-DSP Gate (`sweep_audio_dsp.mjs`)**: AST/source inspection across all `50 / 50` games verifying zero raw unfiltered `'square'` / step-onset buzzers lacking `BiquadFilterNode` shaping or soft attack ramps (`0.0001 -> peak`), verifying `DynamicsCompressor` / `NexoraSDK.registerAudioContext` wiring, and `AudioContext.close()` on `NEXORA_DESTROY_GAME`.
  2. **Live Headless Chromium 50-Game Sweep (`sweep_50_wavef.mjs` on ephemeral `127.0.0.1:0`)**: Boot all `50 / 50` titles at Desktop (`1280x720`), Mobile Portrait (`390x844`), and Card Mini-Embed (`356x199`), verifying `0` `console.error`/`pageerror`, `0` horizontal overflow (`scrollWidth <= innerWidth`), Start -> Active -> Pause/Restart transition stability, and `>= 44px` primary mobile Start CTA height.

### Wave F Verification & Sweep Log (50 / 50 Active Games)

- **Static Audio-DSP Sweep (`sweep_audio_dsp.mjs --all`)**: **50 / 50 PASSED (`issues: []`)** — zero unfiltered `'square'` oscillators (`galaxy-dash` and `neon-drift-3d` route `'square'` waves cleanly through `createBiquadFilter()` lowpass nodes), `50 / 50` wire `createDynamicsCompressor` / `NexoraSDK.registerAudioContext` + `AudioContext.close()`.
- **Playwright 50-Game Multi-Viewport Sweep (`sweep_44_wavef.mjs --all`, ephemeral `127.0.0.1:0`)**:
  - **Initial scan**: `0` `console.error`/`pageerror` on `50 / 50`, `ctaFits: true` (`1280x720`, `390x844`, `356x199`) on `50 / 50`, `pauseRestartOk: true` on `50 / 50`; caught `grid-claim` `356x199` embed overflow (`368/356` from `#mobile-controls` `.action-btn` strip) and `15` unlocked games with visible mobile buttons `< 44px` (`cosmic-swarm`, `draw-to-smash`, `dual-circuit`, `grid-claim`, `grid-connect-4`, `grid-overload`, `hex-defense`, `hex-merge`, `hex-stack`, `neon-chess`, `pixel-gridiron`, `shatter-crush`, `singularity-io`, `synthwave-tennis`, `void-ping`).
  - **Post-fix re-sweep (`50 / 50`)**: **`totalTested: 50, failureCount: 0, failures: []`** (`0` errors, `ovfX: false`, `ctaFits: true`, `mobBtnH >= 44`, `pauseRestartOk: true` across all 50 active games, including all 6 Wave F flagships).
- **Post-Final-Edit Automated Suites**:
  - `node scripts/test-codebase.js`: **1118 / 1118 PASSED** (`0` failures)
  - `node scripts/test-games-qa.js`: **601 / 601 PASSED** (`0` failures)
  - `node scripts/test-game-feel.js --strict`: **375 / 375 PASSED** (`50 / 50 S-Tier`)
  - `node tests/test-domain34-audio-dsp.js`: **8 / 8 PASSED** (`0` failures)
  - `node scripts/test-domain22-framepacing.js`: **27 / 27 PASSED** (`0` failures)
  - `node scripts/test-adversarial-challenger.js`: **102 / 102 PASSED** (`0` failures)
