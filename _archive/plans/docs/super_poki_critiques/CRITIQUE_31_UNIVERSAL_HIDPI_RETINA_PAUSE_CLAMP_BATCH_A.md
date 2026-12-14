# Universal High-DPI Retina Scaling, Pause/Resume Delta Clamping & Frame-0 Hydration Audit — Batch A (Round 3 / Wave 31)

> **Domain**: DOMAIN 31 — UNIVERSAL HIGH-DPI RETINA SCALING, PAUSE/RESUME DELTA CLAMPING & STATE HYDRATION (BATCH A: 25 GAMES)  
> **Target Subsystems**: `scripts/test-domain07-hidpi.js`, and 25 Batch A titles in `games/active/<id>/index.html` (`cosmic-swarm`, `cyber-city-builder`, `cyber-drift`, `cyber-drifter-2099`, `cyber-rogue`, `cyber-runner`, `draw-to-smash`, `drive-protocol`, `dual-circuit`, `galaxy-dash`, `glitch-dungeon`, `glitch-typing`, `grapple-node`, `gravity-shift`, `grid-claim`, `grid-connect-4`, `grid-overload`, `grid-shooter`, `hex-defense`, `hex-merge`, `neon-knight`, `neon-snake`, `quantum-flapper`, `quantum-pinball`, `retro-blocks`)  
> **Date**: November 2026  
> **Operating Mandate**: Zero Handwaving, GEMINI.md Rules 1–11, Exact Line-Level Evidence, Critique Written Prior to Remediation

---

## 1. Executive Summary & Assessment Scorecard

### 1.1 Executive Summary

A forensic audit of `scripts/test-domain07-hidpi.js` and all 25 Batch A active games reveals three systemic display, timing, and persistence gaps that compromise visual sharpness on Retina/OLED hardware, physics stability across tab-background/pause/resume cycles, and sandboxed state continuity:

1. **Test-Suite Exemption Masks 7 Unscaled 1x Games + 1 Sub-Standard 2.0x Game**: `scripts/test-domain07-hidpi.js` (lines 22–25, 396–397) explicitly excludes a 9-game `DOMAIN_22_GAMES` set and asserts `activeDirs.length === 41` instead of `50`. Because of this exemption, **7 active Batch A games** (`cyber-drifter-2099`, `galaxy-dash`, `neon-knight`, `neon-snake`, `quantum-flapper`, `quantum-pinball`, `retro-blocks`) still bind their canvas backing stores 1:1 to logical CSS pixels (`canvas.width = window.innerWidth` or fixed `480x640`) with zero `devicePixelRatio` scaling or debounced resize handling. On 2x Retina laptops and 3x OLED smartphones, the compositor upscales these 1x surfaces via bilinear interpolation, producing blurry vector lines and muddy typography. Meanwhile, an 8th exempted title (`cyber-runner`, lines 284–296) clamps DPR to `2` with `Math.floor` and registers an un-debounced `resize` listener. All 25 Batch B games already pass DPR calibration—all remaining gaps live in Batch A.
2. **Unbounded / Over-Permissive Frame Delta (`dt`) & Missing Pause/Resume Timestamp Rebasing**: Across the 25 Batch A titles, **1 game** (`cyber-drift:1017`) computes raw `(now - lastTime) / 1000` in its RAF loop with **zero clamp** (only `update()` clamps at line 647), leaving `draw()` / non-update consumers exposed to multi-second deltas; **17 games** clamp to `0.08s`–`0.10s` (`80ms`–`100ms`) rather than the strict `0 <= dt <= 0.05` (`50ms`) ceiling or omit a `>= 0` floor against negative deltas; and **0 out of 25 Batch A games** listen to `visibilitychange` or `nexora:resume` to rebase `lastTime` / `engine.lastTimestamp` / elapsed timers (`lapStartTime`, `swipeStartTime`) upon tab wakeup or portal unpause.
3. **Frame-0 State Hydration Races & Bypassed `NexoraSDK.storage`**: **4 Batch A games** (`cyber-runner`, `drive-protocol`, `galaxy-dash`, `gravity-shift`) implement local `store` shims that only probe `window.localStorage` and fire raw `postMessage({ type: 'NEXORA_SAVE_STATE', payload: { state: mem } })` without reading `NexoraSDK.storage` (causing zeroed economies inside `origin="null"` sandboxes), and `quantum-flapper` reads upgrades/shards through a similar local shim. Furthermore, **0 out of 25 Batch A games** subscribe to `NexoraSDK.storage.onStateLoaded` or `nexora:state:hydrated` / `nexora:state_hydrated`, leaving top-level `highScore` / `upgrades` / `coins` stale at `0` whenever `NEXORA_LOAD_STATE` arrives asynchronously after Frame 0.

### 1.2 Assessment Scorecard

| Assessment Dimension | Score (/10) | Status | Forensic Summary |
| :--- | :---: | :---: | :--- |
| **High-DPI Backing Store Calibration** | **6.8 / 10** | **FAILING** | 17/25 Batch A games use `NexoraSDK.setupCanvas` + `observeResize`; 7/25 have 0 DPR scaling (1x blurry); `cyber-runner` uses `Math.floor` + `2.0x` cap + raw resize. |
| **Test Suite Coverage (`test-domain07-hidpi.js`)** | **5.5 / 10** | **GAPPED** | Hardcoded `DOMAIN_22_GAMES` exclusion skips 9 games (`41/50` asserted instead of `50/50`). |
| **Frame Delta Clamping (`0 <= dt <= 0.05`)** | **4.6 / 10** | **FAILING** | `cyber-drift:1017` unclamped; 17 games use `0.08s`–`0.1s` or lack `>= 0` floor; 0/25 rebase timestamps on `visibilitychange` / `nexora:resume`. |
| **Frame-0 State Hydration & Sandbox Storage** | **4.2 / 10** | **FAILING** | 4 games bypass `NexoraSDK.storage.get/set` completely; `quantum-flapper` splits storage; 0/25 listen for async post-Frame-0 hydration events. |
| **OVERALL BATCH A COMPOSITE** | **5.28 / 10** | **REMEDIATION REQUIRED** | Requires universal DPR calibration (`50/50`), strict `0..0.05s` delta clamping + resume rebasing, and hydration-safe persistence. |

---

## 2. Pipeline Architecture & Defect Topology

```mermaid
flowchart TD
    A["Parent Portal / Browser Viewport"] -->|"devicePixelRatio (1x - 4x)"| B["Canvas Resize / Init"]
    B -->|"17 Batch A games"| C["NexoraSDK.setupCanvas + observeResize (2.5x/3.0x clamp)"]
    B -->|"7 missing-DPR games"| D["1x CSS Pixel Backing Store (Blurry Upscale on Retina/OLED)"]
    B -->|"cyber-runner"| E["Math.floor + 2.0x Cap + Un-debounced Resize"]
    F["scripts/test-domain07-hidpi.js"] -->|"DOMAIN_22_GAMES filter"| G["Only 41/50 Games Audited (Masking 7 Blurry Titles)"]
    H["Tab Background / Portal Pause -> Resume"] -->|"visibilitychange / nexora:resume"| I["25/25 Games Missing Timestamp Rebase"]
    I -->|"cyber-drift L1017 / 0.1s accumulators"| J["Delta Spike / Tunneling / Timer Drift"]
    K["Sandboxed Iframe Boot (Frame 0)"] -->|"Async NEXORA_LOAD_STATE"| L["Top-level Score/Upgrades Read Before Hydration"]
    L -->|"4 games bypass NexoraSDK.storage"| M["Zeroed Economy & Risk of State Overwrite"]
```

---

## 3. Forensic Defect Inventory

### 3.1 Missing High-DPI Scaling & Test-Suite Exemption (`DEF-31-01` – `DEF-31-09`)

| Defect ID | Target File & Lines | Root Cause & Visual/Architectural Impact |
| :--- | :--- | :--- |
| **DEF-31-01** | `scripts/test-domain07-hidpi.js:22-25,396-397` | `DOMAIN_22_GAMES` excludes 9 active games from the active High-DPI + debounced-resize + inline-JS verification loop (`activeDirs.length === 41`), letting 7 completely unscaled 1x games and 1 sub-standard 2.0x game pass CI undetected. |
| **DEF-31-02** | `games/active/cyber-drifter-2099/index.html:319-326` | `resize()` assigns `width = canvas.width = window.innerWidth; height = canvas.height = window.innerHeight;` with zero `devicePixelRatio` scaling, zero `NexoraSDK.setupCanvas`, and un-debounced `window.addEventListener('resize', resize)`. Renders at 1x CSS pixels (25%–11% of native 2x/3x panel pixels). |
| **DEF-31-03** | `games/active/galaxy-dash/index.html:248-255` | `resize()` assigns `canvas.width = W; canvas.height = H;` at 1x CSS pixels with un-debounced `resize` listener. Starfields, laser trails, and HUD vectors appear soft/pixelated on Retina/OLED screens. |
| **DEF-31-04** | `games/active/neon-knight/index.html:381-389` | `cw = canvas.width = window.innerWidth; ch = canvas.height = window.innerHeight;` at 1x CSS pixels and un-debounced `resize`. Notice `draw()` clears via `ctx.clearRect(0, 0, cw, ch)` (line 1518), which maps cleanly to logical coords once `setupCanvas` sets the DPR transform. |
| **DEF-31-05** | `games/active/neon-snake/index.html:325-330` | `resize()` sets `width = canvas.width = window.innerWidth; height = canvas.height = window.innerHeight;` at 1x CSS pixels with un-debounced `resize`. |
| **DEF-31-06** | `games/active/quantum-flapper/index.html:575-582` | `resize()` sets `canvas.width = width; canvas.height = height;` at 1x CSS pixels while CSS enforces `width: 100vw; height: 100vh;` (line 23), forcing bilinear upscaling across Retina/OLED displays. |
| **DEF-31-07** | `games/active/quantum-pinball/index.html:215-238` | `resize()` sets `canvas.width = width; canvas.height = height;` at 1x CSS pixels with un-debounced `resize`. Board scaling (`scaleX`, `scaleY`, `offsetX`, `offsetY`) operates in logical CSS pixels, so backing store must scale by DPR without altering `width`/`height` logical variables. |
| **DEF-31-08** | `games/active/retro-blocks/index.html:84-93,290,389-401,1555` | Static `<canvas id="canvas" width="480" height="640">` with zero DPR scaling. Backing store stays locked to `480x640` physical texels. Must preserve logical `480x640` virtual coordinates (`BOARD_X=120, BOARD_Y=32, BOARD_W=240, BOARD_H=480`) and CSS `3:4` containment (`max-width`/`max-height` without blowing up layout dimensions) when scaled by DPR (`logicalWidth: 480, logicalHeight: 640, preserveCssSize: true`). |
| **DEF-31-09** | `games/active/cyber-runner/index.html:284-296` | Uses `dpr = Math.min(window.devicePixelRatio || 1, 2)` and `Math.floor(W * dpr)` with un-debounced `window.addEventListener('resize', resize)`. Fails 2.5x mobile / 3.0x desktop fractional grid snapping (`Math.round`) and causes resize thrash. |

### 3.2 Frame Delta Clamping & Pause/Resume Timestamp Rebase Defects (`DEF-31-10` – `DEF-31-13`)

| Defect ID | Affected Batch A Games & Lines | Defect Description |
| :--- | :--- | :--- |
| **DEF-31-10** | `cyber-drift/index.html:1015-1021` | `gameLoop(now)` computes `const dt = (now - lastTime) / 1000;` with **no clamp** before passing to `update(dt)` (which clamps at L647, leaving any future/loop consumer unclamped) and lacks `>= 0` guard. |
| **DEF-31-11** | `cosmic-swarm:1567-1568`, `cyber-city-builder:1167-1168`, `cyber-rogue:1745`, `dual-circuit:1395-1396`, `glitch-typing:1135`, `grid-connect-4:621`, `grid-overload:1692`, `grid-shooter:1449-1450`, `hex-defense:1449-1450`, `hex-merge:1051-1052`, `grapple-node:547`, `grid-claim:563`, `drive-protocol:1090-1091`, `gravity-shift:957`, `glitch-dungeon:1579-1580` | 12 RAF-loop games clamp upper `dt` to `0.08s` or `0.10s` (`80ms`–`100ms`) instead of `0.05s` (`50ms`), and 14 of these 15 games lack a `Math.max(0, ...)` lower-bound clamp (risking negative `dt` if a timestamp rebase precedes an in-flight RAF callback timestamp). (`glitch-dungeon:1580` floors at `0.001`; `drive-protocol:1090-1091` and `gravity-shift:957` clamp upper to `0.05s`/`50ms` but lack `Math.max(0, ...)`.) |
| **DEF-31-12** | `cyber-drifter-2099:569`, `cyber-runner:1770`, `draw-to-smash:1627`, `galaxy-dash:1482`, `neon-snake:525`, `quantum-flapper:1098`, `neon-knight:1857`, `quantum-pinball:345`, `retro-blocks:1839` | 6 of the 9 `NexoraEngine` games configure `maxAccumulator: 0.08` or `0.1` instead of `0.05`, allowing up to 12 fixed substeps (`100ms`) in a single resume frame. All 9 lack `visibilitychange` / `nexora:resume` timestamp rebasing (`engine.lastTimestamp = performance.now(); engine.accumulator = 0;`) and `cyber-drifter-2099:553,674` (`lapStartTime`) / `cyber-runner:974,982` (`swipeStartTime`) track raw `performance.now()` deltas without pause/resume compensation. |
| **DEF-31-13** | **All 25 Batch A Games** | **Zero (0/25)** Batch A games register `visibilitychange` or `nexora:resume` listeners to rebase `lastTime` (or `engine.lastTimestamp`) when returning from a background tab or portal pause overlay. |

### 3.3 Frame-0 State Hydration & Storage Bypass Defects (`DEF-31-14` – `DEF-31-15`)

| Defect ID | Affected Batch A Games & Lines | Defect Description |
| :--- | :--- | :--- |
| **DEF-31-14** | `cyber-runner:452-483`, `drive-protocol:315-345`, `galaxy-dash:385-416`, `gravity-shift:260-291`, `quantum-flapper:374-421` | Local `store` wrapper only reads/writes `window.localStorage` and sends raw `NEXORA_SAVE_STATE` with `{ state: mem }`, bypassing `NexoraSDK.storage.get/set`. Inside `origin="null"` sandboxes, upgrades, coins/shards, and best scores fail to hydrate from `NexoraSDK.storage` and risk overwriting persisted parent state. |
| **DEF-31-15** | **All 25 Batch A Games** | Top-level initialization reads `highScore` / `bestLapTime` / `upgrades` / `coins` synchronously at script evaluation (Frame 0) without subscribing to `NexoraSDK.storage.onStateLoaded` or `nexora:state:hydrated` / `nexora:state_hydrated`. If `NEXORA_LOAD_STATE` hydrates asynchronously after Frame 0, HUD and in-memory best scores remain `0` until reload and can overwrite saved highs. |

---

## 4. Remediation Blueprints

1. **Universal High-DPI Canvas Calibration (8 Games: 7 Unscaled + `cyber-runner`)**:
   - Wire `NexoraSDK.setupCanvas(canvas, ...)` and `NexoraSDK.observeResize(...)` (with a clamped `Math.round(css * Math.min(dpr, isMobile ? 2.5 : 3.0))` fallback and rAF-debounced `resize` fallback) into `cyber-drifter-2099`, `galaxy-dash`, `neon-knight`, `neon-snake`, `quantum-flapper`, `quantum-pinball`, `retro-blocks`, and `cyber-runner`.
   - Preserve logical coordinates (`W`/`H`, `width`/`height`, `cw`/`ch`, and `480x640` virtual board in `retro-blocks`) and CSS layout box dimensions (`preserveCssSize: true` + `aspect-ratio` / `max-width`/`max-height` in `retro-blocks`, CSS `100vw x 100vh` / `100% x 100%` in full-viewport games) so physics, bounds, and pointer hit-testing remain unchanged.
2. **Strict Delta Clamping (`0 <= dt <= 0.05`s / `50`ms) & Resume Rebasing (All 25 Batch A Games)**:
   - Normalize every manual RAF loop to `const rawDt = (now - lastTime) / 1000; const dt = Math.min(Math.max(rawDt, 0), 0.05);` (and clamp `ms` deltas in `drive-protocol` to `0..50`).
   - Tighten `maxAccumulator: 0.05` across all `NexoraEngine` Batch A titles.
   - Add a lightweight `visibilitychange` (when `!document.hidden`) and `window.addEventListener('nexora:resume', ...)` handler in every Batch A game to rebase `lastTime = performance.now()` (or `engine.lastTimestamp = performance.now(); engine.accumulator = 0;`) and shift `lapStartTime` / `swipeStartTime` by `pausedDurationMs` where applicable. Preserve `hex-defense` and `hex-merge` rendering/layout optimizations untouched.
3. **Hydration-Safe Persistence (All 25 Batch A Games)**:
   - Route `store.get` / `store.set` in `cyber-runner`, `drive-protocol`, `galaxy-dash`, `gravity-shift`, and `quantum-flapper` through `NexoraSDK.storage` when available (keeping `localStorage` + `mem` fallback).
   - Register `NexoraSDK.storage?.onStateLoaded(...)` and `nexora:state:hydrated` / `nexora:state_hydrated` listeners across all 25 Batch A games to safely refresh in-memory `highScore` (`Math.max`), `upgrades`, `coins`, and HUD text if async hydration arrives post-Frame-0.
4. **Full 50/50 Test Enforcement (`scripts/test-domain07-hidpi.js`)**:
   - Remove the `DOMAIN_22_GAMES` exclusion in `scripts/test-domain07-hidpi.js` so all `50/50` active games are audited for DPR calibration, debounced resize, and valid inline JS.


---

## Remediation & Verification Log

### Changes Implemented
1. **High-DPI Backing Store & Debounced Resize (`8` Batch A Games)**:
   - Wired `NexoraSDK.setupCanvas(...)`, `NexoraSDK.observeResize(...)`, and rAF-debounced `window.addEventListener('resize', ...)` (with `Math.round(css * Math.min(dpr, isMobile ? 2.5 : 3.0))` fallback) into `cyber-drifter-2099`, `galaxy-dash`, `neon-knight`, `neon-snake`, `quantum-flapper`, `quantum-pinball`, `retro-blocks`, and upgraded `cyber-runner` from `2.0x` `Math.floor` + un-debounced `resize`.
   - In `retro-blocks`, preserved virtual `480x640` logical coordinates (`preserveCssSize: true`, `aspect-ratio: 480 / 640`, `max-width: min(480px, 100%)`, `max-height: min(640px, 100%)`, `ctx.clearRect(0, 0, 480, 640)`) and added `resize()` on `contextrestored`.
   - In `neon-knight`, hoisted `groundY` declaration above initial `resize()` to avoid TDZ errors.
2. **Strict `0 <= dt <= 0.05`s (`50`ms) Clamping & Pause/Resume Rebasing (`25/25` Batch A Games)**:
   - Tightened `maxAccumulator: 0.05` across all 9 `NexoraEngine` Batch A games (`cyber-drifter-2099`, `cyber-runner`, `draw-to-smash`, `galaxy-dash`, `neon-knight`, `neon-snake`, `quantum-flapper`, `quantum-pinball`, `retro-blocks`).
   - Clamped `dt` to `Math.min(Math.max(rawDt, 0), 0.05)` across all 16 manual RAF-loop Batch A games (including fixing unclamped `cyber-drift` `gameLoop`, and preserving `hex-defense`/`hex-merge` rendering optimizations).
   - Added `visibilitychange` (when `!document.hidden`) and `nexora:resume` timestamp rebasing (`lastTime = performance.now()` / `engine.lastTimestamp = performance.now(); engine.accumulator = 0;`) across all `25/25` Batch A games.
3. **Hydration-Safe `NexoraSDK.storage` Persistence (`25/25` Batch A Games)**:
   - Routed `store.get`/`store.set` through `NexoraSDK.storage` in `cyber-runner`, `drive-protocol`, `galaxy-dash`, `gravity-shift`, and `quantum-flapper`.
   - Registered `NexoraSDK.storage.onStateLoaded`, `nexora:state:hydrated`, and `nexora:state_hydrated` listeners across all 22 Batch A games that cache top-level persisted state at Frame 0 (`glitch-dungeon` reads `bestScore` lazily at game over; `grapple-node` and `grid-claim` have no Frame-0 cached state).
4. **Test Suite Upgrade (`scripts/test-domain07-hidpi.js`)**:
   - Removed the `DOMAIN_22_GAMES` exclusion (`41/50`) so `scripts/test-domain07-hidpi.js` enforces High-DPI calibration, debounced resize, and `vm.Script` inline JS compilation across all `50/50` active games.

### Observed Verification Outputs (Post-Final-Edit)
- **Batch A Static + `vm.Script` Invariant Check**: `ALL_25_BATCH_A_VERIFIED: 25 / 25` (verified `NexoraSDK.setupCanvas`, `NexoraSDK.observeResize`, `visibilitychange` + `nexora:resume`, `NexoraSDK.storage`, `0.05` clamp/accumulator, and clean `vm.Script` compilation across all 25 Batch A titles).
- **Playwright Chromium Real-Browser Verification (`deviceScaleFactor: 2`, `1280x720`, `1024x600` resize, `366x206` mobile)**:
  - `25 / 25` Batch A games booted with `0` `pageerror`, `0` `console.error`, `dprOk: true`, and clean `nexora:resume` + `visibilitychange` execution.
  - Observed HiDPI backing vs CSS dimensions at `deviceScaleFactor: 2`:
    - `cyber-drifter-2099`, `galaxy-dash`, `neon-knight`, `neon-snake`, `quantum-flapper`, `quantum-pinball`, `cyber-runner`: `2560x1440` backing (`1280x720` CSS), `2048x1200` backing on resize (`1024x600` CSS), `732x412` backing (`366x206` CSS), `touchAction: "none"`.
    - `retro-blocks`: `960x1280` backing (`480x640` CSS at `1280x720`, `397.5x530` CSS at `1024x600`, `117x156` CSS at `366x206`), preserving exact `3:4` aspect ratio with zero layout overflow.
  - Visually inspected all 16 rendered PNG screenshots (`1280x720` active gameplay & `366x206` start modals) via `read_file`: sharp vector edges, crisp HUD typography, zero clipping.
- **Full-Catalog Node Test Suites (Post-Final-Edit, after `gravity-shift` `rawDt`/`dtClamped` split & Batch B completion)**:
  - `node scripts/test-game-feel.js --strict`: `375 / 375` passed (`50/50` games, `EXIT:0`).
  - `node scripts/test-domain07-hidpi.js`: `12 / 12 CHECKS PASSED (0 FAILED)` (`50/50` active games, `EXIT:0`).
  - `node scripts/test-adversarial-challenger.js`: `102 / 102` passed (`EXIT:0`).
  - `node scripts/test-gpu-resilience.js`: `54 / 54 CHECKS PASSED` (`EXIT:0`).
  - `node scripts/test-games-qa.js`: `601 / 601` passed (`EXIT:0`).
