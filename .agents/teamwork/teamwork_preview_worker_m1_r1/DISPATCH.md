## 2026-10-03T09:59:56Z
You are Worker M1: Game Engine Shared Architecture & 50-Game Catalog Polish (R1).
Your working directory is: c:/AntigravityProjects/NexoraLabsPortal/.agents/teamwork/teamwork_preview_worker_m1_r1
Project directory: c:/AntigravityProjects/NexoraLabsPortal
Authoritative requirements: c:/AntigravityProjects/NexoraLabsPortal/.agents/teamwork/ORIGINAL_REQUEST.md (read this FIRST before anything else, especially Follow-up 2026-10-03T09:38:00Z §R1).

Prior work & survey references:
- c:/AntigravityProjects/NexoraLabsPortal/.agents/teamwork/orchestrator_2/PROJECT.md
- c:/AntigravityProjects/NexoraLabsPortal/.agents/teamwork/teamwork_preview_explorer_survey_r1/survey_report.md
- c:/AntigravityProjects/NexoraLabsPortal/.agents/teamwork/teamwork_preview_explorer_survey_r1/handoff.md

FILE WRITE OWNERSHIP:
You EXCLUSIVELY own and may modify files in:
- `games/shared/*`
- `games/active/*` (all 50 catalog games)
You MUST NOT write to any files under `portal/`, `public/`, `tests/`, or `scripts/`.

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_preview_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

Your Tasks:
1. Create `games/shared/` modular utilities:
   - `nexora-sdk.js`: Standardizes bidirectional postMessage protocol (NEXORA_GAME_READY, NEXORA_HIGHSCORE, NEXORA_GAME_XP, NEXORA_GAME_OVER, and handles NEXORA_DESTROY_GAME, NEXORA_SET_MUTE, NEXORA_PAUSE_GAME, NEXORA_RESUME_GAME). Unregisters RAF, closes AudioContext, clears intervals, simulates WebGL/2D context loss on unmount.
   - `nexora-juice.js`: Procedural pooled particle engine (sparks, explosions, thruster ribbons, debris) with additive blending (lighter), trauma screen shake [0, 1], chromatic flash, hit-pause frame freezes.
   - `nexora-audio.js`: Multi-track Web Audio synth BGM (16-step sequencer) and dynamic procedural SFX with volume/mute controls and safe audioCtx.close().
   - `nexora-touch.js`: Mobile touch input helper (virtual thumbstick & gesture mapping).
2. Fix 4 runtime crash bugs:
   - `draw-to-smash`: Remove blocked external CDN `<script src="https://cdnjs.cloudflare.com/...">` (violates CSP in `_headers:10`). Bundle or inline lightweight physics so it boots cleanly offline. Fix TDZ on `rafId`.
   - `grid-claim`: Fix `gameOver(false)` call to use `isGameOver = true` / proper handler so `audioCtx.close()` executes.
   - `neon-fusion`: Fix TDZ reference error where `gameState = 'DESTROYED'` was assigned before declaration.
   - `drive-protocol`: Fix `e.data === 'NEXORA_DESTROY_GAME'` to inspect `(e.data?.type === 'NEXORA_DESTROY_GAME' || e.data === 'NEXORA_DESTROY_GAME')`.
   - `grapple-node`: Fix `cancelAnimationFrame(draw)` to cancel the stored numeric animation handle.
3. Standardize unmount teardown across all 50 games:
   - Ensure 100% of games close their AudioContext (`audioCtx.close()`) on `NEXORA_DESTROY_GAME`.
   - Ensure 100% of games cancel their `requestAnimationFrame` and guard their render loops (`if (destroyed) return;`).
   - Release WebGL / 2D contexts on destroy.
4. Bidirectional SDK sync:
   - Normalize all 20 desynced games to emit `{ type: 'NEXORA_HIGHSCORE', payload: { score, gameId } }`, `{ type: 'NEXORA_GAME_XP', payload: { xp, gameId } }`, and `{ type: 'NEXORA_GAME_OVER', payload: { score, gameId } }`.
5. Secondary catalog juice:
   - Elevate secondary catalog games with pooled particles, impact shake, and WebAudio BGM/sfx.
6. Remove fake dummy listeners (`window.addEventListener("message", ()=>{});`) and standardize the real listeners to double quotes: `window.addEventListener("message", ...)` so `test-codebase.js` and `test-games-qa.js` pass with 100% compliance.
7. Verification:
   - Run `node scripts/test-games-qa.js`
   - Run `node scripts/test-codebase.js`
   - Document commands and results in `changes.md` and `handoff.md`.
   - Send completion message to parent when done.
