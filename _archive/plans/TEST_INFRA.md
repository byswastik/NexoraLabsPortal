> Historical project snapshot. See [README](README.md) for the current catalog and verification commands.

# TEST INFRASTRUCTURE & QUALITY SPECIFICATION

**Project**: NexoraPlay 50-Game Catalog S-Tier Transformation  
**Document**: `TEST_INFRA.md`  
**Author**: E2E Test Writer (`e2e_test_writer_1`)  
**Status**: ACTIVE & AUTHORITATIVE  
**Target Architecture**: Native Node.js 18+ (ES Modules) & Playwright Chromium  

---

## 1. Test Philosophy & Engineering Principles

The Nexora test framework provides comprehensive, opaque-box, requirement-driven verification across all 50 catalog games, shared runtime modules, and portal shell interfaces. The framework is built on five core engineering principles:

1. **Opaque-Box Verification**: Tests evaluate observable outputs, public interface contracts, DOM/Canvas structures, and AST/runtime code signatures rather than internal private variables.
2. **Zero Mock Shortcuts for Runtime Contracts**: Production contracts (such as postMessage lifecycle events, AudioContext registration, and storage fallbacks) must execute real fallback logic and real Web Audio synthesis without stubbing out critical failure paths.
3. **Deterministic & Self-Contained**: Every test establishes its own isolated sandbox context, executes deterministically without race conditions or shared state leakage, and performs comprehensive teardown.
4. **Progressive Testability**: Verification suites provide immediate, actionable feedback during active swarm development while enforcing strict gating criteria upon milestone completion.
5. **4-Tier Verification Hierarchy**: Every system requirement (R1 through R6) is evaluated through four rigorous tiers:
   - **Tier 1: Feature Coverage** (Discrete capability checks per title)
   - **Tier 2: Boundary & Corner Cases** (Resource limits, exceptions, sandbox security, frame spikes)
   - **Tier 3: Cross-Feature Interactions** (Pairwise subsystem synchronization and data flows)
   - **Tier 4: Real-World Scenarios** (End-to-end player journeys, device viewports, endurance loops)

---

## 2. Requirements Traceability Matrix (R1 – R6)

| Req ID | Requirement Description | Verification Scope | Test Suite / Checker | Pass Criteria |
| :--- | :--- | :--- | :--- | :--- |
| **R1** | **Parallel 50-Game Catalog Swarm** | 50 titles in `games/active/` | `scripts/test-game-feel.js`<br>`scripts/test-codebase.js` | 50/50 games cataloged, valid syntax, distinct gameplay states, escalating difficulty, replay loops. |
| **R2** | **"Juice It or Lose It" Game Feel Suite** | Particle bursts, screen shake, floating scores, squash & stretch | `scripts/test-game-feel.js` (Checks 2, 3, 4)<br>`scripts/test-e2e.js` (F1, F6, F7) | Active particle pool/bursts, trauma-squared camera shake with decay, floating score popups with upward velocity & alpha fade. |
| **R3** | **Procedural Web Audio API Soundscapes** | Synthesized SFX & BGM, zero external assets, mute sync | `scripts/test-game-feel.js` (Check 1)<br>`scripts/test-games-qa.js` | 100% native `AudioContext`, zero `.mp3/.wav/.ogg` assets, global mute sync (`NEXORA_SDK_MUTE_TOGGLE`), clean `close()` on destroy. |
| **R4** | **Layered Visual Depth & 60fps Performance** | Fixed dt clamping, particle pooling, 16:9 canvas containment | `scripts/test-game-feel.js` (Check 5)<br>`scripts/test-e2e.js` (F20) | `Math.min(dt, 0.1)` clamping, bounded particle pools ($\le 500$ entities), responsive canvas containment with `touch-action: none`. |
| **R5** | **Universal Mobile Touch & Non-Verbal Accessibility** | Dual-input (Keyboard + Touch), virtual controls, visual cues | `scripts/test-game-feel.js` (Check 7)<br>`scripts/test-e2e.js` (F10) | Dual listeners (`keydown` + `touchstart`/`pointerdown`), virtual thumbstick/tap zones, non-verbal indicators. |
| **R6** | **SDK Lifecycle & Safe Persistence** | `NexoraSDK.storage`, sandbox resilience, score/XP telemetry | `scripts/test-game-feel.js` (Check 6)<br>`scripts/test-games-qa.js` | Zero unshielded direct `localStorage`, in-memory fallback, postMessage contracts (`NEXORA_SDK_READY`, `NEXORA_HIGHSCORE`, `NEXORA_GAME_XP`, `NEXORA_DESTROY_GAME`). |

---

## 3. The 4-Tier Test Architecture

```
┌────────────────────────────────────────────────────────────────────────┐
│               TIER 4: REAL-WORLD WORKLOAD SCENARIOS                    │
│   Full Game Sessions • Mobile Viewport Runs • Sandbox Stress Loops    │
├────────────────────────────────────────────────────────────────────────┤
│             TIER 3: CROSS-FEATURE PAIRWISE INTERACTIONS                │
│    Audio + Mute • Particles + Fixed dt • Shake + Canvas Containment    │
├────────────────────────────────────────────────────────────────────────┤
│             TIER 2: BOUNDARY & CORNER CASE HARDENING                   │
│   Zero Audio Assets • dt Clamping • Sandbox Security • Pool Overflow   │
├────────────────────────────────────────────────────────────────────────┤
│                 TIER 1: DISCRETE FEATURE COVERAGE                      │
│   50-Game Catalog Audit across 7 Core Game-Feel Verification Checks    │
└────────────────────────────────────────────────────────────────────────┘
```

### 3.1 Tier 1: Feature Coverage (Discrete Capability Checks)
Validates that each of the 50 catalog games independently implements the mandatory capability baselines:
- **T1.1: Procedural Web Audio Integration**: Native AudioContext instance present, synthesizer tone generators configured, and global mute flag checked prior to note scheduling.
- **T1.2: Active Particle Bursts**: Particle pool pre-allocated or particle array initialized; emission function triggered on collisions/destructions; position integration and alpha decay implemented.
- **T1.3: Directional Screen Impact Feedback**: Camera trauma accumulator bounded in $[0.0, 1.0]$; trauma-squared magnitude calculation ($M \propto T^2$); smooth frame-rate independent decay; canvas translation applied.
- **T1.4: Floating Score Popups**: Dynamic popup entity spawned upon point/coin awards; upward drift velocity ($v_y < 0$); progressive opacity dissipation; canvas text rendering (`fillText`).
- **T1.5: 60fps Clamped Delta Time**: Timestamp delta calculation strictly bounded via `Math.min(dt, 0.1)` to safeguard physics integration from tab-switch tunneling and explosion.
- **T1.6: Safe Storage Persistence**: Storage access safely mediated via `NexoraSDK.storage` or encapsulated inside `try { ... } catch (e) { ... }` with in-memory fallback; zero naked `localStorage` invocations.
- **T1.7: Universal Mobile Touch & Input**: Dual desktop (`keydown`) and mobile (`touchstart`/`pointerdown`) input handling; virtual control overlays or touch zones configured.

### 3.2 Tier 2: Boundary & Corner Cases (Stress & Security Hardening)
Exposes systems to adversarial inputs, edge conditions, and environmental restrictions:
- **T2.1: Zero External Media File Injection**: Rigid regex boundary check verifying that zero external audio file formats (`.mp3`, `.wav`, `.ogg`, `.m4a`, `.aac`, `.flac`) or `new Audio(...)` instances exist across `games/active/*/index.html`.
- **T2.2: Extreme Delta Time Handling**: Evaluates behavior under simulated 10-second background tab hibernation ($dt = 10.0\text{s}$); verifies that the delta clamp prevents entity teleports beyond collision bounds.
- **T2.3: Sandboxed Iframe Storage Insecurity**: Simulates iframe environments where `localStorage` access throws `SecurityError: The operation is insecure`; verifies zero unhandled exceptions and seamless in-memory fallback.
- **T2.4: Particle Pool Overload & Memory Bounds**: Injects 5,000 continuous particle spawn requests; verifies that the particle pool recycles oldest entities and never exceeds memory bounds ($\le 500$ entities), preventing garbage collection stutter.
- **T2.5: Mobile Multi-Touch & Gesture Interference**: Verifies that touch handlers configure `{ passive: false }` where `e.preventDefault()` is invoked and enforce `touch-action: none` to prevent browser pinch-zoom and pull-to-refresh traps.

### 3.3 Tier 3: Cross-Feature Interactions (Pairwise Subsystem Synergy)
Verifies that interconnected modules function harmoniously under dynamic load:
- **T3.1: Web Audio + Global Mute Interception**: Verifies that receiving a `NEXORA_SDK_MUTE_TOGGLE` message immediately suppresses all master and SFX gain nodes without desynchronizing active sound clocks.
- **T3.2: Particle Bursts + Screen Shake on Entity Impacts**: Verifies that collision events synchronously trigger both visual particle cascades and trauma-squared camera displacement.
- **T3.3: Floating Score Popups + Telemetry Reporting**: Verifies that scoring events spawn visual floating numbers while simultaneously queuing `NEXORA_HIGHSCORE` / `NEXORA_GAME_XP` postMessage telemetry.
- **T3.4: Clamped Delta Time + Particle Velocity Integration**: Verifies that particle physics equations (`p.x += p.vx * dt`) cleanly consume clamped $dt$, ensuring consistent trail length across high-refresh (144Hz) and low-refresh (30Hz) displays.
- **T3.5: Mobile Touch Controls + Input Buffering**: Verifies that rapid mobile tap impulses correctly register inside the 150ms input buffer, enabling jump actions to execute cleanly immediately upon landing.

### 3.4 Tier 4: Real-World Scenarios & Workload Journeys
Simulates complete, realistic user interaction journeys across diverse device profiles:
- **T4.1: S-Tier Flagship Readiness Audit**: Rigorously evaluates flagship titles (`cyber-runner`, `galaxy-dash`, `neon-drift-3d`, `neon-drops`, `quantum-flapper`) against all 7 game feel criteria.
- **T4.2: Full Catalog Swarm Readiness & Gap Scorecard**: Scans all 50 catalog titles, grouping results by Milestone Swarm (M2 Action, M3 Shooters, M4 Racing, M5 Kinetic, M6 Reflex, M7 Physics, M8 Strategy) to guide parallel worker subagents.
- **T4.3: Full Game Lifecycle & Replay Loop**: Mounts game in sandbox $\to$ performs simulated gameplay inputs $\to$ collects points & triggers screen shake $\to$ triggers game over $\to$ verifies persistent score submission $\to$ restarts cleanly without memory accumulation.
- **T4.4: Viewport & Device Containment**: Verifies responsive canvas adaptation across desktop (1920x1080), tablet (768x1024), and mobile (375x667) without horizontal scroll bleed or broken aspect ratios.
- **T4.5: Multi-Game Endurance Stress Run**: Consecutively boots and unmounts 10 catalog games in sequence, asserting that 100% of AudioContext instances are closed, all animation frames are canceled, and zero unhandled exceptions escape.

---

## 4. Test Suite Inventory

| Script Path | Purpose | Execution Command | Target Coverage |
| :--- | :--- | :--- | :--- |
| `scripts/test-game-feel.js` | **E2E Game Feel & R1–R6 Checker** | `node scripts/test-game-feel.js` | All 50 catalog games across 7 game feel criteria, 4 tiers, and milestone scorecards. |
| `scripts/test-codebase.js` | **Syntax, Schema & Database QA** | `node scripts/test-codebase.js` | 900 checks verifying database registration, metadata completeness, and vm.Script compilation. |
| `scripts/test-games-qa.js` | **Structural Shell & SDK Compliance** | `node scripts/test-games-qa.js` | 401 checks verifying viewport tags, canvas elements, and SDK handshake strings. |
| `scripts/test-monetization.js` | **Ad Envelope & CSP Validation** | `node scripts/test-monetization.js` | 51 checks verifying zero-CLS ad slots, affiliate fallbacks, and CSP headers. |
| `scripts/test-e2e.js` | **Headless Sandbox Boot Matrix** | `node scripts/test-e2e.js` | 284 checks across 4 tiers + 50-game headless DOM/WebAudio boot audit. |
| `tests/games-qa.spec.js` | **Playwright Browser E2E** | `npm run test:browser` | 59 live browser tests verifying iframe boots, touch events, and unmount purges. |

---

## 5. Test Execution Commands & Pass/Fail Semantics

### Standard Verification Commands
```bash
# 1. Run the Game Feel Verification Runner (Development Mode with Actionable Scorecard)
node scripts/test-game-feel.js

# 2. Run the Game Feel Verification Runner in Strict CI Mode (Fails on Any Catalog Gap)
node scripts/test-game-feel.js --strict

# 3. Run the Comprehensive Fast-Feedback CI Suite (1,636+ checks in ~2.5s)
npm test

# 4. Run the Full Headless Browser Test Suite via Playwright
npm run test:browser
```

### Exit Code & Quality Gate Conventions
- **`node scripts/test-game-feel.js` (Default Swarm Mode)**:
  - Scans all 50 catalog games and outputs a structured matrix showing passes and gaps.
  - Returns exit code `0` during active swarm development to permit progressive implementation reporting, while outputting clear remediation priorities per milestone.
- **`node scripts/test-game-feel.js --strict` (Milestone 9 Quality Gate)**:
  - Enforces 100% compliance across all 50 titles.
  - Returns exit code `0` only when 50/50 games satisfy all 7 game feel criteria (350/350 points).
  - Returns exit code `1` if any game has an unresolved game feel defect.
- **`npm test`**:
  - Executes `test-codebase.js`, `test-games-qa.js`, `test-monetization.js`, and `test-e2e.js`.
  - Must maintain 100% PASS rate (exit code `0`) across all 1,636 checks at all times.
