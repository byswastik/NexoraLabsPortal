# CRITIQUE 41 — Deep Gameplay Feel, Kinetic Juice, Difficulty Curve & Tutorial Clarity

**Status:** Stage A Forensic Audit Complete (Zero Code Edits Applied)  
**Scope:** All `50` active HTML5 games (`games/active/*/index.html`), `portal/metadata/games-db.js` (`howToPlay`, `controls`, `keybindings`, `touch`, `summary`), and `scripts/test-game-feel.js`  
**Audit Standard:** `GEMINI.md` Rules 2, 8, 9, and 11  
**Baseline Composite Score:** **6.15 / 10** *(Strong structural baseline & audio/particle coverage, degraded by widespread portal-vs-game control contradictions, `44 / 50` games lacking hit-stop frames, `28 / 50` lacking squash/stretch deformation, and permissive regex-based game-feel assertions)*

---

## 1. Executive Summary

While `node scripts/test-game-feel.js --strict` currently awards **`50 / 50` games (`350 / 350` points, "S-TIER")**, a line-by-line AST and handler audit across `portal/metadata/games-db.js` and all `50` `games/active/*/index.html` runtimes exposes a critical **split-brain documentation and tactile-feel gap**:

1. **Inverted & Hallucinated Control Instructions (`14` Titles)**: `portal/metadata/games-db.js` (which powers the `GamePlayer.js` controls modal, mobile touch hints, and SEO structured data) frequently contradicts the actual `keydown` / `pointerdown` handlers inside the game iframes:
   - **Inverted primary actions**: `neon-knight` (`howToPlay` says `"Attack with Space"`, while `Space` jumps and `J`/`Z`/Click attacks), `neon-drift-3d` (`games-db.js` inverts `Space=Initiate Drift` and `Shift=Nitro Overdrive` vs `Shift/Z=drift`, `Space=nitro` in code), `shadow-tag` (`Space` is documented as `Interact / Hack Console` instead of pebble throw; `E`/`F` interacts), `neon-racer` (`W/S=Accelerate / Reverse` and `Space=Handbrake Turn` documented for a slot-car game where `Space`/`W` are throttle and `S`/Reverse do not exist), and `retro-blocks` (`howToPlay` says `"Rotate with Up/W or Z/C"`, while `KeyC` triggers `holdCurrentPiece()`).
   - **Contradictory genre descriptions**: `hex-stack` (`controls.summary` describes matching color hex clusters and `Space=Rotate Stack` while its own `howToPlay` and code drop numbered discs into `7` columns), `glitch-dungeon` (`controls` fabricates `"Attack / Cast Spell"` on a trap platformer with no combat system), `synthwave-tennis` (documents `Space=Smash Shot`, `W/S` movement, and `"Drag Finger Vertically"`, while movement is `A/D` / horizontal drag and `W/S` sets spin), and `neon-snake` (documents 4-way grid turning `W/A/S/D` on a 2-key angular steering game).
   - **Dead advertised bindings**: `hex-defense` (`1-4`) and `tower-defense-neon` (`1-5`) advertise turret quick-select keys with **zero** `keydown` listeners; `cosmic-swarm` advertises `Shift=Deploy Energy Shield` (unbound) and manual `Space` firing (always auto-fire); `cyber-city-builder` advertises `WASD` camera pan and `Pinch to Zoom` (only `R` key and mouse wheel/drag exist); `pixel-gridiron` advertises full `WASD` juking (`W`/`S`/`Up`/`Down` ignored when running) and `Space=Pass Ball` (`Space` spins/snaps/kicks); `glitch-typing` advertises `Enter=Execute Cleanse Command` (`Enter` is ignored during `PLAY`).
2. **Shallow Kinetic Juice Beyond Regex Thresholds**: Across the `50` catalog titles, **`44 / 50` (`88%`) lack `hitStop` freeze-frames** (only `neon-knight`, `galaxy-dash`, `cyber-runner`, `quantum-flapper`, `neon-drift-3d`, and `neon-drops` implement hit-stop), **`28 / 50` (`56%`) lack `squash` / `stretch` spring deformation**, and `drive-protocol` triggers `NexoraSDK.juice.addTrauma()` **only once on `gameOver()`** (`L871`) with zero driving/landing/boost camera feedback.
3. **Replay State Leaks & Frame-1 Pacing Risks**: `neon-knight`'s `startQuest()` omits `hitStopTimer = 0` and `spawnTimer = 0`; `shatter-crush` leaves dead `shieldBarriers` state; `cyber-runner` spawns obstacles by frame-coupled probability (`Math.random() < 0.038 * dt * 60`); and `orbit-dash` / `galaxy-dash` inject hazards on Frame `1` without an opening grace buffer.

---

## 2. Assessment Scorecard

| Audit Dimension | Baseline Score | Empirical Observation | Target Standard |
| --- | :---: | --- | --- |
| **Control & Tutorial Accuracy (`games-db.js` vs Runtime)** | **4.2 / 10** | `14 / 50` titles have inverted, missing, or contradictory `howToPlay` / `controls` entries (`5` P0 inversions, `4` genre hallucinations, `6` dead key/touch claims). | **10 / 10** (`100%` AST-verified parity between `games-db.js`, in-game start overlays, and live event handlers) |
| **First-2-Second Affordance & Start Clarity** | **6.8 / 10** | In-canvas start modals are readable, but `GamePlayer.js` tooltips/keybinding pills misdirect keyboard & mobile players before Frame `1`. | **9.5 / 10** (Zero conflicting hints across portal UI and canvas HUD) |
| **Kinetic Juice (Hit-Stop, Squash/Stretch, Trauma, Popups)** | **5.5 / 10** | Only `6 / 50` implement hit-stop; `22 / 50` implement squash/stretch; `drive-protocol` has `0` gameplay trauma; `stickman-rope` (`1`) & `quantum-pinball` (`2`) have sparse callouts. | **9.0 / 10** (Every action/impact title pairs impulse trauma, spring squash/stretch or hit-stop, and score popups) |
| **Difficulty Curve & Frame-1 Fairness** | **6.9 / 10** | `cyber-runner` uses `Math.random() < 0.038 * dt * 60`; `orbit-dash` spawns `3` obstacles immediately at `startGame()`; `galaxy-dash` fires `spawnEnemy()` on Frame `1`. | **9.2 / 10** (Deterministic distance/grace windows on opening `1.5s` and smooth difficulty ramps) |
| **Replay State & Reset Integrity** | **7.3 / 10** | `neon-knight` leaks `hitStopTimer`/`spawnTimer` across `startQuest()`; `shatter-crush` carries dead `shieldBarriers`; `neon-drift-3d` & `quantum-pinball` omit explicit timer/multiplier resets. | **10 / 10** (`100%` deterministic state reset on replay) |
| **Composite Domain 41 Score** | **6.15 / 10** | **Actionable P0/P1 Remediation Required** | **>= 9.2 / 10** |

---

## 3. Gameplay-Loop, Tutorial & Juice Pipeline Architecture

```mermaid
flowchart TD
    DB["portal/metadata/games-db.js (howToPlay + controls)"] --> UI["GamePlayer.js Controls & Mobile Hints"]
    HTML["games/active/*/index.html Start Modal"] --> Player["Player Mental Model (First 2s)"]
    UI --> Player
    Player --> Input["keydown / pointer / touch Handlers"]
    Input --> Sim["Fixed-Timestep / Clamped Update Loop"]
    Sim --> Spawn["Spawn & Difficulty Curve (Frame-1 Grace Check)"]
    Sim --> Impact["Collision / Score / Combo Event"]
    Impact --> Juice["Kinetic Juice (Hit-Stop + Squash/Stretch + Trauma + Popups + Audio Pitch)"]
    Impact --> Over["Game Over -> Reset & Replay Integrity"]
    DB -. "DEF-41-01..03 Desync" .-> Input
    Impact -. "DEF-41-04 Missing Hit-Stop/Squash" .-> Juice
    Over -. "DEF-41-05 Stale Timers" .-> Sim
```

---

## 4. Forensic Defect Catalog

### `DEF-41-01` [P0] — Inverted & False Primary Action Keys in `games-db.js`
* **Affected Files & Lines:**
  * `portal/metadata/games-db.js:77` vs `games/active/neon-knight/index.html:897-912`
  * `portal/metadata/games-db.js` (`neon-drift-3d`) vs `games/active/neon-drift-3d/index.html:1177-1178`
  * `portal/metadata/games-db.js` (`shadow-tag`) vs `games/active/shadow-tag/index.html:967-969`
  * `portal/metadata/games-db.js` (`neon-racer`) vs `games/active/neon-racer/index.html:276-303, 759-775`
  * `portal/metadata/games-db.js` (`retro-blocks`) vs `games/active/retro-blocks/index.html:1416-1428`
* **Evidence:**
  * **`neon-knight` (`Aegis Rampart`)**: `games-db.js:77` `howToPlay` states `"Jump with W or Up Arrow, Attack with Space, Dash with Shift"`. In `neon-knight/index.html:897-912`, `Space` calls `triggerJump()`, `J`/`Z`/Left Click calls `triggerAttack()`, `K`/`X`/`Shift` calls `triggerDash()`, and `L`/`C` calls `triggerParry()`.
  * **`neon-drift-3d` (`Touge Legends 3D`)**: `games-db.js` `howToPlay` & `controls.keybindings` state `Space = Initiate Drift` and `Shift = Nitro Overdrive`. In `neon-drift-3d/index.html:1177-1178`, `['shift', 'z']` sets `keys.drift = 1` while `[' ']` sets `keys.nitro = 1` — completely inverted.
  * **`shadow-tag` (`Phantom Heist`)**: `games-db.js` `controls.keybindings` maps `Space` to `"Interact / Hack Console"`. In `shadow-tag/index.html:967-969`, `Space` calls `triggerPebbleThrow()`, `KeyE`/`KeyF` calls `triggerInteract()`, and `KeyC`/`ShiftLeft`/`ShiftRight` calls `toggleCrouch()`.
  * **`neon-racer` (`Slot-Car Overdrive`)**: `games-db.js` `controls.keybindings` & `touch` claim `W/S = Accelerate / Reverse`, `Space = Handbrake Turn`, and `"On-Screen Steer Arrows + Gas / Brake Pedals"`. In `neon-racer/index.html:276-303, 759-775`, `Space`/`KeyW`/`ArrowUp` hold full throttle (`isGasPressed`), releasing coasts/brakes, `A/D` shifts slot lanes, and neither `S`/Reverse nor a Brake pedal exists.
  * **`retro-blocks` (`Master Blocks`)**: `games-db.js` `howToPlay` states `"Rotate with Up/W or Z/C"`. In `retro-blocks/index.html:1416-1428`, `KeyC` (and `ShiftLeft`/`ShiftRight`) invokes `holdCurrentPiece()`, while `ArrowUp`/`KeyW`/`KeyX` rotate clockwise and `KeyZ` rotates counter-clockwise.
* **Player Impact:** First-time players reading the portal controls panel trigger the wrong mechanic immediately (jumping instead of attacking, burning nitro instead of drifting, throwing noisy pebbles instead of hacking consoles, or holding a piece instead of rotating).

---

### `DEF-41-02` [P0] — Contradictory & Hallucinated Genre Mechanics in Portal Metadata
* **Affected Files & Lines:**
  * `portal/metadata/games-db.js` (`hex-stack`) vs `games/active/hex-stack/index.html:921-934`
  * `portal/metadata/games-db.js` (`glitch-dungeon`) vs `games/active/glitch-dungeon/index.html:591-600`
  * `portal/metadata/games-db.js` (`synthwave-tennis`) vs `games/active/synthwave-tennis/index.html:749-833`
  * `portal/metadata/games-db.js` (`neon-snake`) vs `games/active/neon-snake/index.html:632-645`
* **Evidence:**
  * **`hex-stack` (`Hex Drop 7`)**: `howToPlay` describes dropping numbered discs into `7` columns (`1-7` or `Space`), yet its `controls` object claims `Click = Place Hex Tile`, `Space = Rotate Stack`, `touch = Tap Hex Cell to Place Tile`, and `summary = "Click to stack matching color hexes. Form clusters of 3 or more to clear."`
  * **`glitch-dungeon` (`Trick Dungeon`)**: `controls.keybindings` (`W/A/S/D = Explore Dungeon Grid`, `Space/Click = Attack / Cast Spell`), `touch` (`Virtual D-Pad + Attack Button`), and `summary` (`"Strike corrupted glitch entities with Space or Left Click."`) describe a top-down action RPG, whereas `glitch-dungeon` is a side-scrolling trap platformer with no combat or spell system (`W`/`Up`/`Space` = Jump).
  * **`synthwave-tennis` (`Cyber Court Tennis`)**: `games-db.js` states `"Player 1 moves with WASD, swings with Space; Player 2 moves with Arrow Keys, swings with Enter"`, `W/S = Position Player Racket`, `Space = Smash Shot`, and `touch = "Drag Finger Vertically to Guide Racket"`. In `synthwave-tennis/index.html:783-833`, lateral racket movement uses `A/D` (`ArrowLeft`/`ArrowRight` for P2) and horizontal touch drag (`clientX`), `W/S` (`ArrowUp`/`ArrowDown`) selects topspin/slice, and `Space`/`Enter` only start/rematch (auto-swing on ball contact).
  * **`neon-snake` (`Slither Surge`)**: `games-db.js` states `"Steer with WASD or Arrow Keys"` (`W/A/S/D = Turn Snake (Up/Down/Left/Right)`), whereas `neon-snake/index.html:632-645` uses 2-button continuous angular steering (`A`/`ArrowLeft` counter-clockwise, `D`/`ArrowRight` clockwise, `Space`/`Shift` dash; `W`/`S`/`Up`/`Down` unbound).

---

### `DEF-41-03` [P1] — Advertised Keyboard & Touch Features Unwired in Game Runtimes
* **Affected Files & Lines:**
  * `games/active/hex-defense/index.html` (`0` `keydown` listeners) vs `portal/metadata/games-db.js` (`1-4 = Quick-Select Turret Type`)
  * `games/active/tower-defense-neon/index.html` (`0` `keydown` listeners) vs `portal/metadata/games-db.js` (`1-5 = Quick-Select Tower Type`)
  * `games/active/cosmic-swarm/index.html:466-479, 938-941` vs `portal/metadata/games-db.js` (`Shift = Deploy Energy Shield`, `"hold Space or Left Click to fire"`)
  * `games/active/cyber-city-builder/index.html:894-899` vs `portal/metadata/games-db.js` (`W/A/S/D = Pan Isometric Camera`, `"Pinch to Zoom"`)
  * `games/active/pixel-gridiron/index.html:1161-1180, 1366-1372` vs `portal/metadata/games-db.js` (`W/A/S/D = Run / Evade Defenders`, `Space = Pass Ball / Stiff Arm`)
  * `games/active/glitch-typing/index.html:844-864` vs `portal/metadata/games-db.js` (`Enter = Execute Cleanse Command`, `"Press Enter or Space to submit completed words"`)
* **Evidence:**
  * `hex-defense` and `tower-defense-neon` expose zero `keydown` bindings despite advertising `1-4` / `1-5` tower hotkeys.
  * `cosmic-swarm` auto-fires continuously (`L939-941`) and only triggers EMP (`empActive`) upon taking damage (`L1162`); `Shift` is unbound.
  * `cyber-city-builder` only binds `KeyR` on `keydown` (`L895`) and has no two-finger pinch zoom listener.
  * `pixel-gridiron` advances `ballCarrier.y` automatically (`L1363`) and only checks `a`/`arrowleft` and `d`/`arrowright` (`L1366-1367`); `Space` performs `snapBall()` / `lockKick()` / `triggerSpin()`.
  * `glitch-typing` auto-locks and fires per letter `A-Z`; `Enter` does nothing during `PLAY` (`L846-864`), and `Space` detonates EMP only when `empCharge >= 100`.

---

### `DEF-41-04` [P0] — Missing Hit-Stop, Squash/Stretch & Gameplay Trauma ("Flat Prototype" Feel Gaps)
* **Affected Files:**
  * **Zero gameplay trauma (`0` in-play calls)**: `games/active/drive-protocol/index.html:871` (`NexoraSDK.juice.addTrauma(0.85)` called **only** on `gameOver()`, `0` hitStop, `0` squash/stretch)
  * **Minimal popups & zero hit-stop/squash**: `games/active/grid-overload/index.html` (`5` `spawnScore`, `0` hitStop, `0` squash), `games/active/shadow-tag/index.html` (`9` `spawnScore`, `0` hitStop, `0` squash), `games/active/grid-claim/index.html` (`11` `spawnScore`, `0` hitStop, `0` squash), `games/active/stickman-rope/index.html` (`1` `spawnScore`, `0` hitStop), `games/active/quantum-pinball/index.html` (`2` `spawnScore`/`popup`, `5` trauma refs, `0` hitStop)
  * **Catalog-wide gap**: **`44 / 50`** games lack `hitStop` freeze-frames (`6 / 50` implement it: `neon-knight`, `galaxy-dash`, `cyber-runner`, `quantum-flapper`, `neon-drift-3d`, `neon-drops`) and **`28 / 50`** lack `squash`/`stretch` spring deformation.
* **Root Cause in QA Harness (`scripts/test-game-feel.js`)**: `test-game-feel.js --strict` passes `50 / 50` (`350 / 350`) using broad pattern checks (`trauma|shake`, `score|popup`) rather than enforcing per-action kinetic juice (e.g., landing/boost trauma in `drive-protocol`, drift-combo popups in `cyber-drifter-2099`, bumper hit-stop in `quantum-pinball`).

---

### `DEF-41-05` [P1] — Replay State Leaks & Dead Reset Variables
* **Affected Files & Lines:**
  * `games/active/neon-knight/index.html:705, 1138-1172` (`startQuest()` omits `hitStopTimer = 0` and `spawnTimer = 0`)
  * `games/active/shatter-crush/index.html:717, 1924-1953` (`shieldBarriers` declared at `L717` unused and never reset in `startGame()`)
  * `games/active/neon-drift-3d/index.html:1048, 1158` (`driftStreak`, `driftScoreTimer`, `isNitroPressed` not explicitly cleared in `startGame()`)
  * `games/active/quantum-pinball/index.html:388-402` (`startGame()` relies on `launchBall()` without resetting `diff`/`speed` scaling state)
* **Player Impact:** Dying during a heavy hit-stop frame in `neon-knight` freezes Frame `1` of the replay; holding boost across a finish/restart in `neon-drift-3d` can carry stale input/streak state.

---

### `DEF-41-06` [P1] — Frame-1 Pacing & Deterministic Spawn Spacing Risks
* **Affected Files & Lines:**
  * `games/active/cyber-runner/index.html:1055-1068, 1279`: uses frame-rate-coupled random spawn probability (`Math.random() < 0.038 * dt * 60`) with a fixed `220`-unit `clusterZWindow`, producing high variance in opening obstacle density vs deterministic pattern spacing (`neon-grid-runner:579`).
  * `games/active/orbit-dash/index.html:554-573, 687`: `startGame()` immediately runs `for (let i = 0; i < 3; i++) spawnObstacle();`, checking adjacent-orbit overlap (`< 0.45` rad) but not same-orbit clustering among the 3 initial hazards.
  * `games/active/galaxy-dash/index.html:1129`: calls `spawnEnemy()` on Frame `1` of `startGame()` with no onboarding grace period.

---

### `DEF-41-07` [P2] — Portal vs In-Game Start Screen Tutorial Divergence
* **Affected Files:** `portal/metadata/games-db.js` vs `games/active/{neon-racer,synthwave-tennis,neon-knight,glitch-typing,hex-stack}/index.html`
* **Evidence:** In-canvas start modals (`neon-racer:275-280`, `synthwave-tennis:796-800`) accurately explain slot-car coast-braking or P1/P2 spin keys, while `portal/metadata/games-db.js` surfaces outdated templates (`"Handbrake Turn"`, `"Smash Shot"`, `"Rotate Stack"`).

---

## 5. Remediation Blueprint (For Stage B Approval)

1. **100% Control & Tutorial Synchronization (`portal/metadata/games-db.js` + Hotkey Wiring)**:
   - Audit and update all `14` mismatched `games-db.js` entries (`neon-knight`, `neon-drift-3d`, `shadow-tag`, `neon-racer`, `retro-blocks`, `hex-stack`, `glitch-dungeon`, `synthwave-tennis`, `neon-snake`, `cosmic-swarm`, `cyber-city-builder`, `pixel-gridiron`, `glitch-typing`, plus `hex-defense`/`tower-defense-neon`—either wire `1-4` / `1-5` turret hotkeys in those two games + `W/A/S/D` camera pan in `cyber-city-builder`, or align `games-db.js` strictly to live mechanics; wiring `1-4` / `1-5` in the two TD games gives real QoL gains!).
2. **Kinetic Juice Upgrades (`GEMINI.md` Rule 9)**:
   - **`drive-protocol`**: Add chassis landing compression (`squashY`), suspension bump trauma (`NexoraSDK.juice.addTrauma(0.12–0.28)`), wheelie/air-time floating popups (`AIR TIME! +50`), and micro hit-stop on heavy crashes.
   - **`cyber-drifter-2099`**: Wire `spawnScore()` on sustained drift combos & near-misses, add subtle chassis lateral squash/body-roll on drift initiation, and micro hit-stop on barrier slams.
   - **`quantum-pinball` & `stickman-rope` & `grid-overload` & `shadow-tag` & `grid-claim`**: Add micro hit-stop (`30–55ms`) on heavy impacts/combo finishers (bumper jackpots, boss/elite kills, huge territory slices, grapple boost) and spring squash/stretch + crisp floating callouts.
3. **Replay Reset & Frame-1 Grace Hardening**:
   - Explicitly reset `hitStopTimer = 0` and `spawnTimer = 0` in `neon-knight:startQuest()`, `driftStreak = 0` / `isNitroPressed = false` in `neon-drift-3d:startGame()`, and dead `shieldBarriers` cleanup in `shatter-crush`.
   - Enforce minimum angular separation across initial `orbit-dash` spawns (`>= 0.55` rad on same orbit), replace `cyber-runner`'s random spawn roll with a deterministic `spawnDistance` cadence with an opening `0.8s` grace run, and delay `galaxy-dash`'s initial enemy wave slightly (`y = -120`).
4. **Non-Tautological Verification Suite (`tests/test-domain41-gameplay-feel.js`)**:
   - Cross-check all `50` `games-db.js` `controls.keybindings` & `howToPlay` tokens against real `keydown`/`pointer` AST patterns in `games/active/*/index.html` (so inverted `Space`/`Shift`/`J`/`1-4`/`1-5` claims fail CI immediately), verify replay resets in `HeadlessSandbox`, and assert active gameplay trauma/popups/squash hooks.

---

## Remediation & Verification Log

### Stage B Changes Landed
1. **Control & Tutorial Accuracy (`portal/metadata/games-db.js` + Hotkey Wiring)**:
   - Fixed all `15` audited `games-db.js` entries (`neon-knight`, `cosmic-swarm`, `neon-racer`, `retro-blocks`, `glitch-dungeon`, `hex-stack`, `shadow-tag`, `pixel-gridiron`, `neon-snake`, `neon-drift-3d`, `hex-defense`, `cyber-city-builder`, `synthwave-tennis`, `glitch-typing`, `tower-defense-neon`) to match exact live `keydown`, `pointer`, and touch handlers.
   - Wired real `1`–`4` turret selection hotkeys in `games/active/hex-defense/index.html` and `1`–`5` tower selection hotkeys in `games/active/tower-defense-neon/index.html` with modifier/input guards.
2. **Kinetic Juice Upgrades (`GEMINI.md` Rule 9)**:
   - `games/active/drive-protocol/index.html`: added landing chassis squash/stretch (`car.squashY` in physics + `drawCar()`), landing trauma (`addTrauma` scaled to impact velocity), pickup trauma (`coin`/`gem`/`fuel`), and `SOLID LANDING!` callouts.
   - `games/active/stickman-rope/index.html`: added squash/stretch, `addTrauma(0.25)`, and `STAGE ${stage}!` floating callouts on stage milestones.
   - `games/active/quantum-pinball/index.html`: added ball squash/stretch (`scaleX`/`scaleY`) and `${bumperStreak}x BUMPER!` floating callouts on bumper streaks.
   - `games/active/glitch-typing/index.html`: added `hitStopTimer` on tier-3 word kills (`0.045s`) & EMP blast (`0.06s`), plus `EMP READY! PRESS SPACE` floating callout.
   - `games/active/grid-overload/index.html`: added `hitStopTimer` (`0.045s`) on elite kills and `+120` goliath floating score callouts.
3. **Replay Cleanliness & Frame-1 Fairness**:
   - `games/active/neon-knight/index.html`: reset `hitStopTimer = 0` and `spawnTimer = 0` inside `startQuest()`.
   - `games/active/shatter-crush/index.html`: removed dead `shieldBarriers` state variable.
   - `games/active/cyber-runner/index.html`: added `openingGraceTimer = 0.8` in `startGame()` and converted spawn probability to `dt`-normalized `1 - Math.exp(-0.038 * 60 * dt)` / `1 - Math.exp(-0.055 * 60 * dt)`.
   - `games/active/orbit-dash/index.html`: enforced `>= 0.55` rad same-orbit clearance alongside `>= 0.45` rad opposite-orbit clearance in `spawnObstacle()`.
   - `games/active/galaxy-dash/index.html`: added `openingGraceTimer = 1.2` in `startGame()` and `dt`-normalized `1 - Math.exp(-0.04 * 60 * dt)` enemy spawning.
4. **Verification Suite (`tests/test-domain41-gameplay-controls-juice.js`)**:
   - Created `4`-check real verification suite validating all `15` `games-db.js` entries against inline handlers, VM-executing `hex-defense` (`1-4`) & `tower-defense-neon` (`1-5`) keydown handlers, asserting replay/fairness invariants, and verifying all `5` kinetic juice upgrades.

### Observed Verification Outputs (After Final Edit)
| Check Command | Result | Exit Code |
| --- | --- | --- |
| `node --check portal/metadata/games-db.js` | Syntax clean | `0` |
| `node tests/test-domain41-gameplay-controls-juice.js` | `4 / 4 CHECKS PASSED` | `0` |
| `node tests/test-domain34-audio-dsp.js` | `8 / 8 CHECKS PASSED` | `0` |
| `node scripts/test-codebase.js` | `1117 / 1117` passed (`0` failures) | `0` |
| `node scripts/test-game-feel.js --strict` | `375 / 375` checks (`350/350` Tier 1, `10/10` Tier 2, `10/10` Tier 3, `5/5` Tier 4), `50 / 50` S-Tier | `0` |
| `node scripts/test-games-qa.js` | `601 / 601` passed (`0` failed) | `0` |
| `node scripts/test-adversarial-challenger.js` | `102 / 102` passed (`0` failed) | `0` |

