# Dispatch: M8 Worker (Strategy, Math & Board Puzzle Swarm)

## Identity
- Type: teamwork_preview_worker
- Role: Strategy, Math & Board Puzzle Swarm Specialist
- Working Directory: c:\AntigravityProjects\NexoraLabsPortal\.agents\teamwork\m8_worker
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
- `c:\AntigravityProjects\NexoraLabsPortal\games\active\cyber-city-builder\index.html`
- `c:\AntigravityProjects\NexoraLabsPortal\games\active\grid-connect-4\index.html`
- `c:\AntigravityProjects\NexoraLabsPortal\games\active\hex-defense\index.html`
- `c:\AntigravityProjects\NexoraLabsPortal\games\active\hex-merge\index.html`
- `c:\AntigravityProjects\NexoraLabsPortal\games\active\neon-chess\index.html`
- `c:\AntigravityProjects\NexoraLabsPortal\games\active\retro-blocks\index.html`
- `c:\AntigravityProjects\NexoraLabsPortal\games\active\tower-defense-neon\index.html`
- `c:\AntigravityProjects\NexoraLabsPortal\games\active\word-block\index.html`

## Upgrades Required per Game:
1. **Game Feel Suite**:
   - Wrap canvas rendering with `NexoraSDK.juice.applyCamera(ctx)` and `restoreCamera(ctx)`.
   - Trauma-squared camera shake on tower defense missile impacts, line clears, piece captures, 2048 merges, and word unlocks via `NexoraSDK.juice.addTrauma(0.2 - 0.5)`.
   - High-energy spark bursts, neon grid flash, piece dissolve particles, and word sparkle confetti via `NexoraSDK.juice.burst(x, y, color, count)`.
   - Dynamic squash & stretch on tile slides, chess piece drops, and tetromino locks.
   - Bouncy floating score popups on merges, line clears, wave defeats, and word submissions via `NexoraSDK.juice.spawnScore(x, y, text, color)`.
   - Input buffering for rapid tile swipes, piece drops, and tower placements.
   - Update and draw juice engine in main loop (`NexoraSDK.juice.update(dt)` and `NexoraSDK.juice.draw(ctx)`).
2. **Procedural Web Audio**:
   - Resonant placement clicks, tactical missile sounds, line clear bells via `NexoraSDK.audio.playHit()`, `playCoin()`, `playLaser()`.
   - Upward pitch transposition on consecutive merges, multi-line clears, and combo streaks via `NexoraSDK.audio.playCombo(streak)`.
   - Ascending victory arpeggio on win/wave clear via `NexoraSDK.audio.playVictory()`.
   - Zero external audio files.
3. **60fps Performance & 16:9 Canvas**:
   - Fixed clamped delta time: `const dt = Math.min((now - lastTime) / 1000, 0.1)`.
   - 16:9 canvas containment without UI cutoff or horizontal scroll.
4. **Mobile Touch & Accessibility**:
   - Mobile touch tap, drag-and-drop, and swipe gestures with normalized canvas coordinates (`getCanvasCoords`).
   - Non-verbal gameplay cues at game start.
5. **SDK Lifecycle & Safe Persistence**:
   - High scores, city upgrades, and level progression persisted via `NexoraSDK.storage.set` and `get`.
   - `NexoraSDK.levelComplete({ level, score, xp })` on stage completion, `NexoraSDK.gameOver()` on loss.

## Verification
- Run `node scripts/test-game-feel.js` and verify that all 8 of your games pass 100% of game-feel checks.
- Run `npm test` (`node scripts/test-codebase.js`, `node scripts/test-games-qa.js`) to guarantee 100% pass rate.
- Deliver `c:\AntigravityProjects\NexoraLabsPortal\.agents\teamwork\m8_worker\handoff.md` and send completion message.


## 2026-10-18T07:47:03Z
Scope & Ownership (8 games):
- games/active/cyber-city-builder/index.html
- games/active/grid-connect-4/index.html
- games/active/hex-defense/index.html
- games/active/hex-merge/index.html
- games/active/neon-chess/index.html
- games/active/retro-blocks/index.html
- games/active/tower-defense-neon/index.html
- games/active/word-block/index.html

Upgrade every game to S-tier Poki-grade arcade feel:
1. Juice suite: trauma-squared screen shake on missile impacts, line clears, captures & word unlocks, sparkling neon particles & dissolve debris, squash & stretch on slides/drops, floating score popups, input buffer (NexoraSDK.juice).
2. Procedural WebAudio: placement clicks, missile blasts, line clear bells, combo pitch transposition f0 * 1.05946^streak, victory arpeggio (NexoraSDK.audio).
3. 60fps locked fixed-dt loop (Math.min(dt, 0.1)), 16:9 canvas containment.
4. Mobile touch controls (tap, drag-and-drop, swipe) with normalized coordinates & non-verbal cues.
5. Safe persistence with NexoraSDK.storage and SDK events (reportScore, levelComplete, gameOver).

Verify:
- node scripts/test-game-feel.js (ensure all 8 games pass all criteria)
- npm test (ensure 100% pass across all suites)
Deliver handoff.md, update progress.md, and message me back when complete.
