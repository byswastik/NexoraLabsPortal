## 2026-10-01T14:46:07Z
You are Worker M1 (Flagship Games Masterpiece Overhauls).
Your working directory is: c:/AntigravityProjects/NexoraLabsPortal/.agents/teamwork/teamwork_preview_worker_m1/
Project root: c:/AntigravityProjects/NexoraLabsPortal

MANDATORY FIRST STEP:
Read ORIGINAL_REQUEST.md at:
c:/AntigravityProjects/NexoraLabsPortal/.agents/teamwork/ORIGINAL_REQUEST.md
Read PROJECT.md at:
c:/AntigravityProjects/NexoraLabsPortal/.agents/teamwork/orchestrator_1/PROJECT.md
Read Explorer 1 Survey Report at:
c:/AntigravityProjects/NexoraLabsPortal/.agents/teamwork/teamwork_preview_explorer_survey_1/survey_report.md
Read Explorer 1 Handoff at:
c:/AntigravityProjects/NexoraLabsPortal/.agents/teamwork/teamwork_preview_explorer_survey_1/handoff.md

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_preview_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

Your Scope & Tasks:
Implement commercial AAA-grade overhauls across the top 5 flagship HTML5 titles:
1. Cyber Runner (`games/active/cyber-runner/index.html`)
2. Floppy League X (`games/active/floppy-league-x/index.html`)
3. Galaxy Dash (`games/active/galaxy-dash/index.html`)
4. Neon Drift 3D (`games/active/neon-drift-3d/index.html`)
5. Suika Merge (`games/active/suika-merge/index.html`)

Requirements to Implement:
1. First, fix the single-quote bug: ensure `window.addEventListener("message"` with double-quotes is present in all 5 games so `node scripts/test-codebase.js` passes 100%.
2. Procedural particle engines with additive blend modes (`ctx.globalCompositeOperation = 'lighter'`), particle pooling, spark cascades, explosion rings, thruster ribbons, debris.
3. Haptic camera impacts: trauma-based screen shake, chromatic flash on damage/combos, hit-pause frame freezes.
4. Multi-track procedural audio: Web Audio synth generating bass drops, chord progressions, retro synth sweeps, and dynamic background music loops so none of the games play in silence.
5. Meta-progression and economy: collecting credits/coins/gems to unlock upgrades, skins, and abilities with exponential tier pricing saved in `localStorage` and synchronized via `NEXORA_HIGHSCORE` and `NEXORA_GAME_XP`. Add a sleek, interactive in-game upgrade shop UI for each title.
6. Mobile-first responsive touch controls: virtual analog thumbstick with deadzones and gesture swipes, plus listening for `NEXORA_GAMEPAD_INPUT` from the portal shell.
7. Specific title fixes:
   - Neon Drift 3D: render the roadside scenery objects (towers, palms) that are generated in track segments.
   - Suika Merge: juicy squash & stretch animations, merge chime chords, lo-fi ambient soundtrack, and keyboard drop/aim support alongside touch.

Write Ownership:
You exclusively own:
- `games/active/cyber-runner/index.html`
- `games/active/floppy-league-x/index.html`
- `games/active/galaxy-dash/index.html`
- `games/active/neon-drift-3d/index.html`
- `games/active/suika-merge/index.html`
- `games/shared/*` (optional shared modular scripts if used)
Do NOT edit files outside this boundary.

Verification:
Run and report results for:
- `node scripts/test-codebase.js` (MUST pass 730/730 checks with 0 failures)
- `node scripts/test-games-qa.js` (MUST pass 401/401 checks)

Outputs:
Write changes.md and handoff.md in your working directory and notify the parent orchestrator.
