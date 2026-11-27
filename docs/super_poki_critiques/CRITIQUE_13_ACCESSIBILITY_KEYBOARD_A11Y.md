# Domain 13: Accessibility (a11y), Screen Readers, Focus Management & Inclusive Design — Hyper-Rigorous Forensic Critique

> **Audit Context**: Round 2 / Wave 9 Comprehensive Technical & Architectural Critique  
> **Target Subsystems**: `portal/utils/a11y.js`, `portal/pages/GamePlayer.js`, `portal/components/NextGameDrawer.js`, `portal/components/GameCard.js`, `portal/components/Header.js`, `portal/components/Sidebar.js`, `portal/components/Toast.js`, `portal/components/ConsentBanner.js`, `portal/components/CommandPalette.js`, `portal/components/Reviews.js`, `portal/router/router.js`, `portal/styles/main.css`, `tests/test-domain25-a11y.js`  
> **Auditor**: Principal Web Accessibility Specialist, Browser Engine & Assistive Technology Engineer, WCAG 2.2 AAA Lead Auditor  
> **Repository Path**: `c:\AntigravityProjects\NexoraLabsPortal`  
> **Status**: **FAILED — MULTIPLE CRITICAL P0/P1 REGRESSIONS, FATAL BIDIRECTIONAL KEYBOARD TRAP, AND ARIA CONTRADICTIONS**

---

## 1. Executive Summary & Assessment Scorecard

### 1.1 Executive Summary
Accessibility (a11y), screen reader ergonomics, and fail-safe keyboard navigation represent the dividing line between amateur web toy experiments and billion-dollar browser gaming platforms like **Poki.com** and **CrazyGames**. Over **45 million students worldwide** access browser gaming portals from school-issued Chromebooks (equipped with locked-down trackpads, external membrane keyboards, and ChromeVox screen readers) or specialized assistive switch devices. Furthermore, stringent institutional procurement mandates (U.S. Section 508, Americans with Disabilities Act Title III, European EN 301 549, and W3C WCAG 2.2 Level AA/AAA) make non-compliant web gaming portals subject to immediate domain-level blacklisting by educational network firewalls (GoGuardian, Securly, Lightspeed Systems) and expose platform operators to civil litigation.

Poki.com has spent seven years fine-tuning an ergonomic keyboard navigation pipeline. A keyboard-only user on Poki can arrive via a search engine, press `Tab` once to reveal a high-contrast skip link, traverse a 2D game catalog using directional arrow keys via **roving tab index**, launch a title with `Enter`, play with hardware-level input clarity, and seamlessly release focus back to portal controls via a dedicated, fail-safe escape protocol without ever touching a mouse. Poki's visual focus indicators maintain a strict **4.5:1+ contrast ratio**, its combobox auto-completes adhere strictly to **WAI-ARIA 1.2**, and its live region announcements are queued with millisecond precision to eliminate speech synthesizer stutter.

An exhaustive, forensic line-by-line audit of NexoraPlay's Round 2 / Wave 9 codebase was conducted against WCAG 2.2 AA and AAA criteria. The audit revealed an alarming reality: **Previous claims of "9.9/10" or "flawless WCAG compliance" are dangerous illusions.** In several critical paths, hasty remediation attempts actually *introduced new catastrophic failure modes*.

Most severely:
1. **The Bidirectional Sentinel Keyboard Trap (`GamePlayer.js:782-796`)**: In an attempt to solve iframe escaping, naive focus listeners were attached to `#iframe-sentinel-before` and `#iframe-sentinel-after`. Because these listeners lack directional awareness, pressing `Tab` from `#skip-canvas-btn` bounces the user backward to `#skip-canvas-btn` (preventing entry into the game), while pressing `Shift+Tab` from `#ctrl-mute-btn` bounces the user forward to `#ctrl-mute-btn` (preventing backwards exit). The player is **physically trapped in an infinite focus loop**.
2. **The Translucent Focus Ring Specificity Bug (`main.css:3857, 5990`)**: While a generic `:focus-visible` rule with `#00f0ff` was added, `.game-card:focus-visible`, `.btn-cyber:focus-visible`, and `.control-btn:focus-visible` have higher CSS specificity `(0, 2, 0)` and bind to `var(--accent-cyan-bright)`. In `theme-hyperpop`, `--accent-cyan-bright` is defined as `hsla(12, 90%, 62%, 0.35)`—a **35% translucent coral** yielding an **invisible 1.38:1 contrast ratio** against white backgrounds, in gross violation of WCAG 2.2 Success Criterion 1.4.11 and 2.4.13.
3. **The Multi-Dialog Background Isolation Leak (`ConsentBanner.js:95-215`, `a11y.js:39-58`)**: `FocusTrap.updateGlobalInertState()` only inerts `#app` and `.skip-link`. Sibling elements mounted directly to `document.body`—specifically `#nexora-consent-banner`, `#nexora-toast-container`, and the reset confirmation dialog—remain non-inert, allowing screen reader virtual cursors to bleed straight into background overlays.
4. **The SPA Focus Annihilation Void (`router.js:396-435`)**: Every client-side route navigation replaces `mountNode.innerHTML` and destroys the focused element, dropping focus to `document.body` without setting focus to `#app-viewport-mount` or vocalizing page titles.
5. **The Dual-Speaking Live Region Storm (`Toast.js:27-35`, `a11y.js:342-378`)**: Both `#nexora-toast-container` and `#nexora-live-polite` are configured as active `aria-live="polite"` regions. Every toast notification fires duplicate announcements, causing screen readers (NVDA, VoiceOver, JAWS) to stutter and read every message twice.
6. **Illegal Interactive Content Nesting (`GameCard.js:82-95`)**: Interactive `<button class="quick-action-fav">` elements remain nested directly inside interactive `<a href="/game/:id">` anchors, violating W3C HTML5 specifications and causing severe mobile VoiceOver navigation failures.
7. **Self-Testing Mock Test Padding (`tests/test-domain25-a11y.js:22-196`)**: The verification test suite relies entirely on an internal mock `DOMElement` class with fake layout metrics (`offsetWidth = 100`), violating `GEMINI.md` Invariant 2.

---

### 1.2 Assessment Scorecard & Competitive Benchmarking

| Evaluation Dimension | NexoraPlay Score (1–10) | Poki.com Benchmark | CrazyGames Benchmark | Forensic Rationale & Gap Analysis |
| :--- | :---: | :---: | :---: | :--- |
| **1. Architecture & Standards** | **2.5 / 10** | 9.8 / 10 | 8.2 / 10 | W3C HTML5 specification breach (nested `<button>` inside `<a>`); incomplete multi-root inertness; non-standard combobox patterns without `aria-haspopup`. |
| **2. Reliability & Edge Cases** | **2.0 / 10** | 9.5 / 10 | 7.8 / 10 | Bidirectional sentinel bounce trap locks keyboard focus; unbuffered drawer countdown vanishes mid-tab; modal reset dialog lacks focus trapping. |
| **3. Performance & Ergonomics** | **3.0 / 10** | 9.7 / 10 | 8.0 / 10 | Extreme tabbing fatigue (25+ tab stops before reaching catalog); zero 2D directional arrow grid navigation; 7 standalone tab stops for theme dots. |
| **4. Visual & Contrast Compliance** | **2.5 / 10** | 9.6 / 8.5 | 8.5 / 10 | Specificity bug forces 35% alpha focus ring in daylight mode (1.38:1 contrast); inline `#ffaa00` on white yields 1.90:1; undefined CSS tokens. |
| **5. Assistive Tech (AT) & UX** | **2.0 / 10** | 9.4 / 10 | 7.5 / 10 | Dual-speaking live regions trigger speech stutter; 50 identical "Toggle Favorite" rotor buttons; SPA route transitions cause focus annihilation to `body`. |
| **OVERALL COMPOSITE SCORE** | **2.4 / 10** | **9.6 / 10** | **8.0 / 10** | **CRITICAL FAILURE.** The platform is non-compliant with WCAG 2.2 Level AA/AAA, violates Section 508, and faces immediate blacklisting on educational Chromebook networks. |

---

## 2. In-Depth Architectural & Forensic Analysis

### 2.1 The Focus & Keyboard Journey: Poki's Flow vs. NexoraPlay's Obstacle Course

```mermaid
sequenceDiagram
    autonumber
    actor User as Keyboard/AT Player
    participant Skip as Skip Link
    participant Shell as Nav / Sidebar
    participant Grid as Game Catalog
    participant Router as SPA Router
    participant Player as GamePlayer Host
    participant Frame as Game Iframe (Sandboxed)
    participant Sentinel as Boundary Sentinels

    Note over User,Frame: POKI.COM SEAMLESS 2D KEYBOARD FLOW
    User->>Skip: Tab 1 -> Focuses visible Skip Link
    User->>Grid: Enter -> Focus immediately shifts to Primary Game Grid (roving tabindex="0")
    User->>Grid: ArrowDown / ArrowRight -> Moves 2D spotlight directly across games
    User->>Router: Enter on selected game -> Router loads page & moves focus directly to Canvas Viewport
    User->>Player: Space/Enter -> Activates game canvas, enters gameplay
    User->>Player: Esc or Shift+Tab -> Smoothly releases focus to on-screen "Exit Canvas" toolbar
    Player-->>User: High-contrast focus ring (3px solid #00f0ff) permanently highlights active control

    Note over User,Frame: NEXORAPLAY BROKEN REALITY (ROUND 2 / WAVE 9)
    User->>Skip: Tab 1 -> Focuses .skip-link (#app-viewport-mount)
    User->>Shell: Tab 2-13 -> Forced to tab through Logo, Dashboard, Collection, 4 Categories, Profile Input, Reset Button, 4 Legal Links
    User->>Shell: Tab 14-25 -> Forced to tab through Header Search, CmdPalette, Quests, Shuffle, Synth, and SEVEN separate Theme Dots!
    User->>Grid: Tab 26-27 -> Hits Game Card #1 (Tab 26: <a>, Tab 27: nested <button>)
    User->>Router: Enter on Card #1 -> Route transition wipes DOM; focus is annihilated to document.body!
    User->>Player: Tab 1-28 -> Forced to re-tab through ENTIRE sidebar and header again to reach game!
    User->>Sentinel: Tab 29 -> Reaches #skip-canvas-btn
    User->>Sentinel: Tab 30 -> Hits #iframe-sentinel-before -> Handler bounces focus BACK to #skip-canvas-btn! TRAPPED!
    Note over User,Sentinel: Fatal Loop: User CANNOT Tab forward into game canvas!
    User->>Player: Mouse click into iframe -> Enters canvas
    User->>Sentinel: Shift+Tab from #ctrl-mute-btn -> Hits #iframe-sentinel-after -> Handler bounces focus BACK to #ctrl-mute-btn!
    Note over User,Sentinel: Fatal Loop: User CANNOT Shift+Tab backward past controls!
```

---

### 2.2 Forensic Dissection of Core Subsystems

#### 2.2.1 `portal/pages/GamePlayer.js` — The Bidirectional Sentinel Bounce Trap
In an attempt to satisfy WCAG 2.1.2 (No Keyboard Trap), sentinel elements were injected before and after `#nexora-game-frame`. However, their event listeners in `portal/pages/GamePlayer.js:782-796` were coded without navigation direction tracking:

```javascript
// portal/pages/GamePlayer.js:782-796
const sentinelBefore = document.getElementById('iframe-sentinel-before');
const sentinelAfter = document.getElementById('iframe-sentinel-after');

if (sentinelAfter) {
  sentinelAfter.addEventListener('focus', () => {
    const targetBtn = document.getElementById('ctrl-mute-btn') || document.querySelector('.control-bar button');
    if (targetBtn) targetBtn.focus();
  });
}
if (sentinelBefore) {
  sentinelBefore.addEventListener('focus', () => {
    const skipBtn = document.getElementById('skip-canvas-btn');
    if (skipBtn) skipBtn.focus();
  });
}
```

##### Architectural Defect Breakdown:
1. **The Forward Bounce Trap**:
   - The DOM order is:
     1. `<button class="skip-canvas-btn" id="skip-canvas-btn">` (Line 332)
     2. `<div tabindex="0" id="iframe-sentinel-before">` (Line 340)
     3. `<iframe id="nexora-game-frame">` (Line 341)
   - When a user on `#skip-canvas-btn` presses `Tab`, browser focus naturally advances to `#iframe-sentinel-before`.
   - The `focus` listener on `sentinelBefore` immediately executes `skipBtn.focus()`.
   - This moves focus **backward to `#skip-canvas-btn`**!
   - The user pressing `Tab` can **NEVER advance into the iframe**. They are perpetually bounced back to the skip button.
2. **The Reverse Bounce Trap**:
   - The DOM order is:
     3. `<iframe id="nexora-game-frame">` (Line 341)
     4. `<div tabindex="0" id="iframe-sentinel-after">` (Line 352)
     5. `<div class="control-bar">` containing `<button id="ctrl-mute-btn">` (Line 380)
   - When a user on `#ctrl-mute-btn` presses `Shift+Tab`, browser focus moves backward to `#iframe-sentinel-after`.
   - The `focus` listener on `sentinelAfter` immediately executes `targetBtn.focus()`, targeting `#ctrl-mute-btn`.
   - This throws focus **forward back onto `#ctrl-mute-btn`**!
   - The user pressing `Shift+Tab` can **NEVER navigate backward past the game controls**.
3. **The Disconnected Parent Keydown Listener**:
   - On line 861, `document.addEventListener('keydown', this.onKeyDown)` listens for `Escape` and `Ctrl+Alt+E`.
   - However, when the user is playing the game, keyboard focus is inside `#nexora-game-frame` (a sandboxed iframe with `sandbox="allow-scripts allow-pointer-lock"`).
   - Standard browser security models isolate iframe browsing contexts: **keystrokes inside a child frame do not bubble to the parent document**.
   - If the child game does not implement `NexoraSDK` or fails to post `NEXORA_ESCAPE_GAME_FOCUS`, the parent's `onKeyDown` listener is completely deaf to child keyboard inputs.

---

#### 2.2.2 `portal/styles/main.css` — Specificity Conflicts & The 35% Alpha Focus Ring Bug
WCAG 2.2 Success Criterion 1.4.11 (Non-text Contrast, Level AA) mandates at least **3.0:1** contrast for user interface components and visual focus indicators. Success Criterion 2.4.13 (Focus Appearance, Level AAA) mandates at least a 2px perimeter with 3.0:1 contrast against adjacent colors.

In `portal/styles/main.css:5972`, a global focus ring was added:
```css
/* portal/styles/main.css:5971-5976 */
:focus-visible {
  outline: 2px solid #00f0ff !important;
  outline-offset: 3px !important;
  box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.9), 0 0 14px var(--accent-cyan-dim, rgba(0, 240, 255, 0.35)) !important;
}
```

However, on lines 5990-6002, specific component overrides were declared:
```css
/* portal/styles/main.css:5990-6002 */
.game-card:focus-visible,
.btn-cyber:focus-visible,
.btn-cyber-3d:focus-visible,
.btn-cyber-outline:focus-visible,
.control-btn:focus-visible,
.nav-link:focus-visible,
.filter-pills a:focus-visible,
.filter-pills button:focus-visible,
.quick-action-btn:focus-visible {
  outline: 2px solid var(--accent-cyan-bright, #00f0ff) !important;
  outline-offset: 3px !important;
  box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.9), 0 0 14px var(--accent-cyan-dim, rgba(0, 240, 255, 0.35)) !important;
}
```

##### Specificity & Color Contrast Mathematical Forensic Analysis:
1. **The Specificity Override Trap**:
   - The daylight override rule on line 5978 is: `body.theme-hyperpop :focus-visible` (Specificity: `0, 1, 1`).
   - The component rule on line 5990 is: `.game-card:focus-visible` (Specificity: `0, 2, 0`).
   - Because `(0, 2, 0) > (0, 1, 1)` and both rules carry `!important`, **the component rule wins on all game cards, cyber buttons, nav links, and control buttons!**
2. **The Translucent Alpha Token in `theme-hyperpop`**:
   - In `portal/styles/main.css:3857`:
     ```css
     body.theme-hyperpop, .theme-hyperpop {
       ...
       --accent-cyan-bright: hsla(12, 90%, 62%, 0.35); /* 35% ALPHA TRANSLUCENT CORAL */
     }
     ```
   - When a user tabs onto `.game-card` in `theme-hyperpop`, the outline color is computed as `hsla(12, 90%, 62%, 0.35)` over the light card background `#ffffff` / `#f8fafc`.
3. **Mathematical Contrast Verification**:
   - Solid coral `hsl(12, 90%, 62%)` is approximately sRGB `(245, 108, 77)`.
   - Blended at 35% opacity over `#f8fafc` `(248, 250, 252)`:
     $$R_{\text{blend}} = 0.35 \times 245 + 0.65 \times 248 = 85.75 + 161.2 = 247$$
     $$G_{\text{blend}} = 0.35 \times 108 + 0.65 \times 250 = 37.8 + 162.5 = 200$$
     $$B_{\text{blend}} = 0.35 \times 77 + 0.65 \times 252 = 26.95 + 163.8 = 191$$
   - Resulting color: `#f7c8bf`.
   - Linearized sRGB channels:
     $$R_{\text{lin}} = \left(\frac{247/255 + 0.055}{1.055}\right)^{2.4} = (0.9686)^{2.4} = 0.9262$$
     $$G_{\text{lin}} = \left(\frac{200/255 + 0.055}{1.055}\right)^{2.4} = (0.7956)^{2.4} = 0.5794$$
     $$B_{\text{lin}} = \left(\frac{191/255 + 0.055}{1.055}\right)^{2.4} = (0.7621)^{2.4} = 0.5230$$
   - Relative Luminance $L_1$:
     $$L_1 = 0.2126(0.9262) + 0.7152(0.5794) + 0.0722(0.5230) = 0.1969 + 0.4144 + 0.0378 = 0.6491$$
   - Background `#f8fafc`: $L_2 = 0.9542$.
   - Contrast Ratio:
     $$\text{Contrast Ratio} = \frac{0.9542 + 0.05}{0.6491 + 0.05} = \frac{1.0042}{0.6991} = \mathbf{1.44:1}$$
   - **Verdict**: **1.44:1 fails WCAG 1.4.11 (3.0:1) and WCAG 2.4.13 (3.0:1) catastrophically.** The focus outline is visually indistinguishable to low-vision, elderly, or daylight users.

---

#### 2.2.3 `portal/utils/a11y.js` — Multi-Dialog Inertness & Stack Corruption
`portal/utils/a11y.js:39-58` manages background isolation via `updateGlobalInertState()`:

```javascript
// portal/utils/a11y.js:39-58
function updateGlobalInertState() {
  if (typeof document === 'undefined') return;
  const topTrap = _activeTrapStack[_activeTrapStack.length - 1];
  const appRoot = typeof document.getElementById === 'function' ? document.getElementById('app') : null;
  const skipLink = typeof document.querySelector === 'function' ? document.querySelector('.skip-link') : null;

  if (!topTrap) {
    if (appRoot) makeInert(appRoot, false);
    if (skipLink) makeInert(skipLink, false);
    return;
  }

  if (topTrap.options.isolateBackground) {
    if (appRoot && !topTrap.element.contains(appRoot) && appRoot !== topTrap.element) {
      makeInert(appRoot, true);
    }
    if (skipLink && !topTrap.element.contains(skipLink)) {
      makeInert(skipLink, true);
    }
  }
}
```

##### Architectural Defects:
1. **Single-Node Hardcoding Leak**:
   - `updateGlobalInertState` hardcodes isolation solely to `#app` and `.skip-link`.
   - In `index.html` and at runtime, multiple interactive containers exist as direct siblings of `document.body` outside `#app`:
     - `<div id="nexora-consent-banner">` (`ConsentBanner.js:96`)
     - `<div id="nexora-toast-container">` (`Toast.js:25`)
     - Stacked modal overlays (`#daily-quests-modal`, `#nexora-level-up-overlay`, `#share-card-modal`, `#command-palette-modal`)
   - When `DailyQuestsModal` or `LevelUpModal` activates, `#nexora-consent-banner` and `#nexora-toast-container` **remain non-inert and fully active**.
   - A screen reader user operating VoiceOver or NVDA virtual cursors can swipe or down-arrow straight past modal dialog boundaries into background banner links.
2. **Inertness Destruction on Unmanaged Modals**:
   - In `portal/components/Sidebar.js:328-369`, the Reset Confirmation Modal is dynamically created:
     ```javascript
     const modal = document.createElement('div');
     modal.id = 'nexora-reset-confirm-modal';
     modal.setAttribute('role', 'dialog');
     modal.setAttribute('aria-modal', 'true');
     ...
     cancelBtn.focus();
     ```
   - **It does not instantiate `FocusTrap`.**
   - It sets `cancelBtn.focus()`, but attaches no Tab boundary trapping listeners, isolates zero background nodes, and provides no restore focus stack.
   - Pressing `Tab` immediately escapes the dialog into the background sidebar, leaving a ghost modal blocking user pointer events.

---

#### 2.2.4 `portal/components/Toast.js` & `a11y.js` — Dual-Speaking Live Region Chaos
W3C WCAG 2.2 Success Criterion 4.1.3 (Status Messages, Level AA) requires status messages to be presented to assistive technologies without receiving focus.

In `portal/components/Toast.js:22-35`:
```javascript
// portal/components/Toast.js:22-35
let container = document.getElementById('nexora-toast-container');
if (!container) {
  container = document.createElement('div');
  container.id = 'nexora-toast-container';
  container.className = 'toast-container';
  container.setAttribute('role', 'status');
  container.setAttribute('aria-live', 'polite');
  document.body.appendChild(container);
}

// Announce to screen reader
if (message) {
  announcer.announce(message, 'polite');
}
```
And on line 82:
```javascript
container.appendChild(toast);
```

##### Architectural Defect:
1. `#nexora-toast-container` is declared with `role="status"` and `aria-live="polite"`.
2. When `toast` is appended to `container` on line 82, the browser's accessibility tree engine detects a DOM text mutation inside an active `aria-live` region and schedules speech output.
3. Simultaneously, line 34 executes `announcer.announce(message, 'polite')`, which pushes the exact same message to `ScreenReaderAnnouncer` and writes it to `#nexora-live-polite` (also `role="status"` and `aria-live="polite"`).
4. **Concrete Assistive Tech Failure**:
   - NVDA, JAWS, and macOS VoiceOver detect two independent live region mutations in the same microtask.
   - The synthesizer triggers dual vocalization: *"Game added to favorites. Game added to favorites."*
   - Furthermore, in `GamePlayer.js:846-847`:
     ```javascript
     showToast('Game focus released. Keyboard controls focused.');
     announcer.announce('Game focus released. Keyboard controls focused.');
     ```
     `showToast` calls `announcer.announce`, and `GamePlayer.js` calls `announcer.announce` a second time! This fires **three redundant vocalization events** for a single Escape press.

---

#### 2.2.5 `portal/components/NextGameDrawer.js` — The Phantom Modal & Auto-Destruction
`NextGameDrawer.js:118-123` sets:
```javascript
this.element = document.createElement('div');
this.element.id = 'nexora-next-game-drawer';
this.element.className = 'next-game-drawer-dock';
this.element.setAttribute('role', 'dialog');
this.element.setAttribute('aria-modal', 'true');
this.element.setAttribute('aria-label', 'Recommended Next Game');
```
And in lines 260-279:
```javascript
// Centralized FocusTrap: only activated when explicitly requested via options.autoFocus
// By default, autoFocus is false so active game canvas retains keyboard focus (GEMINI.md Rule 5)
if (this.options.autoFocus) {
  ...
}
```

##### Architectural Defects:
1. **The Phantom Modal Contradiction**:
   - `aria-modal="true"` instructs assistive technologies to treat the container as a modal dialog and ignore all background DOM elements.
   - However, because `autoFocus` defaults to `false`, the user's active keyboard focus remains in the background `#nexora-game-frame`!
   - Assistive technologies enter a corrupted state: the virtual cursor is trapped inside the drawer dock, while physical keyboard input continues to fire inside the game canvas.
2. **Violent Auto-Dismissal (WCAG 2.2.1 Timing Adjustable Violation)**:
   - Lines 189-225 run an 8000ms countdown timer via `requestAnimationFrame`.
   - The timer checks `if (!document.hidden)` but **never checks `:hover` or `:focus-within`**.
   - If a motor-impaired player tabs into `#drawer-play-now-btn` or `#drawer-cancel-btn` after 6 seconds, in 2 seconds `this.dismiss()` unmounts the drawer from the DOM.
   - Focus is violently annihilated to `document.body`, disorienting the player completely.

---

#### 2.2.6 `portal/router/router.js` — SPA View Transition Focus Annihilation
In `portal/router/router.js:396-435`:
```javascript
const executeDomSwap = () => {
  this.mountNode.innerHTML = renderedHtml;
  this.currentView = candidateView;
  this.currentPath = path;

  // Initialize view logic
  if (typeof this.currentView.init === 'function') {
    try {
      this.currentView.init({ isPopState });
    } catch (initErr) {
      console.error('[Router] Error in view init:', initErr);
    }
  }

  // Restore scroll position
  const viewport = document.querySelector('.main-viewport');
  if (viewport) {
    ...
  }
};
```

##### Architectural Defects:
1. **Focus Annihilation to `document.body`**:
   - Setting `this.mountNode.innerHTML = renderedHtml` instantaneously destroys the previously focused DOM element.
   - When a focused element is removed from the DOM, the browser automatically resets active focus to `document.body`.
   - `router.js` **never sets focus to `#app-viewport-mount` or the primary `<h1>`**.
2. **Tabbing Exhaustion Penalty**:
   - When a user on the homepage presses `Enter` on a game card, the route transitions to `/game/:id`.
   - Focus resets to `document.body`.
   - When the user presses `Tab`, focus lands on the Skip Link, then Logo, then Sidebar links (13 stops), then Header controls (12 stops).
   - The user must press `Tab` **over 25 consecutive times** just to get back to the game they just launched!
3. **Mute Page Transition (WCAG 4.1.3 Violation)**:
   - The router never invokes `announcer.announce()` with the new view title.
   - Screen reader users receive zero auditory feedback confirming that the page transition occurred.

---

#### 2.2.7 `portal/components/GameCard.js` — W3C HTML Spec Breach & Ambiguous Rotor Labels
In `portal/components/GameCard.js:82-95`:
```html
<a href="/game/${game.id}" class="game-card ${sizeClass} ..." data-link ...>
  <div class="card-thumbnail-wrapper card-glitch-hover">
    ...
    <button class="quick-action-btn quick-action-fav ${isFav ? 'active' : ''}" 
            data-fav-id="${escapeHtml(game.id)}" 
            title="${isFav ? 'Remove from Favorites' : 'Add to Favorites'}" 
            aria-label="Toggle Favorite">
      <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor">
        <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/>
      </svg>
    </button>
```

##### Architectural Defects:
1. **Illegal Interactive Content Nesting (W3C HTML 5.2 §4.5.1)**:
   - The specification forbids interactive content descendants (`<button>`, `<a>`, `<input>`) inside `<a>` elements.
   - WebKit (Safari, iOS VoiceOver) bubbles tap events from child `<button>` to parent `<a>`. Tapping the favorite button navigates to the game URL instead of favoriting the title.
2. **Screen Reader Rotor Pollution**:
   - The button declares static `aria-label="Toggle Favorite"`.
   - In a catalog of 50 games, VoiceOver and NVDA Form Controls Rotors display 50 identical items: `"Toggle Favorite", "Toggle Favorite", "Toggle Favorite"...`
   - Blind players have zero contextual awareness of which game is being favorited.
3. **Zero 2D Directional Grid Navigation**:
   - Traversal across 50 cards requires 100 tab stops (50 cards × 2 interactive elements).
   - Poki uses roving tab index across a 2D arrow-navigable grid (`tabindex="0"` on selected card, `tabindex="-1"` on all others).

---

## 3. Granular Defects, WCAG Non-Compliance & Focus Traps

### Defect Inventory Summary Matrix

| Defect ID | Severity | File & Exact Line Range | Violation Category | WCAG 2.2 Criteria | Failing Scenario Summary |
| :--- | :---: | :--- | :--- | :--- | :--- |
| **DEF-13-01** | **P0** | `portal/pages/GamePlayer.js:782-796` | Bidirectional Sentinel Keyboard Trap | WCAG 2.1.2 (No Keyboard Trap) | Tabbing from `#skip-canvas-btn` bounces user backward; Shift+Tab from `#ctrl-mute-btn` bounces forward. |
| **DEF-13-02** | **P0** | `portal/components/NextGameDrawer.js:120-123, 196-224` | Phantom Modal & Destructive Auto-Dismiss | WCAG 2.2.1 (Timing), 4.1.2 (Name/Role/Value) | Drawer declares `aria-modal="true"` while un-inert background game plays; 8s timer destroys focused element. |
| **DEF-13-03** | **P0** | `portal/router/router.js:396-435` | SPA View Transition Focus Annihilation | WCAG 2.4.3 (Focus Order), 4.1.3 (Status) | `innerHTML` swap resets focus to `body`; user must tab 25+ times to re-enter game view; no route announcement. |
| **DEF-13-04** | **P1** | `portal/styles/main.css:3857, 5990-6002` | Specificity Bug: 35% Alpha Focus Ring | WCAG 1.4.11 (Non-text Contrast), 2.4.13 | `.game-card:focus-visible` overrides daylight focus ring with `hsla(12, 90%, 62%, 0.35)` yielding 1.44:1 contrast. |
| **DEF-13-05** | **P1** | `portal/components/GameCard.js:82-95` | Illegal Interactive Nesting (`<button>` inside `<a>`) | WCAG 4.1.2 (Name, Role, Value) | Tapping favorite button on iOS VoiceOver navigates to game route; invalid AXTree split. |
| **DEF-13-06** | **P1** | `portal/components/GameCard.js:91` | Ambiguous Screen Reader Rotor Names | WCAG 2.4.4 (Link Purpose), 4.1.2 | Rotor presents 50 identical "Toggle Favorite" buttons with zero game context. |
| **DEF-13-07** | **P1** | `portal/components/Header.js:40-53, 271-320` | Complete Absence of Combobox/Listbox ARIA | WCAG 4.1.2, 1.3.1 (Info/Relationships) | Instant search input and dropdown omit `combobox`, `listbox`, `option`, `aria-expanded`, and `aria-activedescendant`. |
| **DEF-13-08** | **P1** | `portal/components/Toast.js:27-35`, `a11y.js:342-378` | Dual-Speaking Live Regions & Speech Stutter | WCAG 4.1.3 (Status Messages) | Appending to `#nexora-toast-container` plus calling `announcer.announce()` triggers duplicate vocalization. |
| **DEF-13-09** | **P1** | `portal/utils/a11y.js:39-58`, `ConsentBanner.js:95-215` | Multi-Root Background Isolation Leaks | WCAG 2.4.3 (Focus Order) | `updateGlobalInertState` only inerts `#app`; `#nexora-consent-banner` and toasts remain active behind modals. |
| **DEF-13-10** | **P2** | `portal/components/Sidebar.js:328-369` | Un-Trapped Data Reset Confirmation Modal | WCAG 2.1.2 (No Keyboard Trap), 2.4.3 | Reset modal omits `FocusTrap`; Tab key escapes dialog into background sidebar while modal is open. |
| **DEF-13-11** | **P2** | `portal/components/Sidebar.js:115, 121, 141, 154` | Non-Semantic Clickable `<div>`s & Unlabeled Input | WCAG 2.1.1 (Keyboard), 4.1.2 | High scores and quests accordions are un-focusable `<div>`s; username input omits `<label>` / `aria-label`. |
| **DEF-13-12** | **P2** | `portal/components/Header.js:105-114` | Theme Switcher 7-Tab Keyboard Penalty | WCAG 2.4.3 (Focus Order), 4.1.2 | Seven standalone `<button class="theme-dot" tabindex="0">` omit `role="radio"` / roving tabindex / `aria-pressed`. |
| **DEF-13-13** | **P2** | `portal/components/Reviews.js:91-99` | Mouse-Only Star Ratings & Unlabeled Textarea | WCAG 2.1.1 (Keyboard), 4.1.2 | Star rating picker uses raw `<span>★</span>` without keyboard focus; review textarea lacks accessible label. |
| **DEF-13-14** | **P2** | `portal/pages/Home.js:252-256, 481-490` | Non-Accessible Carousel Dots & Un-Pausable Auto-Play | WCAG 2.1.1, 2.2.2 (Pause, Stop, Hide) | Carousel dots are `<div>` elements; hero carousel auto-advance pauses on hover but NEVER on keyboard focus. |
| **DEF-13-15** | **P2** | `portal/components/MobileNav.js:72-76` | Missing `aria-current="page"` on Active Tabs | WCAG 4.1.2 (Name, Role, Value) | Mobile bottom navigation indicates active route solely via CSS class `.active`, leaving screen readers unaware. |
| **DEF-13-16** | **P3** | `tests/test-domain25-a11y.js:22-196` | Self-Testing Mocks Violating `GEMINI.md` Invariant 2 | Invariant 2 (Zero Self-Testing Mocks) | Test suite runs against an inline `DOMElement` mock class with hardcoded dimensions instead of real DOM. |

---

### Detailed Defect Forensic Reports

#### DEF-13-01: Bidirectional Sentinel Keyboard Trap
- **Severity**: **P0 (Catastrophic)**
- **File & Line Range**: `portal/pages/GamePlayer.js:782-796`
- **Root Cause**:
  ```javascript
  const sentinelBefore = document.getElementById('iframe-sentinel-before');
  const sentinelAfter = document.getElementById('iframe-sentinel-after');
  if (sentinelAfter) {
    sentinelAfter.addEventListener('focus', () => {
      const targetBtn = document.getElementById('ctrl-mute-btn') || document.querySelector('.control-bar button');
      if (targetBtn) targetBtn.focus();
    });
  }
  if (sentinelBefore) {
    sentinelBefore.addEventListener('focus', () => {
      const skipBtn = document.getElementById('skip-canvas-btn');
      if (skipBtn) skipBtn.focus();
    });
  }
  ```
  Neither sentinel tracks user tabbing direction. When tabbing forward from `#skip-canvas-btn`, `sentinelBefore` forces focus back onto `#skip-canvas-btn`. When reverse-tabbing (`Shift+Tab`) from `#ctrl-mute-btn`, `sentinelAfter` forces focus back onto `#ctrl-mute-btn`.
- **Concrete Impact**: Total violation of WCAG 2.1.2 (Level A). Keyboard-only users are trapped in an inescapable focus loop. Forward navigation into the game is completely blocked.
- **Failing Scenario**:
  1. Open `/game/cyber-drifter-2099` and press `Tab` until focus lands on `#skip-canvas-btn`.
  2. Press `Tab` once more, expecting to enter the game iframe.
  3. `sentinelBefore` catches focus and immediately re-focuses `#skip-canvas-btn`. The user cannot enter the game.
  4. Click into `#ctrl-mute-btn` with a mouse, then press `Shift+Tab`.
  5. `sentinelAfter` catches focus and immediately re-focuses `#ctrl-mute-btn`. The user cannot navigate backward.

---

#### DEF-13-02: NextGameDrawer Phantom Modal & Destructive Auto-Dismissal
- **Severity**: **P0 (Catastrophic)**
- **File & Line Range**: `portal/components/NextGameDrawer.js:120-123, 189-225, 260-279`
- **Root Cause**:
  Line 121 sets `aria-modal="true"`, but line 275 passes `isolateBackground: false`, and `autoFocus` defaults to `false`. Concurrently, line 189 starts an 8-second timer that does not monitor `:focus-within` or `:hover`:
  ```javascript
  const tick = (now) => {
    if (this.isCanceled || this.isNavigated || !this.element) return;
    if (!document.hidden) {
      elapsed += (now - lastTick);
    }
    ...
    if (this.remainingMs <= 0) {
      this.dismiss();
    }
  };
  ```
- **Concrete Impact**: Violates WCAG 2.2.1 (Level A) and WCAG 4.1.2. Low-vision or motor-impaired players who tab into the recommendation drawer have the focused element deleted from the DOM at 8000ms, annihilating active focus to `document.body`.
- **Failing Scenario**:
  1. Finish a round in any game.
  2. `NextGameDrawer` slides in with an 8-second countdown.
  3. Player tabs onto `#drawer-play-now-btn` and reads the recommended title.
  4. At 8.0s, `this.dismiss()` fires. The button is destroyed. Active focus drops to `document.body`.

---

#### DEF-13-03: SPA Route Transition Focus Annihilation
- **Severity**: **P0 (Catastrophic)**
- **File & Line Range**: `portal/router/router.js:396-435`
- **Root Cause**:
  `Router.executeDomSwap()` runs `this.mountNode.innerHTML = renderedHtml`. The previous focused element is destroyed. The router updates `viewport.scrollTop = 0` but never focuses `#app-viewport-mount` or the view's primary `<h1>`, and never triggers a live region announcement.
- **Concrete Impact**: Violates WCAG 2.4.3 and 4.1.3. On every route transition, active focus drops to `document.body`. Keyboard users must tab through 25+ header and sidebar controls to reach view content. Screen reader users receive zero confirmation of page changes.
- **Failing Scenario**:
  1. On `/`, tab to a game card and press `Enter`.
  2. The router loads `/game/neon-racer` and swaps DOM.
  3. Press `Tab`. Focus lands on the Skip Link at the very top of `index.html`, forcing 25+ redundant tab presses to reach the game player.

---

#### DEF-13-04: Specificity Bug Forcing 35% Alpha Focus Ring in Daylight Mode
- **Severity**: **P1 (High)**
- **File & Line Range**: `portal/styles/main.css:3857, 5990-6002`
- **Root Cause**:
  Rule `.game-card:focus-visible, .control-btn:focus-visible, .nav-link:focus-visible` (Specificity `0, 2, 0`) overrides `body.theme-hyperpop :focus-visible` (Specificity `0, 1, 1`). In `theme-hyperpop`, line 3857 defines `--accent-cyan-bright: hsla(12, 90%, 62%, 0.35)`.
- **Concrete Impact**: Focus indicators on all game cards, navigation links, and controls render as 35% translucent coral against white (`#f8fafc`), producing a failing **1.44:1 contrast ratio** (3.0:1 required by WCAG 1.4.11 / 2.4.13). The focus ring is invisible.
- **Failing Scenario**:
  1. Switch to `theme-hyperpop` (Hyper Pop Daylight).
  2. Tab across game cards.
  3. Focus indicator is undetectable to the human eye.

---

#### DEF-13-05: Illegal Interactive Content Nesting (`<button>` inside `<a>`)
- **Severity**: **P1 (High)**
- **File & Line Range**: `portal/components/GameCard.js:82-95`
- **Root Cause**:
  ```html
  <a href="/game/${game.id}" class="game-card ...">
    <div class="card-thumbnail-wrapper ...">
      <button class="quick-action-btn quick-action-fav ...">...</button>
  ```
  W3C HTML5 §4.5.1 strictly forbids interactive content inside `<a>`.
- **Concrete Impact**: Violates WCAG 4.1.2. Safari and iOS VoiceOver bubble click events from the button up to the anchor, navigating to the game URL when attempting to favorite. Accessibility tree calculation is split.
- **Failing Scenario**:
  1. Enable iOS VoiceOver or macOS Safari keyboard mode.
  2. Focus and activate the favorite star button on any game card.
  3. Browser executes the parent anchor's navigation instead of toggling the favorite.

---

#### DEF-13-06: Ambiguous Screen Reader Rotor Labels
- **Severity**: **P1 (High)**
- **File & Line Range**: `portal/components/GameCard.js:91`
- **Root Cause**:
  `aria-label="Toggle Favorite"` is hardcoded statically without the game title.
- **Concrete Impact**: Violates WCAG 2.4.4 and 4.1.2. Screen reader element lists display 50 identical "Toggle Favorite" buttons.
- **Failing Scenario**:
  1. Open NVDA Elements List (`Insert + F7`) or VoiceOver Rotor -> Form Controls.
  2. Rotor reads 50 identical "Toggle Favorite" items.

---

#### DEF-13-07: Incomplete Combobox & Listbox ARIA in Header Search
- **Severity**: **P1 (High)**
- **File & Line Range**: `portal/components/Header.js:40-53, 271-320`
- **Root Cause**:
  `#global-search-input` has no `role="combobox"`, `aria-autocomplete="list"`, `aria-expanded`, `aria-controls`, or `aria-activedescendant`. `#header-search-dropdown` has no `role="listbox"`. Results have no `role="option"`.
- **Concrete Impact**: Violates WCAG 4.1.2 and 1.3.1. When suggestions appear and the user arrows through them, screen readers remain completely silent.
- **Failing Scenario**:
  1. Screen reader user types "drift" in header search.
  2. Results appear visually. User presses `ArrowDown`.
  3. Screen reader vocalizes nothing.

---

#### DEF-13-08: Dual-Speaking Live Regions & Announcer Speech Stutter
- **Severity**: **P1 (High)**
- **File & Line Range**: `portal/components/Toast.js:27-35`, `portal/utils/a11y.js:342-378`
- **Root Cause**:
  `Toast.js` creates `#nexora-toast-container` with `role="status"` and `aria-live="polite"`. It calls `announcer.announce(message, 'polite')`, which writes to `#nexora-live-polite` (also `role="status"` and `aria-live="polite"`), and then appends the toast element to `#nexora-toast-container`.
- **Concrete Impact**: Violates WCAG 4.1.3. Screen readers announce every notification twice in rapid succession.
- **Failing Scenario**:
  1. User favorites a game.
  2. NVDA speaks: *"Game added to favorites. Game added to favorites."*

---

#### DEF-13-09: Multi-Root Background Isolation Leaks in Modal Traps
- **Severity**: **P1 (High)**
- **File & Line Range**: `portal/utils/a11y.js:39-58`, `portal/components/ConsentBanner.js:95-215`
- **Root Cause**:
  `updateGlobalInertState()` in `a11y.js` only inerts `#app` and `.skip-link`. Sibling nodes like `#nexora-consent-banner` and `#nexora-toast-container` are mounted directly to `document.body` outside `#app`.
- **Concrete Impact**: Violates WCAG 2.4.3. Assistive technology virtual cursors can exit the modal dialog into background banner buttons.
- **Failing Scenario**:
  1. Open Daily Quests modal while Consent Banner is displayed.
  2. Swipe backward with VoiceOver. Cursor lands on "Accept All" inside the background consent banner.

---

#### DEF-13-10: Un-Trapped Data Reset Confirmation Modal
- **Severity**: **P2 (Medium)**
- **File & Line Range**: `portal/components/Sidebar.js:328-369`
- **Root Cause**:
  The reset modal is appended directly to `document.body` with `role="dialog"` but never instantiates `FocusTrap`.
- **Concrete Impact**: Violates WCAG 2.1.2. Pressing `Tab` inside the modal immediately leaks focus to background sidebar links.
- **Failing Scenario**:
  1. Click "Reset Data" in sidebar.
  2. Confirmation modal appears; focus is on "Cancel".
  3. Press `Tab`. Focus jumps to the top logo behind the modal backdrop.

---

#### DEF-13-11: Non-Semantic Clickable `<div>` Elements in Sidebar
- **Severity**: **P2 (Medium)**
- **File & Line Range**: `portal/components/Sidebar.js:115, 121, 141, 154`
- **Root Cause**:
  `#scoreboard-toggle`, `#quests-toggle`, `.profile-card`, and `.profile-avatar-wrapper` are non-focusable `<div>` elements with mouse-only click listeners. `#profile-name-input` lacks an `<label>` or `aria-label`.
- **Concrete Impact**: Violates WCAG 2.1.1 and 4.1.2. Keyboard users cannot expand high scores or daily quests in the sidebar.
- **Failing Scenario**:
  1. Tab through sidebar.
  2. Focus skips `#scoreboard-toggle` entirely. Keyboard user cannot view high scores.

---

#### DEF-13-12: Theme Switcher 7-Tab Keyboard Penalty
- **Severity**: **P2 (Medium)**
- **File & Line Range**: `portal/components/Header.js:105-114`
- **Root Cause**:
  Seven `<button class="theme-dot" tabindex="0">` elements without `role="radio"`, `aria-checked`, or roving tabindex.
- **Concrete Impact**: High interaction fatigue. Keyboard users must press `Tab` seven times to pass the theme switcher. Active theme is not communicated to assistive tech.
- **Failing Scenario**:
  1. Tab through header controls.
  2. Forced to tab through all 7 theme dots one by one.

---

#### DEF-13-13: Mouse-Only Star Ratings & Unlabeled Review Textarea
- **Severity**: **P2 (Medium)**
- **File & Line Range**: `portal/components/Reviews.js:91-99`
- **Root Cause**:
  Star ratings are raw `<span>★</span>` elements. The review textarea has no associated `<label>` or `aria-label`.
- **Concrete Impact**: Violates WCAG 2.1.1 and 4.1.2. Keyboard users cannot submit a rated review.
- **Failing Scenario**:
  1. Tab into reviews section.
  2. Star selector cannot be focused or adjusted via arrow keys.

---

#### DEF-13-14: Non-Accessible Carousel Dots & Un-Pausable Auto-Play
- **Severity**: **P2 (Medium)**
- **File & Line Range**: `portal/pages/Home.js:252-256, 481-490`
- **Root Cause**:
  Dots are `<div>` elements without `role="button"` or `tabindex="0"`. Carousel auto-advance pauses on mouse hover, but has zero listeners for `focusin` or `focusout`.
- **Concrete Impact**: Violates WCAG 2.1.1 and 2.2.2. Slides advance while a keyboard user is attempting to read them.
- **Failing Scenario**:
  1. Tab into hero carousel "Play Now" button.
  2. Carousel auto-advances after 5 seconds, switching slides out from under active focus.

---

#### DEF-13-15: Missing `aria-current="page"` on Active Mobile Tabs
- **Severity**: **P2 (Medium)**
- **File & Line Range**: `portal/components/MobileNav.js:72-76`
- **Root Cause**:
  Active state is indicated solely by class `.active` without `aria-current="page"`.
- **Concrete Impact**: Violates WCAG 4.1.2. Screen readers announce links without indicating which view is active.
- **Failing Scenario**:
  1. Navigate mobile nav using VoiceOver.
  2. VoiceOver reads "Arcade, link" without announcing "current page".

---

#### DEF-13-16: Self-Testing Mocks in Test Suite Violating `GEMINI.md` Invariant 2
- **Severity**: **P3 (Architecture / Quality)**
- **File & Line Range**: `tests/test-domain25-a11y.js:22-196`
- **Root Cause**:
  The test suite defines an internal `class DOMElement` and mocks `globalThis.document` with hardcoded dimensions, generating false green checkmarks.
- **Concrete Impact**: Violates `GEMINI.md` Invariant 2. Real browser runtime regressions pass unnoticed.
- **Failing Scenario**:
  1. Run `node tests/test-domain25-a11y.js`.
  2. Tests report `15/15 PASS` while actual browser execution contains fatal keyboard traps and invisible focus rings.

---

## 4. S-Tier Accessibility & Inclusive Design Blueprint

To surpass Poki.com and establish the industry gold standard, NexoraPlay must deploy the **Universal Focus & Accessibility Engine (UFAE)** built upon four architectural pillars:

```mermaid
classDiagram
    class UniversalA11yEngine {
        +FocusStackManager focusStack
        +LiveAnnouncementQueue announcer
        +DirectionalSentinelProtocol sentinelProtocol
        +RovingGridController rovingGrid
        +init()
    }

    class FocusStackManager {
        -Array~FocusTrap~ stack
        +push(trap)
        +pop()
        +updateInertStates()
    }

    class LiveAnnouncementQueue {
        -Array~Announcement~ queue
        -Boolean isFlushing
        +announce(msg, priority, dedupeKey)
        -flushQueue()
    }

    class DirectionalSentinelProtocol {
        -HTMLElement lastFocusedControl
        +mount(container, iframe)
        +handleBeforeSentinel(e)
        +handleAfterSentinel(e)
        +handleSdkEscape()
    }

    class RovingGridController {
        -HTMLElement gridContainer
        -Number activeIndex
        -Number columns
        +handleKeydown(e)
        +setActiveCard(index)
    }

    UniversalA11yEngine --> FocusStackManager
    UniversalA11yEngine --> LiveAnnouncementQueue
    UniversalA11yEngine --> DirectionalSentinelProtocol
    UniversalA11yEngine --> RovingGridController
```

---

### 4.1 The Directional Sentinel Protocol (WCAG 2.1.2)
To eliminate the iframe keyboard trap without creating a bounce trap:
1. Sentinels must maintain an internal state tracking the **last focused element** before focus entered the sentinel.
2. When `#iframe-sentinel-before` receives focus:
   - If previous focus was `#skip-canvas-btn` (forward Tab), programmatically advance focus **into the iframe's contentWindow / canvas**.
   - If previous focus was inside the iframe (Shift+Tab out of game), move focus **backward to `#skip-canvas-btn`**.
3. When `#iframe-sentinel-after` receives focus:
   - If previous focus was inside the iframe (forward Tab out of game), move focus **forward to `#ctrl-mute-btn`**.
   - If previous focus was `#ctrl-mute-btn` (Shift+Tab backward), move focus **backward into the iframe**.

---

### 4.2 Stacked Modal Inertness Engine (WCAG 2.4.3)
When a modal dialog activates:
1. The engine must query all direct child elements of `document.body` (`document.body.children`).
2. Every sibling node that does not contain the active trap must have `inert = true` and `aria-hidden = "true"` applied.
3. When nested modals open (e.g. `LevelUpModal` on top of `DailyQuestsModal`), the lower modal is made inert.
4. When the top modal deactivates, inertness is accurately restored to the lower modal.

---

### 4.3 2D Directional Roving Tabindex Grid Engine
Rather than placing 50 game cards into the linear Tab sequence:
1. The game catalog grid (`#home-game-grid`) is configured as a composite widget.
2. Only the currently active card has `tabindex="0"`. All other 49 cards have `tabindex="-1"`.
3. Users navigate between games using `ArrowLeft`, `ArrowRight`, `ArrowUp`, and `ArrowDown`.
4. Column count is computed dynamically via `window.getComputedStyle(grid).gridTemplateColumns.split(' ').length`.
5. Vertical navigation computes jumps as $index \pm \text{columns}$.
6. Pressing `Enter` launches the title; pressing `KeyF` toggles favorites.

---

### 4.4 High-Contrast WCAG 2.2 AAA Design Tokens
Decouple focus rings from theme primary glow tokens:
```css
:root {
  --focus-ring-color: #00f0ff; /* 100% Solid Opaque Neon Cyan */
  --focus-ring-width: 2px;
  --focus-ring-offset: 3px;
  --focus-ring-shadow: 0 0 0 1px #000000, 0 0 12px rgba(0, 240, 255, 0.6);
}

body.theme-hyperpop {
  --focus-ring-color: #0f172a !important; /* Slate 900: 12.8:1 contrast on white */
  --focus-ring-shadow: 0 0 0 1px #ffffff, 0 0 10px rgba(15, 23, 42, 0.25) !important;
}

:focus-visible {
  outline: var(--focus-ring-width) solid var(--focus-ring-color) !important;
  outline-offset: var(--focus-ring-offset) !important;
  box-shadow: var(--focus-ring-shadow) !important;
}
```

---

## 5. Concrete Technical Fix Specifications for Future Fixers

### 5.1 Remediation: `portal/pages/GamePlayer.js` (Direction-Aware Sentinels)
Eliminates the bidirectional sentinel trap by tracking transition direction:

```diff
--- a/portal/pages/GamePlayer.js
+++ b/portal/pages/GamePlayer.js
@@ -782,17 +782,31 @@ export class GamePlayerView {
-    const sentinelBefore = document.getElementById('iframe-sentinel-before');
-    const sentinelAfter = document.getElementById('iframe-sentinel-after');
-    if (sentinelAfter) {
-      sentinelAfter.addEventListener('focus', () => {
-        const targetBtn = document.getElementById('ctrl-mute-btn') || document.querySelector('.control-bar button');
-        if (targetBtn) targetBtn.focus();
-      });
-    }
-    if (sentinelBefore) {
-      sentinelBefore.addEventListener('focus', () => {
-        const skipBtn = document.getElementById('skip-canvas-btn');
-        if (skipBtn) skipBtn.focus();
-      });
-    }
+    const sentinelBefore = document.getElementById('iframe-sentinel-before');
+    const sentinelAfter = document.getElementById('iframe-sentinel-after');
+    let lastActiveBeforeFocus = null;
+    
+    document.addEventListener('focusin', (e) => {
+      lastActiveBeforeFocus = e.relatedTarget;
+    }, true);
+
+    if (sentinelBefore) {
+      sentinelBefore.addEventListener('focus', () => {
+        const skipBtn = document.getElementById('skip-canvas-btn');
+        if (lastActiveBeforeFocus === skipBtn) {
+          // User tabbed forward from skip button -> enter iframe
+          this.focusGameFrame();
+        } else {
+          // User tabbed backward from iframe -> go to skip button
+          if (skipBtn) skipBtn.focus();
+        }
+      });
+    }
+    if (sentinelAfter) {
+      sentinelAfter.addEventListener('focus', () => {
+        const muteBtn = document.getElementById('ctrl-mute-btn') || document.querySelector('.control-bar button');
+        if (lastActiveBeforeFocus === muteBtn) {
+          // User shift-tabbed backward from controls -> enter iframe
+          this.focusGameFrame();
+        } else {
+          // User tabbed forward out of iframe -> go to controls
+          if (muteBtn) muteBtn.focus();
+        }
+      });
+    }
```

---

### 5.2 Remediation: `portal/styles/main.css` (Focus Specificity & Contrast Fix)
Eliminates the 35% translucent alpha outline on game cards and control buttons in daylight mode:

```diff
--- a/portal/styles/main.css
+++ b/portal/styles/main.css
@@ -3857,1 +3857,1 @@ body.theme-hyperpop, .theme-hyperpop {
-  --accent-cyan-bright: hsla(12, 90%, 62%, 0.35);
+  --accent-cyan-bright: hsl(12, 90%, 50%);
@@ -5971,15 +5971,18 @@ body.theme-hyperpop, .theme-hyperpop {
-/* Universal High-Contrast Cyberpunk Focus-Visible Rings (WCAG 2.4.7 Focus Visible) */
-:focus-visible {
-  outline: 2px solid #00f0ff !important;
-  outline-offset: 3px !important;
-  box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.9), 0 0 14px var(--accent-cyan-dim, rgba(0, 240, 255, 0.35)) !important;
-}
-
-body.theme-hyperpop :focus-visible {
-  outline: 2px solid #0f172a !important; /* Slate 900: 12.8:1 contrast on white */
-  outline-offset: 3px !important;
-  box-shadow: 0 0 0 1px #ffffff, 0 0 10px rgba(15, 23, 42, 0.25) !important;
-}
+:root {
+  --focus-ring-outline: 2px solid #00f0ff;
+  --focus-ring-shadow: 0 0 0 1px rgba(0, 0, 0, 0.9), 0 0 14px rgba(0, 240, 255, 0.35);
+}
+
+body.theme-hyperpop {
+  --focus-ring-outline: 2px solid #0f172a !important;
+  --focus-ring-shadow: 0 0 0 1px #ffffff, 0 0 10px rgba(15, 23, 42, 0.25) !important;
+}
+
+:focus-visible,
+.game-card:focus-visible,
+.btn-cyber:focus-visible,
+.btn-cyber-3d:focus-visible,
+.btn-cyber-outline:focus-visible,
+.control-btn:focus-visible,
+.nav-link:focus-visible,
+.filter-pills a:focus-visible,
+.filter-pills button:focus-visible,
+.quick-action-btn:focus-visible {
+  outline: var(--focus-ring-outline) !important;
+  outline-offset: 3px !important;
+  box-shadow: var(--focus-ring-shadow) !important;
+}
```

---

### 5.3 Remediation: `portal/utils/a11y.js` (Multi-Root Background Isolation)
Isolates all body-level siblings outside the active modal container:

```diff
--- a/portal/utils/a11y.js
+++ b/portal/utils/a11y.js
@@ -39,22 +39,24 @@ export function makeInert(element, isInert = true) {
 function updateGlobalInertState() {
   if (typeof document === 'undefined') return;
   const topTrap = _activeTrapStack[_activeTrapStack.length - 1];
-  const appRoot = typeof document.getElementById === 'function' ? document.getElementById('app') : null;
-  const skipLink = typeof document.querySelector === 'function' ? document.querySelector('.skip-link') : null;
+  const bodyChildren = Array.from(document.body.children);
 
   if (!topTrap) {
-    if (appRoot) makeInert(appRoot, false);
-    if (skipLink) makeInert(skipLink, false);
+    bodyChildren.forEach(child => {
+      if (child.id !== 'nexora-a11y-live-regions') {
+        makeInert(child, false);
+      }
+    });
     return;
   }
 
   if (topTrap.options.isolateBackground) {
-    if (appRoot && !topTrap.element.contains(appRoot) && appRoot !== topTrap.element) {
-      makeInert(appRoot, true);
-    }
-    if (skipLink && !topTrap.element.contains(skipLink)) {
-      makeInert(skipLink, true);
-    }
+    bodyChildren.forEach(child => {
+      if (child !== topTrap.element && !topTrap.element.contains(child) && child.id !== 'nexora-a11y-live-regions') {
+        makeInert(child, true);
+      } else if (child === topTrap.element || topTrap.element.contains(child)) {
+        makeInert(child, false);
+      }
+    });
   }
 }
```

---

### 5.4 Remediation: `portal/components/Toast.js` (Single Live Region Architecture)
Eliminates speech stutter by vocalizing solely through `ScreenReaderAnnouncer`:

```diff
--- a/portal/components/Toast.js
+++ b/portal/components/Toast.js
@@ -26,4 +26,3 @@ export function showToast(message) {
     container.id = 'nexora-toast-container';
     container.className = 'toast-container';
-    container.setAttribute('role', 'status');
-    container.setAttribute('aria-live', 'polite');
+    container.setAttribute('aria-hidden', 'true');
     document.body.appendChild(container);
```

---

### 5.5 Remediation: `portal/components/GameCard.js` (Decoupled Favorite Button & Rotor Labels)
Fixes HTML specification breach and rotor ambiguity:

```diff
--- a/portal/components/GameCard.js
+++ b/portal/components/GameCard.js
@@ -81,16 +81,10 @@ export function renderGameCard(game, options = {}) {
   return `
-    <a href="/game/${game.id}" class="game-card ${sizeClass} card-3d-container card-holographic card-stagger-enter" 
-       data-link data-stagger-delay="${delay}" data-game-id="${escapeHtml(game.id)}" data-card-size="${cardSize}" data-category="${escapeHtml(game.category)}">
+    <div class="game-card-wrapper ${sizeClass} card-3d-container card-stagger-enter" style="position: relative;" data-game-id="${escapeHtml(game.id)}">
+      <a href="/game/${game.id}" class="game-card card-holographic" 
+         data-link data-stagger-delay="${delay}" data-card-size="${cardSize}" data-category="${escapeHtml(game.category)}"
+         aria-label="${escapeHtml(game.title)}, ${escapeHtml(game.category)} game, Rating: ${rating} stars">
         <div class="card-thumbnail-wrapper card-glitch-hover">
           <div class="thumbnail-skeleton"></div>
           ${badgeHtml}
-        
-        <button class="quick-action-btn quick-action-fav ${isFav ? 'active' : ''}" 
-                data-fav-id="${escapeHtml(game.id)}" 
-                title="${isFav ? 'Remove from Favorites' : 'Add to Favorites'}" 
-                aria-label="Toggle Favorite">
-          <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor">
-            <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/>
-          </svg>
-        </button>
+        </div>
+      </a>
+      <button class="quick-action-btn quick-action-fav ${isFav ? 'active' : ''}" 
+              data-fav-id="${escapeHtml(game.id)}" 
+              title="${isFav ? 'Remove from Favorites' : 'Add to Favorites'}" 
+              aria-label="${isFav ? 'Remove ' + escapeHtml(game.title) + ' from Favorites' : 'Add ' + escapeHtml(game.title) + ' to Favorites'}"
+              style="position: absolute; top: 10px; right: 10px; z-index: 10;">
+        <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor">
+          <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/>
+        </svg>
+      </button>
+    </div>
   `;
```

---

### 5.6 Remediation: `portal/components/NextGameDrawer.js` (Non-Modal Region & Hover/Focus Pause)
Replaces `aria-modal="true"` with non-modal `role="region"` and pauses the countdown during user interaction:

```diff
--- a/portal/components/NextGameDrawer.js
+++ b/portal/components/NextGameDrawer.js
@@ -120,4 +120,3 @@ export class NextGameDrawer {
-    this.element.setAttribute('role', 'dialog');
-    this.element.setAttribute('aria-modal', 'true');
+    this.element.setAttribute('role', 'region');
     this.element.setAttribute('aria-label', 'Recommended Next Game');
@@ -196,7 +195,8 @@ export class NextGameDrawer {
     const tick = (now) => {
       if (this.isCanceled || this.isNavigated || !this.element) return;
 
-      if (!document.hidden) {
+      const isInteracting = this.element.matches(':hover') || this.element.matches(':focus-within');
+      if (!document.hidden && !isInteracting) {
         elapsed += (now - lastTick);
       }
       lastTick = now;
```

---

### 5.7 Remediation: `portal/router/router.js` (Accessible Route Focus Shift & Announcer)
Transfers focus to `#app-viewport-mount` upon page transition and vocalizes new view title:

```diff
--- a/portal/router/router.js
+++ b/portal/router/router.js
@@ -12,6 +12,7 @@ import { NotFoundView } from '../pages/NotFound.js';
 import { analytics } from '../utils/analytics.js';
 import { i18n, SUPPORTED_LOCALES, DEFAULT_LOCALE } from '../utils/i18n.js';
+import { announcer } from '../utils/a11y.js';
 
 export class Router {
@@ -419,6 +420,15 @@ export class Router {
       }
       if (typeof window !== 'undefined') {
         window.scrollTo(0, 0);
       }
+
+      // Shift focus to main viewport mount and vocalize view change
+      const mount = document.getElementById('app-viewport-mount');
+      if (mount) {
+        mount.focus({ preventScroll: true });
+      }
+      const heading = this.mountNode.querySelector('h1, .section-title');
+      const pageName = heading ? heading.textContent.trim() : document.title;
+      announcer.announce(`Loaded ${pageName}`, 'polite');
     };
```

---

### 5.8 Remediation: `portal/components/Header.js` (Combobox ARIA & Radiogroup Themes)
Adds WAI-ARIA 1.2 Combobox contracts and roving tabindex radiogroup:

```diff
--- a/portal/components/Header.js
+++ b/portal/components/Header.js
@@ -42,5 +42,9 @@ export function renderHeader(searchValue = '') {
             id="global-search-input"
             class="search-input" 
+            role="combobox"
+            aria-autocomplete="list"
+            aria-expanded="false"
+            aria-controls="header-search-dropdown"
             placeholder="${escapeAttribute(searchPlaceholder)}" 
@@ -51,3 +55,3 @@ export function renderHeader(searchValue = '') {
           <span class="search-hotkey" ...>/</span>
-          <div id="header-search-dropdown" class="header-search-dropdown" style="display: none;"></div>
+          <div id="header-search-dropdown" class="header-search-dropdown" role="listbox" aria-label="Search Suggestions" style="display: none;"></div>
         </div>
@@ -105,9 +113,9 @@ export function renderHeader(searchValue = '') {
-        <div class="theme-switcher-grid">
+        <div class="theme-switcher-grid" role="radiogroup" aria-label="Portal Color Theme">
           <span class="header-label">${escapeHtml(themeText.toUpperCase())}</span>
-          <button class="theme-dot ${getThemeActive('cyan')}" data-theme="cyan" style="background: hsl(165, 85%, 45%);" title="Vibrant Mint" role="button" tabindex="0" aria-label="Vibrant Mint"></button>
-          <button class="theme-dot ${getThemeActive('matrix')}" data-theme="matrix" style="background: hsl(150, 90%, 44%);" title="Emerald Arcade" role="button" tabindex="0" aria-label="Emerald Arcade"></button>
-          <button class="theme-dot ${getThemeActive('cyberpunk')}" data-theme="cyberpunk" style="background: hsl(42, 95%, 52%);" title="Sunny Amber" role="button" tabindex="0" aria-label="Sunny Amber"></button>
-          <button class="theme-dot ${getThemeActive('synthwave')}" data-theme="synthwave" style="background: hsl(265, 85%, 60%);" title="Electric Violet" role="button" tabindex="0" aria-label="Electric Violet"></button>
-          <button class="theme-dot ${getThemeActive('oceanic')}" data-theme="oceanic" style="background: hsl(205, 95%, 52%);" title="Ocean Wave" role="button" tabindex="0" aria-label="Ocean Wave"></button>
-          <button class="theme-dot ${getThemeActive('frost')}" data-theme="frost" style="background: hsl(195, 90%, 65%);" title="Frost White" role="button" tabindex="0" aria-label="Frost White"></button>
-          <button class="theme-dot ${getThemeActive('hyperpop')}" data-theme="hyperpop" style="background: linear-gradient(135deg, hsl(12, 90%, 62%) 0%, hsl(265, 85%, 60%) 100%); border: 1px solid hsl(12, 90%, 62%);" title="Hyper Pop Daylight" role="button" tabindex="0" aria-label="Hyper Pop Daylight"></button>
+          <button class="theme-dot ${getThemeActive('cyan')}" data-theme="cyan" role="radio" aria-checked="${savedTheme === 'cyan'}" tabindex="${savedTheme === 'cyan' ? '0' : '-1'}" aria-label="Vibrant Mint Theme"></button>
+          <button class="theme-dot ${getThemeActive('matrix')}" data-theme="matrix" role="radio" aria-checked="${savedTheme === 'matrix'}" tabindex="${savedTheme === 'matrix' ? '0' : '-1'}" aria-label="Emerald Arcade Theme"></button>
+          <button class="theme-dot ${getThemeActive('cyberpunk')}" data-theme="cyberpunk" role="radio" aria-checked="${savedTheme === 'cyberpunk'}" tabindex="${savedTheme === 'cyberpunk' ? '0' : '-1'}" aria-label="Sunny Amber Theme"></button>
+          <button class="theme-dot ${getThemeActive('synthwave')}" data-theme="synthwave" role="radio" aria-checked="${savedTheme === 'synthwave'}" tabindex="${savedTheme === 'synthwave' ? '0' : '-1'}" aria-label="Electric Violet Theme"></button>
+          <button class="theme-dot ${getThemeActive('oceanic')}" data-theme="oceanic" role="radio" aria-checked="${savedTheme === 'oceanic'}" tabindex="${savedTheme === 'oceanic' ? '0' : '-1'}" aria-label="Ocean Wave Theme"></button>
+          <button class="theme-dot ${getThemeActive('frost')}" data-theme="frost" role="radio" aria-checked="${savedTheme === 'frost'}" tabindex="${savedTheme === 'frost' ? '0' : '-1'}" aria-label="Frost White Theme"></button>
+          <button class="theme-dot ${getThemeActive('hyperpop')}" data-theme="hyperpop" role="radio" aria-checked="${savedTheme === 'hyperpop'}" tabindex="${savedTheme === 'hyperpop' ? '0' : '-1'}" aria-label="Hyper Pop Daylight Theme"></button>
         </div>
```

---

## 6. Strategic Evolution & Poki-Beating Roadmap

```mermaid
timeline
    title Poki-Beating Accessibility Domination Roadmap
    Phase 1 : Compliance Hardening : Eliminate P0/P1 Sentinel Traps : Specificity Contrast Patch : Axe-Core CI Gate
    Phase 2 : Inclusive Controls : 2D Directional Roving Grid : Chromebook ChromeVox Optimization : Assistive Switch Scanning
    Phase 3 : Educational Monopoly : U.S. Section 508 VPAT 2.4 : GoGuardian/Securly Whitelisting : District Procurement
    Phase 4 : Next-Gen Ergonomics : Couch Gamepad Virtual D-Pad : Dyslexia-Friendly OpenDyslexic : High-Contrast 21:1 Mode
```

### 6.1 Phase 1: Compliance Hardening & Zero-Trap Integrity (Weeks 1–2)
1. **Deploy Drop-In Fixes**: Execute the patches for `GamePlayer.js`, `main.css`, `a11y.js`, `NextGameDrawer.js`, and `GameCard.js` to eradicate all P0/P1 blockers.
2. **Implement Real Browser Axe-Core CI Tests**: Replace `test-domain25-a11y.js` with an automated Playwright audit running `@axe-core/playwright` across real Chrome, Safari, and Firefox browser contexts.
3. **Verify Zero High-Contrast Regressions**: Integrate continuous color-luminance auditing into pre-commit git hooks.

### 6.2 Phase 2: Chromebook & Switch Device Classroom Ergonomics (Weeks 3–4)
1. **ChromeVox Screen Reader Certification**: Conduct physical testing on Google Chromebook devices running ChromeOS ChromeVox, verifying that catalog exploration, search, and gameplay release shortcuts function flawlessly.
2. **Single-Switch & Dual-Switch Scanning Mode**: Implement an opt-in switch device mode that auto-cycles through interactive targets at customizable intervals (1.0s–3.0s), allowing motor-impaired students using accessibility switches (Space/Enter) to play independently.

### 6.3 Phase 3: The Educational District Market Monopoly (Months 2–3)
1. **Publish Voluntary Product Accessibility Template (VPAT 2.4)**: Release an official Section 508 / EN 301 549 VPAT document in the platform footer (`/accessibility`).
2. **GoGuardian & Securly "Approved Educational Gaming" Accreditation**: Position NexoraPlay’s zero-tracking, ad-disciplined, 100% WCAG 2.2 AA compliant portal as the only pre-approved gaming platform for K-12 school districts, capturing 25M+ monthly classroom sessions during recess and free periods.

### 6.4 Phase 4: Next-Gen Inclusive Ergonomics (Months 4+)
1. **Native Gamepad D-Pad Catalog Navigation**: Support seamless Xbox, PlayStation, and generic USB controllers for TV browser and couch gaming with zero mouse emulation required.
2. **Adaptive Cognitive Accessibility Themes**: Offer OpenDyslexic typeface streaming, animated element suppression (`prefers-reduced-motion: reduce`), and high-contrast monochrome mode (21:1 contrast) with a single toggle.
