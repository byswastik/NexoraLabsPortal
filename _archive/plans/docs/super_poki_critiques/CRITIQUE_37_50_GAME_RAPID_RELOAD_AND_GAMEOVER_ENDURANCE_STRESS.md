# CRITIQUE 37: 50-Game Rapid Reload, Game-Over Replay & Resize-Storm Endurance Stress Audit

> **Scope:** Round 4 Domain 37 (Stage A — Audit & Critique Dossier Only; zero production code edits).
> **Target Systems:** `portal/router/router.js`, `portal/pages/GamePlayer.js`, `portal/components/NextGameDrawer.js`, `games/shared/nexora-sdk.js`, and all **50 active games** under `games/active/*/index.html`.
> **Verification Harness:** Real Chromium Playwright endurance suite (`stress_domain37.mjs`, `inspect_findings.mjs`, `check_deep_domain37.mjs`, `check_glitch_and_drawer.mjs`, `check_scroll.mjs`) bound to `127.0.0.1:0` with live `requestAnimationFrame`, `setInterval`, `AudioContext`, `addEventListener`, and DOM telemetry hooks.

---

## 1. Executive Summary

We executed an end-to-end headless Chromium endurance stress campaign across the Portal SPA lifecycle (`GamePlayer.js`, `NextGameDrawer.js`, `router.js`) and all **50 active HTML5 games**:

1. **Rapid Game-to-Game SPA Switching (`Suite 1A`)**: 8 consecutive `/game/<id>` transitions (`cosmic-swarm` → `neon-drift-3d` → `neon-drops` → `drive-protocol` → `cyber-city-builder` → `hex-stack` → `laser-path` → `word-block`) spaced `220ms` apart.
2. **5× Consecutive `reloadGame()` Cycles + Rapid Double-Click Race (`Suite 1B`)**: 5 consecutive `#ctrl-reload-btn` reloads (with an `80ms` rapid double-click injected on Cycle 4) across 6 heavyweight WebGL/Canvas2D/Audio games (`neon-drift-3d`, `neon-drops`, `drive-protocol`, `cyber-city-builder`, `water-sort`, `word-block`).
3. **`NEXORA_GAME_OVER` → `NextGameDrawer` & Zero Auto-Redirect (`Suite 1C`)**: End-of-round postMessage verification across 6 titles (`cosmic-swarm`, `neon-drops`, `hex-stack`, `water-sort`, `word-block`, `neon-racer`).
4. **50-Game Replay Endurance & Teardown Cleanup (`Suite 2` + `check_deep_domain37.mjs`)**: Boot → Start → 2× Game-Over/Replay cycles → `NEXORA_DESTROY_GAME` teardown across all **50/50** active games.
5. **50-Game Rapid Resize Storm (`Suite 3`)**: `1280x720` → `390x844` → `768x1024` → `390x844` → `1280x720` → `390x844` at `60ms` intervals, inspecting backing-store bounds, `NaN` rects, and mobile horizontal overflow.

### Key Empirical Outcomes
- **Game Engine Teardown & Replay Stability Is Strong (`50/50`)**: Every active game (`50/50`) created an `AudioContext` and closed **100%** of created contexts (`1/1` or `2/2`) upon `NEXORA_DESTROY_GAME`, left **0** lingering `requestAnimationFrame` loops, **0** lingering `setInterval` handles, **0** non-zero canvases, **0** `NaN` HUD values, **0** listener leaks (`<= +4` across 2 replays), and **0** `pageerror` exceptions. Stack-trace profiling confirmed **50/50** games keep strictly **1** active game-loop RAF across consecutive replays (a transient `CONCURRENT_RAF=2` flag on `glitch-dungeon` was proven to be `NexoraSDK.observeResize` at `nexora-sdk.js:4324` scheduling a resize flush alongside `loop` at `glitch-dungeon/index.html:1583`).
- **Two Critical (`P0`) Portal Lifecycle/Navigation Regressions Found**:
  1. **`DEF-37-01` (`portal/router/router.js:540`)**: Rapid SPA game switching throws uncaught **`Transition was skipped`** (`AbortError` `pageerror`, observed `2×` in Suite 1A) from `document.startViewTransition(() => executeDomSwap())` because prior transitions are neither aborted/tracked nor `.finished`/`.ready` catch-guarded.
  2. **`DEF-37-02` (`portal/router/router.js:621`)**: `_restoreRouteFocus()` targets `<h1>` (positioned *below* `#player-viewport-frame` in `GamePlayer.js`) and calls `focusTarget.focus({ preventScroll: false })`. On portrait titles (`neon-drops`, `water-sort`: `851px` tall iframe in a `720px` viewport), `.main-viewport` immediately jumps to **`scrollTop = 718`** (`frame.top = -533px`), scrolling the top **62%** of the game canvas off-screen above the fold and breaking tap-to-dismiss checks over the upper/center iframe while `#nexora-next-game-drawer` covers the lower band (`top: 602..720`).
- **Five (`P1`) Permanent Mobile (`390x844` → `356px` iframe) HUD Overflows Found (`DEF-37-03`)**: Even after a `500ms` post-resize settle, `draw-to-smash` (`scrollW=577`), `dual-circuit` (`411`), `cyber-drift` (`410`), `cyber-city-builder` (`379`), and `laser-path` (`#tool-portal` / `#count-portal` `right=364 > 356`) overflow horizontally beyond the `356px` mobile iframe viewport.

---

## 2. Assessment Scorecard (Pre-Remediation Empirical Baseline)

| Audit Axis | Scope | Result | Score | Key Evidence |
| :--- | :--- | :--- | :---: | :--- |
| **1. Rapid Game-to-Game Switching** | 8 games @ `220ms` (`Suite 1A`) | Single iframe kept (`1`), `0` leftover drawers, **`2×` `pageerror: Transition was skipped`** | **5.5 / 10** | `router.js:534-543` (`DEF-37-01`) |
| **2. 5× `reloadGame()` + Double-Click** | 6 heavy games (`Suite 1B`) | `6/6` single iframe, `watchdogVisible=false`, `0` `pageerror`; minor flag/state hygiene gaps | **8.5 / 10** | `GamePlayer.js:1668-1790, 2526, 3018` (`DEF-37-05`) |
| **3. `NEXORA_GAME_OVER` → Drawer & Viewport** | 6 games (`Suite 1C` + `check_scroll`) | `6/6` zero auto-redirect (Rule 5 pass); **portrait scroll jump `scrollTop=718`** hides top 62% of canvas | **6.0 / 10** | `router.js:621` (`DEF-37-02`) |
| **4. 50-Game Replay Loop & Audio/Interval Cleanup** | All 50 active games (`Suite 2` + `check_deep`) | `50/50` 100% `AudioContext` closed on destroy, `50/50` single game-loop RAF, `0` `NaN`, `0` `pageerror` | **9.5 / 10** | `quantum-flapper` keeps `bgMusicInterval` idle-ticking on Game Over (`DEF-37-06`) |
| **5. 50-Game Resize Storm & Mobile Fit** | All 50 active games (`Suite 3` + settled check) | `50/50` bounded canvases & `0` `NaN` rects; **5 permanent mobile HUD overflows**, 8 slow-debounce settle lags | **6.5 / 10** | `draw-to-smash`, `dual-circuit`, `cyber-drift`, `cyber-city-builder`, `laser-path` (`DEF-37-03`, `DEF-37-04`) |
| **Composite Domain 37 Baseline** | Portal + 50 Games | — | **7.20 / 10** | **2× P0**, **1× P1 (5 games)**, **2× P2**, **1× P3** |

---

## 3. Lifecycle & Stress Failure Flow

```mermaid
flowchart TD
    A["Rapid SPA Route Switch (/game/A -> /game/B @ 220ms)"] --> B["Router.handleRoute() awaits prev.unmountAsync()"]
    B --> C["document.startViewTransition(() => executeDomSwap()) (router.js:540)"]
    C -->|"New switch arrives mid-transition"| D["DEF-37-01: Unhandled AbortError 'Transition was skipped'"]
    C -->|"Transition commits"| E["executeDomSwap(): vp.scrollTop = 0 (router.js:518)"]
    E --> F["_restoreRouteFocus(): focuses h1 below portrait iframe with preventScroll: false (router.js:621)"]
    F -->|"Portrait games (851px > 720px)"| G["DEF-37-02: .main-viewport jumps to scrollTop=718 (frame.top=-533px)"]
    G --> H["NEXORA_GAME_OVER -> NextGameDrawer covers bottom while upper 62% of canvas is off-screen"]

    I["50 Games: 60ms Resize Storm (1280x720 <-> 390x844 <-> 768x1024)"] --> J["8 games lag >220ms before settling (DEF-37-04)"]
    I --> K["5 games overflow 356px mobile HUD permanently (DEF-37-03)"]
```

---

## 4. Detailed Defect Catalog & Empirical Stress Logs

### `DEF-37-01` [P0 Critical] — Unhandled `ViewTransition` Rejection (`Transition was skipped`) on Rapid Game-to-Game Switching
- **Location:** `portal/router/router.js:534-558`
- **Empirical Stress Log (`Suite 1A`):**
  ```text
  Suite 1A: {"url":"/game/word-block","iframeCount":1,"gameFrameCount":1,"drawerCount":0,"parentIntervals":1,"parentAudioCreated":1}
  uniqueErrors: [
    "pageerror: Transition was skipped"   (fired 2x during 8-game 220ms rapid switching)
  ]
  ```
- **Root Cause:** `router.js:540` invokes `document.startViewTransition(() => executeDomSwap())` without tracking `this._activeViewTransition` (to `.skipTransition()` before starting a new transition) and without attaching `.finished.catch(() => {})` / `.ready.catch(() => {})` / `.updateCallbackDone.catch(() => {})`. When a rapid switch occurs within the active transition frame window, Chromium rejects the superseded transition promises with `AbortError: Transition was skipped`, surfacing as an uncaught `pageerror`. Additionally, `nexora:route` and `analytics.trackPageView(path)` (`L547-558`) execute synchronously *before* `executeDomSwap()` finishes inside the view-transition callback.

---

### `DEF-37-02` [P0 Critical] — Portrait Game Canvas Scrolled 62% Off-Screen by `_restoreRouteFocus({ preventScroll: false })`
- **Location:** `portal/router/router.js:576-625` (specifically `L578-585`, `L621`)
- **Empirical Stress Logs (`Suite 1C`, `check_glitch_and_drawer.mjs`, `check_scroll.mjs`):**
  ```text
  Suite 1C [neon-drops]: appeared: true stayed: true afterTap: true
  Suite 1C [water-sort]: appeared: true stayed: true afterTap: true
  DRAWER_BOX [neon-drops]: {"frame":{"top":-533,"bottom":318,"h":851},"drawer":{"top":602,"bottom":708,"h":106},"centerHitTag":null} afterTopClickExists: true
  DRAWER_BOX [water-sort]: {"frame":{"top":-533,"bottom":318,"h":851},"drawer":{"top":614,"bottom":720,"h":106},"centerHitTag":null} afterTopClickExists: true
  check_scroll.mjs [neon-drops]:
    after nav:      vpScroll: 718, frameRect: { top: -531.83, bottom: 319.49, height: 851.33 }
    after gameOver: vpScroll: 718, frameRect: { top: -533.00, bottom: 318.33, height: 851.33 }, active: 'IFRAME#nexora-game-frame'
  ```
- **Root Cause:** In `GamePlayer.js`, the `<h1>` game title sits *below* `#player-viewport-frame`. Although `router.js:518` resets `viewport.scrollTop = 0`, line `530` immediately calls `_restoreRouteFocus(path)`, which selects `<h1>` (`L578`) and calls `focusTarget.focus({ preventScroll: false })` (`L621`). On portrait games whose `851px` viewport exceeds the `720px` fold (`neon-drops`, `water-sort`, `hex-stack`, `hex-merge`), focusing the below-the-fold `<h1>` immediately yanks `.main-viewport` down to `scrollTop = 718` (`frame.top = -533px`), hiding the top 62% of the game canvas above the viewport before the player even clicks Start.

---

### `DEF-37-03` [P1 High] — Permanent Mobile (`390x844` → `356px` iframe) HUD Horizontal Overflow in 5 Active Games
- **Locations & Empirical Logs (`check_deep_domain37.mjs` after `500ms` post-resize settle):**
  1. **`games/active/draw-to-smash/index.html:91, 107-110, 310-324`**:
     `MOB_FAIL [draw-to-smash]: winW=356 scrollW=577 els=["div.hud-stats(right=577)","div.hud-actions(right=577)","button#btn-undo.hud-btn(right=414)","button#btn-retry.hud-btn(right=492)","button#btn-levels.hud-btn(right=577)"]`
     `@media (max-width: 520px)` (`L310`) styles `.modal-card`/buttons only; `.hud-stats` + `.ink-meter-box` + `.hud-actions` remain in a non-wrapping single row exceeding `356px`.
  2. **`games/active/dual-circuit/index.html:30-69, 154-167`**:
     `MOB_FAIL [dual-circuit]: winW=356 scrollW=411 els=["div#hud-dock(right=411)","button#restartLvlBtn.mode-badge(right=388)"]`
     `@media (max-width: 520px)` (`L154`) adjusts `.modal-card` only; `#hud-dock` lacks compact mobile padding/gap/font sizing or wrapping.
  3. **`games/active/cyber-drift/index.html:32-56, 200-214`**:
     `MOB_FAIL [cyber-drift]: winW=356 scrollW=410 els=["div.hud-chip(right=410)","span(right=391)","span#timeDisplay(right=384)"]`
     `.hud-chip` (`padding: 8px 18px; gap: 12px; font-size: 1.1rem`) + `.speed-bar-container` (`width: 90px`) has no compact rule inside `@media (max-width: 520px)` (`L200`).
  4. **`games/active/cyber-city-builder/index.html:30-57, 193-209`**:
     `MOB_FAIL [cyber-city-builder]: winW=356 scrollW=379 els=["div#hud-dock(right=379)"]`
     `#hud-dock` (`padding: 8px 24px; gap: 14px`, `.hud-stat { min-width: 65px }`) overflows `356px`; `@media (max-width: 520px)` (`L193`) only compacts modals.
  5. **`games/active/laser-path/index.html:79-115, 194-204`**:
     `MOB_FAIL [laser-path]: winW=356 scrollW=356 els=["div#tool-portal.tool-item.empty(right=360)","span#count-portal.tool-count(right=364)"]`
     The last `.tool-item` badge (`.tool-count { right: -5px }`) extends `8px` past the `356px` viewport inside `#toolbox-dock`.

---

### `DEF-37-04` [P2 Medium] — Resize-Storm Canvas Convergence Lag (> `220ms` Delay on 8 Games)
- **Locations:** `games/shared/nexora-sdk.js:4317-4326` and `games/active/{glitch-dungeon,hex-defense,hex-merge,hex-stack,pixel-gridiron,stickman-rope,synthwave-tennis,water-sort}/index.html`
- **Empirical Stress Log (`Suite 3`, `60ms` resize storm + `220ms` settle vs `500ms` settle):**
  - At `+220ms` post-storm (`Suite 3`): all 8 games still reported desktop canvas dimensions (`650x365` or `478x851`, `scrollW > 356`).
  - At `+500ms` post-storm (`check_deep_domain37.mjs`): all 8 converged cleanly to `winW=356 scrollW=356` (`MOB_OK_AFTER_SETTLE`).
- **Root Cause:** Under rapid `60ms` viewport flipping, `GamePlayer` container transition/layout + `ResizeObserver` RAF scheduling (`nexora-sdk.js:4317-4326`) cancels and reschedules pending flushes until layout stabilizes, delaying mobile backing-store convergence past `220ms`.

---

### `DEF-37-05` [P2 Medium] — `GamePlayer.js` Reload State & Teardown Hygiene Gaps
- **Location:** `portal/pages/GamePlayer.js:1668-1790, 2526, 3018-3020`
- **Observed Mechanics:**
  1. `reloadGame()` (`L1668-1790`) does not reset `this._lastGameOverTime = 0` or `this.isGameRunning = false`; if a player reloads (`~500ms`) and immediately triggers `NEXORA_GAME_OVER` within `1500ms` of the prior round's Game Over, `if (now - this._lastGameOverTime < 1500) break;` (`L2526`) drops the new round's Game Over event.
  2. `this._isTearingDown = false` (`L1788`) is cleared before `newIframe` emits `load` (`L806`) or `NEXORA_SDK_READY` (`L2261`), allowing a second `reloadGame()` call to enter while `this.isReloading` is still `true` (observed in `Suite 1B` Cycle 4 `80ms` double-click; survived cleanly with 1 iframe, but creates avoidable churn).
  3. `unmount()` (`L3018-3020`) calls `clearInterval(this.playtimeHeartbeat)` without setting `this.playtimeHeartbeat = null`.

---

### `DEF-37-06` [P3 Low] — Idle `bgMusicInterval` Keeps Waking Thread After Game Over in `quantum-flapper`
- **Location:** `games/active/quantum-flapper/index.html:353-369` (and `gameOver()` handler)
- **Empirical Stress Log (`Suite 2`):**
  `quantum-flapper {"start":"#startBtn","r1":"fn:gameOver -> click:#restartBtn","r2":"fn:gameOver -> click:#restartBtn","int":"0->1"}`
- **Root Cause:** `startBGM()` creates `bgMusicInterval = setInterval(..., 125)` on gameplay start (`L355`) and clears it on `NEXORA_DESTROY_GAME` (`L289`), so `0` intervals leak across portal navigation. However, `gameOver()` does not clear `bgMusicInterval`, leaving the `125ms` timer firing continuously while waiting on the Game Over screen.

---

## 5. Remediation Blueprint (Stage B — Awaiting `@coordinator` Clearance)

1. **`portal/router/router.js` (`DEF-37-01`, `DEF-37-02`)**:
   - Track `this._activeViewTransition`; before starting a new transition, call `try { this._activeViewTransition.skipTransition(); } catch (_) {}`. Attach `.finished.catch(() => {})`, `.ready.catch(() => {})`, and `.updateCallbackDone.catch(() => {})` on the returned `ViewTransition` so Chromium `AbortError: Transition was skipped` never escapes as an unhandled promise rejection. Ensure `nexora:route` / `trackPageView` dispatch after DOM swap.
   - Change `_restoreRouteFocus()` (`L621`) to `focusTarget.focus({ preventScroll: true })` (or target `[data-focus-target]` / `.game-player-container` with `preventScroll: true`) so portrait `851px` games stay anchored at `scrollTop = 0` upon navigation.
2. **`portal/pages/GamePlayer.js` (`DEF-37-05`)**:
   - Reset `this._lastGameOverTime = 0` and `this.isGameRunning = false` at the top of `reloadGame()`.
   - Gate `reloadGame()` on `this._isTearingDown || this.isReloading || this.isMounting || this._isDisposed || !this.iframeElement` (with a safety reset in `load`/`SDK_READY`/error/timeout) or await prior teardown cleanly so rapid double-clicks coalesce without redundant iframe thrashing.
   - Set `this.playtimeHeartbeat = null` after `clearInterval(this.playtimeHeartbeat)` in `unmount()`.
3. **5 Mobile HUD Overflow Fixes (`DEF-37-03`)**:
   - **`draw-to-smash`**: Add `@media (max-width: 560px)` wrapping/compact rules for `#hud`, `.ink-meter-box`, `.hud-stats`, `.hud-actions`, `.hud-btn` so `scrollWidth <= 356`.
   - **`dual-circuit`**, **`cyber-city-builder`**, **`cyber-drift`**: Add `@media (max-width: 560px)` compact padding/gap/font rules on `#hud-dock` / `.hud-chip` / `.speed-bar-container` with `max-width: calc(100vw - 16px)`.
   - **`laser-path`**: Give `#toolbox-dock` right/left inner padding (`padding: 8px 16px`) or `box-sizing: border-box` so `.tool-count` (`right: -5px`) never protrudes outside `100vw`.
4. **`quantum-flapper` (`DEF-37-06`)**:
   - Clear `bgMusicInterval` inside `gameOver()` (mirroring `NEXORA_DESTROY_GAME`) and restart via `startBGM()` on `startGame()`.
5. **Automated Regression Gate (`tests/test-domain37-endurance.js`)**:
   - Codify the Playwright endurance harness (`Suite 1A/1B/1C`, 50-game Replay + `NEXORA_DESTROY_GAME` AudioContext/RAF/interval teardown check, and 50-game settled `390x844` overflow check) to verify zero regressions across all 50 active games + Portal shell.

---

## 6. Remediation & Verification Log (Stage B)

### Applied Changes (Strictly Disjoint Ownership)
1. **`portal/router/router.js` (`DEF-37-01`, `DEF-37-02`)**:
   - Tracked `this._activeViewTransition`; skipped superseded in-flight view transitions cleanly, attached `.catch(() => {})` on `updateCallbackDone`, `ready`, and `finished` promises, wrapped `startViewTransition` in `try/catch`, and dispatched `nexora:route` + `analytics.trackPageView(path)` inside `dispatchRouteSignals()` after `executeDomSwap()` completes.
   - Updated `_restoreRouteFocus()` to call `focusTarget.focus({ preventScroll: true })`, preserving `scrollTop === 0` on portrait games (`neon-drops`, `water-sort`).
2. **Mobile `356px` HUD Fit (`DEF-37-03`)**:
   - Updated `@media` mobile HUD compaction across `games/active/draw-to-smash/index.html`, `games/active/dual-circuit/index.html`, `games/active/cyber-drift/index.html`, `games/active/cyber-city-builder/index.html`, and `games/active/laser-path/index.html` so `scrollWidth <= 356` and zero HUD buttons/badges clip outside `390x844` mobile frames.
3. **`games/active/quantum-flapper/index.html` (`DEF-37-06`)**:
   - Cleared `bgMusicInterval` immediately inside `gameOver()` (mirroring `NEXORA_DESTROY_GAME`).
4. **Audio DSP & Mute Guard Alignment (`CRITIQUE_34` on all 6 owned games)**:
   - Inserted `DynamicsCompressorNode` master headroom limiters (`-12dB, 4:1`), added `3ms` C1 onset attack ramps (`0.0001 -> peak`), bound `onended` AudioNode disconnect cleanup, guarded `audioCtx.resume()` against active mute flags across all 6 owned games, and replaced abrupt `windGainNode.gain.setValueAtTime(0, ...)` in `cyber-drift/index.html` with `setTargetAtTime(0.0001, ..., 0.02)`.
5. **Cross-Owner Handoff (`DEF-37-05` in `portal/pages/GamePlayer.js`)**:
   - `GamePlayer.js` remains outside our exclusive Stage B file list; exact minimal patch lines for `L1668-1672`, `L2550`, and `L3018-3020` forwarded to `@coordinator` for `@portal-hydration`.
6. **Verification Test Suite (`tests/test-domain37-endurance-router.js`)**:
   - Created real Playwright Chromium (`127.0.0.1:0`) + structural DSP verification suite covering `DEF-37-01`, `DEF-37-02`, `DEF-37-03`, `DEF-37-06`, and `CRITIQUE_34` audio DSP contracts.

### Post-Edit Observed Verification Results (All Exit Code `0`)
- `node --check portal/router/router.js`: passed (`0` syntax errors)
- `node tests/test-router-domain2.js`: **`11 / 11` passed**
- `node tests/test-domain37-endurance-router.js`: **`5 / 5` Playwright & DSP suites passed** (`0` `Transition was skipped` `pageerror`s across rapid 220ms 8-game SPA switching; `scrollTop === 0` + `NextGameDrawer` tap-to-dismiss on `neon-drops` & `water-sort`; `5/5` mobile `390x844` HUD fit `<= 356px`; `quantum-flapper` `bgMusicInterval` cleared on `gameOver` & `AudioContext` closed on destroy; `6/6` `DynamicsCompressorNode`, `.onended`, zero abrupt `gain.setValueAtTime(0, ...)`)
- `node scripts/test-adversarial-challenger.js`: **`102 / 102` passed** (`1.62s`)
- `node scripts/test-game-feel.js --strict`: **`375 / 375` passed** (`50 / 50` S-Tier, `350 / 350` pts, `1.73s`)
- `node scripts/test-games-qa.js`: **`601 / 601` passed** (`0` failures)
