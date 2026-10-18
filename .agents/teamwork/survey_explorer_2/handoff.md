# Handoff Report: Nexora SDK, Web Audio & "Juice It or Lose It" Pipeline

**Agent**: Survey Explorer 2 (`survey_explorer_2`)  
**Role**: SDK & Audio/Juice Pipeline Explorer  
**Recipient**: Orchestrator 1 (`e0f2a8c2-360e-4c42-90be-f1d2114d895f`)  
**Type**: Hard Handoff (Investigation Complete)  
**Date**: 2026-10-18  

---

## 1. Observation

1. **Active Script Imports across 50 Games**:
   - Every active game (`games/active/*/index.html`) contains `<script src="/games/shared/nexora-sdk.js"></script>` (50/50 matches via `grep_search`).
   - `games/shared/nexora-audio.js`, `games/shared/nexora-juice.js`, and `games/shared/nexora-touch.js` exist in `games/shared/`, but `grep_search` returned **0 matches** in `games/active/*`. None of the 50 games currently import these helper scripts.
2. **Game Feel Feature Matrix Across 50 Games**:
   - `grep_search` for `squash` in `games/active`: 1 match (`games/active/neon-drops/index.html`).
   - `grep_search` for `floatingText` / score popups in `games/active`: 5 matches (`cyber-runner`, `galaxy-dash`, `neon-drops`, `quantum-flapper`, `tower-defense-neon`).
   - `grep_search` for `shake` in `games/active`: 12 matches.
   - `grep_search` for `particles` in `games/active`: 23 matches.
   - `grep_search` for `inputBuffer` in `games/active`: 0 matches.
   - `grep_search` for `coyote` in `games/active`: 0 matches.
   - `grep_search` for `16:9` or `16 / 9` in `games/active`: 0 matches.
3. **Portal Iframe Sandbox & Message Handling**:
   - In `portal/pages/GamePlayer.js` (L212-219), iframe is created with:
     ```html
     <iframe 
       src="${this.game.src}" 
       class="game-iframe" 
       id="nexora-game-frame"
       sandbox="allow-scripts allow-same-origin allow-pointer-lock"
       allow="fullscreen; gamepad; autoplay"
       allowfullscreen
     ></iframe>
     ```
   - In `portal/pages/GamePlayer.js` (L964), messages are validated by sender window: `if (event.source !== this.iframeElement?.contentWindow) return;`.
   - In `portal/pages/GamePlayer.js` (L1037-1050), `NEXORA_SAVE_STATE` receives `{ payload: { state } }` or `{ state }`, enforces a 100KB limit (`str.length <= 102400`), and writes to `localStorage.setItem('nexora_savestate_' + this.game.id, str)`.
   - In `portal/pages/GamePlayer.js` (L1052-1073), `NEXORA_LOAD_STATE` reads `nexora_savestate_${this.game.id}` and posts both `NEXORA_STATE_LOADED` and `NEXORA_LOAD_STATE` back to the game iframe.
4. **SDK Storage Implementation Gap**:
   - In `games/shared/nexora-sdk.js` (L82-113), `this.storage` attempts direct access to `global.localStorage`. It catches exceptions and returns `fallback`, but it has **no in-memory dictionary fallback** and **does not emit `NEXORA_SAVE_STATE` or `NEXORA_LOAD_STATE`**.
5. **Procedural Web Audio Engine**:
   - `games/shared/nexora-audio.js` implements an oscillator-based procedural audio engine with master, SFX, and BGM gain nodes, user-gesture audio unlocking, and an 8-sound SFX library (`playLaser`, `playExplosion`, `playCoin`, `playChime`, `playJump`, `playHit`, `playCrash`, `playPowerup`).
   - However, it lacks native combo streak pitch-shifting methods (`playCombo(streak)`), hit thuds, and death cascades.
6. **Current Test Suite Results**:
   - `npm test`: 284/284 test checks passed in 0.15s (exit code 0).
   - `node scripts/test-codebase.js`: 900/900 checks passed (exit code 0).
   - `node scripts/test-games-qa.js`: 401/401 checks passed (exit code 0).

---

## 2. Logic Chain

1. **From Observation 1**: All 50 games already load `nexora-sdk.js`, but 0 games load `nexora-audio.js` or `nexora-juice.js`.
   - *Inference*: Requiring each game to add 3 new `<script>` tags across 50 files introduces 150 tag edits, potential path mismatches, network overhead, and script ordering hazards.
   - *Inference*: Expanding `games/shared/nexora-sdk.js` to bundle/expose `NexoraSDK.audio`, `NexoraSDK.juice`, and `NexoraSDK.touch` guarantees that 100% of the active games immediately obtain the complete toolset with zero `<head>` modifications.
2. **From Observations 3 & 4**: `GamePlayer.js` has a fully functioning proxy listener for `NEXORA_SAVE_STATE` and `NEXORA_LOAD_STATE`, but `nexora-sdk.js` fails to use it, relying instead on direct `global.localStorage`.
   - *Inference*: In incognito mode or restricted sandboxes, `localStorage` calls inside iframes throw a `SecurityError`.
   - *Inference*: Upgrading `NexoraSDK.storage` with an in-memory dictionary fallback and automatic `NEXORA_SAVE_STATE` / `NEXORA_LOAD_STATE` proxying completely immunizes all 50 games from storage crashes while ensuring high scores, coins, and upgrades persist to the host portal.
3. **From Observations 2 & 5**: The vast majority of games lack juice (squash-and-stretch, screen shake, particles, score popups, input buffering, fixed dt) and procedural audio.
   - *Inference*: Supplying unified helper APIs on `NexoraSDK.juice` (`addTrauma`, `burst`, `spawnScore`, `bufferInput`, `consumeInput`) and `NexoraSDK.audio` (`playLaser`, `playHit`, `playExplosion`, `playCoin`, `playCombo`) allows swarm subagents to quickly and uniformly upgrade each assigned game in under 15 minutes per title.

---

## 3. Caveats

1. **Custom Canvas Rendering Pipelines**:
   Certain games use third-party libraries (e.g. `Matter.js` in `draw-to-smash`, `Three.js` in `neon-drift-3d`, and custom 3D projection in `cyber-runner`). Camera shake on these titles must transform the 2D canvas context or camera projection matrix appropriately.
2. **Mobile Touch Coordinates**:
   When implementing 16:9 canvas letterboxing, touch event listeners that calculate raw screen positions (`touch.clientX`) must be converted to logical canvas coordinates using `getBoundingClientRect()` scaling to prevent coordinate drift on mobile devices.
3. **Test Invariant Protection**:
   `scripts/test-games-qa.js` and `scripts/test-codebase.js` assert specific strings in `nexora-sdk.js` (such as `_hookWebAudio`, `_hookRequestAnimationFrame`, `captureScreenshot`, `levelComplete`, `setSeed`, and double quotes on `window.addEventListener("message", ...)`). Any modifications to `nexora-sdk.js` must strictly preserve these existing exports and string patterns.

---

## 4. Conclusion

1. **Persistence Strategy**:
   Upgrade `games/shared/nexora-sdk.js` to implement a robust 3-tier persistence strategy: probe `localStorage` safely, maintain an in-memory store on failure, and proxy state changes to the parent portal via `NEXORA_SAVE_STATE` and `NEXORA_LOAD_STATE`.
2. **Audio Architecture**:
   Enhance procedural audio synthesis with dynamic combo pitch-shifting (`f0 * (1.05946)^streak`), resonant hit thuds, and death cascades, synchronized with `NEXORA_SDK_MUTE_TOGGLE` and cleaned up on `NEXORA_DESTROY_GAME`.
3. **Game Feel Engine**:
   Provide a centralized, object-pooled Game Feel Suite on `NexoraSDK.juice` offering:
   - Squash-and-stretch easing
   - Directional trauma-squared screen shake ($S = T^2$)
   - 250-item pre-allocated particle bursts, sparks, and rings
   - Bouncy floating score numbers with upward drift and alpha fade
   - 150ms input buffering and 100ms coyote time
   - Clamped delta-time (`Math.min(dt, 0.1)`)
   - 16:9 canvas containment with coordinate normalization
4. **Distribution Recommendation**:
   Embed these subsystems directly into `games/shared/nexora-sdk.js` as `NexoraSDK.audio`, `NexoraSDK.juice`, and `NexoraSDK.storage` so the entire 50-game catalog can be upgraded immediately without altering HTML script imports.

---

## 5. Verification Method

1. **Automated Unit & Integration Test Suites**:
   Run the following commands in powershell from the project root:
   ```powershell
   npm test
   node scripts/test-codebase.js
   node scripts/test-games-qa.js
   ```
2. **Storage Sandbox Verification**:
   Inspect `portal/pages/GamePlayer.js` (lines 1037-1073) and verify that `NEXORA_SAVE_STATE` and `NEXORA_LOAD_STATE` messages correctly handle state payloads and commit to host storage.
3. **Active Game Script Inspection**:
   Verify that all 50 active games load `nexora-sdk.js`:
   ```powershell
   node -e "const fs = require('fs'); const games = fs.readdirSync('games/active'); const missing = games.filter(g => !fs.readFileSync('games/active/' + g + '/index.html', 'utf8').includes('nexora-sdk.js')); console.log('Missing SDK:', missing);"
   ```
   (Must output `Missing SDK: []`).
4. **Invalidation Conditions**:
   - Any test failure in `npm test` or `node scripts/test-codebase.js`.
   - Any `SecurityError` thrown on `localStorage` in incognito or iframe contexts.
   - Unclosed `AudioContext` instances surviving past `NEXORA_DESTROY_GAME`.
