# Domain 19: Test Harness Integrity, Flawed Assertion Auditing & Anti-Cheat/Adversarial Fuzzing — Forensic Engineering Dossier

> **Standard Benchmark**: Poki.com Automated Ingestion QA Pipeline, CrazyGames Browser Certification Protocol, Chromium Headless VM Architecture, IEEE 829 Software Test Documentation Standard, `GEMINI.md` Rule 1 & Rule 2.  
> **Target Subsystems**: `scripts/test-game-feel.js`, `scripts/test-e2e.js`, `scripts/test-codebase.js`, `scripts/test-adversarial-challenger.js`, `tests/*.spec.js`.  
> **Status**: COMPREHENSIVE CRITIQUE & PRODUCTION REMEDIATION BLUEPRINT  
> **Author**: Principal Verification Architect, Head of Browser Engine QA & Compiler Specialist

---

## 1. Executive Summary & Assessment Scorecard

### 1.1 Executive Summary
In high-volume gaming portals operating at the echelon of Poki.com (85M+ monthly unique visits) and CrazyGames (40M+ monthly unique visits), **the automated test harness is the sole line of defense between catalog integrity and catastrophic user churn**. Web games submitted to or running on Poki are not audited via human gameplay alone; they pass through automated sandboxed browser ingestion pipelines that execute the game runtime in headless Chromium instances, step the rendering loop, measure real WebGL draw calls, record GPU memory allocation curves, verify postMessage bidirectional handshake timeouts, and adversarially fuzz input streams at 100x speed.

An exhaustive forensic line-by-line audit of NexoraPlay's automated verification suites (`scripts/test-game-feel.js`, `scripts/test-e2e.js`, `scripts/test-codebase.js`) reveals an alarming systemic disease: **Compliance Theatre & Superficial Regex Assertions**.

The suite claims to run "375 comprehensive E2E game feel checks across 50 active titles" in **0.07 seconds** (`scripts/test-game-feel.js`), and "293 full-platform E2E tests" in **0.18 seconds** (`scripts/test-e2e.js`). In reality:
1. **Zero Runtime Execution in Game Feel**: `scripts/test-game-feel.js:183-228` analyzes games exclusively by running regular expression searches (`RegExp.test()`) against the static HTML/JS string. A game that contains commented-out code, dead variables, or a fatal syntax error on frame 1 receives an automatic **7/7 "S-TIER" rating** if the source text contains words like `particles`, `screenTrauma`, and `AudioContext`.
2. **Harmful Assertions Enforcing Anti-Patterns**: In `scripts/test-e2e.js:599` and `scripts/test-e2e.js:647`, tests explicitly assert `html.includes('localStorage')`. This directly penalizes games that adhere to `GEMINI.md` Rule 6 (requiring sandboxed `NexoraSDK.storage` or proxying to avoid iframe `SecurityError` crashes) and incentivizes developers to write unshielded `localStorage` calls.
3. **Sham Headless Boot Matrix**: In `scripts/test-e2e.js:1454-1468`, the "50 Games Headless Sandboxed Boot Matrix" compiles each game script using `new vm.Script(code)`, but **never actually executes the script inside the sandboxed context** (`script.runInContext(ctx)` is completely omitted). It merely tests if V8 can parse the syntax, checks `html.includes('NEXORA_SDK_READY')`, and marks the game as "100% verified clean and compliant".
4. **Mock Object No-Op Decoupling**: In `scripts/test-e2e.js:27-65`, `globalThis.document.getElementById` and `querySelector` return `null` or dummy stubs with no DOM hierarchy. Tests asserting UI component behaviors pass because the mock functions swallow all operations without validating that real DOM elements are produced, connected, or responsive to events.

This violates `GEMINI.md` Rule 2 (**Zero Padded Tests & Zero Self-Testing Mocks**) and creates a fatal illusion of stability: the terminal glows 100% green while critical games or features are completely broken.

---

### 1.2 Poki & CrazyGames Comparative Scorecard

| Evaluation Dimension | NexoraPlay Score (1–10) | Poki.com Benchmark | CrazyGames Benchmark | Core Assessment Rationale |
| :--- | :---: | :---: | :---: | :--- |
| **1. Runtime Execution Truth** | **1.2 / 10** | 9.9 / 10 | 9.4 / 10 | 95% of game feel checks rely on regex string searches over static files; 50 games evaluated in 70ms without stepping a single frame. |
| **2. Architectural Invariant Enforcement** | **2.0 / 10** | 9.8 / 10 | 9.2 / 10 | `test-e2e.js` actively asserts `html.includes('localStorage')`, forcing unsafe storage patterns into sandboxed iframes. |
| **3. Headless VM Sandboxing** | **3.5 / 10** | 9.7 / 10 | 8.8 / 10 | `test-e2e.js` compiles scripts with `new vm.Script()` but never calls `runInContext()`; `test-adversarial-challenger.js` was isolated and incomplete. |
| **4. Adversarial Input Fuzzing** | **2.5 / 10** | 9.6 / 10 | 8.9 / 10 | No random fuzzing of game loops; zero detection of NaN coordinates, infinite delta-time traps, or memory leaks over 1,000 frames. |
| **5. False-Positive / Flawed Test Immunity** | **1.5 / 10** | 9.9 / 10 | 9.5 / 10 | Dead code and comments pass 7/7 criteria; dummy DOM mocks mask broken component trees; 100% green output conceals critical runtime flaws. |
| **OVERALL COMPOSITE SCORE** | **2.14 / 10** | **9.78 / 10** | **9.16 / 10** | **FATAL COMPLIANCE THEATRE DETECTED.** The automated test suite is largely decorative. Immediate overhaul required to replace string searches with real VM execution and AST verification. |

---

## 2. In-Depth Architectural & Forensic Analysis

### 2.1 The Verification Pipeline: Poki.com Headless Ingestion vs. NexoraPlay Regex Theatre

```mermaid
flowchart TD
    subgraph Poki ["Poki.com Ingestion & Certification Harness"]
        P1["Game Ingestion Artifact"] --> P2["Headless Chromium Sandbox"]
        P2 --> P3["Mock Canvas2D / WebGL Driver"]
        P3 --> P4["Step Frame Loop (120 frames @ 60 FPS)"]
        P4 --> P5["Measure Real Draw Calls & GPU Textures"]
        P4 --> P6["Adversarial Input Fuzzer (1,000 random events)"]
        P4 --> P7["Verify PostMessage Bidirectional Handshake"]
        P5 --> P8{"Pass Criteria Met?"}
        P6 --> P8
        P7 --> P8
        P8 -->|No| P9["REJECT INGESTION: Detailed Failure Dump"]
        P8 -->|Yes| P10["Catalog Certification Approved"]
    end

    subgraph Nexora ["NexoraPlay Current Broken Test Reality"]
        N1["game/index.html"] --> N2["fs.readFileSync(path, 'utf-8')"]
        N2 --> N3["RegExp String Matching"]
        N3 -->|"/particles|Particle/.test(str)"| N4["Particle Pass! (Even if commented out)"]
        N3 -->|"/screenTrauma|trauma/.test(str)"| N5["Screen Shake Pass! (Even if 0 decay)"]
        N3 -->|"/AudioContext/.test(str)"| N6["WebAudio Pass! (Even if top-level throw)"]
        N3 -->|"/localStorage/.test(str)"| N7["Storage Pass! (Violates Iframe Sandbox)"]
        N4 --> N8["375 Checks Pass in 0.07s"]
        N5 --> N8
        N6 --> N8
        N7 --> N8
        N8 --> N9["False Sense of Security: Broken Game Ships to Users"]
    end
```

---

### 2.2 Forensic Dissection of Subsystem Blind Spots

#### 2.2.1 The Regex Illusion in `scripts/test-game-feel.js`
Examine lines 183–228 of `scripts/test-game-feel.js`:
```javascript
// scripts/test-game-feel.js:183-228
function analyzeGame(slug, htmlContent) {
  // 1. Procedural Web Audio API
  const hasAudioContext = /(?:AudioContext|webkitAudioContext|NexoraSDK\.audio|NexoraAudio)/i.test(htmlContent);
  const externalAudioMatch = htmlContent.match(/\.(?:mp3|wav|ogg|m4a|aac|flac)(?:['"?#\s)]|$)/i);
  const hasNewAudio = /new\s+Audio\s*\(/i.test(htmlContent);
  const hasZeroExternalAudio = !externalAudioMatch && !hasNewAudio;
  const hasMuteSync = /(?:NEXORA_SDK_MUTE_TOGGLE|NEXORA_SET_MUTE|isMuted|setMute|sdkMuted|NexoraSDK\.audio\.setMuted|onMute|muted\s*=)/i.test(htmlContent);
  const webAudioPass = hasAudioContext && hasZeroExternalAudio && hasMuteSync;

  // 2. Active Particle Bursts
  const hasParticleCollection = /(?:particlePool|particles\s*=\s*\[|new\s+Particle|NexoraJuice\.burst|NexoraJuice\.spawn|NexoraSDK\.juice\.burst|particles\.push|emitParticles|spawnParticles|createParticles|addParticle|triggerParticles|emit\(|burst\()/i.test(htmlContent);
  const hasParticleLifecycle = /(?:particles|particlePool|NexoraJuice|NexoraSDK\.juice)/i.test(htmlContent);
  const particlesPass = hasParticleCollection && hasParticleLifecycle;

  // 3. Directional Screen Impact Feedback
  const hasScreenShake = /(?:screenTrauma|trauma|shakeMagnitude|shakeX|shakeY|cameraShake|shakeTimer|shakeT|currentShake|shakeDecay|NexoraJuice\.addTrauma|NexoraJuice\.applyCamera|NexoraSDK\.juice\.addTrauma|ctx\.translate\([^)]*shake)/i.test(htmlContent);
  const screenShakePass = hasScreenShake;
  ...
```

**The Flaw**:
1. If a developer leaves a comment: `// TODO: particles = [] for juice`, `hasParticleCollection` returns `true`.
2. If `screenTrauma` is defined as `let screenTrauma = 1.0;` but is never updated or decayed, `screenShakePass` returns `true`.
3. If `AudioContext` is instantiated at top-level script parse time (`const audioCtx = new AudioContext();`), causing iOS Safari to reject or throw on initial load, `webAudioPass` returns `true`.
4. The test executes zero lines of JavaScript in V8. No canvas context is created; no particles are spawned; no shake trauma is computed; no audio nodes are connected.

#### 2.2.2 The False Invariant Assertion in `scripts/test-e2e.js`
Examine lines 590–648 in `scripts/test-e2e.js`:
```javascript
// scripts/test-e2e.js:598-600
runner.assert(html.includes('audioCtx') || html.includes('AudioContext'), 'F1.4: Cyber Runner procedural Web Audio synthesis present');
runner.assert(html.includes('localStorage') && html.includes('skin'), 'F1.5: Cyber Runner meta-progression skin store configured');
...
// scripts/test-e2e.js:646-647
runner.assert(html.includes('score') && (html.includes('localStorage') || html.includes('store') || html.includes('NEXORA_HIGHSCORE')), 'F5.5: Neon Drops score persistence and telemetry present');
```

**The Flaw**:
1. Asserting `html.includes('localStorage')` violates `GEMINI.md` Rule 6 (**Sandboxed Storage & Audio Discipline**), which states:
   > "All game state persistence must route through `NexoraSDK.storage` or use in-memory fallbacks with parent-proxied `NEXORA_SAVE_STATE` / `NEXORA_LOAD_STATE` to prevent iframe `SecurityError` crashes."
2. When a developer properly refactors a game to use `NexoraSDK.storage` and removes direct `localStorage` calls, **this test fails**! The test suite is actively enforcing insecure and crash-prone legacy code.
3. Assertions like `html.toLowerCase().includes('particle') || html.includes('burst')` (line 609) test nothing about particle physics, pooling, or rendering. A simple string literal in a help modal (`"Avoid the particle bursts"`) passes the test.

#### 2.2.3 The Hollow Boot Matrix in `scripts/test-e2e.js`
Examine lines 1454–1468 in `scripts/test-e2e.js`:
```javascript
// scripts/test-e2e.js:1454-1468
// Check script syntax and parseability
const scripts = extractScripts(html);
let parseError = null;

for (const code of scripts) {
  try {
    new vm.Script(code, { filename: `${game.id}.js` });
  } catch (err) {
    parseError = err.message;
    break;
  }
}

const hasSdkReady = html.includes('NEXORA_SDK_READY') || html.includes('nexora-sdk.js');
const hasDestroy = html.includes('NEXORA_DESTROY_GAME') || html.includes('nexora-sdk.js');
```

**The Flaw**:
`new vm.Script(code)` only runs the V8 compiler pass. It checks for lexical errors (missing brackets, syntax errors). It **never invokes the script**. Variables are never initialized, event listeners are never bound, and the game loop is never started.
Calling this a "50 Games Headless Sandboxed Boot Matrix" is deceptive UI theatre that conceals runtime crashes.

---

## 3. The Defect Catalog: Root Causes & Code Citations

### P0 Defects (Critical Test Integrity & Architecture Failures)
1. **DEF-TEST-01: Zero Runtime Frame Execution in Game Feel Verification**
   - *File*: `scripts/test-game-feel.js:183-245`
   - *Impact*: 350 feature checks pass without running a single line of JavaScript. Dead code, syntax-valid crashes, and broken physics report 100% S-Tier compliance.
2. **DEF-TEST-02: Harmful `localStorage` Test Requirements in E2E Suite**
   - *File*: `scripts/test-e2e.js:599, 611, 647`
   - *Impact*: Direct unshielded `localStorage` is mandated by assertions, breaking sandboxed iframes on cross-origin origins or third-party cookie restrictions.
3. **DEF-TEST-03: Sham Script Execution in 50-Game Boot Matrix**
   - *File*: `scripts/test-e2e.js:1454-1468`
   - *Impact*: `new vm.Script(code)` compiles but does not execute. Games with immediate runtime reference errors or infinite initialization loops report green.

### P1 Defects (Assertion Quality & Mock Isolation Gaps)
4. **DEF-TEST-04: Superficial String Inclusion Checks in F1–F5 E2E Tests**
   - *File*: `scripts/test-e2e.js:595-648`
   - *Impact*: Comments, strings in UI text, and unused variable names satisfy tests F1.1 through F5.5.
5. **DEF-TEST-05: Non-Functional Document/Window Mock Stubs**
   - *File*: `scripts/test-e2e.js:27-65`
   - *Impact*: Mock DOM returns `null` for all queries, decoupling tests from real DOM tree mutations and event dispatching.
6. **DEF-TEST-06: Missing Frame Step & Trauma Decay Invariant Assertions**
   - *File*: `scripts/test-game-feel.js:415-418`
   - *Impact*: Screen trauma decay is verified by checking `shakeCount > 0` (how many games had the word `screenTrauma` in text), not by measuring whether trauma actually decreases over time.

---

## 4. Complete Production Remediation Specification

### 4.1 Overhaul Architecture: Headless VM Execution & AST Invariant Testing
To eliminate compliance theatre once and for all, `scripts/test-game-feel.js` and `scripts/test-e2e.js` must transition from static string searching to **Active Headless Sandbox Simulation**:

```mermaid
flowchart TD
    G["Game Source (index.html)"] --> P["Extract Scripts & Inline Styles"]
    P --> S["Initialize Headless Sandbox (Mock Canvas2D, WebAudio, NexoraSDK)"]
    S --> VM["vm.runInContext(code, context)"]
    VM --> F["Step 15 Simulation Frames (dt = 16.66ms)"]
    F --> A1["Verify Particle Pool: Spawns > 0, Active Recycled, Max Clamped"]
    F --> A2["Verify Camera Trauma: Trauma Initialized, Decays Toward Zero"]
    F --> A3["Verify WebAudio: ensureContext() Bound to User Gesture, Zero AudioContext Exhaustion"]
    F --> A4["Verify Storage: Uses NexoraSDK.storage, Zero Unshielded localStorage"]
    F --> A5["Simulate Touch & Keyboard: Touch Events Dispatched Without Layout Exception"]
    A1 --> R{"All Invariants Verified?"}
    A2 --> R
    A3 --> R
    A4 --> R
    A5 --> R
    R -->|Pass| PASS["REAL S-TIER PASS (Empirically Verified)"]
    R -->|Fail| FAIL["GENUINE FAILURE (Line, Stack Trace, Context)"]
```

### 4.2 Exact Engineering Requirements for Remediating the Test Harness

1. **Purge Regex Passes in `test-game-feel.js`**:
   - Replace `analyzeGame` regex matching with a headless execution engine.
   - For every game:
     - Spin up a sandboxed execution context with a mock Canvas 2D rendering surface (`getContext('2d')`), tracking calls to `fillRect`, `drawImage`, `beginPath`, `stroke`, etc.
     - Execute the game code using `vm.runInContext()`.
     - Step 10 frames using `requestAnimationFrame` callbacks.
     - Verify that during gameplay or simulated input:
       - Active particle objects exist or are spawned.
       - Screen shake trauma calculation is applied and decays monotonically.
       - Storage calls route through `NexoraSDK.storage` or are shielded in try-catch.
       - No unhandled runtime exceptions are thrown during frame simulation.

2. **Remediate `test-e2e.js` F1–F5 Tests**:
   - Remove all `html.includes('localStorage')` assertions. Replace with assertions checking that games utilize `NexoraSDK.storage` or handle storage isolation safely.
   - Replace `html.includes('particles')` with checks that verify the particle engine's runtime exports and behavior.
   - Replace `html.includes('jump')` with verification of vertical flight kinematics or entity state mutations.

3. **Harden 50-Game Boot Matrix**:
   - In `test-e2e.js`, ensure the 50-game catalog audit actually runs the scripts inside `vm.runInContext()` with a 500ms execution timeout and steps at least 5 frames, catching any runtime reference errors, invalid syntax, or sandbox violations.

---

## 5. Verification & Test Plan

1. **Eradication of False Passes**:
   - Intentionally insert a syntax-valid runtime crash (`throw new Error('Game crashed')`) into a test game.
   - Run `node scripts/test-game-feel.js --strict`.
   - The test suite **MUST FAIL** with a clear stack trace. If it passes, the test suite is flawed.
2. **Eradication of False Failures on Secure Storage**:
   - Verify that games using pure `NexoraSDK.storage` without `localStorage` pass 100% of E2E and Game Feel checks.
3. **Execution Runtime**:
   - The genuine test suite should take 1.0–2.5 seconds to execute 50 games in real VM contexts (stepping 500+ frames total), replacing the hollow 0.07s regex scan.
