# Domain 30: Sandboxed Frame-0 State Hydration, Mute Synchronization, Resume Clock Clamping & Mobile HUD Ergonomics — Comprehensive Technical Critique

> **Standard Benchmark**: Poki.com Instant-Boot Sandbox Architecture, W3C HTML Living Standard § 4.8.5 (Iframe `sandbox`), W3C Performance Timeline / `requestAnimationFrame`, Web Audio API Autoplay & Mute Discipline, `GEMINI.md` Rules 1, 2, 3, 5, 6, 9, 10, & 11.  
> **Target Subsystems**: `portal/pages/GamePlayer.js`, `portal/styles/main.css`, `games/shared/nexora-sdk.js`, `portal/utils/storageEngine.js`, and `tests/test-domain30-hydration-mute.js`.  
> **Status**: STAGE A CRITIQUE & REMEDIATION BLUEPRINT  
> **Author**: Principal Systems Architect & Browser Sandbox Specialist

---

## 1. Executive Summary & Assessment Scorecard

### 1.1 Executive Overview

NexoraPlay enforces strict iframe isolation (`sandbox="allow-scripts allow-pointer-lock"` in `portal/pages/GamePlayer.js:430`) so games execute under an opaque `origin="null"`. While this prevents cross-origin privilege escalation, forensic inspection of the portal-to-iframe boot contract, `NexoraSDKClient` lifecycle, and mobile player HUD reveals four concrete runtime defects that degrade Frame-0 reliability, audio discipline, pause/resume simulation stability, and mobile visual clarity:

1. **Frame-0 Sandboxed Storage Cold-Start Race (`DEF-30-01`)**: `GamePlayerView._getIframeSrc()` (`portal/pages/GamePlayer.js:144-149`) only passes `seed`, `origin`, and `nonce` query parameters. Because sandboxed iframes cannot access `window.localStorage` (`SecurityError` caught in `NexoraStorageEngine._probeLocalStorage()` at `games/shared/nexora-sdk.js:2455-2483`), games boot on Frame 0 with an empty `memStore`/`map` (`_isHydrated === false`) until the asynchronous `NEXORA_LOAD_STATE` → `StorageVault.loadGameState()` → `NEXORA_STATE_LOADED` `postMessage` roundtrip completes (`GamePlayer.js:2586-2622`). Any game reading or initializing coins, upgrades, or high scores on Frame 0 risks clobbering saved progress with `0`. Additionally, `NexoraStorageEngine._prePopulateInitialPayload()` (`games/shared/nexora-sdk.js:2510`) unconditionally calls `decodeURIComponent()` on an already-decoded `URLSearchParams.get()` value, and `NexoraStorageEngine.hydrate()` (`games/shared/nexora-sdk.js:2677-2684`) dispatches `'nexora:state:hydrated'` rather than `'nexora:state_hydrated'` with `{ detail: { state } }`.
2. **Frame-0 Audio Mute Desynchronization (`DEF-30-02`)**: `GamePlayerView._getIframeSrc()` (`portal/pages/GamePlayer.js:144-149`) omits `&muted=1` even when `localStorage.getItem('nexora_game_muted') === 'true'` (`GamePlayer.js:680`). Mute state is only delivered asynchronously after the iframe `load` event (`GamePlayer.js:711-715`), while `NexoraSDKClient` (`games/shared/nexora-sdk.js:2844`) hardcodes `this.isMuted = false` and instantiates `NativeAudioEngine` (`games/shared/nexora-sdk.js:268, 2914`) unmuted. Any Frame-0 audio cue or BGM boot leaks sound before the `postMessage` toggle arrives.
3. **Unclamped Resume RAF Delta & Missing `nexora:resume` Event (`DEF-30-03`)**: While `NexoraSDKClient._getVirtualTimestamp()` (`games/shared/nexora-sdk.js:3251-3258`) and `setPause()` (`games/shared/nexora-sdk.js:4395-4426`) subtract `this.totalPausedDuration` from RAF timestamps, `_hookRequestAnimationFrame()` (`games/shared/nexora-sdk.js:3260-3320`) and `_flushSingleFlightRafResume()` (`games/shared/nexora-sdk.js:3373-3397`) never clamp the first post-resume RAF frame delta against the last pre-pause virtual timestamp (`<= 16.67` ms). Furthermore, `setPause(false)` does not dispatch a `window` `CustomEvent('nexora:resume', { detail: { pausedDurationMs } })`, leaving games that compute `dt` via `performance.now()` exposed to multi-second delta spikes upon resume.
4. **Mobile `390x844` Fullscreen Pill Occluding Start Modal (`DEF-30-04`)**: Confirmed visually in `visual-audit-results/12-mobile-responsive-gameplayer.png`, the mobile fullscreen prompt button (`id="mobile-fs-prompt"`, `class="fullscreen-prompt"` in `portal/pages/GamePlayer.js:405-410`, tracked as `#tap-fs-pill` in visual triage) uses desktop-sized top-left positioning (`top: 12px; left: 12px; padding: 8px 14px; font-size: 0.72rem;` in `portal/styles/main.css:2643-2664`). Inside the compact `356x199` mobile `16:9` iframe frame, it directly overlaps the top-left border and controls of centered in-game start modals.

---

### 1.2 Assessment Scorecard

| Evaluation Dimension | Current Score (1–10) | Poki.com Benchmark | Industry Gold Standard | Forensic Rationale |
| :--- | :---: | :---: | :---: | :--- |
| **1. Frame-0 Sandboxed Storage Hydration** | **4.5 / 10** | 9.5 / 10 | 9.9 / 10 | `_prePopulateInitialPayload()` exists in SDK, but `GamePlayer._getIframeSrc()` omits `&initialState=`, forcing async post-load `postMessage` hydration and risking Frame-0 overwrite. |
| **2. Frame-0 Mute Synchronization** | **4.0 / 10** | 9.8 / 10 | 10.0 / 10 | `localStorage('nexora_game_muted')` is only sent on `iframe.onload`; `NexoraSDKClient` hardcodes `this.isMuted = false` at boot without checking `?muted=1`. |
| **3. Pause / Resume Clock Continuity** | **5.5 / 10** | 9.5 / 10 | 9.9 / 10 | `totalPausedDuration` offsets RAF timestamps, but first post-resume frame delta is unclamped and no `nexora:resume` event is emitted for `performance.now()` loops. |
| **4. Mobile Viewport HUD Ergonomics** | **4.0 / 10** | 9.6 / 10 | 9.8 / 10 | `#mobile-fs-prompt` / `.fullscreen-prompt` at `top: 12px; left: 12px` overlaps start modals on `390x844` (`356x199` stage) in `12-mobile-responsive-gameplayer.png`. |
| **OVERALL COMPOSITE SCORE** | **4.50 / 10** | **9.60 / 10** | **9.90 / 10** | **HIGH-PRIORITY REMEDIATION REQUIRED.** All four defects are deterministic, isolated to portal/SDK boot & CSS layers, and cleanly testable without mocks. |

---

## 2. Architecture & Dataflow Comparison

```mermaid
flowchart TD
    subgraph Current ["Current Broken Boot & Resume Pipeline"]
        C1["GamePlayer._getIframeSrc()"] -->|"Only ?seed=...&origin=...&nonce=..."| C2["Sandboxed Iframe (origin='null')"]
        C2 -->|"localStorage throws SecurityError"| C3["NexoraStorageEngine: empty memStore, _isHydrated=false"]
        C2 -->|"No ?muted=1 param"| C4["NexoraSDKClient: isMuted=false (Frame-0 Audio Leak)"]
        C3 -->|"Frame 0 runs before onload postMessage"| C5["Risk: Save overwritten with 0"]
        C6["setPause(false)"] -->|"No first-frame clamp & no nexora:resume"| C7["Delta spike on resume in RAF / performance.now()"]
        C8["390x844 Mobile Viewport"] -->|"top:12px left:12px (.fullscreen-prompt)"| C9["Pill overlaps game start modal"]
    end

    subgraph Remediated ["Remediated Frame-0 Deterministic Pipeline"]
        R1["GamePlayer._getIframeSrc()"] -->|"Reads nexora_savestate_<id> (<=8192B unwrapped) + nexora_game_muted"| R2["Iframe URL: ?seed=...&origin=...&nonce=...&muted=1&initialState=..."]
        R2 -->|"Frame 0 Sync Parse"| R3["NexoraSDKClient: isMuted=true + audio.setMute(true)"]
        R2 -->|"Frame 0 Sync Hydrate"| R4["NexoraStorageEngine: memStore/map populated immediately"]
        R4 -->|"hydrate() completes"| R5["window.dispatchEvent('nexora:state_hydrated', { detail: { state } })"]
        R6["setPause(false)"] -->|"Clamp first resume RAF step <= 16.67ms"| R7["window.dispatchEvent('nexora:resume', { detail: { pausedDurationMs } })"]
        R8["390x844 Mobile (@media max-width: 768px)"] -->|"top:6px right:6px compact pill"| R9["Start modal title & buttons 100% unobstructed"]
    end
```

---

## 3. Forensic Defect Inventory

### 3.1 DEF-30-01: Omitted `&initialState=` in `_getIframeSrc()` Causes Frame-0 Sandboxed Storage Race
- **Locations**:
  - `portal/pages/GamePlayer.js:144-149` (`_getIframeSrc()`)
  - `portal/pages/GamePlayer.js:430` (`sandbox="allow-scripts allow-pointer-lock"`)
  - `portal/pages/GamePlayer.js:2586-2622` (async `NEXORA_LOAD_STATE` handler)
  - `portal/utils/storageEngine.js:216-238` (`saveGameState` envelope `{ state, updatedAt, version }` mirrored to `localStorage` key `nexora_savestate_${gameId}`)
  - `games/shared/nexora-sdk.js:2455-2483` (`_probeLocalStorage`), `2485-2531` (`_prePopulateInitialPayload`), `2651-2685` (`hydrate`)
- **Forensic Analysis**:
  - `GamePlayerView._getIframeSrc()` returns `${this.game.src}${sep}seed=${encodeURIComponent(this.currentSessionSeed)}&origin=${origin}&nonce=${this.sessionNonce}` without reading `localStorage.getItem('nexora_savestate_' + this.game.id)`.
  - Inside the `origin="null"` iframe, `_probeLocalStorage()` fails with `SecurityError`, so `memStore` and `map` are empty on Frame 0 unless `?initialState=` is present in `window.location.search`.
  - Additionally, `_prePopulateInitialPayload()` at `games/shared/nexora-sdk.js:2510` executes `JSON.parse(decodeURIComponent(rawState))` after `URLSearchParams.get('initialState')` has already decoded percent-escapes once—a latent `URIError` hazard whenever saved JSON contains literal `%` characters.
  - Finally, `NexoraStorageEngine.hydrate()` (`games/shared/nexora-sdk.js:2680-2681`) dispatches `'nexora:state:hydrated'` with `detail: clonedState` rather than `'nexora:state_hydrated'` with `detail: { state: clonedState }`.

### 3.2 DEF-30-02: Missing `&muted=1` Query Param & Constructor Default Cause Frame-0 Audio Leaks
- **Locations**:
  - `portal/pages/GamePlayer.js:144-149` (`_getIframeSrc()`)
  - `portal/pages/GamePlayer.js:680` (`this.isMuted = localStorage.getItem('nexora_game_muted') === 'true'`)
  - `portal/pages/GamePlayer.js:711-715` (deferred `MUTE_TOGGLE` inside `iframeLoadHandler`)
  - `games/shared/nexora-sdk.js:2844` (`this.isMuted = false;`)
  - `games/shared/nexora-sdk.js:2914-2916` (`this.audio = global.NexoraAudio || new NativeAudioEngine();`)
- **Forensic Analysis**:
  - Even when the user has globally muted games (`nexora_game_muted === 'true'`), `_getIframeSrc()` never passes `&muted=1`.
  - `NexoraSDKClient` hardcodes `this.isMuted = false` at line `2844`, and `NativeAudioEngine` initializes `this.isMuted = false` at line `268`. Until `iframeLoadHandler` fires and delivers `PORTAL_TO_GAME.MUTE_TOGGLE` via `postMessage`, the game frame believes audio is unmuted (`GEMINI.md` Rule 6 hazard).

### 3.3 DEF-30-03: Unclamped First-Frame Virtual Timestamp on Resume & Missing `nexora:resume` Event
- **Locations**:
  - `games/shared/nexora-sdk.js:3251-3258` (`_getVirtualTimestamp(nativeTs)`)
  - `games/shared/nexora-sdk.js:3260-3320` (`_hookRequestAnimationFrame()`)
  - `games/shared/nexora-sdk.js:3373-3397` (`_flushSingleFlightRafResume()`)
  - `games/shared/nexora-sdk.js:4395-4426` (`setPause(paused)`)
- **Forensic Analysis**:
  - `setPause(true)` records `this.pauseStartTimestamp = performance.now()` (`line 4401`), and `setPause(false)` adds `now - this.pauseStartTimestamp` to `this.totalPausedDuration` (`line 4411`).
  - However, any elapsed time between the last delivered pre-pause RAF frame and `pauseStartTimestamp`, or between `setPause(false)` and the actual `nativeTs` passed into `_flushSingleFlightRafResume()` / next `wrappedRaf` callback, is not clamped. Nor is a backward timestamp jump prevented if `nativeTs - totalPausedDuration < lastVirtualTs`.
  - Furthermore, games using `performance.now()` directly for `dt` receive no `window` `nexora:resume` event with `{ pausedDurationMs }` to rebase their frame delta clock.

### 3.4 DEF-30-04: Mobile `390x844` Fullscreen Pill Overlaps Start Modal Top-Left
- **Locations**:
  - `portal/pages/GamePlayer.js:405-410` (`#mobile-fs-prompt` / `.fullscreen-prompt`, text `"TAP FOR FULLSCREEN"` / `"TAP TO EXPAND"`)
  - `portal/styles/main.css:2643-2674` (`.fullscreen-prompt` base rules)
  - `portal/styles/main.css:2937-2968` (`@media (max-width: 768px)` block)
  - `visual-audit-results/12-mobile-responsive-gameplayer.png` (`390x844` mobile screenshot)
- **Forensic Analysis**:
  - `.fullscreen-prompt` (`main.css:2643-2664`) uses `top: 12px; left: 12px; padding: 8px 14px; font-size: 0.72rem;` with no mobile breakpoint override.
  - On `390x844` mobile, the `16:9` `.iframe-container` shrinks to `356x199` px, causing the large top-left pill to intrude over the top-left of the centered start modal (observed over `AERO FLUTTER` in `12-mobile-responsive-gameplayer.png`).

---

## 4. Remediation Blueprints

1. **Blueprint 1 (`portal/pages/GamePlayer.js:_getIframeSrc()`)**:
   - Safely read `localStorage.getItem('nexora_savestate_' + this.game.id)` inside `try/catch`; parse JSON, unwrap `.state` if it is a `{ state, updatedAt, version }` envelope (`parsed && typeof parsed === 'object' && 'state' in parsed ? parsed.state : parsed`), re-serialize via `JSON.stringify`, and append `&initialState=${encodeURIComponent(json)}` ONLY when non-null/valid and `json.length <= 8192`.
   - Safely read `const isMuted = localStorage.getItem('nexora_game_muted') === 'true'` and append `&muted=${isMuted ? '1' : '0'}`.
2. **Blueprint 2 (`games/shared/nexora-sdk.js`)**:
   - In `NexoraSDKClient` constructor (before audio/UI init), parse `URLSearchParams(window.location.search)` for `muted=1` or `muted=true` and set `this.isMuted = true`; immediately synchronize `this.audio` mute state (`setMute(true)` / `isMuted = true`) once `this.audio` is linked so Frame-0 audio never leaks.
   - In `NexoraStorageEngine._prePopulateInitialPayload()`, parse `rawState` safely without crashing on literal `%` (try `JSON.parse(rawState)` first, fallback to `JSON.parse(decodeURIComponent(rawState))`).
   - In `NexoraStorageEngine.hydrate()`, dispatch `window.dispatchEvent(new CustomEvent('nexora:state_hydrated', { detail: { state: clonedState } }))` (guarded for non-DOM environments).
   - Track `this._lastVirtualTimestamp` and `this._clampNextResumeRafDelta` across pause/resume in `_hookRequestAnimationFrame()` / `_flushSingleFlightRafResume()` / `setPause(false)`: when resuming, clamp the first post-resume RAF virtual timestamp step so `0 <= virtualTs - lastVirtualTs <= 16.67` ms (adjusting `this.totalPausedDuration` on that first resumed tick so subsequent frames advance smoothly without a jump), AND dispatch `window.dispatchEvent(new CustomEvent('nexora:resume', { detail: { pausedDurationMs } }))` (guarded for non-DOM environments).
3. **Blueprint 3 (`portal/styles/main.css`)**:
   - Under `@media (max-width: 768px)` (covering `<= 768px` and `<= 600px` mobile viewports), relocate `.fullscreen-prompt, #mobile-fs-prompt, #tap-fs-pill` to compact top-right placement (`top: 6px; right: 6px; left: auto; inset-inline-start: auto; inset-inline-end: 6px; padding: 3px 8px; font-size: 0.62rem; opacity: 0.82;`).
4. **Blueprint 4 (`tests/test-domain30-hydration-mute.js`)**:
   - Execute real `GamePlayerView` and `NexoraSDKClient` code inside Node/VM/DOM checks (zero inline self-testing mocks) covering Frame-0 `?initialState=` hydration (including `8192`-byte boundary and envelope unwrapping), `?muted=1` immediate mute without waiting for `postMessage`, `nexora:state_hydrated` event dispatch, and `nexora:resume` + `<= 16.67` ms first-frame delta clamp across pause/resume.

---

## Remediation & Verification Log

### Changed Files & Symbols
1. **`portal/pages/GamePlayer.js`**
   - `GamePlayerView._getIframeSrc()`: Safely reads `localStorage.getItem('nexora_savestate_' + this.game.id)`, parses JSON, unwraps `.state` when stored in a `{ state, updatedAt, version }` envelope, re-serializes, and appends `&initialState=${encodeURIComponent(json)}` only when valid and `json.length <= 8192`. Reads `localStorage.getItem('nexora_game_muted') === 'true'` and appends `&muted=${isMuted ? '1' : '0'}`.
2. **`games/shared/nexora-sdk.js`**
   - `NexoraSDKClient.constructor` & `NexoraSDKClient._detectInitialMute()`: Parses `URLSearchParams(window.location.search)` for `muted=1` or `muted=true` before audio/UI initialization, sets `this.isMuted = true` on Frame 0, and syncs `this.audio` mute state (`setMute(true)` / `isMuted = true`).
   - `NexoraStorageEngine._prePopulateInitialPayload()`: Parses `?initialState=`/`?state=` via `JSON.parse(rawState)` with `decodeURIComponent` fallback so literal `%` values in saved strings never throw `URIError`.
   - `NexoraStorageEngine.hydrate()`: Dispatches `window.dispatchEvent(new CustomEvent('nexora:state_hydrated', { detail: { state: clonedState } }))` (guarded for non-DOM environments).
   - `NexoraSDKClient._deliverVirtualTimestamp()`, `_hookRequestAnimationFrame()`, `_flushSingleFlightRafResume()`, & `setPause(paused)`: Clamps the first resumed RAF virtual timestamp delta to `0 <= delta <= 16.67` ms from `_lastVirtualTimestamp` (rebasing `this.totalPausedDuration` so subsequent frames stay smooth) and dispatches `window.dispatchEvent(new CustomEvent('nexora:resume', { detail: { pausedDurationMs } }))` on `setPause(false)` (guarded for non-DOM environments).
3. **`portal/styles/main.css`**
   - `@media (max-width: 768px)` (`.fullscreen-prompt, #mobile-fs-prompt, #tap-fs-pill`): Relocates the mobile fullscreen pill to compact top-right (`top: 6px; right: 6px; left: auto; inset-inline-start: auto; inset-inline-end: 6px; padding: 3px 8px; font-size: 0.62rem; opacity: 0.82; animation: none;`), preventing `depthPulse` from overriding opacity and clearing the start modal title.
4. **`tests/test-domain30-hydration-mute.js`**
   - Created real Node ESM + VM + Chromium Playwright verification suite covering Frame-0 `?initialState=`, `?muted=1`/`?muted=true`/`?muted=0`, `nexora:state_hydrated`, `nexora:resume` + `<= 16.67` ms first-frame RAF clamp, and `390x844` mobile `#mobile-fs-prompt` clearance + sandboxed `origin="null"` Frame-0 hydration/mute.

### Observed Verification Outputs (All Run After Final Edit)
- `node --check portal/pages/GamePlayer.js`: exit code `0`.
- `node --check games/shared/nexora-sdk.js`: exit code `0`.
- `node tests/test-domain30-hydration-mute.js`: `5 / 5 checks` passed (`🎉 DOMAIN 30 VERIFICATION PASSED (5 / 5 checks)`), exit code `0`.
- `node scripts/test-codebase.js`: `TOTAL SUITE CHECKS COMPLETED: 1117`, `SUCCESSFUL CHECKS: 1117`, `DETECTED BUGS / FAILURES: 0`, exit code `0`.
- `node scripts/test-e2e.js`: `Total Test Checks Run : 295`, `Total Passed : 295`, `Total Failed : 0`, exit code `0`.
- `node scripts/test-adversarial-challenger.js`: `Total Checks Run : 102`, `Total Passed : 102`, `Total Failed : 0`, exit code `0`.
- Mobile `390x844` screenshot capture (`http://127.0.0.1:<port>/game/quantum-flapper`) visually inspected via `read_file`: `#mobile-fs-prompt` (`TAP FOR FULLSCREEN`) renders cleanly in the top-right corner with zero overlap on `AERO FLUTTER` start modal controls.

