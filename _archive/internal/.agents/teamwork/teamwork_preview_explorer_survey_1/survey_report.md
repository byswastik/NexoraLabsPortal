# Nexora HTML5 Flagship Games In-Depth Architecture Survey Report

**Author**: Explorer 1 (Flagship Games Specialist)  
**Date**: 2026-10-01  
**Project**: Nexora Labs Gaming Portal  
**Project Root**: `c:/AntigravityProjects/NexoraLabsPortal`  
**Working Directory**: `c:/AntigravityProjects/NexoraLabsPortal/.agents/teamwork/teamwork_preview_explorer_survey_1/`

---

## 1. Executive Summary & Catalog Map

This report presents an exhaustive, evidence-based code and architectural survey of the five flagship HTML5 gaming titles powering the Nexora browser gaming platform:
1. **Cyber Runner** (`cyber-runner`)
2. **Floppy League X** (`floppy-league-x`)
3. **Galaxy Dash** (`galaxy-dash`)
4. **Neon Drift 3D** (`neon-drift-3d`)
5. **Suika Merge** (`suika-merge`)

### Flagship Titles Registry & Physical Footprint

| Game Title | Slug / ID | Directory Location | Primary Source File | File Size (Bytes) | Line Count | Category | Primary Genre |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Cyber Runner** | `cyber-runner` | `games/active/cyber-runner/` | `index.html` | 37,605 | 977 | Arcade / Action | Pseudo-3D Endless Lane Runner |
| **Floppy League X** | `floppy-league-x` | `games/active/floppy-league-x/` | `index.html` | 21,828 | 616 | Arcade | Precision Physics Flappy / Near-Miss |
| **Galaxy Dash** | `galaxy-dash` | `games/active/galaxy-dash/` | `index.html` | 28,623 | 833 | Action | 2D Vertical Shmup / Boss Shooter |
| **Neon Drift 3D** | `neon-drift-3d` | `games/active/neon-drift-3d/` | `index.html` | 27,813 | 722 | Racing | Pseudo-3D Outrun Curved Highway Racer |
| **Suika Merge** | `suika-merge` | `games/active/suika-merge/` | `index.html` | 25,589 | 692 | Puzzle | Soft-Body Jelly Physics Watermelon Fusion |

### Key Global Findings

1. **Self-Contained Monolithic Structure**: Every title is currently implemented as an isolated, standalone `index.html` document containing embedded CSS, inline canvas markup, inline Web Audio synthesizer code, and custom game loops. There is zero code sharing among them.
2. **Canvas 2D Dominance**: All five titles use HTML5 Canvas 2D (`canvas.getContext('2d', { alpha: false })`). None currently use WebGL shaders, WebGPU, or Pixi.js/Three.js.
3. **Failing Codebase QA Test Identified**: Running `node scripts/test-codebase.js` fails with exactly 5 errors across the entire 730-test suite:
   - `[FAIL] Game [galaxy-dash] missing message listener`
   - `[FAIL] Game [cyber-runner] missing message listener`
   - `[FAIL] Game [floppy-league-x] missing message listener`
   - `[FAIL] Game [neon-drift-3d] missing message listener`
   - `[FAIL] Game [suika-merge] missing message listener`
   **Root Cause**: `scripts/test-codebase.js:95` asserts `htmlContent.includes('window.addEventListener("message"')` using double quotes (`"message"`). All 5 flagship games implemented the event listener with single quotes (`window.addEventListener('message', ...)`).
4. **Severe Audio Deficit**: Only **Cyber Runner** has an active procedural background music loop (`setInterval` arpeggiator). The other 4 games (**Floppy League X**, **Galaxy Dash**, **Neon Drift 3D**, **Suika Merge**) feature only sporadic sound effects and have **zero background music**, resulting in silent gameplay between actions.
5. **Missing Economy & Meta-Progression**: While the portal shell provides state persistence APIs (`NEXORA_SAVE_STATE`, `NEXORA_LOAD_STATE`), only Cyber Runner saves coins to `localStorage` (`nexora_cyber_coins`)—yet Cyber Runner has **no store UI** where coins can be spent. The other four titles have no currency accumulation, no persistent upgrade loops, and no garage/hangar progression.

---

## 2. In-Depth Game-by-Game Architectural Survey

---

### Title 1: Cyber Runner (`cyber-runner`)

#### 1. File Structure & Location
- **Path**: `games/active/cyber-runner/index.html` (977 lines, 37,605 bytes).
- **Embedded Style Block**: Lines 33–115 (Glassmorphic HUD chips, `.cyber-card` modals, `.skin-picker`, `#mobile-controls`).
- **DOM Elements**: Canvas `#canvas` (line 118), HUD distance `#score-val` (line 125), data bytes `#coin-val` (line 131), combo chip `#multiplier-chip` (line 134), powerup tags `#powerup-bar` (line 142), mobile buttons `#mobile-controls` (lines 145–154), start modal `#start-modal` (line 157), and game-over modal `#gameover-modal` (line 179).

#### 2. Rendering Mechanism & Geometry Pipeline
- **Surface**: Canvas 2D (`const ctx = canvas.getContext('2d', { alpha: false })`, line 205).
- **Projection Model**: Pseudo-3D perspective projection via `project(x, y, z)` (lines 463–469):
  $$\text{scale} = \frac{280}{280 + z}$$
  $$\text{px} = \frac{W}{2} + x \cdot \text{scale}$$
  $$\text{py} = H \cdot 0.38 + y \cdot \text{scale} + (H \cdot (1 - 0.38)) \cdot (1 - \text{scale})$$
- **Parallax Background**: 28 procedural cityscape buildings (lines 336–346, rendered lines 572–593) offset by `player.visualX * 0.08` with glowing neon window matrices.
- **Track Geometry**: 5 longitudinal lane lines ($i = -2 \dots 2$, lines 603–612) and cycling transverse road ribs (`zOffset = distance % 120`, lines 615–624).
- **Player Model Rendering**: Dynamic 2D vector drawing of cyber ninja (lines 856–935). In slide state: drawn as an ellipse capsule with glowing visor slit. In jump state: rotating square prism (`ctx.rotate(spinAngle)`). In run state: torso, head, and animated swinging legs using `Math.sin(player.animTime) * 12`.
- **Collectibles & Obstacles**:
  - Coins: Rotating golden discs (`#ffd700`, lines 699–712).
  - Shields: Cyan wireframe capsules with `shadowBlur: 15` (lines 713–722).
  - Magnets: Magenta capsules with circular aura (lines 723–734).
  - Low barriers: Warning-striped red barriers (lines 776–788).
  - High drones: Overhead hazard blocks with alternating blinking eye (lines 814–829).

#### 3. Game Loop, State & VFX Architecture
- **Loop**: `requestAnimationFrame(loop)` (lines 534–974) with delta time clamp: `dt = Math.min((currentTime - lastTime) / 1000, 0.1)`.
- **State Machine**: `isGameOver` boolean flag (line 305), player states `'run'`, `'jump'`, `'slide'` (lines 659–677).
- **Particle System**: Unpooled array `particles = []` (line 332). `spawnParticles(x, y, color, count, speed)` (lines 356–370) generates objects with random trajectory. Rendered as flat `fillRect` with `ctx.globalAlpha = pt.life` (lines 946–949). No additive blending (`ctx.globalCompositeOperation = 'lighter'`) or sprite texture.
- **Camera Impact**: Screen shake translation `ctx.translate(shakeX, shakeY)` with decay `screenShake = Math.max(0, screenShake - 0.8)` (lines 541–549). No chromatic aberration, no camera roll, no hit-stop frame freeze.
- **Audio Engine**:
  - Web Audio API context (`initAudio()`, lines 221–229).
  - Custom `playTone()` with `exponentialRampToValueAtTime` (lines 231–248).
  - Triad chord synthesis: `playChord(rootFreq, 'triangle')` (lines 251–255).
  - Background music: `setInterval` arpeggiator (150ms interval) stepping through an 8-note cycle `[110, 130.81, 146.83, 164.81, 196, 164.81, 146.83, 130.81]` with sawtooth lead and sub-bass kick (lines 258–272). Lacks low-pass filter sweeps or audio ducking on game over.

#### 4. User Input & Mobile Controls
- **Desktop**: Keyboard event listeners for `A`, `D`, `ArrowLeft`, `ArrowRight` (lane change), `W`, `ArrowUp`, `Space` (jump), and `S`, `ArrowDown` (slide) (lines 410–416).
- **Mobile Touch**:
  - Touch swipe detection: `touchstart` and `touchend` calculating $\Delta x$ vs $\Delta y$ with a 30px threshold (lines 420–436).
  - On-screen touch buttons: `#m-left`, `#m-right`, `#m-slide`, `#m-jump` (lines 439–442).
  - Event interception: Lines 6–27 monkey-patch `EventTarget.prototype.addEventListener` to force non-passive touch listeners and execute `e.preventDefault()`.
- **Gaps**: No floating virtual thumbstick, no gamepad message listener (`NEXORA_GAMEPAD_INPUT` is ignored).

#### 5. Economy, Meta-Progression & Persistence
- **Local Storage Usage**:
  - `localStorage.getItem('nexora_cyber_skin')` (line 293) / `localStorage.setItem('nexora_cyber_skin', idx)` (line 297).
  - `localStorage.getItem('nexora_cyber_coins')` (line 308) / `localStorage.setItem('nexora_cyber_coins', byteCoins)` (line 509).
- **Available Skins**: Neo Cyan, Crimson Oni, Void Phantom (lines 288–292).
- **Critical Flaw**: `byteCoins` are collected in-game and persisted, but **there is no upgrade shop or spending mechanism**. Players cannot purchase powerup duration upgrades (magnet, 2x multiplier, initial shield) or unlockable chassis.

#### 6. Portal Shell Communication Contract
- Outbound `NEXORA_SDK_READY`: Line 285 (`window.parent.postMessage({ type: 'NEXORA_SDK_READY' }, '*')`).
- Outbound on Game Over (lines 518–528):
  - `NEXORA_HIGHSCORE`: `{ score: Math.floor(distance), gameId: 'cyber-runner' }`
  - `NEXORA_GAME_XP`: `{ xp: Math.min(150, Math.max(25, Math.floor(finalScore / 10))), gameId: 'cyber-runner' }`
  - `NEXORA_GAME_OVER`: `{}`
- Inbound listeners (lines 275–284): Handles `NEXORA_SDK_MUTE_TOGGLE` and `NEXORA_DESTROY_GAME` (clears `bgInterval` and closes `audioCtx`).
- Missing inbound handling: `NEXORA_PAUSE_GAME`, `NEXORA_RESUME_GAME`, `NEXORA_GAMEPAD_INPUT`, `NEXORA_SAVE_STATE`, `NEXORA_LOAD_STATE`.

---

### Title 2: Floppy League X (`floppy-league-x`)

#### 1. File Structure & Location
- **Path**: `games/active/floppy-league-x/index.html` (616 lines, 21,828 bytes).
- **Embedded Style Block**: Lines 33–84 (HUD chips, `#hud`, `.cyber-card`, `.drone-btn`, `.modal-overlay`).
- **DOM Elements**: Canvas `#gameCanvas` (line 87), HUD `#scoreDisplay` (line 94), slipstream combo `#comboDisplay` (line 100), start modal `#startScreen` (line 106), game over modal `#gameOverScreen` (line 128), action buttons `#startBtn` (line 120) and `#restartBtn` (line 148).

#### 2. Rendering Mechanism & Geometry Pipeline
- **Surface**: Canvas 2D (`const ctx = canvas.getContext('2d', { alpha: false })`, line 222).
- **Visual Composition**:
  - Deep space cyber gradient background with scrolling horizontal and vertical speed grid lines (`gridOffset = (performance.now() * 0.25) % 60`, lines 452–467).
  - High-voltage laser pylons (pipes): Metallic gradient bases with glowing magenta emitter caps (`#ff007f`) and electric cyan core streams (`#00f3ff`, lines 470–501).
  - Flight Chassis: Drone rendered with sweeping polygon wings, cockpit core, and flickering plasma exhaust flame (`#trail`, lines 518–550).
  - Floating combo texts: Styled courier near-miss indicators with fading alpha (lines 553–563).

#### 3. Game Loop, State & VFX Architecture
- **Loop**: `requestAnimationFrame(loop)` (lines 567–576) with variable delta time (`dt = (timestamp - lastTime) / 1000`).
- **State Machine**: `gameState` string variable: `'START'`, `'PLAYING'`, `'GAMEOVER'`, `'DESTROYED'` (line 235).
- **Slipstream Slow-Motion Mechanic**: When a near-miss is detected within 20px of a laser pylon (lines 380–396), the game activates matrix slow-motion (`slowMoTimer = 0.28`, `timeScale = 0.45`, line 341).
- **Particle System**: Unpooled array `particles = []` (line 253). `createParticles(x, y, count, color, spd)` (lines 266–280). Drawn with `ctx.arc`, `ctx.fillStyle`, and `shadowBlur: 6` (lines 504–514).
- **Camera Impact**: Screen shake translation `ctx.translate(shakeX, shakeY)` decaying at rate `dt * 25` (line 357).
- **Audio Engine**:
  - Web Audio API context (`initAudio()`, lines 171–176).
  - Single oscillator `playTone` (lines 178–195) and triad `playChord(f1, f2, f3)` (lines 197–201).
  - **Severe Defect**: **No background music exists**. The game is completely silent except when the player presses flap (thruster chirp) or clears a pipe (C-major chime).

#### 4. User Input & Mobile Controls
- **Desktop Input**: Space, ArrowUp, 'w', mousedown (lines 295–296).
- **Mobile Touch**: `window.addEventListener('touchstart', e => { e.preventDefault(); flap(); }, { passive: false })` (line 297).
- **Gaps**: Tapping anywhere flaps. There are no gesture swipes, no pitch adjustments, no dive controls, and no gamepad listener.

#### 5. Economy, Meta-Progression & Persistence
- **Local Storage Usage**:
  - `localStorage.getItem('nexora_floppy_drone')` (line 209) / `localStorage.setItem('nexora_floppy_drone', idx)` (line 213).
- **Available Drones**: Quantum Dart, Neon Falcon, Void Wing (lines 204–208).
- **Critical Flaw**: All 3 drones are unlocked from the start. There is no currency (plasma cores / slipstream credits), no upgrade shop (e.g. quantum shield, gap expander, slow-mo booster), and no persistent achievements.

#### 6. Portal Shell Communication Contract
- Outbound `NEXORA_SDK_READY`: Line 165 (`window.parent.postMessage({ type: 'NEXORA_SDK_READY' }, '*')`).
- Outbound on Game Over (lines 600–609):
  - `NEXORA_HIGHSCORE`: `{ score: score, gameId: 'floppy-league-x' }`
  - `NEXORA_GAME_XP`: `{ xp: Math.min(150, Math.max(25, score * 5)), gameId: 'floppy-league-x' }`
  - `NEXORA_GAME_OVER`: `{}`
- Inbound listeners (lines 155–164): Handles `NEXORA_SDK_MUTE_TOGGLE` and `NEXORA_DESTROY_GAME` (sets `gameState = 'DESTROYED'`, calls `cancelAnimationFrame(animId)`, closes `audioCtx`).
- Missing inbound handling: `NEXORA_PAUSE_GAME`, `NEXORA_RESUME_GAME`, `NEXORA_GAMEPAD_INPUT`, `NEXORA_SAVE_STATE`, `NEXORA_LOAD_STATE`.

---

### Title 3: Galaxy Dash (`galaxy-dash`)

#### 1. File Structure & Location
- **Path**: `games/active/galaxy-dash/index.html` (833 lines, 28,623 bytes).
- **Embedded Style Block**: Lines 33–96 (HUD chips, `#boss-hud`, `#emp-btn`, `.cyber-card`, `.modal-overlay`).
- **DOM Elements**: Canvas `#canvas` (line 99), score `#score-val` (line 106), hull health `#hp-val` (line 112), boss health bar `#boss-hud` (lines 117–120), EMP bomb button `#emp-btn` (lines 122–125), start modal `#start-modal` (line 128), game-over modal `#gameover-modal` (line 141).

#### 2. Rendering Mechanism & Geometry Pipeline
- **Surface**: Canvas 2D (`const ctx = canvas.getContext('2d', { alpha: false })`, line 157).
- **Visual Composition**:
  - Deep space solid fill `#020307` with a 120-star scrolling starfield (lines 254–262, rendered lines 519–527) with speeds varying from 1 to 4 px/frame.
  - Player cruiser: Swept-wing cyan jet polygon with cockpit node, pulsing exhaust flame, and circular shield overlay (lines 767–807).
  - Laser Bullets: Cyan and magenta glowing rectangular laser bolts (`shadowBlur: 10`, lines 563–573).
  - Enemies: Drone (red chevron), Interceptor (magenta arrowhead), Cruiser (amber heavy fighter) (lines 638–652).
  - Boss "Dreadnought Titan V1": Massive red heavy chassis with a pulsing reactor core `arc()` whose radius oscillates with `Math.sin(boss.time * 6) * 3` (lines 687–709).
  - Collectibles: Rotating wireframe crates for weapon tier upgrades, shield boosters, and EMP refills (lines 734–764).

#### 3. Game Loop, State & VFX Architecture
- **Loop**: `requestAnimationFrame(loop)` (lines 498–829) with delta time clamp: `dt = Math.min((now - lastTime) / 1000, 0.1)`.
- **State Machine**: Flag `isGameOver` (line 228), boss spawn state triggered at `distance > 2200` (line 557).
- **Weapon System**: Automatic laser firing with fire timer (`player.fireTimer >= 0.14`, line 550) scaling through 4 weapon tiers:
  - Tier 1: Single center bolt (`#00f3ff`).
  - Tier 2: Twin parallel laser bolts.
  - Tier 3: Triple spread shot with angled magenta wing lasers (`vx: ±3`).
  - Tier 4: Quad overload shot (`vx: ±4` and `vx: ±1`).
- **EMP Bomb Mechanic**: EMP shockwave button (`#emp-btn`) destroys all enemy bullets, inflicts 10 damage to all active enemies, deals 25 damage to the boss, triggers heavy screen shake (20px), and spawns a 60-particle magenta radial shockwave (lines 330–348).
- **Particle System**: Unpooled array `particles = []` (line 249). Rendered as square `fillRect` with `ctx.globalAlpha = pt.life` (lines 811–824).
- **Audio Engine**:
  - Web Audio API context (`initAudio()`, lines 173–181).
  - `playTone()` (lines 183–200), `playLaser()` (lines 202–204), and `playExplosion()` (lines 206–213).
  - **Severe Defect**: **No background music exists**. No cosmic ambient pad, no driving techno rhythm, and no dramatic boss battle theme.

#### 4. User Input & Mobile Controls
- **Desktop Input**: WASD or Arrow keys for directional flight, Space for EMP blast (lines 285–294).
- **Mobile Touch**:
  - Touch and drag cruiser: `touchstart`, `touchmove`, `touchend` calculating touch position delta multiplied by 1.35 sensitivity (lines 308–327). Ships tilts smoothly with drag velocity (`player.tilt = Math.max(-0.4, Math.min(0.4, dx * 0.08))`).
  - Dedicated on-screen EMP button (`#emp-btn`, line 350).
- **Gaps**: No virtual analog thumbstick (direct touch-drag obscures the ship beneath the user's thumb). No gamepad listener.

#### 5. Economy, Meta-Progression & Persistence
- **Local Storage Usage**: **ZERO**. Galaxy Dash does not read from or write to `localStorage`.
- **Critical Flaw**: Complete lack of meta-progression. No persistent space scrap/credits, no permanent hangar upgrades (such as starting weapon tier, hull armor capacity, engine agility, or EMP capacity). Every run starts completely naked at Tier 1 with 100 HP.

#### 6. Portal Shell Communication Contract
- Outbound `NEXORA_SDK_READY`: Line 225 (`window.parent.postMessage({ type: 'NEXORA_SDK_READY' }, '*')`).
- Outbound on Game Over (lines 483–493):
  - `NEXORA_HIGHSCORE`: `{ score: score, gameId: 'galaxy-dash' }`
  - `NEXORA_GAME_XP`: `{ xp: Math.min(150, Math.max(25, Math.floor(score / 8))), gameId: 'galaxy-dash' }`
  - `NEXORA_GAME_OVER`: `{}`
- Inbound listeners (lines 216–224): Handles `NEXORA_SDK_MUTE_TOGGLE` and `NEXORA_DESTROY_GAME` (sets `isGameOver = true`, closes `audioCtx`).
- Missing inbound handling: `NEXORA_PAUSE_GAME`, `NEXORA_RESUME_GAME`, `NEXORA_GAMEPAD_INPUT`, `NEXORA_SAVE_STATE`, `NEXORA_LOAD_STATE`.

---

### Title 4: Neon Drift 3D (`neon-drift-3d`)

#### 1. File Structure & Location
- **Path**: `games/active/neon-drift-3d/index.html` (722 lines, 27,813 bytes).
- **Embedded Style Block**: Lines 33–100 (Dashboard HUD, `#nitro-bar-container`, `#mobile-controls`, `.touch-btn`, `.cyber-card`).
- **DOM Elements**: Canvas `#gameCanvas` (line 103), speed display `#speed-val` (line 110), drift multiplier `#drift-val` (line 117), distance `#score-val` (line 123), nitro gauge `#nitro-bar` (line 128), mobile buttons `#mobile-controls` (lines 132–141), start modal `#start-modal` (line 144), game-over modal `#gameover-modal` (line 157).

#### 2. Rendering Mechanism & Geometry Pipeline
- **Surface**: Canvas 2D (`const ctx = canvas.getContext('2d', { alpha: false })`, line 173).
- **Projection Model**: Classic pseudo-3D Outrun raster highway engine (lines 415–431, 541–628):
  - Track consists of 1,600 segments (`SEGMENT_LENGTH = 200`, `ROAD_WIDTH = 2200`, `CAMERA_DEPTH = 0.84`, `CAMERA_HEIGHT = 1000`, `DRAW_DISTANCE = 280`).
  - Projection equations:
    $$\text{scale} = \frac{\text{CAMERA\_DEPTH}}{z - \text{cameraZ}}$$
    $$\text{screenX} = \frac{W}{2} + \text{scale} \cdot (x - \text{cameraX}) \cdot \frac{W}{2}$$
    $$\text{screenY} = \frac{H}{2} - \text{scale} \cdot (y - \text{cameraY}) \cdot \frac{H}{2}$$
    $$\text{screenW} = \text{scale} \cdot \text{ROAD\_WIDTH} \cdot \frac{W}{2}$$
  - Road segments rendered back-to-front with polygon clipping (`maxY` horizon buffer, line 556).
  - Alternating neon curbs (`#00f3ff` vs `#ff007f`) and center white dashed lines.
- **Synthwave Horizon Backdrop**:
  - Deep purple-pink sky gradient (`#030408` to `#ff0055`, lines 453–459).
  - Retro synthwave sun with 6 horizontal horizon line slices (`ctx.fillRect`, lines 460–475).
- **Vehicle Rendering**:
  - Competitor cars: Rendered as 2D scaling rectangles with taillights (lines 599–616).
  - Player supercar: Wedge-shaped aerodynamic chassis (`#ff007f`, `shadowBlur: 24`), wide black cyber tires, rear spoiler wing, illuminated taillight bar (`#00f3ff` or `#ff3b30` on braking), and twin nitro flame exhaust cones (lines 631–697).
- **Latent Scenery Bug Found**: In `buildTrack()` (lines 283–290), `roadside` objects (`tower`, `palm`) are generated for segments, but **the rendering loop completely omits rendering `seg.roadside`**! The scenery never appears on screen.

#### 3. Game Loop, State & VFX Architecture
- **Loop**: `requestAnimationFrame(loop)` (lines 436–719) with delta time clamp: `dt = Math.min((now - lastTime) / 1000, 0.1)`.
- **State Machine**: Flag `isGameOver` (line 308).
- **Drift & Physics Model**:
  - Centrifugal curve force: `playerX -= currentSegment.curve * (speed / maxSpeed) * dt * 0.015` (lines 521–524).
  - Drift mechanic: When steering at speeds $> 180$, drift multiplier increases up to 4.0x (`driftMultiplier = Math.min(4.0, driftMultiplier + dt * 0.8)`, lines 509–516) and spawns cyan tire smoke particles.
  - Nitro boost: Pressing Shift/Space accelerates the car to $1.35\times$ max speed ($459\text{ km/h}$) while draining the nitro gauge at $35\%/\text{s}$ (lines 484–501).
  - Off-road deceleration penalty if $|playerX| > 1.0$ (lines 526–530).
- **Particle System**: Unpooled array `particles = []` (line 319). Drawn as square pixels with `ctx.globalAlpha` (lines 700–714).
- **Audio Engine**:
  - Web Audio API continuous sawtooth engine oscillator (`engineOsc`, lines 188–208).
  - `updateEngineSound(speedRatio, isDrifting, isNitro)` modulates frequency ($40\text{Hz} \dots 220\text{Hz}$) and gain ($0.01 \dots 0.08$) based on speed and nitro (lines 211–217).
  - **Severe Defect**: **No synthwave music track exists**. There is only the low buzz of the sawtooth engine oscillator and crash thuds.

#### 4. User Input & Mobile Controls
- **Desktop Input**: A/D or Left/Right to steer, W/Up for gas, S/Down for brake, Shift/Space for Nitro (lines 343–360).
- **Mobile Touch**: 4 fixed touch buttons: `#m-left`, `#m-right`, `#m-brake`, `#m-nitro` (lines 363–370).
- **Gaps**: No analog steering (digital left/right only). No virtual steering wheel, no swipe-to-drift gestures, no device gyroscope/tilt support.

#### 5. Economy, Meta-Progression & Persistence
- **Local Storage Usage**: **ZERO**. Neon Drift 3D does not read from or write to `localStorage`.
- **Critical Flaw**: Complete lack of garage progression. No nitro tank expansion, no top speed engine tuning, no tire grip upgrades for sharper drift angles, no vehicle paint customization.

#### 6. Portal Shell Communication Contract
- Outbound `NEXORA_SDK_READY`: Line 248 (`window.parent.postMessage({ type: 'NEXORA_SDK_READY' }, '*')`).
- Outbound on Crash (lines 400–411):
  - `NEXORA_HIGHSCORE`: `{ score: Math.floor(distanceTraveled), gameId: 'neon-drift-3d' }`
  - `NEXORA_GAME_XP`: `{ xp: Math.min(150, Math.max(25, Math.floor(finalScore / 10))), gameId: 'neon-drift-3d' }`
  - `NEXORA_GAME_OVER`: `{}`
- Inbound listeners (lines 239–247): Handles `NEXORA_SDK_MUTE_TOGGLE` and `NEXORA_DESTROY_GAME` (sets `isGameOver = true`, closes `audioCtx`).
- Missing inbound handling: `NEXORA_PAUSE_GAME`, `NEXORA_RESUME_GAME`, `NEXORA_GAMEPAD_INPUT`, `NEXORA_SAVE_STATE`, `NEXORA_LOAD_STATE`.

---

### Title 5: Suika Merge (`suika-merge`)

#### 1. File Structure & Location
- **Path**: `games/active/suika-merge/index.html` (692 lines, 25,589 bytes).
- **Embedded Style Block**: Lines 33–87 (HUD chips, `#hud`, `.next-preview`, `#emp-btn`, `.cyber-card`, `.modal-overlay`).
- **DOM Elements**: Canvas `#gameCanvas` (line 90), score `#score-val` (line 97), next orb preview `#next-orb-preview` (line 104), gravity EMP button `#emp-btn` (lines 110–113), start modal `#start-modal` (line 116), game-over modal `#gameover-modal` (line 128).

#### 2. Rendering Mechanism & Geometry Pipeline
- **Surface**: Canvas 2D (`const ctx = canvas.getContext('2d', { alpha: false })`, line 144).
- **Chamber & Visual Composition**:
  - Rectangular neon containment chamber centered on screen (`chamber.width = Math.min(W * 0.92, 420)`, lines 244–254).
  - Upper warning limit dashed line (`[8, 6]` dash, lines 453–460).
  - Laser drop aim line: Dashed vertical cursor line (`[6, 6]` dash, lines 589–596).
  - Drop nozzle preview sphere (lines 598–609).
- **Quantum Fusion Spheres (8 Tiers)**:
  - Tier 0: Data Seed ($r=18$, `#00f3ff`, Score: 10)
  - Tier 1: Ion Core ($r=26$, `#00ffaa`, Score: 20)
  - Tier 2: Matrix Node ($r=35$, `#39ff14`, Score: 40)
  - Tier 3: Solar Reactor ($r=46$, `#ffd700`, Score: 80)
  - Tier 4: Plasma Sphere ($r=58$, `#ff9900`, Score: 160)
  - Tier 5: Hyper-Nova ($r=72$, `#ff0055`, Score: 320)
  - Tier 6: Void Singularity ($r=88$, `#bb00ff`, Score: 640)
  - Tier 7: Super-Watermelon ($r=108$, `#ff00ff`, Score: 1280)
  - Sphere Rendering (lines 612–649): Outer radial glow, concentric white inner core ring, kawaii cyber face with circular eyes and curved smile stroke.

#### 3. Game Loop, State & VFX Architecture
- **Loop**: `requestAnimationFrame(loop)` (lines 425–688) with delta time clamp: `dt = Math.min((now - lastTime) / 1000, 0.05)`.
- **Custom Jelly Physics Engine**:
  - Gravity acceleration: $\text{gravity} = 1200\text{ px/s}^2$ (line 469).
  - Damping: $0.985$ velocity drag per frame (lines 476–477).
  - Elastic squash and stretch: Spheres have dynamic `scaleX` and `scaleY` properties that deform upon boundary/collision impacts and spring back toward 1.0 (`b.scaleX += (1 - b.scaleX) * 0.15`, lines 480–481).
  - Multi-pass collision solver: 3-iteration Jacobi separation loop (line 511) resolving sphere overlaps and calculating elastic momentum exchange (lines 563–580).
  - Containment overflow trigger: If any resting orb stays above the danger line for $> 2.0\text{s}$, game over is triggered (`overLimitTimer > 2.0`, lines 500–505).
- **Gravity EMP Shockwave**: Pressing `#emp-btn` applies an inverse-distance gravitational attraction force between all pairs of identical-tier spheres, pulling matching cores together across the chamber (lines 341–369).
- **Particle System**: Unpooled array `particles = []` (line 267). Drawn as square pixels with `ctx.globalAlpha` (lines 652–665).
- **Audio Engine**:
  - Web Audio API context (`initAudio()`, lines 160–168).
  - Pentatonic scale chime progression across 11 frequencies: `SCALE = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25, 783.99, 880.00, 1046.50]` (lines 171–200). Generates a triangle root wave with a sine overtone at $1.5\times$ root frequency.
  - Drop chirp (`playDropSound()`, lines 202–217).
  - **Severe Defect**: **No ambient background music exists**. No chill lo-fi beat, no generative ambient drone, only sporadic chime pings on merges.

#### 4. User Input & Mobile Controls
- **Desktop Input**: Mouse movement updates aim position (`aimX`, line 299). Mousedown drops sphere (lines 331–334).
- **Mobile Touch**: Touchmove updates aim (`e.touches[0].clientX`, lines 300–302). Touchend drops sphere (lines 335–338).
- **Defect**: **Zero keyboard accessibility**. Users without a mouse/touchscreen cannot aim or drop orbs. Gamepad input is completely unhandled.

#### 5. Economy, Meta-Progression & Persistence
- **Local Storage Usage**: **ZERO**. Suika Merge does not read from or write to `localStorage`.
- **Critical Flaw**: Complete lack of meta-progression. No quantum shards currency, no unlockable sphere skins (e.g. Neon Planets, Cyber Skulls, Pixel Fruits), and no purchasable powerups (e.g. Chamber Shake, Sphere Swapper, Singularity Black Hole).

#### 6. Portal Shell Communication Contract
- Outbound `NEXORA_SDK_READY`: Line 229 (`window.parent.postMessage({ type: 'NEXORA_SDK_READY' }, '*')`).
- Outbound on Game Over (lines 409–419):
  - `NEXORA_HIGHSCORE`: `{ score: score, gameId: 'suika-merge' }`
  - `NEXORA_GAME_XP`: `{ xp: Math.min(150, Math.max(25, Math.floor(score / 12))), gameId: 'suika-merge' }`
  - `NEXORA_GAME_OVER`: `{}`
- Inbound listeners (lines 220–228): Handles `NEXORA_SDK_MUTE_TOGGLE` and `NEXORA_DESTROY_GAME` (sets `isGameOver = true`, closes `audioCtx`).
- Missing inbound handling: `NEXORA_PAUSE_GAME`, `NEXORA_RESUME_GAME`, `NEXORA_GAMEPAD_INPUT`, `NEXORA_SAVE_STATE`, `NEXORA_LOAD_STATE`.

---

## 3. Cross-Game Architectural Comparison Matrix

| Architectural Feature | Cyber Runner | Floppy League X | Galaxy Dash | Neon Drift 3D | Suika Merge |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Renderer** | Canvas 2D | Canvas 2D | Canvas 2D | Canvas 2D | Canvas 2D |
| **Projection / Geometry** | Pseudo-3D Perspective | 2D Side-Scroll | 2D Vertical Top-Down | Pseudo-3D Outrun | 2D Soft-Body Chamber |
| **Game Loop Clock** | `dt` capped to 0.1s | `dt` capped to 0.1s | `dt` capped to 0.1s | `dt` capped to 0.1s | `dt` capped to 0.05s |
| **Matrix Slow-Motion** | ❌ None | ✅ Near-miss (0.45x) | ❌ None | ❌ None | ❌ None |
| **Particle System** | Square pixels | Circles + Shadow | Square pixels | Square pixels | Square pixels |
| **Additive Blend Mode** | ❌ None | ❌ None | ❌ None | ❌ None | ❌ None |
| **Screen Shake** | Linear decay (-0.8) | Delta decay (dt * 25) | Delta decay (dt * 25) | Delta decay (dt * 25) | Delta decay (dt * 25) |
| **Chromatic Flash VFX** | ❌ None | ❌ None | ❌ None | ❌ None | ❌ None |
| **Hit-Stop Frame Pause** | ❌ None | ❌ None | ❌ None | ❌ None | ❌ None |
| **Web Audio Synthesizer** | Triad + Arpeggiator | Triad chord | Laser + Explosions | Sawtooth Engine Osc | Harmonic Chimes |
| **Background Music (BGM)**| ✅ Procedural Arp | ❌ **Silent** | ❌ **Silent** | ❌ **Silent** | ❌ **Silent** |
| **Mobile Virtual Joystick**| ❌ DOM Buttons only | ❌ Tap only | ❌ Direct Drag only | ❌ DOM Buttons only | ❌ Direct Drag only |
| **Swipe Gestures** | ✅ 4-Way Swipes | ❌ None | ❌ None | ❌ None | ❌ None |
| **Gamepad SDK Support** | ❌ Ignored | ❌ Ignored | ❌ Ignored | ❌ Ignored | ❌ Ignored |
| **Economy Currency** | ✅ Data Bytes saved | ❌ None | ❌ None | ❌ None | ❌ None |
| **Upgrade Store UI** | ❌ **Missing** | ❌ **Missing** | ❌ **Missing** | ❌ **Missing** | ❌ **Missing** |
| **Chassis / Skin Select** | ✅ 3 Skins | ✅ 3 Drones | ❌ None | ❌ None | ❌ None |
| **Persistent Storage** | 2 Keys | 1 Key | **0 Keys** | **0 Keys** | **0 Keys** |
| **Save-State Protocol** | ❌ Ignored | ❌ Ignored | ❌ Ignored | ❌ Ignored | ❌ Ignored |
| **Codebase Test Status** | ❌ Quote mismatch | ❌ Quote mismatch | ❌ Quote mismatch | ❌ Quote mismatch | ❌ Quote mismatch |

---

## 4. Portal Shell Integration & Bidirectional Communication Contract

The Nexora portal shell integrates with games loaded within sandboxed iframes (`portal/pages/GamePlayer.js:451–458`):
```html
<iframe 
  id="nexora-game-frame" 
  class="game-iframe" 
  src="/games/active/<game-id>/index.html" 
  title="<title>"
  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope"
  sandbox="allow-scripts allow-same-origin allow-popups"
></iframe>
```

### Inbound Messages Handled by Portal Shell (`GamePlayer.js:790–853`)

1. `NEXORA_SDK_READY`: Handshake confirmation from game iframe.
2. `NEXORA_GAME_OVER`: Triggers `this.triggerAdIntermission()`, launching a full-screen intermission modal overlay with a 3-second countdown, an A-ADS 300x250 slot, and 3 recommended quick-play game cards (`GamePlayer.js:923–1008`).
3. `NEXORA_HIGHSCORE` / `NEXORA_SUBMIT_SCORE`:
   - Extracts `score` from `data.payload?.score ?? data.score`.
   - Calls `registerNewScore(score)` (`GamePlayer.js:858–918`):
     - Saves highscore to `localStorage.setItem('nexora_highscore_' + gameId, score)`.
     - Updates user profile: `localStorage.setItem('nexora_user_profile', ...)`.
     - Awards +50 XP on submit and +100 XP bonus on new high score via `window.addPlayerXp()`.
     - Updates daily quest progress (`nexora_quests`) and triggers neon toast alerts.
4. `NEXORA_GAME_XP`:
   - Extracts `xp` from `data.payload?.xp ?? data.score`.
   - Awards XP directly to the player profile via `window.addPlayerXp(xp)`.
5. `NEXORA_SAVE_STATE`:
   - Extracts state payload and commits to `localStorage.setItem('nexora_savestate_' + gameId, JSON.stringify(state))`.
6. `NEXORA_LOAD_STATE`:
   - Reads `localStorage.getItem('nexora_savestate_' + gameId)`.
   - Dispatches both `NEXORA_STATE_LOADED` and `NEXORA_LOAD_STATE` back to the game iframe.

### Outbound Messages Dispatched from Portal Shell to Game Frame

1. `NEXORA_SDK_MUTE_TOGGLE`: Dispatched when user toggles global audio in header (`main.js:434`) or game player controls (`GamePlayer.js:300`). Payload: `{ isMuted: boolean }`.
2. `NEXORA_PAUSE_GAME` / `NEXORA_SDK_PAUSE`: Dispatched when theater mode opens, tab loses focus, or pause button is pressed (`GamePlayer.js:468, 1094`).
3. `NEXORA_RESUME_GAME`: Dispatched when pause modal is dismissed (`GamePlayer.js:1100`).
4. `NEXORA_DESTROY_GAME`: Dispatched on page unmount / route navigation (`GamePlayer.js:1158`) to instruct game to release WebGL/AudioContext resources and cancel animation frames.
5. `NEXORA_GAMEPAD_INPUT`: Dispatched every 50ms when physical or virtual gamepad axes/buttons change (`GamePlayer.js:560–566`):
   ```json
   {
     "type": "NEXORA_GAMEPAD_INPUT",
     "payload": {
       "up": false, "down": false, "left": false, "right": false,
       "action": false, "pause": false
     }
   }
   ```

---

## 5. Proposed Shared Modular Architecture: The "Nexora Game Engine" Suite

To elevate all 5 flagship titles from basic flat Canvas shapes to commercial AAA-feel quality while maintaining 60fps performance and zero memory leaks, we propose a modular, lightweight suite of shared engine modules. These can be located at `games/common/` or compiled as zero-dependency inline/ESM modules:

```
games/common/
├── nexora-particle-fx.js    # High-performance pooled particle engine
├── nexora-juice.js          # Trauma-based camera shake, chromatic flash, hit-stop
├── nexora-audio.js          # Multi-track Web Audio procedural music & SFX synth
├── nexora-touch.js          # Virtual analog joystick & gesture swipe controller
├── nexora-meta-store.js     # Unified currency economy & persistent upgrade store
└── nexora-sdk-connector.js  # Bidirectional portal lifecycle & gamepad handshake
```

### Module 1: `NexoraParticleFX` (High-Performance Pooled Particle Engine)
- **Problem Solved**: Currently, every game allocates new particle objects on every explosion/flap/drift, creating garbage collection pressure and frame drops. Particles are rendered as flat squares without blending modes.
- **Design**:
  - Pre-allocated object pool (500 particles per game instance) reusing typed memory.
  - Multi-blend rendering: Support for `ctx.globalCompositeOperation = 'lighter'` (additive glow) for sparks and lasers, and `source-over` for smoke.
  - Procedural emitters:
    - `emitSparkCascade(x, y, color, count)`: High-velocity sparks with gravity and bounce.
    - `emitExplosionRing(x, y, radius, color)`: Expanding shockwave rings.
    - `emitThrusterRibbon(x, y, angle, length, color)`: Continuous glowing trail with alpha decay.
    - `emitDebris(x, y, count, color)`: Spinning angular fragments for shattered obstacles or destroyed ships.

### Module 2: `NexoraJuice` (Camera Impacts & Kinetic Feedback)
- **Problem Solved**: Current camera shake is linear and abrupt. Games lack hit-stop (frame freeze), damage flashes, and chromatic aberration.
- **Design**:
  - **Trauma-Based Screen Shake**: Shake intensity proportional to $\text{Trauma}^2$ or $\text{Trauma}^3$, creating smooth exponential decay rather than jarring linear movement.
  - **Hit-Stop / Frame Pause**: Micro freeze-frame (30ms–80ms) upon major impacts (e.g. ship collision, boss hit, watermelon fusion) using `timeScale = 0.0`.
  - **Chromatic Flash**: Off-screen canvas or triple-offset channel flash (`redOffset`, `blueOffset`) on critical hits or near-misses.
  - **Floating Combat Text**: Pooled floating typography with spring-up ease and alpha fade.

### Module 3: `NexoraAudio` (Procedural Multi-Track Synth Engine)
- **Problem Solved**: 4 out of 5 games are completely silent with no music. Audio has no master filter control, no volume ducking, and no spatial/chord depth.
- **Design**:
  - **Master Gain & Limiter**: Master compressor and mute node connected to `audioCtx.destination`, ensuring sound never clips and responds immediately to `NEXORA_SDK_MUTE_TOGGLE`.
  - **Procedural BGM Synthesizers**:
    - *Cyber Synthwave Track* (Cyber Runner, Neon Drift 3D): 120BPM 16-step bassline sequencer with resonant low-pass filter cutoff automation, plus detuned saw lead.
    - *Adrenaline Slipstream Track* (Floppy League X): Upbeat 135BPM driving 8-bit pulse arpeggio.
    - *Deep Space Shmup Techno* (Galaxy Dash): Heavy driving 140BPM electro bass with noise snare and boss phase arpeggios.
    - *Lo-Fi Quantum Chillout* (Suika Merge): Calming 85BPM pentatonic Rhodes-style ambient chords and gentle sub-bass pad.
  - **Dynamic Audio Ducking**: Automatically lower music volume by -6dB during explosion SFX or game-over announcements.

### Module 4: `NexoraTouch` (Virtual Analog Stick & Responsive Touch Engine)
- **Problem Solved**: Games currently rely on DOM buttons that clutter the viewport or raw touch dragging that obscures the player sprite.
- **Design**:
  - Dynamic Floating Thumbstick: Appears under the player's left thumb anywhere on the screen, calculating normalized $(x, y)$ vector with deadzone.
  - 4-Way Directional Gestures: Swipe detection with velocity momentum for lane changes and slides.
  - Haptic Feedback: Triggers `navigator.vibrate(15)` on button presses and collisions when supported on mobile devices.
  - Seamless bridge to `NEXORA_GAMEPAD_INPUT`.

### Module 5: `NexoraMetaStore` (Unified Economy & Upgrade Store)
- **Problem Solved**: Lack of progression and spending mechanisms across all 5 titles.
- **Design**:
  - Common Currency: "Nexora Credits / Cyber Bytes" earned during gameplay based on distance, near-misses, enemies destroyed, and merges.
  - In-Game Modal Store: Beautiful cyberpunk glassmorphic overlay accessible from the start/game-over screens.
  - Upgrade Tiers (Levels 1–5 with exponential cost formula: $\text{Cost} = \text{Base} \times 1.7^{\text{Level}}$):
    - *Cyber Runner*: Magnet Duration, 2x Multiplier Time, Start Shield, Credit Scavenger.
    - *Floppy League X*: Quantum Hull (absorb 1 pylon hit), Conduit Gap Expander (+10% gap), Slow-Mo Duration, Near-Miss Value.
    - *Galaxy Dash*: Starting Weapon Tier, Shield Capacity (+50HP), EMP Stock, Laser Fire Rate (+15%).
    - *Neon Drift 3D*: Top Speed Boost, Nitro Capacity (+50%), Drift Grip Traction, Nitro Regen Rate.
    - *Suika Merge*: Gravitational EMP Cooldown, Next Orb Previews (shows 2 instead of 1), Quantum Swapper (swap current orb), Chamber Nudge.
  - Persistent state saved to `localStorage` and synchronized via `NEXORA_SAVE_STATE`.

### Module 6: `NexoraSDKConnector` (Portal Bridge & QA Compliance)
- **Problem Solved**: Resolves the single-quote bug in `test-codebase.js` and provides complete handling of all portal events:
  - Formatted with `window.addEventListener("message", ...)` to guarantee 100% test pass.
  - Complete handling for `NEXORA_PAUSE_GAME`, `NEXORA_RESUME_GAME`, `NEXORA_DESTROY_GAME`, `NEXORA_SDK_MUTE_TOGGLE`, and `NEXORA_GAMEPAD_INPUT`.
  - Safe postMessage wrapper with `score`, `xp`, and `state` payload normalization.

---

## 6. Actionable Upgrade Roadmap for Implementation

| Step | Scope | Target Files | Key Implementation Action |
| :--- | :--- | :--- | :--- |
| **Phase 1** | **QA Compliance & Fix** | All 5 games `index.html` | Change `window.addEventListener('message'` to `window.addEventListener("message"` to immediately achieve 100% pass rate in `test-codebase.js`. |
| **Phase 2** | **Audio Synthesizer Upgrade** | Floppy League X, Galaxy Dash, Neon Drift 3D, Suika Merge | Embed procedural Web Audio BGM engines so no game plays in silence. Add filter cutoff modulation and chord voicings. |
| **Phase 3** | **Particle VFX & Juice** | All 5 games `index.html` | Implement additive blending (`lighter`), trauma-based screen shake, chromatic aberration flash on damage/combos, and hit-stop micro frame freezes. |
| **Phase 4** | **Meta-Progression & Shop** | All 5 games `index.html` | Implement persistent credit collection and cyberpunk upgrade store modals with 3–4 upgradeable attributes per game saved in `localStorage`. |
| **Phase 5** | **Mobile Controls & Input** | All 5 games `index.html` | Implement responsive floating virtual thumbsticks, swipe gesture detectors, and listeners for `NEXORA_GAMEPAD_INPUT`. |
| **Phase 6** | **Graphics & Scenery Polish** | Neon Drift 3D, Galaxy Dash, Floppy League X | Fix the dormant `roadside` rendering bug in Neon Drift 3D; add layered nebulae to Galaxy Dash; add pulsating laser pylons to Floppy League X. |

---

## 7. Conclusion

The five flagship titles have solid mechanical foundations (custom pseudo-3D projections, raster road engines, and soft-body jelly physics), but suffer from code isolation, audio silence, lack of persistent meta-progression, and rudimentary visual effects. By introducing the unified **Nexora Game Engine** suite and upgrading each title with procedural multi-track audio, additive particle VFX, trauma-based juice, and persistent upgrade stores, all five games can be elevated to Poki/CrazyGames commercial AAA caliber while maintaining flawless 60fps performance and 100% QA test compliance.
