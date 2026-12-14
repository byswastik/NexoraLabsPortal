> Historical project snapshot. See [README](README.md) for the current catalog and verification commands.

# Project: NexoraPlay 50-Game Catalog S-Tier Transformation

## Architecture
- **Host Portal**: `portal/pages/GamePlayer.js` mounts games inside sandboxed iframes (`sandbox="allow-scripts allow-same-origin allow-pointer-lock"`). Handles postMessage events for SDK readiness, game state persistence (100KB quota), mute toggling, and XP awards.
- **Shared Runtime Engines (`games/shared/`)**:
  - `nexora-sdk.js`: Universal SDK entrypoint already included in 100% of the 50 games. Enriched with `NexoraSDK.audio`, `NexoraSDK.juice`, `NexoraSDK.touch`, and `NexoraSDK.storage` for zero-friction access.
  - `nexora-audio.js`: Native procedural Web Audio synthesizer (lasers, explosions, coins, hit thuds, combo pitch-shifting, 16-step BGM sequencer, mute sync, and destroy lifecycle).
  - `nexora-juice.js`: "Juice It or Lose It" Game Feel Suite (squash & stretch, trauma-squared screen shake, 250-item object-pooled particles, floating score popups, input buffering, coyote time).
  - `nexora-touch.js`: Virtual analog thumbstick, swipe recognizer, and non-verbal mobile control overlays.
  - `protocol.js`: Standardized message constants and event types.
- **Active Games Catalog (`games/active/*/index.html`)**: 50 independent single-file HTML5 Canvas arcade, action, racing, and puzzle titles.
- **Verification Harness (`scripts/`)**:
  - `scripts/test-codebase.js`: Metadata, schema, and syntax validation.
  - `scripts/test-games-qa.js`: Viewport, canvas, and SDK string compliance.
  - `scripts/test-monetization.js`: Ad and economy compliance.
  - `scripts/test-e2e.js`: Headless DOM execution and lifecycle validation.
  - `scripts/test-game-feel.js` (E2E Track): Dedicated automated checker verifying R1–R6 requirements (particles, screen shake, WebAudio, fixed-dt clamping, safe persistence, touch support).

---

## Feature Inventory
| # | Feature | Description | Milestone | Source |
|---|---------|-------------|-----------|--------|
| 1 | Shared SDK Safe Storage Engine | 3-tier persistence: try/catch localStorage probe, in-memory store, postMessage proxying to portal's 100KB store | M1 | Survey (Explorer 2) |
| 2 | Shared Procedural WebAudio Upgrade | Native Web Audio synthesis (zero external files), combo pitch-shifting ($f_0 \cdot 1.05946^{\text{streak}}$), mute sync, cleanup on destroy | M1 | Survey (Explorer 2) |
| 3 | Shared Game Feel Suite Core | Object-pooled particle engine (250 items), trauma-squared screen shake, squash & stretch helpers, floating score popups, 150ms input buffer | M1 | Survey (Explorer 2) |
| 4 | E2E Game Feel Automated Verification Harness | `scripts/test-game-feel.js` asserting R1-R6 compliance across all 50 catalog titles | M1 | Survey (Explorer 3) |
| 5 | Action Swarm: `cyber-rogue` | S-tier feel, particle bursts, screen shake, procedural audio, touch controls, safe persistence, 16:9 canvas | M2 | Survey (Explorer 1) |
| 6 | Action Swarm: `cyber-runner` | S-tier feel, particle bursts, screen shake, procedural audio, touch controls, safe persistence, 16:9 canvas | M2 | Survey (Explorer 1) |
| 7 | Action Swarm: `galaxy-dash` | S-tier feel, particle bursts, screen shake, procedural audio, touch controls, safe persistence, 16:9 canvas | M2 | Survey (Explorer 1) |
| 8 | Action Swarm: `glitch-dungeon` | S-tier feel, particle bursts, screen shake, procedural audio, touch controls, safe persistence, 16:9 canvas | M2 | Survey (Explorer 1) |
| 9 | Action Swarm: `grapple-node` | S-tier feel, particle bursts, screen shake, procedural audio, touch controls, safe persistence, 16:9 canvas | M2 | Survey (Explorer 1) |
| 10 | Action Swarm: `grid-overload` | S-tier feel, particle bursts, screen shake, procedural audio, touch controls, safe persistence, 16:9 canvas | M2 | Survey (Explorer 1) |
| 11 | Shooter Swarm: `cosmic-swarm` | S-tier feel, particle bursts, screen shake, procedural audio, touch controls, safe persistence, 16:9 canvas | M3 | Survey (Explorer 1) |
| 12 | Shooter Swarm: `grid-shooter` | S-tier feel, particle bursts, screen shake, procedural audio, touch controls, safe persistence, 16:9 canvas | M3 | Survey (Explorer 1) |
| 13 | Shooter Swarm: `neon-knight` | S-tier feel, particle bursts, screen shake, procedural audio, touch controls, safe persistence, 16:9 canvas | M3 | Survey (Explorer 1) |
| 14 | Shooter Swarm: `neon-strike-force` | S-tier feel, particle bursts, screen shake, procedural audio, touch controls, safe persistence, 16:9 canvas | M3 | Survey (Explorer 1) |
| 15 | Shooter Swarm: `plasma-assault` | S-tier feel, particle bursts, screen shake, procedural audio, touch controls, safe persistence, 16:9 canvas | M3 | Survey (Explorer 1) |
| 16 | Shooter Swarm: `quantum-flapper` | S-tier feel, particle bursts, screen shake, procedural audio, touch controls, safe persistence, 16:9 canvas | M3 | Survey (Explorer 1) |
| 17 | Shooter Swarm: `shadow-tag` | S-tier feel, particle bursts, screen shake, procedural audio, touch controls, safe persistence, 16:9 canvas | M3 | Survey (Explorer 1) |
| 18 | Racing Swarm: `cyber-drift` | S-tier feel, particle bursts, screen shake, procedural audio, touch controls, safe persistence, 16:9 canvas | M4 | Survey (Explorer 1) |
| 19 | Racing Swarm: `cyber-drifter-2099` | S-tier feel, particle bursts, screen shake, procedural audio, touch controls, safe persistence, 16:9 canvas | M4 | Survey (Explorer 1) |
| 20 | Racing Swarm: `drive-protocol` | S-tier feel, particle bursts, screen shake, procedural audio, touch controls, safe persistence, 16:9 canvas | M4 | Survey (Explorer 1) |
| 21 | Racing Swarm: `neon-drift-3d` | S-tier feel, particle bursts, screen shake, procedural audio, touch controls, safe persistence, 16:9 canvas | M4 | Survey (Explorer 1) |
| 22 | Racing Swarm: `neon-grid-runner` | S-tier feel, particle bursts, screen shake, procedural audio, touch controls, safe persistence, 16:9 canvas | M4 | Survey (Explorer 1) |
| 23 | Racing Swarm: `neon-moto` | S-tier feel, particle bursts, screen shake, procedural audio, touch controls, safe persistence, 16:9 canvas | M4 | Survey (Explorer 1) |
| 24 | Racing Swarm: `neon-racer` | S-tier feel, particle bursts, screen shake, procedural audio, touch controls, safe persistence, 16:9 canvas | M4 | Survey (Explorer 1) |
| 25 | Kinetic Arcade Swarm: `orbit-dash` | S-tier feel, particle bursts, screen shake, procedural audio, touch controls, safe persistence, 16:9 canvas | M5 | Survey (Explorer 1) |
| 26 | Kinetic Arcade Swarm: `quantum-pinball` | S-tier feel, particle bursts, screen shake, procedural audio, touch controls, safe persistence, 16:9 canvas | M5 | Survey (Explorer 1) |
| 27 | Kinetic Arcade Swarm: `shatter-crush` | S-tier feel, particle bursts, screen shake, procedural audio, touch controls, safe persistence, 16:9 canvas | M5 | Survey (Explorer 1) |
| 28 | Kinetic Arcade Swarm: `singularity-io` | S-tier feel, particle bursts, screen shake, procedural audio, touch controls, safe persistence, 16:9 canvas | M5 | Survey (Explorer 1) |
| 29 | Kinetic Arcade Swarm: `stickman-rope` | S-tier feel, particle bursts, screen shake, procedural audio, touch controls, safe persistence, 16:9 canvas | M5 | Survey (Explorer 1) |
| 30 | Kinetic Arcade Swarm: `synthwave-tennis` | S-tier feel, particle bursts, screen shake, procedural audio, touch controls, safe persistence, 16:9 canvas | M5 | Survey (Explorer 1) |
| 31 | Kinetic Arcade Swarm: `void-ping` | S-tier feel, particle bursts, screen shake, procedural audio, touch controls, safe persistence, 16:9 canvas | M5 | Survey (Explorer 1) |
| 32 | Reflex Arcade Swarm: `glitch-typing` | S-tier feel, particle bursts, screen shake, procedural audio, touch controls, safe persistence, 16:9 canvas | M6 | Survey (Explorer 1) |
| 33 | Reflex Arcade Swarm: `grid-claim` | S-tier feel, particle bursts, screen shake, procedural audio, touch controls, safe persistence, 16:9 canvas | M6 | Survey (Explorer 1) |
| 34 | Reflex Arcade Swarm: `neon-pulse` | S-tier feel, particle bursts, screen shake, procedural audio, touch controls, safe persistence, 16:9 canvas | M6 | Survey (Explorer 1) |
| 35 | Reflex Arcade Swarm: `neon-snake` | S-tier feel, particle bursts, screen shake, procedural audio, touch controls, safe persistence, 16:9 canvas | M6 | Survey (Explorer 1) |
| 36 | Reflex Arcade Swarm: `pixel-gridiron` | S-tier feel, particle bursts, screen shake, procedural audio, touch controls, safe persistence, 16:9 canvas | M6 | Survey (Explorer 1) |
| 37 | Reflex Arcade Swarm: `rhythm-tap` | S-tier feel, particle bursts, screen shake, procedural audio, touch controls, safe persistence, 16:9 canvas | M6 | Survey (Explorer 1) |
| 38 | Reflex Arcade Swarm: `territory-io` | S-tier feel, particle bursts, screen shake, procedural audio, touch controls, safe persistence, 16:9 canvas | M6 | Survey (Explorer 1) |
| 39 | Physics Puzzle Swarm: `draw-to-smash` | S-tier feel, particle bursts, screen shake, procedural audio, touch controls, safe persistence, 16:9 canvas | M7 | Survey (Explorer 1) |
| 40 | Physics Puzzle Swarm: `dual-circuit` | S-tier feel, particle bursts, screen shake, procedural audio, touch controls, safe persistence, 16:9 canvas | M7 | Survey (Explorer 1) |
| 41 | Physics Puzzle Swarm: `gravity-shift` | S-tier feel, particle bursts, screen shake, procedural audio, touch controls, safe persistence, 16:9 canvas | M7 | Survey (Explorer 1) |
| 42 | Physics Puzzle Swarm: `hex-stack` | S-tier feel, particle bursts, screen shake, procedural audio, touch controls, safe persistence, 16:9 canvas | M7 | Survey (Explorer 1) |
| 43 | Physics Puzzle Swarm: `laser-path` | S-tier feel, particle bursts, screen shake, procedural audio, touch controls, safe persistence, 16:9 canvas | M7 | Survey (Explorer 1) |
| 44 | Physics Puzzle Swarm: `neon-drops` | S-tier feel, particle bursts, screen shake, procedural audio, touch controls, safe persistence, 16:9 canvas | M7 | Survey (Explorer 1) |
| 45 | Physics Puzzle Swarm: `neon-fusion` | S-tier feel, particle bursts, screen shake, procedural audio, touch controls, safe persistence, 16:9 canvas | M7 | Survey (Explorer 1) |
| 46 | Physics Puzzle Swarm: `water-sort` | S-tier feel, particle bursts, screen shake, procedural audio, touch controls, safe persistence, 16:9 canvas | M7 | Survey (Explorer 1) |
| 47 | Strategy Puzzle Swarm: `cyber-city-builder` | S-tier feel, particle bursts, screen shake, procedural audio, touch controls, safe persistence, 16:9 canvas | M8 | Survey (Explorer 1) |
| 48 | Strategy Puzzle Swarm: `grid-connect-4` | S-tier feel, particle bursts, screen shake, procedural audio, touch controls, safe persistence, 16:9 canvas | M8 | Survey (Explorer 1) |
| 49 | Strategy Puzzle Swarm: `hex-defense` | S-tier feel, particle bursts, screen shake, procedural audio, touch controls, safe persistence, 16:9 canvas | M8 | Survey (Explorer 1) |
| 50 | Strategy Puzzle Swarm: `hex-merge` | S-tier feel, particle bursts, screen shake, procedural audio, touch controls, safe persistence, 16:9 canvas | M8 | Survey (Explorer 1) |
| 51 | Strategy Puzzle Swarm: `neon-chess` | S-tier feel, particle bursts, screen shake, procedural audio, touch controls, safe persistence, 16:9 canvas | M8 | Survey (Explorer 1) |
| 52 | Strategy Puzzle Swarm: `retro-blocks` | S-tier feel, particle bursts, screen shake, procedural audio, touch controls, safe persistence, 16:9 canvas | M8 | Survey (Explorer 1) |
| 53 | Strategy Puzzle Swarm: `tower-defense-neon` | S-tier feel, particle bursts, screen shake, procedural audio, touch controls, safe persistence, 16:9 canvas | M8 | Survey (Explorer 1) |
| 54 | Strategy Puzzle Swarm: `word-block` | S-tier feel, particle bursts, screen shake, procedural audio, touch controls, safe persistence, 16:9 canvas | M8 | Survey (Explorer 1) |
| 55 | Final Verification & Coverage Hardening | 100% pass across all test suites (`npm test`, `test-game-feel.js`, Playwright), forensic audit gate | M9 | Survey (Explorer 3) |

---

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|------|-------|-------------|--------|
| M1 | Shared Runtime & Test Foundation | Upgrade `games/shared/nexora-sdk.js` with audio, juice, touch, safe storage; add `scripts/test-game-feel.js` | none | DONE |
| M2 | Action & Combat Swarm | Upgrade 6 games (`cyber-rogue`, `cyber-runner`, `galaxy-dash`, `glitch-dungeon`, `grapple-node`, `grid-overload`) | M1 | DONE |
| M3 | Shooters & Reflex Arcade Swarm | Upgrade 7 games (`cosmic-swarm`, `grid-shooter`, `neon-knight`, `neon-strike-force`, `plasma-assault`, `quantum-flapper`, `shadow-tag`) | M1 | DONE |
| M4 | Speed & Racing Swarm | Upgrade 7 games (`cyber-drift`, `cyber-drifter-2099`, `drive-protocol`, `neon-drift-3d`, `neon-grid-runner`, `neon-moto`, `neon-racer`) | M1 | DONE |
| M5 | Kinetic & Physics Arcade Swarm | Upgrade 7 games (`orbit-dash`, `quantum-pinball`, `shatter-crush`, `singularity-io`, `stickman-rope`, `synthwave-tennis`, `void-ping`) | M1 | DONE |
| M6 | Rhythm, Typing & Territory Swarm | Upgrade 7 games (`glitch-typing`, `grid-claim`, `neon-pulse`, `neon-snake`, `pixel-gridiron`, `rhythm-tap`, `territory-io`) | M1 | DONE |
| M7 | Physics & Gravity Puzzle Swarm | Upgrade 8 games (`draw-to-smash`, `dual-circuit`, `gravity-shift`, `hex-stack`, `laser-path`, `neon-drops`, `neon-fusion`, `water-sort`) | M1 | DONE |
| M8 | Strategy, Math & Board Puzzle Swarm | Upgrade 8 games (`cyber-city-builder`, `grid-connect-4`, `hex-defense`, `hex-merge`, `neon-chess`, `retro-blocks`, `tower-defense-neon`, `word-block`) | M1 | DONE |
| M9 | Final Verification & Hardening | Execute full test suite (`npm test`, `test-game-feel.js`, Playwright), run forensic audit | M2–M8 | DONE |
| M10 | AI Slop Eradication & Artistic Identity | Re-titled catalog games, purged bot terminology (`SYSTEM FAILURE`, etc.), implemented bespoke canvas artwork across 50 titles | M9 | DONE |
| M11 | UI/UX Pro Max Glassmorphism & Aurora UI | Permanent docked card metadata, dynamic cursor spotlight sheen, Trending Top Picks shelf, and frosted glass category bar | M10 | DONE |
| M12 | Permanent Quality Guardrails & Poki Invariants | Codified non-negotiable rules in `GEMINI.md`: zero padded tests, mandatory visual inspection, S-tier game feel, and Poki-beating standards | M11 | DONE |
| M13 | Browser Engine & Game Lifecycle Audit (Argon 4) | Fixed all 9 forensic findings (GL-01 to GL-09): synchronous iframe DOM detachment cleanup, keyboard navigation trapping, WebAudio oscillator drift/pause, zombie RAF loops, mobile multi-touch ghosting, cross-iframe hotkey delegation, NextGameDrawer singleton/auto-dismiss, surrogate-safe seeded challenges, and router scroll isolation | M12 | DONE |

---

## Interface Contracts

### 1. `NexoraSDK.storage`
- `NexoraSDK.storage.get(key: string, fallback: any): any`
- `NexoraSDK.storage.set(key: string, value: any): boolean`
  - Guarantees zero `SecurityError` exceptions inside sandboxed iframes.
  - Automatically posts `NEXORA_SAVE_STATE` with `{ state: memoryStore, gameId }` to host portal.

### 2. `NexoraSDK.audio`
- `NexoraSDK.audio.playLaser(pitchMod?: number): void`
- `NexoraSDK.audio.playExplosion(intensity?: number): void`
- `NexoraSDK.audio.playHit(): void`
- `NexoraSDK.audio.playCoin(): void`
- `NexoraSDK.audio.playCombo(streak: number): void` (scales pitch: $f_0 \cdot 1.05946^{\text{streak}}$)
- `NexoraSDK.audio.playDeath(): void`
- `NexoraSDK.audio.playVictory(): void`
- `NexoraSDK.audio.setMuted(muted: boolean): void`
- `NexoraSDK.audio.destroy(): void` (closes all AudioContexts)

### 3. `NexoraSDK.juice`
- `NexoraSDK.juice.addTrauma(amount: number): void` (trauma-squared camera shake)
- `NexoraSDK.juice.applyCamera(ctx: CanvasRenderingContext2D): void`
- `NexoraSDK.juice.restoreCamera(ctx: CanvasRenderingContext2D): void`
- `NexoraSDK.juice.burst(x: number, y: number, color?: string, count?: number, options?: object): void`
- `NexoraSDK.juice.spawnScore(x: number, y: number, text: string, color?: string): void`
- `NexoraSDK.juice.update(dt: number): void`
- `NexoraSDK.juice.draw(ctx: CanvasRenderingContext2D): void`
- `NexoraSDK.juice.bufferInput(action: string): void`
- `NexoraSDK.juice.consumeInput(action: string, windowMs?: number): boolean`

### 4. `NexoraSDK.lifecycle`
- `NexoraSDK.reportScore(score: number): void`
- `NexoraSDK.gameOver(data?: { score: number, xp?: number }): void`
- `NexoraSDK.levelComplete(data?: { level: number, score: number, xp?: number }): void`
- `NexoraSDK.onRestart(callback: Function): void`

---

## Code Layout
- `games/shared/nexora-sdk.js`: Unified runtime bundle.
- `games/shared/nexora-audio.js`, `nexora-juice.js`, `nexora-touch.js`: Modular engine modules.
- `games/active/<slug>/index.html`: Individual active game files (each owned exclusively by its designated milestone worker).
- `scripts/test-game-feel.js`: E2E verification test suite.
