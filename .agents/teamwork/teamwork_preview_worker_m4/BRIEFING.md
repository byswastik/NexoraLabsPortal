# BRIEFING — 2026-10-01T14:58:06Z

## Mission
Harden the entire 50-game catalog in `games/active/` to guarantee zero memory leaks, clean unmounts, robust mute synchronization, and score/XP transmissions.

## 🔒 My Identity
- Archetype: worker
- Roles: implementer, qa, specialist
- Working directory: c:/AntigravityProjects/NexoraLabsPortal/.agents/teamwork/teamwork_preview_worker_m4
- Original parent: 81dc6ff6-bbad-4147-9ad1-9e48504498dc
- Milestone: M4 (Catalog Game Teardown & Lifecycle Hardening)

## 🔒 Key Constraints
- Exclusively own `games/active/*/index.html` (all 50 catalog games).
- Do NOT edit portal files or test runner files.
- DO NOT CHEAT. All implementations must be genuine.
- Standardize AudioContext cleanup on NEXORA_DESTROY_GAME: `if (audioCtx && audioCtx.state !== 'closed') audioCtx.close();`.
- Standardize RAF loop cancellation: `cancelAnimationFrame(rafId)` on unmount.
- Fix drive-protocol bug: `e.data?.type === 'NEXORA_DESTROY_GAME'`.
- Standardize mute listener: check `e.data.payload?.isMuted` and fallback `e.data.muted`.
- Transmit NEXORA_HIGHSCORE and NEXORA_GAME_XP to window.parent.
- Double-quote message listener: `window.addEventListener("message"`.
- Must pass `node scripts/test-codebase.js`, `node scripts/test-games-qa.js`, `node scripts/test-e2e.js`, `npm run build`.

## Current Parent
- Conversation ID: 81dc6ff6-bbad-4147-9ad1-9e48504498dc
- Updated: not yet

## Task Summary
- **What to build**: Full catalog game lifecycle teardown, mute synchronization, audio context closing, requestAnimationFrame cancellation, score/XP postMessage broadcasting, and double-quoted message listener adherence across all 50 games.
- **Success criteria**: Zero leaks, 100% tests passing on test-codebase (730/730), test-games-qa (401/401), test-e2e (284/284), npm run build < 1.5s.
- **Interface contracts**: PROJECT.md & TEST_READY.md
- **Code layout**: `games/active/<slug>/index.html`

## Key Decisions Made
- [TBD]

## Artifact Index
- DISPATCH.md — Assignment instructions
- BRIEFING.md — Working memory & state tracking
- progress.md — Liveness & heartbeat
- changes.md — Detailed list of game modifications
- handoff.md — Final 5-component handoff report

## Change Tracker
- **Files modified**: [TBD]
- **Build status**: [TBD]
- **Pending issues**: [TBD]

## Quality Status
- **Build/test result**: [TBD]
- **Lint status**: [TBD]
- **Tests added/modified**: [TBD]

## Loaded Skills
- None
