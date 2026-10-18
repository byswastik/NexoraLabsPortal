# NexoraPlay Quality Guardrails & Engineering Invariants

All agents operating in this workspace MUST strictly adhere to the following rules without exception:

## 1. Truth in Readiness: Zero Premature Deployment Claims
- NEVER declare a feature, game, or the portal "ready to deploy", "100% bug-free", or "complete" based solely on headless terminal tests (`test-codebase.js`, `npm test`).
- Terminal tests verify syntax, schema, and API contracts, NOT visual layout or real user experience.
- A deployment readiness claim strictly requires:
  1. Passing 100% of automated codebase and game feel tests.
  2. Executing a real-browser visual audit (`scripts/visual-browser-audit.js`).
  3. Visually inspecting the resulting PNG screenshots using `view_file`.

## 2. Zero Padded Tests & Zero Self-Testing Mocks
- Never use fake test padding (such as `while (totalTests < N) assert(true)` loops).
- Never write tests that test their own inline mock classes instead of actual project source files.
- Every test in `scripts/` and `tests/` must execute real AST parsing, DOM node verification, or live sandboxed iframe execution.

## 3. Mandatory Visual Inspection Before & After UI Changes
- Never assume CSS, layout, or asset modifications work as intended from code alone.
- Whenever styles (`main.css`), page templates (`Home.js`, `GameCard.js`), or canvas renderers are edited:
  1. Capture fresh screenshots via Playwright (`node scripts/visual-browser-audit.js`).
  2. Inspect the rendered PNGs with `view_file`.
  3. Verify contrast, typography, permanent card docks, mobile responsiveness, and overlay alignment.

## 4. Zero Deceptive UI Theatre & Absolute Honesty
- Strictly forbid fake telemetry counters (`LATENCY 0.08 ms`, simulated parent RAF FPS).
- Never render fake loading minigames ("Boost Load" tap counters) or fake console logs ("WebGL surface mapped").
- Never fabricate fake players or social activity feeds (`NODE_XXXX claimed a high score`).
- Never award hollow, nonexistent level-up perks (`+500 Energy Capacity`).
- Every score, streak, review, and badge must be backed by real, verifiable client or player data.

## 5. Player Agency & Anti-Retention-Killer Invariants
- NEVER auto-redirect a player out of an active game upon death or level completion. Replay and recommendation drawers must be opt-in, non-intrusive pills that auto-dismiss when the player taps the game canvas.
- Never hijack the player's viewport with disruptive Picture-in-Picture scroll snapping.
- Always guarantee that `reloadGame()` cleans up and cleanly resets the iframe without throwing runtime errors.

## 6. Sandboxed Storage & Audio Discipline
- All game state persistence must route through `NexoraSDK.storage` or use in-memory fallbacks with parent-proxied `NEXORA_SAVE_STATE` / `NEXORA_LOAD_STATE` to prevent iframe `SecurityError` crashes.
- Ambient synth audio must always default to OFF on page load.
- Game audio muting (`nexora_game_muted`) must be completely decoupled from portal ambient audio (`nexora_ambient_on`).
- 100% of games must honor `NEXORA_SDK_MUTE_TOGGLE` and immediately close `AudioContext` upon destruction.

## 7. No Global Touch Monkey-Patching
- Never override `EventTarget.prototype.addEventListener` or hijack global event listeners to prevent touch scrolling.
- Prevent unwanted scrolling exclusively via CSS `touch-action: none; user-select: none;` on canvas elements so that HTML `<button>` elements remain 100% responsive on iOS Safari and Android Chrome.

## 8. Zero AI Slop & Distinct Thematic Identities
- Strictly forbid monotonous "cyber-" or "matrix-" prefixes across game titles.
- Eradicate generic AI sci-fi jargon (`SYSTEM FAILURE`, `REBOOT NODE`, `INITIATE PROTOCOL`). Use natural, human arcade language (`TRY AGAIN`, `MISSION COMPLETE`, `TOUCHDOWN`, `GAME OVER`).
- Every game must feature bespoke, genre-appropriate visuals (birch wood chess, emerald turf football, twilight skyline parkour, optical glass logic).
- Every game must have bespoke, accurate `howToPlay` instructions—no copy-pasting generic template text.

## 9. "Juice It or Lose It" S-Tier Game Standard
- No game in the catalog may remain a bare, lifeless prototype.
- Every active title must implement:
  - **Dynamic Physics & Squash/Stretch**: Spring-loaded feedback on impacts, jumps, and bounces.
  - **Camera Trauma Shake**: Decaying directional impulse on heavy collisions/explosions.
  - **Procedural Particle Systems**: Spark trails, glowing fragments, dust puffs, and score popups.
  - **Procedural Web Audio API Soundscapes**: Zero external audio dependencies; ascending pitch on combos; strict global mute synchronization.
  - **Universal Mobile Touch & Non-Verbal Ergonomics**: On-screen thumbsticks/touch zones with zero layout bleed, coyote time, and immediate playable clarity within 2 seconds.

## 10. UI/UX Pro Max Design Invariants
- **Permanent Metadata Visibility**: Card info docks (title, category pill, star rating) must be permanently visible and legible on both mobile and desktop. Never hide titles behind desktop hover-only states.
- **Zero Empty-State Dead Zones**: The homepage landing view must never render giant empty dashed placeholder boxes. When a user has zero recents, display curated "🔥 TRENDING TOP PICKS". Hide empty favorite shelves until games are favorited.
- **Non-Obstructive Notifications**: Toast alerts must never occlude header controls, theme selectors, or search bars. Stack toasts neatly in the bottom-right corner with smooth entrance/exit transforms.
- **Interactive Depth & Spotlight**: Employ interactive glassmorphism with dynamic cursor spotlights (`--mouse-x`, `--mouse-y`), frosted glass backdrops (`backdrop-filter: blur(14px)`), and tactile hover transforms.

## 11. The Poki-Beating Architectural Standards
- **Sub-150ms Instant Boot**: Zero pre-roll video ads; games must mount and accept input in under 150ms with `< 50 KB` raw canvas footprints.
- **100% Offline Vault**: Guarantee all `/games/` routes and shared engines are cleanly pre-cached in `sw.js` for school Chromebook and airplane play.
- **Seeded Challenge Protocol**: Support deterministic Base64URL seeded challenge links with split-second speedrun timers at $0/month server cost.
- **Local 2-Player Desk-Mate Mode**: Maintain split-keyboard and split-touchscreen modes in multiplayer titles for classroom desk-mate play.
