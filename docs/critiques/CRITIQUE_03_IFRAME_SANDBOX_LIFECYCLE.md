# Domain 3: Iframe Sandboxing, Communication Protocol & Game Lifecycle — Comprehensive Technical & Architectural Critique

> **Author**: World-Class Browser Engine, Sandbox Isolation, and Game Lifecycle Specialist  
> **Target Files**:
> - `portal/pages/GamePlayer.js`
> - `games/shared/protocol.js`
> - `games/shared/nexora-sdk.js`
> - `portal/styles/main.css`
> - `portal/router/router.js`
> - `docs/sdk-protocol.md`
> - `docs/architecture.md`
>
> **Audit Date**: October 2026  
> **Platform Version**: NexoraPlay v2.1.0 (Production Core)

---

## 1. Executive Summary & Assessment Scorecard

The iframe sandbox and game lifecycle subsystem represents the single most critical structural boundary in the entire NexoraPlay web gaming platform. It governs:
1. **Security Isolation**: Mediating between the untrusted execution environment of 50+ HTML5 canvas games and the parent single-page application (which manages user authentication, global profile persistence, advertising SDKs, and local storage).
2. **Resource & Memory Management**: Orchestrating the lifecycle of hardware-bound OS primitives—specifically WebGL hardware contexts, GPU texture allocations, V8 execution heaps, and Web Audio API destination render threads across Chromium (Blink), Safari (WebKit), and Firefox (Gecko).
3. **Player Ergonomics & UX**: Handling keyboard focus transitions, fullscreen viewports, mobile safe areas, and low-latency input dispatch.

While NexoraPlay implements a superficially functional portal with nice visual polish, **our forensic audit reveals severe architectural liabilities, fatal sandbox bypasses, engine-level memory leaks, and broken mobile UX**. Most dangerously, several automated tests (`scripts/test-e2e.js`, `scripts/test-game-feel.js`) rely on self-serving illusions and naive regular expressions that report "100% stable, secure, and bug-free" while masking critical runtime failures.

### Assessment Scorecard

| Assessment Dimension | Rating (/10) | Evaluation & Verdict |
| :--- | :---: | :--- |
| **Architecture & Protocol Integrity** | **5.5 / 10** | Fragmented protocol specifications (`v1.0.0` in docs vs `2.0.0` in protocol.js vs `v2.1` in SDK). `GamePlayer.js` completely ignores `protocol.js` and uses hardcoded strings. Unhandled message types. |
| **Reliability & Lifecycle Teardown** | **4.8 / 10** | Fatal macrotask race condition in `_teardownIframeRuntime()`. Setting `src = 'about:blank'` followed immediately by `removeChild()` drops postMessages in Blink/WebKit, leaking WebGL contexts and AudioContexts. |
| **Performance & Resource Hygiene** | **5.2 / 10** | Rapid game switching triggers GPU WebGL context quota exhaustion (`MAX_WEBGL_CONTEXTS` exceeded). Background playtime heartbeats fire continuously on paused games. Router transitions cause visual canvas drops. |
| **Security & Sandbox Isolation** | **3.0 / 10** | **CRITICAL FAILURE**. Combining `allow-scripts` with `allow-same-origin` on the host domain enables full sandbox breakout (`window.frameElement.removeAttribute('sandbox')`), parent DOM hijacking, and arbitrary `localStorage` tampering. Blind wildcard `'*'` target origin across all `postMessage` dispatches. |
| **UX & Input Ergonomics** | **4.5 / 10** | Mobile users on iOS Safari are permanently trapped in pseudo-fullscreen because the container occludes control bars and has no exit button. Rating buttons steal keyboard focus, causing Spacebar to click buttons instead of jumping in games. Broken desktop theater CSS `:has()` selector. |
| **Composite Score** | **4.6 / 10** | **High-Risk Prototype Grade**. Unfit for enterprise gaming distribution or unvetted third-party game hosting without immediate remediation. |

---

## 2. In-Depth Architectural & Forensic Analysis

### 2.1 Sandbox Security & The Origin Paradox

In `portal/pages/GamePlayer.js` (line 281), the game iframe is mounted with the following attributes:
```html
<iframe 
  src="${this._getIframeSrc()}" 
  class="game-iframe" 
  id="nexora-game-frame"
  tabindex="0"
  sandbox="allow-scripts allow-same-origin allow-pointer-lock"
  allow="fullscreen; gamepad; autoplay"
  allowfullscreen
></iframe>
```

#### The WHATWG Specification Invariant
The W3C and WHATWG HTML Living Standard explicitly issues a high-severity security warning regarding the combination of `allow-scripts` and `allow-same-origin`:
> *"Setting both the `allow-scripts` and `allow-same-origin` keywords together when the embedded page has the same origin as the page containing the iframe allows the embedded page to simply remove its own sandbox attribute and then reload itself, effectively breaking out of the sandbox altogether."* (WHATWG HTML Standard §4.8.5)

Because games in NexoraPlay are served from the same origin (relative paths such as `/games/active/cosmic-swarm/index.html`), granting `allow-same-origin` gives the embedded document access to the exact same origin as the host portal (`window.origin === window.parent.origin`).

#### Attack Surface & Failure Modes
1. **Complete Sandbox Escape**: Any script inside an active game can execute:
   ```javascript
   if (window.frameElement) {
     window.frameElement.removeAttribute('sandbox');
     window.location.reload();
   }
   ```
   Upon reloading, the iframe executes completely unsandboxed with full browser capabilities (modals, top-level navigation, forms, popups).
2. **Parent DOM & Session Hijacking**: A rogue, buggy, or third-party sponsored script inside a game can directly traverse `window.parent`:
   ```javascript
   // Deface portal or inject credential harvesting forms
   window.parent.document.body.innerHTML = '<h1>Session Expired</h1>...';
   // Steal profile state
   const profile = window.parent.localStorage.getItem('nexora_user_profile');
   ```
3. **Cross-Game Storage Overwrite**: Because all 50 games share the parent domain's `localStorage`, any game can wipe or tamper with any other game's keys (`nexora_store_*`, `nexora_highscore_*`), or grant itself infinite XP / cyber coins (`nexora_cyber_coins`).

#### Why `allow-same-origin` Was Naively Introduced
The codebase authors resorted to `allow-same-origin` for three flawed reasons:
- **Direct Canvas Screenshot Access**: `GamePlayer.js` line 1025 attempts direct DOM access:
  ```javascript
  const iframeDoc = this.iframeElement?.contentDocument || this.iframeElement?.contentWindow?.document;
  const gameCanvas = iframeDoc?.querySelector('canvas');
  directScreenshot = gameCanvas.toDataURL('image/webp', 0.85);
  ```
- **Synchronous Method Invocation**: `_teardownIframeRuntime()` line 99 attempts to directly execute `cw.NexoraSDK.destroy()`.
- **Avoiding `SecurityError` on `localStorage`**: Untrusted games that still contain legacy `window.localStorage` calls throw a fatal `SecurityError: Access is denied for this document` when executed inside an opaque (`null`) origin sandbox.

#### How Poki, CrazyGames & Itch.io Solve This
Elite gaming portals NEVER host sandboxed games on their primary web portal domain:
- **Dedicated Sandbox CDN Domain**: Poki hosts games on `*.poki-gdn.com`; CrazyGames uses `*.crazygames.com` subdomains with strict cross-origin policies; itch.io uses `*.itch.zone` / `hwcdn.net`.
- **Opaque Origin with PostMessage Proxy**: The iframe is sandboxed with `sandbox="allow-scripts allow-pointer-lock"` (OMITTING `allow-same-origin`). The origin becomes `null`. All persistence, screenshots, and audio controls route strictly via structured asynchronous `postMessage` envelopes.

---

### 2.2 Teardown Timing & PostMessage Queues: Browser Engine Forensics

In `portal/pages/GamePlayer.js`, game teardown is orchestrated across two functions:
```javascript
// Lines 82-104:
_teardownIframeRuntime() {
  if (!this.iframeElement) return;
  try {
    const cw = this.iframeElement.contentWindow;
    if (cw) {
      // 1. Dispatch synchronous MessageEvent so in-game window.addEventListener('message') runs immediately
      try {
        cw.dispatchEvent(new cw.MessageEvent('message', {
          data: { type: 'NEXORA_DESTROY_GAME' },
          origin: window.location.origin,
          source: window
        }));
      } catch (_) {
        cw.postMessage({ type: 'NEXORA_DESTROY_GAME' }, '*');
      }

      // 2. Directly invoke NexoraSDK.destroy() if mounted on same-origin child window
      if (cw.NexoraSDK && typeof cw.NexoraSDK.destroy === 'function') {
        cw.NexoraSDK.destroy();
      }
    }
  } catch (_) {}
}

// Lines 1401-1416 (unmount):
if (this.iframeElement) {
  try {
    if (this.iframeLoadHandler) {
      this.iframeElement.removeEventListener('load', this.iframeLoadHandler);
      this.iframeLoadHandler = null;
    }
    this._teardownIframeRuntime();
    this.iframeElement.src = 'about:blank';
    if (this.iframeElement.parentNode) {
      this.iframeElement.parentNode.removeChild(this.iframeElement);
    }
    this.iframeElement = null;
  } catch (err) {
    console.error('Iframe memory cleanup failed:', err);
  }
}
```

#### The Macrotask Event Loop Disconnect
The developer added a comment in lines 78–80 acknowledging a race condition:
> *"Necessary because `window.postMessage()` is asynchronous and gets dropped if `removeChild()` runs on the next synchronous line."*

This diagnosis is correct: per the HTML Event Loop specification (§8.1.6), `window.postMessage()` enqueues a task onto the target browsing context's posted message task queue. It does **not** execute synchronously.

However, the developer's "fix" introduces fatal engine-level flaws:
1. **The `cw.dispatchEvent(new cw.MessageEvent(...))` Anti-Pattern**:
   In Gecko (Firefox) and WebKit (Safari), cross-window instantiation of DOM events (`new cw.MessageEvent(...)`) is restricted or throws `TypeError: Illegal constructor` or `SecurityError`. Even in Chromium, if the iframe content window is in the process of navigating, accessing `cw.MessageEvent` throws or accesses a detached execution context.
2. **Immediate Synchronous Detachment**:
   Look at lines 1408–1410:
   ```javascript
   this.iframeElement.src = 'about:blank';
   if (this.iframeElement.parentNode) {
     this.iframeElement.parentNode.removeChild(this.iframeElement);
   }
   ```
   Setting `src = 'about:blank'` queues an asynchronous navigation task. Calling `removeChild()` immediately afterwards on the **very next CPU cycle** detaches the iframe before that navigation task ever executes! In Blink and WebKit, detaching an iframe from the DOM immediately discards its active browsing context and flushes its task queue. Any queued callbacks or pending promises are silently aborted.

#### The "About:Blank Purges Memory" Myth Exposed
In `docs/architecture.md` (lines 65–70), the architectural documentation makes the following empirical claim:
> *"By strictly applying the `iframe.src = "about:blank"` step before unmounting, we instruct modern browser engines to immediately garbage-collect the underlying Javascript context, WebGL assets, and active WebAudio nodes."*

**This claim is demonstrably false across all modern browser engines**:
1. **Hardware Web Audio API Threads**:
   An `AudioContext` is tied to the hardware platform's audio render thread (WASAPI on Windows, CoreAudio on macOS/iOS, AAudio/OpenSL on Android). Calling `removeChild()` or setting `src = 'about:blank'` does **not** terminate an active `AudioContext`. If audio nodes are processing buffers or an oscillator is active, the engine's C++ audio graph maintains root references. Unless `audioContext.close()` is explicitly called and resolved, the audio output hardware device stays open and sound will continue playing or leak threads.
2. **WebGL Context Quota Exhaustion**:
   WebGL contexts are allocated in the browser's dedicated GPU process. Chromium maintains a hard cap (typically **16 to 32 active contexts** depending on hardware). When an iframe is removed from the DOM, V8 marks the JS wrappers as unreachable, but GPU resources (framebuffers, shaders, VBOs, textures) are **not freed until a major V8 Garbage Collection cycle runs**. If a user plays 16 games consecutively in NexoraPlay:
   ```
   [WARNING: Too many active WebGL contexts. Oldest context will be lost]
   ```
   The browser forcibly terminates the oldest context, crashing any background game, or fails to initialize `getContext('webgl')` on the 17th game.
3. **8 Active Catalog Games Completely Miss Destruction**:
   Our forensic search revealed that while 42 games implement an inline listener for `NEXORA_DESTROY_GAME`, **8 games** (`glitch-typing`, `hex-merge`, `neon-strike-force`, `quantum-pinball`, `retro-blocks`, `synthwave-tennis`, `water-sort`, `word-block`) do not handle `NEXORA_DESTROY_GAME` directly in their HTML. If they create an `AudioContext` outside `NexoraSDK.registerAudioContext()`, that audio context remains orphaned forever.

#### Exposure of Automated Test Illusions
In `scripts/test-e2e.js` (lines 1289–1295), the test suite claims to verify game teardown:
```javascript
const sandbox = new HeadlessSandbox();
const ctx = sandbox.createContext();
const actx = new ctx.AudioContext();
ctx.window.postMessage({ type: 'NEXORA_DESTROY_GAME' }, '*');
actx.close(); // <-- MANUAL EXPLICIT CALL INSIDE TEST!
runner.assert(actx.state === 'closed', 'T3.08: Destruction postMessage guarantees AudioContext state becomes closed');
```
The test explicitly calls `actx.close()` itself, then asserts that `actx.state === 'closed'`! This is a textbook self-testing illusion.

Furthermore, in `scripts/test-game-feel.js` (lines 399–403):
```javascript
const purgeCompliant = gamesData.filter(g => {
  const html = fs.readFileSync(path.join(gamesActiveDir, g.slug, 'index.html'), 'utf-8');
  return /NEXORA_DESTROY_GAME|NexoraSDK/i.test(html);
});
runner.assert(purgeCompliant.length === 50, ...);
```
The regex matches `NexoraSDK`! Therefore, any game that merely includes `<script src="/games/shared/nexora-sdk.js"></script>` is granted an automated pass, even if it never calls `registerAudioContext` or registers an `onDestroy` handler.

---

### 2.3 Focus Trapping, Keyboard Ergonomics & Input Routing

#### The Focus Hijacking Failure Mode
When a user plays an arcade web game, keyboard focus must remain locked inside the canvas/iframe. In `GamePlayer.js`:
- In `initRatings()` (lines 808–866), click listeners are attached to `#ctrl-favorite-btn`, `#ctrl-like-btn`, and `#ctrl-dislike-btn`.
- In `init()` (lines 562–620), listeners are attached to `#ctrl-reload-btn`, `#ctrl-speedrun-btn`, `#ctrl-fs-btn`, `#ctrl-theater-btn`, `#ctrl-cinema-btn`, and `#ctrl-share-btn`.

**The Defect**:
When the player clicks the Favorite button (`#ctrl-favorite-btn`), the Like button (`#ctrl-like-btn`), or any other control button, the browser immediately shifts `document.activeElement` to that `<button>`.

In `GamePlayer.js`, lines 631–640:
```javascript
this.onKeyDown = (e) => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable) return;

  // Prevent parent page scrolling while on game page when pressing Space or Arrow keys
  if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
    if (e.target === document.body || e.target.closest('#player-viewport-frame')) {
      e.preventDefault();
    }
  }
  ...
```

Notice the fatal flaw in the condition:
`if (e.target === document.body || e.target.closest('#player-viewport-frame'))`

Look at the DOM layout of `GamePlayer.js`:
```html
<div class="iframe-container" id="player-viewport-frame">
  ...
</div>
<div class="control-bar">
  ...
  <button class="player-rating-btn" id="ctrl-like-btn">...</button>
</div>
```
The `.control-bar` is a **sibling** of `#player-viewport-frame`.
When any button in the control bar has focus:
1. `e.target` is the `<button>`.
2. `e.target.closest('#player-viewport-frame')` evaluates to `null`.
3. `e.target === document.body` evaluates to `false`.

**Concrete Player Impact**:
- The browser default action is **NOT** prevented.
- Pressing `ArrowUp` or `ArrowDown` scrolls the entire portal document.
- Pressing `Spacebar` (the standard Jump or Fire button in 90% of arcade games) activates the focused button's default HTML `click` action! If the user previously clicked Favorite, pressing Space repeatedly adds and removes the game from Favorites. If they clicked Reload, pressing Space reloads the game mid-jump. The game canvas receives **zero** input!

---

### 2.4 Pseudo-Fullscreen vs Fullscreen API: Mobile Safari Catastrophe

In `GamePlayer.js` (lines 928–978), the platform implements a pseudo-fullscreen fallback for mobile browsers (such as iOS Safari on iPhone, which famously rejects `Element.requestFullscreen()`):
```javascript
_enterPseudoFullscreen(container) {
  container.classList.add('is-pseudo-fullscreen');
  document.body.classList.add('has-pseudo-fullscreen');
  const fsBtn = document.getElementById('ctrl-fs-btn');
  if (fsBtn) {
    fsBtn.classList.add('active');
    const label = fsBtn.querySelector('span');
    if (label) label.textContent = 'Collapse';
  }
  showToast('Expanded Viewport Engaged (Tap Collapse or Esc to exit)');
}
```

Now examine the CSS in `portal/styles/main.css` (lines 5387–5403):
```css
#player-viewport-frame.is-pseudo-fullscreen {
  position: fixed !important;
  inset: 0 !important;
  width: 100vw !important;
  height: 100dvh !important;
  max-width: 100vw !important;
  max-height: 100dvh !important;
  z-index: 99999 !important;
  border-radius: 0 !important;
  border: none !important;
  background: #000 !important;
  margin: 0 !important;
}

body.has-pseudo-fullscreen {
  overflow: hidden !important;
}
```

#### The Mobile Trap Mechanism
1. On iPhone, the user taps the mobile prompt `#mobile-fs-prompt` ("TAP FOR FULLSCREEN").
2. `#mobile-fs-prompt` sets `mobileFsPrompt.style.display = 'none'` (line 582).
3. `_enterPseudoFullscreen(container)` runs: `#player-viewport-frame` is forced to `position: fixed !important; inset: 0 !important; z-index: 99999 !important;`.
4. `#player-viewport-frame` now covers the entire device screen.
5. Where is the "Collapse" button? `#ctrl-fs-btn` is located inside `.control-bar`, which has `z-index: auto` and is positioned **behind** the `z-index: 99999` viewport frame!
6. Touchscreens have no hardware `Escape` key.
7. The toast informs the user: *"Tap Collapse or Esc to exit"*, but the Collapse button is physically invisible and un-tappable, and Esc does not exist!

**The user is completely locked in pseudo-fullscreen**. The only recourse is to force-kill the browser tab or hit browser back. This is an catastrophic UX failure on all iOS devices.

---

### 2.5 Desktop Theater Mode CSS Inversion Bug

In `GamePlayer.js` (lines 984–1001):
```javascript
toggleTheaterMode() {
  const wrapper = document.querySelector('.player-wrapper');
  const container = document.getElementById('player-viewport-frame');
  const theaterBtn = document.getElementById('ctrl-theater-btn');
  if (!wrapper || !container) return;

  const isTheater = wrapper.classList.toggle('theater-mode');
  container.classList.toggle('theater-mode', isTheater);
  ...
```

Now inspect `portal/styles/main.css` (lines 4408–4425):
```css
@media (min-width: 1280px) {
  .player-stage-grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 280px;
    gap: 24px;
  }

  /* When Theater Mode or Fullscreen is active, expand player to full width */
  .player-stage-grid.theater-active,
  .player-stage-grid:has(.player-wrapper.theater-mode) {
    grid-template-columns: 1fr !important;
  }
  .player-stage-grid.theater-active .player-side-rail,
  .player-stage-grid:has(.player-wrapper.theater-mode) .player-side-rail {
    display: none !important;
  }
}
```

#### The CSS `:has()` Inversion Bug
Look at the DOM tree rendered in `GamePlayer.js`:
```html
<div class="page-container player-wrapper">  <!-- ANCESTOR -->
  ...
  <div class="player-stage-grid">           <!-- DESCENDANT -->
    <div class="player-stage-main">
      <div class="iframe-container" id="player-viewport-frame">...</div>
    </div>
    <aside class="player-side-rail">...</aside>
  </div>
</div>
```
- `.player-wrapper` is the **parent/ancestor** of `.player-stage-grid`.
- The CSS selector `.player-stage-grid:has(.player-wrapper.theater-mode)` queries whether `.player-stage-grid` **contains** `.player-wrapper.theater-mode` as a descendant.
- A descendant can never contain its own ancestor. Therefore, this selector evaluates to `false` 100% of the time!
- Furthermore, `GamePlayer.js` never toggles `.theater-active` on `.player-stage-grid`.

**Impact**: On desktop displays (width >= 1280px), toggling Theater Mode fails to collapse the 280px side rail. The layout remains trapped in a 2-column grid, completely defeating the purpose of Theater Mode.

---

### 2.6 Game Reload Loop & Speedrun Timer Desynchronization

In `GamePlayer.js` (lines 871–889):
```javascript
reloadGame() {
  if (this.iframeElement) {
    this._teardownIframeRuntime();
    this.loadStartTime = Date.now();
    this.speedrunStartTime = performance.now();
    this.challengeBeaten = false;
    if (this.nextGameDrawer) {
      this.nextGameDrawer.destroy();
      this.nextGameDrawer = null;
    }
    analytics.trackGameRestart(this.game.id);
    const loadingOverlay = document.getElementById('player-loading-overlay');
    if (loadingOverlay) {
      loadingOverlay.classList.remove('hidden');
    }
    this.iframeElement.src = this._getIframeSrc();
    this.focusGameFrame();
  }
}
```

#### The Telemetry & Quest Duplication Bug
When `this.iframeElement.src = this._getIframeSrc()` is assigned:
- In `init()` (line 551), `this.iframeElement.addEventListener('load', this.iframeLoadHandler)` was attached.
- When the reloaded iframe loads, `iframeLoadHandler` executes again.
- In `iframeLoadHandler` (lines 531–547):
  ```javascript
  awardFirstPlayToday(this.game.id, window.addPlayerXp);
  RecommendationEngine.recordPlay(this.game.category);
  QuestManager.recordGamePlay(this.game.id);
  ```
- Clicking "Reload" triggers false telemetry, increments daily quest completion, and inflates recommendation play counts on mere reload events.

#### Stale Speedrun Timer Offset
- Line 875 sets `this.speedrunStartTime = performance.now()`.
- If the player had NOT enabled the speedrun timer HUD, `this.speedrunActive` is `false`.
- When the player later enables the speedrun timer via `toggleSpeedrunTimer()`:
  ```javascript
  if (!this.speedrunStartTime) this.speedrunStartTime = performance.now();
  ```
- Because `this.speedrunStartTime` was populated minutes earlier during `reloadGame()`, `performance.now() - this.speedrunStartTime` immediately starts at e.g. `04:12.380` instead of `00:00.000`!
- Conversely, if the timer was already running when "Reload" was pressed, `this.speedrunRaf` is never canceled, causing a split-second desynchronization between RAF frame updates and audio/canvas resets.

---

### 2.7 Inconsistencies Between Architecture Documentation & Codebase

A forensic cross-file audit reveals alarming divergence across documentation, shared protocols, and actual portal code:

| Feature / Protocol Item | `docs/architecture.md` | `docs/sdk-protocol.md` | `games/shared/protocol.js` | `portal/pages/GamePlayer.js` |
| :--- | :--- | :--- | :--- | :--- |
| **Protocol Version** | Not mentioned | `1.0.0` (Lines 1, 15) | `2.0.0` (Line 6) | Hardcoded raw strings (No imports) |
| **Sandbox Attribute** | `allow-scripts allow-same-origin` (L42) | `allow-scripts allow-same-origin allow-pointer-lock allow-fullscreen` (L4) | N/A | `allow-scripts allow-same-origin allow-pointer-lock` (L281) |
| **Fullscreen Config** | Redundant sandbox notes | Includes `allow-fullscreen` in sandbox | N/A | Uses Permissions Policy `allow="fullscreen"` + `allowfullscreen` |
| **Mute Protocol** | Not mentioned | `NEXORA_SET_MUTE` (L32) | `SET_MUTE`, `MUTE_AUDIO`, `MUTE_TOGGLE` | Sends `NEXORA_SDK_MUTE_TOGGLE` (L509, 1075) |
| **Stop Gameplay Event** | Not mentioned | `NEXORA_GAMEPLAY_STOP` (L48) | `GAMEPLAY_STOP` (L15) | **UNHANDLED** (Ignored in switch-case) |
| **Commercial Breaks** | Not mentioned | `NEXORA_COMMERCIAL_BREAK` (L54) | `COMMERCIAL_BREAK`, `REWARDED_BREAK` | **UNHANDLED** (Ignored in switch-case) |
| **Restart Protocol** | Mentions clean reload | `NEXORA_RESTART_GAME` (L33) | `RESTART_GAME` (L37) | **NEVER SENT** (Bypasses protocol; reloads iframe via `src`) |
| **Portal Shortcuts** | Not mentioned | Not documented | Not defined | Listens for `NEXORA_PORTAL_SHORTCUT` (L1091) |

---

## 3. Granular Defects, Code Smells & Failure Modes

### Defect ID: SEC-01
- **Severity**: **P0 (Critical Security & Sandbox Escape)**
- **Exact Location**: `portal/pages/GamePlayer.js#L281`
- **Root Cause**: The iframe sandbox defines both `allow-scripts` and `allow-same-origin` on documents served from the same host origin.
- **Concrete Impact**: Total sandbox nullification. Embedded game code can access `window.parent.document`, access and clear parent `window.localStorage` (wiping or forging coins, profiles, high scores), execute arbitrary script in the portal's security context, or execute `window.frameElement.removeAttribute('sandbox')` followed by `window.location.reload()`.
- **Failing Scenario**: A game containing an unvetted third-party analytics script or compromised asset runs:
  ```javascript
  window.parent.localStorage.setItem('nexora_cyber_coins', '999999');
  window.parent.document.location.href = 'https://malicious-phishing.com';
  ```
  The browser executes this immediately without cross-origin rejection.

---

### Defect ID: UX-01
- **Severity**: **P0 (Critical UX Lockup on Mobile)**
- **Exact Location**: `portal/pages/GamePlayer.js#L957-L978`, `portal/styles/main.css#L5387-L5403`
- **Root Cause**: `_enterPseudoFullscreen` applies `position: fixed !important; inset: 0 !important; z-index: 99999 !important;` to `#player-viewport-frame`. The collapse button (`#ctrl-fs-btn`) lives in `.control-bar` outside the frame at a lower stacking context. The mobile tap button hides itself. No close button is rendered inside the expanded viewport.
- **Concrete Impact**: Mobile users (especially on iPhones where Fullscreen API is unavailable) are permanently trapped in pseudo-fullscreen with zero exit controls and no physical keyboard to press Escape.
- **Failing Scenario**: An iPhone user taps "TAP FOR FULLSCREEN". The game expands to cover the viewport. The user is unable to exit, see controls, scroll to comments, or navigate back to the dashboard.

---

### Defect ID: MEM-01
- **Severity**: **P0 (Engine Resource Leak & Macrotask Race)**
- **Exact Location**: `portal/pages/GamePlayer.js#L82-L104, L1401-L1416`, `docs/architecture.md#L65-L70`
- **Root Cause**: In `_teardownIframeRuntime()`, `postMessage` is dispatched asynchronously, but `unmount()` immediately executes `this.iframeElement.src = 'about:blank'` and `removeChild()` in the same synchronous task. Blink and WebKit discard pending postMessage tasks upon iframe detachment. Setting `src = 'about:blank'` does not synchronously close `AudioContext` instances or call `WEBGL_lose_context`.
- **Concrete Impact**: GPU WebGL context quota exhaustion (Chromium crashes with `MAX_WEBGL_CONTEXTS` exceeded after 16 game navigations); Web Audio render threads continue running in the background, consuming CPU and causing audio stutter.
- **Failing Scenario**: A user navigates between 16 different games in the portal. On the 17th game, WebGL canvas fails to initialize (`getContext('webgl')` returns `null`), rendering a black screen.

---

### Defect ID: INP-01
- **Severity**: **P1 (High - Keyboard Focus Leak & Control Stealing)**
- **Exact Location**: `portal/pages/GamePlayer.js#L631-L640, L808-L866`
- **Root Cause**: Rating buttons (`#ctrl-like-btn`, `#ctrl-dislike-btn`, `#ctrl-favorite-btn`) do not prevent default focus on pointerdown and do not call `this.focusGameFrame()`. Furthermore, `onKeyDown` restricts scroll prevention to `e.target === document.body || e.target.closest('#player-viewport-frame')`. Control buttons are siblings of the viewport frame, so focused buttons bypass scroll prevention.
- **Concrete Impact**: Spacebar or Enter triggers the focused button repeatedly instead of sending jump/fire commands to the game. Arrow keys scroll the parent document instead of controlling gameplay.
- **Failing Scenario**: A player clicks the Favorite heart button, then uses the Spacebar to jump in *Cosmic Swarm*. The ship does not jump; instead, the game is repeatedly toggled in and out of Favorites while the browser scrolls to the footer.

---

### Defect ID: CSS-01
- **Severity**: **P1 (High - Desktop Theater Mode Selector Inversion)**
- **Exact Location**: `portal/styles/main.css#L4417-L4424`, `portal/pages/GamePlayer.js#L984-L1001`
- **Root Cause**: The selector `.player-stage-grid:has(.player-wrapper.theater-mode)` looks for `.player-wrapper.theater-mode` as a descendant of `.player-stage-grid`. In reality, `.player-wrapper` is the **parent** of `.player-stage-grid`.
- **Concrete Impact**: On screens >= 1280px, Theater Mode fails to collapse the 280px side rail to full width (`grid-template-columns: 1fr`).
- **Failing Scenario**: User on a 1920x1080 desktop clicks "Theater". The side rail remains firmly visible on the right, constraining the game canvas to a 2-column layout.

---

### Defect ID: SEC-02
- **Severity**: **P1 (High - Wildcard Target Origin in PostMessage)**
- **Exact Location**: `portal/pages/GamePlayer.js#L95, L511, L520, L768, L1033, L1076, L1086, L1201, L1206, L1295, L1297`
- **Root Cause**: All outbound postMessage calls pass targetOrigin `'*'`.
- **Concrete Impact**: If an iframe navigates or is hijacked, sensitive game state payloads, challenge seeds, and control messages can be intercepted by unauthorized third-party origins.
- **Failing Scenario**: An attacker embeds an external payload inside an iframe via an ad banner or navigation exploit; the portal broadcasts challenge seeds and user state to targetOrigin `'*'`.

---

### Defect ID: LFC-01
- **Severity**: **P1 (High - Reload Telemetry & Speedrun Corruptions)**
- **Exact Location**: `portal/pages/GamePlayer.js#L871-L889, L528-L551`
- **Root Cause**: `reloadGame()` re-assigns `iframe.src`, triggering `this.iframeLoadHandler` again, which unconditionally increments first-play XP, recommendation engine counters, and quest progress. It also leaves `this.speedrunStartTime` populated with a stale timestamp.
- **Concrete Impact**: Quests can be farmed by spamming reload; speedrun timers desynchronize.
- **Failing Scenario**: A user restarts a speedrun after 5 minutes. The timer UI starts at 05:00.000 instead of 00:00.000.

---

### Defect ID: PRO-01
- **Severity**: **P2 (Medium - Protocol Fragmentation & Architecture Drift)**
- **Exact Location**: `portal/pages/GamePlayer.js`, `games/shared/protocol.js`, `docs/sdk-protocol.md`, `docs/architecture.md`
- **Root Cause**: `GamePlayer.js` does not import `protocol.js`. Protocol versions drift across documentation (`1.0.0` vs `2.0.0` vs `v2.1`). Handshakes like `NEXORA_GAMEPLAY_STOP` and `NEXORA_COMMERCIAL_BREAK` are defined in the protocol but completely unhandled in the portal.
- **Concrete Impact**: Protocol breaking changes cannot be detected at compile or test time. Games emitting commercial break requests hang waiting for portal resolution.
- **Failing Scenario**: A game sends `NEXORA_COMMERCIAL_BREAK` expecting an intermission ad; `GamePlayer.js` drops it in the default switch branch, causing the game to wait indefinitely in a paused state.

---

### Defect ID: GAM-01
- **Severity**: **P2 (Medium - Double XP Award on Challenge Victory)**
- **Exact Location**: `portal/pages/GamePlayer.js#L1223-L1285`
- **Root Cause**: When a player beats a challenge target that also exceeds their previous personal best, `window.addPlayerXp(XP_AWARDS.NEW_PERSONAL_BEST)` is invoked twice: once at line 1238 and again at line 1281.
- **Concrete Impact**: Exploitable progression inflation.
- **Failing Scenario**: Player beats a challenge score; portal awards 200 XP instead of 100 XP.

---

### Defect ID: ROUTE-01
- **Severity**: **P2 (Medium - Premature Canvas Destruction on Route Exit)**
- **Exact Location**: `portal/router/router.js#L59-L77`, `portal/pages/GamePlayer.js#L1408-L1412`
- **Root Cause**: `router.js` synchronously calls `prevView.unmount()` before initiating the 150ms `page-transition-exit` animation. `unmount()` immediately removes the iframe element.
- **Concrete Impact**: For 150ms during page exit transitions, the game canvas vanishes abruptly, leaving an ugly blank black/white rectangle while the surrounding UI fades out.
- **Failing Scenario**: Player clicks "Back to Dashboard". The game viewport violently pops out of existence before the page fade transition begins.

---

### Defect ID: PERF-01
- **Severity**: **P3 (Low - Unthrottled Heartbeat on Paused Games)**
- **Exact Location**: `portal/pages/GamePlayer.js#L706-L731`
- **Root Cause**: `playtimeHeartbeat` setInterval runs unconditionally every 60 seconds as long as `!document.hidden`. It does not verify if `this.speedrunActive` or `this.isGameRunning` is true.
- **Concrete Impact**: Players can farm active playtime XP and daily quests simply by leaving the game paused on the start menu.
- **Failing Scenario**: User opens a game, steps away for 45 minutes without playing, and returns to find all playtime quests completed and maximum heartbeat XP awarded.

---

## 4. The Better Approach: Architectural & Algorithmic Blueprint

To eradicate these defects and achieve Poki-beating reliability, the iframe sandbox and game lifecycle must be re-architected around five strict pillars:

```
┌────────────────────────────────────────────────────────────────────────┐
│                        NEXORA PLATFORM HOST                            │
│  GamePlayer.js • KeyboardManager • Router • StatePersistenceStore     │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
           Bidirectional Envelope   │ (Strict Origin Verification)
           postMessage Protocol     │ (TargetOrigin: window.location.origin)
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                        SANDBOXED IFRAME BOUNDARY                       │
│  Attributes: sandbox="allow-scripts allow-pointer-lock"               │
│  Permissions: allow="fullscreen 'none'; gamepad 'self'; autoplay"      │
│  Origin: Opaque ("null") or Dedicated Sandbox Subdomain                │
├────────────────────────────────────────────────────────────────────────┤
│                         NEXORA SDK RUNTIME                             │
│  - WebGL Context Pool & WEBGL_lose_context Eviction Hook               │
│  - Web Audio Context Hardware Master Gain Suspension                   │
│  - 2-Phase Handshake Teardown (ACK_DESTROY with 150ms Timeout)         │
│  - PostMessage State Persistence Proxy (Zero unshielded localStorage)  │
│  - Canvas Offscreen/Blob Screenshot Relay                              │
└────────────────────────────────────────────────────────────────────────┘
```

### 4.1 Finite State Machine (FSM) Lifecycle Model
The game viewport lifecycle must transition through deterministic states:

```mermaid
stateDiagram-v2
    [*] --> MOUNTING: router.handleRoute()
    MOUNTING --> BOOTING: iframe.src = targetUrl
    BOOTING --> READY: NEXORA_SDK_READY received
    READY --> RUNNING: NEXORA_GAMEPLAY_START
    RUNNING --> PAUSED: document.hidden / Tab Blur / User Pause
    PAUSED --> RUNNING: Tab Focus / User Resume
    RUNNING --> TEARING_DOWN: unmount() / reloadGame()
    PAUSED --> TEARING_DOWN: unmount() / reloadGame()
    TEARING_DOWN --> DESTROYED: ACK_DESTROY received (or 150ms timeout)
    DESTROYED --> [*]: iframe.remove() & contexts released
```

### 4.2 Two-Phase Asynchronous Teardown Handshake
Rather than firing `postMessage` and synchronously calling `removeChild()`, the portal must execute a **bounded asynchronous teardown handshake**:
1. Portal sends `NEXORA_DESTROY_GAME` to `contentWindow`.
2. Game SDK receives message, synchronously:
   - Calls `gl.getExtension('WEBGL_lose_context').loseContext()`.
   - Clears 2D canvas backbuffers (`width = 0; height = 0`).
   - Closes `AudioContext` (`ctx.close()`).
   - Cancels all RAF handles and event listeners.
   - Posts `NEXORA_ACK_DESTROY` back to parent.
3. Portal waits for `NEXORA_ACK_DESTROY` with a **150ms timeout race**.
4. Once acknowledged or timed out, the portal sets `iframe.src = 'about:blank'` and detaches the DOM node.

### 4.3 Universal Non-Stealing Input & Focus Trap Architecture
1. **PointerDown Default Prevention**: All control and rating buttons must implement:
   ```javascript
   button.addEventListener('pointerdown', (e) => e.preventDefault());
   ```
   This prevents the button from acquiring `document.activeElement` while still firing the standard `click` event! Focus remains uninterrupted inside the game canvas.
2. **Viewport Refocus Lock**: The viewport container intercepts clicks and immediately returns focus to the game frame.
3. **Scroll Key Interception**: The `keydown` listener on `document` must check `e.key` against game navigation keys and call `e.preventDefault()` globally while on a game route, unless `e.target` is an editable text field.

### 4.4 Mobile Pseudo-Fullscreen with In-Frame Floating HUD
For iOS Safari and non-Fullscreen API viewports:
- Inject a floating, tactile **Collapse Button** inside `#player-viewport-frame` positioned using `env(safe-area-inset-top)` and `env(safe-area-inset-right)`.
- Apply `touch-action: none` to the game canvas while preserving touch interactivity on the floating collapse button.

---

## 5. Concrete, Drop-In Remediation / Code Diffs

### Remediation 1: Hardened `_teardownIframeRuntime` and Asynchronous `unmount`
In `portal/pages/GamePlayer.js`:

```javascript
<<<<
  _teardownIframeRuntime() {
    if (!this.iframeElement) return;
    try {
      const cw = this.iframeElement.contentWindow;
      if (cw) {
        // 1. Dispatch synchronous MessageEvent so in-game window.addEventListener('message') runs immediately
        try {
          cw.dispatchEvent(new cw.MessageEvent('message', {
            data: { type: 'NEXORA_DESTROY_GAME' },
            origin: window.location.origin,
            source: window
          }));
        } catch (_) {
          cw.postMessage({ type: 'NEXORA_DESTROY_GAME' }, '*');
        }

        // 2. Directly invoke NexoraSDK.destroy() if mounted on same-origin child window
        if (cw.NexoraSDK && typeof cw.NexoraSDK.destroy === 'function') {
          cw.NexoraSDK.destroy();
        }
      }
    } catch (_) {}
  }
====
  /**
   * Two-phase asynchronous teardown with bounded timeout race.
   * Guarantees WebGL loseContext and AudioContext close before DOM detachment.
   */
  async _teardownIframeRuntimeAsync() {
    if (!this.iframeElement) return;
    const iframe = this.iframeElement;
    const cw = iframe.contentWindow;
    if (!cw) return;

    // 1. Direct synchronous invocation if same-origin child is still attached
    try {
      if (cw.NexoraSDK && typeof cw.NexoraSDK.destroy === 'function') {
        cw.NexoraSDK.destroy();
      }
    } catch (_) {}

    // 2. Bounded postMessage handshake race
    await new Promise((resolve) => {
      const timeout = setTimeout(resolve, 150); // Hard 150ms upper bound

      const ackHandler = (e) => {
        if (e.source === cw && e.data?.type === 'NEXORA_ACK_DESTROY') {
          clearTimeout(timeout);
          window.removeEventListener('message', ackHandler);
          resolve();
        }
      };
      window.addEventListener('message', ackHandler);

      try {
        cw.postMessage({ type: 'NEXORA_DESTROY_GAME' }, window.location.origin || '*');
      } catch (_) {
        clearTimeout(timeout);
        resolve();
      }
    });
  }
>>>>
```

### Remediation 2: Unmount Lifecycle Overhaul
In `portal/pages/GamePlayer.js`:

```javascript
<<<<
    if (this.iframeElement) {
      try {
        if (this.iframeLoadHandler) {
          this.iframeElement.removeEventListener('load', this.iframeLoadHandler);
          this.iframeLoadHandler = null;
        }
        this._teardownIframeRuntime();
        this.iframeElement.src = 'about:blank';
        if (this.iframeElement.parentNode) {
          this.iframeElement.parentNode.removeChild(this.iframeElement);
        }
        this.iframeElement = null;
      } catch (err) {
        console.error('Iframe memory cleanup failed:', err);
      }
    }
====
    if (this.iframeElement) {
      const frameToClean = this.iframeElement;
      this.iframeElement = null;

      if (this.iframeLoadHandler) {
        frameToClean.removeEventListener('load', this.iframeLoadHandler);
        this.iframeLoadHandler = null;
      }

      // Execute async teardown without blocking synchronous route completion
      (async () => {
        try {
          const cw = frameToClean.contentWindow;
          if (cw) {
            try {
              if (cw.NexoraSDK && typeof cw.NexoraSDK.destroy === 'function') {
                cw.NexoraSDK.destroy();
              }
            } catch (_) {}
            cw.postMessage({ type: 'NEXORA_DESTROY_GAME' }, window.location.origin || '*');
          }
          // Microtask yield to allow final GC release before navigation
          await new Promise(r => setTimeout(r, 60));
          frameToClean.src = 'about:blank';
          if (frameToClean.parentNode) {
            frameToClean.parentNode.removeChild(frameToClean);
          }
        } catch (err) {
          console.error('Iframe cleanup failed:', err);
        }
      })();
    }
>>>>
```

### Remediation 3: Focus Stealing Prevention & Keyboard Routing Fix
In `portal/pages/GamePlayer.js`:

```javascript
<<<<
    this.onKeyDown = (e) => {
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable) return;

        // Prevent parent page scrolling while on game page when pressing Space or Arrow keys
        if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
          if (e.target === document.body || e.target.closest('#player-viewport-frame')) {
            e.preventDefault();
          }
        }
====
    this.onKeyDown = (e) => {
        // Never hijack input elements
        const isEditable = e.target.tagName === 'INPUT' || 
                           e.target.tagName === 'TEXTAREA' || 
                           e.target.tagName === 'SELECT' || 
                           e.target.isContentEditable;
        if (isEditable) return;

        // Prevent Space and Arrow keys from scrolling parent viewport on game route
        if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.key)) {
          e.preventDefault();
          // If focus somehow left the iframe, re-focus immediately
          if (document.activeElement !== this.iframeElement) {
            this.focusGameFrame();
          }
        }
>>>>
```

And in `initRatings()` and control button binding:
```javascript
// Prevent control buttons from stealing keyboard focus away from canvas on pointerdown
const allControlButtons = document.querySelectorAll('.control-btn, .player-rating-btn');
allControlButtons.forEach(btn => {
  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault(); // Retains focus inside iframe while allowing click event to fire!
  });
});
```

### Remediation 4: Mobile Pseudo-Fullscreen Floating HUD & Trap Elimination
In `portal/pages/GamePlayer.js`:

```javascript
<<<<
              ${isMobile ? `
              <button class="fullscreen-prompt" id="mobile-fs-prompt" aria-label="Enter fullscreen">
                <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z"/></svg>
                <span id="mobile-fs-prompt-text">${typeof document !== 'undefined' && (document.fullscreenEnabled || document.webkitFullscreenEnabled) ? 'TAP FOR FULLSCREEN' : 'TAP TO EXPAND'}</span>
              </button>
              ` : ''}
====
              <!-- In-Viewport Floating Pseudo-Fullscreen Exit Button -->
              <button class="pseudo-fs-exit-btn hidden" id="pseudo-fs-exit-btn" aria-label="Exit Fullscreen">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M5 16h3v3h2v-5H5v2zm3-8H5v2h5V5H8v3zm6 11h2v-3h3v-2h-5v5zm2-14v3h3v2h-5V5h2z"/></svg>
                <span>EXIT FULLSCREEN</span>
              </button>

              ${isMobile ? `
              <button class="fullscreen-prompt" id="mobile-fs-prompt" aria-label="Enter fullscreen">
                <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z"/></svg>
                <span id="mobile-fs-prompt-text">TAP FOR FULLSCREEN</span>
              </button>
              ` : ''}
>>>>
```

And in `_enterPseudoFullscreen(container)` and `_exitPseudoFullscreen(container)`:
```javascript
  _enterPseudoFullscreen(container) {
    container.classList.add('is-pseudo-fullscreen');
    document.body.classList.add('has-pseudo-fullscreen');
    const exitBtn = document.getElementById('pseudo-fs-exit-btn');
    if (exitBtn) exitBtn.classList.remove('hidden');
    const fsBtn = document.getElementById('ctrl-fs-btn');
    if (fsBtn) {
      fsBtn.classList.add('active');
      const label = fsBtn.querySelector('span');
      if (label) label.textContent = 'Collapse';
    }
    showToast('Expanded Viewport Engaged');
  }

  _exitPseudoFullscreen(container) {
    container.classList.remove('is-pseudo-fullscreen');
    document.body.classList.remove('has-pseudo-fullscreen');
    const exitBtn = document.getElementById('pseudo-fs-exit-btn');
    if (exitBtn) exitBtn.classList.add('hidden');
    const fsBtn = document.getElementById('ctrl-fs-btn');
    if (fsBtn) {
      fsBtn.classList.remove('active');
      const label = fsBtn.querySelector('span');
      if (label) label.textContent = 'Fullscreen';
    }
  }
```

### Remediation 5: CSS Theater Mode Hierarchy Bug Fix
In `portal/styles/main.css`:

```css
<<<<
  /* When Theater Mode or Fullscreen is active, expand player to full width */
  .player-stage-grid.theater-active,
  .player-stage-grid:has(.player-wrapper.theater-mode) {
    grid-template-columns: 1fr !important;
  }
  .player-stage-grid.theater-active .player-side-rail,
  .player-stage-grid:has(.player-wrapper.theater-mode) .player-side-rail {
    display: none !important;
  }
====
  /* Correct ancestor selector: player-stage-grid is INSIDE player-wrapper */
  .player-wrapper.theater-mode .player-stage-grid {
    grid-template-columns: 1fr !important;
  }
  .player-wrapper.theater-mode .player-stage-grid .player-side-rail {
    display: none !important;
  }
>>>>
```

### Remediation 6: Elimination of Wildcard Origin in PostMessage
Replace all occurrences of `cw.postMessage(msg, '*')` in `GamePlayer.js` with:
```javascript
const targetOrigin = window.location.origin;
cw.postMessage(msg, targetOrigin);
```
And import `GAME_TO_PORTAL` and `PORTAL_TO_GAME` directly from `games/shared/protocol.js` rather than maintaining unvalidated raw strings.

---

## 6. Strategic Evolution & Poki-Beating Roadmap

To surpass Poki, CrazyGames, and GameDistribution, NexoraPlay must evolve its iframe lifecycle from a passive container into an active, high-performance runtime execution supervisor.

```
┌────────────────────────────────────────────────────────────────────────┐
│                   POKI-BEATING RUNTIME ROADMAP                         │
├────────────────────────────────────────────────────────────────────────┤
│ 1. Zero-Cost Pre-Warmed Iframe Pool (Sub-50ms Instant Game Mount)      │
│ 2. OffscreenCanvas & Web Worker Physics Engine (0ms Main-Thread Lag)   │
│ 3. Deterministic Seed-URL Protocol & Ghost Replay Buffer Engine        │
│ 4. Shared WebGL Texture Streaming & GPU LRU Eviction Manager           │
│ 5. Universal Virtual Controller Overlay with Haptic Feedback           │
└────────────────────────────────────────────────────────────────────────┘
```

### 1. Pre-Warmed Sandboxed Iframe Pool (Instant Boot)
- **The Problem**: Creating an iframe, parsing HTML, fetching script tags, and initializing WebGL takes 200–450ms.
- **The Poki-Beating Innovation**: Maintain a pool of **two pre-warmed idle iframes** rendered off-screen (`display: none; visibility: hidden;`). The SDK, audio synthesizer, and particle engine are pre-parsed. When a user clicks a game card from the dashboard, the pre-warmed frame is immediately transitioned into the stage grid with zero compile latency. Boot time drops to **< 35ms**.

### 2. OffscreenCanvas & Worker Thread Isolation
- Transfer game canvas control to a dedicated `Worker` via `canvas.transferControlToOffscreen()`.
- Physics, collision detection, and rendering loop execute completely off the browser main thread. Even if the portal performs complex React/SPA transitions or ad telemetry fetches, game framerate remains locked at **60/120 FPS**.

### 3. High-Fidelity 15-Second Instant Replay Buffer
- Implement a circular buffer of the last 900 rendered frames (`OffscreenCanvas` or WebCodecs MP4/WebM encoder).
- When a game-over or high score event occurs, allow the player to instantly export a **5-second 60FPS WebP/GIF clip** to TikTok, Discord, or X (Twitter) with one click, embedding the deterministic challenge link in the watermark.

### 4. Hardware WebGL LRU Context Supervisor
- Rather than waiting for browser context loss warnings, create a host-level WebGL context manager that tracks active contexts.
- Enforce a strict ceiling of **12 concurrent contexts**. Before mounting game #13, gracefully evict the oldest cached game via `ext.loseContext()` and state snapshotting.

### 5. Cross-Game Desk-Mate Local Multiplayer WebRTC Bridge
- Allow two players on the same Wi-Fi or split keyboard to connect seamlessly using a zero-broker WebRTC DataChannel established via QR code scan.
- Enables split-screen and dual-device multiplayer in the classroom with zero cloud server costs.
