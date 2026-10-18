# Nexora SDK, Web Audio & "Juice It or Lose It" Game Feel Architecture Analysis

**Prepared by**: Survey Explorer 2 (SDK & Audio/Juice Pipeline Explorer)  
**Target Platform**: NexoraPlay Web Arcade (`c:\AntigravityProjects\NexoraLabsPortal`)  
**Scope**: 50 Active Catalog Games (`games/active/*`), Shared Engines (`games/shared/*`), Portal Sandbox & Message Routing (`portal/pages/GamePlayer.js`), Storage Security, Procedural Synthesis, and 60fps Game Feel Suite.  
**Date**: 2026-10-18  

---

## Executive Summary

To elevate all 50 catalog games into S-tier, Poki-grade titles, we performed an exhaustive forensic inspection of the Nexora SDK event lifecycle, sandboxed iframe communication, storage security exceptions, procedural Web Audio architecture, and the "Juice It or Lose It" Game Feel Suite.

### Key Discoveries & Architectural Gaps
1. **Shared Engine Disconnect**: While all 50 active games contain `<script src="/games/shared/nexora-sdk.js"></script>`, **0 out of 50 active games currently import `nexora-audio.js`, `nexora-juice.js`, or `nexora-touch.js`**. Instead, games maintain inconsistent, duplicate inline implementations.
2. **Game Feel Deficit**:
   - Only **1 out of 50 games** (`neon-drops`) implements squash-and-stretch.
   - Only **5 out of 50 games** implement floating score text.
   - Only **12 out of 50 games** implement screen shake.
   - Only **23 out of 50 games** implement particle systems.
   - **0 out of 50 games** implement input buffering or coyote time.
   - **0 out of 50 games** implement strict 16:9 responsive canvas letterboxing.
3. **Storage Quota & Sandbox Vulnerability**:
   `portal/pages/GamePlayer.js` securely handles `NEXORA_SAVE_STATE` and `NEXORA_LOAD_STATE` with a 100KB quota proxying to the host's `localStorage`. However, `games/shared/nexora-sdk.js` lines 82-113 only interact directly with `global.localStorage`. In sandboxed iframe environments where `allow-same-origin` is omitted or in third-party privacy contexts, direct `localStorage` access throws a fatal `SecurityError`. A unified in-memory fallback proxying to postMessage is mandatory.
4. **Audio Engine Opportunities**:
   The existing `nexora-audio.js` provides high-quality procedural SFX and a 16-step BGM sequencer. However, it lacks native streak/combo pitch transposition (`Math.pow(1.05946, streak)`), death cascades, and hit thuds. Furthermore, duplicate oscillator creation in games bypasses master gain controls.
5. **Architectural Recommendation**:
   Rather than forcing 50 games to manage 4 separate script tags with fragile dependency ordering, **unify and enrich `games/shared/nexora-sdk.js` to expose `NexoraSDK.audio`, `NexoraSDK.juice`, and `NexoraSDK.touch` as zero-dependency built-in subsystems**, while retaining backwards compatibility for standalone script imports.

---

## 1. Portal & Sandboxed Game Communication Architecture

### 1.1 Iframe Sandbox Configuration
In `portal/pages/GamePlayer.js` (lines 212–219), games are mounted inside an iframe with the following attributes:
```html
<iframe 
  src="${this.game.src}" 
  class="game-iframe" 
  id="nexora-game-frame"
  sandbox="allow-scripts allow-same-origin allow-pointer-lock"
  allow="fullscreen; gamepad; autoplay"
  allowfullscreen
></iframe>
```
- **Origin & Security Context**: Because sandboxed iframes can resolve to `origin: "null"` depending on hosting headers, subdomains, or browser privacy modes (e.g. Incognito / Safari ITP), `GamePlayer.js` validates inbound messages using window identity rather than `event.origin`:
  ```javascript
  // portal/pages/GamePlayer.js (Line 964)
  if (event.source !== this.iframeElement?.contentWindow) {
    return;
  }
  ```

### 1.2 Authoritative SDK Event Lifecycle Matrix
The communication protocol is standardized in `games/shared/protocol.js` (`PROTOCOL_VERSION = '2.0.0'`). All messages follow the envelope format `{ type, payload: { ... }, timestamp }` with backwards-compatible root property fallbacks.

| Event Constant | Direction | Payload Schema | Portal Behavior (`GamePlayer.js`) | Game Expected Behavior |
| :--- | :--- | :--- | :--- | :--- |
| `NEXORA_SDK_READY` | Game &rarr; Portal | `{ gameId, version }` | Dismisses `#player-loading-overlay`, records load duration telemetry. | Dispatched immediately upon SDK initialization. |
| `NEXORA_GAME_READY` | Game &rarr; Portal | `{ gameId, version }` | Alternative handshake for game readiness. | Emitted when first game frame is drawn. |
| `NEXORA_GAMEPLAY_START` | Game &rarr; Portal | `{ gameId }` | Starts speedrun timer, dismisses `NextGameDrawer`. | Emitted when player starts a run/round. |
| `NEXORA_GAMEPLAY_STOP` | Game &rarr; Portal | `{ gameId }` | Halts speedrun timer. | Emitted when game pauses or ends. |
| `NEXORA_HIGHSCORE` | Game &rarr; Portal | `{ score: number, gameId }` | Validates integer score, checks Friend Challenge target, saves personal best to host storage, triggers neon toast. | Emitted when high score is achieved or at game over. |
| `NEXORA_SUBMIT_SCORE` | Game &rarr; Portal | `{ score: number, gameId }` | Legacy alias for `NEXORA_HIGHSCORE`. | Provided for backwards compatibility. |
| `NEXORA_GAME_XP` | Game &rarr; Portal | `{ xp: number, gameId }` | Clamps XP and invokes `window.addPlayerXp()`. | Emitted on milestone completions or game over. |
| `NEXORA_LEVEL_COMPLETE` | Game &rarr; Portal | `{ level, score, xp, gameId }` | Awards level score & XP without triggering game-over exit drawer. | Emitted by stage/puzzle games on clearing a level. |
| `NEXORA_GAME_OVER` | Game &rarr; Portal | `{ score, xp, gameId }` | Records analytics, awards round XP, opens `NextGameDrawer`. | Emitted on player death/game over. |
| `NEXORA_SAVE_STATE` | Game &rarr; Portal | `{ state: Object }` | Validates `JSON.stringify(state).length <= 102400` (100KB quota), saves to `nexora_savestate_${gameId}`. | Emitted whenever game saves persistent progression/upgrades. |
| `NEXORA_LOAD_STATE` | Game &rarr; Portal | `{}` | Reads `nexora_savestate_${gameId}`, replies with `NEXORA_STATE_LOADED` & `NEXORA_LOAD_STATE`. | Emitted on game startup to request persisted data. |
| `NEXORA_STATE_LOADED` | Portal &rarr; Game | `{ state: Object \| null }` | Response payload containing previously persisted state object. | Game hydrates player coins, upgrades, and high scores. |
| `NEXORA_SDK_MUTE_TOGGLE`| Portal &rarr; Game | `{ isMuted: boolean }` | Dispatched when user clicks mute button or hits `Shift+M`. | Mutes/unmutes audio immediately. |
| `NEXORA_SET_MUTE` / `NEXORA_MUTE_AUDIO` | Portal &rarr; Game | `{ isMuted: boolean }` | Aliases for mute toggle. | Handled identically to `NEXORA_SDK_MUTE_TOGGLE`. |
| `NEXORA_PAUSE_GAME` | Portal &rarr; Game | `{}` | Dispatched when share modal, pause menu, or tab loses focus. | Suspends RAF and pauses audio. |
| `NEXORA_RESUME_GAME` | Portal &rarr; Game | `{}` | Dispatched when modal closes or tab regains focus. | Resumes RAF and resumes audio if unmuted. |
| `NEXORA_RESTART_GAME` | Portal &rarr; Game | `{}` | Dispatched from portal HUD restart button. | Triggers soft reset of game round. |
| `NEXORA_REQUEST_SCREENSHOT` | Portal &rarr; Game | `{}` | Dispatched by `ShareCardModal.js` when player clicks share. | Captures active canvas via `.toDataURL()` and replies. |
| `NEXORA_SCREENSHOT_CAPTURED` | Game &rarr; Portal | `{ dataUrl, gameId }` | Passes captured image to `ShareCardModal`. | Emitted by game after reading canvas data. |
| `NEXORA_CHALLENGE_INIT` | Portal &rarr; Game | `{ seed, targetScore, challenger }` | Seeds game PRNG for deterministic viral challenges. | Initializes level generation with seeded PRNG. |
| `NEXORA_DESTROY_GAME` | Portal &rarr; Game | `{}` | Dispatched before unmounting game iframe. | Purges WebGL contexts, wipes 2D canvas, closes AudioContext, clears all timers & RAFs. |

---

## 2. Safe Persistence Architecture (In-Memory Fallback & Quota Proxying)

### 2.1 The Sandbox `SecurityError` Vulnerability
In standard web browsers, accessing `window.localStorage` inside a sandboxed iframe without `allow-same-origin` or in third-party partition mode throws an immediate fatal exception:
```
SecurityError: Failed to read the 'localStorage' property from 'Window': Access is denied for this document.
```
Even evaluating `typeof window.localStorage` or `window.localStorage !== null` can throw in aggressive sandbox environments. Any unprotected game script referencing `localStorage.getItem()` crashes immediately before rendering the first frame.

### 2.2 Portal-Side Persistence Handling
In `portal/pages/GamePlayer.js` (lines 1037–1073), the host portal provides an authoritative persistent proxy:
1. **Saving (`NEXORA_SAVE_STATE`)**:
   ```javascript
   case 'NEXORA_SAVE_STATE': {
     try {
       const state = data.payload ? data.payload.state : data.state;
       if (state) {
         const str = JSON.stringify(state);
         if (str.length <= 102400) { // Enforces strict 100 KB quota
           localStorage.setItem(`nexora_savestate_${this.game.id}`, str);
         }
       }
     } catch (e) {
       console.warn('Nexora: unable to save game state', e);
     }
   }
   ```
2. **Loading (`NEXORA_LOAD_STATE`)**:
   ```javascript
   case 'NEXORA_LOAD_STATE': {
     let stateObj = null;
     try {
       const savedState = localStorage.getItem(`nexora_savestate_${this.game.id}`);
       stateObj = savedState ? JSON.parse(savedState) : null;
     } catch (e) {
       stateObj = null;
     }
     if (this.iframeElement && this.iframeElement.contentWindow) {
       this.iframeElement.contentWindow.postMessage({
         type: 'NEXORA_STATE_LOADED',
         payload: { state: stateObj },
         state: stateObj
       }, '*');
       this.iframeElement.contentWindow.postMessage({
         type: 'NEXORA_LOAD_STATE',
         payload: { state: stateObj },
         state: stateObj
       }, '*');
     }
   }
   ```

### 2.3 Required SDK-Side Storage Engine Specification
Currently, `games/shared/nexora-sdk.js` lines 82-113 only attempt to wrap `global.localStorage` with a local try/catch. If `localStorage` is blocked, it simply returns `fallback` and never persists data across sessions or notifies the portal.

The SDK storage implementation must be upgraded to a **three-tier safe persistence strategy**:
1. **Tier 1 (Probe & In-Memory Store)**: Probe `window.localStorage` inside a guarded try/catch. If inaccessible or throwing, transparently fall back to an internal in-memory dictionary `this._memStore = {}`.
2. **Tier 2 (Portal Proxying)**: On any `set(key, value)` call, immediately serialize and dispatch `NEXORA_SAVE_STATE` with `{ state: this._memStore }` to `window.parent`.
3. **Tier 3 (Hydration Handshake)**: On boot, dispatch `NEXORA_LOAD_STATE`. When `NEXORA_STATE_LOADED` arrives, hydrate `this._memStore` and notify registered state listeners via `NexoraSDK.onStateLoaded(callback)`.

```javascript
class NexoraStorageEngine {
  constructor(gameId) {
    this.gameId = gameId;
    this.mem = {};
    this.hasLS = false;
    this._probeLocalStorage();
  }

  _probeLocalStorage() {
    try {
      if (typeof window !== 'undefined' && 'localStorage' in window && window.localStorage !== null) {
        const k = '__nexora_probe__';
        window.localStorage.setItem(k, k);
        window.localStorage.removeItem(k);
        this.hasLS = true;
      }
    } catch (e) {
      this.hasLS = false;
    }
  }

  get(key, fallback = null) {
    if (this.hasLS) {
      try {
        const raw = window.localStorage.getItem(`nexora_${this.gameId}_${key}`);
        if (raw !== null) return JSON.parse(raw);
      } catch (e) {}
    }
    return key in this.mem ? this.mem[key] : fallback;
  }

  set(key, value) {
    this.mem[key] = value;
    if (this.hasLS) {
      try {
        window.localStorage.setItem(`nexora_${this.gameId}_${key}`, JSON.stringify(value));
      } catch (e) {}
    }
    // Proxy to portal host
    try {
      if (typeof window !== 'undefined' && window.parent && window.parent !== window) {
        window.parent.postMessage({
          type: 'NEXORA_SAVE_STATE',
          payload: { state: this.mem, gameId: this.gameId },
          state: this.mem
        }, '*');
      }
    } catch (e) {}
    return true;
  }
}
```

---

## 3. Procedural Web Audio API Soundscape Architecture

### 3.1 Strict Zero External Audio File Constraint
To guarantee sub-second boot times, offline PWA compliance (`sw.js`), and zero 404 asset failures, no game may request `.mp3`, `.wav`, or `.ogg` files over the network. Every sound effect and ambient soundtrack must be generated procedurally via the Web Audio API using:
- `OscillatorNode` (waveforms: `'sine'`, `'triangle'`, `'square'`, `'sawtooth'`)
- `GainNode` with exponential decibel decay envelopes (`exponentialRampToValueAtTime`)
- `BiquadFilterNode` (`'lowpass'`, `'bandpass'`, `'highpass'`)
- Procedural `AudioBufferSourceNode` filled with randomized noise math for crunchy explosions and hi-hats.

### 3.2 Synthesizer Architecture & Psychological Audio Signatures

#### 1. Punchy Retro Lasers
Sawtooth waveform sweeping rapidly downward to create sharp, cutting arcade punch:
- Base frequency: 880Hz &rarr; 110Hz over 0.12s.
- Gain envelope: 0.35 &rarr; 0.001 exponentially over 0.12s.

#### 2. Resonant Hit Thuds
Triangle wave starting at punch frequency and dropping into sub-bass:
- Frequency sweep: 200Hz &rarr; 35Hz over 0.09s.
- Gain envelope: 0.4 &rarr; 0.01 exponentially over 0.09s.

#### 3. Cascading Particle & Shrapnel Explosions
Dual-layer architecture:
- Layer A: Mathematical white-noise buffer passed through an exponentially closing low-pass filter (900Hz &rarr; 60Hz over 0.4s).
- Layer B: Sub-bass sine boom oscillator sweeping 120Hz &rarr; 28Hz over 0.4s to provide visceral low-end rumble.

#### 4. Combo & Streak Psychological Pitch Shifting
To trigger escalating dopamine feedback during chains, multipliers, and coin streaks:
- Base formula:
  $$\text{frequency} = f_0 \times 2^{\frac{\text{streak}}{12}} = f_0 \times (1.05946)^{\text{streak}}$$
- Pitch scales upward by equal temperament semitones with every consecutive action, capped at 2.5x base frequency.
- Reset to $f_0$ upon streak timeout or player damage.

#### 5. Smooth Death / Failure Cascades
Downward chromatic arpeggio with square or triangle wave:
- Frequencies: [330Hz, 293Hz, 261Hz, 196Hz, 130Hz] triggered consecutively over 0.5s with low-pass dampening.

#### 6. Ascending Level Victory Arpeggios
Rising major 7th / 9th arpeggio:
- Frequencies: [523.25Hz (C5), 659.25Hz (E5), 783.99Hz (G5), 1046.50Hz (C6), 1318.51Hz (E6)] spaced by 60ms.

### 3.3 AudioContext Teardown & Global Mute Synchronization

#### 1. Mute Synchronization
- When portal sends `NEXORA_SDK_MUTE_TOGGLE` or `NEXORA_SET_MUTE`:
  - `masterGain.gain.setTargetAtTime(isMuted ? 0 : masterVolume, ctx.currentTime, 0.03)`
  - Active audio contexts are placed into `suspended` state to conserve CPU cycles.
  - SDK intercepts `NativeAudioCtx.prototype.createOscillator` and `createGain` so unmuted sounds never slip through.

#### 2. Teardown & Purge Lifecycle (`NEXORA_DESTROY_GAME`)
- Web Audio contexts hold native audio thread resources and hardware channels. If unclosed, switching between 10 games exhausts browser audio contexts, causing crashes or silent audio.
- Upon receiving `NEXORA_DESTROY_GAME`, the runtime must:
  ```javascript
  destroy() {
    this.isDestroyed = true;
    this.stopBgm();
    this.audioContexts.forEach(ctx => {
      try {
        if (ctx && ctx.state !== 'closed') {
          ctx.close();
        }
      } catch (e) {}
    });
    this.audioContexts.clear();
  }
  ```

---

## 4. "Juice It or Lose It" Game Feel Suite Requirements

### 4.1 Squash-and-Stretch Dynamics
Entities feel dynamic and alive only when reacting elasticly to kinetic energy.
- **Physics Formula**:
  $$\text{scaleX} = 1 + \text{squashAmount}, \quad \text{scaleY} = 1 - \text{squashAmount}$$
  $$\text{squashVelocity} += (0 - \text{squashAmount}) \times \text{tension} - \text{squashVelocity} \times \text{damping}$$
  $$\text{squashAmount} += \text{squashVelocity} \times dt$$
- **Triggers**:
  - Landing / Collision: `squashAmount = 0.35` (wide and flat).
  - Jump / Launch: `squashAmount = -0.30` (tall and thin).
  - Speed Dilation: Stretch proportional to horizontal/vertical velocity.

### 4.2 Directional Camera Shake (Trauma-Squared)
Camera shake must avoid linear jitter and adhere to the **trauma-squared rule** ($S = T^2$):
- **Kinetic Formula**:
  $$\text{Shake} = \text{Trauma}^2$$
  $$\text{Offset}_X = \text{Impulse}_X \cdot \text{Shake} + (\text{random}(-1, 1) \cdot \text{maxOffset} \cdot \text{Shake})$$
  $$\text{Offset}_Y = \text{Impulse}_Y \cdot \text{Shake} + (\text{random}(-1, 1) \cdot \text{maxOffset} \cdot \text{Shake})$$
  $$\text{Angle} = \text{random}(-1, 1) \cdot \text{maxAngle} \cdot \text{Shake}$$
- **Decay**: $\text{Trauma} = \max(0, \text{Trauma} - dt \times 1.6)$.
- **Directional Impulse**: Explosions from the left shove the viewport rightward ($\text{Impulse}_X > 0$).
- **Canvas Matrix Wrap**:
  ```javascript
  ctx.save();
  ctx.translate(shakeX, shakeY);
  ctx.rotate(shakeAngle);
  // Render Game Scene...
  ctx.restore();
  ```

### 4.3 High-Performance Object-Pooled Particles
- **Garbage Collection Immunity**: Creating and destroying hundreds of JavaScript particle objects per second triggers frequent garbage collection (GC) pauses, causing frame drops below 60fps.
- **Pool Pre-allocation**: Pre-allocate a static array of 250 to 500 `Particle` instances at game boot.
- **Particle Dynamics**:
  - Velocity inheritance: Particles inherit 30-50% of the emitting entity's velocity.
  - Multi-shape rendering: `'circle'`, `'spark'` (oriented rectangle), `'ring'` (expanding shockwave), and `'line'` (kinetic debris trail).
  - Additive blending: Rendered using `ctx.globalCompositeOperation = 'lighter'` for vibrant arcade glow.

### 4.4 Bouncy Floating Score Numbers
- Floating scores provide instant visual validation of accomplishments.
- **Pop Dynamics**:
  - Initial scale: Starts oversized at $1.5\times$ base font size, snapping to $1.0\times$ via spring interpolation over 100ms.
  - Upward drift: `vy = -120px/sec` with friction damping.
  - Alpha decay: Fades from 1.0 to 0.0 over 0.7 seconds.
  - Styling: High-contrast bold typography with saturated drop shadows or neon glow outlines.

### 4.5 Zero-Latency Input Buffering & Coyote Time
- **Input Buffering (120–150ms Window)**:
  - When the player presses Jump or Action slightly before touching the ground or before a cooldown finishes, store `{ action: 'jump', timestamp: performance.now() }`.
  - When the entity touches down or becomes actionable, check if a buffered input exists within the last 150ms. If found, consume it immediately.
- **Coyote Time (80–120ms / 5–7 Frames)**:
  - When an entity runs off an edge into open air, maintain a `coyoteTimer = 0.1s`.
  - Allow the jump command to execute as long as `coyoteTimer > 0`, forgiving human reaction latency.

### 4.6 Locked 60fps Fixed-Delta Time Loop
- Prevent frame-rate dependent physics glitches (e.g., tunneling through floors on 144Hz monitors or freezing on 30Hz devices).
- **Delta Clamp**:
  ```javascript
  const now = performance.now();
  const rawDt = (now - lastTime) / 1000;
  lastTime = now;
  const dt = Math.min(rawDt, 0.1); // Prevents spiral of death if tab was inactive
  ```
- Physics accumulator or fixed substeps for deterministic collision resolution.

### 4.7 Strict 16:9 Canvas Containment & Responsive Scaling
Currently, many games set `canvas.width = window.innerWidth; canvas.height = window.innerHeight;` without fixed aspect ratios. On tall smartphone screens (e.g., 9:19.5 or 9:20), gameplay field is warped, UI is pushed off-screen, or controls bleed horizontally causing page scrolling.
- **Standard Resolution**: Fixed virtual logical canvas (e.g. 960x540 or 1280x720).
- **CSS Letterboxing**:
  ```css
  #canvas-container {
    position: relative;
    width: 100vw;
    height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    background: #030408;
  }
  canvas {
    aspect-ratio: 16 / 9;
    max-width: 100%;
    max-height: 100%;
    object-fit: contain;
    display: block;
    touch-action: none;
  }
  ```
- **Coordinate Normalization**: Mouse and touch interactions must map client coordinates accurately to virtual canvas resolution:
  ```javascript
  function getCanvasCoords(clientX, clientY, canvas) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY
    };
  }
  ```

---

## 5. Architectural Evaluation: Shared Modular Engine vs Per-Game Injection

We evaluated three potential architectural models for rolling out the SDK, Audio, and Game Feel Suite across the 50-game catalog:

### Option A: Four Separate External Script Imports
Every game adds:
```html
<script src="/games/shared/nexora-sdk.js"></script>
<script src="/games/shared/nexora-audio.js"></script>
<script src="/games/shared/nexora-juice.js"></script>
<script src="/games/shared/nexora-touch.js"></script>
```
- **Pros**: Clear separation of file concerns in `games/shared/`.
- **Cons**:
  - Adds 200 separate script network requests across the catalog.
  - Prone to dependency race conditions if `nexora-juice.js` loads before `nexora-sdk.js`.
  - QA test suites (`scripts/test-codebase.js`, `scripts/test-games-qa.js`) currently only assert `<script src="/games/shared/nexora-sdk.js"></script>`.
  - High risk of script 404s if file paths are relative or misaligned.

### Option B: Pure Per-Game Inlined Copy-Paste
Each game inlines its own particle pool, audio synth, and storage wrapper directly inside its `<script>` block.
- **Pros**: Completely self-contained single-file HTML documents.
- **Cons**:
  - Replicates ~800 lines of identical boilerplates across 50 games (~40,000 lines of redundant code).
  - Extremely high bug surface: fixes to screen shake or mute sync must be manually synchronized 50 times.
  - Contradicts the platform's architectural goals of a clean, Poki-grade standardized runtime.

### Option C: The Unified Nexora Game Engine Core (RECOMMENDED)
**Enrich `games/shared/nexora-sdk.js` to serve as the unified master runtime**, exposing:
- `NexoraSDK.audio` (built-in procedural synthesizers, pitch shifter, 16-step BGM, mute sync)
- `NexoraSDK.juice` (built-in 250-item particle pool, trauma shake, chromatic flash, floating scores, input buffer)
- `NexoraSDK.touch` (built-in virtual analog joystick, swipe recognizer, tap zones)
- `NexoraSDK.storage` (three-tier safe persistence with in-memory fallback and `NEXORA_SAVE_STATE` proxying)

#### Why Option C is Superior:
1. **Zero New HTML Script Tags Needed**: All 50 active games **already load `nexora-sdk.js`**! By augmenting `nexora-sdk.js`, 100% of the active games immediately acquire access to the full Game Feel Suite, procedural audio synthesizers, and safe persistence without altering `<head>` tags.
2. **Backwards Compatibility**: Standalone files (`nexora-audio.js`, `nexora-juice.js`, `nexora-touch.js`) remain in `games/shared/` for standalone or modular usage and testing, but `nexora-sdk.js` bundles or exposes them seamlessly.
3. **Automated Test Compliance**: `npm test`, `node scripts/test-codebase.js`, and `node scripts/test-games-qa.js` all inspect `nexora-sdk.js` and pass with 100% green integrity.
4. **Clean Developer API**: Games simply call:
   - `NexoraSDK.audio.playLaser()` or `NexoraSDK.audio.playCombo(streak)`
   - `NexoraSDK.juice.addTrauma(0.4)` and `NexoraSDK.juice.burst(x, y)`
   - `NexoraSDK.juice.spawnScore(x, y, '+500')`
   - `NexoraSDK.storage.set('coins', 150)`
   - `NexoraSDK.gameOver({ score })`

---

## 6. Implementation Action Plan for Catalog Swarm

When orchestrator and subagents execute the 50-game catalog upgrade swarm:

1. **Phase 1: Shared Core Engine Upgrade (`games/shared/`)**:
   - Upgrade `games/shared/nexora-sdk.js` to v2.1:
     - Integrate unified `storage` with in-memory map + `NEXORA_SAVE_STATE` / `NEXORA_LOAD_STATE` proxying.
     - Integrate `audio` engine with combo pitch shifting (`playCombo(streak)`), hit thuds, death cascades, and strict mute interception.
     - Integrate `juice` engine with squash-and-stretch helpers, floating score popups, trauma shake, particle pooling, input buffering, and coyote time.
   - Retain `protocol.js` constants and sync with `dist/`.
2. **Phase 2: Game Template Alignment**:
   - Provide an updated canonical `games/templates/game-template/index.html` demonstrating the exact usage of `NexoraSDK.audio`, `NexoraSDK.juice`, `NexoraSDK.storage`, fixed-dt loop, and 16:9 canvas containment.
3. **Phase 3: Catalog Swarm Execution**:
   - Assign batches of 5–10 games per subagent.
   - For each game:
     1. Remove legacy broken touch monkey-patches (`lines 4-28`).
     2. Wire audio calls to `NexoraSDK.audio`.
     3. Wire screen shake, impact particles, and floating score popups to `NexoraSDK.juice`.
     4. Enforce responsive 16:9 canvas scaling and fixed-dt update loop (`Math.min(dt, 0.1)`).
     5. Integrate high score and progression persistence via `NexoraSDK.storage`.
     6. Connect `NexoraSDK.gameOver()`, `NexoraSDK.levelComplete()`, and `NexoraSDK.onRestart()`.

---

## Conclusion
The path from prototype games to S-tier, Poki-grade titles is clear and architecturally sound. By centralizing the Game Feel Suite, procedural Web Audio, and safe persistence directly into the already-imported `games/shared/nexora-sdk.js`, the swarm agents can systematically transform all 50 games with maximum speed, zero code bloat, and 100% test integrity.
