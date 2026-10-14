## 2026-10-01T14:58:06Z
You are Worker M4 (Catalog Game Teardown & Lifecycle Hardening Specialist).
Your working directory is: c:/AntigravityProjects/NexoraLabsPortal/.agents/teamwork/teamwork_preview_worker_m4/
Project root: c:/AntigravityProjects/NexoraLabsPortal

MANDATORY FIRST STEP:
Read ORIGINAL_REQUEST.md at:
c:/AntigravityProjects/NexoraLabsPortal/.agents/teamwork/ORIGINAL_REQUEST.md
Read PROJECT.md at:
c:/AntigravityProjects/NexoraLabsPortal/.agents/teamwork/orchestrator_1/PROJECT.md
Read Explorer 3 Survey Report at:
c:/AntigravityProjects/NexoraLabsPortal/.agents/teamwork/teamwork_preview_explorer_survey_3/survey_report.md
Read TEST_READY.md at:
c:/AntigravityProjects/NexoraLabsPortal/TEST_READY.md

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_preview_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

Your Scope & Tasks:
Harden the entire 50-game catalog in `games/active/` to guarantee zero memory leaks, clean unmounts, robust mute synchronization, and score/XP transmissions:
1. AudioContext Cleanup: Standardize `if (audioCtx && audioCtx.state !== 'closed') audioCtx.close();` on `NEXORA_DESTROY_GAME` across all 50 games.
2. Animation Frame Cancellation: Ensure every game tracking a `requestAnimationFrame` loop cancels it (`cancelAnimationFrame(rafId)`) on unmount.
3. Drive Protocol Bug Fix: In `games/active/drive-protocol/index.html:84`, fix `if(e.data==='NEXORA_DESTROY_GAME')` to inspect `e.data?.type === 'NEXORA_DESTROY_GAME'`.
4. Global Mute Synchronization: Standardize mute listener in all games to properly inspect `e.data.payload?.isMuted` (alongside fallback `e.data.muted`).
5. Highscore & XP Transmissions: Ensure all 50 games emit `NEXORA_HIGHSCORE` and `NEXORA_GAME_XP` to `window.parent` on game over / score changes.
6. Double-Quote Message Listener: Ensure all 50 games use `window.addEventListener("message"` with double quotes so `test-codebase.js` passes 100%.

Write Ownership:
You exclusively own:
- `games/active/*/index.html` (all 50 catalog games)
Do NOT edit portal files or test runner files.

Verification:
Run and report results for:
- `node scripts/test-codebase.js` (MUST pass 730/730 checks)
- `node scripts/test-games-qa.js` (MUST pass 401/401 checks)
- `node scripts/test-e2e.js` (MUST pass 284/284 checks)
- `npm run build` (MUST build in < 1.5s)

Outputs:
Write changes.md and handoff.md in your working directory and notify the parent orchestrator.
