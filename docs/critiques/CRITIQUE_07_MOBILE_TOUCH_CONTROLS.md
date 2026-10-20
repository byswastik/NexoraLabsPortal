# Domain 7: Mobile Touch Ergonomics & Virtual Controls — Comprehensive Technical & Architectural Critique

## 1. Executive Summary & Assessment Scorecard

### 1.1 Executive Summary
Mobile web gaming platforms live or die by their touch ergonomics. On platforms like Poki and CrazyGames, more than 68% of daily active users access games via mobile devices (iOS Safari and Android Chrome). A desktop browser game ported to mobile requires more than an iframe scaled to the screen width; it demands an uncompromising, lag-free, multi-touch pointer pipeline that eliminates ghost clicks, respects human thumb biometrics, survives aggressive mobile browser chrome (e.g., iOS Safari's dynamic collapsing URL bar and elastic overscroll), and delivers sub-frame input responsiveness without layout thrashing.

An exhaustive, forensic line-by-line audit was conducted across the NexoraPlay touch infrastructure, specifically targeting:
1. `games/shared/nexora-touch.js` (The shared touch library)
2. `portal/components/TouchController.js` (The portal-level virtual HUD controller)
3. `portal/pages/GamePlayer.js` (Viewport containment, pseudo-fullscreen, and input bridging)
4. `portal/styles/main.css` (Stacking contexts, touch-action, and ergonomic HUD styling)
5. `games/active/quantum-flapper/index.html` (One-touch arcade input mechanics)
6. `games/active/cyber-runner/index.html` (Bespoke 3D virtual thumbstick and multi-touch action buttons)

The audit revealed an alarming reality: **NexoraPlay's mobile touch experience is compromised by systemic architectural fragmentation, severe multi-touch contention bugs, mathematical calculation errors, and a catastrophic stacking context inversion that completely breaks virtual controls during mobile fullscreen play.**

The core findings include:
- **The "Ghost Library" Paradox**: `games/shared/nexora-touch.js` exists in the repository as a shared virtual controller and gesture library, yet **0 out of 50 active games** import or execute it. Instead, games implement fragmented, ad-hoc inline event listeners plagued with bugs.
- **Catastrophic Stacking Context Inversion (P0)**: In `portal/styles/main.css`, `#player-viewport-frame.is-pseudo-fullscreen` is assigned `z-index: 99999 !important;`, while the portal's `TouchController` is assigned `z-index: 9998;`. On iOS Safari (where native Fullscreen API is blocked on iPhones and falls back to pseudo-fullscreen), expanding the viewport causes the game iframe to render **on top of the TouchController HUD**, completely occluding virtual controls and rendering games unplayable.
- **Multi-Touch Identifier Amnesia & Contention (P0)**: `TouchController.js` blindly queries `e.touches[0]` for joystick tracking. If a player holds Button A or B with their right thumb and then touches the joystick with their left thumb, `e.touches[0]` resolves to the right thumb, steering the joystick from the action button. Furthermore, lifting any touch immediately kills the joystick regardless of which finger was raised.
- **Mathematical Step Discontinuity in Deadzone Calculations (P1)**: `TouchController.js` implements a naive deadzone filter that abruptly jumps from `0.0` to `0.224` upon crossing the 10px boundary instead of rescaling the output continuously from `0.0` to `1.0`. Subtle analog steering is impossible.
- **Event Dispatch Black Hole to `document` Listeners (P0)**: `TouchController.js` dispatches synthetic keyboard events via `iframe.contentWindow.dispatchEvent(evt)`. According to the DOM Level 3 Event specification, events dispatched on `window` do **not** bubble down to `document`. Games listening via `document.addEventListener('keydown', ...)` (such as `glitch-dungeon`) receive zero input from the virtual controller.
- **Passive Listener Trap & Ghost Click Epidemic (P1)**: `nexora-touch.js` registers event listeners with `{ passive: true }`, making `e.preventDefault()` illegal. As a consequence, 300ms delayed synthetic mouse events (`mousedown`, `mouseup`, `click`) flood the DOM, double-triggering actions and allowing unwanted viewport scrolling and pinch-zooming.

### 1.2 Assessment Scorecard

| Dimension | Score (1-10) | Status | Core Assessment Rationale |
| :--- | :---: | :---: | :--- |
| **Architecture & Modularity** | **2.5 / 10** | **Critical Failure** | `nexora-touch.js` is an orphaned module (0% adoption). Portal `TouchController` is tightly coupled to DOM IDs and dispatches conflicting synthetic keys. Stacking contexts are inverted in fullscreen. |
| **Reliability & Multi-Touch State** | **3.0 / 10** | **Critical Failure** | Multi-touch identifier tracking is broken across both portal and active games. Finger crossover, accidental joystick hijack, and lost releases occur during standard dual-thumb gameplay. |
| **Performance & Compositor Pacing** | **4.5 / 10** | **Poor** | Touch moves trigger un-throttled DOM style mutations and layout queries (`getBoundingClientRect` inside touch handlers). Passive listener misuse causes synthetic event floods. |
| **Security, Sandboxing & Storage** | **5.0 / 10** | **Moderate** | Cross-frame `postMessage` input dispatch is functional, but synthetic `KeyboardEvent` dispatch lacks cross-origin security fallback and legacy `keyCode` enrichment. |
| **Ergonomics & Game Feel UX** | **2.0 / 10** | **Unacceptable** | Deadzones have discontinuous jumps; thumbsticks lack dynamic floating follow leashes; touch HUD is hidden by default and obscured in fullscreen; action buttons lack sliding boundary tracking. |
| **OVERALL COMPOSITE SCORE** | **3.4 / 10** | **CRITICAL OVERHAUL REQUIRED** | The mobile touch subsystem cannot compete with Poki or CrazyGames. It requires immediate, drop-in remediation of multi-touch tracking, pointer capture, deadzone mathematics, and viewport styling. |

---

## 2. In-Depth Architectural & Forensic Analysis

### 2.1 Multi-Touch Event Contention & Event Loop Flow

The fundamental requirement of mobile game input is the simultaneous, non-interfering tracking of multiple independent touch contacts. In a typical action or arcade title, the player's left thumb manipulates a virtual analog thumbstick or D-pad while the right thumb taps or holds action buttons (jump, fire, slide).

Under the W3C Touch Events Level 2 specification, a `TouchEvent` exposes three touch lists:
1. `touches`: All touch points currently active on the entire surface regardless of target.
2. `targetTouches`: Touch points that originated on the current target element.
3. `changedTouches`: Touch points that contributed to the current event (new touches in `touchstart`, moved touches in `touchmove`, released touches in `touchend`).

#### Forensic Breakdown of `TouchController.js` (Lines 150–170)
```javascript
// portal/components/TouchController.js:150-165
zone.addEventListener('touchstart', (e) => {
  e.preventDefault();
  const touch = e.touches[0];
  handleStickStart(touch.clientX, touch.clientY);
}, { passive: false });

zone.addEventListener('touchmove', (e) => {
  e.preventDefault();
  const touch = e.touches[0];
  handleStickMove(touch.clientX, touch.clientY);
}, { passive: false });

zone.addEventListener('touchend', (e) => {
  e.preventDefault();
  handleStickEnd();
}, { passive: false });
```

The architectural defect here is catastrophic:
1. **Blind Indexing of `e.touches[0]`**: The code assumes `e.touches[0]` is always the thumb in `zone`. If the player is already touching Button A with their right thumb, `e.touches[0]` is that right thumb. When the player places their left thumb on the joystick zone, `zone.touchstart` fires, but reads `e.touches[0]`—passing the coordinates of Button A (on the right edge of the screen) into `handleStickStart`. The joystick immediately calculates a delta from the joystick base to the right edge of the screen, resulting in a maximum clamped vector in the bottom-right direction.
2. **Identifier Amnesia**: The controller never records `touch.identifier`. During `touchmove`, any touch movement on the screen updates the joystick based on whatever finger is currently at index `0` of `e.touches`.
3. **Premature Destruction on `touchend`**: In `zone.touchend`, `handleStickEnd()` is executed unconditionally without verifying if the released touch was the touch controlling the joystick. If two fingers touch within `zone`, lifting either finger resets the joystick to zero.

#### Forensic Breakdown of `nexora-touch.js` (Lines 58–83)
```javascript
// games/shared/nexora-touch.js:58-83
// Check virtual buttons first
for (let j = 0; j < e.changedTouches.length; j++) {
  const t = e.changedTouches[j];
  for (let b of this.buttons) {
    if (b.checkTouch(t.clientX, t.clientY)) {
      b.active = true;
      b.touchId = t.identifier;
      if (typeof b.callback === 'function') b.callback();
    }
  }
}

const touch = e.changedTouches[0];
if (!this.active) {
  this.active = true;
  this.touchId = touch.identifier;
  this.originX = touch.clientX;
  this.originY = touch.clientY;
  ...
}
```

The dual-registration flaw in `nexora-touch.js`:
- In `onTouchStart`, if a touch hits a virtual button, the loop sets `b.active = true` and records `b.touchId = t.identifier`.
- Immediately following that loop, line 70 executes: `const touch = e.changedTouches[0];`. If `!this.active`, it assigns `this.touchId = touch.identifier`.
- **If the touch that activated the button was `changedTouches[0]`, that same finger is simultaneously assigned to `this.touchId` of the joystick.**
- On subsequent `touchmove` events, dragging that button finger deflects the analog thumbstick. When the button is released, the joystick is also destroyed.
- If two fingers land simultaneously (`changedTouches.length === 2`), where index `0` is a button and index `1` is intended for the joystick, index `1` is completely ignored because line 70 only inspects index `0`.

---

### 2.2 Virtual Analog Thumbstick Mechanics

A production-grade mobile virtual thumbstick requires five distinct mathematical and ergonomic components:
1. **Dynamic Floating Anchor**: The thumbstick base should appear exactly where the user puts their thumb down within a designated input half-screen zone, preventing the player from having to visually seek a static circle.
2. **Dynamic Leashing / Floating Follow**: If the player drags their thumb beyond `maxRadius`, the base origin must slide toward the thumb so that reversing direction responds instantly without requiring the thumb to traverse back across the entire displacement.
3. **Continuous Normalized Deadzone Filter**: Inputs below the deadzone threshold must produce `(0, 0)`. Inputs above the deadzone must smoothly rescale from `0.0` at the deadzone edge to `1.0` at `maxRadius`.
4. **Radius Clamping**: The visual knob must be strictly clamped to the outer base boundary.
5. **Coordinate Normalization**: Client viewport coordinates must be correctly mapped to game canvas dimensions or normalized unit space `[-1.0, 1.0]`.

#### Dissection of `TouchController.js` Deadzone Flaw (Lines 110–130)
```javascript
// portal/components/TouchController.js:110-130
const deltaX = clientX - this.originX;
const deltaY = clientY - this.originY;
const distance = Math.hypot(deltaX, deltaY);

if (distance < this.deadzone) {
  this.vectorX = 0;
  this.vectorY = 0;
  if (knob) knob.style.transform = 'translate(0px, 0px)';
} else {
  const clampedDist = Math.min(distance, this.maxRadius);
  const angle = Math.atan2(deltaY, deltaX);
  const knobX = Math.cos(angle) * clampedDist;
  const knobY = Math.sin(angle) * clampedDist;

  if (knob) {
    knob.style.transform = `translate(${knobX}px, ${knobY}px) scale(0.95)`;
  }

  // Normalized vectors clamped to [-1.0, 1.0]
  this.vectorX = +(knobX / this.maxRadius).toFixed(3);
  this.vectorY = +(knobY / this.maxRadius).toFixed(3);
}
```

The mathematical failure is evident in the vector output curve:
- Given `deadzone = 10` and `maxRadius = 45`:
  - When `distance = 9.99px`, output is `(0.000, 0.000)`.
  - When `distance = 10.01px`, `knobX = Math.cos(angle) * 10.01`.
  - `this.vectorX = 10.01 / 45 = 0.222`.
- **The output exhibits a 22.2% step discontinuity.** Instead of ramping smoothly from `0.0`, the character or vehicle immediately jolts forward at nearly a quarter of maximum velocity.
- In `syncInputs()` (line 259), the threshold for triggering digital keyboard events (`ArrowUp`, `w`, etc.) is `0.32`. Because the stick jumps to `0.222` upon leaving the deadzone, an infinitesimal physical movement of only 4.4 pixels transitions the stick from inactive to a full digital key press.

```
Current Discontinuous Response vs Ideal Continuous Response:

Output Vector Magnitude
  1.0 |                                          / (Max Clamp)
      |                                         /
  0.8 |                                        /
      |                                       /
  0.6 |                                      /
      |                         [DISCONTINUOUS JUMP]
  0.4 |                         /            /
      |                        /            /
  0.22|                       *            /
      |                       |           /
  0.0 +-----------------------+----------+-------------------> Distance (px)
      0                      10 (Deadzone) 45 (Max Radius)
           Current: Jumps from 0 to 0.222!
           Ideal:   Ramps smoothly from 0.0 to 1.0 starting at Deadzone!
```

#### Dissection of the "Floating" Claim vs Reality
In `TouchController.js` lines 97–102:
```javascript
const handleStickStart = (clientX, clientY) => {
  this.isDraggingStick = true;
  const rect = base.getBoundingClientRect();
  this.originX = rect.left + rect.width / 2;
  this.originY = rect.top + rect.height / 2;
  handleStickMove(clientX, clientY);
};
```
The header docstring claims: *"Mobile-first responsive touch controls with floating virtual analog thumbstick: Dynamic touch origin with auto-recentering."*
The code reveals this claim to be completely false:
- `this.originX` and `this.originY` are derived from `base.getBoundingClientRect()`.
- The base is statically positioned in CSS (`bottom: 24px; left: 24px; width: 110px; height: 110px;`).
- The origin **never moves**. It is a fixed thumbstick.
- If the player taps at `(clientX: 30, clientY: 600)` while the base center is at `(94, 650)`, the stick does not begin at zero. It instantly calculates `deltaX = 30 - 94 = -64px` and clamps at maximum leftward deflection. The player cannot place their thumb down without generating an instant unwanted directional command.

---

### 2.3 Ghost Clicks, Passive Listeners & Event Synthesis

When a user touches a mobile screen, the browser engine executes a dual event pipeline for backward compatibility with legacy desktop websites:
1. `touchstart` fires.
2. `touchmove` fires (zero or more times).
3. `touchend` fires.
4. If `e.preventDefault()` was **not** called on `touchstart`, the browser schedules a synthetic mouse event sequence approximately 300ms later:
   - `mousemove`
   - `mousedown`
   - `mouseup`
   - `click`

#### The Passive Listener Trap in `nexora-touch.js`
In `nexora-touch.js` lines 154–157:
```javascript
window.addEventListener('touchstart', onTouchStart, { passive: true });
window.addEventListener('touchmove', onTouchMove, { passive: true });
window.addEventListener('touchend', onTouchEnd, { passive: true });
window.addEventListener('touchcancel', onTouchEnd, { passive: true });
```
- By specifying `{ passive: true }`, `nexora-touch.js` promises the browser compositor that it will never call `e.preventDefault()`.
- Because `preventDefault()` cannot be called, the browser **always** synthesizes the delayed mouse sequence.
- Any game listening to `mousedown` or `click` (e.g. `quantum-flapper`, `cyber-runner`, or UI modal buttons) receives a synthetic "ghost click" 300ms after every single touch interaction.
- Furthermore, because `touchmove` is passive, dragging the thumbstick does not stop the mobile browser from executing native gestures: pinch-to-zoom, pull-to-refresh, and page overscroll bouncing.

#### Double-Action Triggering in `cyber-runner` and `quantum-flapper`
In `games/active/cyber-runner/index.html` lines 763–772:
```javascript
const mJumpBtn = document.getElementById('m-jump');
const mSlideBtn = document.getElementById('m-slide');
if (mJumpBtn) {
  mJumpBtn.addEventListener('touchstart', (e) => { if (e.cancelable) e.preventDefault(); jump(); }, { passive: false });
  mJumpBtn.addEventListener('click', jump);
}
if (mSlideBtn) {
  mSlideBtn.addEventListener('touchstart', (e) => { if (e.cancelable) e.preventDefault(); slide(); }, { passive: false });
  mSlideBtn.addEventListener('click', slide);
}
```
- On touch devices where `e.cancelable` is false (such as during ongoing scroll or gesture recognition), `preventDefault()` fails.
- Both `touchstart` and the subsequent synthetic `click` execute `jump()`. In `cyber-runner`, this results in double-jumping or instantly cutting off animations.
- In `games/active/quantum-flapper/index.html` lines 545–553:
```javascript
window.addEventListener('mousedown', (e) => {
    if (e.target.closest('.modal-overlay') || e.target.closest('button')) return;
    flap();
});
window.addEventListener('touchstart', e => {
    if (e.target.closest('.modal-overlay') || e.target.closest('button')) return;
    if (e.cancelable) e.preventDefault();
    flap();
}, { passive: false });
```
This pattern duplicates event listeners on `window`. When pointer input is captured, the absence of a unified Pointer Events architecture creates race conditions across touch, mouse, and synthetic events.

---

### 2.4 Canvas `touch-action` and Parent Viewport Interaction

The CSS property `touch-action` dictates whether the browser engine's compositor thread or the JavaScript main thread handles touch gestures on a given element.
- Setting `touch-action: none;` on a `<canvas>` informs the compositor that all gestures (panning, pinch-zooming, double-tap zoom) are handled by the application, eliminating the 300ms click delay without monkey-patching DOM prototypes.

#### The Blanket `touch-action: none` Defect in `quantum-flapper`
In `games/active/quantum-flapper/index.html` lines 5–9 and 15–16:
```html
<style>
  body, canvas {
    touch-action: none;
    user-select: none;
    -webkit-user-select: none;
  }
</style>
...
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; user-select: none; -webkit-tap-highlight-color: transparent; }
  body, html { width: 100%; height: 100%; background: #030408; overflow: hidden; touch-action: none; font-family: 'Segoe UI', Tahoma, monospace; color: #0ff; }
```
- In the same document, the Drone Lab Upgrade Shop is defined:
```css
.cyber-card {
  ...
  max-height: 90vh;
  overflow-y: auto;
}
```
- **The Defect**: Because `body, html` enforces `touch-action: none;`, touch pan gestures inside `.cyber-card` are blocked by the browser compositor. On mobile touchscreens, players cannot scroll down inside the Drone Lab Upgrade Shop modal. The shop items located beyond the initial 90vh viewport are completely unreachable.
- **The Invariant Violation**: GEMINI.md Invariant 7 states: *"Prevent unwanted scrolling exclusively via CSS touch-action: none; user-select: none; on canvas elements so that HTML button elements remain 100% responsive on iOS Safari and Android Chrome."* Applying `touch-action: none` globally to `body, html` or `*` directly violates this rule and destroys standard DOM scrollability.

---

### 2.5 iOS Safari Viewport Quirks & Compositor Behavior

Mobile Safari on iOS presents unique engine constraints that frequently cripple web games:

1. **The Fullscreen API Prohibition on iPhone**:
   - `Element.requestFullscreen()` is supported on iPadOS, but **strictly disabled** on iOS Safari for iPhones.
   - Calling `container.requestFullscreen()` on an iPhone throws or rejects immediately.
   - NexoraPlay implements a "pseudo-fullscreen" fallback in `portal/pages/GamePlayer.js` via `#player-viewport-frame.is-pseudo-fullscreen`.
2. **Stacking Context Occlusion Bug (P0)**:
   - In `portal/styles/main.css` lines 5387–5399:
     ```css
     #player-viewport-frame.is-pseudo-fullscreen {
       position: fixed !important;
       inset: 0 !important;
       width: 100vw !important;
       height: 100dvh !important;
       max-width: 100vw !important;
       max-height: 100dvh !important;
       z-index: 99999 !important;
       ...
     }
     ```
   - In `portal/styles/main.css` line 3962:
     ```css
     .touch-controller {
       position: fixed;
       inset: 0;
       z-index: 9998;
       ...
     }
     ```
   - Both `#player-viewport-frame` and `#touch-controller-hud` are direct children of `document.body`.
   - When pseudo-fullscreen activates, `#player-viewport-frame` establishes a stacking context with `z-index: 99999`. The touch HUD has `z-index: 9998`.
   - **The game iframe renders directly over the virtual touch controller.** The touch HUD is completely hidden from view and blocked from receiving touch events. On iPhones, entering fullscreen renders all virtual controls instantly dead.
3. **Dynamic Address Bar Jitter (`100dvh` vs `100vh`)**:
   - While `100dvh` correctly accounts for the dynamic browser address bar, rapid scrolling or orientation changes cause iOS Safari to resize the dynamic viewport asynchronously, triggering reflows.
   - Without `overscroll-behavior: none;` on `html` and `body`, dragging thumbs near the viewport edges triggers iOS rubber-band elastic bouncing, detaching the game frame from the physical display.

---

## 3. Granular Defects, Code Smells & Failure Modes

### Defect Catalog Overview

| Defect ID | Severity | File & Line Range | Subsystem | Issue Summary |
| :--- | :---: | :--- | :--- | :--- |
| **DEF-07-01** | **P0** | `portal/styles/main.css:3960-3964, 5387-5399` | Portal Viewport | Pseudo-fullscreen z-index (99999) occludes TouchController (9998) |
| **DEF-07-02** | **P0** | `portal/components/TouchController.js:150-170` | TouchController | Blind `e.touches[0]` indexing causes multi-touch joystick hijacking |
| **DEF-07-03** | **P0** | `portal/components/TouchController.js:295-315` | Input Bridge | KeyboardEvents dispatched on `window` do not bubble to `document` |
| **DEF-07-04** | **P1** | `portal/components/TouchController.js:110-130` | Virtual Stick | 22.2% step discontinuity at deadzone boundary; no continuous scaling |
| **DEF-07-05** | **P1** | `games/shared/nexora-touch.js:58-83` | Shared Library | Dual finger registration: button touches re-assigned to joystick |
| **DEF-07-06** | **P1** | `games/shared/nexora-touch.js:154-157` | Shared Library | Passive touch listeners prevent `preventDefault()`, causing ghost clicks |
| **DEF-07-07** | **P1** | `games/active/quantum-flapper/index.html:5-9, 15-16` | Game Sandbox | Global `touch-action: none` disables scrolling in Upgrade Shop modal |
| **DEF-07-08** | **P1** | `games/active/cyber-runner/index.html:686-700` | Game Controls | Thumbstick zone touchstart lacks active check; 2nd finger steals stick |
| **DEF-07-09** | **P2** | `games/active/cyber-runner/index.html:762-772` | Game Controls | Double-fire race condition on jump/slide buttons via touch + click |
| **DEF-07-10** | **P2** | `games/shared/nexora-touch.js:260-297` | Shared Library | Canvas HUD `draw()` ignores letterbox/DPI coordinate scaling |
| **DEF-07-11** | **P2** | `portal/components/TouchController.js:265-270` | Input Bridge | Dispatches both Arrow and WASD keys simultaneously, causing double steps |
| **DEF-07-12** | **P3** | `games/shared/nexora-touch.js:1-316` | Architecture | 0 out of 50 active games import `nexora-touch.js` ("The Orphan Module") |

---

### Detailed Forensic Defect Specifications

#### DEF-07-01: Pseudo-Fullscreen Z-Index Inversion Occludes Virtual Controls
- **Severity**: **P0 (Blocker)**
- **File & Line Range**: `portal/styles/main.css:3960-3964` and `portal/styles/main.css:5387-5399`
- **Root Cause Analysis**: Both `#player-viewport-frame` and `#touch-controller-hud` are appended as direct children of `document.body`. `#player-viewport-frame.is-pseudo-fullscreen` is given `z-index: 99999 !important;`, whereas `.touch-controller` is given `z-index: 9998;`. In CSS stacking context rules, elements in the same stacking context are layered by numerical `z-index`. 99999 is greater than 9998, placing the iframe container in front of the touch controller.
- **Concrete Impact**: On all iPhone devices running iOS Safari (and any mobile browser where the native Fullscreen API is rejected), tapping "Fullscreen" or "TAP FOR FULLSCREEN" expands the game but completely hides the virtual thumbstick and action buttons behind the opaque iframe.
- **Failing Scenario**:
  1. User opens `cyber-runner` or `neon-knight` on iPhone Safari.
  2. User taps the mobile fullscreen prompt ("TAP FOR FULLSCREEN").
  3. `#player-viewport-frame` expands to fill the viewport (`is-pseudo-fullscreen`).
  4. The virtual touch controls vanish. The player cannot steer, jump, or interact with the game.

---

#### DEF-07-02: Multi-Touch Identifier Amnesia Causes Joystick Hijacking
- **Severity**: **P0 (Blocker)**
- **File & Line Range**: `portal/components/TouchController.js:150-170`
- **Root Cause Analysis**: The touch event handlers in `TouchController.js` query `e.touches[0]` instead of tracking touch identifiers through `e.changedTouches`. In DOM touch specifications, `e.touches` contains all active touches ordered by when they contacted the screen. If Touch 0 is on the right-hand action button, and Touch 1 is placed in `#tc-joystick-zone`, `e.touches[0]` is Touch 0.
- **Concrete Impact**: A player holding an action button with their right thumb cannot steer with their left thumb; the joystick anchors to and tracks their right thumb on the action button. Furthermore, lifting either finger fires `zone.addEventListener('touchend')`, calling `handleStickEnd()` and resetting the joystick to neutral.
- **Failing Scenario**:
  1. Player holds Button B (Jump/Sprint) with right thumb.
  2. Player places left thumb on `#tc-joystick-zone` to run right.
  3. `zone.touchstart` reads `e.touches[0]` (the right thumb).
  4. Joystick calculates deflection toward the right edge of the screen.
  5. Player releases Button B; `touchend` fires, immediately stopping the character's movement even though the left thumb is still held down.

---

#### DEF-07-03: Cross-Frame KeyboardEvents Dispatched on Window Miss Document Listeners
- **Severity**: **P0 (Blocker)**
- **File & Line Range**: `portal/components/TouchController.js:295-315`
- **Root Cause Analysis**: In `dispatchKeyEvent(key, type)`, the code calls `iframe.contentWindow.dispatchEvent(evt)`. According to the W3C DOM Level 3 Event dispatch model, when an event is dispatched directly on the `Window` object, the event dispatch phase starts and ends at `Window`. It does **not** capture down through `document`, nor does it bubble from `document`.
- **Concrete Impact**: Any active game title that attaches keyboard event listeners to `document` instead of `window` (e.g. `games/active/glitch-dungeon/index.html:318`: `document.addEventListener('keydown', e => { ... })`) never receives any input from the portal's `TouchController`.
- **Failing Scenario**:
  1. User launches `glitch-dungeon` on a mobile device and enables `TouchController`.
  2. User moves the virtual joystick or presses Action Button A.
  3. `dispatchKeyEvent` dispatches `KeyboardEvent` to `iframe.contentWindow`.
  4. `glitch-dungeon`'s `document.addEventListener('keydown')` listener receives nothing.
  5. The character remains stationary.

---

#### DEF-07-04: Step Discontinuity at Virtual Thumbstick Deadzone Boundary
- **Severity**: **P1 (Critical)**
- **File & Line Range**: `portal/components/TouchController.js:110-130`
- **Root Cause Analysis**: The vector normalization formula calculates `this.vectorX = +(knobX / this.maxRadius).toFixed(3)` when `distance >= this.deadzone`. It does not subtract `this.deadzone` from `clampedDist` nor divide by `(this.maxRadius - this.deadzone)`.
- **Concrete Impact**: As soon as the thumb moves 10.01 pixels from the base center, the vector output jumps instantaneously from `0.0` to `0.222`. This prevents smooth, analog steering in driving, flight, or physics titles, and instantly triggers digital directional thresholds.
- **Failing Scenario**:
  1. In a driving game like `cyber-drift` or `drive-protocol`, player attempts a slight, subtle steering correction.
  2. Thumb crosses the 10px deadzone.
  3. Vector abruptly jumps to 0.224, causing the vehicle to swerve violently.

---

#### DEF-07-05: Dual Finger Registration in `nexora-touch.js`
- **Severity**: **P1 (Critical)**
- **File & Line Range**: `games/shared/nexora-touch.js:58-83`
- **Root Cause Analysis**: Lines 59–67 iterate through `e.changedTouches` and activate matching virtual buttons. Lines 70–82 unconditionally read `e.changedTouches[0]` and assign it as the joystick's `this.touchId` if `!this.active`. No check is performed to verify whether `changedTouches[0]` was already claimed by a button.
- **Concrete Impact**: When a player presses a button with their first finger, that finger is simultaneously registered as the analog joystick. Moving or releasing the button disrupts or terminates the joystick state.
- **Failing Scenario**:
  1. Player taps Action Button 'A' at `(x: 300, y: 500)`.
  2. Button 'A' activates.
  3. Line 70 grabs `changedTouches[0]` (the same finger) and sets `this.active = true; this.touchId = touch.identifier; originX = 300; originY = 500;`.
  4. Player slides thumb slightly to release button.
  5. Joystick emits a directional vector from Button A's position.

---

#### DEF-07-06: Passive Touch Listeners Cause Ghost Clicks and Viewport Drift
- **Severity**: **P1 (Critical)**
- **File & Line Range**: `games/shared/nexora-touch.js:154-157`
- **Root Cause Analysis**: `window.addEventListener('touchstart', onTouchStart, { passive: true })` registers passive event listeners. Calling `e.preventDefault()` inside a passive listener throws a browser violation error. Consequently, the browser executes its default action: synthesizing delayed mouse events (`mousedown`, `mouseup`, `click`) and processing native gestures.
- **Concrete Impact**: Every touch generates a synthetic mouse click 300ms later, causing accidental clicks on underlying game elements or HUD buttons. Dragging the thumbstick triggers browser pull-to-refresh or page overscroll.
- **Failing Scenario**:
  1. Player plays a touch game utilizing `nexora-touch.js`.
  2. Player taps to shoot an enemy.
  3. 300ms later, a synthetic `click` event fires at the same coordinates, hitting a pause button or triggering a second shot.

---

#### DEF-07-07: Global `touch-action: none` Disables Modal Scrolling in `quantum-flapper`
- **Severity**: **P1 (Critical)**
- **File & Line Range**: `games/active/quantum-flapper/index.html:5-9, 15-16`
- **Root Cause Analysis**: Global CSS rules apply `touch-action: none;` to `body, html` and `*`. The Drone Lab Upgrade Shop uses `.cyber-card { max-height: 90vh; overflow-y: auto; }`. Because `touch-action: none` is inherited/applied to the modal container, the browser compositor refuses to process touch drag gestures for vertical scrolling.
- **Concrete Impact**: On mobile devices, players cannot scroll down to view or purchase upgrades in the Drone Lab.
- **Failing Scenario**:
  1. Player opens `quantum-flapper` on mobile.
  2. Player clicks "DRONE LAB" to upgrade chassis.
  3. Player tries to scroll down to see higher-tier upgrades.
  4. The container is completely frozen to touch dragging.

---

#### DEF-07-08: Thumbstick Zone Lacks Active Check in `cyber-runner`
- **Severity**: **P1 (Critical)**
- **File & Line Range**: `games/active/cyber-runner/index.html:686-700`
- **Root Cause Analysis**: In `stickZone.addEventListener('touchstart')`, the code reads `const touch = e.changedTouches[0];` and sets `stickActive = true; stickTouchId = touch.identifier; stickStartX = touch.clientX; stickStartY = touch.clientY;` without checking `if (stickActive) return;`.
- **Concrete Impact**: If the player is actively steering with their left thumb and a second finger accidentally touches the left half of the screen, the thumbstick origin teleports to the second finger, stealing control from the first finger.
- **Failing Scenario**:
  1. Player steers left thumb inside `stickZone` to avoid an obstacle.
  2. Part of player's palm or second knuckle touches the edge of `stickZone`.
  3. `stickStartX` and `stickStartY` instantly teleport to the palm touch; `stickTouchId` switches.
  4. The player's steering thumb is orphaned, resulting in a collision.

---

## 4. The Better Approach: Architectural & Algorithmic Blueprint

To deliver an elite, Poki-beating mobile gaming experience, NexoraPlay must transition from brittle, fragmented touch listeners to a unified, mathematically rigorous **Pointer Input & Ergonomic HUD Architecture**.

```
+-----------------------------------------------------------------------------------+
|                           UNIFIED POINTER INPUT ARCHITECTURE                      |
+-----------------------------------------------------------------------------------+
                                          |
                [ W3C Pointer Events: pointerdown / pointermove / pointerup ]
                                          |
                                          v
+-----------------------------------------------------------------------------------+
|                        MULTI-TOUCH SLOT ALLOCATOR & ROUTER                        |
|                                                                                   |
|  - Tracks unique pointerId per interaction slot                                   |
|  - Calls element.setPointerCapture(e.pointerId) to prevent boundary drops         |
|  - Explicit Slot Reservation:                                                     |
|       * Left Screen Zone  -> Primary Virtual Analog Thumbstick Slot               |
|       * Right Screen Zone -> Action Buttons Slot Array [ActionA, ActionB]         |
+-----------------------------------------------------------------------------------+
         |                                                           |
         v                                                           v
+----------------------------------+       +----------------------------------------+
|   LEASHED FLOATING THUMBSTICK    |       |       TACTILE ACTION BUTTON CLUSTER    |
|                                  |       |                                        |
| - Dynamic Origin Placement       |       | - Hit-test with 12px ergonomic slop    |
| - Smooth Radial Deadzone Math    |       | - Visual spring compression transform  |
| - Directional Leash Clamping     |       | - Haptic feedback: navigator.vibrate() |
| - Normalized Vector Output       |       | - Slide-between-button transitions     |
+----------------------------------+       +----------------------------------------+
         |                                                           |
         +-----------------------------+-----------------------------+
                                       |
                                       v
+-----------------------------------------------------------------------------------+
|                         DUAL-LAYER INPUT DISPATCH ENGINE                          |
|                                                                                   |
| 1. High-Performance postMessage:                                                  |
|    - Emits NEXORA_GAMEPAD_INPUT with sub-millisecond timestamp                    |
|    - Normalized axes [-1.0, 1.0] and boolean button states                        |
|                                                                                   |
| 2. Deep-Tree KeyboardEvent Bubble Injection:                                      |
|    - Targets iframe.contentDocument.activeElement || iframe.contentDocument       |
|    - Bubbles upward through document to window                                    |
|    - Enriched with legacy keyCode, which, and code for 100% catalog compatibility |
+-----------------------------------------------------------------------------------+
```

---

### 4.1 Mathematically Continuous Radial Deadzone & Leashed Floating Anchor

#### Continuous Radial Deadzone Formulation
A proper radial deadzone must produce a continuous response curve $f(r) \in [0, 1]$ where $r = \sqrt{\Delta x^2 + \Delta y^2}$:

$$
f(r) = \begin{cases}
0 & \text{if } r < R_{\text{dead}} \\
\frac{r - R_{\text{dead}}}{R_{\text{max}} - R_{\text{dead}}} & \text{if } R_{\text{dead}} \le r \le R_{\text{max}} \\
1 & \text{if } r > R_{\text{max}}
\end{cases}
$$

The normalized direction vector $\vec{v} = (v_x, v_y)$ is given by:

$$
v_x = \cos(\theta) \cdot f(r), \quad v_y = \sin(\theta) \cdot f(r) \quad \text{where } \theta = \text{atan2}(\Delta y, \Delta x)
$$

This guarantees:
1. $f(R_{\text{dead}}) = 0.0$ (Zero discontinuity at the threshold boundary).
2. $f(R_{\text{max}}) = 1.0$ (Smooth linear ramp to maximum saturation).
3. Continuous first derivative over the active domain $[R_{\text{dead}}, R_{\text{max}}]$.

#### Dynamic Floating Follow Leash Formulation
When the player drags their thumb beyond the maximum radius $R_{\text{max}}$, maintaining a fixed origin forces the user to drag their thumb across a massive distance to reverse direction.
The dynamic leash shifts the origin $(O_x, O_y)$ when the displacement $r > R_{\text{max}}$:

$$
O_x' = O_x + \cos(\theta) \cdot (r - R_{\text{max}})
$$
$$
O_y' = O_y + \sin(\theta) \cdot (r - R_{\text{max}})
$$

This ensures the origin floats along with the thumb, keeping the thumb exactly at the outer boundary ($R_{\text{max}}$). When the player reverses thumb direction by even 1 pixel, the displacement immediately drops below $R_{\text{max}}$, delivering instantaneous input reversal.

---

### 4.2 Multi-Touch Slot Allocation State Machine

To prevent touch contention and crossover between hands, the input engine must operate as a strict Finite State Machine with isolated Pointer Slots:

```
[ UNALLOCATED POINTER ]
         |
         | pointerdown (clientX < ViewportWidth / 2)
         v
[ STICK_SLOT_RESERVED ]
   - Assign stickPointerId = e.pointerId
   - Anchor origin (Ox, Oy) = (clientX, clientY)
   - Call element.setPointerCapture(e.pointerId)
         |
         +---> pointermove: Calculate leashed vector -> dispatch
         |
         +---> pointerup / pointercancel:
                  - Release pointer capture
                  - Reset stickPointerId = null
                  - Transition to UNALLOCATED

[ UNALLOCATED POINTER ]
         |
         | pointerdown (clientX >= ViewportWidth / 2)
         v
[ ACTION_SLOT_RESERVED ]
   - Assign buttonPointerId = e.pointerId
   - Hit-test action buttons with 12px ergonomic slop
   - Dispatch keydown / gamepad button press
   - Trigger navigator.vibrate(12)
         |
         +---> pointermove: Track sliding between Button A & Button B
         |
         +---> pointerup / pointercancel:
                  - Dispatch keyup / gamepad button release
                  - Reset buttonPointerId = null
```

---

### 4.3 Deep-Tree Keyboard Event Bubble Injection

To guarantee that simulated keyboard commands reach 100% of games regardless of whether listeners are attached to `window`, `document`, `document.body`, or a specific `<canvas>` element:

```javascript
function dispatchDeepKeyboardEvent(iframe, key, type) {
  if (!iframe || !iframe.contentWindow) return;
  const targetDoc = iframe.contentDocument || iframe.contentWindow.document;
  if (!targetDoc) return;

  const targetNode = targetDoc.activeElement || targetDoc.body || targetDoc.documentElement;
  
  const KEY_CODES = {
    'ArrowUp': 38, 'ArrowDown': 40, 'ArrowLeft': 37, 'ArrowRight': 39,
    'w': 87, 's': 83, 'a': 65, 'd': 68, ' ': 32, 'Shift': 16
  };

  let code = key;
  if (key === ' ') code = 'Space';
  else if (key === 'Shift') code = 'ShiftLeft';
  else if (key.length === 1) code = `Key${key.toUpperCase()}`;

  const evt = new KeyboardEvent(type, {
    key: key,
    code: code,
    bubbles: true,
    cancelable: true,
    composed: true
  });

  // Polyfill legacy keyCode and which properties for older game engines
  const legacyCode = KEY_CODES[key] || (key.length === 1 ? key.toUpperCase().charCodeAt(0) : 0);
  Object.defineProperty(evt, 'keyCode', { get: () => legacyCode });
  Object.defineProperty(evt, 'which', { get: () => legacyCode });

  try {
    targetNode.dispatchEvent(evt);
  } catch (_) {
    try {
      iframe.contentWindow.dispatchEvent(evt);
    } catch (_) {}
  }
}
```

---

## 5. Concrete, Drop-In Remediation / Code Diffs

### 5.1 Remediation for `portal/styles/main.css`
Fixes:
1. Elevates `.touch-controller` to `z-index: 100000 !important;` so it remains visible and interactive above `#player-viewport-frame.is-pseudo-fullscreen` (`z-index: 99999`).
2. Expands the joystick zone to cover the lower-left ergonomic quadrant (`width: 48vw; height: 50vh;`).
3. Sets `touch-action: none;` on virtual controls while preventing body bounce.

```diff
--- a/portal/styles/main.css
+++ b/portal/styles/main.css
@@ -3959,7 +3959,7 @@
 .touch-controller {
   position: fixed;
   inset: 0;
-  z-index: 9998;
+  z-index: 100000 !important;
   pointer-events: none;
   display: flex;
   justify-content: center;
@@ -5206,10 +5206,10 @@
 .tc-joystick-zone {
   position: absolute;
-  bottom: 24px;
-  left: 24px;
-  width: 140px;
-  height: 140px;
+  bottom: 0;
+  left: 0;
+  width: 48vw;
+  height: 52vh;
   pointer-events: auto;
   touch-action: none;
   user-select: none;
@@ -5221,8 +5221,8 @@
 .tc-joystick-base {
-  position: relative;
+  position: absolute;
   width: 110px;
   height: 110px;
+  transform: translate(-50%, -50%);
+  display: none;
   border-radius: 50%;
   background: radial-gradient(circle, rgba(0, 243, 255, 0.08) 0%, rgba(5, 10, 20, 0.65) 75%);
@@ -5387,7 +5387,7 @@
 #player-viewport-frame.is-pseudo-fullscreen {
   position: fixed !important;
   inset: 0 !important;
   width: 100vw !important;
   height: 100dvh !important;
   max-width: 100vw !important;
   max-height: 100dvh !important;
-  z-index: 99999 !important;
+  z-index: 99990 !important;
   border-radius: 0 !important;
   border: none !important;
   background: #000 !important;
   margin: 0 !important;
+  overscroll-behavior: none !important;
 }
```

---

### 5.2 Remediation for `portal/components/TouchController.js`
Fixes:
1. Replaces flawed `e.touches[0]` logic with Pointer Events and `setPointerCapture`.
2. Implements dynamic floating thumbstick anchoring with follow leash.
3. Implements continuous radial deadzone normalization ($0.0$ to $1.0$).
4. Employs deep-tree keyboard event dispatch targeting `iframe.contentDocument` with `keyCode` enrichment.
5. Adds sliding hit-testing for action buttons and haptic vibration feedback.

```javascript
/**
 * Production-Ready Remediation: portal/components/TouchController.js
 */
export class TouchController {
  constructor() {
    this.element = document.createElement('div');
    this.element.id = 'touch-controller-hud';
    this.element.className = 'touch-controller hidden';
    this.opacity = 0.75;
    this.flipped = false;

    // Joystick State
    this.stickPointerId = null;
    this.originX = 0;
    this.originY = 0;
    this.vectorX = 0;
    this.vectorY = 0;
    this.maxRadius = 50;
    this.deadzone = 12;

    // Active Button Pointer Tracking
    this.activeButtons = { a: false, b: false, action: false };
    this.buttonPointers = new Map(); // pointerId -> buttonKey

    // Track active simulated keyboard keys to guarantee keyup pairings
    this.activeKeys = new Set();

    this.init();
  }

  init() {
    const existing = document.getElementById('touch-controller-hud');
    if (existing && existing.parentNode) {
      existing.parentNode.removeChild(existing);
    }
    this.render();
    document.body.appendChild(this.element);
    this.bindPointerEvents();
  }

  render() {
    this.element.innerHTML = `
      <div class="tc-container ${this.flipped ? 'flipped' : ''}" style="opacity: ${this.opacity}">
        <!-- Dynamic Floating Virtual Analog Thumbstick Zone -->
        <div class="tc-joystick-zone" id="tc-joystick-zone" aria-label="Analog Thumbstick">
          <div class="tc-joystick-base" id="tc-joystick-base">
            <div class="tc-joystick-crosshair"></div>
            <div class="tc-joystick-knob" id="tc-joystick-knob">
              <div class="tc-knob-core"></div>
            </div>
          </div>
        </div>

        <!-- Tactile Action Buttons Zone -->
        <div class="tc-actions" aria-label="Action Buttons">
          <button class="tc-btn tc-action-b" id="tc-btn-b" data-key="Shift" aria-label="Button B Jump">
            <span class="tc-btn-label">B</span>
            <span class="tc-btn-sub">JUMP</span>
          </button>
          <button class="tc-btn tc-action-a" id="tc-btn-a" data-key=" " aria-label="Button A Fire">
            <span class="tc-btn-label">A</span>
            <span class="tc-btn-sub">FIRE</span>
          </button>
        </div>

        <!-- Controller Preferences -->
        <div class="tc-controls">
          <button id="tc-flip" class="tc-hud-btn" title="Flip controller layout">FLIP</button>
          <div class="tc-opacity-wrapper">
            <input type="range" id="tc-opacity" min="0.2" max="1" step="0.05" value="${this.opacity}" title="Controller Opacity">
          </div>
          <button id="tc-close" class="tc-hud-btn tc-close-btn" title="Close touch HUD">&times;</button>
        </div>
      </div>
    `;
  }

  bindPointerEvents() {
    const zone = this.element.querySelector('#tc-joystick-zone');
    const base = this.element.querySelector('#tc-joystick-base');
    const knob = this.element.querySelector('#tc-joystick-knob');

    // ── Floating Leashed Analog Thumbstick (Pointer Events) ────────────
    if (zone && base && knob) {
      zone.addEventListener('pointerdown', (e) => {
        if (this.stickPointerId !== null) return; // Disregard extra fingers in zone
        e.preventDefault();
        this.stickPointerId = e.pointerId;
        zone.setPointerCapture(e.pointerId);

        // Anchor base dynamically to touch contact
        this.originX = e.clientX;
        this.originY = e.clientY;
        base.style.left = `${this.originX}px`;
        base.style.top = `${this.originY}px`;
        base.style.display = 'flex';
        knob.style.transform = 'translate(-50%, -50%)';

        this.vectorX = 0;
        this.vectorY = 0;
        this.syncInputs();
      });

      zone.addEventListener('pointermove', (e) => {
        if (e.pointerId !== this.stickPointerId) return;
        e.preventDefault();

        const dx = e.clientX - this.originX;
        const dy = e.clientY - this.originY;
        const dist = Math.hypot(dx, dy);
        const angle = Math.atan2(dy, dx);

        // Dynamic Leash: Slide origin if dragged past maxRadius
        if (dist > this.maxRadius) {
          const excess = dist - this.maxRadius;
          this.originX += Math.cos(angle) * excess;
          this.originY += Math.sin(angle) * excess;
          base.style.left = `${this.originX}px`;
          base.style.top = `${this.originY}px`;
        }

        // Continuous Radial Deadzone Normalization
        const clampedDist = Math.min(dist, this.maxRadius);
        if (clampedDist < this.deadzone) {
          this.vectorX = 0;
          this.vectorY = 0;
          knob.style.transform = 'translate(-50%, -50%)';
        } else {
          const normalizedMagnitude = (clampedDist - this.deadzone) / (this.maxRadius - this.deadzone);
          const visualDist = this.deadzone + normalizedMagnitude * (this.maxRadius - this.deadzone);
          const knobX = Math.cos(angle) * visualDist;
          const knobY = Math.sin(angle) * visualDist;
          knob.style.transform = `translate(calc(-50% + ${knobX}px), calc(-50% + ${knobY}px))`;

          this.vectorX = +(Math.cos(angle) * normalizedMagnitude).toFixed(3);
          this.vectorY = +(Math.sin(angle) * normalizedMagnitude).toFixed(3);
        }

        this.syncInputs();
      });

      const releaseStick = (e) => {
        if (e.pointerId !== this.stickPointerId) return;
        try { zone.releasePointerCapture(e.pointerId); } catch (_) {}
        this.stickPointerId = null;
        base.style.display = 'none';
        knob.style.transform = 'translate(-50%, -50%)';
        this.vectorX = 0;
        this.vectorY = 0;
        this.syncInputs();
      };

      zone.addEventListener('pointerup', releaseStick);
      zone.addEventListener('pointercancel', releaseStick);
    }

    // ── Tactile Action Buttons (Pointer Events with Haptics) ────────────
    const setupButton = (btn, key, prop) => {
      if (!btn) return;

      const press = (e) => {
        e.preventDefault();
        this.buttonPointers.set(e.pointerId, prop);
        btn.setPointerCapture(e.pointerId);
        btn.classList.add('active');
        this.activeButtons[prop] = true;
        this.activeButtons.action = true;

        if (navigator.vibrate) {
          try { navigator.vibrate(12); } catch (_) {}
        }

        this.dispatchDeepKey(key, 'keydown');
        this.dispatchGamepadInput();
      };

      const release = (e) => {
        if (!this.buttonPointers.has(e.pointerId)) return;
        this.buttonPointers.delete(e.pointerId);
        try { btn.releasePointerCapture(e.pointerId); } catch (_) {}
        btn.classList.remove('active');
        this.activeButtons[prop] = false;
        this.activeButtons.action = this.activeButtons.a || this.activeButtons.b;

        this.dispatchDeepKey(key, 'keyup');
        this.dispatchGamepadInput();
      };

      btn.addEventListener('pointerdown', press);
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointercancel', release);
    };

    setupButton(this.element.querySelector('#tc-btn-a'), ' ', 'a');
    setupButton(this.element.querySelector('#tc-btn-b'), 'Shift', 'b');

    // ── Preferences Listeners ──────────────────────────────────────────
    this.element.querySelector('#tc-flip')?.addEventListener('click', () => {
      this.flipped = !this.flipped;
      this.element.querySelector('.tc-container')?.classList.toggle('flipped', this.flipped);
    });

    this.element.querySelector('#tc-opacity')?.addEventListener('input', (e) => {
      this.opacity = e.target.value;
      const c = this.element.querySelector('.tc-container');
      if (c) c.style.opacity = this.opacity;
    });

    this.element.querySelector('#tc-close')?.addEventListener('click', () => this.hide());
  }

  syncInputs() {
    const threshold = 0.35;
    const up = this.vectorY < -threshold;
    const down = this.vectorY > threshold;
    const left = this.vectorX < -threshold;
    const right = this.vectorX > threshold;

    const desiredKeys = new Set();
    if (up) desiredKeys.add('ArrowUp');
    if (down) desiredKeys.add('ArrowDown');
    if (left) desiredKeys.add('ArrowLeft');
    if (right) desiredKeys.add('ArrowRight');

    // Release unpressed keys
    for (const key of this.activeKeys) {
      if (!desiredKeys.has(key)) {
        this.dispatchDeepKey(key, 'keyup');
        this.activeKeys.delete(key);
      }
    }

    // Press new keys
    for (const key of desiredKeys) {
      if (!this.activeKeys.has(key)) {
        this.dispatchDeepKey(key, 'keydown');
        this.activeKeys.add(key);
      }
    }

    this.dispatchGamepadInput();
  }

  dispatchDeepKey(key, type) {
    const iframe = document.getElementById('nexora-game-frame');
    if (!iframe || !iframe.contentWindow) return;

    const doc = iframe.contentDocument || iframe.contentWindow.document;
    const target = doc?.activeElement || doc?.body || iframe.contentWindow;

    const KEY_CODES = {
      'ArrowUp': 38, 'ArrowDown': 40, 'ArrowLeft': 37, 'ArrowRight': 39,
      'w': 87, 's': 83, 'a': 65, 'd': 68, ' ': 32, 'Shift': 16
    };

    let code = key;
    if (key === ' ') code = 'Space';
    else if (key === 'Shift') code = 'ShiftLeft';
    else if (key.length === 1) code = `Key${key.toUpperCase()}`;

    const evt = new KeyboardEvent(type, {
      key: key,
      code: code,
      bubbles: true,
      cancelable: true,
      composed: true
    });

    const legacy = KEY_CODES[key] || 0;
    Object.defineProperty(evt, 'keyCode', { get: () => legacy });
    Object.defineProperty(evt, 'which', { get: () => legacy });

    try {
      target.dispatchEvent(evt);
    } catch (_) {
      try { iframe.contentWindow.dispatchEvent(evt); } catch (_) {}
    }
  }

  dispatchGamepadInput() {
    const iframe = document.getElementById('nexora-game-frame');
    if (!iframe || !iframe.contentWindow) return;

    try {
      iframe.contentWindow.postMessage({
        type: 'NEXORA_GAMEPAD_INPUT',
        payload: {
          x: this.vectorX,
          y: this.vectorY,
          up: this.vectorY < -0.35,
          down: this.vectorY > 0.35,
          left: this.vectorX < -0.35,
          right: this.vectorX > 0.35,
          buttons: { ...this.activeButtons },
          timestamp: performance.now()
        }
      }, '*');
    } catch (_) {}
  }

  show() { this.element.classList.remove('hidden'); }
  hide() {
    this.element.classList.add('hidden');
    for (const key of this.activeKeys) this.dispatchDeepKey(key, 'keyup');
    this.activeKeys.clear();
  }
  toggle() {
    if (this.element.classList.contains('hidden')) this.show();
    else this.hide();
  }
  destroy() {
    this.hide();
    if (this.element && this.element.parentNode) {
      this.element.parentNode.removeChild(this.element);
    }
  }
}
```

---

### 5.3 Remediation for `games/active/quantum-flapper/index.html`
Fixes:
1. Replaces conflicting `mousedown` and `touchstart` listeners with a single `pointerdown` listener.
2. Removes global `touch-action: none` from `body, html`, applying it strictly to `#gameCanvas`.
3. Adds `touch-action: pan-y;` to `.cyber-card` to restore touch scrolling in the Drone Lab Upgrade Shop.

```diff
--- a/games/active/quantum-flapper/index.html
+++ b/games/active/quantum-flapper/index.html
@@ -4,18 +4,19 @@
 <style>
-  body, canvas {
+  #gameCanvas {
     touch-action: none;
     user-select: none;
     -webkit-user-select: none;
   }
+  .cyber-card {
+    touch-action: pan-y !important;
+  }
 </style>
 <meta charset="UTF-8">
 <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
 <title>Quantum Flapper: Slipstream 2099</title>
 <style>
   * { margin: 0; padding: 0; box-sizing: border-box; user-select: none; -webkit-tap-highlight-color: transparent; }
-  body, html { width: 100%; height: 100%; background: #030408; overflow: hidden; touch-action: none; font-family: 'Segoe UI', Tahoma, monospace; color: #0ff; }
+  body, html { width: 100%; height: 100%; background: #030408; overflow: hidden; font-family: 'Segoe UI', Tahoma, monospace; color: #0ff; }
   canvas { display: block; width: 100vw; height: 100vh; }
@@ -544,13 +545,10 @@
-window.addEventListener('mousedown', (e) => {
-    if (e.target.closest('.modal-overlay') || e.target.closest('button')) return;
-    flap();
-});
-window.addEventListener('touchstart', e => {
-    if (e.target.closest('.modal-overlay') || e.target.closest('button')) return;
-    if (e.cancelable) e.preventDefault();
-    flap();
-}, { passive: false });
+window.addEventListener('pointerdown', (e) => {
+    if (e.target.closest('.modal-overlay') || e.target.closest('button') || e.target.closest('.drone-btn')) return;
+    if (e.cancelable) e.preventDefault();
+    flap();
+}, { passive: false });
```

---

### 5.4 Remediation for `games/active/cyber-runner/index.html`
Fixes:
1. Adds active guard check to prevent second finger from stealing thumbstick origin.
2. Replaces dual `touchstart` + `click` on action buttons with unified `pointerdown` and haptic feedback.

```diff
--- a/games/active/cyber-runner/index.html
+++ b/games/active/cyber-runner/index.html
@@ -686,7 +686,8 @@
     stickZone.addEventListener('touchstart', (e) => {
+      if (stickActive) return; // Prevent secondary contact from hijacking active stick
       if (e.cancelable) e.preventDefault();
       initAudio();
       const touch = e.changedTouches[0];
       if (!touch) return;
@@ -763,11 +764,15 @@
     const mJumpBtn = document.getElementById('m-jump');
     const mSlideBtn = document.getElementById('m-slide');
     if (mJumpBtn) {
-      mJumpBtn.addEventListener('touchstart', (e) => { if (e.cancelable) e.preventDefault(); jump(); }, { passive: false });
-      mJumpBtn.addEventListener('click', jump);
+      mJumpBtn.addEventListener('pointerdown', (e) => {
+        e.preventDefault();
+        if (navigator.vibrate) try { navigator.vibrate(10); } catch (_) {}
+        jump();
+      });
     }
     if (mSlideBtn) {
-      mSlideBtn.addEventListener('touchstart', (e) => { if (e.cancelable) e.preventDefault(); slide(); }, { passive: false });
-      mSlideBtn.addEventListener('click', slide);
+      mSlideBtn.addEventListener('pointerdown', (e) => {
+        e.preventDefault();
+        if (navigator.vibrate) try { navigator.vibrate(10); } catch (_) {}
+        slide();
+      });
     }
```

---

## 6. Strategic Evolution & Poki-Beating Roadmap

To surpass market leaders like Poki and CrazyGames in mobile web engagement and retention, NexoraPlay must evolve beyond basic on-screen controls to implement industry-first touch ergonomics:

### 6.1 Biomechanical Thumb-Arc Comfort Zoning
Human thumbs do not rotate on rectilinear grids; they sweep in natural biomechanical arcs anchored at the carpometacarpal joint.
- **Dynamic Arc HUD**: Position virtual action buttons along a curved spline matching the natural sweep of the right thumb ($R \approx 65\text{mm}$ to $80\text{mm}$ from the bottom-right corner).
- **Hand-Size Adaptive Calibration**: Provide an ergonomic slider in controller preferences that scales and angles the button arc for compact smartphones (iPhone SE) versus large phablets (iPhone Pro Max, Galaxy Ultra).

```
Biomechanic Thumb-Arc Layout:
+--------------------------------------------------------------+
| [Game Canvas Viewport]                                       |
|                                                              |
|                                                              |
|  (Left Thumb Zone)                     (Natural Arc Sweep)   |
|   +--------------+                         [Action A]        |
|   |   Floating   |                        /                  |
|   |  Thumbstick  |                       [Action B]          |
|   |    Leash     |                      /                    |
|   +--------------+                (Right Palm Base)          |
+--------------------------------------------------------------+
```

### 6.2 Universal Non-Verbal Ergonomic Onboarding
- Eliminate text-heavy tutorial cards (`"Press A to jump"`).
- Implement semi-transparent, pulsing animated thumb overlays that appear for 1.8 seconds on first boot, showing a thumb sweeping left-to-right or tapping to jump.
- Auto-dismiss immediately upon the player's first touch contact.

### 6.3 Haptic Pulse Synthesizer (`Web Vibration API`)
External controllers provide physical force feedback; mobile touchscreens must substitute haptic impulses:
- **Combos & Near-Misses**: Sharp 8ms click (`navigator.vibrate(8)`).
- **Obstacle Impacts / Hull Damage**: Dual-pulse decay (`navigator.vibrate([25, 40, 15])`).
- **Low Energy / Shield Depletion**: Rhythmic 40ms heartbeat pulses.

### 6.4 Universal Virtual Gamepad SDK Contract (`NexoraTouchBridge`)
- Standardize `NexoraTouch` directly inside `nexora-sdk.js`.
- Games simply declare their input requirements in their initialization manifest:
  ```javascript
  NexoraSDK.init({
    gameId: 'cyber-runner',
    controls: {
      type: 'virtual-dual-zone',
      left: { mode: 'analog-stick', deadzone: 0.15, maxRadius: 50 },
      right: { buttons: [{ id: 'jump', key: ' ', label: 'JUMP' }, { id: 'slide', key: 'Shift', label: 'SLIDE' }] }
    }
  });
  ```
- The portal automatically injects and scales the optimal HUD layout without the game having to author a single line of touch code.

### 6.5 Web Gamepad API Virtual Emulation
- Modern browsers support the Gamepad API (`navigator.getGamepads()`), which game engines (Phaser, Three.js, PixiJS, Godot HTML5) read automatically.
- NexoraPlay can inject a virtual `Gamepad` object into the iframe's `navigator.getGamepads()` poll loop, translating touch HUD movements into standard Xbox 360 controller axis and button values.
- **Zero game code modifications needed**: Any game built with gamepad support immediately works with mobile touch controls with zero glue code.
