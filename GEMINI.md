# NexoraPlay Quality Guardrails & Engineering Invariants (v2.0)

All agents operating in this workspace MUST strictly adhere to the following rules without exception:

## 1. Truth in Readiness: Zero Premature Deployment Claims
- NEVER declare a feature, game, or the portal "ready to deploy", "100% bug-free", or "complete" based solely on headless terminal tests (`test-codebase.js`, `npm test`).
- Terminal tests verify syntax, schema, and API contracts, NOT visual layout or real user experience.
- A deployment readiness claim strictly requires:
  1. Passing 100% of automated codebase and game feel tests.
  2. Executing a real-browser visual audit (`scripts/visual-browser-audit.js`).
  3. Visually inspecting the resulting PNG screenshots using `read_file`.

## 2. Zero Padded Tests & Zero Self-Testing Mocks
- Never use fake test padding (such as `while (totalTests < N) assert(true)` loops).
- Never write tests that test their own inline mock classes instead of actual project source files.
- Every test in `scripts/` and `tests/` must execute real AST parsing, DOM node verification, or live sandboxed iframe execution.

## 3. Mandatory Visual Inspection Before & After UI Changes
- Never assume CSS, layout, or asset modifications work as intended from code alone.
- Whenever styles (`portal/styles/`), page templates (`Home.js`, `GameCard.js`), or canvas renderers are edited:
  1. Capture fresh screenshots via Playwright (`node scripts/visual-browser-audit.js`).
  2. Inspect the rendered PNGs with `read_file`.
  3. Verify contrast, typography, permanent card metadata, mobile responsiveness, and overlay alignment.

## 4. Zero Deceptive UI Theatre & Absolute Honesty
- Strictly forbid fake telemetry counters (`LATENCY 0.08 ms`, simulated parent RAF FPS, fake `PORTAL ONLINE` status badges).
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
- Strictly forbid monotonous "cyber-" or "matrix-" prefixes across game titles, ALL-CAPS gradient-clipped text slop, and unstyled `Segoe UI` iframe fallbacks.
- Eradicate generic AI sci-fi jargon (`SYSTEM FAILURE`, `REBOOT NODE`, `INITIATE PROTOCOL`). Use natural, human arcade language (`TRY AGAIN`, `MISSION COMPLETE`, `TOUCHDOWN`, `GAME OVER`).
- Every game must feature bespoke, genre-appropriate visuals (birch wood chess, emerald turf football, twilight skyline parkour, optical glass logic) or real bundled CC0 3D/2D studio assets.
- Every game must have bespoke, accurate `howToPlay` instructions—no copy-pasting generic template text.

## 9. Studio-Grade Craft & "Juice It or Lose It" Standard
- No game in the catalog may remain a bare, lifeless prototype.
- Flagships and classics MAY bundle CC0 `.glb` 3D models (Meshopt), `.webp` sprite atlases, `.ogg` audio stems, self-hosted `.woff2` studio fonts, and shared `/games/shared/` or `/vendor/` WebGL/WASM engines (`Three.js`, single-threaded `Rapier`, `PixiJS v8`) strictly `< 2.5 MB` per flagship (well under Cloudflare Pages' `25 MiB` per-file limit).
- Every active title must implement:
  - **Dynamic Physics & Squash/Stretch**: Spring-loaded feedback on impacts, jumps, and bounces.
  - **Camera Trauma Shake**: Decaying directional impulse on heavy collisions/explosions.
  - **Procedural Particle Systems**: Spark trails, glowing fragments, dust puffs, and score popups.
  - **Synchronized Audio**: Procedural Web Audio API or `.ogg` stems; ascending pitch on combos; strict `NEXORA_SDK_MUTE_TOGGLE` synchronization and `AudioContext` cleanup.
  - **Universal Mobile Touch & Non-Verbal Ergonomics**: On-screen thumbsticks/touch zones with zero layout bleed, coyote time, and immediate playable clarity within 2 seconds.

## 10. UI/UX Pro Max Design Invariants (Zero-`!important` Bento Playground)
- **Zero `!important` Law**: Never use `!important` anywhere in portal stylesheets except `.hidden, [hidden] { display: none !important; }` and inside `@media (prefers-reduced-motion: reduce)`.
- **Zero Inline Layout `style="..."` Law**: Never inject inline CSS layout rules in JS templates; use semantic CSS classes and optional CSS custom properties (`--stagger-delay`, etc.) only.
- **Zero Sidebar Bloat & Two Master Themes**: No permanent `260px` desktop admin sidebar pushing games below the fold. Ship two cohesive master themes only: **Sunlit Playground** (`sunlit`, default light) and **Midnight OLED** (`oled`, carbon dark).
- **Borderless Bento Art & Permanent Metadata Visibility**: Full-bleed rounded cards with zero `1px` neon wireframe borders and a permanent, accessible bottom scrim title/category/rating dock legible on both mobile and desktop.
- **Real `<video>` Hover Previews (No Fake Procedural Canvases)**: Desktop pointer hover (`(hover: hover) and (pointer: fine)`) crossfades into real recorded `.webm` gameplay video loops (`0` bytes downloaded on mobile touch devices). Fake hover doodle canvases (`FlyweightHoverController`) are strictly forbidden.
- **Non-Obstructive Notifications**: Toast alerts stack neatly in the bottom-right corner without occluding header controls or search bars.

## 11. `$0.00` Forever & Poki-Beating Architectural Standards
- **Sub-150ms Instant Shell Boot**: Clean `*.pages.dev` static edge delivery (`$0.00/mo`, zero AdSense, zero sketchy ad networks, `public/_routes.json` Worker bypass).
- **16 Curated Active Champions**: Maintain high quality density (`16` distinct active titles in `games/active/`) with a `100% Offline Vault` (`sw.js`), deterministic `< 1,800`-char URL seeded/ghost challenge links, and local 2-Player Desk-Mate modes.
