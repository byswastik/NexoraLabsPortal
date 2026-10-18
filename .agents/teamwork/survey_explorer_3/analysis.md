# Automated Test Suite & Acceptance Verification Analysis

**Explorer**: `survey_explorer_3` (Test Harness & Verification Explorer)  
**Parent Orchestrator**: `e0f2a8c2-360e-4c42-90be-f1d2114d895f`  
**Repository**: `c:\AntigravityProjects\NexoraLabsPortal`  
**Date**: 2026-10-18  

---

## 1. Executive Summary

This investigation analyzed the automated testing architecture, test suites, verification harnesses, and acceptance test scripts across the NexoraLabsPortal codebase. 

### Key Findings
1. **Existing Test Pipeline (`npm test`)**: Executes 4 test scripts in sequence:
   - `scripts/test-codebase.js` (900 checks)
   - `scripts/test-games-qa.js` (401 checks)
   - `scripts/test-monetization.js` (51 checks)
   - `scripts/test-e2e.js` (284 checks)
   **Current Status**: 100% PASS (1,636 / 1,636 total checks pass in ~2.5 seconds).
2. **Browser Test Pipeline (`npm run test:browser` / Playwright)**:
   - `tests/games-qa.spec.js` (59 tests)
   - `tests/real-browser-smoke.spec.js` (55 tests)
   - Total: 114 browser tests in Chromium.
3. **The Core Verification Gap**:
   While the current automated test harness rigorously verifies metadata completeness, file presence, HTML tags (`<meta viewport>`, `<canvas>`, `<script>`), SDK v2.0 script inclusions, and clean syntax compilation via Node's `vm.Script`, **it does NOT yet assert the R1–R6 "Juice It or Lose It" Game Feel requirements on the 50 active games**.
4. **Current State of the 50 Catalog Games**:
   A deep automated feature scan across all 50 games in `games/active/` revealed:
   - **Procedural WebAudio**: 50 / 50 games present (0 external audio files).
   - **Mobile Touch/Pointer basic hooks**: 50 / 50 present.
   - **Cascading Particles**: Only 28 / 50 games have particle systems (22 missing).
   - **Directional Screen Shake**: Only 13 / 50 games implement screen shake (37 missing).
   - **Floating Score Popups**: Only 7 / 50 games implement floating score numbers (43 missing).
   - **Squash and Stretch**: Only 4 / 50 games implement squash/stretch (46 missing).
   - **Fixed Delta Time (`Math.min(dt, 0.1)`)**: Only 27 / 50 games clamp dt (23 risk physics blowups on tab-switch).

---

## 2. Test Suite Inventory & Execution Baseline

### 2.1 NPM Scripts Configuration (`package.json`)

```json
{
  "scripts": {
    "dev": "node scripts/generate-seo.js && vite",
    "build": "vite build && node scripts/generate-seo.js",
    "preview": "vite preview",
    "test": "node scripts/test-codebase.js && node scripts/test-games-qa.js && node scripts/test-monetization.js && node scripts/test-e2e.js",
    "test:browser": "playwright test"
  }
}
```

### 2.2 Detailed Suite Breakdown & Baseline Results

| Script / Test File | Type | Checks / Tests | Current Result | Execution Time | Purpose |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `scripts/test-codebase.js` | Node.js / ES Module | 900 checks | **900 / 900 PASS** | ~0.8s | Syntax check, DB schema, 50-game vm.Script compile, portal components, SDK v2.0, CSS/PWA, production dist sync |
| `scripts/test-games-qa.js` | Node.js / ES Module | 401 checks | **401 / 401 PASS** | ~0.3s | Disk existence, viewport tags, canvas tags, SDK handshake strings (`NEXORA_SDK_READY`, `NEXORA_SDK_MUTE_TOGGLE`, `NEXORA_DESTROY_GAME`, `NEXORA_HIGHSCORE`, `NEXORA_GAME_OVER`) |
| `scripts/test-monetization.js` | Node.js / ES Module | 51 checks | **51 / 51 PASS** | ~0.2s | Monetization config, ads.txt, CSP headers, zero-CLS aspect ratios (728x90, 320x50, 300x250), adblock dual probe, Opera GX fallback |
| `scripts/test-e2e.js` | Node.js / ES Module | 284 checks | **284 / 284 PASS** | ~0.2s | 4-tier opaque-box test runner + 50-game headless sandboxed boot & purge matrix with mock DOM/WebAudio/Canvas |
| **Combined `npm test`** | **Automated Suite** | **1,636 checks** | **100% PASS** | **~2.5s** | Full fast-feedback CI test suite |
| `tests/games-qa.spec.js` | Playwright E2E | 59 tests | 114 total available | ~4.5s/test | 50 live iframe boots, 60fps benchmark on 5 flagships, mobile touch on galaxy-dash, unmount purge on cyber-runner, theater mode |
| `tests/real-browser-smoke.spec.js` | Playwright E2E | 55 tests | Verified runnable | ~5.0s/test | Portal homepage, legal routes, consent modal, pseudo-fullscreen, 50 live sandboxed iframe boots verifying zero `SecurityError` |
| `scripts/visual-browser-audit.js` | Playwright Script | End-to-end | Standalone | ~25s | Visual interaction audit capturing screenshots across themes, search, shuffle, player HUD into `visual-audit-results/` |
| `tools/test-runner.html` | Browser GUI Tool | Interactive | Manual/Live | N/A | Futuristic in-browser test dashboard with real-time FPS counter, status chips, and iframe sandboxes |

---

## 3. Validation Rules Currently Checked for Each Game

The existing test harness enforces the following specific criteria on every game in `games/active/`:

### 3.1 Metadata & Registration Rules (`test-codebase.js` Module 2)
1. **Catalog Registration**: Must exist in `portal/metadata/games-db.js` with exactly 50 games.
2. **Identifier Integrity**: `id` must be a non-empty string and unique (no duplicates).
3. **Category Validity**: `category` must strictly belong to `['arcade', 'action', 'puzzle', 'racing']`.
4. **Metadata Completeness**: `title` (non-empty), `creator` (non-empty), `description` (>10 characters), `thumbnail` (valid string), `tags` (Array with `>= 2` tags), `src` (starts with `/games/active/`).
5. **Disk Existence**: Physical path `games/active/${id}/index.html` must exist on filesystem.

### 3.2 HTML & Script Structural Rules (`test-codebase.js` & `test-games-qa.js`)
6. **Mobile Viewport Tag**: File content must include `<meta name="viewport"` and specify `width=device-width` or `user-scalable=no`.
7. **Hardware Canvas**: File content must contain `<canvas`, `id="canvas"`, or `id="gameCanvas"`.
8. **Script Presence**: File content must contain `<script`.
9. **Universal SDK Inclusion**: File content must include `<script src="/games/shared/nexora-sdk.js"></script>`.
10. **Syntax Compilation**: All inline `<script>` blocks in all 50 `index.html` files are extracted and passed through `new vm.Script(code)` in Node.js. If any game has a syntax error, the test suite aborts with exit code 1.

### 3.3 PostMessage & Lifecycle Strings (`test-games-qa.js`)
11. **SDK Handshake Contract**: Code must reference `NEXORA_SDK_READY`, `nexora-sdk.js`, or `NexoraSDK`.
12. **SDK Audio Mute Sync**: Code must reference `NEXORA_SDK_MUTE_TOGGLE`, `nexora-sdk.js`, or `NexoraSDK`.
13. **SDK Memory Purge**: Code must reference `NEXORA_DESTROY_GAME`, `nexora-sdk.js`, or `NexoraSDK`.
14. **Score Reporting**: Code must reference `NEXORA_HIGHSCORE`, `NEXORA_SUBMIT_SCORE`, or `nexora-sdk.js`.
15. **Game Over / XP Reporting**: Code must reference `NEXORA_GAME_OVER`, `NEXORA_GAME_XP`, or `nexora-sdk.js`.

### 3.4 Headless Sandbox Boot Matrix (`test-e2e.js`)
16. **Sandboxed Evaluation**: Evaluates scripts inside `HeadlessSandbox` with mocked Canvas2D, WebAudio `AudioContext`, and `window.parent.postMessage`.
17. **Absence of Fatal Exceptions**: Ensures that mounting each game in a clean sandbox context throws zero unhandled JavaScript exceptions.

### 3.5 Real-Browser Playwright Checks (`tests/real-browser-smoke.spec.js`)
18. **Zero `SecurityError`**: When booted inside an `<iframe>` sandbox (`sandbox="allow-scripts allow-same-origin allow-pointer-lock allow-fullscreen"`), games must NOT throw unhandled `SecurityError` or `The operation is insecure` (e.g. from raw `localStorage` calls in restricted frames).

---

## 4. Current 50-Game Feature Audit & Gap Analysis

An automated inspection of all 50 games in `games/active/` was conducted to measure compliance with requirements R1–R6.

### 4.1 Feature Audit Summary Table

| Requirement Feature | Present in Catalog | Missing in Catalog | % Implemented |
| :--- | :--- | :--- | :--- |
| **Procedural WebAudio Synthesizers** | 50 / 50 | 0 | **100%** |
| **Zero External Audio Assets** | 50 / 50 | 0 | **100%** |
| **Mobile Viewport & Touch Event Hooks** | 50 / 50 | 0 | **100%** |
| **Cascading Particle Systems** | 28 / 50 | 22 | **56%** |
| **Fixed Delta Time Clamping (`Math.min(dt, 0.1)`)** | 27 / 50 | 23 | **54%** |
| **Directional Screen Shake with Decay** | 13 / 50 | 37 | **26%** |
| **Bouncy Floating Score Popups** | 7 / 50 | 43 | **14%** |
| **Squash and Stretch Transformations** | 4 / 50 | 46 | **8%** |
| **Persistent State via `NexoraSDK.storage`** | 0 / 50 | 50 | **0%** (uses raw localStorage fallback) |

### 4.2 Game-by-Game Feature Audit Matrix

| Game ID | Lines | Particles | Shake | Float Score | Squash | Fixed dt | Touch | Safe Store |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `cosmic-swarm` | 672 | ✅ | ❌ | ❌ | ❌ | ✅ | ✅ | ❌ |
| `cyber-city-builder` | 381 | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ |
| `cyber-drift` | 383 | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ |
| `cyber-drifter-2099` | 548 | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ |
| `cyber-rogue` | 446 | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ |
| `cyber-runner` (Flagship) | 1326 | ✅ | ✅ | ✅ | ❌ | ✅ | ✅ | ❌ |
| `draw-to-smash` | 439 | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ |
| `drive-protocol` | 435 | ✅ | ❌ | ❌ | ❌ | ✅ | ✅ | ❌ |
| `dual-circuit` | 402 | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ |
| `galaxy-dash` (Flagship) | 1281 | ✅ | ✅ | ✅ | ❌ | ✅ | ✅ | ❌ |
| `glitch-dungeon` | 353 | ❌ | ✅ | ❌ | ❌ | ✅ | ✅ | ❌ |
| `glitch-typing` | 426 | ❌ | ✅ | ❌ | ❌ | ✅ | ✅ | ❌ |
| `grapple-node` | 327 | ✅ | ❌ | ❌ | ❌ | ✅ | ✅ | ❌ |
| `gravity-shift` | 351 | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ |
| `grid-claim` | 425 | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ |
| `grid-connect-4` | 491 | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ | ❌ |
| `grid-overload` | 527 | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ | ❌ |
| `grid-shooter` | 371 | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ |
| `hex-defense` | 521 | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ |
| `hex-merge` | 371 | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ | ❌ |
| `hex-stack` | 391 | ✅ | ❌ | ❌ | ❌ | ✅ | ✅ | ❌ |
| `laser-path` | 509 | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ |
| `neon-chess` | 376 | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ |
| `neon-drift-3d` (Flagship) | 1183 | ✅ | ✅ | ✅ | ❌ | ✅ | ✅ | ❌ |
| `neon-drops` (Flagship) | 1081 | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ |
| `neon-fusion` | 448 | ✅ | ❌ | ❌ | ❌ | ✅ | ✅ | ❌ |
| `neon-grid-runner` | 1296 | ✅ | ✅ | ❌ | ❌ | ✅ | ✅ | ❌ |
| `neon-knight` | 608 | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ |
| `neon-moto` | 898 | ✅ | ✅ | ❌ | ✅ | ✅ | ✅ | ❌ |
| `neon-pulse` | 406 | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ |
| `neon-racer` | 385 | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ |
| `neon-snake` | 247 | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ |
| `neon-strike-force` | 387 | ✅ | ❌ | ❌ | ❌ | ✅ | ✅ | ❌ |
| `orbit-dash` | 356 | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ |
| `pixel-gridiron` | 340 | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ |
| `plasma-assault` | 322 | ✅ | ✅ | ❌ | ❌ | ✅ | ✅ | ❌ |
| `quantum-flapper` (Flagship) | 942 | ✅ | ✅ | ✅ | ❌ | ❌ | ✅ | ❌ |
| `quantum-pinball` | 503 | ❌ | ❌ | ❌ | ✅ | ❌ | ✅ | ❌ |
| `retro-blocks` | 312 | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ |
| `rhythm-tap` | 487 | ✅ | ❌ | ✅ | ❌ | ❌ | ✅ | ❌ |
| `shadow-tag` | 511 | ✅ | ❌ | ❌ | ❌ | ✅ | ✅ | ❌ |
| `shatter-crush` | 326 | ✅ | ❌ | ❌ | ❌ | ✅ | ✅ | ❌ |
| `singularity-io` | 401 | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ |
| `stickman-rope` | 835 | ✅ | ✅ | ❌ | ✅ | ✅ | ✅ | ❌ |
| `synthwave-tennis` | 348 | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ | ❌ |
| `territory-io` | 816 | ✅ | ✅ | ❌ | ❌ | ✅ | ✅ | ❌ |
| `tower-defense-neon` | 951 | ✅ | ✅ | ✅ | ❌ | ✅ | ✅ | ❌ |
| `void-ping` | 280 | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ | ❌ |
| `water-sort` | 404 | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ | ❌ |
| `word-block` | 378 | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ | ❌ |

---

## 5. Required Test Harness Additions for R1–R6 Acceptance Criteria

To ensure that 100% of the 50 catalog games satisfy the user's acceptance criteria, the test harness must be enhanced with explicit verification checkers. The recommendations below describe the required additions to the test suite.

### 5.1 R1: 50-Game Catalog Swarm & Depth Verification
- **Gap**: Games with minimal lines (e.g. 240–350 lines) lack depth, escalating difficulty, and replay loops.
- **Required Automated Check**:
  - Add an architectural depth check in `scripts/test-games-qa.js`:
    - Code size threshold (`index.html` > 400 lines or > 15 KB).
    - State machine verification: Verify each game contains distinct gameplay states (e.g. `START` / `TITLE`, `PLAYING`, `GAME_OVER`).
    - Difficulty curve / progression check: Verify presence of scaling variables (e.g., `speed`, `level`, `wave`, `difficulty`, or score multiplier).
    - Replay loop check: Verify presence of restart triggers (`restart`, `resetGame`, or `NEXORA_RESTART_GAME` listener).

### 5.2 R2: "Juice It or Lose It" Game Feel Suite Verification
- **Gap**: 22 games lack particles, 37 lack screen shake, 43 lack floating score popups, 46 lack squash & stretch.
- **Required Automated Check**:
  - Add a dedicated check in `scripts/test-games-qa.js` or new `scripts/test-game-feel.js`:
    1. **Particle Cascade Assertion**:
       - Scan AST / regex for particle collection (`particles = []` or particle pool).
       - Verify particle emission function (`emit(`, `spawnParticles(`, `createParticles(`).
       - Verify particle update (velocity integration `p.x += p.vx`, life/opacity decay `p.o -=`, `p.life--`).
       - Verify particle render (`ctx.arc`, `ctx.fillRect` with `ctx.globalAlpha`).
    2. **Screen Shake Assertion**:
       - Verify camera shake state variables (`shake`, `shakeT`, `trauma`, `shakeX`, `shakeY`).
       - Verify decay computation over frames (e.g., `shakeT -= dt * 1000` or `shake *= 0.9`).
       - Verify canvas translation (`ctx.translate((Math.random() - 0.5) * intensity, ...)`).
    3. **Bouncy Floating Score Numbers**:
       - Verify tracking array for floating score pops (`floatingScores`, `scorePops`, `popups`).
       - Verify upward velocity drift (`p.y -= vy`, `p.vy < 0`) and alpha fade.
       - Verify canvas text rendering (`ctx.fillText`).
    4. **Squash and Stretch**:
       - Verify entity scale deformation upon impact/bounce (`scaleX`, `scaleY`, `ctx.scale`, or proportional width/height expansion/compression `w * 1.2`, `h * 0.8`).
    5. **Input Buffering & Coyote Time**:
       - For jump/reaction games (platformers, flappers, runners), assert presence of an input buffer window (e.g. `jumpBuffer > 0` or `coyoteTime > 0`).

### 5.3 R3: Procedural WebAudio Soundscapes Verification
- **Gap**: Current tests check presence of `NEXORA_SDK_MUTE_TOGGLE` string, but do not verify pitch-shifting, combo arpeggios, or that sound generation is strictly blocked when muted.
- **Required Automated Check**:
  1. **Strict Zero External Audio Files**: Assert regex `/\.(mp3|wav|ogg|m4a|aac)/i` and `/new\s+Audio\s*\(/i` finds 0 occurrences across all 50 `games/active/*/index.html`.
  2. **WebAudio Node Verification**: Assert presence of `createOscillator()` and `createGain()`.
  3. **Pitch-Shift / Dynamic Frequency Verification**: Verify frequency ramp automation (`setValueAtTime`, `exponentialRampToValueAtTime`, `linearRampToValueAtTime`, or combo multiplier applied to oscillator frequency).
  4. **Strict Mute Guard**: Verify that audio functions check `isMuted`, `sdkMuted`, or `muted` before scheduling audio playback.
  5. **AudioContext Cleanup**: Verify that `audioCtx` is registered with `NexoraSDK.registerAudioContext(audioCtx)` or closed inside `NEXORA_DESTROY_GAME`.

### 5.4 R4: Layered Visual Depth & 60fps Performance Verification
- **Gap**: 23 games do not clamp delta time (`Math.min(dt, 0.1)`), leading to physics explosion if a player changes tabs. Backgrounds on several games are solid black with no parallax or layered arcade gradients.
- **Required Automated Check**:
  1. **Fixed Delta Time Clamping**:
     - Regex / AST check asserting delta time is clamped: `/(Math\.min\([^)]*dt|dt\s*=\s*Math\.min\([^)]*0\.1)/`.
  2. **Object Pooling / Particle Caps**:
     - Assert that particle arrays enforce maximum entity limits (e.g., `particles.length > MAX_PARTICLES` or object pooling) so that frames never drop below 60fps.
  3. **Layered Backgrounds**:
     - Assert that render loops include background gradients (`createLinearGradient`, `createRadialGradient`) or parallax elements (grid lines, starfield, layered background sprites).
  4. **16:9 Responsive Containment**:
     - Assert canvas containment CSS: `overflow: hidden; touch-action: none;` and aspect ratio preservation logic (`resize()` maintaining 16:9 or auto-scaling bounds).

### 5.5 R5: Universal Mobile Touch & Non-Verbal Accessibility Verification
- **Gap**: Many non-flagship games only bind desktop `keydown`/`keyup` events, rendering them unplayable on mobile devices.
- **Required Automated Check**:
  1. **Dual-Input Verification**:
     - Verify desktop input: `addEventListener('keydown'` or `keydown` handling.
     - Verify mobile touch input: `addEventListener('touchstart'` OR `addEventListener('pointerdown'` OR on-screen touch zone (`#touch-thumbstick-zone`, `.touch-btn`, canvas touch coordinates).
  2. **Non-Verbal Visual Controls**:
     - Verify presence of visual control overlays or on-screen button indicators (canvas icons, directional buttons, or thumbstick circles).
  3. **Touch-Action None**:
     - Assert `touch-action: none` on `canvas` and `body` to prevent mobile browser pull-to-refresh and scroll interference.

### 5.6 R6: SDK Lifecycle & Safe Persistence Verification
- **Gap**: Most games use unshielded `localStorage` without `NexoraSDK.storage` or fallback, risking crashes in sandboxed iframes.
- **Required Automated Check**:
  1. **Safe Storage Persistence**:
     - Assert that games access persistent data via `NexoraSDK.storage.get()` / `set()` OR encapsulate `localStorage` in strict `try { ... } catch (e) { ... }` with in-memory fallback.
  2. **Telemetry Events**:
     - Assert code dispatches `NEXORA_HIGHSCORE` (or `NexoraSDK.submitScore`), `NEXORA_GAME_XP` (or `NexoraSDK.submitXP`), and `NEXORA_GAME_OVER` (or `NexoraSDK.gameOver`).
  3. **Playwright Sandbox Test Expansion**:
     - Run `tests/real-browser-smoke.spec.js` across all 50 games with `localStorage` explicitly disabled or throwing in the iframe to verify graceful in-memory fallback.

---

## 6. Implementation Blueprint for Test Harness Enhancement

To automate the above checks cleanly without modifying existing passing tests prematurely, the test harness can be enhanced in two steps:

### Proposal: `scripts/test-game-feel.js`
A dedicated test script added to `scripts/` and wired into `npm test`:

```javascript
/**
 * scripts/test-game-feel.js
 * Validates R1-R6 "Juice It or Lose It" Game Feel Suite across all 50 games:
 * - R2: Particles, screen shake, floating scores, squash & stretch
 * - R3: Procedural WebAudio, pitch shifting, zero external audio
 * - R4: Fixed delta-time clamping Math.min(dt, 0.1), bounded particle arrays
 * - R5: Dual input (touch + keyboard), non-verbal cues
 * - R6: Safe storage / NexoraSDK persistence, lifecycle telemetry
 */
```

This script can report granular passes/fails per game for each R1–R6 requirement, providing an exact scorecard for worker subagents during the swarm implementation phase.

---

## 7. Conclusion

The existing test harness (`test-codebase.js`, `test-games-qa.js`, `test-monetization.js`, `test-e2e.js`, Playwright specifications) is solid, fast (~2.5s), and completely passing. However, its current validation rules only check structural shell compliance. By augmenting the harness with the Game Feel and R1–R6 audit criteria outlined in this report, the orchestrator and implementer agents will have a test suite that enforces S-tier game quality across all 50 games.
