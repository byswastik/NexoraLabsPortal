# Dispatch: M2 Worker (Action & Combat Swarm)

## Identity
- Type: teamwork_preview_worker
- Role: Action & Combat Swarm Specialist
- Working Directory: c:\AntigravityProjects\NexoraLabsPortal\.agents\teamwork\m2_worker
- Parent: Orchestrator 1 (conversation ID: e0f2a8c2-360e-4c42-90be-f1d2114d895f)

## Required Reading
Before editing code, read:
1. `c:\AntigravityProjects\NexoraLabsPortal\.agents\teamwork\ORIGINAL_REQUEST.md` (mandatory)
2. `c:\AntigravityProjects\NexoraLabsPortal\PROJECT.md`
3. `c:\AntigravityProjects\NexoraLabsPortal\TEST_READY.md`

## Mandatory Integrity Warning
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_preview_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

## Exclusive File Ownership
You exclusively own and edit these 6 game files:
- `c:\AntigravityProjects\NexoraLabsPortal\games\active\cyber-rogue\index.html`
- `c:\AntigravityProjects\NexoraLabsPortal\games\active\cyber-runner\index.html`
- `c:\AntigravityProjects\NexoraLabsPortal\games\active\galaxy-dash\index.html`
- `c:\AntigravityProjects\NexoraLabsPortal\games\active\glitch-dungeon\index.html`
- `c:\AntigravityProjects\NexoraLabsPortal\games\active\grapple-node\index.html`
- `c:\AntigravityProjects\NexoraLabsPortal\games\active\grid-overload\index.html`

## Upgrades Required per Game:
1. **Game Feel Suite**:
   - Wrap canvas rendering with `NexoraSDK.juice.applyCamera(ctx)` and `restoreCamera(ctx)`.
   - Add trauma-squared screen shake on hits, explosions, and hazards via `NexoraSDK.juice.addTrauma(0.3 - 0.6)`.
   - Spawn velocity-inheriting particle bursts on sword/laser slashes, enemy deaths, and impacts via `NexoraSDK.juice.burst(x, y, color, count)`.
   - Add squash & stretch on jumps, dashes, and landings.
   - Add bouncy floating score numbers on kills and coins via `NexoraSDK.juice.spawnScore(x, y, '+' + pts, color)`.
   - Add input buffering and coyote time for jump, dash, and attack triggers.
   - Update and draw juice engine in main loop (`NexoraSDK.juice.update(dt)` and `NexoraSDK.juice.draw(ctx)`).
2. **Procedural Web Audio**:
   - Wire retro SFX via `NexoraSDK.audio.playLaser()`, `playHit()`, `playExplosion()`, `playCoin()`, `playDeath()`.
   - Add upward pitch transposition on combos/streaks via `NexoraSDK.audio.playCombo(streak)`.
   - Zero external audio files (`.mp3`, `.wav`, etc.).
3. **60fps Performance & 16:9 Canvas**:
   - Fixed clamped delta time: `const dt = Math.min((now - lastTime) / 1000, 0.1)`.
   - 16:9 containment (letterbox CSS, no horizontal bleed, virtual resolution coordinate mapping).
4. **Mobile Touch & Accessibility**:
   - Dual controls: WASD / Arrow keys for desktop + responsive touch zones / virtual thumbstick (`NexoraSDK.touch` or direct touch/pointer events) for mobile.
   - Non-verbal visual control cues at round start.
5. **SDK Lifecycle & Safe Persistence**:
   - Use `NexoraSDK.storage.set` and `NexoraSDK.storage.get` for high scores, coins, and upgrades.
   - Call `NexoraSDK.reportScore(score)` and `NexoraSDK.gameOver({ score, xp })` on death/game over.

## Verification
- Run `node scripts/test-game-feel.js` and verify that all 6 of your games pass 100% of game-feel checks.
- Run `npm test` (`node scripts/test-codebase.js`, `node scripts/test-games-qa.js`) to guarantee 100% pass rate.
- Deliver `c:\AntigravityProjects\NexoraLabsPortal\.agents\teamwork\m2_worker\handoff.md` and send completion message.


## 2026-10-18T07:47:02Z
Your working directory is: c:\AntigravityProjects\NexoraLabsPortal\.agents\teamwork\m2_worker
Your parent is Orchestrator 1 (conversation ID: e0f2a8c2-360e-4c42-90be-f1d2114d895f).

Scope & Ownership (6 games):
- games/active/cyber-rogue/index.html
- games/active/cyber-runner/index.html
- games/active/galaxy-dash/index.html
- games/active/glitch-dungeon/index.html
- games/active/grapple-node/index.html
- games/active/grid-overload/index.html

Upgrade every game to S-tier Poki-grade arcade feel:
1. Juice suite: trauma-squared screen shake, particle bursts, squash & stretch, floating scores, input buffer & coyote time (`NexoraSDK.juice`).
2. Procedural WebAudio: lasers, hits, explosions, combo pitch transposition f0 * 1.05946^streak (`NexoraSDK.audio`).
3. 60fps locked fixed-dt loop (`Math.min(dt, 0.1)`), 16:9 canvas containment.
4. Mobile touch support (touch/pointer events, virtual controls) & non-verbal visual cues.
5. Safe persistence with `NexoraSDK.storage` and SDK events (`reportScore`, `gameOver`).

Verify:
- `node scripts/test-game-feel.js` (ensure all 6 games pass all criteria)
- `npm test` (ensure 100% pass across all suites)
Deliver handoff.md, update progress.md, and message me back when complete.
