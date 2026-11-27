# Domain 32: Seeded PRNG Determinism, Pause/Resume Clock Rebasing & Delta Clamping — Batch B Audit

> **Standard Benchmark**: Poki.com Deterministic Challenge Runtime, Glenn Fiedler Timestep Clamping (`0 <= dt <= 0.05`s), `NexoraSDK` Mulberry32 PRNG Isolation (`cosmeticRandom()` vs `Math.random()`), `GEMINI.md` Rules 1, 2, 4, 6, 9, & 11.  
> **Scope (25 Batch B Titles)**: `hex-stack`, `laser-path`, `neon-chess`, `neon-drift-3d`, `neon-drops`, `neon-fusion`, `neon-grid-runner`, `neon-moto`, `neon-pulse`, `neon-racer`, `neon-strike-force`, `orbit-dash`, `pixel-gridiron`, `plasma-assault`, `rhythm-tap`, `shadow-tag`, `shatter-crush`, `singularity-io`, `stickman-rope`, `synthwave-tennis`, `territory-io`, `tower-defense-neon`, `void-ping`, `water-sort`, `word-block`.  
> **Status**: STAGE A FORENSIC AUDIT COMPLETE (Pre-Remediation)

---

## 1. Executive Summary & Assessment Scorecard

### 1.1 Executive Summary
In `games/shared/nexora-sdk.js` (`lines 2890-2901`, `3183-3207`), `NexoraSDKClient` seeds a deterministic `Mulberry32` PRNG from `?seed=` (or `${gameId}-${today}`), overrides `Math.random = () => this._prng()`, and exposes `NexoraSDK.cosmeticRandom()` (backed by `_nativeRandom`) alongside `NexoraSDK.resetSeed()`, `NexoraSDK.getSeed()`, `NexoraSDK.random()`, and `NexoraSDK.onChallenge(fn)`. Furthermore, `NexoraSDK._hookRequestAnimationFrame()` (`lines 3251-3296`) passes a virtual timestamp (`nativeTs - totalPausedDuration`) to `requestAnimationFrame` callbacks while `setPause(false)` (`lines 4395-4426`) is responsible for resuming RAF loops cleanly.

Forensic inspection of all **25 Batch B active games** on disk reveals **three systemic architectural defects** that break seeded challenge parity (60Hz vs 120Hz), pause/resume clock continuity, and frame-spike resilience:

1. **Zero Cosmetic PRNG Isolation (`0 / 25` games call `NexoraSDK.cosmeticRandom()`)**:
   - Every single Batch B game calls `Math.random()` (which routes into the seeded `Mulberry32` gameplay stream) inside purely cosmetic systems: particle bursts, per-frame screen shake (`shakeX`, `shakeY`), WebAudio noise buffers, idle starfields/skylines, exhaust flame jitter (`neon-drift-3d:2172`), lightning arc midpoints (`tower-defense-neon:1976-1977`), and liquid pour Bezier wobble (`water-sort:1137`).
   - Because per-frame cosmetic calls like screen shake, nitro flames, or engine/hack/thrust SFX fire **twice as often at 120Hz ProMotion as at 60Hz**, the shared `Mulberry32` state diverges immediately during gameplay, destroying deterministic spawns, powerup drops, tile refills, and AI behavior for identical `?seed=...` URLs.
2. **Inconsistent Delta Clamping (`11 / 25` games clamp to `0.1s`, `4 / 25` pass raw `dt` from loop entry) & Missing Pause/Resume Rebase (`25 / 25` games)**:
   - **11 games** (`hex-stack`, `laser-path`, `neon-chess`, `neon-drift-3d`, `neon-drops`, `neon-strike-force`, `plasma-assault`, `singularity-io`, `territory-io`, `tower-defense-neon`, `word-block`) clamp `dt` to `0.1` seconds (`100 ms`) instead of the `0.05`s (`50 ms`) ceiling, permitting 2x tunneling/overshoot steps on tab-switch or frame hitches.
   - **24 / 25 games** omit a `Math.max(0, ...)` lower-bound clamp on `(now - lastTime) / 1000`. Because `NexoraSDK._hookRequestAnimationFrame()` passes `virtualTs = nativeTs - totalPausedDuration` into RAF callbacks while game `lastTime` resets (`resumeGame`, `startGame`, `contextrestored`) assign raw `performance.now()` (`nativeTs`), any pause duration `> 0` makes `virtualTs - lastTime < 0`, injecting **negative `dt`** into physics and timers!
   - **25 / 25 games** lack `visibilitychange` + `nexora:resume` timestamp rebasing for `lastTime`, and wall-clock run timers (`neon-racer:999-1001,1257-1258`, `shadow-tag:763,896,1216`, `word-block:1024` `setInterval`) continue advancing during pause!
3. **Missing Challenge Seed Reset Hooks (`25 / 25` games)**:
   - `0 / 25` games call `NexoraSDK.resetSeed()` when starting or restarting a seeded challenge (`?seed=...` or `NexoraSDK.onChallenge`), allowing pre-start idle/attract RNG consumption or prior-run state to shift initial puzzle layouts (`water-sort`, `word-block`, `hex-stack`, `shatter-crush`, `neon-drops`, `neon-fusion`) and wave spawns (`neon-drift-3d`, `neon-grid-runner`, `neon-strike-force`, `plasma-assault`, `tower-defense-neon`).

---

### 1.2 Assessment Scorecard (Batch B Pre-Remediation)

| Dimension | Batch B Reality | Target Standard | Key Forensic Evidence |
| :--- | :---: | :---: | :--- |
| **Cosmetic vs. Gameplay PRNG Separation** | **0 / 25 (0%)** | **25 / 25 (100%)** | `0` calls to `NexoraSDK.cosmeticRandom()` across all 25 games; shake/particles/SFX pollute `Math.random()`. |
| **Strict `0 <= dt <= 0.05`s Loop Clamping** | **0 / 25 (0%)** | **25 / 25 (100%)** | 11 games clamp at `0.1`s; 24 games lack `>= 0` floor; 4 games compute raw `(now - lastTime)/1000` at loop top. |
| **Pause/Resume (`visibilitychange` & `nexora:resume`) Rebase** | **0 / 25 (0%)** | **25 / 25 (100%)** | `lastTime` uses raw `performance.now()` vs RAF `virtualTs`; `neon-racer`, `shadow-tag`, `word-block` timers drift across pause. |
| **Seeded Challenge Start / Replay Reset** | **0 / 25 (0%)** | **25 / 25 (100%)** | `0` games invoke `NexoraSDK.resetSeed()` on explicit `?seed=` start/replay or register `NexoraSDK.onChallenge()`. |
| **FPS Cache Preservation (`neon-drift-3d`, `neon-drops`)** | **2 / 2 (100%)** | **2 / 2 (100%)** | `idleBackdropDirty`/`segPool` and `bgCacheCanvas`/`ensureOrbSprites`/`releaseRenderCaches()` intact; must remain untouched. |

---

## 2. Determinism & Pause-Clock Architecture Flow

```mermaid
flowchart TD
    subgraph Pre ["Current Defect Flow (PRNG Pollution & Clock Desync)"]
        A1["URL ?seed=XYZ -> NexoraSDK overrides Math.random = Mulberry32"] --> A2["Idle / Attract / Audio Noise / Particles call Math.random()"]
        A2 --> A3["60Hz vs 120Hz: Shake & Flame Jitter advance Mulberry32 at 1x vs 2x"]
        A3 --> A4["Gameplay Spawns / Puzzles Diverge Across Refresh Rates"]
        B1["Pause (totalPausedDuration = P)"] --> B2["Game resume/start sets lastTime = performance.now() (Native)"]
        B2 --> B3["SDK RAF passes virtualTs = nativeTs - P"]
        B3 --> B4["rawDt = (virtualTs - lastTime)/1000 < 0 (Negative dt / Timer Jump!)"]
    end

    subgraph Post ["Remediated Deterministic Flow (Stage B Target)"]
        C1["URL ?seed=XYZ / onChallenge -> NexoraSDK.resetSeed() on Start/Replay"] --> C2["Gameplay RNG (Puzzles, Waves, Spawns, AI) -> Math.random() / NexoraSDK.random()"]
        C3["Cosmetic FX (Particles, Shake, Stars, Audio Noise, Flames) -> cosmeticRand() -> NexoraSDK.cosmeticRandom()"] --> C4["Zero PRNG Divergence Between 60Hz and 120Hz"]
        D1["visibilitychange / nexora:resume / contextrestored"] --> D2["Set lastTime = null + Shift Run Timers by pausedDurationMs"]
        D2 --> D3["Next RAF frame: if (!lastTime) lastTime = timestamp; dt = Math.max(0, Math.min(rawDt, 0.05))"]
        D3 --> D4["0 <= dt <= 0.05 Guaranteed; Zero Teleport, Negative dt, or NaN"]
    end
```

---

## 3. Per-Game Forensic Audit (All 25 Batch B Titles)

### 3.1 Cosmetic `Math.random()` Pollution, `dt` Clamping & Pause/Seed Defects

1. **`games/active/hex-stack/index.html`**
   - **Cosmetic PRNG pollution**: Particles (`lines 417-418, 424, 426`) and screen shake (`lines 1071-1072`) call `Math.random()`.
   - **Gameplay PRNG / Seed**: `initGame()` (`lines 491, 493, 495`), `generateNextDisc()` (`lines 513, 516`), and mystery reveal (`line 735`) rely on `Math.random()` without resetting explicit `?seed=` on `initGame()` or handling `onChallenge`.
   - **Delta clamping & Pause clock**: `gameLoop` (`line 1060`) clamps to `0.1`s (`Math.min(rawDt, 0.1)`) with no `>= 0` floor; `resumeGame()` (`line 810`) sets `lastTime = performance.now()` (clock-domain mismatch with SDK `virtualTs`), and lacks `visibilitychange` / `nexora:resume` rebase.

2. **`games/active/laser-path/index.html`**
   - **Cosmetic PRNG pollution**: All 6 `Math.random()` calls are purely cosmetic — `spawnParticles` (`lines 529-530, 536, 538`) and camera shake (`lines 1741-1742`).
   - **Seed handling**: Static campaign levels, though challenge seed hooks (`onChallenge` / `resetSeed` when `?seed=` present) should remain isolated from particle/shake PRNG calls.
   - **Delta clamping & Pause clock**: `gameLoop` (`line 1731`) clamps to `0.1`s with no `>= 0` floor; no `visibilitychange` / `nexora:resume` rebase on `lastTime` (`line 1723`).

3. **`games/active/neon-chess/index.html`**
   - **Cosmetic PRNG pollution**: Capture particles (`lines 918-919, 926-927`) and screen shake (`lines 991-992`) call `Math.random()`, polluting AI move tie-breaking (`lines 690-691, 712`).
   - **Seed handling**: `resetGame()` (`line 1509`) does not call `resetSeed()` for explicit `?seed=` challenges.
   - **Delta clamping & Pause clock**: `renderFrame` (`line 957`) clamps to `0.1`s with no `>= 0` floor; lacks `visibilitychange` / `nexora:resume` rebase.

4. **`games/active/neon-drift-3d/index.html`** *(FPS-Critical: preserve `idleBackdropDirty`, `segPool`, zero `shadowBlur`)*
   - **Cosmetic PRNG pollution**: Audio tire screech (`line 508`), particle bursts (`lines 957-958, 962, 964`), per-frame camera shake (`lines 1722-1723`), and per-frame nitro exhaust flame (`line 2172`) call `Math.random()`, corrupting traffic/AI lane PRNG (`lines 1054-1105, 1962, 1981`) between 60Hz and 120Hz.
   - **Seed handling**: `window.startGame` (`line 1277`) calls `buildTrack()` (`line 1309`) without resetting explicit `?seed=` first.
   - **Delta clamping & Pause clock**: `loop` (`line 1697`) clamps to `0.1`s (`Math.max(0, Math.min(..., 0.1))`); lacks `visibilitychange` / `nexora:resume` rebase.

5. **`games/active/neon-drops/index.html`** *(FPS-Critical: preserve `bgCacheCanvas`, `ensureOrbSprites`, `releaseRenderCaches()`)*
   - **Cosmetic PRNG pollution**: Particle burst (`lines 647-648, 652, 654`) and camera shake (`lines 1158-1159`) call `Math.random()`, corrupting orb drop tiers (`lines 781, 868-870`).
   - **Seed handling**: `window.startGame` (`line 855`) rolls initial drop tiers (`lines 868-870`) without resetting explicit `?seed=`.
   - **Delta clamping & Pause clock**: `loop` (`line 1137`) clamps to `0.1`s with no `>= 0` floor; lacks `visibilitychange` / `nexora:resume` rebase.

6. **`games/active/neon-fusion/index.html`**
   - **Cosmetic PRNG pollution**: Particle burst (`lines 328-329, 335-336`), parallax starfield init (`lines 440-444`), and screen shake (`lines 1016-1017`) call `Math.random()`, polluting `nextTier` (`line 459`) and core rolls (`line 521`).
   - **Seed handling**: `resetGame()` (`line 448`) does not reset explicit `?seed=`.
   - **Delta clamping & Pause clock**: `loop` (`line 1211`) clamps to `0.05`s but lacks `>= 0` floor; `startGame()` (`line 1226`) sets `lastTime = performance.now()` (clock-domain risk vs SDK `virtualTs`), and lacks `visibilitychange` / `nexora:resume` rebase.

7. **`games/active/neon-grid-runner/index.html`**
   - **Cosmetic PRNG pollution**: Particle bursts (`lines 784-789, 798-799, 807`) and camera shake (`lines 1049-1050`) call `Math.random()`, polluting obstacle/powerup spawning (`lines 541-599`).
   - **Seed handling**: `resetGame()` (`line 503`) does not reset explicit `?seed=`.
   - **Delta clamping & Pause clock**: `gameLoop` (`line 1668`) clamps to `0.05`s without `>= 0` floor; lacks `visibilitychange` / `nexora:resume` rebase.

8. **`games/active/neon-moto/index.html`**
   - **Cosmetic PRNG pollution**: Particle bursts (`lines 754-755, 761`) and camera shake (`lines 1086-1087`) call `Math.random()`, polluting terrain bump generation (`line 641`).
   - **Seed handling**: `resetGame()` (`line 670`) does not reset explicit `?seed=`.
   - **Delta clamping & Pause clock**: `loop` (`line 1363`) clamps to `0.05`s without `>= 0` floor; lacks `visibilitychange` / `nexora:resume` rebase.

9. **`games/active/neon-pulse/index.html`**
   - **Cosmetic PRNG pollution**: WebAudio noise buffers (`lines 362, 397`), particles (`lines 812-813, 820, 822`), and camera shake (`lines 977-978`) call `Math.random()`, polluting beatmap generation (`lines 605-663`).
   - **Seed handling**: `startGame()` (`line 1204`) calls `generateRhythmBeatmap()` (`line 1218`) without resetting explicit `?seed=`.
   - **Delta clamping & Pause clock**: `gameLoop` (`line 1194`) computes raw `(now - lastTime) / 1000` without clamping before `update(dt)` (`line 890`, which clamps to `0.05` without `>= 0`); lacks `visibilitychange` / `nexora:resume` rebase.

10. **`games/active/neon-racer/index.html`**
    - **Cosmetic PRNG pollution**: Audio noise buffer (`line 383`), particles (`lines 801-802, 809, 811`), and camera shake (`lines 1060-1061`) call `Math.random()`.
    - **Delta clamping & Pause clock**: `gameLoop` (`line 1237`) computes raw `(now - lastTime) / 1000` before `update(dt)` (`line 836`, missing `>= 0`). **Critical timer bug**: `raceStartTime` and `currentLapStartTime` (`lines 999-1001, 1257-1258`) measure raw `performance.now()` and are never shifted by `pausedDurationMs` on pause/resume, corrupting `bestLapTime`!

11. **`games/active/neon-strike-force/index.html`**
    - **Cosmetic PRNG pollution**: Audio explosion noise (`line 297`), skyline procedural windows (`lines 474-475`), particles (`lines 572-573`), and screen shake (`line 1039`) call `Math.random()`, polluting enemy missile/bomber/satellite spawns (`lines 589-632, 782-792, 940`).
    - **Seed handling**: `startGame()` (`line 681`) does not reset explicit `?seed=`.
    - **Delta clamping & Pause clock**: `update` (`lines 776, 778`) clamps `rawDt` to `0.1`s with no `>= 0` floor; lacks `visibilitychange` / `nexora:resume` rebase.

12. **`games/active/orbit-dash/index.html`**
    - **Cosmetic PRNG pollution**: Particles (`lines 481-482, 488, 490`), background stars & nebula clouds (`lines 718-735`), screen shake (`line 838`), and thruster flame flicker (`line 1029`) call `Math.random()`, polluting barrier/orb spawns (`lines 528-570`).
    - **Seed handling**: `startGame()` (`line 627`) does not reset explicit `?seed=`.
    - **Delta clamping & Pause clock**: `mainLoop` (`line 1069`) clamps to `0.05`s without `>= 0` floor; lacks `visibilitychange` / `nexora:resume` rebase.

13. **`games/active/pixel-gridiron/index.html`**
    - **Cosmetic PRNG pollution**: Crowd noise buffer (`line 564`), particles (`lines 723-726`), and screen shake (`lines 1426-1427`) call `Math.random()`, polluting OL jitter (`line 1213`).
    - **Seed handling**: `restartGame()` (`line 1089`) does not reset explicit `?seed=`.
    - **Delta clamping & Pause clock**: `loop` (`line 1674`) clamps to `0.05`s without `>= 0` floor; lacks `visibilitychange` / `nexora:resume` rebase.

14. **`games/active/plasma-assault/index.html`**
    - **Cosmetic PRNG pollution**: Noise buffer (`line 223`), starfield init (`lines 437-440`), thrust SFX chance (`line 604`), camera shake (`line 858`), and engine flame flicker (`line 944`) call `Math.random()`, polluting asteroid geometry/movement (`lines 452-477`) and hyperspace warp (`lines 497-498`). (Note `line 558-569` `spawnParticles` uses `x/y` fallback.)
    - **Seed handling**: `initGame()` (`line 506`) does not reset explicit `?seed=`.
    - **Delta clamping & Pause clock**: `loop` (`lines 1090-1092`) clamps `rawDt` to `0.1`s with no `>= 0` floor; `contextrestored` (`line 1119`) does not reset `lastTime`; lacks `visibilitychange` / `nexora:resume` rebase.

15. **`games/active/rhythm-tap/index.html`**
    - **Cosmetic PRNG pollution**: Audio noise buffers (`lines 468, 499`), particles (`lines 704-705, 711, 713`), and screen shake (`lines 1124-1125`) call `Math.random()`, polluting procedural chart generation (`lines 777-809`).
    - **Seed handling**: `startGame()` (`line 987`) does not reset explicit `?seed=`.
    - **Delta clamping & Pause clock**: `mainLoop` (`line 1360`) clamps to `0.05`s without `>= 0` floor; lacks `visibilitychange` / `nexora:resume` rebase.

16. **`games/active/shadow-tag/index.html`**
    - **Cosmetic PRNG pollution**: Particles (`lines 497-499`), hack SFX chance (`line 1095`), and camera shake (`lines 1290-1291`) call `Math.random()`, polluting guard search angle (`line 981`).
    - **Seed handling**: `startMission()` does not reset explicit `?seed=` on Mission 1 start.
    - **Delta clamping & Pause clock**: `loop` (`line 1455`) clamps to `0.05`s without `>= 0` floor. **Critical timer bug**: `missionStartTime` (`lines 763, 896, 1216`) uses raw `performance.now()`, so pausing inflates `elapsedSecs` and penalizes `speedBonus` / stealth rank!

17. **`games/active/shatter-crush/index.html`**
    - **Cosmetic PRNG pollution**: Audio buffer (`line 464`), brick cosmetic `crackSeed` (`line 901`), particles (`lines 919-920, 927, 929`), coin spawn visual tilt/speed (`lines 983, 985`), and screen shake (`lines 1459-1460`) call `Math.random()`, polluting capsule drops (`lines 962-963`) and ball serve jitter (`line 738`).
    - **Seed handling**: `startGame()` (`line 1855`) does not reset explicit `?seed=`.
    - **Delta clamping & Pause clock**: `gameLoop` (`line 1788`) computes raw `(now - lastTime) / 1000` before `update(dt)` (`line 1104`, missing `>= 0`); lacks `visibilitychange` / `nexora:resume` rebase.

18. **`games/active/singularity-io/index.html`**
    - **Cosmetic PRNG pollution**: Particle bursts (`lines 488-489, 492, 495`) and screen shake (`lines 1169-1170`) call `Math.random()`, polluting world prop scattering (`lines 718-734`) and AI decisions (`lines 689-706, 991, 1009, 1051`).
    - **Seed handling**: `resetGame()` (`line 642`) does not reset explicit `?seed=`.
    - **Delta clamping & Pause clock**: `render` (`line 1156`) and `updateGame` (`line 756`) clamp to `0.1`s without `>= 0` floor; lacks `visibilitychange` / `nexora:resume` rebase.

19. **`games/active/stickman-rope/index.html`**
    - **Cosmetic PRNG pollution**: Particles (`lines 725-726, 732`), victory confetti (`lines 743-748`), and camera shake (`lines 1049, 1083-1084`) call `Math.random()`, polluting anchor/spike/coin generation (`lines 539-572`).
    - **Seed handling**: `resetGame()` (`line 589`) does not reset explicit `?seed=`.
    - **Delta clamping & Pause clock**: `loop` (`line 1208`) clamps to `0.05`s without `>= 0` floor; lacks `visibilitychange` / `nexora:resume` rebase.

20. **`games/active/synthwave-tennis/index.html`**
    - **Cosmetic PRNG pollution**: Audio noise (`line 470`), particles (`lines 562-563, 569, 571`), and screen shake (`lines 967-968`) call `Math.random()`, polluting serve angle (`line 607`) and AI spin (`line 819`).
    - **Seed handling**: `startMatch()` (`line 617`) does not reset explicit `?seed=`.
    - **Delta clamping & Pause clock**: `mainLoop` (`line 1196`) clamps to `0.05`s without `>= 0` floor; lacks `visibilitychange` / `nexora:resume` rebase.

21. **`games/active/territory-io/index.html`**
    - **Cosmetic PRNG pollution**: Particles (`lines 460-461, 464, 467`) and screen shake (`lines 1150-1151`) call `Math.random()`, polluting bot spawn/AI (`lines 639, 852-934`).
    - **Seed handling**: `resetGame()` (`line 611`) does not reset explicit `?seed=`.
    - **Delta clamping & Pause clock**: `render` (`line 1136`) and `updateGame` (`line 945`) clamp to `0.1`s without `>= 0` floor; lacks `visibilitychange` / `nexora:resume` rebase.

22. **`games/active/tower-defense-neon/index.html`**
    - **Cosmetic PRNG pollution**: Audio noise (`line 525`), particles (`lines 602-603, 606, 610-612`), enemy initial `animTimer` (`line 965`), screen shake (`lines 1616-1617`), and Tesla lightning arc midpoints (`lines 1976-1977`) call `Math.random()`, polluting wave shuffling (`lines 936-937, 947`) and crit rolls (`line 1438`).
    - **Seed handling**: `resetGame()` (`line 885`) does not reset explicit `?seed=`.
    - **Delta clamping & Pause clock**: `render` (`line 1607`) and `updateGame` (`line 1172`) clamp `rawDt` to `0.1`s without `>= 0` floor; lacks `visibilitychange` / `nexora:resume` rebase.

23. **`games/active/void-ping/index.html`**
    - **Cosmetic PRNG pollution**: Audio buffers/pitch (`lines 497, 531`), particles (`lines 981-982, 989, 991`), and screen shake (`lines 1366-1367`) call `Math.random()`, polluting ball serve/spin/angle (`lines 952-964`) and AI behavior (`lines 1076, 1079, 1117`).
    - **Seed handling**: `startGame` / match start does not reset explicit `?seed=`.
    - **Delta clamping & Pause clock**: `gameLoop` (`line 1554`) computes raw `(now - lastTime) / 1000` before `update(dt)` (`line 1016`, missing `>= 0`); lacks `visibilitychange` / `nexora:resume` rebase.

24. **`games/active/water-sort/index.html`**
    - **Cosmetic PRNG pollution**: Particles (`lines 678-679, 685, 687`), screen shake (`lines 1021-1022`), and pour stream Bezier jitter (`line 1137`) call `Math.random()`, polluting `generateLevel()` reverse-scrambling (`lines 615, 627`) across frames!
    - **Seed handling**: Starting Level 1 (`startLevel(1)`) or restarting does not call `NexoraSDK.resetSeed()` when an explicit `?seed=` challenge is active.
    - **Delta clamping & Pause clock**: `mainLoop` (`line 1178`) clamps to `0.05`s without `>= 0` floor; lacks `visibilitychange` / `nexora:resume` rebase.

25. **`games/active/word-block/index.html`**
    - **Cosmetic PRNG pollution**: Spark particles (`lines 376-377, 384-385`) and screen shake (`lines 500-501`) call `Math.random()`, polluting `randomLetter()` (`line 337`) and `randomMultiplier()` (`line 341`).
    - **Seed handling**: `startNewGame()` (`line 1006`) executes once on boot before user interaction and again on mode switch/restart, without calling `NexoraSDK.resetSeed()` on explicit `?seed=` challenges.
    - **Delta clamping & Pause clock**: `gameLoop` (`line 455`) clamps to `0.1`s without `>= 0` floor; **Timed Rush `setInterval` (`line 1024`) keeps decrementing `timeRemaining` while `document.hidden` or `NexoraSDK.isPaused` is true**; lacks `visibilitychange` / `nexora:resume` rebase.

---

## 4. Remediation Blueprints

1. **Universal `cosmeticRand()` Isolation Helper**:
   Add a lightweight helper inside each of the 25 Batch B games:
   ```js
   function cosmeticRand() {
     return (window.NexoraSDK && typeof window.NexoraSDK.cosmeticRandom === 'function')
       ? window.NexoraSDK.cosmeticRandom()
       : Math.random();
   }
   ```
   Route **all** purely cosmetic randomness (particles, confetti, screen shake, starfields, background buildings, audio noise/pitch jitter, exhaust/thruster flames, lightning arcs, pour jitter, cosmetic crack seeds) through `cosmeticRand()`. Keep all gameplay randomness (puzzle generation, tile/orb drops, wave spawns, enemy AI, serve angles, crits) on `Math.random()` / `NexoraSDK.random()`.

2. **Strict `0 <= dt <= 0.05`s Clamping & Unified Pause/Resume Rebase**:
   - At the entry of every main `requestAnimationFrame` loop callback:
     ```js
     if (!lastTime || lastTime <= 0) lastTime = now;
     const dt = Math.max(0, Math.min((now - lastTime) / 1000 || 0, 0.05));
     lastTime = now;
     ```
     (Where a separate `update(dt)` helper exists, also ensure `dt = Math.max(0, Math.min(dt, 0.05))`.)
   - Attach `visibilitychange`, `nexora:resume`, and `NexoraSDK.onResume` listeners that set `lastTime = null` (avoiding `performance.now()` vs SDK `virtualTs` clock-domain negative `dt` jumps!).
   - In `neon-racer` and `shadow-tag`, shift `raceStartTime` / `currentLapStartTime` and `missionStartTime` forward by `pausedDurationMs` (from `nexora:resume` `e.detail.pausedDurationMs`, with a local `visibilitychange` fallback tracker when standalone).
   - In `word-block`, guard the Timed Rush `setInterval` (`line 1025`) with `if (gameState !== 'PLAYING' || document.hidden || (window.NexoraSDK && window.NexoraSDK.isPaused)) return;`.

3. **Deterministic Challenge Seed Start/Replay Hooks**:
   Add a clean helper:
   ```js
   function resetChallengeSeedIfPresent() {
     try {
       const hasUrlSeed = typeof window !== 'undefined' && window.location && /[?&]seed=/.test(window.location.search || '');
       if (window.NexoraSDK && (hasUrlSeed || window.NexoraSDK.challengeData) && typeof window.NexoraSDK.resetSeed === 'function') {
         window.NexoraSDK.resetSeed();
       }
     } catch (_) {}
   }
   ```
   Call `resetChallengeSeedIfPresent()` at run start / replay (`startGame`, `initGame`, `resetGame`, `startNewGame`, `startMatch`, `startMission(1)`, `startLevel(1)` on Start/Play Again) and register `NexoraSDK.onChallenge?.(...)` where applicable.

4. **FPS Cache & Security Invariant Preservation**:
   - Do NOT modify `idleBackdropDirty`, `segPool`, `bgCacheCanvas`, `ensureOrbSprites`, `releaseRenderCaches()`, `contextlost` handlers, `audioCtx.close()`, `touch-action: none`, or canonical titles.


---

## Remediation & Verification Log

### Changes Implemented (All 25 Batch B Titles)
1. **Cosmetic vs. Gameplay PRNG Isolation (`25 / 25` games)**:
   - Added top-scope `cosmeticRand()` helper routing through `window.NexoraSDK.cosmeticRandom()` (fallback `Math.random()`) across all 25 Batch B titles (`hex-stack`, `laser-path`, `neon-chess`, `neon-drift-3d`, `neon-drops`, `neon-fusion`, `neon-grid-runner`, `neon-moto`, `neon-pulse`, `neon-racer`, `neon-strike-force`, `orbit-dash`, `pixel-gridiron`, `plasma-assault`, `rhythm-tap`, `shadow-tag`, `shatter-crush`, `singularity-io`, `stickman-rope`, `synthwave-tennis`, `territory-io`, `tower-defense-neon`, `void-ping`, `water-sort`, `word-block`).
   - Isolated particles, confetti, camera shake, starfields, procedural building windows, WebAudio noise/pitch jitter, exhaust/thruster flame flicker, Tesla arc midpoints, brick crack seeds, and pour stream jitter off the seeded `Mulberry32` gameplay stream.
2. **Strict `0 <= dt <= 0.05`s Clamping & Pause/Resume Clock Rebasing (`25 / 25` games)**:
   - Replaced all `0.1`s clamps and unclamped loop-entry deltas with `Math.max(0, Math.min(Number.isFinite(rawDt) ? rawDt : 0, 0.05))`.
   - Rebased `lastTime` / `lastFrameTime` via `null` reset on `nexora:resume`, `visibilitychange`, `NexoraSDK.onResume`, game start/unpause, and `contextrestored`, eliminating negative-delta clock-domain mismatches against `NexoraSDK` RAF `virtualTs`.
   - Shifted `raceStartTime`/`currentLapStartTime` in `neon-racer` and `missionStartTime` in `shadow-tag` by `pausedDurationMs` across pause/resume.
   - Guarded `word-block` Timed Rush `setInterval` against `document.hidden || window.NexoraSDK?.isPaused`.
3. **Seeded Challenge Start/Replay Hooks (`25 / 25` games)**:
   - Added `resetChallengeSeedIfPresent()` on run start/replay and registered `NexoraSDK.onChallenge` hooks across Batch B titles so explicit `?seed=...` and challenge runs start deterministically.
4. **FPS Cache Preservation**:
   - Preserved `idleBackdropDirty`/`segPool` in `neon-drift-3d` and `bgCacheCanvas`/`ensureOrbSprites`/`releaseRenderCaches()` in `neon-drops` with zero `shadowBlur` or full-screen `backdrop-filter` regressions.

### Observed Verification Results (After Final Edit)
- `node C:\Users\swast\.gemini\antigravity\brain\7b77c03b-2fd8-425b-ae9f-d5af52f7d31b\scratch\static_verify.cjs`: **0 issues** across all 25 games; `neon-drift-3d` (`idleBackdropDirty: true`, `segPool: true`, `noShadowBlur: true`) and `neon-drops` (`bgCacheCanvas: true`, `ensureOrbSprites: true`, `releaseRenderCaches: true`, `noBackdropFilter: true`, `noShadowBlur: true`) verified.
- `node scripts/test-adversarial-challenger.js`: **102 / 102 checks passed** (0 failed).
- `node scripts/test-gpu-resilience.js`: **54 / 54 checks passed** (0 failed).
- `node scripts/test-domain22-framepacing.js`: **27 / 27 passed** (0 failed).
- `node scripts/test-domain07-hidpi.js`: **12 / 12 checks passed** (0 failed).
- `node scripts/test-games-qa.js`: **601 / 601 checks passed** (0 failed).
- Playwright Chromium (`verify_batchb_playwright.mjs`, `127.0.0.1:0`): **33 / 33 passed** (0 failed):
  - **25 / 25** Batch B games booted cleanly with `?seed=nexora-batchb-verify`, accepted Start + gameplay input, and survived `NexoraSDK.setPause(true)` -> `NexoraSDK.setPause(false)` with `0` `pageerror`, `0` `console.error`, `NaN`-free DOM, and active RAF continuity (`raf=4`).
  - **8 / 8** deterministic seed isolation checks (`hex-stack`, `laser-path`, `neon-drops`, `neon-fusion`, `shatter-crush`, `tower-defense-neon`, `water-sort`, `word-block`) produced bit-for-bit identical 6-float `Math.random()` sequences across `0` vs `150/300` injected `cosmeticRandom()` calls.
