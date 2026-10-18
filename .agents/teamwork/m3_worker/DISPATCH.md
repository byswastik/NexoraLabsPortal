# Dispatch: M3 Worker (Shooters & Reflex Arcade Swarm)

## Identity
- Type: teamwork_preview_worker
- Role: Shooters & Reflex Arcade Swarm Specialist
- Working Directory: c:\AntigravityProjects\NexoraLabsPortal\.agents\teamwork\m3_worker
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
- `c:\AntigravityProjects\NexoraLabsPortal\games\active\cosmic-swarm\index.html`
- `c:\AntigravityProjects\NexoraLabsPortal\games\active\grid-shooter\index.html`
- `c:\AntigravityProjects\NexoraLabsPortal\games\active\neon-knight\index.html`
- `c:\AntigravityProjects\NexoraLabsPortal\games\active\neon-strike-force\index.html`
- `c:\AntigravityProjects\NexoraLabsPortal\games\active\plasma-assault\index.html`
- `c:\AntigravityProjects\NexoraLabsPortal\games\active\quantum-flapper\index.html`
- `c:\AntigravityProjects\NexoraLabsPortal\games\active\shadow-tag\index.html`

## Upgrades Required per Game:
1. **Game Feel Suite**:
   - Wrap canvas rendering with `NexoraSDK.juice.applyCamera(ctx)` and `restoreCamera(ctx)`.
   - Add trauma-squared screen shake on heavy alien explosions and hits via `NexoraSDK.juice.addTrauma(0.3 - 0.6)`.
   - Cascading particle bursts on laser impacts, alien shrapnel, and plasma bursts via `NexoraSDK.juice.burst(x, y, color, count)`.
   - Squash & stretch on ship recoil, flap impulse, or jumps.
   - Bouncy floating score popups on kills via `NexoraSDK.juice.spawnScore(x, y, '+' + pts, color)`.
   - Update and draw juice engine in main loop (`NexoraSDK.juice.update(dt)` and `NexoraSDK.juice.draw(ctx)`).
   - Input buffering for laser triggers and dodge actions.
2. **Procedural Web Audio**:
   - Punchy retro lasers via `NexoraSDK.audio.playLaser()`.
   - Resonant hit thuds and explosions via `NexoraSDK.audio.playHit()` and `playExplosion()`.
   - Upward pitch transposition on kill combos via `NexoraSDK.audio.playCombo(streak)`.
   - Zero external audio files.
3. **60fps Performance & 16:9 Canvas**:
   - Fixed clamped delta time: `const dt = Math.min((now - lastTime) / 1000, 0.1)`.
   - 16:9 canvas containment and responsive scaling.
4. **Mobile Touch & Accessibility**:
   - Dual controls: Keyboard/Mouse + smooth mobile touch controls (drag/tap zones or virtual stick).
   - Non-verbal visual control cues at start.
5. **SDK Lifecycle & Safe Persistence**:
   - High score and progression persistence via `NexoraSDK.storage.set` and `get`.
   - `NexoraSDK.reportScore(score)` and `NexoraSDK.gameOver({ score, xp })` on game over.

## Verification
- Run `node scripts/test-game-feel.js` and verify that all 7 of your games pass 100% of game-feel checks.
- Run `npm test` (`node scripts/test-codebase.js`, `node scripts/test-games-qa.js`) to guarantee 100% pass rate.
- Deliver `c:\AntigravityProjects\NexoraLabsPortal\.agents\teamwork\m3_worker\handoff.md` and send completion message.


## 2026-10-18T07:47:02Z
Your working directory is: c:\AntigravityProjects\NexoraLabsPortal\.agents\teamwork\m3_worker
Your parent is Orchestrator 1 (conversation ID: e0f2a8c2-360e-4c42-90be-f1d2114d895f).

Scope & Ownership (7 games):
- games/active/cosmic-swarm/index.html
- games/active/grid-shooter/index.html
- games/active/neon-knight/index.html
- games/active/neon-strike-force/index.html
- games/active/plasma-assault/index.html
- games/active/quantum-flapper/index.html
- games/active/shadow-tag/index.html

Upgrade every game to S-tier Poki-grade arcade feel:
1. Juice suite: trauma-squared screen shake, particle bursts, squash & stretch, floating scores, input buffer & coyote time (`NexoraSDK.juice`).
2. Procedural WebAudio: punchy lasers, resonant thuds, explosions, combo pitch transposition $f_0 \cdot 1.05946^{\text{streak}}$ (`NexoraSDK.audio`).
3. 60fps locked fixed-dt loop (`Math.min(dt, 0.1)`), 16:9 canvas containment.
4. Mobile touch support (touch/pointer events, virtual controls) & non-verbal visual cues.
5. Safe persistence with `NexoraSDK.storage` and SDK events (`reportScore`, `gameOver`).

Verify:
- `node scripts/test-game-feel.js` (ensure all 7 games pass all criteria)
- `npm test` (ensure 100% pass across all suites)
Deliver handoff.md, update progress.md, and message me back when complete.
