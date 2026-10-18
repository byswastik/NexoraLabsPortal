# Dispatch: M1 Worker 1 (Shared Engine Core)

## Identity
- Type: teamwork_preview_worker
- Role: Shared Engine Core Worker
- Working Directory: c:\AntigravityProjects\NexoraLabsPortal\.agents\teamwork\m1_worker_1
- Parent: Orchestrator 1 (conversation ID: e0f2a8c2-360e-4c42-90be-f1d2114d895f)

## Required Reading
Before writing any code, you MUST read:
1. `c:\AntigravityProjects\NexoraLabsPortal\.agents\teamwork\ORIGINAL_REQUEST.md` (mandatory)
2. `c:\AntigravityProjects\NexoraLabsPortal\PROJECT.md` (authoritative architecture and interface contracts)
3. `c:\AntigravityProjects\NexoraLabsPortal\.agents\teamwork\survey_explorer_2\analysis.md` (detailed SDK, audio, and juice architecture specifications)

## Mandatory Integrity Warning
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_preview_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

## Objective & Scope
You own exclusively:
- `c:\AntigravityProjects\NexoraLabsPortal\games\shared\nexora-sdk.js`
- `c:\AntigravityProjects\NexoraLabsPortal\games\shared\nexora-audio.js`
- `c:\AntigravityProjects\NexoraLabsPortal\games\shared\nexora-juice.js`
- `c:\AntigravityProjects\NexoraLabsPortal\games\shared\nexora-touch.js`

### Implementation Requirements:
1. **Three-Tier Safe Persistence (`NexoraSDK.storage`)**:
   - Probe `window.localStorage` with try/catch.
   - If blocked or throwing `SecurityError` (incognito/sandboxed iframes), fall back transparently to in-memory store.
   - On `set(key, value)`, update memory store, try/catch `localStorage`, and postMessage `NEXORA_SAVE_STATE` with `{ state, gameId }` to `window.parent`.
   - On boot, emit `NEXORA_LOAD_STATE`. Listen for `NEXORA_STATE_LOADED` and hydrate in-memory store.

2. **Procedural Web Audio API Engine (`NexoraSDK.audio` & `nexora-audio.js`)**:
   - Zero external audio files (`.mp3`, `.wav`, `.ogg`).
   - Native procedural synthesis: `playLaser`, `playExplosion`, `playHit`, `playCoin`, `playPowerup`, `playJump`, `playCrash`, `playDeath`, `playVictory`.
   - Ascending combo/streak pitch transposition: $f_0 \cdot 1.05946^{\text{streak}}$ (`playCombo(streak)`).
   - Global mute synchronization: listen for `NEXORA_SDK_MUTE_TOGGLE`, `NEXORA_SET_MUTE`, `NEXORA_MUTE_AUDIO` and mute master gain.
   - Clean destruction: on `NEXORA_DESTROY_GAME` or `destroy()`, close all active `AudioContext` instances and clear references.

3. **"Juice It or Lose It" Game Feel Suite (`NexoraSDK.juice` & `nexora-juice.js`)**:
   - Object-pooled particles: pre-allocate 250 `Particle` instances at init. Methods: `burst(x, y, color, count, options)`, `sparks`, `explosion`, `trail`. Velocity inheritance from emitters.
   - Trauma-squared camera shake ($S = T^2$): `addTrauma(amount)`, `applyCamera(ctx)`, `restoreCamera(ctx)`. Smooth decay ($dt \times 1.6$).
   - Squash-and-stretch dynamic spring recovery helper.
   - Bouncy floating score numbers: `spawnScore(x, y, text, color)`.
   - Input buffering (120–150ms window) and coyote time (80–120ms): `bufferInput(action)`, `consumeInput(action, windowMs)`.

4. **Universal Access via `NexoraSDK`**:
   - Enrich `nexora-sdk.js` so that `NexoraSDK.audio`, `NexoraSDK.juice`, `NexoraSDK.touch`, and `NexoraSDK.storage` are immediately accessible to any game that imports `/games/shared/nexora-sdk.js`.
   - Ensure backward compatibility: standalone imports of `nexora-audio.js`, `nexora-juice.js`, `nexora-touch.js` must also work seamlessly and bind to `window.NexoraAudio`, `window.NexoraJuice`, `window.NexoraTouch`.

5. **Verification**:
   - Run `node scripts/test-codebase.js` and `node scripts/test-games-qa.js`.
   - Ensure 100% checks pass with 0 failures.

Write your report to `c:\AntigravityProjects\NexoraLabsPortal\.agents\teamwork\m1_worker_1\handoff.md`.
Update `progress.md` with your timestamp and send a message back when complete.
