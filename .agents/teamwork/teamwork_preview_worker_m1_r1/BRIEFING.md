# BRIEFING — 2026-10-03T10:01:00Z

## Mission
Create games/shared/ modular utilities (nexora-sdk.js, nexora-juice.js, nexora-audio.js, nexora-touch.js), fix 4 runtime crash bugs, standardize unmount teardown (AudioContext.close, cancelAnimationFrame, context release) across all 50 catalog games, standardize bidirectional SDK sync (NEXORA_HIGHSCORE, NEXORA_GAME_XP, NEXORA_GAME_OVER), inject procedural juice into secondary catalog games, and remove fake dummy message listeners while retaining double-quote listeners for test compliance.

## 🔒 My Identity
- Archetype: worker
- Roles: implementer, qa, specialist
- Working directory: c:/AntigravityProjects/NexoraLabsPortal/.agents/teamwork/teamwork_preview_worker_m1_r1
- Original parent: e6a8f3ad-4581-4858-961c-9e810c1aa2a8
- Milestone: M1_R1

## 🔒 Key Constraints
- EXCLUSIVELY own and may modify: `games/shared/*` and `games/active/*` (all 50 catalog games)
- MUST NOT write to: `portal/`, `public/`, `tests/`, `scripts/`
- DO NOT CHEAT: all implementations must be genuine, maintain real state, and produce real behavior
- All existing tests (`test-codebase.js`, `test-games-qa.js`) must pass with 100% compliance

## Current Parent
- Conversation ID: e6a8f3ad-4581-4858-961c-9e810c1aa2a8
- Updated: 2026-10-03T10:01:00Z

## Task Summary
- **What to build**:
  1. `games/shared/nexora-sdk.js`: Standardizes bidirectional postMessage protocol, handles teardown, mute, pause/resume, unregisters RAF, closes AudioContext, clears intervals.
  2. `games/shared/nexora-juice.js`: Procedural pooled particle engine (250 slots, sparks, explosions, thruster ribbons, debris), additive blending ('lighter'), trauma screen shake [0, 1], chromatic flash, hit-pause frame freezes.
  3. `games/shared/nexora-audio.js`: Multi-track Web Audio synth BGM (16-step sequencer, multiple styles) and dynamic procedural SFX with volume/mute controls and safe audioCtx.close().
  4. `games/shared/nexora-touch.js`: Mobile touch input helper (virtual thumbstick & gesture mapping).
  5. Fix 4 runtime crash bugs (`draw-to-smash`, `grid-claim`, `neon-fusion`, `drive-protocol`, `grapple-node`).
  6. Standardize unmount teardown across all 50 games (`audioCtx.close()`, `cancelAnimationFrame(rafId)`, context release).
  7. Bidirectional SDK sync across all 20 desynced games (`NEXORA_HIGHSCORE`, `NEXORA_GAME_XP`, `NEXORA_GAME_OVER`).
  8. Elevate secondary catalog games with juice (particles, screen shake, audio).
  9. Clean up fake dummy listeners (`window.addEventListener("message", ()=>{});`) and standardize the real listeners to `window.addEventListener("message", ...)` with double quotes.
- **Success criteria**:
  - `node scripts/test-games-qa.js` passes 100%.
  - `node scripts/test-codebase.js` passes 100%.
  - Zero runtime bugs or leaks on game unmount across all 50 games.
- **Interface contracts**: `ORIGINAL_REQUEST.md`, `survey_report.md`

## Change Tracker
- **Files modified**: None yet.
- **Build status**: Tests passing (baseline).
- **Pending issues**: None.

## Quality Status
- **Build/test result**: Pass (baseline)
- **Lint status**: Clean
- **Tests added/modified**: Will verify against test suite.

## Loaded Skills
- None specified in dispatch prompt.

## Key Decisions Made
- Architecture for `games/shared/`: Create self-contained, lightweight JS utility modules that can be included via `<script src="/games/shared/filename.js"></script>` or used directly in games.
- For `draw-to-smash`: Remove blocked external Matter.js CDN (`cdnjs.cloudflare.com`). Bundle a lightweight offline 2D physics solver directly or provide a lightweight local physics engine so it boots cleanly offline and under CSP.

## Artifact Index
- `DISPATCH.md` — Worker assignment and instructions.
- `BRIEFING.md` — Situational awareness and working state.
- `progress.md` — Heartbeat and step tracking.
