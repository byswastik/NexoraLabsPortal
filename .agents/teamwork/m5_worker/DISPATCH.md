# Dispatch: M5 Worker (Kinetic & Physics Arcade Swarm)

## Identity
- Type: teamwork_preview_worker
- Role: Kinetic & Physics Arcade Swarm Specialist
- Working Directory: c:\AntigravityProjects\NexoraLabsPortal\.agents\teamwork\m5_worker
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
- `c:\AntigravityProjects\NexoraLabsPortal\games\active\orbit-dash\index.html`
- `c:\AntigravityProjects\NexoraLabsPortal\games\active\quantum-pinball\index.html`
- `c:\AntigravityProjects\NexoraLabsPortal\games\active\shatter-crush\index.html`
- `c:\AntigravityProjects\NexoraLabsPortal\games\active\singularity-io\index.html`
- `c:\AntigravityProjects\NexoraLabsPortal\games\active\stickman-rope\index.html`
- `c:\AntigravityProjects\NexoraLabsPortal\games\active\synthwave-tennis\index.html`
- `c:\AntigravityProjects\NexoraLabsPortal\games\active\void-ping\index.html`

## Upgrades Required per Game:
1. **Game Feel Suite**:
   - Wrap canvas rendering with `NexoraSDK.juice.applyCamera(ctx)` and `restoreCamera(ctx)`.
   - Subtle directional trauma-squared camera shake on high-impact paddle/bumper/brick collisions and black hole absorptions via `NexoraSDK.juice.addTrauma(0.2 - 0.5)`.
   - Glowing spark bursts, brick shard shrapnel, and neon dust trails on every kinetic bounce via `NexoraSDK.juice.burst(x, y, color, count)`.
   - Dynamic squash & stretch on ball/paddle/flipper impacts (flatten on collision, stretch along velocity vector).
   - Bouncy floating score popups on bumper hits, brick breaks, and rally milestones via `NexoraSDK.juice.spawnScore(x, y, '+' + pts, color)`.
   - Input buffering for flipper/paddle swings, grapple releases, and lane dashes.
   - Update and draw juice engine in main loop (`NexoraSDK.juice.update(dt)` and `NexoraSDK.juice.draw(ctx)`).
2. **Procedural Web Audio**:
   - Resonant hit thuds and pinball chimes via `NexoraSDK.audio.playHit()`, `playCoin()`, `playLaser()`.
   - Upward pitch transposition on consecutive rally bounces, bumper combos, or brick streaks via `NexoraSDK.audio.playCombo(streak)`.
   - Zero external audio files.
3. **60fps Performance & 16:9 Canvas**:
   - Fixed clamped delta time: `const dt = Math.min((now - lastTime) / 1000, 0.1)`.
   - 16:9 canvas containment without distortion or horizontal bleed.
4. **Mobile Touch & Accessibility**:
   - Dual controls: Keyboard/Mouse + intuitive left/right split tap zones or drag controls for smartphones/tablets.
   - Non-verbal visual cues at round start.
5. **SDK Lifecycle & Safe Persistence**:
   - High scores persisted safely via `NexoraSDK.storage.set` and `get`.
   - `NexoraSDK.reportScore(score)` and `NexoraSDK.gameOver({ score, xp })` on round end.

## Verification
- Run `node scripts/test-game-feel.js` and verify that all 7 of your games pass 100% of game-feel checks.
- Run `npm test` (`node scripts/test-codebase.js`, `node scripts/test-games-qa.js`) to guarantee 100% pass rate.
- Deliver `c:\AntigravityProjects\NexoraLabsPortal\.agents\teamwork\m5_worker\handoff.md` and send completion message.


## 2026-10-18T07:47:02Z
Your working directory is: c:\AntigravityProjects\NexoraLabsPortal\.agents\teamwork\m5_worker
Your parent is Orchestrator 1 (conversation ID: e0f2a8c2-360e-4c42-90be-f1d2114d895f).

First, read:
- c:\AntigravityProjects\NexoraLabsPortal\.agents\teamwork\ORIGINAL_REQUEST.md
- c:\AntigravityProjects\NexoraLabsPortal\PROJECT.md
- c:\AntigravityProjects\NexoraLabsPortal\.agents\teamwork\m5_worker\DISPATCH.md
- c:\AntigravityProjects\NexoraLabsPortal\TEST_READY.md

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_preview_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

Scope & Ownership (7 games):
- games/active/orbit-dash/index.html
- games/active/quantum-pinball/index.html
- games/active/shatter-crush/index.html
- games/active/singularity-io/index.html
- games/active/stickman-rope/index.html
- games/active/synthwave-tennis/index.html
- games/active/void-ping/index.html

Upgrade every game to S-tier Poki-grade arcade feel:
1. Juice suite: trauma-squared screen shake on paddle/bumper/brick hits, glowing spark bursts & debris, squash & stretch on impacts, floating score popups, input buffer (NexoraSDK.juice).
2. Procedural WebAudio: pinball chimes, resonant paddle thuds, brick shatter, combo pitch transposition f0 * 1.05946^streak (NexoraSDK.audio).
3. 60fps locked fixed-dt loop (Math.min(dt, 0.1)), 16:9 canvas containment.
4. Mobile touch controls (split tap zones, drag paddle, grapple tap) & non-verbal cues.
5. Safe persistence with NexoraSDK.storage and SDK events (reportScore, gameOver).

Verify:
- node scripts/test-game-feel.js (ensure all 7 games pass all criteria)
- npm test (ensure 100% pass across all suites)
Deliver handoff.md, update progress.md, and message me back when complete.
