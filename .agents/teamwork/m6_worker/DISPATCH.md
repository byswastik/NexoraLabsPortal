# Dispatch: M6 Worker (Rhythm, Typing & Territory Swarm)

## Identity
- Type: teamwork_preview_worker
- Role: Rhythm, Typing & Territory Swarm Specialist
- Working Directory: c:\AntigravityProjects\NexoraLabsPortal\.agents\teamwork\m6_worker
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
- `c:\AntigravityProjects\NexoraLabsPortal\games\active\glitch-typing\index.html`
- `c:\AntigravityProjects\NexoraLabsPortal\games\active\grid-claim\index.html`
- `c:\AntigravityProjects\NexoraLabsPortal\games\active\neon-pulse\index.html`
- `c:\AntigravityProjects\NexoraLabsPortal\games\active\neon-snake\index.html`
- `c:\AntigravityProjects\NexoraLabsPortal\games\active\pixel-gridiron\index.html`
- `c:\AntigravityProjects\NexoraLabsPortal\games\active\rhythm-tap\index.html`
- `c:\AntigravityProjects\NexoraLabsPortal\games\active\territory-io\index.html`

## Upgrades Required per Game:
1. **Game Feel Suite**:
   - Wrap canvas rendering with `NexoraSDK.juice.applyCamera(ctx)` and `restoreCamera(ctx)`.
   - Trauma-squared camera shake on word clears, territory captures, rhythm hits, snake crashes, and tackles via `NexoraSDK.juice.addTrauma(0.2 - 0.5)`.
   - Glowing confetti bursts, beat rings, energy trails, and matrix dust via `NexoraSDK.juice.burst(x, y, color, count)`.
   - Squash & stretch on snake eating, rhythm note landing, player turns, and runner tackles.
   - Bouncy floating score popups for perfect beats, territory percentages, and word combos via `NexoraSDK.juice.spawnScore(x, y, text, color)`.
   - Input buffering for tight rhythm taps, snake direction turns, and typing inputs.
   - Update and draw juice engine in main loop (`NexoraSDK.juice.update(dt)` and `NexoraSDK.juice.draw(ctx)`).
2. **Procedural Web Audio**:
   - Punchy retro beats, synth chimes, and coin pickups via `NexoraSDK.audio.playHit()`, `playCoin()`, `playLaser()`.
   - Ascending combo pitch shift on rhythm chains, typing streaks, and food collection via `NexoraSDK.audio.playCombo(streak)`.
   - Zero external audio files.
3. **60fps Performance & 16:9 Canvas**:
   - Fixed clamped delta time: `const dt = Math.min((now - lastTime) / 1000, 0.1)`.
   - Strict 16:9 canvas containment without viewport bleed.
4. **Mobile Touch & Accessibility**:
   - Dual controls: Keyboard + intuitive mobile touch controls (swipe/tap zones or on-screen rhythm buttons).
   - Non-verbal control indicators at round start.
5. **SDK Lifecycle & Safe Persistence**:
   - High scores persisted via `NexoraSDK.storage.set` and `get`.
   - `NexoraSDK.reportScore(score)` and `NexoraSDK.gameOver({ score, xp })` on game over.

## Verification
- Run `node scripts/test-game-feel.js` and verify that all 7 of your games pass 100% of game-feel checks.
- Run `npm test` (`node scripts/test-codebase.js`, `node scripts/test-games-qa.js`) to guarantee 100% pass rate.
- Deliver `c:\AntigravityProjects\NexoraLabsPortal\.agents\teamwork\m6_worker\handoff.md` and send completion message.


## 2026-10-18T07:47:03Z
Your working directory is: c:\AntigravityProjects\NexoraLabsPortal\.agents\teamwork\m6_worker
Your parent is Orchestrator 1 (conversation ID: e0f2a8c2-360e-4c42-90be-f1d2114d895f).

Scope & Ownership (7 games):
- games/active/glitch-typing/index.html
- games/active/grid-claim/index.html
- games/active/neon-pulse/index.html
- games/active/neon-snake/index.html
- games/active/pixel-gridiron/index.html
- games/active/rhythm-tap/index.html
- games/active/territory-io/index.html
