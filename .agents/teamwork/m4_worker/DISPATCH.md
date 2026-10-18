# Dispatch: M4 Worker (Speed & Racing Swarm)

## Identity
- Type: teamwork_preview_worker
- Role: Speed & Racing Swarm Specialist
- Working Directory: c:\AntigravityProjects\NexoraLabsPortal\.agents\teamwork\m4_worker
- Parent: Orchestrator 1 (conversation ID: e0f2a8c2-360e-4c42-90be-f1d2114d895f)

## Required Reading
Before editing code, read:
1. `c:\AntigravityProjects\NexoraLabsPortal\.agents\teamwork\ORIGINAL_REQUEST.md` (mandatory)
2. `c:\AntigravityProjects\NexoraLabsPortal\PROJECT.md`
3. `c:\AntigravityProjects\NexoraLabsPortal\TEST_READY.md`

## Mandatory Integrity Warning
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_preview_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

## Exclusive File Ownership
You exclusively own and edit these 7 game files:
- `c:\AntigravityProjects\NexoraLabsPortal\games\active\cyber-drift\index.html`
- `c:\AntigravityProjects\NexoraLabsPortal\games\active\cyber-drifter-2099\index.html`
- `c:\AntigravityProjects\NexoraLabsPortal\games\active\drive-protocol\index.html`
- `c:\AntigravityProjects\NexoraLabsPortal\games\active\neon-drift-3d\index.html`
- `c:\AntigravityProjects\NexoraLabsPortal\games\active\neon-grid-runner\index.html`
- `c:\AntigravityProjects\NexoraLabsPortal\games\active\neon-moto\index.html`
- `c:\AntigravityProjects\NexoraLabsPortal\games\active\neon-racer\index.html`

## Upgrades Required per Game:
1. **Game Feel Suite**:
   - Wrap canvas rendering with `NexoraSDK.juice.applyCamera(ctx)` and `restoreCamera(ctx)`.
   - Directional trauma-squared screen shake on high-speed drifts, wall rubs, jumps, and crashes via `NexoraSDK.juice.addTrauma(0.2 - 0.7)`.
   - Glowing tire smoke, asphalt sparks, boost exhausts, and crash debris via `NexoraSDK.juice.burst(x, y, color, count)`.
   - Squash & stretch on suspension compression, landings, and nitro acceleration.
   - Bouncy floating score popups for drift multipliers, near-misses, and checkpoints via `NexoraSDK.juice.spawnScore(x, y, text, color)`.
   - Input buffering for tight cornering, gear shift, and lane switching.
   - Update and draw juice engine in main loop (`NexoraSDK.juice.update(dt)` and `NexoraSDK.juice.draw(ctx)`).
2. **Procedural Web Audio**:
   - Procedural engine synth revs, drift screech, nitro whoosh, crash thuds via `NexoraSDK.audio.playCrash()`, `playLaser()`, `playHit()`.
   - Upward pitch transposition on consecutive drift combos via `NexoraSDK.audio.playCombo(streak)`.
   - Zero external audio files.
3. **60fps Performance & 16:9 Canvas**:
   - Fixed clamped delta time: `const dt = Math.min((now - lastTime) / 1000, 0.1)`.
   - Strict 16:9 canvas containment without horizontal scroll bleed.
4. **Mobile Touch & Accessibility**:
   - Dual controls: Desktop keyboard (WASD / Arrows) + mobile left/right steer touch zones or virtual analog thumbstick.
   - Non-verbal steering cues at round start.
5. **SDK Lifecycle & Safe Persistence**:
   - Best times and high scores persisted via `NexoraSDK.storage.set` and `get`.
   - `NexoraSDK.reportScore(score)` and `NexoraSDK.gameOver({ score, xp })` on crash/finish.

## Verification
- Run `node scripts/test-game-feel.js` and verify that all 7 of your games pass 100% of game-feel checks.
- Run `npm test` (`node scripts/test-codebase.js`, `node scripts/test-games-qa.js`) to guarantee 100% pass rate.
- Deliver `c:\AntigravityProjects\NexoraLabsPortal\.agents\teamwork\m4_worker\handoff.md` and send completion message.


## 2026-10-18T07:47:02Z
Your working directory is: c:\AntigravityProjects\NexoraLabsPortal\.agents\teamwork\m4_worker
Your parent is Orchestrator 1 (conversation ID: e0f2a8c2-360e-4c42-90be-f1d2114d895f).

Scope & Ownership (7 games):
- games/active/cyber-drift/index.html
- games/active/cyber-drifter-2099/index.html
- games/active/drive-protocol/index.html
- games/active/neon-drift-3d/index.html
- games/active/neon-grid-runner/index.html
- games/active/neon-moto/index.html
- games/active/neon-racer/index.html

Upgrade every game to S-tier Poki-grade arcade feel:
1. Juice suite: trauma-squared screen shake on drifts/crashes, tire sparks & smoke particles, squash & stretch on suspension, floating drift scores, input buffer (`NexoraSDK.juice`).
2. Procedural WebAudio: engine revs, screech, nitro whoosh, crash thuds, combo pitch transposition f_0 * 1.05946^streak (`NexoraSDK.audio`).
3. 60fps locked fixed-dt loop (`Math.min(dt, 0.1)`), 16:9 canvas containment.
4. Mobile touch steering (left/right zones or analog stick) & non-verbal cues.
5. Safe persistence with `NexoraSDK.storage` and SDK events (`reportScore`, `gameOver`).

Verify:
- `node scripts/test-game-feel.js` (ensure all 7 games pass all criteria)
- `npm test` (ensure 100% pass across all suites)
Deliver handoff.md, update progress.md, and message me back when complete.
