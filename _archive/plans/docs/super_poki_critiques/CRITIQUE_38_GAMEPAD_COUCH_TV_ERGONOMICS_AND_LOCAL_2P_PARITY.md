# CRITIQUE 38: 10-Foot Gamepad Couch Ergonomics & Local 2-Player Desk-Mate Parity Audit

> **Scope:** Round 5 Domain 38 (Stage A — Forensic Critique Only; zero production code edits).
> **Target Systems:** `portal/components/GamepadNavigation.js`, `portal/pages/GamePlayer.js`, `portal/styles/main.css`, `games/shared/nexora-sdk.js`, and all 5 Local 2-Player Desk-Mate titles (`synthwave-tennis`, `void-ping`, `dual-circuit`, `grid-connect-4`, `neon-chess`).
> **Verification Harness:** Live Chromium Playwright virtual-gamepad & 2P input harness (`audit_domain38.mjs`, `audit_domain38_extra.mjs`) bound to `127.0.0.1:0` + static cross-catalog scan (`scan_domain38.cjs`, `check_arrow_only.cjs`).

---

## 1. Executive Summary

We audited the end-to-end 10-foot couch console journey (`Home → Search/Category → Launch Game → Start/2P Toggle → Play → Pause/Mute/Fullscreen → Exit Home`) and all **5** local 2-player Desk-Mate titles (`synthwave-tennis`, `void-ping`, `dual-circuit`, `grid-connect-4`, `neon-chess`) through line-by-line inspection and live Playwright Chromium simulation:

1. **Portal Shell Spatial Navigation Works Well Once Past Boot, With Two Clear Traps**: `GamepadNavigation.js` implements a `0.18` radial deadzone, two-stage typematic repeat (`380ms` initial / `95ms` repeat), W3C spatial navigation scoring, `LB/RB` category cycling, `LT/RT` scrolling, and `Start (btn 9)` `CommandPalette` toggling (where D-Pad navigation cleanly enters `#command-palette-modal` and `B` closes it). **However**, on Home boot (`audit_domain38.mjs` Test 1), `ensureFocus()` focuses the off-screen **`A#.skip-link`** (`DEF-38-03`), and on localized homepages (`/es/`, `/ar/`, etc.), pressing `B` (`handleBack()`, `GamepadNavigation.js:457`) checks `pathname !== '/'` and triggers a redundant route navigation (`navsFiredOnHome: 1`).
2. **In-Game Couch Escape & Gamepad Indexing Have Critical `P0` Blind Spots**:
   - **`DEF-38-01` (`GamePlayer.js:1391, 1466`)**: Couch HUD escape hatches (`Guide`, `L1+R1`, `Start+Back`, `Hold B >= 650ms`) hardcode `rawGamepads[0]` only, and game multiplexing caps at `slot < 2`. Empirically verified (`audit_domain38_extra.mjs` Test C): when a single controller occupies hardware slot `1` (while slot `0` is `null`), `L1+R1` yields `body.gamepad-mode-active: false` — trapping the player inside the game.
   - **`DEF-38-02` (`GamePlayer.js:1314-1346, 1408-1425`)**: `_enterCouchHudMode()` sends a neutral gamepad packet (`NEXORA_GAMEPAD_INPUT`) **without** sending `PORTAL_TO_GAME.PAUSE_GAME` (`audit_domain38.mjs` Test 5: `iframeMsgs: ["NEXORA_GAMEPAD_INPUT"]`), so the game keeps running and killing the player while they adjust Mute/Fullscreen/Share. Meanwhile, holding `B` for `650ms` pipes `btnB: true` (`ShiftLeft`) into the game before Couch HUD opens.
   - **`DEF-38-04` (`GamePlayer.js:1273-1300, 2575-2590`)**: `NEXORA_GAME_OVER` opens `#nexora-next-game-drawer` without activating Couch HUD or focusing `#drawer-play-now-btn`, and opening `ShareCardModal` from Couch HUD traps gamepad input behind `_getCouchHudTargets()`.
3. **Local 2-Player Desk-Mate Parity Breaks Across Touchscreen & Gamepad Modes**:
   - **All 50/50 non-2P Arrow games support WASD (`check_arrow_only.cjs`: `0` Arrow-only incompatibilities for `P0`)**, and `synthwave-tennis` + `grid-connect-4` work cleanly with Dual-Gamepad `P0` (`WASD`) + `P1` (`Arrows`).
   - **However (`DEF-38-06`, `P0`)**: `synthwave-tennis` has **zero** 2P split-touchscreen support — every touch moves `player1.x` (`audit_domain38_extra.mjs` Test D: right-half touch moved `p1x: 0 -> 252`, `p2x: 0`).
   - **`void-ping` (`DEF-38-07`)** reads `window` `pointermove` without button/pointerId checks and `targetTouches[0]` without `touch.identifier` tracking; **`dual-circuit` (`DEF-38-08`)** binds `Space` (Gamepad `P0` `A`) to swap bots in 1P mode (`audit_domain38.mjs` Test 9: `red -> blue`) and lacks `setPointerCapture(e.pointerId)` on touch buttons; **`neon-chess` (`DEF-38-09`)** has zero keyboard or gamepad cursor controls; and **`dual-circuit` + `void-ping` (`DEF-38-10`)** cannot even be started or switched into `2P` mode with a gamepad (`audit_domain38_extra.mjs` Test E).

---

## 2. Assessment Scorecard (Pre-Remediation Empirical Baseline)

| Audit Dimension | Scope | Score | Status | Key Empirical Evidence |
| :--- | :--- | :---: | :---: | :--- |
| **1. Portal Shell Spatial Browsing** | `GamepadNavigation.js`, `main.css` | **7.0 / 10** | **NEEDS FIX** | W3C spatial nav + `CommandPalette` D-pad works; focuses hidden `.skip-link` on boot (`DEF-38-03`); `/es/` `B` re-navigates. |
| **2. In-Game Couch HUD, Pause & Slot Resilience** | `GamePlayer.js:1273-1585` | **4.5 / 10** | **FAILING** | Slot 1 `L1+R1` dead (`false`); `PAUSE_GAME` never sent on HUD open (`DEF-38-01`, `DEF-38-02`); `NextGameDrawer` / `ShareCardModal` trap (`DEF-38-04`). |
| **3. SDK Gamepad Multiplexing & Key Synthesis** | `nexora-sdk.js:3702-3835` | **7.5 / 10** | **PARTIAL** | `0` Arrow-only conflicts for `P0`; `Start+Back` chord races `gp.pause` (`L3750`); no `Enter` fallback or `btnX`/`btnY` (`DEF-38-05`). |
| **4. Local 2P Split-Keyboard & Dual-Gamepad** | 5 Local 2P Titles | **6.0 / 10** | **PARTIAL** | `synthwave-tennis` & `grid-connect-4` dual-gamepad OK; `dual-circuit` `A` swaps bots (`red->blue`); `neon-chess` 0 keyboard/gamepad (`DEF-38-08`, `DEF-38-09`). |
| **5. Local 2P Split-Touchscreen Isolation** | `synthwave-tennis`, `void-ping`, `dual-circuit` | **4.0 / 10** | **FAILING** | `synthwave-tennis` P2 touch hijacks `p1x` (`0->252`); `void-ping` leaks `window pointermove` (`DEF-38-06`, `DEF-38-07`). |
| **Composite Domain 38 Baseline** | Couch + 2P Stack | **5.80 / 10** | **REMEDIATION REQUIRED** | **2× P0**, **6× P1**, **1× P2** verified across Playwright & source audit. |

---

## 3. Gamepad & Local 2-Player Input Routing Topology

```mermaid
flowchart TD
    GP["Hardware Gamepads (Slots 0..3)"] -->|"Home / Discovery"| GN["GamepadNavigation.js"]
    GN -->|"DEF-38-03: Boot focuses .skip-link; /es/ B reloads"| HOME["Portal Shell UI"]

    GP -->|"Slot 0 ONLY (DEF-38-01: Slots 1-3 ignored!)"| HUDCHECK{"Couch Escape Chord?\n(L1+R1 / Guide / Hold B 650ms)"}
    HUDCHECK -->|"Triggered"| CHUD["GamePlayer._enterCouchHudMode()"]
    CHUD -->|"DEF-38-02: Zeroed input ONLY, NO PAUSE_GAME!"| IFRAME["#nexora-game-frame"]
    HUDCHECK -->|"Hold B < 650ms"| IFRAME

    GP -->|"Slot 0 & 1"| SDK["NexoraSDK._handleGamepadInput"]
    SDK -->|"P0 -> WASD + Space/Shift"| P1["2P Game P1 (dual-circuit: Space swaps bot!)"]
    SDK -->|"P1 -> Arrows + Enter/KeyO"| P2["2P Game P2 (neon-chess: ignored!)"]

    TOUCH["Multi-Touch Screen"] -->|"synthwave-tennis (DEF-38-06)"| P1HIJACK["All touches hijack player1.x!"]
    TOUCH -->|"void-ping (DEF-38-07)"| VPMOVE["window pointermove & targetTouches[0] leak"]
```

---

## 4. Forensic Defect Catalog (`DEF-38-01` – `DEF-38-09`)

### `DEF-38-01` [P0 Critical] — Hardware Slots `1–3` Locked Out of Couch HUD & Slots `2–3` Ignored
- **Location:** `portal/pages/GamePlayer.js:1391, 1466, 1563`
- **Empirical Evidence (`audit_domain38_extra.mjs` Test C):**
  ```text
  C. Slot 1 ONLY L1+R1 Couch HUD body.gamepad-mode-active: false
  ```
- **Root Cause:** `initGamepadSupport()` hardcodes `const primaryGp = rawGamepads[0];` (`L1391`), so if slot `0` is empty and the user's controller sits at slot `1` (common after Bluetooth/USB reconnects), all Couch HUD triggers (`L1+R1`, `Guide`, `Start+Back`, `Hold B`) fail silently. Moreover, `L1466` (`slot < Math.min(rawGamepads.length, 2)`) drops slots `2` and `3`, and `L1563` hardcodes `[0, 1]` on disconnect.

---

### `DEF-38-02` [P0 Critical] — Couch HUD Does Not Pause Gameplay & `Hold B` Leaks 650ms of In-Game Input
- **Location:** `portal/pages/GamePlayer.js:1314-1346, 1408-1425`
- **Empirical Evidence (`audit_domain38.mjs` Test 5):**
  ```text
  5. /es/game/cosmic-swarm Couch HUD: iframeMsgs: ["NEXORA_GAMEPAD_INPUT"]
  ```
- **Root Cause:** `_enterCouchHudMode()` dispatches `_dispatchNeutralGamepadState(0, true)` (`L1320`) without posting `PORTAL_TO_GAME.PAUSE_GAME` to `this.iframeElement.contentWindow` (and `_exitCouchHudMode()` never posts `PORTAL_TO_GAME.RESUME_GAME`). Active enemies/physics continue running while the couch user toggles Mute, Cinema, or Share. Meanwhile, holding `Button B` for `650ms` (`L1408-1425`) continuously sends `btnB: true` (`ShiftLeft`) into the game until the threshold fires.

---

### `DEF-38-03` [P1 High] — Home Boot Focuses Off-Screen `.skip-link` & Localized `B` Back-Press Reloads Homepage
- **Location:** `portal/components/GamepadNavigation.js:295-321, 342-345, 457`
- **Empirical Evidence (`audit_domain38.mjs` Tests 1 & 4):**
  ```text
  1. Home Gamepad Boot: {"bodyClass":true,"focusedTag":"A#.skip-link gamepad-focused","outlineStyle":"2px solid"}
  4. Localized /es B-button on Home: {"beforeEsB":"/es/","afterEsB":{"path":"/es","navsFiredOnHome":1}}
  ```
- **Root Cause:** `_getFocusableEntries()` (`L297`) matches `a.skip-link` first in DOM order, placing `.gamepad-focused` on an off-screen element until the user presses D-Pad. On localized homepages (`/es/`, `/ar/`, etc.), `handleBack()` (`L457`) checks `window.location.pathname !== '/'` instead of stripping the locale prefix, firing a full `navigateTo('/es')` reload when pressing `B` at the root. Additionally, `_onGamepadDisconnected` (`L96-101`) never clears `lastButtonState` or `_heldDirection` if another pad remains connected.

---

### `DEF-38-04` [P1 High] — `NextGameDrawer` & `ShareCardModal` Trap Couch Gamepad Users
- **Location:** `portal/pages/GamePlayer.js:1273-1300, 1427-1463, 2575-2590`
- **Empirical Evidence (`audit_domain38.mjs` Test 7):**
  ```text
  7. NEXORA_GAME_OVER with Gamepad connected: {"drawerOpen":true,"focusedId":null}
  ```
- **Root Cause:** When `NEXORA_GAME_OVER` opens `#nexora-next-game-drawer`, `GamePlayer` does not automatically activate Couch HUD or focus `#drawer-play-now-btn` / `#drawer-cancel-btn` when a gamepad is connected. Similarly, activating `#ctrl-share-btn` (`L1286`) opens `#share-card-modal`, but `_getCouchHudTargets()` (`L1275-1288`) does not scope to open `[role="dialog"][aria-modal="true"]` buttons and pressing `B` exits Couch HUD instead of closing the modal. Also `_navigateCouchHud` (`L1434`) uses a flat `180ms` step instead of two-stage typematic repeat (`380ms` → `95ms`).

---

### `DEF-38-05` [P1 High] — `Start+Back` Chord Races `NexoraSDK.setPause()` & Missing `P0` `Enter`/`btnX`/`btnY` Bindings
- **Location:** `games/shared/nexora-sdk.js:3749-3752, 3782-3799`
- **Root Cause:** `_handleGamepadInput` toggles `this.setPause(!this.isPaused)` immediately on `gp.pause` (`buttons[9]`, `L3750`), racing with `GamePlayer.js:1400` when the user presses `Start+Back` (`buttons[8] && buttons[9]`) to open Couch HUD. Furthermore, `_synthesizeIndexedGamepadKeys` (`L3782-3799`) provides no `btnX`/`btnY` key synthesis and maps `P0` `action` strictly to `Space` (missing `Enter` fallback for menu buttons).

---

### `DEF-38-06` [P0 Critical] — `synthwave-tennis` Zero 2P Split-Touchscreen Support (All Touches Hijack Player 1)
- **Location:** `games/active/synthwave-tennis/index.html:749-770`
- **Empirical Evidence (`audit_domain38_extra.mjs` Test D):**
  ```text
  D. synthwave-tennis 2P right-side touch: {"before":{"p1x":0,"p2x":0},"after":{"p1x":252,"p2x":0}}
  ```
- **Root Cause:** `canvas` binds a single `pointerIsDown` boolean (`L750-759`) and `updatePointerPos()` (`L761-770`) unconditionally mutates `player1.x` regardless of `gameMode === '2p'` or touch coordinates. Player 2 has zero touchscreen controls on tablets/phones, and any touch in P2's half-court hijacks Player 1's paddle.

---

### `DEF-38-07` [P1 High] — `void-ping` Un-Isolated `window` `pointermove` & Missing `touch.identifier` Tracking
- **Location:** `games/active/void-ping/index.html:798-872`
- **Root Cause:**
  1. `window.addEventListener('pointermove', ...)` (`L798-807`) drives `p1.targetVy` (`clientX < W / 2`) and `p2.targetVy` (`clientX >= W / 2`) without checking `e.buttons` or `activePointers`.
  2. `activePointers` (`L816`) stores `pointerId -> side` on `pointerdown` (`L820`) and deletes on `pointerup` (`L841`), **but `handlePointerMove` (`L830-838`) never verifies `activePointers.get(e.pointerId) === side`**.
  3. The `touchstart`/`touchmove` fallback (`L856-866`) reads `e.targetTouches[0]` without tracking `touch.identifier`.

---

### `DEF-38-08` [P1 High] — `dual-circuit` Gamepad `A` (`Space`) Swaps Bots in 1P Mode & Un-Captured Touch Buttons
- **Location:** `games/active/dual-circuit/index.html:85, 793-805, 816-826`
- **Empirical Evidence (`audit_domain38.mjs` Test 9):**
  ```text
  9. dual-circuit 1P Gamepad A (Space) active1PBot: red -> blue
  ```
- **Root Cause:** `dual-circuit:795` swaps `active1PBot` on `Space` in 1P mode, colliding with `NexoraSDK`'s `P0` `btnA` → `Space` synthesis so pressing `A` swaps bots instead of jumping. Additionally, `bindTouchBtn` (`L816-826`) omits `setPointerCapture(e.pointerId)` / `pointerId` tracking (`pointerleave` prematurely cancels held movement), `#mobile-controls` (`L85`) uses `@media (pointer: coarse)` (hidden on hybrid touch devices), and `keys[e.key]` (`L794`) is case-sensitive.

---

### `DEF-38-09` [P1 High] — `neon-chess` Zero Keyboard / Dual-Gamepad Support & Couch Start/Mode-Switch Gaps (`DEF-38-10`)
- **Locations:** `games/active/neon-chess/index.html:1211`, `games/active/dual-circuit/index.html:238, 1236`, `games/active/void-ping/index.html:399, 978`, `games/active/grid-connect-4/index.html:1104-1157`
- **Empirical Evidence (`audit_domain38_extra.mjs` Test E):**
  - `neon-chess` binds only `canvas.addEventListener('pointerdown', handleBoardPointerDown)` (`L1211`), providing zero keyboard or gamepad cursor selection (`0` playable moves without a pointer).
  - Pressing Gamepad `A` (`Space`) fails to dismiss `#startBtn` start overlays on `dual-circuit` and `void-ping` (`gs: null / false`), and none of `synthwave-tennis`, `dual-circuit`, `void-ping`, or `grid-connect-4` provide a gamepad/keyboard toggle for `1P` vs `2P` mode (`#modeBtn`, `#btn-mode-2p`, `#mode-btn`).

---

## 5. Remediation Blueprint (Stage B — Awaiting `@coordinator` Clearance)

1. **`portal/pages/GamePlayer.js` (`DEF-38-01`, `DEF-38-02`, `DEF-38-04`)**:
   - Dynamically resolve `primaryGp` as the first non-null pad across `rawGamepads[0..3]` (and route up to 4 slots `0..3` in `pollGamepad` / `onGamepadDisconnected`), eliminating slot-1 lockouts.
   - Send `PORTAL_TO_GAME.PAUSE_GAME` in `_enterCouchHudMode()` and `PORTAL_TO_GAME.RESUME_GAME` in `_exitCouchHudMode()` (unless user already paused). Delay/suppress `btnB` forwarding only on Couch HUD entry or prefer `Start+Back` / `L1+R1` / `Guide` + pause-safe hold.
   - Auto-focus `#drawer-play-now-btn` in Couch HUD when `NEXORA_GAME_OVER` fires with an active gamepad; scope `_getCouchHudTargets()` to an open `[role="dialog"][aria-modal="true"]` when present and close it on `B`; add two-stage typematic timing (`380ms -> 95ms`) to `_navigateCouchHud`.
2. **`portal/components/GamepadNavigation.js` (`DEF-38-03`)**:
   - Exclude `.skip-link` from `_getFocusableEntries()` (or prioritize visible `.game-card-link` / `.nav-menu a` / `.btn-cyber-3d` on initial `ensureFocus()`).
   - In `handleBack()`, check `this.router?._decomposeLocalePath(window.location.pathname).cleanPath !== '/'` so pressing `B` on `/es/` or `/ar/` does not trigger redundant navigation; reset `lastButtonState` and `_heldDirection` on `_onGamepadDisconnected`.
3. **`games/shared/nexora-sdk.js` (`DEF-38-05`)**:
   - Ignore `gp.pause` (`buttons[9]`) toggle when `Back` (`buttons[8]`) is simultaneously held (`Start+Back` Couch HUD chord). Map `btnX`/`btnY` cleanly for `P0`/`P1` and avoid duplicate `Space` hijacks.
4. **Local 2-Player Games (`DEF-38-06` – `DEF-38-09`)**:
   - **`synthwave-tennis`**: Implement true `pointerId`-isolated split-screen touch zones in `2p` mode (bottom half `clientY >= rect.height / 2` → `player1.x`; top half `clientY < rect.height / 2` → `player2.x`) plus visible 2P court divider hint on touch devices.
   - **`void-ping`**: Gate `window pointermove` on `e.pointerType === 'mouse'` with `activeMatch` + non-touch or `activePointers` ownership, verify `activePointers.get(e.pointerId) === side` in `handlePointerMove`, and track per-side `touch.identifier` in `touchstart`/`touchmove`/`touchend`.
   - **`dual-circuit`**: Bind bot swap in 1P mode to `Tab`/`KeyQ`/`btnX` (instead of `Space`) so Gamepad `P0` `A` (`Space`) jumps cleanly alongside `W`; add `setPointerCapture(e.pointerId)` + `pointerId` tracking to `bindTouchBtn`, normalize `keys[e.key.toLowerCase()]`, allow `Space`/`Enter` to start `#startBtn`, and add `M` / gamepad `Y` `2P` toggle.
   - **`neon-chess`**: Add keyboard + dual-gamepad cursor navigation (`WASD`+`Space` for White / `P0`, `Arrows`+`Enter` for Black / `P1`, or shared cursor in `1P vs AI`) with visible highlighted selection square.
   - **`grid-connect-4`, `void-ping`, `synthwave-tennis`**: Add `Space`/`Enter` start/rematch support where missing and `M` / `Tab` mode-cycle support on start screen for 10-foot `2P` selection.
5. **Automated Regression Suite (`tests/test-domain38-gamepad-2p.js`)**:
   - Playwright Chromium verification covering Slot 1 Couch HUD entry/pause/exit, `/es/` `B` no-op, `.skip-link` exclusion, `NextGameDrawer` gamepad focus, `synthwave-tennis` simultaneous 2-finger `pointerId` isolation, `void-ping` `touch.identifier` isolation, `dual-circuit` `A` jump without bot-swap, and `neon-chess` keyboard/gamepad move execution.

---

## 6. Remediation & Verification Log (Stage B)

### Applied Changes (Strictly Disjoint File Ownership)
1. **`portal/components/GamepadNavigation.js` (`DEF-38-03`)**:
   - Excluded `.skip-link` in `_getFocusableEntries()` so Home boot focuses the first visible interactive element.
   - Normalized `handleBack()` via `_decomposeLocalePath` / locale-prefix stripping so pressing `B` on localized homepages (`/es/`, `/ar/`, etc.) does not fire redundant route reloads.
   - Reset `this._heldDirection = null`, `this._hasRepeated = false`, and `this.lastButtonState = {}` inside `_onGamepadDisconnected()`.
2. **`portal/pages/GamePlayer.js` (`DEF-38-01`, `DEF-38-02`, `DEF-38-04`, plus `#44` `DEF-39-07` & `#48` `DEF-40-04` hooks)**:
   - Added `_getFirstActiveGamepad(rawGamepads)` scanning slots `0..3` for Couch HUD triggers (`L1+R1`, `Guide`, `Start+Back`, `Hold B >= 650ms`) and extended slot polling/disconnect handling across slots `0..3`.
   - Updated `_enterCouchHudMode()` to post `PORTAL_TO_GAME.PAUSE_GAME` and `_exitCouchHudMode()` to post `PORTAL_TO_GAME.RESUME_GAME`, and suppressed `btnB` forwarding into the game once `B` is held `>= 150ms` toward the `650ms` Couch HUD threshold.
   - Auto-activated Couch HUD and focused `#drawer-play-now-btn` on `NEXORA_GAME_OVER` when a controller is connected; scoped `_getCouchHudTargets()` and `B` dismissal to `#share-card-modal` when open; added two-stage typematic repeat (`380ms` initial / `95ms` repeat) to `_navigateCouchHud()`.
   - Consolidated `RecommendationEngine.getRelatedGames(this.game, GAMES_DATABASE, 10)` into a single render pass (`DEF-39-07`) and deduplicated `sideRailGames` against `relatedGames` (`DEF-40-04`).
3. **`games/shared/nexora-sdk.js` (`DEF-38-05`)**:
   - Guarded `gp.pause` (`buttons[9]`) toggle against `gp.select` / `gp.chordHud` (`Start+Back` chord).
   - Added `btnX` (`KeyE`/`KeyU`) and `btnY` (`KeyM`/`KeyI`) key synthesis for `P0`/`P1`, plus automatic `P0` `Enter` menu fallback when `!this._isGameplayRunning`.
4. **Local 2-Player Games (`DEF-38-06` – `DEF-38-10`)**:
   - **`games/active/synthwave-tennis/index.html` (`DEF-38-06`, `DEF-38-10`)**: Implemented `pointerId`- and `touch.identifier`-isolated 2P split-court touch controls (`resolveCourtSide` routes P2 court touches to `player2.x` without affecting `player1.x`) and `KeyM` / Gamepad `Y` `2P` mode toggle on the start screen.
   - **`games/active/void-ping/index.html` (`DEF-38-07`, `DEF-38-10`)**: Scoped `onWindowPointerMove` to desktop mouse when `activePointers.size === 0` and removed it on `NEXORA_DESTROY_GAME`; enforced `activePointers.get(e.pointerId) === side` and per-side `touch.identifier` tracking (`activeTouchIds`); added `Space`/`Enter` start and `KeyM` `2P DESK-MATE` toggle.
   - **`games/active/dual-circuit/index.html` (`DEF-38-08`, `DEF-38-10`)**: Moved 1P bot swap off `Space` to `Tab`/`E`/`Q`/`Shift` so Gamepad `P0` `A` (`Space`) starts modals and jumps cleanly (and `P1` `Enter` jumps for Blue Bot in 2P); added `KeyM` 2P toggle, lowercase key normalization, and `setPointerCapture(e.pointerId)` + `activeIds` tracking in `bindTouchBtn()`.
   - **`games/active/neon-chess/index.html` (`DEF-38-09`, `DEF-38-10`)**: Added visual board cursors (`cursorSquare`, `p2CursorSquare`) and keyboard/dual-gamepad navigation (`WASD`+`Space` for White/`P0`, `Arrows`/`IJKL`+`Enter` for Black/`P1`, `KeyM` `2P Local` toggle).
5. **Automated Verification Suite (`tests/test-domain38-gamepad-2p.js`)**:
   - Created real Playwright Chromium verification suite (`127.0.0.1:0`) testing `DEF-38-01`–`DEF-38-10`.

### Post-Edit Observed Verification Results (All Exit Code `0`)
- `node --check portal/components/GamepadNavigation.js`: passed (`0`)
- `node --check portal/pages/GamePlayer.js`: passed (`0`)
- `node --check games/shared/nexora-sdk.js`: passed (`0`)
- `node scripts/test-domain27-gamepad-touch.js`: **`17 / 17` passed**
- `node tests/test-domain38-gamepad-2p.js`: **`5 / 5` Playwright suites passed** (Home `.skip-link` skip & `/es/` `B` no-op; Slot-1-only Couch HUD `NEXORA_PAUSE_GAME`/`NEXORA_RESUME_GAME` & `NextGameDrawer` `#drawer-play-now-btn` auto-focus; `synthwave-tennis` 2P split-touch isolation + `KeyM` toggle; `dual-circuit` Gamepad `A` start & jump without 1P bot-swap; `void-ping` `KeyM`/`Space` 2P start & `neon-chess` 2P keyboard/gamepad `e2->e4` move)
- `node scripts/test-games-qa.js`: **`601 / 601` passed** (`0` failures)
