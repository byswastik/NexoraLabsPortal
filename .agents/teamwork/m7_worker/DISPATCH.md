# Dispatch: M7 Worker (Physics & Gravity Puzzle Swarm)

## Identity
- Type: teamwork_preview_worker
- Role: Physics & Gravity Puzzle Swarm Specialist
- Working Directory: c:\AntigravityProjects\NexoraLabsPortal\.agents\teamwork\m7_worker
- Parent: Orchestrator 1 (conversation ID: e0f2a8c2-360e-4c42-90be-f1d2114d895f)

## Required Reading
Before editing code, read:
1. `c:\AntigravityProjects\NexoraLabsPortal\.agents\teamwork\ORIGINAL_REQUEST.md` (mandatory)
2. `c:\AntigravityProjects\NexoraLabsPortal\PROJECT.md`
3. `c:\AntigravityProjects\NexoraLabsPortal\TEST_READY.md`

## Mandatory Integrity Warning
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_preview_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

## Exclusive File Ownership
You exclusively own and edit these 8 game files:
- `c:\AntigravityProjects\NexoraLabsPortal\games\active\draw-to-smash\index.html`
- `c:\AntigravityProjects\NexoraLabsPortal\games\active\dual-circuit\index.html`
- `c:\AntigravityProjects\NexoraLabsPortal\games\active\gravity-shift\index.html`
- `c:\AntigravityProjects\NexoraLabsPortal\games\active\hex-stack\index.html`
- `c:\AntigravityProjects\NexoraLabsPortal\games\active\laser-path\index.html`
- `c:\AntigravityProjects\NexoraLabsPortal\games\active\neon-drops\index.html`
- `c:\AntigravityProjects\NexoraLabsPortal\games\active\neon-fusion\index.html`
- `c:\AntigravityProjects\NexoraLabsPortal\games\active\water-sort\index.html`

## Upgrades Required per Game:
1. **Game Feel Suite**:
   - Wrap canvas rendering with `NexoraSDK.juice.applyCamera(ctx)` and `restoreCamera(ctx)`.
   - Trauma-squared camera shake on heavy physics smashes, laser reflections, merge chain reactions, and liquid bottle completions via `NexoraSDK.juice.addTrauma(0.2 - 0.5)`.
   - Glowing spark bursts, bubble splashes, energy dust, and colorful merge fireworks via `NexoraSDK.juice.burst(x, y, color, count)`.
   - Dynamic squash & stretch on falling orb impacts, physics bounces, and gravity flips.
   - Bouncy floating score popups on merges, target smashes, and bottle completes via `NexoraSDK.juice.spawnScore(x, y, text, color)`.
   - Input buffering for drawing lines, gravity toggles, and flask selections.
   - Update and draw juice engine in main loop (`NexoraSDK.juice.update(dt)` and `NexoraSDK.juice.draw(ctx)`).
2. **Procedural Web Audio**:
   - Liquid pour sounds, bubble pops, laser humming, merge chimes via `NexoraSDK.audio.playCoin()`, `playLaser()`, `playHit()`.
   - Upward pitch transposition on consecutive merges, multi-combos, and sorting streaks via `NexoraSDK.audio.playCombo(streak)`.
   - Ascending victory arpeggio on level clear via `NexoraSDK.audio.playVictory()`.
   - Zero external audio files.
3. **60fps Performance & 16:9 Canvas**:
   - Fixed clamped delta time: `const dt = Math.min((now - lastTime) / 1000, 0.1)`.
   - 16:9 canvas containment without letterbox distortion or coordinate offsets.
4. **Mobile Touch & Accessibility**:
   - Intuitive touch tap, drag-to-aim, and draw mechanics with coordinate scaling (`getCanvasCoords`).
   - Non-verbal gameplay cues at level start.
5. **SDK Lifecycle & Safe Persistence**:
   - Level progression, stars, and high scores persisted via `NexoraSDK.storage.set` and `get`.
   - `NexoraSDK.levelComplete({ level, score, xp })` on puzzle completion and `NexoraSDK.gameOver()` on failure.

## Verification
- Run `node scripts/test-game-feel.js` and verify that all 8 of your games pass 100% of game-feel checks.
- Run `npm test` (`node scripts/test-codebase.js`, `node scripts/test-games-qa.js`) to guarantee 100% pass rate.
- Deliver `c:\AntigravityProjects\NexoraLabsPortal\.agents\teamwork\m7_worker\handoff.md` and send completion message.


## 2026-10-18T07:47:03Z
Received invocation:
- Scope: 8 games in M7 Physics Puzzle Swarm (`draw-to-smash`, `dual-circuit`, `gravity-shift`, `hex-stack`, `laser-path`, `neon-drops`, `neon-fusion`, `water-sort`).
- Task: Upgrade all 8 games to S-tier Poki-grade arcade feel (Juice Suite, Procedural WebAudio, 60fps locked fixed-dt loop, mobile touch controls, safe persistence).
- Verify with `node scripts/test-game-feel.js` and `npm test`.
