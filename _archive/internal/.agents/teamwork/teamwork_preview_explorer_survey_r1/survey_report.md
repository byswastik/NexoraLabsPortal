# Comprehensive Survey Report: Game Engine & Catalog Polish (R1)

**Agent**: Explorer 1 (Survey R1: Game Engine & Catalog Polish)  
**Date**: 2026-10-03  
**Project**: Nexora Labs Gaming Portal  
**Scope**: Full 50-game catalog in `games/active/`, shared engine utilities in `games/shared/`, SDK postMessage contracts, and portal player integration.

---

## 1. Executive Summary

A comprehensive, deep-inspection audit of all 50 catalog games in `games/active/`, the portal player shell (`portal/pages/GamePlayer.js`), and project build/test scripts was conducted. 

While static AST parsing in `test-codebase.js` and `test-e2e.js` currently reports passing status, **actual runtime execution and line-by-line inspection reveal critical lifecycle leaks, SDK protocol misalignments, and audio/animation memory leaks across more than half of the catalog**:

| Metric | Status | Finding |
|---|---|---|
| **Catalog Count** | 50 / 50 Present | All 50 games exist in `games/active/<slug>/index.html` and are registered in `games-db.js`. |
| **Boot & Frame Stability** | 49 / 50 Offline Clean | 1 title (`draw-to-smash`) depends on an external CDN script (`cdnjs.cloudflare.com`) that is **blocked by production Cloudflare CSP**. |
| **AudioContext Teardown** | **23 / 50 Leaking** | **23 games never call `audioCtx.close()` on `NEXORA_DESTROY_GAME`**, causing browser context exhaustion. 2 additional games fail to close due to runtime exceptions. |
| **Animation Loop Purge** | **14 / 50 Leaking** | **14 games (including 4 top flagship titles) fail to call `cancelAnimationFrame`**, leaving `requestAnimationFrame` running forever in background. |
| **Unassigned RAF Loops** | **30 / 50 Leaking** | 30 games call `requestAnimationFrame` without storing the handle ID, preventing cancellation. |
| **Score & XP Protocol** | **20 / 50 Desynced** | **20 games omit `NEXORA_HIGHSCORE`** (using legacy `NEXORA_SUBMIT_SCORE`) and **omit `NEXORA_GAME_XP` completely**. |
| **Portal XP Receiver Bug** | Broken in Shell | `portal/pages/GamePlayer.js:941` inspects `data.payload.score` instead of `data.payload.xp`, breaking XP crediting for all games. |
| **Dummy Listener Hack** | **40 / 50 Affected** | 40 games append a fake `window.addEventListener("message", ()=>{});` simply to pass naive double-quote regexes in `test-codebase.js`. |
| **Runtime Syntax/TDZ Faults** | 4 Critical Bugs | `grid-claim` crashes on non-existent `gameOver(false)`, `neon-fusion` crashes on `gameState` TDZ, `draw-to-smash` crashes on `rafId` TDZ, `drive-protocol` fails equality check `e.data === 'NEXORA_DESTROY_GAME'`. |
| **Shared Engine Utilities** | **Missing** | `games/shared/` directory does not exist. All juice in top 5 flagship games was copy-pasted inline (~1,000 lines each). 45 secondary games lack juice. |

---

## 2. Boot & Frame Stability Analysis

### 2.1 Headless Sandbox vs. Live Browser Execution
In `scripts/test-e2e.js` (lines 1528–1538), the catalog audit only verified that each game's `<script>` tags could be compiled into a V8 AST (`new vm.Script(code)`). **It never evaluated the scripts or executed animation frames.**

When executed inside a live V8 DOM sandbox with 60 simulated frames:
1. **`draw-to-smash` (Lines 44–46)**:
   ```html
   <script src="https://cdnjs.cloudflare.com/ajax/libs/matter-js/0.19.0/matter.min.js">
   window.addEventListener("message", ()=>{});
   </script>
   ```
   - **Critical Production Flaw**: The game loads Matter.js from `https://cdnjs.cloudflare.com`.
   - **CSP Block**: `public/_headers:10` specifies `script-src 'self' 'unsafe-inline' 'unsafe-eval' https://fonts.googleapis.com https://*.a-ads.com https://*.monetag.com https://*.alwingulla.com https://*.adsterra.com https://*.pages.dev;`. `cdnjs.cloudflare.com` is **NOT** whitelisted. In production on Cloudflare Pages, the browser rejects this script with CSP error, causing `ReferenceError: Matter is not defined` and crashing the game immediately.
   - **Malformed Tag**: A dummy listener was placed inside the `<script src="...">` tag, which is ignored by the HTML parser.
2. **Temporal Dead Zone (TDZ) Reference Errors**:
   - `draw-to-smash` (Line 70): Inside the message listener, `cancelAnimationFrame(rafId)` is called, but `let rafId` is not declared until Line 136 in a subsequent block.
   - `neon-fusion` (Line 71): `gameState = 'DESTROYED'` is executed inside the message listener, but `let gameState = 'START'` is declared at Line 143.
3. **Missing Function Reference**:
   - `grid-claim` (Line 110): `gameOver(false);` is called inside `NEXORA_DESTROY_GAME`. No function named `gameOver` exists anywhere in the file (Line 124 declares `let isGameOver = false;`). This crashes the message handler and prevents `audioCtx.close()` from being reached.
4. **Invalid cancelAnimationFrame Parameter**:
   - `grapple-node` (Line 323): Calls `cancelAnimationFrame(draw)`. It passes the function pointer `draw` rather than a numeric handle ID returned by `requestAnimationFrame`. This is a no-op that leaves the frame loop running.

### 2.2 Frame Delta & 60fps Stability
- **Flagship Games (`cyber-runner`, `floppy-league-x`, `galaxy-dash`, `neon-drift-3d`, `suika-merge`)**: Feature robust delta-time clamping (`dt = Math.min((t - lastTime) / 1000, 0.1)`) and object pooling, maintaining 60fps across desktop and simulated mobile viewports.
- **Secondary Catalog Games (45 titles)**: 28 titles compute delta time, but 17 titles use fixed pixel increments per frame (`x += speed`). On modern 120Hz/144Hz high-refresh mobile and gaming screens, these 17 games run at 2x to 2.4x intended game speed.

---

## 3. Unmount Teardown & Purge Lifecycle (`NEXORA_DESTROY_GAME`)

### 3.1 AudioContext Leak Analysis (23 Games Leaking)
Modern web browsers enforce strict hardware limits on active `AudioContext` instances (typically 6–32 per browsing context). When users navigate between games in the SPA portal, each unclosed context remains allocated in GPU/audio hardware memory until the browser tab crashes or rejects new contexts with `Failed to construct 'AudioContext': The maximum number of hardware contexts has been reached`.

**50-Game Audit Result**:
- **Properly Closed on Destroy**: 27 games
- **Unclosed / Leaking**: 23 games (46% of catalog)

#### Exact List of 23 Games Missing `audioCtx.close()`:
| # | Game Slug | Audio Variable | Exact Declaration Location | Destroy Handler Snippet |
|---|---|---|---|---|
| 1 | `glitch-dungeon` | `audioCtx` | Line 10: `new (window.AudioContext...)()` | `state='destroyed';cancelAnimationFrame(rafId);` (No audio close) |
| 2 | `grapple-node` | `audioCtx` | Line 22: `let audioCtx` | `state='title';cancelAnimationFrame(draw)` (No audio close) |
| 3 | `hex-stack` | `actx` | Line 31: `new (window.AudioContext...)()` | `state=STATE.TITLE;cancelAnimationFrame(animFrame)` (No audio close) |
| 4 | `orbit-dash` | `audioCtx` | Line 38: `let audioCtx=null;` | `state='over';cancelAnimationFrame(rafId)` (No audio close) |
| 5 | `shadow-tag` | `actx` | Line 40: `const actx=new(...)` | `gameOver=true;screen='over';` (No audio close) |
| 6 | `grid-connect-4` | `audioCtx` | Line 79: `const audioCtx = new(...)` | `cancelAnimationFrame(rafId);` (No audio close) |
| 7 | `plasma-assault-5` | `audioCtx` | Line 77: `const audioCtx = new(...)` | `cancelAnimationFrame(rafId);` (No audio close) |
| 8 | `neon-snake-7` | `audioCtx` | Line 66: `const audioCtx = new(...)` | `cancelAnimationFrame(rafId);` (No audio close) |
| 9 | `shatter-crush-8` | `audioCtx` | Line 74: `const audioCtx = new(...)` | `cancelAnimationFrame(rafId);` (No audio close) |
| 10 | `cyber-rogue` | `audioCtx` | Line 46: `let audioCtx;` | `cancelAnimationFrame(animationFrameId);` (No audio close) |
| 11 | `gravity-shift` | `audioCtx` | Line 45: `let audioCtx;` | `cancelAnimationFrame(animationFrameId);` (No audio close) |
| 12 | `hex-defense` | `audioCtx` | Line 46: `let audioCtx;` | `cancelAnimationFrame(animationFrameId);` (No audio close) |
| 13 | `rhythm-tap` | `audioCtx` | Line 45: `let audioCtx;` | `cancelAnimationFrame(animationFrameId);` (No audio close) |
| 14 | `neon-strike-force` | `audioCtx` | Line 96: `const audioCtx = new(...)` | `isGameRunning=false;cancelAnimationFrame(gameLoopId);` (No audio close) |
| 15 | `cyber-city-builder` | `audioCtx` | Line 95: `const audioCtx = new(...)` | `isGameRunning=false;cancelAnimationFrame(gameLoopId);` (No audio close) |
| 16 | `synthwave-tennis` | `audioCtx` | Line 95: `const audioCtx = new(...)` | `isGameRunning=false;cancelAnimationFrame(gameLoopId);` (No audio close) |
| 17 | `glitch-typing` | `audioCtx` | Line 95: `const audioCtx = new(...)` | `isGameRunning=false;cancelAnimationFrame(gameLoopId);` (No audio close) |
| 18 | `quantum-pinball` | `audioCtx` | Line 95: `const audioCtx = new(...)` | `isGameRunning=false;cancelAnimationFrame(gameLoopId);` (No audio close) |
| 19 | `hole-io-clone` | `audioCtx` | Line 64: `const audioCtx = new(...)` | `gameRunning = false;` (No audio close) |
| 20 | `hex-merge` | `audioCtx` | Line 68: `const audioCtx = new(...)` | `cancelAnimationFrame(rafId);` (No audio close) |
| 21 | `water-sort` | `audioCtx` | Line 68: `const audioCtx = new(...)` | `cancelAnimationFrame(rafId);` (No audio close) |
| 22 | `word-block` | `audioCtx` | Line 68: `const audioCtx = new(...)` | `cancelAnimationFrame(rafId);` (No audio close) |
| 23 | `draw-to-smash` | `audioCtx` | Line 77: `const audioCtx = new(...)` | `cancelAnimationFrame(rafId);` (No audio close) |

*In addition*:
- `grid-claim`: Has `if(audioCtx) audioCtx.close();` at Line 111, but line 110 throws `ReferenceError: gameOver is not defined`, aborting execution before close is invoked.
- `drive-protocol`: Has `audioCtx.close()` at Line 84, but is guarded by `if (e.data === 'NEXORA_DESTROY_GAME')`, which fails because `e.data` is an object `{ type: 'NEXORA_DESTROY_GAME' }`.

### 3.2 Animation Frame (`cancelAnimationFrame`) Leaks (14 Games Leaking)
When an iframe receives `NEXORA_DESTROY_GAME`, any uncancelled animation loop continues executing callbacks in the background. Even if the canvas is hidden, the browser continues running CPU-intensive mathematical transforms, matrix projections, and particle physics at 60fps.

**14 Games Missing `cancelAnimationFrame` on Destroy**:
1. `cyber-runner` (Flagship): Line 805 calls `requestAnimationFrame(loop)` unconditionally. Line 364 destroy handler sets `isGameOver = true` but does not cancel RAF. `loop` continues scheduling itself indefinitely.
2. `galaxy-dash` (Flagship): Line 857 calls `requestAnimationFrame(loop)`. Line 354 destroy handler sets `isGameOver = true` but does not cancel RAF.
3. `neon-drift-3d` (Flagship): Line 822 calls `requestAnimationFrame(loop)`. Line 373 destroy handler sets `isGameOver = true` but does not cancel RAF.
4. `suika-merge` (Flagship): Line 745 calls `requestAnimationFrame(loop)`. Line 366 destroy handler sets `isGameOver = true` but does not cancel RAF.
5. `retro-blocks`: Line 239 calls `requestAnimationFrame(update)` before checking `if(isGameOver) return;`. It loops forever.
6. `grid-shooter`: Line 223 calls `requestAnimationFrame(loop)` without handle assignment or cancellation.
7. `void-ping`: Line 156 calls `requestAnimationFrame(loop)` unconditionally at top of loop.
8. `drive-protocol`: Lines 415, 420, 432, 434 call `requestAnimationFrame(loop)` without assignment; destroyed flag check is bypassed due to message equality bug.
9. `shadow-tag`: Line 496 calls `requestAnimationFrame(loop)` without handle assignment; destroy handler only sets flags.
10. `grid-claim`: Line 315 calls `requestAnimationFrame(loop)` at top of loop without handle assignment.
11. `pixel-gridiron`: Line 211 calls `requestAnimationFrame(loop)` unconditionally without handle assignment.
12. `dual-circuit`: Lines 242, 245, 291 call `requestAnimationFrame` without handle assignment.
13. `hole-io-clone`: Line 164 calls `requestAnimationFrame(loop)`; destroy handler only sets `gameRunning = false` without canceling RAF handle.
14. `neon-chess`: Turn-based game (no RAF loop, but event listeners are never removed).

### 3.3 Context Purge (WebGL & 2D Contexts)
- **WebGL**: 0 of 50 games currently use WebGL. However, if WebGL games are introduced or upgraded, `gl.getExtension('WEBGL_lose_context')?.loseContext()` must be called to force V8 and the GPU driver to release texture memory.
- **2D Canvas Contexts**: Currently, 0 of 50 games clear their backing store buffer upon destroy. Canvas raster backing stores consume `width * height * 4` bytes (approx. 800 * 600 * 4 = 1.92 MB per game; full HD canvas consumes ~8.3 MB). Setting `canvas.width = 0; canvas.height = 0;` and `ctx.clearRect(0,0,W,H)` immediately releases this GPU memory.

---

## 4. Bidirectional SDK Sync & Event Telemetry

### 4.1 Score & XP Transmission Analysis
The platform specification in `PROJECT.md:78-79` mandates the following outbound postMessage contract:
```javascript
// Score reporting
window.parent.postMessage({ type: 'NEXORA_HIGHSCORE', payload: { score: number, gameId: string } }, '*');

// XP progression reporting
window.parent.postMessage({ type: 'NEXORA_GAME_XP', payload: { xp: number, gameId: string } }, '*');

// Game Over lifecycle
window.parent.postMessage({ type: 'NEXORA_GAME_OVER', payload: {} }, '*');
```

**Catalog Compliance Audit**:
- `NEXORA_SDK_READY`: **50 / 50 (100%)**
- `NEXORA_GAME_OVER`: **50 / 50 (100%)**
- `NEXORA_HIGHSCORE`: **30 / 50 (60%)** — **20 games fail this contract**
- `NEXORA_GAME_XP`: **30 / 50 (60%)** — **20 games fail this contract**

#### Exact List of 20 Games Missing `NEXORA_HIGHSCORE` & `NEXORA_GAME_XP`:
These 20 games dispatch legacy `NEXORA_SUBMIT_SCORE` (or raw parameters) and omit `NEXORA_GAME_XP` completely:
1. `cyber-drifter-2099` (Line 525: emits `NEXORA_SUBMIT_SCORE, score`, no XP)
2. `retro-blocks` (Line 132: emits `NEXORA_SUBMIT_SCORE, payload: {score}`, no XP)
3. `neon-chess` (Line 304: emits `NEXORA_SUBMIT_SCORE, payload: {score: s}`, no XP)
4. `grid-shooter` (Line 338: emits `NEXORA_SUBMIT_SCORE, payload: {score}`, no XP)
5. `void-ping` (Line 243: emits `NEXORA_SUBMIT_SCORE, payload: {score: s}`, no XP)
6. `drive-protocol` (Line 247: emits `NEXORA_SUBMIT_SCORE, score`, no XP)
7. `grapple-node` (Line 194: emits `NEXORA_SUBMIT_SCORE, score`, no XP)
8. `hex-stack` (Line 142: emits `NEXORA_SUBMIT_SCORE, score`, no XP)
9. `orbit-dash` (Line 126: emits `NEXORA_SUBMIT_SCORE, score`, no XP)
10. `grid-claim` (Line 262: emits `NEXORA_SUBMIT_SCORE, payload: {score}`, no XP)
11. `pixel-gridiron` (Line 171: emits `NEXORA_SUBMIT_SCORE, payload: {score}`, no XP)
12. `dual-circuit` (Line 188: emits `NEXORA_SUBMIT_SCORE, payload: {score: 500}`, no XP)
13. `grid-connect-4` (Line 226: emits `NEXORA_SUBMIT_SCORE, payload: {score}`, no XP)
14. `plasma-assault-5` (Line 229: emits `NEXORA_SUBMIT_SCORE, payload: {score}`, no XP)
15. `neon-snake-7` (Line 204: emits `NEXORA_SUBMIT_SCORE, payload: {score}`, no XP)
16. `shatter-crush-8` (Line 224: emits `NEXORA_SUBMIT_SCORE, payload: {score}`, no XP)
17. `cyber-rogue` (Line 343: emits `NEXORA_SUBMIT_SCORE, score`, no XP)
18. `gravity-shift` (Line 201: emits `NEXORA_SUBMIT_SCORE, score`, no XP)
19. `hex-defense` (Line 373: emits `NEXORA_SUBMIT_SCORE, score`, no XP)
20. `rhythm-tap` (Line 170: emits `NEXORA_SUBMIT_SCORE, score`, no XP)

### 4.2 Critical Bug in Portal Shell Receiver (`GamePlayer.js:939–946`)
In `portal/pages/GamePlayer.js`:
```javascript
      case 'NEXORA_GAME_XP':
        {
          const xp = data.payload ? data.payload.score : data.score;
          if (typeof window.addPlayerXp === 'function') {
            window.addPlayerXp(xp);
          }
        }
        break;
```
- **The Defect**: Line 941 extracts `data.payload.score` instead of `data.payload.xp`.
- **The Impact**: In all 30 games that correctly emit `{ type: 'NEXORA_GAME_XP', payload: { xp: 100 } }`, `data.payload.score` evaluates to `undefined`. `window.addPlayerXp(undefined)` fails or passes `NaN`, so **player level-ups and quest rewards never progress via game events**.

### 4.3 Fake Dummy Listener Anti-Pattern (40 Games Affected)
In `scripts/test-codebase.js:95`:
```javascript
assert(htmlContent.includes('window.addEventListener("message"'), `Game [${id}] missing message listener`);
```
Because this test asserted a strict literal double quote string, 40 games that originally used single quotes `window.addEventListener('message', ...)` had a dummy no-op listener appended to the bottom:
```javascript
window.addEventListener("message", ()=>{});
```
This satisfies the naive test check while leaving the actual active message handler with single quotes.

---

## 5. Game Juice & Secondary Catalog Architecture

### 5.1 Current Architecture & Missing `games/shared/` Directory
The `games/shared/` directory referenced in `PROJECT.md:113` **does not exist on disk**.

During Phase 1 overhaul:
- The top 5 flagship games (`cyber-runner`, `floppy-league-x`, `galaxy-dash`, `neon-drift-3d`, `suika-merge`) were directly expanded into monolithic inline HTML files (ranging from 924 to 1,283 lines each).
- Each flagship game contains its own inline Web Audio synth engine, inline particle pool, inline screen shake logic, inline upgrade store, and inline virtual thumbstick.

### 5.2 Deficits Across the 45 Secondary Catalog Games
| Game Juice Element | Flagship Games (5) | Secondary Games (45) | Impact on Player Experience |
|---|---|---|---|
| **Particle System** | 100% (300+ pooled particles) | 51% (23/45 have unpooled `push/splice`; 22 have 0) | Hits/combos feel flat and unresponsive; unpooled arrays cause GC pauses. |
| **Additive Blending (`lighter`)** | 100% (High-intensity neon glow) | 4.4% (2/45) | Particles look dull and opaque rather than luminous cyberpunk lasers/sparks. |
| **Haptic Camera Impact (Shake)** | 100% (Trauma-squared camera shake) | 6.7% (3/45) | Game crashes, explosions, and critical hits lack physical impact. |
| **Procedural Audio / BGM** | 100% (16-step procedural synth loops) | 20% (9/45 have music; 36/45 play in total silence) | Players experience eerie dead silence with only rare square-wave beeps. |
| **Responsive Input Buffering** | 0% (Immediate state read) | **0% (0/45 have input buffers)** | Fast player inputs made during hit-pauses, turn animations, or frame drops are discarded. |
| **Mobile Touch Thumbstick** | 100% (Floating analog stick) | 4.4% (2/45) | Secondary action/racing titles are difficult to steer on mobile touch screens. |
| **Meta-Progression Shop** | 100% (Exponential upgrade stores) | 4.4% (2/45) | Zero retention loop: scores are transient with no persistent currency or unlocks. |

### 5.3 Shared Utility Specifications (`games/shared/`)
To achieve Poki-beating quality across all 50 games without duplicating 30,000 lines of inline code, four shared modules should be established in `games/shared/`:

```
games/shared/
├── nexora-sdk.js        # Universal iframe lifecycle, teardown, mute, and score/XP protocol
├── nexora-juice.js      # Object-pooled particle engine, camera shake, hit-stop, & input buffer
├── nexora-audio.js      # Multi-track procedural synthwave/chiptune music & dynamic SFX library
└── nexora-touch.js      # Responsive floating thumbstick, gesture swipe detector, & touch HUD
```

1. **`nexora-sdk.js`**:
   - Enforces bidirectional handshake: `NEXORA_SDK_READY`.
   - Handles `NEXORA_DESTROY_GAME`:
     - Calls `audioCtx.close()` safely.
     - Calls `cancelAnimationFrame(rafId)`.
     - Clears all tracked intervals/timeouts via proxy wrapper.
     - Removes all window event listeners (`resize`, `keydown`, `touchstart`).
     - Resets `canvas.width = 0; canvas.height = 0;` and purges 2D buffer.
   - Normalizes mute listener: reads `e.data.payload?.isMuted ?? e.data.muted`.
   - Standardizes outbound telemetry: `dispatchScore(score)`, `dispatchXP(xp)`, `dispatchGameOver()`.
2. **`nexora-juice.js`**:
   - **Pre-allocated Particle Pool**: Rigid array of 250 reusable particle slots with `ctx.globalCompositeOperation = 'lighter'`.
   - **Trauma Camera Shake**: Computes `offset = trauma^2 * maxAngle` with decay `trauma = max(0, trauma - dt * decay)`.
   - **Input Buffer Queue**: Stores keyboard/touch inputs with timestamps up to 150ms in the past; consumes buffered inputs immediately when gameplay states transition.
3. **`nexora-audio.js`**:
   - Procedural WebAudio synthesizer with 4 distinct soundtrack styles:
     - *Cyber-Pulse* (135 BPM, bass arpeggios + lead sweeps)
     - *Outrun Synthwave* (124 BPM, minor chord progressions)
     - *Retro Chiptune* (140 BPM, triangle waves + noise percussion)
     - *Ambient Lo-Fi* (80 BPM, calm bell chords for puzzles)
   - Dynamic SFX methods: `playLaser()`, `playExplosion()`, `playCoin()`, `playChime()`, `playCrash()`.
   - Full mute sync and automatic context resume on first touch/click.
4. **`nexora-touch.js`**:
   - Virtual floating analog thumbstick that materializes under the player's thumb on mobile viewports.
   - Smooth deadzone mapping with normalized (-1 to 1) vector output.

---

## 6. Comprehensive 50-Game Audit Matrix

The table below catalogs every game's current lifecycle state, teardown compliance, SDK events, and juice metrics:

| # | Slug | Audio Var | Audio Closes? | RAF ID Var | Cancel RAF? | Dummy Listener? | Emits Highscore? | Emits XP? | Particles | Shake |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `cyber-drifter-2099` | `audioCtx` | Yes | `animFrame` | Yes | **Yes** | **No** (SUBMIT) | **No** | Yes (unpooled) | No |
| 2 | `neon-knight` | `audioCtx` | Yes | `reqId` | Yes | **Yes** | Yes | Yes | Yes (unpooled) | No |
| 3 | `cosmic-swarm` | `audioCtx` | Yes | `animationId` | Yes | **Yes** | Yes | Yes | Yes (unpooled) | Yes |
| 4 | `laser-path` | `audioCtx` | Yes | `rafId` | Yes | **Yes** | Yes | Yes | Yes (unpooled) | No |
| 5 | `grid-overload` | `audioCtx` | Yes | `gameLoopId` | Yes | **Yes** | Yes | Yes | Yes (unpooled) | No |
| 6 | `galaxy-dash` | `audioCtx` | Yes | **None** | **No** | No | Yes | Yes | **Yes (Pool)** | **Yes** |
| 7 | `neon-racer` | `audioCtx` | Yes | `animId` | Yes | **Yes** | Yes | Yes | Yes (unpooled) | No |
| 8 | `retro-blocks` | `audioCtx` | Yes | **None** | **No** | **Yes** | **No** (SUBMIT) | **No** | No | No |
| 9 | `cyber-runner` | `audioCtx` | Yes | **None** | **No** | No | Yes | Yes | **Yes (Pool)** | **Yes** |
| 10 | `neon-chess` | `audioCtx` | Yes | N/A | N/A | **Yes** | **No** (SUBMIT) | **No** | No | No |
| 11 | `cyber-drift` | `audioCtx` | Yes | `animId` | Yes | **Yes** | Yes | Yes | Yes (unpooled) | No |
| 12 | `grid-shooter` | `audioCtx` | Yes | **None** | **No** | **Yes** | **No** (SUBMIT) | **No** | Yes (unpooled) | No |
| 13 | `void-ping` | `audioCtx` | Yes | **None** | **No** | **Yes** | **No** (SUBMIT) | **No** | Yes (unpooled) | No |
| 14 | `floppy-league-x` | `audioCtx` | Yes | `animId` | Yes | No | Yes | Yes | **Yes (Pool)** | **Yes** |
| 15 | `neon-pulse` | `audioCtx` | Yes | `animId` | Yes | **Yes** | Yes | Yes | Yes (unpooled) | No |
| 16 | `neon-fusion` | `audioCtx` | Yes | `animId` | Yes | **Yes** | Yes | Yes | Yes (unpooled) | No |
| 17 | `drive-protocol` | `audioCtx` | **No (Bug)** | **None** | **No** | **Yes** | **No** (SUBMIT) | **No** | Yes (unpooled) | No |
| 18 | `glitch-dungeon` | `audioCtx` | **No** | `rafId` | Yes | **Yes** | Yes | Yes | No | No |
| 19 | `grapple-node` | `audioCtx` | **No** | **None** | **No (Bug)** | **Yes** | **No** (SUBMIT) | **No** | No | No |
| 20 | `hex-stack` | `actx` | **No** | `animFrame` | Yes | **Yes** | **No** (SUBMIT) | **No** | No | No |
| 21 | `neon-moto` | `audioCtx` | Yes | `rafId` | Yes | No | Yes | Yes | Yes (unpooled) | No |
| 22 | `orbit-dash` | `audioCtx` | **No** | `rafId` | Yes | **Yes** | **No** (SUBMIT) | **No** | No | No |
| 23 | `shadow-tag` | `actx` | **No** | **None** | **No** | **Yes** | Yes | Yes | No | No |
| 24 | `grid-claim` | `audioCtx` | **No (Bug)** | **None** | **No** | **Yes** | **No** (SUBMIT) | **No** | No | No |
| 25 | `pixel-gridiron` | `audioCtx` | Yes | **None** | **No** | **Yes** | **No** (SUBMIT) | **No** | No | No |
| 26 | `dual-circuit` | `audioCtx` | Yes | **None** | **No** | **Yes** | **No** (SUBMIT) | **No** | No | No |
| 27 | `grid-connect-4` | `audioCtx` | **No** | `rafId` | Yes | **Yes** | **No** (SUBMIT) | **No** | No | No |
| 28 | `plasma-assault-5` | `audioCtx` | **No** | `rafId` | Yes | **Yes** | **No** (SUBMIT) | **No** | Yes (unpooled) | No |
| 29 | `neon-snake-7` | `audioCtx` | **No** | `rafId` | Yes | **Yes** | **No** (SUBMIT) | **No** | No | No |
| 30 | `shatter-crush-8` | `audioCtx` | **No** | `rafId` | Yes | **Yes** | **No** (SUBMIT) | **No** | Yes (unpooled) | No |
| 31 | `cyber-rogue` | `audioCtx` | **No** | `animationFrameId` | Yes | **Yes** | **No** (SUBMIT) | **No** | Yes (unpooled) | No |
| 32 | `neon-drift-3d` | `audioCtx` | Yes | **None** | **No** | No | Yes | Yes | **Yes (Pool)** | **Yes** |
| 33 | `gravity-shift` | `audioCtx` | **No** | `animationFrameId` | Yes | **Yes** | **No** (SUBMIT) | **No** | Yes (unpooled) | No |
| 34 | `hex-defense` | `audioCtx` | **No** | `animationFrameId` | Yes | **Yes** | **No** (SUBMIT) | **No** | Yes (unpooled) | No |
| 35 | `rhythm-tap` | `audioCtx` | **No** | `animationFrameId` | Yes | **Yes** | **No** (SUBMIT) | **No** | Yes (unpooled) | No |
| 36 | `neon-strike-force` | `audioCtx` | **No** | `gameLoopId` | Yes | **Yes** | Yes | Yes | Yes (unpooled) | No |
| 37 | `cyber-city-builder` | `audioCtx` | **No** | `gameLoopId` | Yes | **Yes** | Yes | Yes | Yes (unpooled) | No |
| 38 | `synthwave-tennis` | `audioCtx` | **No** | `gameLoopId` | Yes | **Yes** | Yes | Yes | Yes (unpooled) | No |
| 39 | `glitch-typing` | `audioCtx` | **No** | `gameLoopId` | Yes | **Yes** | Yes | Yes | No | No |
| 40 | `quantum-pinball` | `audioCtx` | **No** | `gameLoopId` | Yes | **Yes** | Yes | Yes | Yes (unpooled) | No |
| 41 | `suika-merge` | `audioCtx` | Yes | **None** | **No** | No | Yes | Yes | **Yes (Pool)** | **Yes** |
| 42 | `subway-runner` | `audioCtx` | Yes | `rafId` | Yes | No | Yes | Yes | Yes (unpooled) | No |
| 43 | `stickman-rope` | `audioCtx` | Yes | `rafId` | Yes | No | Yes | Yes | Yes (unpooled) | No |
| 44 | `paper-io-clone` | `audioCtx` | Yes | `rafId` | Yes | No | Yes | Yes | Yes (unpooled) | No |
| 45 | `hole-io-clone` | `audioCtx` | **No** | **None** | **No** | **Yes** | Yes | Yes | No | No |
| 46 | `hex-merge` | `audioCtx` | **No** | `rafId` | Yes | **Yes** | Yes | Yes | No | No |
| 47 | `water-sort` | `audioCtx` | **No** | `rafId` | Yes | **Yes** | Yes | Yes | No | No |
| 48 | `word-block` | `audioCtx` | **No** | `rafId` | Yes | **Yes** | Yes | Yes | No | No |
| 49 | `draw-to-smash` | `audioCtx` | **No** | `rafId` | Yes | **Yes** | Yes | Yes | No | No |
| 50 | `tower-defense-neon`| `audioCtx` | Yes | `rafId` | Yes | No | Yes | Yes | Yes (unpooled) | No |

---

## 7. Actionable Implementation Strategy

To systematically execute requirement R1 with zero regressions, work should proceed in four sequential phases:

### Phase 1: Shared Engine Infrastructure (`games/shared/`)
1. Create `games/shared/nexora-sdk.js` providing:
   - Automated `NEXORA_SDK_READY` handshake.
   - Comprehensive `NEXORA_DESTROY_GAME` handler:
     - Cancels registered RAF loops.
     - Closes `AudioContext`.
     - Clears tracked intervals.
     - Detaches window event listeners.
     - Purges canvas 2D backing store (`canvas.width = 0; canvas.height = 0`).
   - Mute synchronization supporting both `payload.isMuted` and `data.muted`.
   - Unified telemetry dispatchers: `reportScore(score)`, `reportXP(xp)`, `reportGameOver()`.
2. Create `games/shared/nexora-juice.js` providing:
   - 250-element additive particle pool with shockwave rings, sparkle trails, and burst cascades.
   - Trauma-squared camera shake calculation with automatic delta-time decay.
   - 150ms input buffer queue for responsive action/puzzle gameplay.
3. Create `games/shared/nexora-audio.js` providing:
   - Procedural WebAudio multi-track sound synthesizer (4 selectable styles: Cyber-Pulse, Outrun, Chiptune, Lo-Fi).
   - Dynamic sound effect generator (laser, blast, coin, chime, impact).
4. Create `games/shared/nexora-touch.js` providing:
   - Floating virtual analog thumbstick with deadzones and touch gesture recognition.

### Phase 2: Systematic Catalog Polish (Batch Hardening)
1. **Fix 4 Runtime Exceptions & CDN Dependencies**:
   - `draw-to-smash`: Remove `cdnjs.cloudflare.com` dependency; bundle a lightweight local 2D physics solver or bundle Matter.js locally in `games/shared/vendor/matter.min.js`. Fix `rafId` TDZ before line 136.
   - `grid-claim`: Replace `gameOver(false);` at Line 110 with `isGameOver = true;`.
   - `neon-fusion`: Move `let gameState = 'START';` and `let animId;` above line 68 message listener to resolve TDZ.
   - `drive-protocol`: Fix Line 84: change `if(e.data === 'NEXORA_DESTROY_GAME')` to `if(e.data?.type === 'NEXORA_DESTROY_GAME')`.
2. **Purge AudioContext Across the 23 Missing Games**:
   - Insert standardized teardown: `if (audioCtx && audioCtx.state !== 'closed') { try { audioCtx.close(); } catch(e){} }` (or `actx` for `hex-stack` and `shadow-tag`).
3. **Cancel Animation Frame Loops Across the 14 Missing Games**:
   - In `cyber-runner`, `galaxy-dash`, `neon-drift-3d`, `suika-merge`, `retro-blocks`, `grid-shooter`, `void-ping`, `drive-protocol`, `shadow-tag`, `grid-claim`, `pixel-gridiron`, `dual-circuit`, `hole-io-clone`:
     - Assign `loopId = requestAnimationFrame(loop)`.
     - Inside `loop`, add guard: `if (isGameOver || isDestroyed) return;`.
     - In destroy handler, call `cancelAnimationFrame(loopId)`.
4. **Eliminate 40 Fake Dummy Listeners**:
   - Remove `window.addEventListener("message", ()=>{});`.
   - In each game's real message listener, normalize `'message'` to `"message"`.
5. **Standardize Score & XP Events Across the 20 Outdated Games**:
   - Replace `NEXORA_SUBMIT_SCORE` with:
     ```javascript
     window.parent.postMessage({ type: 'NEXORA_HIGHSCORE', payload: { score, gameId: 'SLUG' } }, '*');
     window.parent.postMessage({ type: 'NEXORA_GAME_XP', payload: { xp: Math.min(100, Math.max(10, Math.floor(score / 10))), gameId: 'SLUG' } }, '*');
     window.parent.postMessage({ type: 'NEXORA_GAME_OVER', payload: {} }, '*');
     ```
6. **Elevate Secondary Games with Game Juice**:
   - Connect secondary action, arcade, and puzzle games to `games/shared/nexora-juice.js` and `games/shared/nexora-audio.js` to add screen shake, particle bursts, and procedural BGM loops.

### Phase 3: Portal Shell Receiver Fix
- In `portal/pages/GamePlayer.js:941`:
  ```javascript
  // Before:
  const xp = data.payload ? data.payload.score : data.score;
  // After:
  const xp = data.payload?.xp ?? data.payload?.score ?? data.xp ?? data.score ?? 50;
  ```
  This immediately re-enables XP collection across all games.

### Phase 4: Automated Verification Hardening
- Update `scripts/test-e2e.js` and `tests/games-qa.spec.js` to run real V8 sandboxed execution across all 50 titles (verifying 0 console errors, unmounted audio state === 'closed', and 0 lingering RAF callbacks).
- Run full suite: `node scripts/test-codebase.js`, `node scripts/test-games-qa.js`, `node scripts/test-e2e.js`, `npm run build`.

---

## 8. Summary of Files Requiring Changes

| File Path | Description of Required Modification |
|---|---|
| `games/shared/nexora-sdk.js` | **NEW FILE**: Shared bidirectional SDK lifecycle manager. |
| `games/shared/nexora-juice.js` | **NEW FILE**: Shared 250-particle pool, trauma screen shake, input buffer. |
| `games/shared/nexora-audio.js` | **NEW FILE**: Shared 4-theme procedural WebAudio synth and SFX library. |
| `games/shared/nexora-touch.js` | **NEW FILE**: Shared floating virtual analog stick and touch HUD. |
| `portal/pages/GamePlayer.js` | Line 941: Fix `data.payload.xp` reading bug. |
| `games/active/draw-to-smash/index.html` | Eliminate `cdnjs` Matter.js CDN dependency; fix `rafId` TDZ; close `audioCtx`. |
| `games/active/grid-claim/index.html` | Fix `gameOver(false)` ReferenceError; cancel RAF; close `audioCtx`. |
| `games/active/neon-fusion/index.html` | Fix `gameState` TDZ; normalize double-quote listener. |
| `games/active/grapple-node/index.html` | Fix `cancelAnimationFrame(draw)` to pass numeric RAF handle; close `audioCtx`. |
| `games/active/drive-protocol/index.html` | Fix `e.data === 'NEXORA_DESTROY_GAME'` string equality bug; cancel RAF. |
| `games/active/cyber-runner/index.html` | Add `cancelAnimationFrame(rafId)` in destroy; stop RAF loop re-scheduling. |
| `games/active/galaxy-dash/index.html` | Add `cancelAnimationFrame(rafId)` in destroy; stop RAF loop re-scheduling. |
| `games/active/neon-drift-3d/index.html` | Add `cancelAnimationFrame(rafId)` in destroy; stop RAF loop re-scheduling. |
| `games/active/suika-merge/index.html` | Add `cancelAnimationFrame(rafId)` in destroy; stop RAF loop re-scheduling. |
| `games/active/{23_audio_leak_games}/*` | Add `audioCtx.close()` in destroy handler. |
| `games/active/{14_raf_leak_games}/*` | Assign RAF handles and add `cancelAnimationFrame(rafId)` in destroy. |
| `games/active/{20_sdk_desync_games}/*` | Emit `NEXORA_HIGHSCORE` and `NEXORA_GAME_XP` alongside `NEXORA_GAME_OVER`. |
| `games/active/{40_dummy_listener_games}/*`| Remove fake dummy listener; normalize real listener to double quotes. |
