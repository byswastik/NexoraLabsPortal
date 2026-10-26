# Domain 27: Unified Gamepad Navigation, DualSense Haptics & Mobile Multi-Touch Ergonomics — Comprehensive Technical & Architectural Critique

> **Standard Benchmark**: Poki.com Web Engine Specifications, W3C Gamepad API (W3C Working Draft / Living Standard), W3C Pointer Events Level 3, W3C Touch Events Community Group Specification, Apple WebKit Touch Interaction Guidelines, Google Chrome Input & Layout Latency Standards (INP / CWV), `GEMINI.md` Rules 1, 2, 4, 6, 7, 8, 9, 10, & 11.  
> **Target Subsystems**: `portal/pages/GamePlayer.js`, `portal/pages/Home.js`, `portal/main.js`, `portal/components/TouchController.js`, `portal/components/Sidebar.js`, `portal/components/Header.js`, `games/shared/nexora-sdk.js`, `games/shared/nexora-juice.js`, `games/shared/nexora-touch.js`, `games/active/void-ping/index.html`, `games/active/cyber-runner/index.html`, `games/active/neon-drift-3d/index.html`, `portal/styles/main.css`, and `scripts/headless-sandbox.js`.  
> **Status**: COMPREHENSIVE CRITIQUE & PRODUCTION REMEDIATION BLUEPRINT  
> **Author**: Principal Systems Architect, Browser Engine Specialist & Senior Game Feel / UX Critic  

---

## 1. Executive Summary & Assessment Scorecard

### 1.1 Executive Overview

In the modern web gaming ecosystem, user input represents the primary nervous system of the entire platform experience. A platform can feature cutting-edge WebGL renderers, sub-150ms boot times, and rich procedural audio, but if a player experiences dropped button presses during simultaneous touch gestures, erratic thumbstick drift, complete physical silence upon screen-shaking explosions, or an inability to browse games with a connected console controller, the perceived quality collapses into an amateur tier.

The current state of **Domain 27: Unified Gamepad Navigation, DualSense Haptics & Mobile Multi-Touch Ergonomics** across NexoraPlay suffers from profound architectural oversights, catastrophic multi-touch race conditions, severe frame-churn polling bugs, and total platform blind spots:

1. **Total Absence of Gamepad Navigation in the Portal Shell**:
   While `GamePlayer.js` contains a rudimentary gamepad polling routine for active games, `portal/main.js`, `portal/pages/Home.js`, `portal/components/Sidebar.js`, `portal/components/Header.js`, and all modal dialogs possess **ZERO gamepad listeners**. A user connecting an Xbox controller, PlayStation 5 DualSense, Nintendo Switch Pro Controller, or booting NexoraPlay on a Steam Deck, ASUS ROG Ally, Lenovo Legion Go, or a Smart TV browser (Samsung Tizen, LG webOS) is completely stranded. It is physically impossible to navigate game cards, change categories, access search, or launch a title without reaching for a physical mouse or keyboard. NexoraPlay forfeits the entire 10-foot television couch gaming and handheld console market—an enormous sector where Poki has also historically failed.

2. **Severe Polling Frame Churn & JSON Equality Disaster in `GamePlayer.js:1020-1030`**:
   The controller polling loop inside `GamePlayer.js` constructs a `commands` object that includes `timestamp: performance.now()` on every frame. It then attempts deduplication via `const cmdStr = JSON.stringify(commands); if (cmdStr !== this.lastGamepadCommands[idx])`. Because `performance.now()` mutates on every animation frame (e.g., advancing 16.6ms at 60Hz or 4.1ms at 240Hz), **`cmdStr` is never equal to the prior frame**. The host window floods the game iframe with high-frequency `NEXORA_GAMEPAD_INPUT` `postMessage` envelopes on every single tick even when the controller is completely stationary with zero button depressions. This saturates the browser IPC bridge, triggers continuous structured cloning overhead, churns V8 minor GC nursery pages, and drops frame pacing on low-spec hardware.

3. **Total Physical Inactivity: Zero Hardware Controller Haptics**:
   Neither `games/shared/nexora-sdk.js` nor the camera trauma shake suite in `games/shared/nexora-juice.js` invokes `gamepad.vibrationActuator.playEffect('dual-rumble', ...)` or mobile `navigator.vibrate()`. When a heavy collision, screen flash, or camera trauma shake occurs, the screen violently rattles with multi-harmonic camera shake, yet the physical controller remains completely dead in the player's hands.

4. **Fatal Multi-Touch Race Condition & Identifier Bleed in `TouchController.js:175-226`**:
   The on-screen action buttons in `TouchController.js` attempt to support multi-touch thumb rolling via `updateButtonHit()`. However, the method manipulates a single shared boolean state (`this.activeButtons.a` and `this.activeButtons.b`) without mapping pointer IDs to specific button targets. When a player holds Button A (e.g. accelerating or shooting) and places a second thumb on Button B (jumping), the second pointer's hit test evaluates `isOverA = false`, which **immediately overwrites `this.activeButtons.a = false` and synthesizes an immediate `keyup` event for Space**. Holding two buttons simultaneously is mathematically impossible; the touches cancel and toggle each other on every pixel of movement.

5. **Dynamic Leash Origin Drifting & Viewport Percentage Bleed**:
   The floating virtual joystick in `TouchController.js` implements a dynamic leash that slides `this.originX` and `this.originY` when the thumb exceeds `maxRadius = 50px`. However, the calculation does not clamp the origin to the joystick bounding box. Sustained dragging pushes the base hundreds of pixels across the viewport, bleeding into the game canvas. Simultaneously, `.tc-joystick-zone` in `portal/styles/main.css:5600` is defined with `width: 48vw; height: 52vh;`. When mounted inside `#player-viewport-frame` in desktop or letterboxed mode, viewport units break container encapsulation, causing invisible touch layers to hijack clicks on header menus, full-screen buttons, and category links.

6. **Cross-Origin Sandbox Crash via `dispatchDeepKey`**:
   When games run in isolated cross-origin or sandboxed iframes without `allow-same-origin`, `TouchController.js:324` attempts `iframe.contentWindow.dispatchEvent(evt)`. In standards-compliant browser engines (Blink/WebKit/Gecko), dispatching an event constructed in the parent origin into a cross-origin window throws a fatal `SecurityError` DOMException, breaking input completely.

---

### 1.2 Assessment Scorecard

| Evaluation Dimension | Score (1–10) | Poki.com Benchmark | Industry Gold Standard (Steam Deck / Console Web / W3C) | Core Forensic Rationale |
| :--- | :---: | :---: | :---: | :--- |
| **1. Architecture & Design** | **2.2 / 10** | 4.5 / 10 | 10.0 / 10 | Zero portal-level gamepad router; monolithic polling isolated inside `GamePlayer.js`; broken payload contract between `TouchController` (`buttons.a`) and SDK (`payload.btnA`). |
| **2. Reliability & Resilience** | **1.9 / 10** | 8.5 / 10 | 9.9 / 10 | `updateButtonHit` mutates global button booleans causing simultaneous touches to drop; `dispatchDeepKey` crashes on cross-origin frames with DOMException; dynamic leash drifts across screen. |
| **3. Performance & Frame Pacing** | **2.5 / 10** | 8.8 / 10 | 9.8 / 10 | Frame timestamp embedded before `JSON.stringify()` creates permanent inequality, blasting postMessage at 60–240Hz during zero input, churning GC nursery memory. |
| **4. Security & Isolation** | **4.0 / 10** | 9.2 / 10 | 9.8 / 10 | Unchecked deep-tree event injection across frames; missing Origin validation on parent gamepad messages; global `window.addEventListener('touchstart')` monkey-patching in `nexora-touch.js`. |
| **5. Game Feel & Ergonomics (UX)** | **2.1 / 10** | 7.2 / 10 | 9.9 / 10 | Zero controller haptics (`vibrationActuator` is 100% missing from entire codebase); screen trauma shake produces zero physical rumble; 0 safe-area insets trigger mobile OS back gestures. |
| **OVERALL COMPOSITE SCORE** | **2.54 / 10** | **7.64 / 10** | **9.88 / 10** | **CRITICAL ARCHITECTURAL REBUILD REQUIRED.** Severe input drop risks, couch gaming lockout, and broken multi-touch mechanics. |

---

## 2. In-Depth Architectural & Forensic Analysis

### 2.1 The 10-Foot Couch & Handheld Console Gap

The browser gaming industry is undergoing a massive hardware transition. Handheld PC consoles (Steam Deck, ASUS ROG Ally, Lenovo Legion Go), Chromium-based Smart TVs (Samsung Tizen, LG webOS), and living room mini-PCs hooked up to 4K displays represent the fastest-growing surface for instant-play gaming. Players interact with these devices using standard Bluetooth/USB gamepads:
- **Microsoft Xbox Wireless Controller** (Standard XInput / W3C `standard` mapping)
- **Sony PlayStation 5 DualSense / DualShock 4** (DirectInput / WebHID / Bluetooth standard mapping)
- **Nintendo Switch Pro Controller** (Standard HID mapping)
- **Steam Deck Integrated Controller** (Emulating standard Xbox controller in desktop/gaming mode)

#### Poki's Failure vs. NexoraPlay's Opportunity
Poki.com has virtually zero gamepad support across its discovery shell. If a user loads Poki on a Steam Deck or a TV browser, the user is confronted with a wall of cards that cannot be focused or activated without using a trackpad or mouse cursor. 

NexoraPlay currently replicates this exact failure:
- `portal/main.js` registers event listeners for routing, storage synchronization, mouse hover, and keyboard shortcuts (`Ctrl+K` for command palette in line 713). It has **zero gamepad connection listeners** (`gamepadconnected`, `gamepaddisconnected`) and **zero RAF gamepad polling**.
- `portal/pages/Home.js` renders a hero carousel, filter tags, and a dynamic masonry grid of `GameCard` components. None of these elements have spatial navigation attributes, tabindex coordination, or gamepad directional event handlers.
- When a gamepad is connected, the browser sends no synthetic keyboard events to the DOM. Unless an application explicitly polls `navigator.getGamepads()`, the controller is an inert plastic brick.
- Consequently, NexoraPlay is completely unusable on any device without a touch screen or pointing device.

```mermaid
flowchart TD
    subgraph Current ["Current Broken Architecture (Lockout)"]
        G1[User Connects Gamepad] --> G2[Browser Fires gamepadconnected]
        G2 --> G3{Is User in GamePlayer?}
        G3 -- NO (Home/Sidebar/Search) --> G4[ZERO Gamepad Listeners in portal/main.js]
        G4 --> G5[Controller is Completely Dead]
        G4 --> G6[Player Cannot Browse Cards, Switch Tabs, or Launch Game]
        G3 -- YES (Active Game) --> G7[GamePlayer.js:987 pollGamepad Loop]
        G7 --> G8[postMessage Spammed 60Hz via JSON.stringify Frame Churn]
    end

    subgraph GoldStandard ["Architectural Gold Standard (10-Foot Console Experience)"]
        S1[Gamepad Input Detected] --> S2[Global Shell Gamepad Router]
        S2 --> S3{Active View State}
        S3 -- Portal Shell (Home/Modal) --> S4[Spatial Navigation Engine]
        S4 --> S5[D-Pad/Stick: 2D Nearest-Neighbor Focus Shift]
        S4 --> S6[Button A: Activate Focused Card / Button]
        S4 --> S7[Button B: Close Modal / Navigate Back]
        S4 --> S8[Bumpers LB/RB: Cycle Categories & Tabs]
        S4 --> S9[Triggers LT/RT: Smooth Inertial Page Scroll]
        S3 -- Game Player View --> S10[Pass-Through Controller to Game Iframe]
        S10 --> S11[Clean State Deduplication: No Timestamp in JSON Hash]
        S10 --> S12[Full Axis/Trigger Passthrough: L2/R2 Analog + Right Stick]
    end
```

---

### 2.2 The Frame-Churn & Polling Lifecycle in `GamePlayer.js`

In `portal/pages/GamePlayer.js`, hardware controller handling is encapsulated within `initGamepadSupport()` (lines 983–1063). Forensic inspection of this implementation reveals catastrophic design flaws:

```javascript
// File: portal/pages/GamePlayer.js (lines 987-1031)
const pollGamepad = () => {
  if (!this.iframeElement || !this.iframeElement.contentWindow) return;
  const rawGamepads = navigator.getGamepads ? navigator.getGamepads() : [];
  const connectedGamepads = [...rawGamepads].filter(Boolean);

  if (connectedGamepads.length > 0 && !document.hidden) {
    connectedGamepads.forEach((gp, idx) => {
      if (idx > 1) return;

      const axes = gp.axes || [];
      const buttons = gp.buttons || [];
      const deadzone = 0.18;

      const ax0 = Math.abs(axes[0] || 0) > deadzone ? axes[0] : 0;
      const ax1 = Math.abs(axes[1] || 0) > deadzone ? axes[1] : 0;

      const commands = {
        playerIndex: idx,
        x: +ax0.toFixed(3),
        y: +ax1.toFixed(3),
        up: ax1 < -deadzone || !!buttons[12]?.pressed,
        down: ax1 > deadzone || !!buttons[13]?.pressed,
        left: ax0 < -deadzone || !!buttons[14]?.pressed,
        right: ax0 > deadzone || !!buttons[15]?.pressed,
        btnA: !!buttons[0]?.pressed,
        btnB: !!buttons[1]?.pressed,
        btnX: !!buttons[2]?.pressed,
        btnY: !!buttons[3]?.pressed,
        actionA: !!buttons[0]?.pressed,
        actionB: !!buttons[1]?.pressed,
        action: !!buttons[0]?.pressed || !!buttons[1]?.pressed,
        pause: !!buttons[9]?.pressed,
        timestamp: (typeof performance !== 'undefined' ? performance.now() : Date.now()) // <-- ROOT CAUSE BUG
      };

      const cmdStr = JSON.stringify(commands);
      if (cmdStr !== this.lastGamepadCommands[idx]) {
        this.iframeElement.contentWindow.postMessage({
          type: 'NEXORA_GAMEPAD_INPUT',
          payload: commands
        }, '*');
        this.lastGamepadCommands[idx] = cmdStr;
      }
    });
  }
  // ...
```

#### Detailed Breakdown of Defects in `pollGamepad`:
1. **The Timestamp Frame-Churn Trap**:
   In line 1020, `commands.timestamp` is assigned `performance.now()`. In lines 1023–1024, `JSON.stringify(commands)` is calculated and compared against `this.lastGamepadCommands[idx]`. Because `performance.now()` returns a high-resolution floating-point timestamp that advances with every RAF invocation, **`cmdStr` is mathematically guaranteed to be distinct on every execution**. The condition `if (cmdStr !== this.lastGamepadCommands[idx])` is permanently `true`.
   - **Impact**: `postMessage` is dispatched 60 times per second on standard displays, 120 times per second on iPad Pro / 120Hz gaming phones, and 240 times per second on esports monitors, even if the controller is sitting completely untouched on a desk.
   - **Engine Overhead**: Every `postMessage` requires the browser's structured clone algorithm (`HTML structured serialize/deserialize`) across window boundaries, causing constant heap allocations, task queue congestion, and frame stuttering.

2. **Unstable Gamepad Index Remapping on Disconnect**:
   In line 990, `const connectedGamepads = [...rawGamepads].filter(Boolean);` compacts the array.
   The W3C Gamepad API dictates that `navigator.getGamepads()` returns an array where each index corresponds to a hardware slot. If Player 0 disconnects or turns off their wireless controller while Player 1 remains connected in slot 1:
   - `rawGamepads` becomes `[null, Gamepad1]`.
   - `connectedGamepads` filters this to `[Gamepad1]`.
   - In line 993, `connectedGamepads.forEach((gp, idx))` assigns `idx = 0` to `Gamepad1`!
   - `commands.playerIndex` becomes `0`, instantly remapping Player 2's controller to Player 1 during an active multiplayer session (`void-ping`, `neon-drift-3d`).

3. **Omission of Secondary Thumbsticks and Analog Triggers**:
   The W3C standard gamepad layout defines 17 buttons and 4 axes:
   - `axes[0]`, `axes[1]`: Left Thumbstick X, Y
   - `axes[2]`, `axes[3]`: Right Thumbstick X, Y (Essential for twin-stick shooters, camera look, turret aiming)
   - `buttons[6]`: Left Trigger (L2 / LT) — has analog `.value` (0.0 to 1.0)
   - `buttons[7]`: Right Trigger (R2 / RT) — has analog `.value` (0.0 to 1.0) (Essential for progressive acceleration/braking in `neon-drift-3d`)
   - `buttons[4]`, `buttons[5]`: Left Bumper (L1), Right Bumper (R1)
   - `buttons[10]`, `buttons[11]`: Left Stick Click (L3), Right Stick Click (R3)
   In `GamePlayer.js:997-1019`, axes 2 and 3 are ignored completely. Triggers 6 and 7 are ignored completely. Bumpers 4 and 5 are ignored completely. Any game requiring twin-stick controls or analog throttle control receives zero data.

---

### 2.3 Total Absence of Hardware Controller Haptics

Modern gaming controllers incorporate sophisticated tactile feedback hardware:
- **Sony DualSense (PS5)**: Dual voice coil linear resonant actuators (LRAs) capable of granular texture rendering, high-bandwidth frequency reproduction, and resistance effects.
- **Xbox Wireless Controller**: Dual asymmetric eccentric rotating mass (ERM) rumble motors in the grips, plus individual impulse rumble motors in the triggers.
- **Nintendo Switch Pro Controller**: Linear resonant HD Rumble actuators.
- **Mobile Devices (iOS / Android)**: Taptic Engine / haptic linear resonant actuators accessible via `navigator.vibrate()`.

#### The Complete Void in NexoraPlay
An audit across the entire NexoraPlay codebase reveals:
- Occurrences of `vibrationActuator`: **0**
- Occurrences of `playEffect`: **0**
- Occurrences of `pulse`: **0**
- Occurrences of `navigator.vibrate`: **Only 4 occurrences** in the entire platform (two 12ms ticks in `TouchController.js:192, 199` on button press, and two 10ms ticks in `cyber-runner/index.html:844, 852`).
- Integration between `nexora-juice.js` trauma shake and controller rumble: **0**

In `games/shared/nexora-juice.js:505-550`, `addTrauma(amount, dirX, dirY)` calculates multi-octave continuous harmonic camera shake:
$$\text{shakeOffset} = \text{harmX} \times \text{maxShakeOffset} \times \text{trauma}^2$$
$$\text{shakeAngle} = \text{harmRot} \times \text{maxShakeAngle} \times \text{trauma}^2$$
The visual camera violently convulses, zooms in via overscan compensation, and twists. Yet physically, the player holding a DualSense or Xbox controller feels absolutely nothing. The sensory illusion is shattered.

Under the W3C Gamepad Haptics Extension (`GamepadHapticsActuator`), modern browsers (Chromium 68+, Edge 79+, Firefox 125+, Safari 16.4+) fully support:
```javascript
gamepad.vibrationActuator.playEffect('dual-rumble', {
  startDelay: 0,
  duration: 200,
  weakMagnitude: 0.6,   // High-frequency motor (crisp buzz)
  strongMagnitude: 0.8  // Low-frequency motor (heavy thud)
});
```
By failing to route screen trauma into `vibrationActuator.playEffect` and `navigator.vibrate`, NexoraPlay forfeits an essential pillar of game feel.

---

### 2.4 Mobile Multi-Touch Conflicts & Identifier Bleed in `TouchController.js`

Virtual on-screen touch controls on smartphones and tablets must cleanly isolate multiple simultaneous touch contacts:
1. **Left Thumb**: Continually steers on a floating or fixed analog thumbstick.
2. **Right Thumb**: Rapidly taps, slides, or rolls across action buttons (e.g. holding accelerate while tapping nitro, or holding run while tapping jump).

#### The Fatal Race Condition in `TouchController.js`
In `portal/components/TouchController.js:175-226`, the implementation attempts to support sliding across buttons:

```javascript
// File: portal/components/TouchController.js (lines 175-204)
const updateButtonHit = (pointerId, clientX, clientY, isDown) => {
  const hitTest = (btn) => {
    if (!btn) return false;
    const r = btn.getBoundingClientRect();
    return clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom;
  };

  const isOverA = hitTest(btnA) && isDown;
  const isOverB = hitTest(btnB) && isDown;

  const prevA = this.activeButtons.a;
  const prevB = this.activeButtons.b;

  if (isOverA !== prevA) {
    this.activeButtons.a = isOverA;
    if (btnA) btnA.classList.toggle('active', isOverA);
    this.dispatchDeepKey(' ', isOverA ? 'keydown' : 'keyup');
    if (isOverA && navigator.vibrate) try { navigator.vibrate(12); } catch (_) {}
  }

  if (isOverB !== prevB) {
    this.activeButtons.b = isOverB;
    if (btnB) btnB.classList.toggle('active', isOverB);
    this.dispatchDeepKey('Shift', isOverB ? 'keydown' : 'keyup');
    if (isOverB && navigator.vibrate) try { navigator.vibrate(12); } catch (_) {}
  }

  this.activeButtons.action = this.activeButtons.a || this.activeButtons.b;
  this.dispatchGamepadInput();
};
```

#### Step-by-Step Failure Execution Trace:
1. **Finger 1 (Right Thumb) touches Button A** (`pointerId = 1`, `clientX = 350`, `clientY = 600`):
   - `hitTest(btnA)` returns `true`. `hitTest(btnB)` returns `false`.
   - `isOverA = true`, `isOverB = false`.
   - `this.activeButtons.a` flips from `false` to `true`.
   - `dispatchDeepKey(' ', 'keydown')` is called. Character charges weapon or accelerates.
2. **Finger 2 (Second finger or rolled thumb) touches Button B** (`pointerId = 2`, `clientX = 300`, `clientY = 550`):
   - `pointerdown` fires on `.tc-actions` with `pointerId = 2`.
   - `updateButtonHit(2, 300, 550, true)` executes.
   - For `pointerId = 2`, `hitTest(btnA)` is `false` (it is over Button B, not Button A). `hitTest(btnB)` is `true`.
   - `isOverA = false`, `isOverB = true`.
   - Look at line 188: `if (isOverA !== prevA)`. Here `prevA` was `true` (from Finger 1)!
   - Because `false !== true`, **`this.activeButtons.a` is flipped to `false`**!
   - Line 191 executes: `this.dispatchDeepKey(' ', 'keyup')`!
   - **Catastrophe**: Button A is immediately released and cancelled, even though Finger 1 is still pressed down on Button A!
3. **Finger 1 moves by 1 pixel** (natural micro-tremor of the human finger):
   - `pointermove` fires for `pointerId = 1`.
   - `updateButtonHit(1, 350, 600, true)` executes.
   - For `pointerId = 1`, `hitTest(btnB)` is `false`.
   - `prevB` was `true` (from Finger 2).
   - **`this.activeButtons.b` is flipped to `false` and dispatches `keyup` for Shift**!
   - Now Button B is cancelled!
4. **Result**: Both buttons rapidly cancel and thrash each other at 60Hz. Simultaneous actions (jump + shoot, gas + nitro, run + jump) are completely broken on mobile.

```mermaid
sequenceDiagram
    autonumber
    actor Player as Mobile Player
    participant Zone as .tc-actions Zone
    participant TC as TouchController
    participant Frame as Game Iframe (Game Loop)

    Player->>Zone: Finger 1 Touches Button A (pointerId=1)
    Zone->>TC: pointerdown(pointerId=1, clientX_A, clientY_A)
    TC->>TC: hitTest: isOverA=true, isOverB=false
    TC->>Frame: dispatchDeepKey(' ', 'keydown') [Action A Pressed]
    Note over Frame: Character Accelerates / Attacks

    Player->>Zone: Finger 2 Touches Button B (pointerId=2, simultaneous)
    Zone->>TC: pointerdown(pointerId=2, clientX_B, clientY_B)
    TC->>TC: hitTest: isOverA=false (Finger 2 not over A!), isOverB=true
    Note over TC: FLIPS activeButtons.a from TRUE to FALSE!
    TC->>Frame: dispatchDeepKey(' ', 'keyup') [Action A CANCELLED!]
    TC->>Frame: dispatchDeepKey('Shift', 'keydown') [Action B Pressed]
    Note over Frame: Action A DROPPED while still physically held!

    Player->>Zone: Finger 1 Micro-moves 1px (pointerId=1)
    Zone->>TC: pointermove(pointerId=1, clientX_A+1, clientY_A)
    TC->>TC: hitTest: isOverA=true, isOverB=false (Finger 1 not over B!)
    Note over TC: FLIPS activeButtons.b from TRUE to FALSE!
    TC->>Frame: dispatchDeepKey('Shift', 'keyup') [Action B CANCELLED!]
    Note over Frame: Both actions stutter and kill each other!
```

---

### 2.5 Incompatible Gamepad Message Payload Schema

In `TouchController.js:347-364`, the touch HUD attempts to emit a `NEXORA_GAMEPAD_INPUT` message to the game iframe:

```javascript
// File: portal/components/TouchController.js (lines 347-364)
const payload = {
  x: this.vectorX,
  y: this.vectorY,
  up: this.vectorY < -0.35,
  down: this.vectorY > 0.35,
  left: this.vectorX < -0.35,
  right: this.vectorX > 0.35,
  buttons: { ...this.activeButtons }, // <-- NESTED OBJECT
  timestamp: (typeof performance !== 'undefined' ? performance.now() : Date.now())
};

try {
  iframe.contentWindow.postMessage({
    type: 'NEXORA_GAMEPAD_INPUT',
    payload: payload
  }, '*');
} catch (_) {}
```

Now examine how `games/shared/nexora-sdk.js` unpacks this message:

```javascript
// File: games/shared/nexora-sdk.js (lines 2578-2593)
this.gamepadStates[playerIndex] = {
  up: !!gp.up,
  down: !!gp.down,
  left: !!gp.left,
  right: !!gp.right,
  action: !!gp.action || !!gp.btnA || !!gp.actionA,
  actionA: !!gp.actionA || !!gp.btnA || !!gp.action,
  actionB: !!gp.actionB || !!gp.btnB,
  btnA: !!gp.btnA || !!gp.actionA || !!gp.action,
  btnB: !!gp.btnB || !!gp.actionB,
  btnX: !!gp.btnX,
  btnY: !!gp.btnY,
  x: typeof gp.x === 'number' ? gp.x : 0,
  y: typeof gp.y === 'number' ? gp.y : 0,
  pause: !!gp.pause
};
```

Notice that `nexora-sdk.js` **never accesses `gp.buttons`**. It strictly expects top-level properties: `gp.action`, `gp.btnA`, `gp.actionA`, `gp.btnB`, `gp.actionB`.
In `TouchController.js`, `payload.action` is `undefined`! `payload.btnA` is `undefined`! `payload.btnB` is `undefined`!
The buttons are nested inside `payload.buttons`.
Consequently:
- `gamepadStates[0].action` is evaluated as `!!undefined || !!undefined || !!undefined` $\rightarrow$ `false`!
- `gamepadStates[0].btnA` is evaluated as `false`!
- `gamepadStates[0].btnB` is evaluated as `false`!

In active catalog games that listen directly to `NEXORA_GAMEPAD_INPUT`:
- `cyber-runner/index.html:862`: `if ((pad.up || pad.action) && !lastPadUp) jump();` $\rightarrow$ `pad.action` is `undefined`, jump never triggers!
- `neon-drift-3d/index.html:879`: `if (pad.action) keys.nitro = 1; else keys.nitro = 0;` $\rightarrow$ `pad.action` is `undefined`, nitro never triggers!

The only reason touches work in same-origin testing is that `TouchController.js` also executes `dispatchDeepKey()`. But in any sandboxed or cross-origin deployment, `dispatchDeepKey` throws a security error, and the fallback `postMessage` is dead on arrival.

---

### 2.6 Dynamic Thumbstick Leash Drifting & Viewport Bleed

In `portal/components/TouchController.js:125-133`:

```javascript
// Dynamic Leash: Slide origin if dragged past maxRadius
if (dist > this.maxRadius) {
  const excess = dist - this.maxRadius;
  this.originX += Math.cos(angle) * excess;
  this.originY += Math.sin(angle) * excess;
  const rect = this.zoneRect || zone.getBoundingClientRect();
  base.style.left = `${this.originX - rect.left}px`;
  base.style.top = `${this.originY - rect.top}px`;
}
```

When a player drags their thumb firmly toward the right to steer right in `neon-drift-3d` or move right in `cyber-runner`:
- `dist` exceeds `maxRadius = 50px`.
- `this.originX` is continuously shifted to the right by `Math.cos(angle) * excess`.
- **There is zero clamping to `this.zoneRect`!**
- If the player drags their thumb across 200 pixels, the joystick base anchor drifts 150 pixels into the middle of the game canvas or over the right-side action buttons.
- When the player tries to steer left from that new position, the joystick origin is now sitting in the center of the screen, requiring the player to stretch their thumb across the entire display to reverse direction.

Furthermore, in `portal/styles/main.css:5600-5601`:
```css
.tc-joystick-zone {
  position: absolute;
  bottom: 0;
  left: 0;
  width: 48vw;
  height: 52vh;
  /* ... */
}
```
When mounted inside `#player-viewport-frame` (which is constrained to a 16:9 box centered in desktop theater mode or widescreen desktop viewports):
- `width: 48vw` and `height: 52vh` calculate against the **browser window**, not the parent container.
- If the browser window is 1920x1080 and the game frame is centered at 960x540, `48vw` is 921px wide and `52vh` is 561px tall.
- The invisible touch zone bleeds outside the game frame, intercepting mouse clicks and taps aimed at the portal header, theater mode button, and sidebar.

---

### 2.7 Cross-Origin DOMException Crash in `dispatchDeepKey`

In `portal/components/TouchController.js:284-334`:

```javascript
dispatchDeepKey(key, type) {
  const iframe = document.getElementById('nexora-game-frame');
  if (!iframe || !iframe.contentWindow) return;

  let target = null;
  let targetDoc = null;
  try {
    targetDoc = iframe.contentDocument || iframe.contentWindow.document;
    if (targetDoc) {
      target = targetDoc.activeElement || targetDoc.body || targetDoc.documentElement;
    }
  } catch (_) {}
  // ...
  try {
    const evt = new KeyboardEvent(type, { /* ... */ });
    // ...
    if (target) {
      target.dispatchEvent(evt);
    } else {
      iframe.contentWindow.dispatchEvent(evt); // <-- FATAL DOMException
    }
  } catch (_) {
    try {
      const fallbackEvt = new KeyboardEvent(type, { key, code, bubbles: true, cancelable: true });
      iframe.contentWindow.dispatchEvent(fallbackEvt); // <-- FATAL DOMException
    } catch (_) {}
  }
}
```

Under W3C Cross-Origin Security policies, when an iframe is hosted on a separate origin (or has sandbox attributes without `allow-same-origin`):
1. `iframe.contentDocument` throws `DOMException: Blocked a frame with origin "..." from accessing a cross-origin frame.`
2. The catch block catches this and leaves `target = null`.
3. The execution reaches `else { iframe.contentWindow.dispatchEvent(evt); }`.
4. In Blink, WebKit, and Gecko, `contentWindow.dispatchEvent` **also throws a cross-origin DOMException** because `dispatchEvent` cannot accept an `Event` object created in a different Window execution realm.
5. In the fallback catch block, it constructs another event in the parent realm and calls `iframe.contentWindow.dispatchEvent(fallbackEvt)` again, which throws another `DOMException`!
6. Synthetic keyboard dispatch is completely broken on cross-origin frames.

---

### 2.8 Headless Test Sandbox Blindness

Inspection of `scripts/headless-sandbox.js:294-298` reveals that the automated QA harness is completely blind to Gamepad API, touch multi-touch, and haptic mechanics:
```javascript
// File: scripts/headless-sandbox.js (lines 294-298)
navigator: {
  userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko)',
  maxTouchPoints: 5,
  platform: 'Win32'
},
```
- `navigator.getGamepads` is `undefined`.
- `gamepadconnected` and `gamepaddisconnected` event dispatchers do not exist.
- `vibrationActuator` is not mocked.
- `navigator.vibrate` is not mocked.
- `Touch` and `TouchEvent` constructors with multi-finger `changedTouches` lists are not supported.

Consequently, tests like `test-codebase.js` and `test-game-feel.js` pass with green checkmarks while 100% of the gamepad routing, controller haptics, and multi-touch isolation defects remain undetected in production, directly violating `GEMINI.md` Rule 2.

---

## 3. Granular Defects, Code Smells & Failure Modes

### Defect Register

| ID | Severity | File | Line Range | Title & Subsystem |
| :--- | :---: | :--- | :--- | :--- |
| **DEF-27-01** | **P0** | `portal/main.js`, `portal/pages/Home.js` | `main.js:713`, `Home.js:1-100` | Complete Absence of Gamepad Spatial Navigation in Portal Shell |
| **DEF-27-02** | **P0** | `portal/components/TouchController.js` | Lines 175–226 | Multi-Touch Button Race Condition & State Bleed in `updateButtonHit` |
| **DEF-27-03** | **P0** | `portal/components/TouchController.js` | Lines 347–364 | Incompatible Gamepad Message Payload Schema Drops Action Inputs |
| **DEF-27-04** | **P0** | `portal/components/TouchController.js` | Lines 284–334 | Cross-Origin `dispatchDeepKey` Security DOMException Crash |
| **DEF-27-05** | **P1** | `portal/pages/GamePlayer.js` | Lines 1020–1030 | Continuous Frame-Churn & PostMessage Saturation via Frame Timestamp in JSON Hash |
| **DEF-27-06** | **P1** | `games/shared/nexora-sdk.js`, `nexora-juice.js` | `sdk.js:2566`, `juice.js:505` | Total Absence of Hardware Gamepad Controller Haptics in SDK & Juice Engine |
| **DEF-27-07** | **P1** | `portal/components/TouchController.js` | Lines 125–133 | Dynamic Leash Thumbstick Origin Drifting Across Viewport |
| **DEF-27-08** | **P1** | `portal/styles/main.css` | Lines 5600–5601 | Viewport Percentage CSS Bleed in Game Container (`48vw`, `52vh`) |
| **DEF-27-09** | **P1** | `portal/pages/GamePlayer.js` | Lines 990–995 | Unstable Gamepad Disconnect Re-Indexing Mutates Player 2 to Player 1 |
| **DEF-27-10** | **P2** | `portal/pages/GamePlayer.js` | Lines 997–1019 | Missing Analog Triggers and Secondary Stick Axes |
| **DEF-27-11** | **P2** | `games/shared/nexora-touch.js` | Lines 168–172 | Global `window` Touch Hijacking & Non-Passive Listener Overhead |
| **DEF-27-12** | **P2** | `portal/styles/main.css` | Lines 5596–5609 | Absence of Safe-Area Insets & Edge Gesture Navigation Conflicts |
| **DEF-27-13** | **P2** | `scripts/headless-sandbox.js` | Lines 294–298 | Headless Test Harness Mock Blindness for Gamepads and Haptics |

---

### DEF-27-01: Complete Absence of Gamepad Spatial Navigation in Portal Shell
- **Severity**: **P0** (Platform Accessibility & Hardware Parity Blocker)
- **File**: `portal/main.js`, `portal/pages/Home.js`, `portal/components/Sidebar.js`
- **Line Range**: `portal/main.js:713`, `portal/pages/Home.js:1-100`
- **Root Cause**: `portal/main.js` contains no polling loop or event listener for gamepad hardware. Gamepad interaction is isolated strictly within `GamePlayer.js`, which only mounts after a game has already been launched.
- **Concrete Impact**: Players on Steam Deck, Android TV, Smart TVs, and living room console setups cannot browse or launch games with a controller. The entire 10-foot couch market is locked out.
- **Failing Scenario**: Connect an Xbox controller to a PC. Launch NexoraPlay in Chrome at `http://localhost:5173/`. Press the D-Pad, Left Stick, Button A, Button B. Absolutely nothing moves or responds. The user is forced to reach for a mouse.

---

### DEF-27-02: Multi-Touch Button Race Condition & Identifier Bleed in `updateButtonHit`
- **Severity**: **P0** (Core Gameplay Control Blocker)
- **File**: `portal/components/TouchController.js`
- **Line Range**: Lines 175–226
- **Root Cause**: `updateButtonHit` mutates shared boolean states `this.activeButtons.a` and `this.activeButtons.b` without associating which pointer ID triggered the button press. Every pointer event evaluates coordinates against both buttons, overwriting the state of the other pointer's button to `false`.
- **Concrete Impact**: When a mobile player holds Button A and taps Button B, Button A is immediately released. Simultaneous dual-button gameplay (gas + brake, jump + shoot) is impossible.
- **Failing Scenario**: In `neon-drift-3d`, press Button A (Gas). While holding A, tap Button B (Nitro). As soon as Finger 2 touches the screen, `updateButtonHit` checks Finger 2's position, sees it is not over Button A, sets `this.activeButtons.a = false`, and issues a `keyup` for Space. Gas is cut off.

---

### DEF-27-03: Incompatible Gamepad Message Payload Schema Drops Action Inputs
- **Severity**: **P0** (Cross-Frame Contract Breach)
- **File**: `portal/components/TouchController.js` vs `games/shared/nexora-sdk.js`
- **Line Range**: `TouchController.js:347-364`, `nexora-sdk.js:2578-2593`
- **Root Cause**: `TouchController.js` nests buttons inside `payload.buttons: { a, b, action }`. However, `nexora-sdk.js` and individual game bridges (`cyber-runner/index.html:862`, `neon-drift-3d/index.html:879`) check top-level properties: `gp.action`, `gp.btnA`, `gp.actionA`.
- **Concrete Impact**: In sandboxed iframes where synthetic keyboard events are blocked by browser security, all button presses sent via `postMessage` are completely ignored because the receiving SDK evaluates `gp.action` as `undefined`.
- **Failing Scenario**: Load `cyber-runner` inside a sandboxed iframe. Tap on-screen Button A (Jump). `TouchController` sends `payload.buttons.action = true`, but `payload.action` is `undefined`. `cyber-runner`'s gamepad listener checks `if (pad.up || pad.action)` which evaluates to `false`. The runner does not jump and crashes into an obstacle.

---

### DEF-27-04: Cross-Origin `dispatchDeepKey` Security DOMException Crash
- **Severity**: **P0** (Security Architecture Violation & Silent Failure)
- **File**: `portal/components/TouchController.js`
- **Line Range**: Lines 284–334
- **Root Cause**: When cross-origin restrictions prevent access to `iframe.contentDocument`, the code falls back to `iframe.contentWindow.dispatchEvent(evt)`. The W3C DOM Security model forbids dispatching an `Event` object created in Realm A into a cross-origin Realm B, throwing a `SecurityError` DOMException.
- **Concrete Impact**: On CDN-hosted games or sandboxed subdomains, touch controls crash silently inside the error handler with zero keystrokes delivered.
- **Failing Scenario**: Deploy NexoraPlay with games served from a separate asset domain (`cdn.nexoraplay.com`). Open any touch-based title. Tap any virtual button. The browser console throws `Uncaught DOMException: Blocked a frame with origin...`, and the game does not respond.

---

### DEF-27-05: Continuous Frame-Churn & PostMessage Saturation via Frame Timestamp in JSON Hash
- **Severity**: **P1** (Performance & Frame Pacing Degradation)
- **File**: `portal/pages/GamePlayer.js`
- **Line Range**: Lines 1020–1030
- **Root Cause**: `commands.timestamp = performance.now()` is assigned inside the polling loop before calculating `JSON.stringify(commands)`. Because `performance.now()` changes on every RAF tick, `cmdStr !== this.lastGamepadCommands[idx]` is permanently true.
- **Concrete Impact**: 60 to 240 `postMessage` envelopes are cloned and posted every second during complete controller idle, causing main-thread message congestion and continuous V8 nursery garbage collection.
- **Failing Scenario**: Connect a gamepad, open Chrome DevTools Performance panel, and start a game. Do not touch the controller. Observe continuous `postMessage` dispatch events and regular 16ms GC pauses purely from JSON serialization.

---

### DEF-27-06: Total Absence of Hardware Gamepad Controller Haptics in SDK & Juice Engine
- **Severity**: **P1** (Game Feel & Immersion Degradation)
- **File**: `games/shared/nexora-sdk.js`, `games/shared/nexora-juice.js`
- **Line Range**: `nexora-sdk.js:2566`, `nexora-juice.js:505-550`
- **Root Cause**: `vibrationActuator` is not referenced anywhere in the SDK or Juice suites. `addTrauma()` shakes the camera matrix but never calls `gamepad.vibrationActuator.playEffect('dual-rumble')` or mobile `navigator.vibrate()`.
- **Concrete Impact**: Controller players experience zero tactile feedback on crashes, explosions, or hits, making the game feel flat and disconnected.
- **Failing Scenario**: Connect a DualSense controller. Play `neon-drift-3d` and crash into a wall at maximum speed. Camera shakes violently on screen; the controller in the player's hands remains 100% inert.

---

### DEF-27-07: Dynamic Leash Thumbstick Origin Drifting Across Viewport
- **Severity**: **P1** (Touch Usability Degradation)
- **File**: `portal/components/TouchController.js`
- **Line Range**: Lines 125–133
- **Root Cause**: When dragging past `maxRadius`, `this.originX` and `this.originY` are pushed without bounding checks against `this.zoneRect`.
- **Concrete Impact**: Continuous steering causes the virtual joystick base to drift across the entire screen and onto action buttons.
- **Failing Scenario**: Hold thumb down on the joystick and drag right to make a wide turn. Drag across 200px. The joystick base moves 150px right into the middle of the game screen and stays there.

---

### DEF-27-08: Viewport Percentage CSS Bleed in Game Container
- **Severity**: **P1** (Layout & Click Hijacking)
- **File**: `portal/styles/main.css`
- **Line Range**: Lines 5600–5601
- **Root Cause**: `.tc-joystick-zone { width: 48vw; height: 52vh; }` uses viewport units `vw` and `vh` inside `#player-viewport-frame`.
- **Concrete Impact**: In desktop theater mode or centered 16:9 aspect ratios, the touch zone expands outside the container, blocking user clicks on portal UI buttons.
- **Failing Scenario**: On desktop (1920x1080), open a game in standard centered view. Try to click a control button just outside the game frame on the bottom-left. The click is swallowed by the invisible `48vw` touch zone.

---

### DEF-27-09: Unstable Gamepad Disconnect Re-Indexing Mutates Player 2 to Player 1
- **Severity**: **P1** (Multiplayer Integrity Violation)
- **File**: `portal/pages/GamePlayer.js`
- **Line Range**: Lines 990–995
- **Root Cause**: `connectedGamepads = [...rawGamepads].filter(Boolean)`. If Gamepad 0 disconnects while Gamepad 1 is connected, Gamepad 1 becomes index 0 in `connectedGamepads`.
- **Concrete Impact**: In 2-player local multiplayer games (`void-ping`), disconnecting Player 1's controller suddenly gives Player 2 control of Player 1's paddle.
- **Failing Scenario**: Start a 2P desk-mate match in `void-ping` with two gamepads. Unplug Gamepad 0. Gamepad 1 immediately controls Player 1 instead of Player 2.

---

### DEF-27-10: Missing Analog Triggers and Secondary Stick Axes
- **Severity**: **P2** (Input Fidelity Limitation)
- **File**: `portal/pages/GamePlayer.js`
- **Line Range**: Lines 997–1019
- **Root Cause**: Polling logic discards `axes[2]`, `axes[3]`, `buttons[6].value` (LT), and `buttons[7].value` (RT).
- **Concrete Impact**: Twin-stick shooters cannot aim with the right stick; racing games cannot provide gradual trigger acceleration.
- **Failing Scenario**: Connect a controller with analog triggers. In `neon-drift-3d`, squeeze RT halfway. The game registers zero throttle because triggers are not mapped.

---

### DEF-27-11: Global `window` Touch Hijacking & Non-Passive Listener Overhead
- **Severity**: **P2** (Browser Engine Best Practice Breach)
- **File**: `games/shared/nexora-touch.js`
- **Line Range**: Lines 168–172
- **Root Cause**: Registers non-passive touch listeners directly on `window` and invokes `e.preventDefault()`, violating `GEMINI.md` Rule 7.
- **Concrete Impact**: Intercepts scrolling on non-canvas elements, causing touch jank and scroll lockups across mobile browsers.
- **Failing Scenario**: Open a game using `nexora-touch.js` with an instructional overlay or modal. Attempt to scroll down the modal text. Scrolling is completely locked.

---

### DEF-27-12: Absence of Safe-Area Insets & Edge Gesture Navigation Conflicts
- **Severity**: **P2** (Mobile OS Usability Conflict)
- **File**: `portal/styles/main.css`
- **Line Range**: Lines 5596–5609
- **Root Cause**: Virtual controls are pinned directly to `bottom: 0` and `left: 0` without `env(safe-area-inset-*)`.
- **Concrete Impact**: Swiping on the joystick near the bottom or left edge triggers the iOS Home indicator or Android back navigation gesture.
- **Failing Scenario**: On an iPhone 14 running Safari, steer downward and left on the virtual thumbstick. The iOS gesture bar interprets the swipe as an app switch or navigation, dropping the player out of the game.

---

### DEF-27-13: Headless Test Harness Mock Blindness for Gamepads and Haptics
- **Severity**: **P2** (Testing Illusion Breach)
- **File**: `scripts/headless-sandbox.js`
- **Line Range**: Lines 294–298
- **Root Cause**: `navigator.getGamepads`, `vibrationActuator`, and `navigator.vibrate` are completely missing from `headless-sandbox.js`.
- **Concrete Impact**: Automated test suites cannot verify gamepad or haptic functionality, providing false confidence and violating `GEMINI.md` Rule 2.
- **Failing Scenario**: Run `npm test`. All tests pass 100%, yet gamepad navigation does not function in the portal shell and haptics do not vibrate in any browser.

---

## 4. The Better Approach: Architectural & Algorithmic Blueprint

### 4.1 Unified Spatial Gamepad Navigation Engine (`PortalGamepadNav`)

To beat Poki and capture the 10-foot couch, Smart TV, and Steam Deck handheld markets, NexoraPlay requires a unified, lightweight, shell-wide spatial gamepad navigation engine.

#### Algorithmic Principles:
1. **Conic Spatial Projection Raycasting**:
   When the player pushes a direction on the D-Pad or Left Stick ($\vec{d} \in \{(0,-1), (0,1), (-1,0), (1,0)\}$), the engine queries all visible, focusable nodes ($N = \{n_1, n_2, \dots, n_k\}$).
   For currently focused node $A$ and candidate node $B$, let $\vec{v} = \text{center}(B) - \text{center}(A)$.
   The directional weight score $S(A, B)$ is calculated using Euclidean distance penalized by angular deviation from $\vec{d}$:
   $$S(A, B) = \|\vec{v}\| \times \left(1 + \lambda \cdot (1 - \cos\theta)\right)$$
   where $\cos\theta = \frac{\vec{v} \cdot \vec{d}}{\|\vec{v}\| \cdot \|\vec{d}\|}$, $\theta \in [0, \pi/3]$ (60° acceptance cone), and $\lambda = 2.5$ (angular penalty constant).
   The candidate with the minimal $S(A, B)$ within the forward half-plane ($\vec{v} \cdot \vec{d} > 0$) receives focus.

2. **Console Button Mapping Contract**:
   - **D-Pad / Left Stick**: Spatial navigation between cards, pills, and sidebar links.
   - **Button A (Cross / South)**: Activate / Click focused element; launch game.
   - **Button B (Circle / East)**: Navigate Back / Close open modal / Exit search.
   - **Button X / Y**: Quick Favorite / Quick Open Search.
   - **Bumpers (LB / RB / L1 / R1)**: Cycle categories left / right.
   - **Triggers (LT / RT / L2 / R2)**: Smooth inertial page scroll up / down.
   - **Start / Menu**: Toggle Search / Command Palette.

```mermaid
classDiagram
    class PortalGamepadNav {
        -boolean isListening
        -number rafId
        -Element currentFocus
        -Object lastButtons
        -number lastNavTime
        -number navCooldownMs
        +init()
        +startPolling()
        +stopPolling()
        +poll()
        +navigate(direction)
        +findNearestNode(direction)
        +activateCurrent()
        +handleBack()
        +cycleCategory(offset)
        +scrollViewport(delta)
    }

    class SpatialNavigator {
        +getFocusableNodes()
        +calculateScore(nodeA, nodeB, dirVector)
        +setVisualFocus(element)
    }

    PortalGamepadNav --> SpatialNavigator
```

---

### 4.2 DualSense & Unified Controller Haptics Engine (`NexoraHaptics`)

Haptic feedback must be unified across gamepad actuators and mobile vibration motors, driven directly by game trauma and impact events.

#### Mathematical Envelope Model:
When `NexoraJuice.addTrauma(amount, dirX, dirY)` is invoked:
$$\text{trauma} = \min(1.0, \text{trauma} + \text{amount})$$
$$\text{rumblePower} = \text{trauma}^{1.8}$$
$$\text{durationMs} = \text{clamp}(80, 350, \text{round}(80 + \text{trauma} \times 270))$$
$$\text{strongMotor} = \text{clamp}(0.0, 1.0, \text{rumblePower} \times 1.1) \quad (\text{Low-frequency heavy rumble})$$
$$\text{weakMotor} = \text{clamp}(0.0, 1.0, \text{rumblePower} \times 0.7) \quad (\text{High-frequency crisp buzz})$$

#### Haptic Actuator Dispatch Pipeline:
1. **Gamepad Dual-Rumble Actuator**:
   Check if connected gamepad has `vibrationActuator`:
   ```javascript
   gamepad.vibrationActuator.playEffect('dual-rumble', {
     startDelay: 0,
     duration: durationMs,
     weakMagnitude: weakMotor,
     strongMagnitude: strongMotor
   });
   ```
2. **Mobile Taptic Engine / Android Vibrator**:
   If gamepad is not connected, fall back to mobile haptics:
   ```javascript
   if (navigator.vibrate) {
     navigator.vibrate(Math.min(150, Math.round(rumblePower * 120)));
   }
   ```
3. **UI Micro-Click Haptics**:
   Crisp 8ms impulse on virtual button down: `navigator.vibrate(8)`.

---

### 4.3 Rock-Solid Multi-Touch Virtual Controller Architecture

To eliminate touch identifier bleed and button race conditions in `TouchController.js`:

1. **Per-Pointer Map Architecture (`pointerToButtonMap`)**:
   Instead of storing shared booleans (`this.activeButtons.a = true/false`), maintain a bidirectionally consistent mapping:
   - `this.pointerButtonMap = new Map()`: Maps `pointerId` $\rightarrow$ `buttonKey` ('a' | 'b').
   - `this.buttonPointers = new Map()`: Maps `buttonKey` $\rightarrow$ `Set<pointerId>`.
   A button is considered active if and only if `this.buttonPointers.get(btn).size > 0`.
   When Pointer 2 touches Button B, it adds `2` to `buttonPointers.get('b')`. It has **zero effect on `buttonPointers.get('a')`**. Finger 1 continues holding Button A undisturbed.

2. **Clamped Dynamic Leash Mechanics**:
   The thumbstick origin is dynamically leashed to the current touch point, but **strictly clamped inside the joystick zone bounding box**:
   $$\text{originX}_{\text{new}} = \text{clamp}(\text{zone.left} + R_{\text{knob}}, \text{zone.right} - R_{\text{knob}}, \text{originX} + \Delta x)$$
   $$\text{originY}_{\text{new}} = \text{clamp}(\text{zone.top} + R_{\text{knob}}, \text{zone.bottom} - R_{\text{knob}}, \text{originY} + \Delta y)$$
   The joystick can never wander outside its zone or onto action buttons.

3. **Container-Relative Percentage Styling**:
   Replace `48vw` and `52vh` with container percentages:
   ```css
   .tc-joystick-zone {
     width: 45%;
     height: 55%;
     max-width: 260px;
     max-height: 260px;
     padding-bottom: max(16px, env(safe-area-inset-bottom));
     padding-left: max(16px, env(safe-area-inset-left));
   }
   ```

4. **Compliant Dual-Payload Schema**:
   Emit both top-level and nested structures so that all legacy, current, and future SDK consumers receive valid inputs:
   ```javascript
   const payload = {
     x: this.vectorX,
     y: this.vectorY,
     up: this.vectorY < -0.35,
     down: this.vectorY > 0.35,
     left: this.vectorX < -0.35,
     right: this.vectorX > 0.35,
     action: isDownA || isDownB,
     actionA: isDownA,
     actionB: isDownB,
     btnA: isDownA,
     btnB: isDownB,
     buttons: { a: isDownA, b: isDownB, action: isDownA || isDownB },
     timestamp: performance.now()
   };
   ```

---

## 5. Concrete, Drop-In Remediation / Code Diffs

### 5.1 Remediation 1: Production Spatial Gamepad Navigation Engine (`portal/components/GamepadNavigation.js`)

Create a brand-new, enterprise-grade spatial navigation manager for the portal shell.

```javascript
/**
 * File: portal/components/GamepadNavigation.js
 * Nexora Spatial Gamepad Navigation Engine
 * Provides 10-foot console & Steam Deck couch browsing for the NexoraPlay portal shell.
 */

export class GamepadNavigation {
  constructor(router) {
    this.router = router;
    this.isActive = false;
    this.rafId = null;
    this.currentFocusedElement = null;
    this.lastNavTime = 0;
    this.navCooldownMs = 180; // Input debounce for stick/D-Pad
    this.deadzone = 0.45;
    this.lastButtonState = {};
    
    this._onGamepadConnected = this._onGamepadConnected.bind(this);
    this._onGamepadDisconnected = this._onGamepadDisconnected.bind(this);
    this._tick = this._tick.bind(this);
  }

  init() {
    window.addEventListener('gamepadconnected', this._onGamepadConnected);
    window.addEventListener('gamepaddisconnected', this._onGamepadDisconnected);

    // Check if a gamepad is already plugged in
    const initialPads = navigator.getGamepads ? navigator.getGamepads() : [];
    if ([...initialPads].some(Boolean)) {
      this.start();
    }
  }

  _onGamepadConnected(e) {
    console.info(`[GamepadNav] Controller connected: ${e.gamepad.id}`);
    this.start();
  }

  _onGamepadDisconnected(e) {
    console.info(`[GamepadNav] Controller disconnected: ${e.gamepad.id}`);
    const remaining = navigator.getGamepads ? navigator.getGamepads() : [];
    if (![...remaining].some(Boolean)) {
      this.stop();
    }
  }

  start() {
    if (this.isActive) return;
    this.isActive = true;
    document.body.classList.add('gamepad-mode-active');
    this.ensureFocus();
    this.rafId = requestAnimationFrame(this._tick);
  }

  stop() {
    this.isActive = false;
    document.body.classList.remove('gamepad-mode-active');
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.clearVisualFocus();
  }

  _tick() {
    if (!this.isActive) return;

    // Do not intercept if user is currently inside an active game iframe
    if (window.location.pathname.startsWith('/game/')) {
      this.rafId = requestAnimationFrame(this._tick);
      return;
    }

    const raw = navigator.getGamepads ? navigator.getGamepads() : [];
    const gp = [...raw].find(Boolean);

    if (gp) {
      this._processGamepad(gp);
    }

    this.rafId = requestAnimationFrame(this._tick);
  }

  _processGamepad(gp) {
    const now = performance.now();
    const buttons = gp.buttons || [];
    const axes = gp.axes || [];

    // 1. Directional Navigation (D-Pad & Left Stick)
    const ax0 = axes[0] || 0;
    const ax1 = axes[1] || 0;
    const dUp = !!buttons[12]?.pressed || ax1 < -this.deadzone;
    const dDown = !!buttons[13]?.pressed || ax1 > this.deadzone;
    const dLeft = !!buttons[14]?.pressed || ax0 < -this.deadzone;
    const dRight = !!buttons[15]?.pressed || ax0 > this.deadzone;

    if (now - this.lastNavTime > this.navCooldownMs) {
      if (dUp) { this.navigate('up'); this.lastNavTime = now; }
      else if (dDown) { this.navigate('down'); this.lastNavTime = now; }
      else if (dLeft) { this.navigate('left'); this.lastNavTime = now; }
      else if (dRight) { this.navigate('right'); this.lastNavTime = now; }
    }

    // 2. Button A: Activate / Click
    const btnA = !!buttons[0]?.pressed;
    if (btnA && !this.lastButtonState.btnA) {
      this.activateCurrent();
    }
    this.lastButtonState.btnA = btnA;

    // 3. Button B: Back / Close Modal
    const btnB = !!buttons[1]?.pressed;
    if (btnB && !this.lastButtonState.btnB) {
      this.handleBack();
    }
    this.lastButtonState.btnB = btnB;

    // 4. Bumpers: LB (4) / RB (5) Category Cycling
    const btnLB = !!buttons[4]?.pressed;
    if (btnLB && !this.lastButtonState.btnLB) {
      this.cycleCategory(-1);
    }
    this.lastButtonState.btnLB = btnLB;

    const btnRB = !!buttons[5]?.pressed;
    if (btnRB && !this.lastButtonState.btnRB) {
      this.cycleCategory(1);
    }
    this.lastButtonState.btnRB = btnRB;

    // 5. Triggers: LT (6) / RT (7) Page Scrolling
    const lt = (buttons[6]?.value !== undefined) ? buttons[6].value : (buttons[6]?.pressed ? 1 : 0);
    const rt = (buttons[7]?.value !== undefined) ? buttons[7].value : (buttons[7]?.pressed ? 1 : 0);
    if (lt > 0.15) window.scrollBy({ top: -Math.round(lt * 25), behavior: 'auto' });
    if (rt > 0.15) window.scrollBy({ top: Math.round(rt * 25), behavior: 'auto' });

    // 6. Start / Options (9): Open Command Palette / Search
    const btnStart = !!buttons[9]?.pressed;
    if (btnStart && !this.lastButtonState.btnStart) {
      if (window.commandPalette && typeof window.commandPalette.toggle === 'function') {
        window.commandPalette.toggle();
      }
    }
    this.lastButtonState.btnStart = btnStart;
  }

  getFocusableElements() {
    const selector = [
      'a[data-link]',
      'button:not([disabled])',
      '.game-card',
      'input:not([disabled])',
      '[tabindex="0"]'
    ].join(', ');

    return Array.from(document.querySelectorAll(selector)).filter(el => {
      if (el.closest('.hidden') || el.style.display === 'none' || el.style.visibility === 'hidden') return false;
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    });
  }

  ensureFocus() {
    if (this.currentFocusedElement && document.body.contains(this.currentFocusedElement)) return;
    const focusables = this.getFocusableElements();
    if (focusables.length > 0) {
      this.setFocus(focusables[0]);
    }
  }

  setFocus(el) {
    if (this.currentFocusedElement) {
      this.currentFocusedElement.classList.remove('gamepad-focused');
    }
    this.currentFocusedElement = el;
    if (el) {
      el.classList.add('gamepad-focused');
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
      try { el.focus({ preventScroll: true }); } catch (_) {}
    }
  }

  clearVisualFocus() {
    if (this.currentFocusedElement) {
      this.currentFocusedElement.classList.remove('gamepad-focused');
      this.currentFocusedElement = null;
    }
  }

  navigate(direction) {
    this.ensureFocus();
    if (!this.currentFocusedElement) return;

    const currentRect = this.currentFocusedElement.getBoundingClientRect();
    const curCenter = {
      x: currentRect.left + currentRect.width / 2,
      y: currentRect.top + currentRect.height / 2
    };

    const dirVectors = {
      up: { x: 0, y: -1 },
      down: { x: 0, y: 1 },
      left: { x: -1, y: 0 },
      right: { x: 1, y: 0 }
    };
    const targetDir = dirVectors[direction];

    const focusables = this.getFocusableElements().filter(el => el !== this.currentFocusedElement);
    let bestNode = null;
    let bestScore = Infinity;

    for (const node of focusables) {
      const r = node.getBoundingClientRect();
      const nodeCenter = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      const vx = nodeCenter.x - curCenter.x;
      const vy = nodeCenter.y - curCenter.y;
      const dist = Math.hypot(vx, vy);
      if (dist < 1) continue;

      const normVx = vx / dist;
      const normVy = vy / dist;
      const dot = normVx * targetDir.x + normVy * targetDir.y;

      // Must be within forward 120-degree cone (dot > 0.35)
      if (dot > 0.35) {
        const angularPenalty = (1.0 - dot) * 2.5;
        const score = dist * (1.0 + angularPenalty);
        if (score < bestScore) {
          bestScore = score;
          bestNode = node;
        }
      }
    }

    if (bestNode) {
      this.setFocus(bestNode);
      if (navigator.vibrate) try { navigator.vibrate(8); } catch (_) {}
    }
  }

  activateCurrent() {
    if (!this.currentFocusedElement) return;
    this.currentFocusedElement.click();
    if (navigator.vibrate) try { navigator.vibrate(12); } catch (_) {}
  }

  handleBack() {
    const openModal = document.querySelector('.modal.show, .command-palette-overlay.show');
    if (openModal) {
      const closeBtn = openModal.querySelector('.close-btn, [data-close]');
      if (closeBtn) closeBtn.click();
      else openModal.classList.remove('show');
      return;
    }
    if (window.location.pathname !== '/') {
      if (this.router && typeof this.router.navigate === 'function') {
        this.router.navigate('/');
      } else {
        window.history.back();
      }
    }
  }

  cycleCategory(offset) {
    const categoryLinks = Array.from(document.querySelectorAll('.nav-menu a[data-link], .filter-pills a'));
    if (categoryLinks.length === 0) return;
    const activeIdx = categoryLinks.findIndex(l => l.classList.contains('active'));
    let nextIdx = (activeIdx + offset + categoryLinks.length) % categoryLinks.length;
    categoryLinks[nextIdx].click();
    this.setFocus(categoryLinks[nextIdx]);
  }

  destroy() {
    this.stop();
    window.removeEventListener('gamepadconnected', this._onGamepadConnected);
    window.removeEventListener('gamepaddisconnected', this._onGamepadDisconnected);
  }
}
```

---

### 5.2 Remediation 2: Fixing Polling Frame Churn & Adding Trigger Passthrough (`portal/pages/GamePlayer.js`)

Eliminate the timestamp frame-churn trap and add full analog trigger and twin-stick support in `GamePlayer.js:983-1040`.

```diff
--- a/portal/pages/GamePlayer.js
+++ b/portal/pages/GamePlayer.js
@@ -981,8 +981,9 @@ export class GamePlayerView {
    */
   initGamepadSupport() {
-    this.lastGamepadCommands = [null, null, null, null];
+    this.lastGamepadStateHashes = ['', '', '', ''];
     this.gamepadRaf = null;
 
     const pollGamepad = () => {
       if (!this.iframeElement || !this.iframeElement.contentWindow) return;
       const rawGamepads = navigator.getGamepads ? navigator.getGamepads() : [];
-      const connectedGamepads = [...rawGamepads].filter(Boolean);
 
-      if (connectedGamepads.length > 0 && !document.hidden) {
-        connectedGamepads.forEach((gp, idx) => {
-          // Support up to 2 local players (Player 0 and Player 1)
-          if (idx > 1) return;
+      if (!document.hidden) {
+        for (let slot = 0; slot < Math.min(rawGamepads.length, 2); slot++) {
+          const gp = rawGamepads[slot];
+          if (!gp) continue;
 
           const axes = gp.axes || [];
           const buttons = gp.buttons || [];
           const deadzone = 0.18; // S-Tier responsive deadzone (DEF-TC-03, DEF-TC-07)
 
+          // Primary Stick (Left Thumbstick)
           const ax0 = Math.abs(axes[0] || 0) > deadzone ? axes[0] : 0;
           const ax1 = Math.abs(axes[1] || 0) > deadzone ? axes[1] : 0;
+
+          // Secondary Stick (Right Thumbstick)
+          const ax2 = Math.abs(axes[2] || 0) > deadzone ? axes[2] : 0;
+          const ax3 = Math.abs(axes[3] || 0) > deadzone ? axes[3] : 0;
+
+          // Analog Triggers (LT = buttons[6], RT = buttons[7])
+          const triggerL = (buttons[6]?.value !== undefined) ? buttons[6].value : (buttons[6]?.pressed ? 1.0 : 0.0);
+          const triggerR = (buttons[7]?.value !== undefined) ? buttons[7].value : (buttons[7]?.pressed ? 1.0 : 0.0);
 
           const commands = {
-            playerIndex: idx, // Strict player routing (0 | 1)
+            playerIndex: slot, // Preserves hardware slot index (0 | 1) across disconnects
             x: +ax0.toFixed(3),
             y: +ax1.toFixed(3),
+            rightStickX: +ax2.toFixed(3),
+            rightStickY: +ax3.toFixed(3),
+            triggerL: +triggerL.toFixed(3),
+            triggerR: +triggerR.toFixed(3),
             up: ax1 < -deadzone || !!buttons[12]?.pressed,
             down: ax1 > deadzone || !!buttons[13]?.pressed,
             left: ax0 < -deadzone || !!buttons[14]?.pressed,
             right: ax0 > deadzone || !!buttons[15]?.pressed,
             btnA: !!buttons[0]?.pressed,
             btnB: !!buttons[1]?.pressed,
             btnX: !!buttons[2]?.pressed,
             btnY: !!buttons[3]?.pressed,
+            bumperL: !!buttons[4]?.pressed,
+            bumperR: !!buttons[5]?.pressed,
             actionA: !!buttons[0]?.pressed, // Cross / A
             actionB: !!buttons[1]?.pressed, // Circle / B
             action: !!buttons[0]?.pressed || !!buttons[1]?.pressed,
             pause: !!buttons[9]?.pressed,   // Start / Options
-            timestamp: (typeof performance !== 'undefined' ? performance.now() : Date.now())
           };
 
-          const cmdStr = JSON.stringify(commands);
-          if (cmdStr !== this.lastGamepadCommands[idx]) {
+          // Deduplicate state strictly on inputs WITHOUT volatile timestamp
+          const stateHash = `${commands.x},${commands.y},${commands.rightStickX},${commands.rightStickY},` +
+            `${commands.triggerL},${commands.triggerR},${commands.up ? 1 : 0}${commands.down ? 1 : 0}${commands.left ? 1 : 0}${commands.right ? 1 : 0}` +
+            `${commands.btnA ? 1 : 0}${commands.btnB ? 1 : 0}${commands.btnX ? 1 : 0}${commands.btnY ? 1 : 0}${commands.pause ? 1 : 0}`;
+
+          if (stateHash !== this.lastGamepadStateHashes[slot]) {
             this.iframeElement.contentWindow.postMessage({
               type: 'NEXORA_GAMEPAD_INPUT',
-              payload: commands
+              payload: {
+                ...commands,
+                timestamp: performance.now()
+              }
             }, '*');
-            this.lastGamepadCommands[idx] = cmdStr;
+            this.lastGamepadStateHashes[slot] = stateHash;
           }
-        });
+        }
       }
```

---

### 5.3 Remediation 3: Per-Pointer Multi-Touch Fix, Clamped Leash & Schema Compliance (`portal/components/TouchController.js`)

Replace the broken `updateButtonHit` with a robust pointer tracking map, clamp the dynamic leash, and format compliant message payloads.

```diff
--- a/portal/components/TouchController.js
+++ b/portal/components/TouchController.js
@@ -29,8 +29,9 @@ export class TouchController {
     this.deadzone = 12;
 
-    // Active Button Pointer Tracking (pointerId -> prop)
-    this.activeButtons = { a: false, b: false, action: false };
-    this.buttonPointers = new Map();
+    // Per-Pointer Button Isolation Maps (DEF-27-02)
+    this.pointerButtonMap = new Map(); // pointerId -> 'a' | 'b'
+    this.buttonPointers = { a: new Set(), b: new Set() };
 
     // Track active simulated keyboard keys to guarantee keyup pairings
     this.activeKeys = new Set();
@@ -124,14 +125,18 @@ export class TouchController {
         const dist = Math.hypot(dx, dy);
         const angle = Math.atan2(dy, dx);
 
-        // Dynamic Leash: Slide origin if dragged past maxRadius
+        // Clamped Dynamic Leash: Slide origin within bounds (DEF-27-07)
         if (dist > this.maxRadius) {
           const excess = dist - this.maxRadius;
-          this.originX += Math.cos(angle) * excess;
-          this.originY += Math.sin(angle) * excess;
           const rect = this.zoneRect || zone.getBoundingClientRect();
-          base.style.left = `${this.originX - rect.left}px`;
-          base.style.top = `${this.originY - rect.top}px`;
+          const newOrigX = this.originX + Math.cos(angle) * excess;
+          const newOrigY = this.originY + Math.sin(angle) * excess;
+          const margin = 30;
+          this.originX = Math.max(rect.left + margin, Math.min(rect.right - margin, newOrigX));
+          this.originY = Math.max(rect.top + margin, Math.min(rect.bottom - margin, newOrigY));
+          base.style.left = `${this.originX - rect.left}px`;
+          base.style.top = `${this.originY - rect.top}px`;
         }
 
         // Continuous Radial Deadzone Normalization (DEF-07-04)
@@ -174,36 +179,53 @@ export class TouchController {
     const btnA = this.element.querySelector('#tc-btn-a');
     const btnB = this.element.querySelector('#tc-btn-b');
 
-    const updateButtonHit = (pointerId, clientX, clientY, isDown) => {
-      const hitTest = (btn) => {
-        if (!btn) return false;
-        const r = btn.getBoundingClientRect();
-        return clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom;
-      };
+    const hitTestButton = (clientX, clientY) => {
+      if (btnA) {
+        const rA = btnA.getBoundingClientRect();
+        if (clientX >= rA.left && clientX <= rA.right && clientY >= rA.top && clientY <= rA.bottom) return 'a';
+      }
+      if (btnB) {
+        const rB = btnB.getBoundingClientRect();
+        if (clientX >= rB.left && clientX <= rB.right && clientY >= rB.top && clientY <= rB.bottom) return 'b';
+      }
+      return null;
+    };
+
+    const updatePointerAssignment = (pointerId, newBtn) => {
+      const oldBtn = this.pointerButtonMap.get(pointerId) || null;
+      if (oldBtn === newBtn) return;
+
+      if (oldBtn) {
+        this.buttonPointers[oldBtn].delete(pointerId);
+        if (this.buttonPointers[oldBtn].size === 0) {
+          const btnEl = oldBtn === 'a' ? btnA : btnB;
+          if (btnEl) btnEl.classList.remove('active');
+          this.dispatchDeepKey(oldBtn === 'a' ? ' ' : 'Shift', 'keyup');
+        }
+      }
+
+      if (newBtn) {
+        this.pointerButtonMap.set(pointerId, newBtn);
+        const wasActive = this.buttonPointers[newBtn].size > 0;
+        this.buttonPointers[newBtn].add(pointerId);
+        if (!wasActive) {
+          const btnEl = newBtn === 'a' ? btnA : btnB;
+          if (btnEl) btnEl.classList.add('active');
+          this.dispatchDeepKey(newBtn === 'a' ? ' ' : 'Shift', 'keydown');
+          if (navigator.vibrate) try { navigator.vibrate(10); } catch (_) {}
+        }
+      } else {
+        this.pointerButtonMap.delete(pointerId);
+      }
 
-      this.activeButtons.action = this.activeButtons.a || this.activeButtons.b;
       this.dispatchGamepadInput();
     };
 
     if (actionsZone) {
       actionsZone.addEventListener('pointerdown', (e) => {
         if (e.cancelable) e.preventDefault();
         try { actionsZone.setPointerCapture(e.pointerId); } catch (_) {}
-        this.buttonPointers.set(e.pointerId, true);
-        updateButtonHit(e.pointerId, e.clientX, e.clientY, true);
+        const target = hitTestButton(e.clientX, e.clientY);
+        updatePointerAssignment(e.pointerId, target);
       });
       actionsZone.addEventListener('pointermove', (e) => {
-        if (!this.buttonPointers.has(e.pointerId)) return;
         if (e.cancelable) e.preventDefault();
-        updateButtonHit(e.pointerId, e.clientX, e.clientY, true);
+        const target = hitTestButton(e.clientX, e.clientY);
+        updatePointerAssignment(e.pointerId, target);
       });
       const releaseActions = (e) => {
-        if (!this.buttonPointers.has(e.pointerId)) return;
-        this.buttonPointers.delete(e.pointerId);
         try { actionsZone.releasePointerCapture(e.pointerId); } catch (_) {}
-        updateButtonHit(e.pointerId, 0, 0, false);
+        updatePointerAssignment(e.pointerId, null);
       };
       actionsZone.addEventListener('pointerup', releaseActions);
       actionsZone.addEventListener('pointercancel', releaseActions);
@@ -346,13 +368,22 @@ export class TouchController {
     const iframe = document.getElementById('nexora-game-frame');
     if (!iframe || !iframe.contentWindow) return;
 
+    const isDownA = this.buttonPointers.a.size > 0;
+    const isDownB = this.buttonPointers.b.size > 0;
+    const isAction = isDownA || isDownB;
+
     const payload = {
       x: this.vectorX,
       y: this.vectorY,
       up: this.vectorY < -0.35,
       down: this.vectorY > 0.35,
       left: this.vectorX < -0.35,
       right: this.vectorX > 0.35,
-      buttons: { ...this.activeButtons },
+      action: isAction,
+      actionA: isDownA,
+      actionB: isDownB,
+      btnA: isDownA,
+      btnB: isDownB,
+      buttons: { a: isDownA, b: isDownB, action: isAction },
       timestamp: (typeof performance !== 'undefined' ? performance.now() : Date.now())
     };
```

---

### 5.4 Remediation 4: Hardware Controller DualSense Haptics & Trauma Integration (`games/shared/nexora-juice.js` & `games/shared/nexora-sdk.js`)

Inject W3C Gamepad `vibrationActuator.playEffect('dual-rumble')` and mobile `navigator.vibrate()` into the camera trauma shake suite in `nexora-juice.js`.

```diff
--- a/games/shared/nexora-juice.js
+++ b/games/shared/nexora-juice.js
@@ -503,6 +503,34 @@
     // ── 5. Multi-Harmonic Camera Shake ─────────────────────────────────────
     addTrauma(amount, dirX = 0, dirY = 0) {
+      const prevTrauma = this.trauma;
       this.trauma = Math.min(1.0, this.trauma + Math.max(0, amount));
+
+      // Hardware Controller DualSense & Mobile Haptics Integration (DEF-27-06)
+      if (this.trauma > prevTrauma + 0.05) {
+        const rumblePower = Math.pow(this.trauma, 1.8);
+        const durationMs = Math.min(350, Math.max(80, Math.round(80 + this.trauma * 270)));
+        const strongMag = Math.min(1.0, +(rumblePower * 1.1).toFixed(3));
+        const weakMag = Math.min(1.0, +(rumblePower * 0.7).toFixed(3));
+
+        // 1. W3C Gamepad API Dual-Rumble Haptics
+        if (typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function') {
+          const gamepads = navigator.getGamepads();
+          for (let i = 0; i < gamepads.length; i++) {
+            const gp = gamepads[i];
+            if (gp && gp.vibrationActuator && typeof gp.vibrationActuator.playEffect === 'function') {
+              try {
+                gp.vibrationActuator.playEffect('dual-rumble', {
+                  startDelay: 0,
+                  duration: durationMs,
+                  weakMagnitude: weakMag,
+                  strongMagnitude: strongMag
+                }).catch(() => {});
+              } catch (_) {}
+            }
+          }
+        }
+
+        // 2. Mobile Taptic Engine / Android Vibrator Fallback
+        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
+          try {
+            navigator.vibrate(Math.min(150, Math.round(rumblePower * 120)));
+          } catch (_) {}
+        }
+      }
+
       if (dirX !== 0 || dirY !== 0) {
         const len = Math.hypot(dirX, dirY) || 1;
```

---

### 5.5 Remediation 5: Touch Area Responsive Containment & Safe-Area Insets (`portal/styles/main.css`)

Fix container bleed and add safe area insets in `portal/styles/main.css:5596-5705`.

```diff
--- a/portal/styles/main.css
+++ b/portal/styles/main.css
@@ -5596,10 +5596,15 @@
 .tc-joystick-zone {
   position: absolute;
-  bottom: 0;
-  left: 0;
-  width: 48vw;
-  height: 52vh;
+  bottom: max(16px, env(safe-area-inset-bottom));
+  left: max(16px, env(safe-area-inset-left));
+  width: 45%;
+  height: 55%;
+  max-width: 260px;
+  max-height: 260px;
   pointer-events: auto;
   touch-action: none;
   user-select: none;
@@ -5663,8 +5668,8 @@
 .tc-actions {
   position: absolute;
-  bottom: 24px;
-  right: 24px;
+  bottom: max(24px, env(safe-area-inset-bottom));
+  right: max(24px, env(safe-area-inset-right));
   display: flex;
   gap: 16px;
   pointer-events: auto;
@@ -5700,3 +5705,17 @@
 .tc-action-b.active, .tc-action-b:active {
   transform: scale(0.92);
   box-shadow: 0 0 25px rgba(255, 0, 85, 0.65) !important;
 }
+
+/* --- Gamepad Visual Focus Highlight --- */
+.gamepad-focused {
+  outline: 3px solid var(--accent-cyan, #00f3ff) !important;
+  outline-offset: 4px !important;
+  box-shadow: 0 0 25px rgba(0, 243, 255, 0.6), inset 0 0 10px rgba(0, 243, 255, 0.3) !important;
+  transform: scale(1.04) !important;
+  transition: transform 0.15s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.15s ease !important;
+  z-index: 100 !important;
+}
```

---

### 5.6 Remediation 6: Headless Test Harness Gamepad & Haptics Mock (`scripts/headless-sandbox.js`)

Expand `scripts/headless-sandbox.js` to simulate W3C Gamepad API and `vibrationActuator` calls.

```diff
--- a/scripts/headless-sandbox.js
+++ b/scripts/headless-sandbox.js
@@ -293,7 +293,10 @@ export class HeadlessSandbox {
       innerWidth: self.width,
       innerHeight: self.height,
       devicePixelRatio: 1,
+      _mockGamepads: [],
+      _hapticVibrations: [],
       navigator: {
         userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko)',
         maxTouchPoints: 5,
         platform: 'Win32',
+        getGamepads: () => self.context._mockGamepads || [],
+        vibrate: (pattern) => {
+          self.context._hapticVibrations.push(pattern);
+          return true;
+        }
       },
```

---

## 6. Strategic Evolution & Poki-Beating Roadmap

To surpass Poki, CrazyGames, and GameDistribution, NexoraPlay must evolve from a desktop-centric web gaming portal into an omni-platform interactive arcade.

```mermaid
gantt
    title NexoraPlay Input & Ergonomics Supremacy Roadmap
    dateFormat  YYYY-MM-DD
    section Phase 1: Stabilization
    Multi-Touch Button Isolation & Schema Compliance :2026-11-01, 7d
    Eliminate PostMessage Frame Churn & Timestamp Bug :2026-11-03, 5d
    Implement W3C Dual-Rumble Haptics in Juice Suite :2026-11-05, 6d
    section Phase 2: Couch & Handheld Parity
    Deploy PortalGamepadNav Spatial Shell Engine     :2026-11-12, 14d
    Steam Deck & Android TV Controller Verification  :2026-11-18, 10d
    DualSense Adaptive Trigger Emulation             :2026-11-22, 8d
    section Phase 3: Competitive Domination
    Local Phone-as-Controller WebRTC Couch Mode      :2026-12-01, 21d
    WebHID Raw DualSense & Joy-Con Direct Driver    :2026-12-15, 20d
    Automated Haptic-Audio Synesthesia Generator     :2027-01-05, 25d
```

### Phase 1: Immediate Triage (0–7 Days)
- **Eliminate Multi-Touch Button Dropping**: Ship the `pointerButtonMap` drop-in fix to `TouchController.js`. Guarantee that holding Button A while tapping Button B works flawlessly on iOS Safari and Android Chrome.
- **Stop Polling Frame Churn**: Remove the volatile `performance.now()` from `GamePlayer.js`'s JSON state hash. Reduce idle iframe postMessages from 240Hz to 0Hz.
- **Ship Trauma Haptics**: Wire `vibrationActuator.playEffect('dual-rumble')` into `NexoraJuice.addTrauma()`. Deliver physical rumble on every explosion.

### Phase 2: Couch & Handheld Parity (7–30 Days)
- **Launch 10-Foot Shell Navigation**: Integrate `GamepadNavigation` into `portal/main.js`. Enable complete couch browsing with an Xbox, PlayStation, or Switch controller.
- **Steam Deck & Smart TV Certification**: Verify that booting NexoraPlay inside the Steam Deck browser or LG/Samsung TV browser allows effortless browsing, card selection, and instant gameplay.
- **Analog Trigger Throttle Integration**: Pass `triggerR` and `triggerL` into all driving titles (`neon-drift-3d`) for true analog acceleration and braking.

### Phase 3: Competitive Domination (30–90 Days)
- **Local Phone-as-Controller Mode (Zero Hardware Cost Couch Co-Op)**:
  Enable a desktop or Smart TV player to display a dynamic QR code. A friend scans the QR code on their smartphone, opening an ultra-low-latency WebRTC data channel that turns their phone into a wireless virtual gamepad (Player 2) for local split-screen desk-mate gaming (`void-ping`).
- **WebHID Raw DualSense Support**:
  Utilize the emerging WebHID API to bypass OS controller abstraction, enabling authentic DualSense resistive adaptive triggers and individual LED lightbar customization directly from JavaScript.
- **Audio-Haptic Synesthesia Engine**:
  Analyze real-time procedural WebAudio synthesizer bass frequencies via `AnalyserNode` and translate sub-bass drops directly into sub-audible controller vibrations, creating an immersive sensory experience unmatched by any browser portal on Earth.
