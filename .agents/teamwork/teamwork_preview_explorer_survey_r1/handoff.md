# Handoff Report: Survey R1 — Game Engine & Catalog Polish

**Agent**: Explorer 1 (`teamwork_preview_explorer_survey_r1`)  
**Mission**: Map and analyze all 50 catalog games in `games/active/` and shared utilities in `games/shared/` against requirement R1 (Game Engine & Systematic Catalog Polish)  
**Date**: 2026-10-03  
**Working Directory**: `c:/AntigravityProjects/NexoraLabsPortal/.agents/teamwork/teamwork_preview_explorer_survey_r1`  
**Reference Report**: `survey_report.md` (in same working directory)

---

## 1. Observation

1. **Existence of `games/shared/`**:
   - Tool `list_dir` on `c:/AntigravityProjects/NexoraLabsPortal/games/shared` returned:
     ```
     Encountered error in tool execution: directory c:\AntigravityProjects\NexoraLabsPortal\games\shared does not exist
     ```
   - No shared game engine utilities currently exist in the codebase; all previous Game Juice implementations were copy-pasted inline within individual game HTML files.

2. **External CDN Dependency Blocked by Production CSP (`draw-to-smash`)**:
   - `games/active/draw-to-smash/index.html:44-46`:
     ```html
     <script src="https://cdnjs.cloudflare.com/ajax/libs/matter-js/0.19.0/matter.min.js">
     window.addEventListener("message", ()=>{});
     </script>
     ```
   - `public/_headers:10` specifies Content Security Policy:
     ```
     Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://fonts.googleapis.com https://*.a-ads.com https://*.monetag.com https://*.alwingulla.com https://*.adsterra.com https://*.pages.dev; ...
     ```
   - `cdnjs.cloudflare.com` is **not** included in the CSP whitelist. Under Cloudflare Pages production deployment or offline testing, loading Matter.js is rejected, throwing `ReferenceError: Matter is not defined` and crashing the game.
   - In addition, the dummy listener `window.addEventListener("message", ()=>{});` was placed inside `<script src="...">`, where it is ignored by the HTML parser.

3. **Runtime Exceptions & TDZ Reference Errors**:
   - `games/active/grid-claim/index.html:109-113`:
     ```javascript
     if(e.data?.type === 'NEXORA_DESTROY_GAME') {
       gameOver(false);
       if(audioCtx) audioCtx.close();
     }
     ```
     Line 110 calls `gameOver(false)`, but no function named `gameOver` exists (Line 124 declares `let isGameOver = false;`). This throws `ReferenceError: gameOver is not defined`, aborting the destroy handler and preventing Line 111 `audioCtx.close()` from executing.
   - `games/active/draw-to-smash/index.html:67-72` & Line 136:
     Lines 67–72 execute `cancelAnimationFrame(rafId)`, but `let rafId` is not declared until Line 136, causing `ReferenceError: Cannot access 'rafId' before initialization`.
   - `games/active/neon-fusion/index.html:70-74` & Line 143:
     Line 71 assigns `gameState = 'DESTROYED'`, but `let gameState = 'START'` is declared at Line 143, causing `ReferenceError: Cannot access 'gameState' before initialization`.
   - `games/active/drive-protocol/index.html:82-85`:
     ```javascript
     window.addEventListener('message',e=>{
       if(e.data==='NEXORA_SDK_MUTE_TOGGLE')setMute(!muted);
       if(e.data==='NEXORA_DESTROY_GAME'){destroyed=true;if(engineOsc){engineOsc.stop();engineOsc=null}if(audioCtx){audioCtx.close();audioCtx=null}}
     });
     ```
     `e.data` sent by the portal is an object `{ type: 'NEXORA_DESTROY_GAME' }`. Strict equality `e.data === 'NEXORA_DESTROY_GAME'` always evaluates to `false`. Teardown and mute handlers are never reached.
   - `games/active/grapple-node/index.html:323`:
     ```javascript
     if(e.data?.type==='NEXORA_DESTROY_GAME'){state='title';cancelAnimationFrame(draw)}
     ```
     `cancelAnimationFrame(draw)` passes the function pointer `draw` rather than a numeric RAF handle.

4. **AudioContext Teardown Failures (23 Games Missing Close)**:
   - Automated scan of all 50 games in `games/active/` revealed that 23 games create an `AudioContext` instance but **never invoke `.close()` anywhere in their file**:
     `glitch-dungeon`, `grapple-node`, `hex-stack`, `orbit-dash`, `shadow-tag`, `grid-connect-4`, `plasma-assault-5`, `neon-snake-7`, `shatter-crush-8`, `cyber-rogue`, `gravity-shift`, `hex-defense`, `rhythm-tap`, `neon-strike-force`, `cyber-city-builder`, `synthwave-tennis`, `glitch-typing`, `quantum-pinball`, `hole-io-clone`, `hex-merge`, `water-sort`, `word-block`, `draw-to-smash`.

5. **Animation Frame Leaks (14 Games Missing `cancelAnimationFrame`)**:
   - 14 games do not call `cancelAnimationFrame` inside `NEXORA_DESTROY_GAME`, leaving their render loops running:
     `cyber-runner` (Flagship), `galaxy-dash` (Flagship), `neon-drift-3d` (Flagship), `suika-merge` (Flagship), `retro-blocks`, `neon-chess`, `grid-shooter`, `void-ping`, `drive-protocol`, `shadow-tag`, `grid-claim`, `pixel-gridiron`, `dual-circuit`, `hole-io-clone`.
   - In `cyber-runner:805`, `galaxy-dash:857`, `neon-drift-3d:822`, and `suika-merge:745`, `requestAnimationFrame(loop)` is invoked unconditionally at the top/bottom of `loop`, continuing 60fps rendering in background after teardown.
   - 30 games have unassigned `requestAnimationFrame` calls.

6. **Bidirectional SDK Desynchronization (20 Games Missing Highscore/XP)**:
   - 20 games emit legacy `NEXORA_SUBMIT_SCORE` instead of `NEXORA_HIGHSCORE` and emit zero `NEXORA_GAME_XP` events:
     `cyber-drifter-2099`, `retro-blocks`, `neon-chess`, `grid-shooter`, `void-ping`, `drive-protocol`, `grapple-node`, `hex-stack`, `orbit-dash`, `grid-claim`, `pixel-gridiron`, `dual-circuit`, `grid-connect-4`, `plasma-assault-5`, `neon-snake-7`, `shatter-crush-8`, `cyber-rogue`, `gravity-shift`, `hex-defense`, `rhythm-tap`.
   - `portal/pages/GamePlayer.js:939-946`:
     ```javascript
     case 'NEXORA_GAME_XP':
       {
         const xp = data.payload ? data.payload.score : data.score;
         if (typeof window.addPlayerXp === 'function') {
           window.addPlayerXp(xp);
         }
       }
       break;
     ```
     Line 941 reads `data.payload.score` instead of `data.payload.xp`. In the 30 games that correctly emit `{ type: 'NEXORA_GAME_XP', payload: { xp: 100 } }`, `xp` evaluates to `undefined`, breaking player XP progression.

7. **Fake Dummy Listener Anti-Pattern (40 Games)**:
   - 40 games contain `window.addEventListener("message", ()=>{});` appended to the bottom to satisfy `scripts/test-codebase.js:95`:
     ```javascript
     assert(htmlContent.includes('window.addEventListener("message"'), ...);
     ```
     while their primary message listener uses single quotes `window.addEventListener('message', ...)`.

8. **Game Juice Deficits in Secondary Catalog (45 Games)**:
   - 0 of 45 secondary games have particle object pooling.
   - 22 of 45 have zero particles.
   - Only 2 of 45 use additive blending (`lighter`).
   - Only 3 of 45 have camera impact shake.
   - 36 of 45 play in complete silence with zero background music.
   - 0 of 45 have input buffering.

---

## 2. Logic Chain

1. **AudioContext Exhaustion**: From Observation 4, 23 of 50 games never close `AudioContext` on unmount, and 2 additional games fail due to runtime exceptions. Browsers cap concurrent `AudioContext` instances at 6–32. Therefore, playing 10 consecutive games in the Nexora SPA causes hardware context starvation, throwing browser errors and causing subsequent games to load silently or fail.
2. **Background CPU/GPU Drain**: From Observation 5, 14 games (including 4 flagship titles) never cancel `requestAnimationFrame`. Unmounting them leaves their RAF loops running invisibly, draining CPU/battery and causing cumulative frame drops in subsequent games.
3. **CSP Breakage on Cloudflare Pages**: From Observation 2, `draw-to-smash` imports Matter.js from `cdnjs.cloudflare.com`, which violates the edge CSP in `public/_headers`. It is impossible for `draw-to-smash` to run in production without either bundling Matter.js locally or replacing it with an offline-compatible physics engine.
4. **XP Progression Breakdown**: From Observation 6, 20 games do not emit `NEXORA_GAME_XP` at all, and in the 30 games that do emit it, `GamePlayer.js:941` reads `data.payload.score` instead of `data.payload.xp`. Therefore, game-driven XP progression is completely non-functional across 100% of the catalog.
5. **Architectural Need for `games/shared/`**: From Observation 1 & 8, duplicating inline game juice across 45 secondary games would require over 25,000 lines of boilerplate. Creating reusable modular utilities (`nexora-sdk.js`, `nexora-juice.js`, `nexora-audio.js`, `nexora-touch.js`) in `games/shared/` enables all 50 games to achieve commercial-grade juice cleanly.

---

## 3. Caveats

1. **Hardware Acceleration**: Canvas 2D performance and Web Audio synthesis rely on modern browser acceleration.
2. **Browser Autoplay Policies**: Web Audio synthesizers cannot produce sound until the user interacts with the iframe viewport (click, touch, keydown), which is standard across all modern browsers.
3. **Turn-Based Titles**: Games such as `neon-chess` are event-driven and do not require continuous 60fps RAF loops, but still require listener cleanup and AudioContext teardown.

---

## 4. Conclusion

The catalog cannot meet Requirement R1 acceptance criteria ("100% of the 50 catalog games boot cleanly, maintain 60fps frame rates, and immediately release 100% of WebGL/2D contexts and WebAudio instances on `NEXORA_DESTROY_GAME`") without:
1. Creating `games/shared/` utilities (`nexora-sdk.js`, `nexora-juice.js`, `nexora-audio.js`, `nexora-touch.js`).
2. Fixing the 4 runtime crash bugs (`draw-to-smash`, `grid-claim`, `neon-fusion`, `drive-protocol`).
3. Adding `audioCtx.close()` across the 23 leaking games.
4. Adding `cancelAnimationFrame` and loop guards across the 14 leaking games (including flagship titles `cyber-runner`, `galaxy-dash`, `neon-drift-3d`, `suika-merge`).
5. Replacing `NEXORA_SUBMIT_SCORE` with `NEXORA_HIGHSCORE` and emitting `NEXORA_GAME_XP` across the 20 desynced games.
6. Fixing line 941 in `portal/pages/GamePlayer.js` to read `data.payload.xp`.
7. Removing the 40 fake dummy listeners and normalizing the real listeners to double quotes.

---

## 5. Verification Method

To independently verify these findings:

1. **Verify Missing `games/shared/`**:
   ```bash
   node -e "console.log(require('fs').existsSync('games/shared'));"
   # Output: false
   ```

2. **Verify 23 AudioContext Leaks**:
   ```bash
   node .agents/teamwork/teamwork_preview_explorer_survey_r1/summarize_audit.js
   ```

3. **Verify CSP Block on `draw-to-smash`**:
   Inspect `games/active/draw-to-smash/index.html:44` vs. `public/_headers:10`.

4. **Verify Runtime Crash in `grid-claim`**:
   ```bash
   node -e "const h = require('fs').readFileSync('games/active/grid-claim/index.html', 'utf8'); console.log(h.includes('gameOver(false)'));"
   # Output: true
   ```

5. **Verify `GamePlayer.js` XP Bug**:
   Inspect `portal/pages/GamePlayer.js:941` to confirm `data.payload.score` is read instead of `data.payload.xp`.

6. **Verify All Current Tests**:
   ```bash
   node scripts/test-codebase.js
   node scripts/test-games-qa.js
   node scripts/test-e2e.js
   ```
