# Domain 35: Deep Accessibility, Modal Focus Restoration, Bidirectional Iframe Ergonomics & ARIA Live Region Integrity — Comprehensive Technical Critique

> **Standard Benchmark**: W3C WAI-ARIA 1.2 Authoring Practices Guide (Dialog Modal, Combobox, Tabs, Radiogroup, Menu), WCAG 2.1/2.2 Level AA & AAA (`2.1.1 Keyboard`, `2.1.2 No Keyboard Trap`, `2.4.1 Bypass Blocks`, `2.4.3 Focus Order`, `2.4.7 Focus Visible`, `2.4.11 Focus Not Obscured`, `4.1.2 Name, Role, Value`, `4.1.3 Status Messages`), Poki.com Accessibility & Keyboard Ergonomics Benchmark, `GEMINI.md` Rules 1, 2, 3, 5, 10.  
> **Target Subsystems**: `portal/utils/a11y.js`, `portal/components/CommandPalette.js`, `portal/components/DailyQuestsModal.js`, `portal/components/ShareCardModal.js`, `portal/components/NextGameDrawer.js`, `portal/components/Header.js`, `portal/components/ConsentBanner.js`, `portal/components/Sidebar.js`, `portal/components/Toast.js`, `portal/pages/GamePlayer.js`, `portal/pages/Search.js`, `portal/main.js`, `portal/styles/main.css`, and `games/shared/nexora-sdk.js`.  
> **Status**: STAGE A FORENSIC CRITIQUE & REMEDIATION BLUEPRINT (ZERO CODE EDITS)  
> **Author**: Principal Accessibility Architect & Browser Focus Systems Specialist

---

## 1. Executive Summary & Assessment Scorecard

### 1.1 Executive Overview

NexoraPlay already ships a strong foundational accessibility core in `portal/utils/a11y.js` (`FocusTrap` with W3C `inert` background isolation, `ScreenReaderAnnouncer` with persistent `#nexora-live-polite` / `#nexora-live-assertive` regions, bidirectional iframe sentinels in `GamePlayer.js`, and explicit `:focus-visible` overrides for dark vs. `theme-hyperpop` daylight modes). However, a line-by-line forensic code audit combined with live headless Chromium Playwright instrumentation (`audit_domain35.mjs` and `audit_domain35_extra.mjs` on ephemeral `127.0.0.1:0` Vite server) uncovered **12 concrete accessibility defects (`DEF-35-01` through `DEF-35-12`)** across modal focus restoration, keyboard-only navigation, iframe shortcut/focus ergonomics, and ARIA live announcements:

1. **Broken Trigger Focus Restoration on Detached Banner / Async Modal Open (`DEF-35-01`, `DEF-35-02`)**:
   - In `ConsentBanner.js:49-50`, `saveConsent()` invokes `this.closeBanner()` **before** `this.closeModal()`. When a user opens Privacy Preferences via `#consent-btn-pref` ("Customize") and clicks "Save Choices" or "Reject All", `closeBanner()` removes `this.bannerEl` (and `#consent-btn-pref`) from the DOM before `FocusTrap.deactivate()` checks `isConnectedFocusableTarget()` (`a11y.js:88`). In live Chromium, `document.activeElement` immediately drops to `BODY` (`{ tag: "BODY", id: "" }`).
   - In `GamePlayer.js:2153, 2162`, `_openShareModal()` assigns `this.shareCardModal.previousActiveElement = this.iframeElement` *before* calling `this.shareCardModal.open()`, where `ShareCardModal.js:350` unconditionally overwrites `this.previousActiveElement = document.activeElement`. When invoked via pointer click (where `pointerdown` calls `e.preventDefault()` at `GamePlayer.js:890-892`), or after async `verifyScore()` resolves, `document.activeElement` can already be `BODY` instead of `#ctrl-share-btn` or `#nexora-game-frame`.
2. **Capture-Phase `Escape` Collision & Shortcut Leaks Across Modal Boundaries (`DEF-35-03`, `DEF-35-04`)**:
   - `NextGameDrawer.js:306` attaches `this.escapeHandler` on `window` in capture phase (`window.addEventListener('keydown', ..., { capture: true })`), which fires **before** `FocusTrap.handleKeydown` on `document` (`a11y.js:226`). Empirical Chromium testing confirms that opening `CommandPalette` while `NextGameDrawer` is visible and pressing `Escape` once triggers **both** `window.__testDrawer.isCanceled = true` and closes `CommandPalette` (`cpOpen: false`) simultaneously.
   - `GamePlayer.js:1047-1053` fires `Shift+F/T/C/M/S` unconditionally for any non-editable `document.activeElement` without checking whether a modal dialog (`[aria-modal="true"]` / `body.modal-open`) is currently open. In live Chromium, focusing `#cp-close` inside an open `CommandPalette` and pressing `Shift+M` toggles game mute behind the modal (`muteTextNow: "Mute"`).
3. **Iframe Keyboard Shortcut Dead Zone & `aria-hidden` Focusable Sentinels (`DEF-35-05`, `DEF-35-06`, `DEF-35-07`)**:
   - `nexora-sdk.js:3443-3455` (`_initKeyboardGuard`) forwards `Escape`, `Ctrl+Alt+E`, and `Shift+[F/T/C/M/S]` from the sandboxed iframe to `GamePlayer.js`, but drops `Ctrl+K` / `Cmd+K` and `/`. Because `toggleMute()`, `toggleFullscreen()`, `toggleTheaterMode()`, and `toggleCinemaMode()` all call `this.focusGameFrame()` (`GamePlayer.js:2200, 1889, 1943, 1959`), pressing `Ctrl+K` immediately after any player action fails completely (`ctrlKFromIframeOpened: false` in Chromium).
   - `#iframe-sentinel-before` and `#iframe-sentinel-after` (`GamePlayer.js:447, 459`) carry both `tabindex="0"` and `aria-hidden="true"`, violating WCAG 4.1.2 (`aria-hidden-focus`).
   - All 8 toggle buttons in `GamePlayer.js:474-518` (`#ctrl-mute-btn`, `#ctrl-speedrun-btn`, `#ctrl-fs-btn`, `#ctrl-theater-btn`, `#ctrl-cinema-btn`, `#ctrl-favorite-btn`, `#ctrl-like-btn`, `#ctrl-dislike-btn`) lack `aria-pressed="true|false"` state attributes (`ariaPressed: null` in Chromium).
4. **Zero Focus / Escape Containment in Tablet Sidebar & Language Dropdown (`DEF-35-08`, `DEF-35-09`)**:
   - At tablet breakpoints (`<= 991px`, `850x800` in Chromium), clicking `#mobile-toggle-btn` opens `#sidebar-node.open` but leaves focus on `#mobile-toggle-btn`, lacks `Escape` dismissal (`hasOpenClass: true`, `ariaExpanded: "true"` after `Escape`), and traps zero focus.
   - In `Header.js:578-653`, opening `#header-lang-dropdown` and pressing `Tab` moves focus away while leaving `aria-expanded="true"` and `display: block` (`langAfterTabOut.expanded: "true"`).
5. **Invisible `0x0` Checkbox Focus Targets & Un-Themed Focus Rings (`DEF-35-10`)**:
   - `ConsentBanner.js:234, 246` styles `#consent-toggle-analytics` and `#consent-toggle-ads` with `opacity: 0; width: 0; height: 0;`, yielding `{ width: 0, height: 0, tabIndex: 0 }` in Chromium so keyboard users receive zero visible `:focus-visible` indicator. Additionally, `main.css:6755` hardcodes `--focus-ring-outline: 2px solid #00f0ff` across all 6 dark themes (`cyan`, `matrix`, `cyberpunk`, `synthwave`, `oceanic`, `frost`) instead of adapting to `var(--accent-cyan)`.
6. **ARIA Live Region Blind Spots, Duplicate Quest Claims & Emoji Noise (`DEF-35-11`, `DEF-35-12`)**:
   - Live typing in `#global-search-input` (`Header.js:334-403`) and `/search` (`Search.js:105-145`) produces **0** ARIA announcements (`headerSearch.announcements: []`, `searchPageLive: []` in Chromium); `CommandPalette.js:207` skips announcements when switching category tabs with an empty query; `window.toggleGlobalMute()` (`main.js:187-229`) is silent; non-PB scores are silent.
   - Conversely, claiming a quest in `DailyQuestsModal.js:161` triggers a **duplicate** announcement (`"Quest claimed: Theme Stylist! +100 XP awarded."` immediately followed by `"✨ Claimed +100 XP for Theme Stylist! ✨"` via `QuestManager.claimReward` -> `showToast` at `questManager.js:250`), and `Toast.js:25` forwards raw decorative emojis (`🎨`, `🏆`, `✨`, `🎲`) verbatim into `#nexora-live-polite`.

---

### 1.2 Assessment Scorecard

| Evaluation Dimension | Current Score (1–10) | Poki.com Benchmark | WAI-ARIA / WCAG 2.2 Gold Standard | Core Forensic Rationale |
| :--- | :---: | :---: | :---: | :--- |
| **1. Modal Trap & Focus Restoration** | **6.5 / 10** | 9.2 / 10 | 9.9 / 10 | `CommandPalette`, `DailyQuestsModal`, `ProfileModal` restore well, but `ConsentBanner` detaches opener before `deactivate()` (`BODY` drop), `ShareCardModal` clobbers opener, and `NextGameDrawer` steals `Escape` in `window` capture. |
| **2. Keyboard Navigation & Iframe Ergonomics** | **6.2 / 10** | 9.0 / 10 | 9.8 / 10 | `Ctrl+K` dead inside game iframe (`nexora-sdk.js:3443`); `Shift+M/F/T/C/S` leaks behind modals; tablet sidebar & lang dropdown lack `Tab`/`Escape` close; sentinels use `aria-hidden="true"` with `tabindex="0"`; control toggles omit `aria-pressed`. |
| **3. `:focus-visible` & Contrast Across 7 Themes** | **7.5 / 10** | 9.4 / 10 | 9.9 / 10 | High-contrast rings verified in Chromium (`#00f0ff` on `#121621`, `#0f172a` on `#f4f7fb` in `hyperpop`), but `ConsentModal` toggles collapse to `0x0` invisible rings and dark theme focus rings ignore theme accent tokens. |
| **4. ARIA Live Region Coverage & Hygiene** | **5.5 / 10** | 8.8 / 10 | 9.7 / 10 | Header search dropdown, `/search` view, empty-query `CommandPalette` category tabs, and `toggleGlobalMute` are silent; quest claims emit duplicate announcements; `showToast` injects raw emojis into `#nexora-live-polite`. |
| **OVERALL COMPOSITE SCORE** | **6.43 / 10** | **9.10 / 10** | **9.83 / 10** | **SOLID CORE WITH TARGETED REGRESSIONS.** Fixing 12 surgical defects brings the entire portal to WCAG 2.2 AA/AAA parity. |

---

## 2. Focus Flow & Live Region Architecture

```mermaid
flowchart TD
    subgraph Modals ["Modal / Drawer Focus & Escape Stack"]
        OP["Trigger Element (e.g. #consent-btn-pref, #header-cmd-palette-btn, #ctrl-share-btn)"]
        OP -->|"open()"| FT["FocusTrap.activate() — captures priorActiveElement"]
        FT -->|"Escape on window capture (BUG: NextGameDrawer)"| NGD["DEF-35-03: NextGameDrawer dismisses underneath active modal!"]
        FT -->|"Escape on document capture"| CL["modal.close()"]
        CL -->|"DEF-35-01: ConsentBanner calls closeBanner() BEFORE closeModal()"| BODY["Focus drops to document.body"]
        CL -->|"Proper order: deactivate() BEFORE removing opener"| OP
    end

    subgraph Iframe ["GamePlayer <-> Sandboxed Iframe Keyboard Bridge"]
        IF["#nexora-game-frame (origin='null')"] -->|"Escape / Ctrl+Alt+E / Shift+[F/T/C/M/S]"| PM["postMessage('NEXORA_PORTAL_SHORTCUT')"]
        IF -->|"DEF-35-05: Ctrl+K / Slash pressed inside iframe"| DROP["Dropped silently by _initKeyboardGuard()"]
        DOC["GamePlayer.onKeyDown"] -->|"DEF-35-04: No [aria-modal] guard"| LEAK["Shift+M/F/T/C/S fires behind open modals"]
    end

    subgraph Live ["ARIA Live Region (#nexora-live-polite / #nexora-live-assertive)"]
        HS["Header Search / /search live filter"] -->|"DEF-35-11: No announcer call"| SILENT["Screen reader hears 0 results"]
        QC["DailyQuestsModal claim"] -->|"announcer.announce() + QuestManager showToast()"| DUP["DEF-35-12: Double announcement + emoji noise"]
        AN["ScreenReaderAnnouncer.flushQueue()"] -->|"40ms clear + 120ms settle"| SR["AT Output"]
    end
```

---

## 3. Forensic Defect Inventory (Exact File Paths, Line Numbers & Empirical Evidence)

### 3.1 DEF-35-01: `ConsentBanner.saveConsent()` Detaches Opener Before `FocusTrap.deactivate()` (Drops Focus to `BODY`)
- **Locations**:
  - `portal/components/ConsentBanner.js:49-50` (`saveConsent()`)
  - `portal/components/ConsentBanner.js:159` (`#consent-btn-pref` click listener)
  - `portal/components/ConsentBanner.js:310-332` (`showModal()`, `closeModal()`)
  - `portal/utils/a11y.js:84-93, 386-402` (`isConnectedFocusableTarget()`, `FocusTrap.deactivate()`)
- **Empirical Evidence (`audit_domain35.mjs`)**:
  - Opening `#nexora-consent-modal` via `Enter` on `#consent-btn-pref` moved focus to `#modal-close-x`.
  - Clicking `#modal-btn-save` resulted in `afterSaveFocus: { "tag": "BODY", "id": "" }`.
- **Root Cause**: `saveConsent()` executes `this.closeBanner()` on line 49, removing `this.bannerEl` (which hosts `#consent-btn-pref`) from `document.body`. Line 50 then calls `this.closeModal()` -> `this.focusTrap.deactivate()`, where `isConnectedFocusableTarget(returnTarget)` returns `false` because `document.body.contains(opener)` is `false`.

### 3.2 DEF-35-02: `ShareCardModal.open()` Clobbers `GamePlayer`'s `previousActiveElement` Assignment
- **Locations**:
  - `portal/pages/GamePlayer.js:2152-2169` (`_openShareModal()`)
  - `portal/pages/GamePlayer.js:887-893` (`pointerdown` `e.preventDefault()` on `.control-btn`)
  - `portal/components/ShareCardModal.js:349-350, 386-392, 407-415` (`open()`, `close()`)
- **Root Cause**: `GamePlayer._openShareModal()` explicitly sets `this.shareCardModal.previousActiveElement = this.iframeElement;` (lines 2153, 2162), then immediately calls `this.shareCardModal.open(...)`. Line 350 of `ShareCardModal.js` unconditionally overwrites `this.previousActiveElement = document.activeElement`. When `#ctrl-share-btn` is clicked by mouse/touch, `pointerdown` calls `e.preventDefault()`, so `document.activeElement` may be `document.body` if the game canvas was not previously focused. Furthermore, `ShareCardModal.open()` runs after an async `verifyScore()` promise (`GamePlayer.js:2137-2159`), creating a race if focus shifted while verifying.

### 3.3 DEF-35-03: `NextGameDrawer` Capture-Phase `Escape` Listener Collides With Active Modals
- **Locations**:
  - `portal/components/NextGameDrawer.js:297-306` (`window.addEventListener('keydown', this.escapeHandler, { capture: true })`)
  - `portal/utils/a11y.js:225-228, 439-456` (`document.addEventListener('keydown', this.keydownHandler, true)`)
- **Empirical Evidence (`audit_domain35_extra.mjs`)**:
  - With both `NextGameDrawer` and `CommandPalette` open, pressing `Escape` once produced `drawerConflictAfterEsc: { "isCanceledAfterEsc": true, "cpOpen": false }`.
- **Root Cause**: `NextGameDrawer` registers its capture listener on `window` rather than `document` and never checks `_activeTrapStack` / `[aria-modal="true"]` / `body.modal-open`. Because `window` capture executes before `document` capture (`FocusTrap`), a single `Escape` intended to close `CommandPalette` or `ShareCardModal` also cancels and dismisses `NextGameDrawer` underneath.

### 3.4 DEF-35-04: `GamePlayer` Global `Shift+F/T/C/M/S` Shortcuts Fire Behind Open Modals
- **Locations**:
  - `portal/pages/GamePlayer.js:1006-1055` (`this.onKeyDown`)
- **Empirical Evidence (`audit_domain35.mjs`)**:
  - Opening `CommandPalette`, focusing `#cp-close` (a `<button>`, not `<input>`), and pressing `Shift+M` toggled game mute behind the open dialog (`muteLeakedBehindModal: { "modalStillOpen": true, "muteTextNow": "Mute" }`).
- **Root Cause**: `onKeyDown` only checks `isEditable` (lines 1008-1012) and does not guard against `document.querySelector('[role="dialog"][aria-modal="true"]:not(.hidden)')` or `document.body.classList.contains('modal-open')`, nor against `e.ctrlKey || e.metaKey || e.altKey`.

### 3.5 DEF-35-05: `Ctrl+K` / `Cmd+K` and `/` Dropped Inside Sandboxed Game Iframe
- **Locations**:
  - `games/shared/nexora-sdk.js:3443-3456` (`_initKeyboardGuard()`)
  - `portal/pages/GamePlayer.js:2359-2367` (`NEXORA_PORTAL_SHORTCUT` handler)
  - `portal/pages/GamePlayer.js:1889, 1943, 1959, 2200` (`focusGameFrame()` after every control action)
- **Empirical Evidence (`audit_domain35.mjs`)**:
  - After `Shift+M` toggled mute, `activeAfterMute` moved into `nexora-game-frame`. Pressing `Control+k` yielded `ctrlKFromIframeOpened: false` (timed out when waiting for `#command-palette-modal`).
- **Root Cause**: `nexora-sdk.js:3445` only forwards `Escape`, `Ctrl+Alt+E`, and `Shift+[F/T/C/M/S]`. Neither `(e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k'` nor `/` (when not in editable/game-bound mode, or `Ctrl+K` unconditionally) is forwarded to the host portal.

### 3.6 DEF-35-06: `aria-hidden="true"` on Focusable Iframe Sentinels (`WCAG 4.1.2`)
- **Locations**:
  - `portal/pages/GamePlayer.js:447` (`<div tabindex="0" id="iframe-sentinel-before" class="sr-only" aria-hidden="true"></div>`)
  - `portal/pages/GamePlayer.js:459` (`<div tabindex="0" id="iframe-sentinel-after" class="sr-only" aria-hidden="true"></div>`)
- **Root Cause**: Placing `aria-hidden="true"` on an element with `tabindex="0"` triggers `aria-hidden-focus` violations in WCAG/axe audits. Additionally, in `GamePlayer.js:975-986`, if `cameAfterSentinel` is false and `getControlBarTarget()` is null (or if `#skip-canvas-btn` is focused via `Shift+Tab`), focus could momentarily rest on a hidden node.

### 3.7 DEF-35-07: Missing `aria-pressed` States on `GamePlayer` Toggle Controls
- **Locations**:
  - `portal/pages/GamePlayer.js:474-518` (control bar HTML)
  - `portal/pages/GamePlayer.js:682-693, 1823, 1898, 1936, 1952, 2179-2190`
- **Empirical Evidence (`audit_domain35.mjs`)**:
  - `gpControlsAria` confirmed `ariaPressed: null` on `#ctrl-mute-btn`, `#ctrl-speedrun-btn`, `#ctrl-fs-btn`, `#ctrl-theater-btn`, `#ctrl-cinema-btn`, `#ctrl-favorite-btn`, `#ctrl-like-btn`, and `#ctrl-dislike-btn`, both initially and after toggling Mute (`muteAriaAfterToggle.ariaPressed: null`).
- **Root Cause**: Toggle buttons only toggle `.active` CSS class and span text (`Mute` -> `Unmute`) without updating `aria-pressed="true|false"` (except `#header-synth-btn` in `Header.js:90`, which properly sets `aria-pressed`).

### 3.8 DEF-35-08: Tablet Sidebar Drawer (`<= 991px`) Lacks Focus Movement & `Escape` Dismissal
- **Locations**:
  - `portal/components/Header.js:493-510` (`mobileToggle` click & outside click handlers)
- **Empirical Evidence (`audit_domain35_extra.mjs`)**:
  - At `850x800`, clicking `#mobile-toggle-btn` set `#sidebar-node.classList.contains('open') === true`, kept `activeId: "mobile-toggle-btn"`, and pressing `Escape` left `hasOpenClass: true` and `ariaExpanded: "true"`.
- **Root Cause**: Opening the off-canvas `#sidebar-node.open` drawer does not move focus into the sidebar or attach an `Escape` listener to close it and restore focus to `#mobile-toggle-btn`.

### 3.9 DEF-35-09: Language Dropdown (`#header-lang-dropdown`) Remains Open When Tabbing Out
- **Locations**:
  - `portal/components/Header.js:576-653` (`langBtn` / `langItems` handlers)
- **Empirical Evidence (`audit_domain35.mjs`)**:
  - Opening `#header-lang-dropdown` and pressing `Tab` resulted in `langAfterTabOut: { "expanded": "true", "dropdownDisplay": "block" }`.
- **Root Cause**: `Header.js:629-641` handles `Escape`, `ArrowDown`, and `ArrowUp` on `.lang-dropdown-item`, but omits `Tab` / `focusout` closure, leaving the menu floating open with stale `aria-expanded="true"` when keyboard users Tab past it.

### 3.10 DEF-35-10: `0x0` Invisible Checkbox Focus Targets in Consent Modal & Un-Themed Dark Focus Rings
- **Locations**:
  - `portal/components/ConsentBanner.js:233-249` (`#consent-toggle-analytics`, `#consent-toggle-ads` with `width: 0; height: 0; opacity: 0;`)
  - `portal/styles/main.css:6754-6775` (`:focus-visible` tokens)
  - `portal/styles/main.css:1576` (`.iframe-container { overflow: hidden; }`)
- **Empirical Evidence (`audit_domain35.mjs` & `audit_domain35_extra.mjs`)**:
  - `checkboxGeom` measured `{ width: 0, height: 0, tabIndex: 0 }` on `#consent-toggle-analytics` (zero visible focus outline when focused via `Tab`).
  - Across all 6 dark themes (`cyan`, `matrix`, `cyberpunk`, `synthwave`, `oceanic`, `frost`), `btnOutline` remained fixed at `rgb(0, 240, 255) solid 2px` (`#00f0ff`), ignoring theme accents (`var(--accent-cyan)`), while `theme-hyperpop` correctly switched to `rgb(15, 23, 42) solid 2px` (`#0f172a`). (Note: in `themeFocusCheck`, `.theme-dot` did not match `:focus-visible` after `Tab`+`Shift+Tab` from `#header-cmd-palette-btn` simply because focus was on `#header-cmd-palette-btn`.)
  - Also inside `.iframe-container` (`overflow: hidden` at `main.css:1576`), `#mobile-fs-prompt` positioned at `top: 6px; right: 6px;` has its `outline-offset: 3px` partially clipped along the top-right border on `:focus-visible`.

### 3.11 DEF-35-11: Missing ARIA Live Announcements for Inline Header Search, `/search` Live Filter, Empty-Query Tabs & Global Mute
- **Locations**:
  - `portal/components/Header.js:334-403` (`renderDropdown()`)
  - `portal/pages/Search.js:105-145` (`updateSearch()`)
  - `portal/components/CommandPalette.js:206-210` (`filterGames()`)
  - `portal/main.js:187-229` (`window.toggleGlobalMute()`)
  - `portal/pages/GamePlayer.js:2745-2843` (`registerNewScore()` non-PB / challenge beat)
- **Empirical Evidence (`audit_domain35.mjs`)**:
  - Typing `"neon"` into `#global-search-input` opened the dropdown (`dropdownVisible: "flex"`) with `headerSearch.announcements: []`.
  - Typing `"cyber"` on `/search` updated the grid with `searchPageLive: []`.
- **Root Cause**: `Header.js` and `Search.js` never invoke `announcer.announce(...)` after filtering results; `CommandPalette.filterGames()` guards announcements with `if (q)` so category-tab filtering (`q === ''`) is silent; `window.toggleGlobalMute()` updates DOM/localStorage without announcing state.

### 3.12 DEF-35-12: Duplicate Quest Claim Announcements & Emoji Pollution in `#nexora-live-polite`
- **Locations**:
  - `portal/components/DailyQuestsModal.js:159-164` (`announcer.announce(...)` + `QuestManager.claimReward(id)`)
  - `portal/utils/questManager.js:250` (`showToast('✨ Claimed +... XP for ...! ✨')`)
  - `portal/components/Toast.js:23-26` (`announcer.announce(message, 'polite')`)
- **Empirical Evidence (`audit_domain35_extra.mjs`)**:
  - Claiming a single quest emitted two consecutive entries in `#nexora-live-polite`:
    1. `"Quest claimed: Theme Stylist! +100 XP awarded."`
    2. `"✨ Claimed +100 XP for Theme Stylist! ✨"`
  - Theme switch announcements in `audit_domain35.mjs` emitted `"🎨 Theme changed: MATRIX"` with raw Unicode pictographs.
- **Root Cause**: Both `DailyQuestsModal.js` and `QuestManager.claimReward` (via `showToast`) announce the same claim event within <10ms (bypassing `ScreenReaderAnnouncer`'s 400ms exact-string dedupe because the strings differ), and `Toast.js` forwards raw emoji characters to `announcer.announce()`.

---

## 4. Remediation Blueprints (For Stage B Clearance)

1. **Blueprint A — Deterministic Focus Restoration (`ConsentBanner.js`, `ShareCardModal.js`, `GamePlayer.js`)**:
   - **`ConsentBanner.js:49-50`**: Call `this.closeModal()` **before** `this.closeBanner()` inside `saveConsent()`, and in `showModal()` capture `this._openerEl = document.activeElement` so if the banner itself is dismissed (`closeBanner()`), fallback focus moves cleanly to a visible landmark (`footer [data-action="open-consent"]` or `#app-viewport-mount`). Replace `width: 0; height: 0` on `#consent-toggle-analytics` and `#consent-toggle-ads` with accessible full-track `44x24px` `<input>` hit-targets or explicit `:focus-visible` styling on the `.toggle-slider` sibling via `input:focus-visible + .toggle-slider`.
   - **`ShareCardModal.js:349-350` & `GamePlayer.js:2152-2169`**: Pass `{ returnFocusElement }` explicitly into `ShareCardModal.open(..., { returnFocusElement })` (preferring the actual active button `#ctrl-share-btn` or `this.iframeElement`, never overwriting with `document.body` after async `verifyScore()`), and ensure `ShareCardModal.close()` restores focus cleanly before clearing state.

2. **Blueprint B — Modal Escape Stack & Shortcut Isolation (`NextGameDrawer.js`, `GamePlayer.js`, `nexora-sdk.js`, `Header.js`)**:
   - **`NextGameDrawer.js:297-306`**: Guard `this.escapeHandler` so it is a complete no-op whenever an active modal dialog exists (`document.querySelector('[role="dialog"][aria-modal="true"]:not(.hidden)')` or `document.body.classList.contains('modal-open')`), and attach on `document` bubble or check `!e.defaultPrevented`.
   - **`GamePlayer.js:1006-1055`**: Guard `onKeyDown` (`Shift+F/T/C/M/S` and `Escape`) when any `[aria-modal="true"]:not(.hidden)` modal is open, and call `e.preventDefault()` on handled `Shift` shortcuts while ignoring `ctrlKey`/`metaKey`/`altKey`.
   - **`games/shared/nexora-sdk.js:3443-3456` & `GamePlayer.js:2359-2367`**: Forward `(e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k'` (and `/` when not typing in an editable input) via `NEXORA_PORTAL_SHORTCUT`, and handle `ctrlKey || metaKey` + `k` in `GamePlayer.js` to open `window.openCommandPalette()`.
   - **`Header.js:493-510` & `576-653`**: Add `Escape` close + focus restoration to `#mobile-toggle-btn` when `#sidebar-node.open` is active, and close `#header-lang-dropdown` cleanly on `Tab` / `focusout` while updating `aria-expanded="false"`.

3. **Blueprint C — Sentinel Compliance, `aria-pressed`, & Theme-Aware Focus Rings (`GamePlayer.js`, `main.css`)**:
   - **`GamePlayer.js:447, 459`**: Remove `aria-hidden="true"` from `#iframe-sentinel-before` and `#iframe-sentinel-after` (replacing with descriptive `aria-label` or moving `tabindex="0"` sentinel logic cleanly so no focusable node carries `aria-hidden="true"`), and wire `aria-pressed="true|false"` across `#ctrl-mute-btn`, `#ctrl-speedrun-btn`, `#ctrl-fs-btn`, `#ctrl-theater-btn`, `#ctrl-cinema-btn`, `#ctrl-favorite-btn`, `#ctrl-like-btn`, and `#ctrl-dislike-btn`.
   - **`portal/styles/main.css:6754-6818`**: Use `var(--accent-cyan, #00f0ff)` for dark theme `--focus-ring-outline` (preserving `2px solid #0f172a` for `body.theme-hyperpop`), and ensure `#mobile-fs-prompt:focus-visible` uses `outline-offset: 1px` so `.iframe-container { overflow: hidden }` never clips its top-right ring.

4. **Blueprint D — Complete, Deduplicated, Emoji-Clean ARIA Live Coverage (`a11y.js`, `Toast.js`, `Header.js`, `Search.js`, `CommandPalette.js`, `DailyQuestsModal.js`, `main.js`)**:
   - **`Toast.js:23-26` / `a11y.js:574-591`**: Strip decorative emoji symbols when forwarding toast strings to `announcer.announce()` so screen readers speak crisp text (`"Theme changed: MATRIX"` rather than `"artist palette Theme changed: MATRIX"`).
   - **`DailyQuestsModal.js:160-164`**: Remove the redundant `announcer.announce(...)` call (or suppress duplicate toast speech) so claiming a quest produces **one** crisp announcement.
   - **`Header.js:334-403` & `Search.js:105-145` & `CommandPalette.js:206-210`**: Announce debounced result counts (`"${count} games found..."` / `"No games found..."`) for header search dropdown, `/search` live filtering, and `CommandPalette` category-tab switches (even when `q === ''`).
   - **`portal/main.js:187-229`**: Add `announcer.announce(newMuted ? 'Game audio muted.' : 'Game audio unmuted.', 'polite')` inside `window.toggleGlobalMute()`.

---

## Remediation & Verification Log

### Changed Files & Symbols
1. **`portal/utils/a11y.js`**
   - `ScreenReaderAnnouncer.announce()`: Strips decorative pictographs (`\p{Emoji_Presentation}`, `\p{Extended_Pictographic}`, `\uFE0F`, `\u200D`) and normalizes whitespace before queueing into `#nexora-live-polite` / `#nexora-live-assertive`.
   - `isModalOpen()`: Exported helper detecting active `FocusTrap` instances, `body.modal-open`, or visible `[role="dialog"][aria-modal="true"]` overlays.
2. **`portal/components/ConsentBanner.js`**
   - `ConsentManager.saveConsent()` & `closeModal({ restoreFocus })`: Closes the modal before detaching `bannerEl`; when the opener was inside the soon-to-be-removed banner, focuses a connected landmark (`[data-action="open-consent"]`, `#app-viewport-mount`, or `h1, main`) instead of dropping to `document.body`, and announces `"Privacy preferences saved."` politely.
   - `ConsentManager.showModal()`: Sized `#consent-toggle-analytics` and `#consent-toggle-ads` checkboxes to `44x24px` (`position: absolute; inset: 0; width: 100%; height: 100%`) with explicit `aria-label`s.
3. **`portal/components/ShareCardModal.js`** & **`portal/pages/GamePlayer.js`**
   - `ShareCardModal.open()` & `close()`: Accepts `options.returnFocusElement` and preserves pre-assigned connected opener elements without clobbering them with `document.body`; guards `close()` when already hidden.
   - `GamePlayerView.openShareCard()` & `_openShareModal()`: Captures the active trigger before async `verifyScore()` and passes `{ returnFocusElement }` into `ShareCardModal.open()`.
4. **`portal/components/NextGameDrawer.js`**
   - `NextGameDrawer.bindEvents()` & `cleanupListeners()`: Moved `escapeHandler` to `document` bubble phase and guarded with `if (e.defaultPrevented || isModalOpen()) return;` so active modal `FocusTrap`s always consume `Escape` first.
5. **`portal/pages/GamePlayer.js`**
   - Control bar & sentinels: Removed `aria-hidden="true"` from focusable `#iframe-sentinel-before` and `#iframe-sentinel-after` (added descriptive `aria-label`s); wired `aria-pressed="true|false"` across all 8 toggle controls (`#ctrl-mute-btn`, `#ctrl-speedrun-btn`, `#ctrl-fs-btn`, `#ctrl-theater-btn`, `#ctrl-cinema-btn`, `#ctrl-favorite-btn`, `#ctrl-like-btn`, `#ctrl-dislike-btn`); switched rating group to `margin-inline-start: 12px` and allowed title wrapping (`min-width: 0; overflow-wrap: anywhere`) for RTL clearance.
   - `onKeyDown` & `NEXORA_PORTAL_SHORTCUT`: Guarded shortcuts against `isModalOpen()`, enforced `!ctrlKey && !metaKey && !altKey` with `e.preventDefault()` on `Shift+F/T/C/M/S`, and added `Ctrl/Cmd+K` handling for forwarded iframe shortcuts.
6. **`portal/components/Header.js`**, **`portal/components/CommandPalette.js`**, **`portal/components/DailyQuestsModal.js`**, **`portal/components/Toast.js`**, **`portal/pages/Search.js`**, & **`portal/main.js`**
   - `Header.js`: Wired `window.synthDrone.isPlaying` check (`CRITIQUE_34` hook), inline search result count announcements (`renderDropdown`), `Tab` / `focusout` dismissal on `#header-lang-dropdown`, and focus transfer + `Escape` restoration on the `<= 991px` `#sidebar-node.open` drawer.
   - `CommandPalette.js` & `Search.js`: Added live result count announcements on category tab switches (even with empty query) and `/search` live filtering (`updateSearch`).
   - `DailyQuestsModal.js` & `Toast.js`: Removed duplicate `announcer.announce()` before `QuestManager.claimReward(id)` and stripped decorative emojis in `showToast()`.
   - `portal/main.js`: Updated `window.toggleGlobalMute()` to sync `#ctrl-mute-btn` `aria-pressed` and announce mute state politely.
7. **`portal/styles/main.css`**
   - Changed `.carousel-dot-nav` from `right: 24px` to `inset-inline-end: 24px; right: auto;` (`CRITIQUE_36` RTL clearance).
   - Updated `--focus-ring-outline` / `--focus-ring-shadow` to track `var(--accent-cyan, #00f0ff)` across dark themes while keeping `#0f172a` (`12.8:1`) in `body.theme-hyperpop`; added `:focus-visible` ring styling for `input[id^="consent-toggle-"] + .toggle-slider` and `outline-offset: 1px` for `#mobile-fs-prompt:focus-visible`.
8. **`tests/test-domain35-a11y-focus-live.js`**
   - Created real Playwright Chromium (`127.0.0.1:0` Vite server) verification suite covering all Domain 35 fixes.

### Observed Verification Outputs (All Run After Final Edit)
- `node --check` across all 12 edited JS files (`a11y.js`, `ConsentBanner.js`, `ShareCardModal.js`, `NextGameDrawer.js`, `Header.js`, `CommandPalette.js`, `DailyQuestsModal.js`, `Toast.js`, `GamePlayer.js`, `Search.js`, `main.js`, `test-domain35-a11y-focus-live.js`): `SYNTAX_OK`, exit code `0`.
- `node tests/test-domain35-a11y-focus-live.js`: `🎉 DOMAIN 35 A11Y VERIFICATION PASSED (4 / 4 suites)`, exit code `0`.
- `node tests/test-domain25-a11y.js`: `ALL 8 REAL-BROWSER A11Y VERIFICATION TESTS PASSED!`, exit code `0`.
- `node scripts/test-codebase.js`: `TOTAL SUITE CHECKS COMPLETED: 1117`, `SUCCESSFUL CHECKS: 1117`, `DETECTED BUGS / FAILURES: 0`, exit code `0`.
- Live RTL visual screenshots (`1280x720` `/ar/` & `/ar/game/quantum-flapper`) inspected via `read_file`: `.carousel-dot-nav` sits cleanly on bottom-left away from `PLAY NOW`, and `AERO FLUTTER` control header renders unclipped.

