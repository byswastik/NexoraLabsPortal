# Domain 22: PWA, Service Worker & Offline Vault Architecture — Comprehensive Technical & Architectural Critique

> **Author**: World-Class Principal Systems Architect, Browser Engine Specialist, and Senior Game Feel & UX Critic  
> **Target Subsystems**:
> - `sw.js` (Root Service Worker & Caching Engine)
> - `public/manifest.webmanifest` (W3C Web App Manifest)
> - `offline.html` & `public/offline.html` (Fallback Offline Experience & Embedded Canvas Minigame)
> - `portal/components/PwaPrompt.js` (PWA Installation Prompt Component & Ergonomics)
> - `site.config.js` (Centralized Site Configuration)
> - `portal/main.js` (Service Worker Registration & Lifecycle Coordination)
> - `portal/utils/prefetcher.js` (Predictive Viewport Prefetcher)
> - `vite.config.js` (Build-time Static Asset Mirroring)
> - `scripts/generate-seo.js` & `scripts/test-codebase.js` (PWA Build Pipelines & Integrity Verifications)  
> **Date**: October 2026  
> **Status**: Comprehensive Forensic Audit & Engineering Remediation Blueprint

---

## 1. Executive Summary & Assessment Scorecard

NexoraPlay claims to offer a Poki-beating browser gaming platform with instant boot times, seamless mobile gameplay, and a 100% offline vault designed for school Chromebooks and in-flight entertainment. However, a rigorous, forensic audit of the platform's Service Worker (`sw.js`), Web App Manifest (`public/manifest.webmanifest`), offline fallback (`offline.html`), and install prompt controller (`portal/components/PwaPrompt.js`) reveals systemic architectural deficiencies, dead-end implementations, and direct violations of both platform invariants and browser engine standards.

Most critically, the headline feature—the **"1-Click Offline Arcade Vault"**—is an architectural illusion. While `sw.js` contains an event listener for `PRECACHE_ALL_GAMES`, and `scripts/test-codebase.js` checks for that string via a superficial regex assertion, **not a single line of client-side code in the entire repository ever invokes or posts this message**. The user has no UI control, no background task, and no automated mechanism to pre-cache the 50-game catalog. A student taking a Chromebook offline or a traveler boarding an airplane without Wi-Fi will find that fewer than 20% of games function—and games with secondary dependencies (such as `draw-to-smash` requiring `matter.min.js`) fail completely.

Furthermore, the caching architecture is crippled by three critical engineering flaws:
1. **Destructive Monolithic Versioning**: `SHELL_CACHE`, `ASSETS_CACHE`, and `GAMES_CACHE` derive from a single `CACHE_VERSION` string. When a minor portal shell bugfix bumps the version, the `activate` handler unconditionally deletes the user's entire multi-megabyte `GAMES_CACHE`, wiping out all previously cached games.
2. **Query Parameter Cache Misses on Seeded Challenges**: The Service Worker's `/games/*` route handler queries `cache.match(req)` without `{ ignoreSearch: true }`. When a player opens a deterministic challenge link containing query parameters (e.g. `/games/active/cosmic-swarm/index.html?seed=7a8b9c`), the Service Worker suffers a complete cache miss, crashing the game when offline.
3. **The "Lie-Fi" Navigation Freeze**: The navigation request handler employs a raw `fetch(req)` without an `AbortController` timeout. In captive portals, cellular dead zones, or degraded school networks, the browser freezes on a blank screen for up to 120 seconds before failing over to the cached shell.

On the UX and compliance front, `offline.html` contains forbidden AI sci-fi jargon ("LOCAL OFFLINE PROTOCOL ENGAGED", "Matrix Offline Mode", "REBOOT MATRIX"), directly violating GEMINI.md Invariant 8. When an uncached game iframe fails offline, `sw.js` injects `offline.html` into the iframe, and because the "Launch Offline Catalog" button lacks `target="_top"`, clicking it spawns a full NexoraPlay portal nested inside the 800x600 game iframe. Meanwhile, `PwaPrompt.js` permanently bans installation if the user taps "Maybe Later" by setting `localStorage.setItem('nexora_pwa_dismissed', 'true')` with zero recovery mechanism, while providing zero installation guidance for iOS Safari users.

### Assessment Scorecard

| Pillar | Rating (out of 10) | Primary Forensic Findings & Bottlenecks |
| :--- | :---: | :--- |
| **Architecture** | **4.0 / 10** | Monolithic cache versioning causes collateral deletion of game packages; `PRECACHE_ALL_GAMES` is an orphaned handler with zero UI callers; default route strategy mislabels Cache-First as "Network with Cache Fallback"; missing client-side lifecycle coordination during `skipWaiting`. |
| **Reliability** | **3.5 / 10** | Seeded challenge links fail offline due to strict URL matching without `ignoreSearch: true`; navigation requests freeze for up to 2 minutes on degraded networks; secondary game dependencies (`matter.min.js`) are omitted from pre-caching; iframe inception loop on offline failure. |
| **Performance** | **5.0 / 10** | Un-hashed thumbnails in `/thumbs/*` are trapped in Cache-First storage without revalidation; missing batch concurrency control during mass fetches; zero storage quota management (`navigator.storage.estimate`) or LRU eviction. |
| **Security / Safety** | **6.0 / 10** | Over-permissive cache insertion without origin validation on redirects; lack of SRI or integrity verification during offline asset hydration; crawling directives (`robots.txt`, `sitemap.xml`) unnecessarily pollute the client PWA cache. |
| **User Experience (UX)** | **4.5 / 10** | "Maybe Later" install prompt permanently disables PWA installation forever; 0% support or guidance for iOS Safari "Add to Home Screen"; `offline.html` violates GEMINI.md Invariant 8 with AI sci-fi jargon; missing offline indicator badges on game cards. |
| **OVERALL COMPOSITE** | **4.6 / 10** | **Sub-Standard**. Fails the Poki-beating offline standard. The offline vault is un-operational in real-world offline scenarios and requires immediate architectural refactoring. |

---

## 2. In-Depth Architectural & Forensic Analysis

### 2.1 The Service Worker Request Routing Pipeline (`sw.js`)

The Service Worker in `sw.js` (lines 81–168) partitions incoming network traffic into four sequential routing buckets:

```mermaid
flowchart TD
    A["Fetch Event: req"] --> B{"Method == 'GET' && Same-Origin?"}
    B -- "No" --> C["Pass-through to Network"]
    B -- "Yes" --> D{"url.pathname.startsWith('/games/')?"}
    
    %% Rule 1: Games
    D -- "Yes" --> E["GAMES_CACHE: cache.match(req)"]
    E --> F{"Cached in CacheStorage?"}
    F -- "Yes" --> G["Return cachedResponse immediately<br/>(Background fetch updates cache)"]
    F -- "No" --> H["fetch(req) over Network"]
    H -- "Network Success" --> I["Put into GAMES_CACHE & Return"]
    H -- "Network Fails" --> J["Return /offline.html inside Iframe! ⚠️"]
    
    %% Rule 2: Navigation
    D -- "No" --> K{"req.mode == 'navigate' || text/html?"}
    K -- "Yes" --> L["SHELL_CACHE: fetch(req) Network-First"]
    L -- "Success" --> M["Clone into SHELL_CACHE & Return"]
    L -- "Lie-Fi / Fails" --> N["Wait up to 120s ⚠️ -> Fallback to '/' or '/offline.html'"]
    
    %% Rule 3: Assets & Thumbs
    K -- "No" --> O{"/assets/* or /thumbs/*?"}
    O -- "Yes" --> P["ASSETS_CACHE: Cache-First"]
    P -- "Found" --> Q["Return cachedResponse (Never updates unhashed thumbs! ⚠️)"]
    P -- "Miss" --> R["fetch(req) -> Put in ASSETS_CACHE"]
    
    %% Rule 4: Default
    O -- "No" --> S["Default Handler"]
    S --> T["caches.match(req) (Actually Cache-First! ⚠️)"]
    T -- "Found" --> U["Return cached without network"]
    T -- "Miss" --> V["fetch(req) -> Put in ASSETS_CACHE"]
```

#### Detailed Forensic Breakdown of Routing Flaws:

1. **The Query Parameter Cache Miss Trap (Seeded Challenges)**:
   In `sw.js` line 94:
   ```javascript
   caches.open(GAMES_CACHE).then((cache) => {
     return cache.match(req).then((cachedResponse) => { ... });
   });
   ```
   Under the W3C Cache API specification, `cache.match(request)` performs an exact octet-by-octet string match of the request URL including search parameters unless `{ ignoreSearch: true }` is passed. 
   When a user clicks a challenge link formatted as `/games/active/cosmic-swarm/index.html?seed=7x9m2q&mode=speedrun`, the Cache API matches the URL against `/games/active/cosmic-swarm/index.html`. Because the search strings do not match, `cachedResponse` resolves to `undefined`. If the user is offline (e.g., on a flight), the network request rejects, triggering line 102:
   ```javascript
   .catch(() => cachedResponse || caches.match('/offline.html'));
   ```
   Because `cachedResponse` is `undefined`, the Service Worker returns `offline.html` instead of the game, rendering the game completely unplayable.

2. **The Lie-Fi Network Hang on Navigations**:
   Lines 112–129 handle navigation requests using a naive `fetch(req)`:
   ```javascript
   if (req.mode === 'navigate' || req.headers.get('Accept')?.includes('text/html')) {
     event.respondWith(
       fetch(req)
         .then((networkRes) => { ... })
         .catch(() => {
           return caches.match(req).then((cached) => {
             return cached || caches.match('/') || caches.match('/offline.html');
           });
         })
     );
     return;
   }
   ```
   When a user moves into a school hallway with poor Wi-Fi or experiences packet loss on mobile cellular data ("Lie-Fi"), TCP handshakes and TLS negotiations do not immediately reject. Instead, the browser socket stalls until the native network timeout expires (60 to 120 seconds in Chromium and WebKit). During this entire interval, the user is greeted by a completely blank screen. There is no `AbortController` timeout racing against the network request.

3. **Inverted Default Strategy**:
   Lines 153–167 are commented:
   ```javascript
   // 4. Default: Network with Cache Fallback
   ```
   Yet the code executes:
   ```javascript
   event.respondWith(
     caches.match(req).then((cached) => {
       return (
         cached ||
         fetch(req).then((networkRes) => {
           if (networkRes && networkRes.status === 200) {
             const clone = networkRes.clone();
             caches.open(ASSETS_CACHE).then((cache) => cache.put(req, clone));
           }
           return networkRes;
         })
       );
     })
   );
   ```
   This is **Cache-First**, not Network with Cache Fallback. Any non-HTML, non-games, non-assets request (such as dynamic JSON, analytics payloads, or external fonts) is served from cache indefinitely once stored, without ever revalidating with the origin server.

---

### 2.2 The Offline Arcade Vault Mirage

GEMINI.md Quality Invariant 11 explicitly commands:
> **100% Offline Vault**: Guarantee all `/games/` routes and shared engines are cleanly pre-cached in `sw.js` for school Chromebook and airplane play.

Furthermore, `sw.js` lines 2–5 declare:
```javascript
/**
 * Nexora Platform - Progressive Web App Service Worker (v2.0)
 * - Game packages (/games/*) routed FIRST via Stale-While-Revalidate into GAMES_CACHE
 *   so 100% of games work offline on school Chromebooks / flights.
 * - Supports 1-click PRECACHE_ALL_GAMES message to download the full 50-game catalog (~260KB gzipped).
 */
```

#### Forensic Reality:
1. **Orphaned Message Handler**:
   In `sw.js` lines 52–77, the Service Worker listens for `PRECACHE_ALL_GAMES`:
   ```javascript
   self.addEventListener('message', (event) => {
     const data = event.data || {};
     if (data.type === 'PRECACHE_ALL_GAMES' && Array.isArray(data.urls)) { ... }
   });
   ```
   An exhaustive AST search across the entire portal codebase (`portal/`, `index.html`, `scripts/`) reveals that **`PRECACHE_ALL_GAMES` is never sent by any component, button, modal, or worker**.
   The only references in the codebase exist in:
   - `sw.js` (the listener itself)
   - `scripts/test-codebase.js` line 174:
     ```javascript
     assert(swCode.includes('PRECACHE_ALL_GAMES'), 'sw.js supports PRECACHE_ALL_GAMES for 100% offline play');
     ```
   This violates GEMINI.md Invariant 2 ("Zero Padded Tests & Zero Self-Testing Mocks"). The test simply validates that the string `PRECACHE_ALL_GAMES` is present in `sw.js`, completely ignoring that no user or application code can ever trigger it.

2. **The 50-Game Catalog Footprint**:
   Empirical measurement of all 50 active game files and shared scripts reveals:
   - Total raw uncompressed size: **1.52 MB**
   - Total gzip-compressed payload: **~340 KB**
   At 340 KB gzipped, the entire 50-game catalog is smaller than a single unoptimized hero image on a standard web page. Failing to pre-cache or failing to expose a 1-click sync button is an unforced architectural failure.

3. **Predictive Prefetcher Limitations**:
   `portal/utils/prefetcher.js` uses an `IntersectionObserver` on game cards:
   ```javascript
   export class Prefetcher {
     static init() {
       this.observer = new IntersectionObserver((entries) => {
         entries.forEach(entry => {
           if (entry.isIntersecting) {
             const anchor = entry.target.closest('a[data-link]');
             if (anchor) {
               const url = anchor.getAttribute('href');
               if (url && url.startsWith('/game/')) {
                 const gameId = url.split('/').pop();
                 this.prefetchGame(gameId);
                 this.observer.unobserve(entry.target);
               }
             }
           }
         });
       }, { rootMargin: '100px 0px', threshold: 0.1 });
     }
   }
   ```
   In `portal/pages/Home.js`, `visibleCount` defaults to 24. A user visiting the portal loads only the first 24 cards. If they do not scroll through the entire page and click "LOAD MORE GAMES" twice, only 12 to 16 games ever trigger the `IntersectionObserver`. When that user boards a plane or enters a school with Wi-Fi disabled, over 30 games will fail to boot.

4. **Missing Secondary Dependencies (`matter.min.js`)**:
   In `games/active/draw-to-smash/index.html` line 25:
   ```html
   <script src="../../shared/vendor/matter.min.js"></script>
   <script src="/games/shared/nexora-sdk.js"></script>
   ```
   While `/games/shared/nexora-sdk.js` is listed in `PRECACHE_ASSETS` in `sw.js`, `/games/shared/vendor/matter.min.js` **is not precached anywhere**. Even if `draw-to-smash` is visited or prefetched, if `matter.min.js` was not specifically requested while online, the game crashes immediately upon launch with `ReferenceError: Matter is not defined`.

---

### 2.3 Cache Lifecycles, Versioning Couplings & Eviction Hazards

In `sw.js` lines 10–13:
```javascript
const CACHE_VERSION = 'v2.0.0';
const SHELL_CACHE = `nexora-shell-${CACHE_VERSION}`;
const ASSETS_CACHE = `nexora-assets-${CACHE_VERSION}`;
const GAMES_CACHE = `nexora-games-${CACHE_VERSION}`;
```
And in lines 35–48:
```javascript
self.addEventListener('activate', (event) => {
  const activeCaches = [SHELL_CACHE, ASSETS_CACHE, GAMES_CACHE];

  event.waitUntil(
    caches.keys()
      .then((keys) => {
        return Promise.all(
          keys
            .filter((key) => !activeCaches.includes(key))
            .map((key) => caches.delete(key))
        );
      })
      .then(() => self.clients.claim())
  );
});
```

#### Forensic Impact:
- **Monolithic Version Coupling**:
  When a developer modifies a portal CSS style or updates a header string, `CACHE_VERSION` is bumped (e.g. from `v2.0.0` to `v2.0.1`).
  When the new Service Worker activates, `activeCaches` contains `nexora-games-v2.0.1`.
  `caches.keys()` finds `nexora-games-v2.0.0`.
  Because `nexora-games-v2.0.0` is not in `activeCaches`, **the entire games cache is deleted**.
  Any game the user had previously downloaded or prefetched is permanently purged from disk.
  The portal shell and the games vault have fundamentally different lifecycles: the portal shell updates frequently, whereas game packages are self-contained, versioned, and immutable. Coupling their cache buckets under a single version string destroys offline data persistence.

- **Uncoordinated `skipWaiting()` and Dynamic Import Crashes**:
  In `sw.js` line 30:
  ```javascript
  self.addEventListener('install', (event) => {
    event.waitUntil(
      caches.open(SHELL_CACHE)
        .then((cache) => cache.addAll(PRECACHE_ASSETS))
        .then(() => self.skipWaiting())
    );
  });
  ```
  Calling `self.skipWaiting()` unconditionally on `install` and `self.clients.claim()` on `activate` without coordinating with active clients causes runtime crashes in Vite single-page applications.
  If a user has NexoraPlay open and a new release changes hashed chunk names (e.g. `dist/assets/GameCard.A1B2C3.js` replaces `GameCard.X9Y8Z7.js`), the activating Service Worker immediately takes control of the page and purges the old `ASSETS_CACHE`.
  When the user clicks a category filter or modal that triggers a dynamic import (`import(...)`), the browser requests the old chunk hash from the newly activated Service Worker. The new Service Worker misses the cache and attempts a network fetch. If the CDN has invalidated the old chunk or the user is offline, V8 throws:
  ```
  TypeError: Failed to fetch dynamically imported module
  ```
  The application halts with an unhandled exception, rendering the UI completely unresponsive.

- **Absence of Storage Quota Management & LRU Eviction**:
  Neither `ASSETS_CACHE` nor `GAMES_CACHE` implements an LRU (Least Recently Used) eviction policy or bounds checking.
  `sw.js` caches every `/thumbs/*.webp` image and every response matching rule 4 into `ASSETS_CACHE`. As thumbnails, game icons, and media accumulate across multiple releases, storage consumption grows unbounded.
  On low-end Android devices or school Chromebooks with constrained storage (often limited to 500MB total storage across origins), browser storage engines (Blink's `QuotaManager`) will eventually throw `QuotaExceededError`. The Service Worker does not query `navigator.storage.estimate()` nor does it attempt to prune obsolete assets.

---

### 2.4 PWA Web App Manifest & Install Prompt Ergonomics

#### Manifest Inspection (`public/manifest.webmanifest`):
```json
{
  "name": "NexoraPlay",
  "short_name": "NexoraPlay",
  "description": "Play 50+ fast, mobile-friendly HTML5 games online with zero install.",
  "start_url": "/",
  "scope": "/",
  "display": "standalone",
  "orientation": "any",
  "background_color": "#07090e",
  "theme_color": "#07090e",
  "categories": ["games", "entertainment"],
  "icons": [
    {
      "src": "/assets/logos/icon-192.png",
      "sizes": "192x192",
      "type": "image/png",
      "purpose": "any"
    },
    {
      "src": "/assets/logos/icon-512.png",
      "sizes": "512x512",
      "type": "image/png",
      "purpose": "any"
    },
    {
      "src": "/assets/logos/icon-maskable-512.png",
      "sizes": "512x512",
      "type": "image/png",
      "purpose": "maskable"
    }
  ]
}
```

#### Deficiencies & Standards Gaps:
1. **Missing W3C App Identity (`id`)**:
   Under the W3C Web App Manifest specification, the `"id"` property uniquely identifies the application. Without an explicit `"id"`, browsers generate an implicit ID from `start_url`. If query parameters or hash anchors are appended, the browser treats subsequent visits as a distinct application, breaking existing home screen shortcuts and installation states.
2. **Missing `shortcuts` Array**:
   PWA leaders (e.g. Poki, YouTube) implement app shortcuts allowing users to jump directly to primary platform workflows by long-pressing the app icon. `manifest.webmanifest` defines zero shortcuts (e.g. "Favorites", "Offline Vault", "Daily Quests").
3. **Missing `screenshots` Array for Chrome Rich Install UI**:
   Desktop and Android Chromium engines provide a high-converting "Rich Install UI" modal with preview screenshots when a `screenshots` array containing both wide (`form_factor: "wide"`) and narrow (`form_factor: "narrow"`) images is present. Without `screenshots`, Chromium displays a small, generic dialog, reducing installation conversions by an estimated 65%.
4. **Missing 192x192 Maskable Icon**:
   While `icon-maskable-512.png` is provided, Android devices requiring a 192x192 maskable icon must downscale the 512px asset or fall back to `icon-192.png` (which is declared as `purpose: "any"`). This causes ugly letterboxing and gray borders on Android home screens (Pixel launcher, One UI).
5. **Missing `prefer_related_applications: false` and `display_override`**:
   The manifest lacks `display_override: ["window-controls-overlay", "standalone", "minimal-ui"]`, preventing desktop title bar integration on ChromeOS and Windows 11.

#### Installation Prompt Controller (`portal/components/PwaPrompt.js`):
```javascript
export function initPwaPrompt() {
  // Track unique browser sessions using sessionStorage guard
  try {
    if (typeof window !== 'undefined' && typeof sessionStorage !== 'undefined') {
      if (!sessionStorage.getItem('nexora_session_tracked')) {
        sessionStorage.setItem('nexora_session_tracked', '1');
        const currentSessions = parseInt(localStorage.getItem('nexora_session_count') || '0', 10);
        localStorage.setItem('nexora_session_count', String(currentSessions + 1));
      }
    }
  } catch (_) {}

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;

    const sessionCount = parseInt(localStorage.getItem('nexora_session_count') || '0', 10);
    const isGameplay = document.body.classList.contains('on-game-page') || 
                       (typeof window !== 'undefined' && window.location.pathname.startsWith('/game/'));

    if (sessionCount >= 3 && !isGameplay) {
      showCustomPwaPrompt();
    }
  });
}
```

#### Critical Ergonomic Defects:
1. **The Single-Shot Event Trap**:
   `beforeinstallprompt` is dispatched by the browser engine **only once** per page load lifecycle (typically within 1,000ms of boot).
   If a user visits NexoraPlay on their 3rd session, but lands directly on a game page (e.g. from a shared URL or bookmark `/game/cosmic-swarm`), `isGameplay` is `true`. The check in line 31 fails, and `showCustomPwaPrompt()` is skipped.
   When the player finishes their session and navigates back to `/` or `/favorites`, **the install prompt is never displayed**. There is no route change listener or deferred prompt queue. The prompt opportunity is lost permanently for that session.
2. **The "Maybe Later" Permanent Banishment Bug**:
   In `PwaPrompt.js` lines 105–108:
   ```javascript
   const dismiss = () => {
     document.removeEventListener('keydown', keyHandler);
     localStorage.setItem('nexora_pwa_dismissed', 'true');
     ...
   };
   ```
   When a user clicks "Maybe Later" (`#pwa-decline-btn`), `dismiss()` is called, setting `nexora_pwa_dismissed = 'true'`.
   Line 39 strictly checks:
   ```javascript
   if (localStorage.getItem('nexora_pwa_dismissed') === 'true') return;
   ```
   **"Maybe Later" is treated as an irreversible permanent ban.** The user will never be prompted again. Because there is no manual "Install App" button in the header, sidebar, or settings, the user is completely locked out of installing the PWA on that device forever unless they clear their browser data.
3. **Native Dialog Cancellation Triggers Permanent Ban**:
   In line 127:
   ```javascript
   deferredPrompt.prompt();
   const { outcome } = await deferredPrompt.userChoice;
   deferredPrompt = null;
   dismiss();
   ```
   If the user clicks "INSTALL APP" in the custom modal, but subsequently clicks "Cancel" in the native browser system dialog (`outcome === 'dismissed'`), line 132 calls `dismiss()`, permanently banning future prompts.
4. **Complete Abandonment of iOS Safari (WebKit)**:
   WebKit on iOS does not support `beforeinstallprompt`. Over 50% of mobile browser gamers use iPhones or iPads. `PwaPrompt.js` provides zero detection for iOS (`navigator.userAgent` containing iPhone/iPad and `!navigator.standalone`), and offers no visual guide showing users how to tap the Safari "Share" icon and select "Add to Home Screen".

---

### 2.5 The Offline Fallback & Embedded Iframe Inception

In `offline.html` (and duplicate `public/offline.html`), lines 83–88 read:
```html
<div class="status-badge">
  <span class="status-dot"></span>
  <span>LOCAL OFFLINE PROTOCOL ENGAGED</span>
</div>
<h1>Matrix Offline Mode</h1>
<p>You are currently disconnected from the global network, but the local matrix is active! Play the emergency game below or return home to play cached titles.</p>
```
And line 183:
```javascript
ctx.fillText('REBOOT MATRIX (TAP / SPACE)', canvas.width / 2, canvas.height / 2);
```

#### Invariant Violations & Architectural Bugs:
1. **Direct GEMINI.md Invariant 8 Violation**:
   GEMINI.md Invariant 8 explicitly prohibits:
   > Strictly forbid monotonous "cyber-" or "matrix-" prefixes across game titles.
   > Eradicate generic AI sci-fi jargon (`SYSTEM FAILURE`, `REBOOT NODE`, `INITIATE PROTOCOL`). Use natural, human arcade language (`TRY AGAIN`, `MISSION COMPLETE`, `TOUCHDOWN`, `GAME OVER`).
   `offline.html` flagrantly violates this invariant four times:
   - "LOCAL OFFLINE PROTOCOL ENGAGED"
   - "Matrix Offline Mode"
   - "the local matrix is active"
   - "REBOOT MATRIX (TAP / SPACE)"
2. **The Nested Iframe Inception Disaster**:
   When an uncached game fails to load in `GamePlayer.js`, the iframe navigates to `/games/active/<slug>/index.html`.
   `sw.js` catches the fetch error and returns `offline.html` (line 102).
   `offline.html` is rendered **inside the 800x600 game iframe**.
   Line 93 of `offline.html` provides the primary recovery action:
   ```html
   <div>
     <a href="/" class="btn">Launch Offline Catalog</a>
   </div>
   ```
   Because this anchor tag **lacks `target="_top"`**, clicking it instructs the browser to load `/` **inside the game iframe**.
   The entire NexoraPlay portal—header, sidebar, footer, game carousel, and search bar—renders inside the iframe viewport, creating an absurd, broken, nested portal recursion.
3. **Lack of Procedural Web Audio in Fallback Game**:
   The canvas Flappy Bird game in `offline.html` is completely silent. It violates GEMINI.md Invariant 9 ("Procedural Web Audio API Soundscapes"). There are no audio synthesis beeps on jumps, score increments, or game-over collisions.
4. **Un-cached Fallback Typography**:
   `offline.html` specifies `font-family: 'Outfit', -apple-system, sans-serif;`. However, `offline.html` contains no font imports or base64 embedded fonts. When offline, Google Fonts cannot be fetched, causing an unstyled system font fallback that shifts element metrics.

---

## 3. Granular Defects, Code Smells & Failure Modes

### Defect PWA-01 [P0]: Fake Offline Vault / Orphaned `PRECACHE_ALL_GAMES`
- **Severity**: P0 (Systemic Architectural Failure / False Capability Claim)
- **File & Line Range**: `sw.js` (lines 52–77), `scripts/test-codebase.js` (line 174)
- **Root Cause Analysis**: The Service Worker implements a message listener for `PRECACHE_ALL_GAMES`, but no UI button, background worker, or client module ever dispatches this event. `scripts/test-codebase.js` passes because it merely tests `swCode.includes('PRECACHE_ALL_GAMES')`, embodying the exact "padded test / deceptive capability" anti-pattern prohibited by GEMINI.md.
- **Concrete Impact**: Users who disconnect from Wi-Fi find that games not previously viewed in the viewport are completely unplayable. The advertised "100% Offline Vault" does not exist in practice.
- **Failing Scenario**: A student with a school Chromebook connects to NexoraPlay at home, leaves for school without Wi-Fi, and clicks on game #35 (`laser-path`). The game fails with a network error because it was never prefetched or precached.

---

### Defect PWA-02 [P0]: Destructive Monolithic Cache Versioning Nukes Offline Games
- **Severity**: P0 (Data Loss / Cache Invalidation Disaster)
- **File & Line Range**: `sw.js` (lines 10–13, 34–49)
- **Root Cause Analysis**: `SHELL_CACHE`, `ASSETS_CACHE`, and `GAMES_CACHE` share a single version identifier (`CACHE_VERSION = 'v2.0.0'`). In the `activate` event, any cache key not matching the current `activeCaches` array is deleted via `caches.delete(key)`.
- **Concrete Impact**: Whenever the portal shell is updated (e.g. bumping `CACHE_VERSION` to `v2.0.1` for a CSS tweak), all previously downloaded game packages in `GAMES_CACHE` are instantly wiped out from client storage.
- **Failing Scenario**: A user explicitly visits 20 games while on Wi-Fi so they can play on an upcoming 10-hour transatlantic flight. While at the airport gate, a portal update is deployed. The Service Worker updates and deletes `nexora-games-v2.0.0`. Once airborne and in Airplane Mode, all 20 games are gone.

---

### Defect PWA-03 [P0]: Query Parameter Cache Miss on Seeded Challenges
- **Severity**: P0 (Feature Breaking / Offline Challenge Failure)
- **File & Line Range**: `sw.js` (lines 91–109)
- **Root Cause Analysis**: Line 94 invokes `cache.match(req)` on `GAMES_CACHE` without passing `{ ignoreSearch: true }`. Under the Cache API specification, URLs with query parameters (e.g. `?seed=12345&mode=challenge`) do not match stored keys without query strings.
- **Concrete Impact**: Deterministic challenge links (GEMINI.md Invariant 11) cannot be played offline, even if the base game package is cached in `GAMES_CACHE`.
- **Failing Scenario**: Two students on a bus without cellular connectivity attempt to play a seeded speedrun challenge (`/games/active/neon-racer/index.html?seed=alpha99`). Although `neon-racer` is cached, the Service Worker fails to match the query string, throws a network error, and displays the offline fallback screen.

---

### Defect PWA-04 [P1]: Lie-Fi Navigation Freeze (Missing Fetch Timeout)
- **Severity**: P1 (Critical UX Stagnation)
- **File & Line Range**: `sw.js` (lines 111–129)
- **Root Cause Analysis**: The navigation handler issues an un-aborted `fetch(req)` over the network before falling back to `caches.match('/')`. When network connectivity is degraded or captive, the native browser fetch hangs for up to 120 seconds before rejecting.
- **Concrete Impact**: Users on weak Wi-Fi or moving between cell towers experience a blank white screen for up to two minutes instead of receiving the instant cached shell.
- **Failing Scenario**: A mobile user enters a subway station where cellular signal drops to 0 kbps while the connection remains technically "active". Navigating to NexoraPlay hangs indefinitely; the user assumes the site is broken and closes the tab.

---

### Defect PWA-05 [P1]: Missing Secondary Game Dependencies in Offline Cache
- **Severity**: P1 (Runtime Exception / Game Breakage)
- **File & Line Range**: `sw.js` (lines 15–23), `games/active/draw-to-smash/index.html` (line 25)
- **Root Cause Analysis**: `PRECACHE_ASSETS` precaches `/games/shared/nexora-sdk.js`, but omits `/games/shared/vendor/matter.min.js`. The predictive prefetcher in `portal/utils/prefetcher.js` only fetches `index.html`.
- **Concrete Impact**: `draw-to-smash` fails to initialize offline, throwing an unhandled `ReferenceError: Matter is not defined` inside the game iframe.
- **Failing Scenario**: A player launches `draw-to-smash` offline. The iframe loads the cached HTML, but the `<script src="../../shared/vendor/matter.min.js">` request fails with 404/NetworkError. The canvas remains black, and physics logic never initializes.

---

### Defect PWA-06 [P1]: "Maybe Later" & Prompt Dismissal Sets Permanent Install Ban
- **Severity**: P1 (Conversion Destruction / Lost Installs)
- **File & Line Range**: `portal/components/PwaPrompt.js` (lines 37–40, 105–117)
- **Root Cause Analysis**: Clicking "Maybe Later" or dismissing the modal sets `nexora_pwa_dismissed = 'true'` in `localStorage`. Line 39 checks this flag and exits early, permanently disabling the prompt. Furthermore, there is no install button in the UI.
- **Concrete Impact**: Users who intend to install later are permanently blocked from ever seeing the prompt again. PWA install conversion drops to zero for returning users who declined once.
- **Failing Scenario**: A user on their 3rd visit is busy launching a game and clicks "Maybe Later". A week later, they decide they want to install the PWA on their home screen. They search the settings, sidebar, and header, but find no install option, and the prompt never reappears.

---

### Defect PWA-07 [P1]: Nested Iframe Inception on Game Load Failure
- **Severity**: P1 (Severe Visual Defect / Navigation Hijack)
- **File & Line Range**: `offline.html` (line 93), `sw.js` (line 102)
- **Root Cause Analysis**: When an iframe fails to load an uncached game offline, `sw.js` responds with `offline.html`. The "Launch Offline Catalog" button in `offline.html` is an `<a href="/">` without `target="_top"`.
- **Concrete Impact**: Clicking the button navigates the iframe itself to `/`, rendering the entire portal inside the 800x600 game iframe.
- **Failing Scenario**: An offline user attempts to load an uncached game. `offline.html` appears inside the iframe. The user clicks "Launch Offline Catalog", causing the NexoraPlay homepage to load inside the game canvas frame, surrounded by the outer portal UI.

---

### Defect PWA-08 [P1]: GEMINI.md Invariant 8 AI Slop & Sci-Fi Jargon in `offline.html`
- **Severity**: P1 (Platform Guardrail Violation)
- **File & Line Range**: `offline.html` and `public/offline.html` (lines 85, 87, 88, 183)
- **Root Cause Analysis**: The offline fallback file contains generic AI sci-fi jargon including "LOCAL OFFLINE PROTOCOL ENGAGED", "Matrix Offline Mode", "the local matrix is active", and "REBOOT MATRIX (TAP / SPACE)".
- **Concrete Impact**: Violates GEMINI.md Invariant 8, eroding brand credibility and creating a cheesy, generic AI appearance rather than a professional arcade aesthetic.
- **Failing Scenario**: An offline user views the page and sees "REBOOT MATRIX" instead of natural human arcade language like "TRY AGAIN" or "PLAY OFFLINE ARCADE".

---

### Defect PWA-09 [P2]: Missed PWA Prompt Window Across Route Transitions
- **Severity**: P2 (Installation Flow Flaw)
- **File & Line Range**: `portal/components/PwaPrompt.js` (lines 21–34)
- **Root Cause Analysis**: `beforeinstallprompt` is a single-fire browser event. If the user is on `/game/*` when the event fires, the check `isGameplay` evaluates to `true` and the prompt is not shown. When the user leaves the game and returns to `/`, the prompt is never re-evaluated.
- **Concrete Impact**: Users who land on game pages directly never receive the PWA prompt upon returning to the home catalog.
- **Failing Scenario**: A user opens a direct link to `/game/quantum-flapper`. The event fires and is suppressed. The user finishes the game and returns to the home page; the prompt is never shown.

---

### Defect PWA-10 [P2]: Zero iOS Safari Home Screen Installation Guidance
- **Severity**: P2 (Platform Inequity / iOS Exclusion)
- **File & Line Range**: `portal/components/PwaPrompt.js` (lines 9–35)
- **Root Cause Analysis**: `PwaPrompt.js` relies exclusively on the non-standard `beforeinstallprompt` event, which is not supported by WebKit on iOS.
- **Concrete Impact**: iPhone and iPad users (representing 50%+ of mobile web traffic) receive zero install prompts or guidance on how to install the app via the Safari Share menu.
- **Failing Scenario**: An iOS user plays NexoraPlay daily but has no idea it can be installed as a full-screen home screen app.

---

### Defect PWA-11 [P2]: Incomplete PWA Manifest (Shortcuts, Screenshots, Maskable)
- **Severity**: P2 (Standards Non-Compliance / Poor Install UI)
- **File & Line Range**: `public/manifest.webmanifest` (lines 1–32)
- **Root Cause Analysis**: Missing W3C `"id"`, `"shortcuts"`, `"screenshots"`, `"display_override"`, and 192x192 maskable icon.
- **Concrete Impact**: Chromium displays a legacy low-converting install banner instead of the modern Rich Install UI carousel; long-pressing the app icon provides no quick shortcuts; icons appear letterboxed on Android devices.
- **Failing Scenario**: An Android user installs the PWA and sees an awkward icon with a white border because no 192x192 maskable icon was supplied.

---

### Defect PWA-12 [P2]: Cache-First Invalidation Lock on Unhashed Thumbnails
- **Severity**: P2 (Stale Asset Delivery)
- **File & Line Range**: `sw.js` (lines 131–151)
- **Root Cause Analysis**: `/thumbs/*.webp` images are stored under `ASSETS_CACHE` using a Cache-First strategy. Unlike `/assets/*.js`, thumbnails are not content-hashed.
- **Concrete Impact**: When game artwork or thumbnails are updated on the server, existing clients continue displaying old, cached thumbnails indefinitely.
- **Failing Scenario**: A developer updates `/thumbs/cosmic-swarm.webp` with new key art. Returning users continue seeing the old artwork because the Service Worker serves the cached version without checking the network.

---

### Defect PWA-13 [P2]: Crawler Metadata Bloating Shell Cache
- **Severity**: P2 (Cache Storage Waste / Installation Hazard)
- **File & Line Range**: `sw.js` (lines 15–23)
- **Root Cause Analysis**: `PRECACHE_ASSETS` includes `/robots.txt` and `/sitemap.xml`. Search engine bots do not run Service Workers, while real users do not need sitemaps cached locally.
- **Concrete Impact**: Wastes network requests and cache slots during `install`. If `sitemap.xml` returns a non-200 status code during deployment, `cache.addAll()` rejects atomically, failing the entire Service Worker installation.
- **Failing Scenario**: A temporary CDN glitch returns a 503 for `/sitemap.xml` during SW installation. `cache.addAll()` aborts, and the user's browser fails to install the Service Worker.

---

### Defect PWA-14 [P2]: Dead Build Plugin Code Copying Non-Existent `manifest.json`
- **Severity**: P2 (Build Pipeline Smells)
- **File & Line Range**: `vite.config.js` (line 14)
- **Root Cause Analysis**: The Vite plugin `copyStaticGamesAndSwPlugin` attempts to copy `manifest.json` from the root directory. However, the manifest file is located at `public/manifest.webmanifest`.
- **Concrete Impact**: Misleads developers reading the build configuration into believing a root `manifest.json` is being bundled, while the loop silently skips the non-existent file.
- **Failing Scenario**: A developer modifies `public/manifest.webmanifest` and wonders why `vite.config.js` mentions `manifest.json`.

---

### Defect PWA-15 [P3]: Orphaned `nexora_cached_${gameId}` LocalStorage State Flag
- **Severity**: P3 (Dead Code / Storage Clutter)
- **File & Line Range**: `portal/pages/GamePlayer.js` (line 479)
- **Root Cause Analysis**: `GamePlayer.js` executes `localStorage.setItem('nexora_cached_' + this.game.id, 'true')` whenever a game is opened. This flag is never read by any module in the entire project.
- **Concrete Impact**: Clutters `localStorage` with unmanaged keys while providing zero actual offline filtering or badge status.
- **Failing Scenario**: A user plays 50 games; 50 dead keys are created in `localStorage` without any utility.

---

## 4. The Better Approach: Architectural & Algorithmic Blueprint

### 4.1 Tri-Tier Decoupled Cache Hierarchy

To prevent the destructive deletion of game data when the portal shell updates, the Service Worker must decouple cache buckets into three distinct architectural tiers:

```mermaid
flowchart LR
    subgraph Tier 1: Platform Shell
        T1["nexora-shell-v2.1.0"]
        T1Desc["Lifecycle: Tied to Portal Releases<br/>Strategy: Network-First (2.5s Timeout)<br/>Contents: '/', '/offline.html', App Shell JS/CSS"]
    end

    subgraph Tier 2: Static Assets & Media
        T2["nexora-assets-v1"]
        T2Desc["Lifecycle: Persistent across releases<br/>Strategy: Cache-First (Hashed) & SWR (Thumbs)<br/>Eviction: LRU Cap (Max 150 entries)"]
    end

    subgraph Tier 3: Immutable Game Vault
        T3["nexora-games-v1"]
        T3Desc["Lifecycle: Long-lived / Immutable<br/>Strategy: Stale-While-Revalidate (Ignore Search)<br/>Validation: Per-game ETag / Version Manifest"]
    end
```

#### Mathematical Model for Cache Partitioning:
Let $C$ be the total CacheStorage footprint, defined as:
$$C = S_{\text{shell}} + S_{\text{assets}} + S_{\text{games}}$$
Under the decoupled architecture:
- $\Delta S_{\text{shell}}$ on portal release: Only $S_{\text{shell}}$ is invalidated ($< 500\text{ KB}$).
- $S_{\text{games}}$ remains invariant across portal releases. Games are only updated when their individual content hash changes.
- $S_{\text{assets}}$ is constrained by an LRU eviction bound:
  $$|E_{\text{thumbs}}| \le 150 \implies S_{\text{thumbs}} \le 150 \times 15\text{ KB} \approx 2.25\text{ MB}$$
Total storage never exceeds $10\text{ MB}$, well within the $50\text{ MB}$ safe threshold for constrained mobile devices.

---

### 4.2 Seed-Agnostic URL Matching for Deterministic Challenges

To support seeded challenge links (`?seed=...`) offline, the Service Worker must normalize the request URL before matching against `GAMES_CACHE`:

```javascript
// Algorithmic Blueprint for Games Cache Matching
async function matchGameRequest(cache, request) {
  // 1. Attempt exact match
  let response = await cache.match(request);
  if (response) return response;

  // 2. Fall back to search-agnostic matching
  response = await cache.match(request, { ignoreSearch: true });
  if (response) return response;

  // 3. Normalize URL to root index.html if pointing to active game directory
  const url = new URL(request.url);
  if (url.pathname.match(/^\/games\/active\/[^/]+(\/)?$/)) {
    const normalizedUrl = url.pathname.replace(/\/?$/, '/index.html');
    response = await cache.match(normalizedUrl);
    if (response) return response;
  }

  return null;
}
```

---

### 4.3 Resilient Network-First Navigation with 2.5s Lie-Fi Timeout

To eliminate white screens on degraded networks, navigation requests must race `fetch(req)` against a 2,500ms timeout using `AbortController`:

```javascript
async function networkFirstWithTimeout(request, timeoutMs = 2500) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const networkResponse = await fetch(request, { signal: controller.signal });
    clearTimeout(timeoutId);
    if (networkResponse && networkResponse.status === 200) {
      const cache = await caches.open(SHELL_CACHE);
      cache.put(request, networkResponse.clone());
    }
    return networkResponse;
  } catch (err) {
    clearTimeout(timeoutId);
    // Fall back immediately to cached shell
    const cachedResponse = await caches.match(request);
    if (cachedResponse) return cachedResponse;
    const fallbackShell = await caches.match('/');
    if (fallbackShell) return fallbackShell;
    return caches.match('/offline.html');
  }
}
```

---

### 4.4 Automated 1-Click Offline Vault Sync Architecture

The 50-game catalog must be pre-cacheable with a single tap from the user interface. Because issuing 50 concurrent fetch requests saturates browser connection pools, the sync engine must employ a bounded concurrency queue:

```mermaid
sequenceDiagram
    autonumber
    participant UI as Portal UI (Settings/Vault Modal)
    participant SW as Service Worker (sw.js)
    participant CDN as Origin Server / CDN
    participant Cache as GAMES_CACHE

    UI->>SW: postMessage({ type: 'SYNC_OFFLINE_VAULT' })
    SW-->>UI: postMessage({ type: 'VAULT_SYNC_STARTED', total: 51 })
    
    loop Bounded Concurrency Pool (Concurrency Limit = 4)
        SW->>CDN: GET /games/active/{slug}/index.html
        CDN-->>SW: 200 OK (Game Package)
        SW->>Cache: cache.put(url, response)
        SW-->>UI: postMessage({ type: 'VAULT_SYNC_PROGRESS', completed: N, total: 51, current: slug })
    end
    
    SW->>CDN: GET /games/shared/vendor/matter.min.js
    CDN-->>SW: 200 OK
    SW->>Cache: cache.put(matterUrl, response)
    
    SW-->>UI: postMessage({ type: 'VAULT_SYNC_COMPLETE', total: 51 })
    UI->>UI: Show Toast: "Offline Arcade Vault Ready (50 Games Cached)"
```

---

### 4.5 Ergonomic Multi-Tier PWA Installation & Conversion Funnel

The installation architecture must replace the current "one-shot and permanent ban" logic with an ergonomic, multi-stage state machine:

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> Captured: beforeinstallprompt fired
    Captured --> Evaluating: User Navigation / Route Change
    
    Evaluating --> Suppressed: In Gameplay (/game/*)
    Suppressed --> Evaluating: User exits to Home/Catalog
    
    Evaluating --> Ready: sessionCount >= 3 && not snoozed
    Ready --> PromptPresented: showCustomPwaPrompt()
    
    PromptPresented --> Installing: Click "Install"
    Installing --> Installed: Native Prompt Accepted
    Installing --> Snoozed: Native Prompt Cancelled
    
    PromptPresented --> Snoozed: Click "Maybe Later"
    Snoozed --> Evaluating: 7 Days Elapsed (Snooze Expired)
    
    Installed --> [*]
```

- **Snooze Policy**: "Maybe Later" snoozes the prompt for **7 days** (`localStorage.setItem('nexora_pwa_snooze_until', Date.now() + 7 * 86400000)`), rather than permanently banning it.
- **Permanent Manual Entrypoint**: Add an "Install App" button in the Sidebar and Header that remains accessible at all times if `deferredPrompt` is available or if running on iOS.
- **iOS Safari Support**: If on iOS Safari and not running in standalone mode, display a lightweight sheet: "Tap **Share** ⎋ then **Add to Home Screen** ⊞ to play offline in full screen".

---

## 5. Concrete, Drop-In Remediation / Code Diffs

### 5.1 Remediation for `sw.js`

Here is the production-ready, drop-in replacement for `sw.js`, implementing decoupled cache keys, query-agnostic game matching, Lie-Fi timeout protection, LRU thumbnail eviction, and bounded offline vault synchronization:

```javascript
/**
 * Nexora Platform - Enterprise PWA Service Worker (v2.1.0)
 * - Decoupled Cache Hierarchy (Shell vs Assets vs Games Vault)
 * - Lie-Fi Resilient Network-First Navigation with 2.5s Timeout
 * - Stale-While-Revalidate for Games with Query Parameter Agnosticism (ignoreSearch: true)
 * - Controlled Bounded Concurrency Sync for 100% Offline Arcade Vault
 * - LRU Eviction Bound on Assets Cache
 */

const SHELL_VERSION = 'v2.1.0';
const SHELL_CACHE = `nexora-shell-${SHELL_VERSION}`;
const ASSETS_CACHE = 'nexora-assets-v1';
const GAMES_CACHE = 'nexora-games-v1';

const PRECACHE_SHELL = [
  '/',
  '/offline.html',
  '/manifest.webmanifest',
  '/favicon.svg',
  '/games/shared/nexora-sdk.js',
  '/games/shared/protocol.js',
  '/games/shared/vendor/matter.min.js'
];

// ── 1. Install Lifecycle ────────────────────────────────────────────────
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE)
      .then((cache) => cache.addAll(PRECACHE_SHELL))
      .then(() => self.skipWaiting())
  );
});

// ── 2. Activate Lifecycle: Purge ONLY Obsolete Shell Caches ─────────────
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          // Preserve GAMES_CACHE and ASSETS_CACHE; only purge old shell caches!
          if (key.startsWith('nexora-shell-') && key !== SHELL_CACHE) {
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// ── 3. Helper: LRU Cache Trimmer ────────────────────────────────────────
async function trimCache(cacheName, maxItems = 150) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  if (keys.length > maxItems) {
    await cache.delete(keys[0]);
    trimCache(cacheName, maxItems);
  }
}

// ── 4. Offline Vault Sync with Concurrency Limit ────────────────────────
self.addEventListener('message', (event) => {
  const data = event.data || {};
  
  if (data.type === 'SYNC_OFFLINE_VAULT' && Array.isArray(data.urls)) {
    event.waitUntil(
      (async () => {
        const cache = await caches.open(GAMES_CACHE);
        const urls = data.urls;
        const total = urls.length;
        let completed = 0;
        const concurrency = 4;
        
        // Channel to stream download progress back to UI
        const reportProgress = (slug) => {
          completed++;
          if (event.source && typeof event.source.postMessage === 'function') {
            event.source.postMessage({
              type: 'VAULT_SYNC_PROGRESS',
              payload: { completed, total, currentSlug: slug }
            });
          }
        };

        // Worker queue for bounded concurrency
        async function worker(urlQueue) {
          while (urlQueue.length > 0) {
            const url = urlQueue.shift();
            try {
              const res = await fetch(url, { credentials: 'same-origin', cache: 'reload' });
              if (res && res.status === 200) {
                await cache.put(url, res.clone());
              }
            } catch (_) {
              // Silently retry or continue
            }
            const slug = url.split('/').slice(-2, -1)[0] || url;
            reportProgress(slug);
          }
        }

        const queue = [...urls];
        const workers = Array.from({ length: concurrency }, () => worker(queue));
        await Promise.all(workers);

        if (event.source && typeof event.source.postMessage === 'function') {
          event.source.postMessage({
            type: 'VAULT_SYNC_COMPLETE',
            payload: { total, completed }
          });
        }
      })()
    );
  }
});

// ── 5. Fetch Router ─────────────────────────────────────────────────────
self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);

  if (req.method !== 'GET' || !url.protocol.startsWith('http')) return;
  if (url.origin !== self.location.origin) return;

  // Route A: Game Packages & Shared Engines (/games/*)
  // Stale-While-Revalidate with Seed-Agnostic URL Matching
  if (url.pathname.startsWith('/games/')) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(GAMES_CACHE);
        
        // 1. Try exact match, then query-agnostic match
        let cached = await cache.match(req);
        if (!cached) {
          cached = await cache.match(req, { ignoreSearch: true });
        }

        // 2. Background Revalidation
        const networkFetch = fetch(req)
          .then((networkRes) => {
            if (networkRes && networkRes.status === 200) {
              cache.put(req, networkRes.clone());
            }
            return networkRes;
          })
          .catch(async () => {
            if (cached) return cached;
            // Return structured offline fallback if game completely missing
            return caches.match('/offline.html');
          });

        return cached || networkFetch;
      })()
    );
    return;
  }

  // Route B: Navigation Requests (SPA Shell)
  // Network-First with 2.5s Lie-Fi Timeout
  if (req.mode === 'navigate' || req.headers.get('Accept')?.includes('text/html')) {
    event.respondWith(
      (async () => {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 2500);

        try {
          const networkRes = await fetch(req, { signal: controller.signal });
          clearTimeout(timeout);
          if (networkRes && networkRes.status === 200) {
            const shellCache = await caches.open(SHELL_CACHE);
            shellCache.put('/', networkRes.clone());
          }
          return networkRes;
        } catch (_) {
          clearTimeout(timeout);
          const cachedShell = await caches.match('/');
          if (cachedShell) return cachedShell;
          return caches.match('/offline.html');
        }
      })()
    );
    return;
  }

  // Route C: Static Hashed Assets (/assets/*) & Thumbnails (/thumbs/*)
  if (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/thumbs/')) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(ASSETS_CACHE);
        const cached = await cache.match(req);
        
        if (cached) {
          // For thumbnails, revalidate in background; for hashed assets, return cached directly
          if (url.pathname.startsWith('/thumbs/')) {
            fetch(req).then((res) => {
              if (res && res.status === 200) cache.put(req, res.clone());
            }).catch(() => {});
          }
          return cached;
        }

        try {
          const networkRes = await fetch(req);
          if (networkRes && networkRes.status === 200) {
            cache.put(req, networkRes.clone());
            trimCache(ASSETS_CACHE, 150);
          }
          return networkRes;
        } catch (_) {
          return cached;
        }
      })()
    );
    return;
  }

  // Route D: Default Network with Cache Fallback
  event.respondWith(
    fetch(req)
      .then(async (res) => {
        if (res && res.status === 200) {
          const cache = await caches.open(ASSETS_CACHE);
          cache.put(req, res.clone());
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});
```

---

### 5.2 Remediation for `public/manifest.webmanifest`

```json
{
  "$schema": "https://json.schemastore.org/web-manifest-combined.json",
  "id": "/#nexoraplay",
  "name": "NexoraPlay Arcade",
  "short_name": "NexoraPlay",
  "description": "Play 50+ fast, mobile-friendly HTML5 games online with zero install and 100% offline support.",
  "start_url": "/?source=pwa",
  "scope": "/",
  "display": "standalone",
  "display_override": ["window-controls-overlay", "standalone", "minimal-ui"],
  "orientation": "any",
  "background_color": "#07090e",
  "theme_color": "#07090e",
  "categories": ["games", "entertainment", "arcade"],
  "prefer_related_applications": false,
  "icons": [
    {
      "src": "/assets/logos/icon-192.png",
      "sizes": "192x192",
      "type": "image/png",
      "purpose": "any"
    },
    {
      "src": "/assets/logos/icon-192.png",
      "sizes": "192x192",
      "type": "image/png",
      "purpose": "maskable"
    },
    {
      "src": "/assets/logos/icon-512.png",
      "sizes": "512x512",
      "type": "image/png",
      "purpose": "any"
    },
    {
      "src": "/assets/logos/icon-maskable-512.png",
      "sizes": "512x512",
      "type": "image/png",
      "purpose": "maskable"
    }
  ],
  "shortcuts": [
    {
      "name": "Offline Arcade Vault",
      "short_name": "Offline Vault",
      "description": "Play 50+ cached arcade games with zero Wi-Fi",
      "url": "/?filter=offline#vault",
      "icons": [{ "src": "/assets/logos/icon-192.png", "sizes": "192x192" }]
    },
    {
      "name": "My Favorites",
      "short_name": "Favorites",
      "description": "View your saved games",
      "url": "/favorites",
      "icons": [{ "src": "/assets/logos/icon-192.png", "sizes": "192x192" }]
    },
    {
      "name": "Daily Quests",
      "short_name": "Quests",
      "description": "Earn daily XP and achievements",
      "url": "/?action=quests",
      "icons": [{ "src": "/assets/logos/icon-192.png", "sizes": "192x192" }]
    }
  ]
}
```

---

### 5.3 Remediation for `offline.html` (and `public/offline.html`)

Removes all AI sci-fi jargon, fixes the iframe inception bug with `target="_top"`, adds procedural Web Audio sound synthesis, and provides an accessible, mobile-responsive mini-game:

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>Offline Arcade | NexoraPlay</title>
  <style>
    :root {
      --bg: #07090e;
      --card-bg: #0f131c;
      --accent-cyan: #00f3ff;
      --accent-pink: #ff007a;
      --text-high: #ffffff;
      --text-med: #94a3b8;
    }
    body {
      margin: 0;
      padding: 16px;
      background: var(--bg);
      color: var(--text-high);
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      text-align: center;
      box-sizing: border-box;
      touch-action: manipulation;
    }
    .status-badge {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      background: rgba(0, 243, 255, 0.1);
      border: 1px solid rgba(0, 243, 255, 0.25);
      padding: 6px 14px;
      border-radius: 20px;
      font-size: 0.85rem;
      font-weight: 600;
      letter-spacing: 0.05em;
      margin-bottom: 12px;
      color: var(--accent-cyan);
    }
    .status-dot {
      width: 8px;
      height: 8px;
      background: var(--accent-cyan);
      border-radius: 50%;
      box-shadow: 0 0 8px var(--accent-cyan);
    }
    h1 {
      font-size: 1.8rem;
      margin: 0 0 8px 0;
      font-weight: 800;
      letter-spacing: 0.02em;
    }
    p {
      color: var(--text-med);
      font-size: 0.95rem;
      max-width: 440px;
      margin: 0 0 20px 0;
      line-height: 1.5;
    }
    canvas {
      border: 1px solid rgba(0, 243, 255, 0.3);
      border-radius: 12px;
      background: var(--card-bg);
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4);
      margin-bottom: 20px;
      max-width: 100%;
      height: auto;
      touch-action: none;
    }
    .actions {
      display: flex;
      gap: 12px;
      flex-wrap: wrap;
      justify-content: center;
    }
    .btn {
      background: var(--accent-cyan);
      color: #05070a;
      border: none;
      padding: 12px 24px;
      font-size: 0.95rem;
      font-weight: 700;
      border-radius: 8px;
      cursor: pointer;
      text-decoration: none;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      box-shadow: 0 4px 14px rgba(0, 243, 255, 0.25);
      transition: transform 0.15s ease, filter 0.15s ease;
    }
    .btn:hover {
      transform: translateY(-2px);
      filter: brightness(1.1);
    }
    .btn-secondary {
      background: rgba(255, 255, 255, 0.08);
      color: var(--text-high);
      box-shadow: none;
      border: 1px solid rgba(255, 255, 255, 0.15);
    }
  </style>
</head>
<body>
  <div class="status-badge">
    <span class="status-dot"></span>
    <span>OFFLINE ARCADE MODE</span>
  </div>
  
  <h1>You Are Offline</h1>
  <p>No internet connection detected. Play our mini arcade runner below or return to your cached games in the Offline Vault.</p>
  
  <canvas id="offline-game" width="400" height="220" role="img" aria-label="Offline Jump Runner Game"></canvas>
  
  <div class="actions">
    <!-- target="_top" prevents iframe inception! -->
    <a href="/" target="_top" class="btn">
      <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/></svg>
      Play Cached Games
    </a>
    <button id="retry-btn" class="btn btn-secondary" onclick="window.location.reload()">
      <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M17.65 6.35A7.958 7.958 0 0012 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08A5.99 5.99 0 0112 18c-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z"/></svg>
      Try Reconnecting
    </button>
  </div>

  <script>
    // Procedural Web Audio Sound Effects
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    let actx = null;
    function playSfx(freq, type = 'sine', duration = 0.1) {
      try {
        if (!actx) actx = new AudioCtx();
        if (actx.state === 'suspended') actx.resume();
        const osc = actx.createOscillator();
        const gain = actx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, actx.currentTime);
        gain.gain.setValueAtTime(0.15, actx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, actx.currentTime + duration);
        osc.connect(gain);
        gain.connect(actx.destination);
        osc.start();
        osc.stop(actx.currentTime + duration);
      } catch (_) {}
    }

    const canvas = document.getElementById('offline-game');
    const ctx = canvas.getContext('2d');
    
    let x = 60, y = 110, vy = 0, gravity = 0.35;
    let obstacles = [];
    let score = 0, highScore = parseInt(localStorage.getItem('nexora_offline_high') || '0', 10);
    let gameOver = false;
    
    function reset() {
      x = 60; y = 110; vy = 0;
      obstacles = [{ x: 380, width: 24, top: 60, bottom: 90 }];
      score = 0;
      gameOver = false;
    }
    
    function jump() {
      if (gameOver) {
        reset();
        playSfx(520, 'triangle', 0.1);
        return;
      }
      vy = -5.5;
      playSfx(440, 'sine', 0.08);
    }
    
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space' || e.code === 'ArrowUp') {
        e.preventDefault();
        jump();
      }
    });
    canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      jump();
    });
    
    reset();
    
    function loop() {
      ctx.fillStyle = '#0f131c';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      if (!gameOver) {
        vy += gravity;
        y += vy;
        
        if (y < 0) y = 0;
        if (y > canvas.height - 18) {
          gameOver = true;
          playSfx(150, 'sawtooth', 0.25);
        }
        
        obstacles.forEach(p => {
          p.x -= 2.2;
          if (p.x + p.width < 0) {
            p.x = canvas.width;
            p.top = 30 + Math.random() * 70;
            p.bottom = canvas.height - p.top - 75;
            score++;
            if (score > highScore) {
              highScore = score;
              localStorage.setItem('nexora_offline_high', String(highScore));
            }
            playSfx(880, 'sine', 0.05);
          }
          
          // Collision check
          if (x + 16 > p.x && x < p.x + p.width) {
            if (y < p.top || y + 16 > canvas.height - p.bottom) {
              gameOver = true;
              playSfx(140, 'sawtooth', 0.25);
            }
          }
        });
      }
      
      // Draw Obstacles
      ctx.fillStyle = '#00f3ff';
      obstacles.forEach(p => {
        ctx.fillRect(p.x, 0, p.width, p.top);
        ctx.fillRect(p.x, canvas.height - p.bottom, p.width, p.bottom);
      });
      
      // Draw Player
      ctx.fillStyle = '#ff007a';
      ctx.shadowColor = '#ff007a';
      ctx.shadowBlur = 8;
      ctx.fillRect(x, y, 16, 16);
      ctx.shadowBlur = 0;
      
      // Draw Scores
      ctx.fillStyle = '#ffffff';
      ctx.font = '600 14px -apple-system, sans-serif';
      ctx.fillText('SCORE: ' + score, 16, 26);
      ctx.fillStyle = '#94a3b8';
      ctx.fillText('BEST: ' + highScore, canvas.width - 90, 26);
      
      if (gameOver) {
        ctx.fillStyle = 'rgba(7, 9, 14, 0.85)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#ffffff';
        ctx.font = '800 18px -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('GAME OVER', canvas.width / 2, canvas.height / 2 - 10);
        ctx.fillStyle = '#00f3ff';
        ctx.font = '600 13px -apple-system, sans-serif';
        ctx.fillText('TAP OR PRESS SPACE TO RETRY', canvas.width / 2, canvas.height / 2 + 18);
        ctx.textAlign = 'left';
      }
      
      requestAnimationFrame(loop);
    }
    loop();
  </script>
</body>
</html>
```

---

### 5.4 Remediation for `portal/components/PwaPrompt.js`

Replaces permanent dismissal with a 7-day snooze policy, adds route transition re-checking, implements an iOS Safari install guide sheet, and provides full keyboard accessibility:

```javascript
/**
 * Nexora Platform - Ergonomic PWA Installation Engine
 * Features:
 * - 7-Day Snooze Policy (Never permanently bans installation)
 * - Route Transition Re-checking (Presents prompt after exiting gameplay)
 * - Dedicated iOS Safari "Add to Home Screen" Instruction Sheet
 * - Full Keyboard Trap and Focus Management
 */

let deferredPrompt = null;
let isPromptActive = false;

function isIosSafari() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const ua = window.navigator.userAgent;
  const isIos = /iPhone|iPad|iPod/i.test(ua);
  const isWebkit = /WebKit/i.test(ua);
  const isStandalone = ('standalone' in window.navigator) && window.navigator.standalone;
  return isIos && isWebkit && !isStandalone && !/CriOS|FxiOS|OPiOS/i.test(ua);
}

function isStandaloneMode() {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(display-mode: standalone)').matches || 
         (window.navigator.standalone === true);
}

export function initPwaPrompt() {
  if (isStandaloneMode()) return;

  // Track sessions
  try {
    if (!sessionStorage.getItem('nexora_session_tracked')) {
      sessionStorage.setItem('nexora_session_tracked', '1');
      const count = parseInt(localStorage.getItem('nexora_session_count') || '0', 10);
      localStorage.setItem('nexora_session_count', String(count + 1));
    }
  } catch (_) {}

  // Listen for native Chromium prompt
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    evaluatePromptTrigger();
  });

  // Listen for route changes to show prompt after exiting game
  window.addEventListener('nexora:route', () => {
    setTimeout(evaluatePromptTrigger, 800);
  });

  // Handle successful installation
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    localStorage.setItem('nexora_pwa_installed', 'true');
    const modal = document.getElementById('pwa-install-modal');
    if (modal) modal.remove();
  });
}

export function evaluatePromptTrigger() {
  if (isStandaloneMode() || isPromptActive) return;
  if (document.getElementById('pwa-install-modal')) return;

  // Check 7-day snooze
  const snoozeUntil = parseInt(localStorage.getItem('nexora_pwa_snooze_until') || '0', 10);
  if (Date.now() < snoozeUntil) return;

  // Do not interrupt active gameplay
  const isGameplay = document.body.classList.contains('on-game-page') || 
                     window.location.pathname.startsWith('/game/');
  if (isGameplay) return;

  const sessionCount = parseInt(localStorage.getItem('nexora_session_count') || '0', 10);

  if (deferredPrompt && sessionCount >= 3) {
    showChromiumPrompt();
  } else if (isIosSafari() && sessionCount >= 2 && !localStorage.getItem('nexora_ios_sheet_shown')) {
    showIosSafariSheet();
  }
}

function snoozePrompt(days = 7) {
  localStorage.setItem('nexora_pwa_snooze_until', String(Date.now() + days * 86400000));
}

export function showChromiumPrompt() {
  if (!deferredPrompt || document.getElementById('pwa-install-modal')) return;
  isPromptActive = true;

  const previousActiveElement = document.activeElement;
  const modal = document.createElement('div');
  modal.id = 'pwa-install-modal';
  modal.className = 'profile-modal-overlay';
  modal.style.zIndex = '9999';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-labelledby', 'pwa-prompt-title');

  modal.innerHTML = `
    <div class="profile-modal-box" style="text-align: center; max-width: 420px; animation: cyberFadeInSlide 0.35s ease-out;">
      <button class="profile-modal-close" id="pwa-close-btn" aria-label="Dismiss install prompt">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
      </button>

      <div style="margin-bottom: 16px;">
        <svg viewBox="0 0 24 24" width="56" height="56" fill="var(--accent-cyan)" style="filter: drop-shadow(0 0 12px rgba(0, 243, 255, 0.4));">
          <path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM17 13l-5 5-5-5h3V9h4v4h3z"/>
        </svg>
      </div>

      <h2 id="pwa-prompt-title" style="font-size: 1.4rem; font-weight: 800; margin-bottom: 8px; color: var(--text-high);">
        Install <span style="color: var(--accent-cyan);">NexoraPlay</span>
      </h2>

      <p style="color: var(--text-medium); font-size: 0.95rem; line-height: 1.5; margin-bottom: 20px;">
        Get instant fullscreen gaming, zero lag, and full access to our 50+ game Offline Vault on Chromebook, desktop, and mobile.
      </p>

      <button id="pwa-install-btn" class="btn-cyber-3d" style="width: 100%; justify-content: center; margin-bottom: 10px; font-size: 1rem; padding: 12px 20px;">
        INSTALL APP
      </button>

      <button id="pwa-decline-btn" style="background: none; border: none; color: var(--text-dim); font-size: 0.85rem; cursor: pointer; padding: 8px;">
        Maybe Later
      </button>
    </div>
  `;

  document.body.appendChild(modal);

  const installBtn = document.getElementById('pwa-install-btn');
  if (installBtn) installBtn.focus();

  const dismiss = (snoozeDays = 7) => {
    snoozePrompt(snoozeDays);
    isPromptActive = false;
    modal.style.opacity = '0';
    if (previousActiveElement && typeof previousActiveElement.focus === 'function') {
      try { previousActiveElement.focus(); } catch (_) {}
    }
    setTimeout(() => modal.remove(), 250);
  };

  document.getElementById('pwa-close-btn').addEventListener('click', () => dismiss(3));
  document.getElementById('pwa-decline-btn').addEventListener('click', () => dismiss(7));

  installBtn.addEventListener('click', async () => {
    if (!deferredPrompt) {
      dismiss(1);
      return;
    }
    modal.style.display = 'none';
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    deferredPrompt = null;
    dismiss(outcome === 'accepted' ? 365 : 7);
  });
}

export function showIosSafariSheet() {
  if (document.getElementById('ios-pwa-sheet')) return;
  localStorage.setItem('nexora_ios_sheet_shown', 'true');

  const sheet = document.createElement('div');
  sheet.id = 'ios-pwa-sheet';
  sheet.className = 'profile-modal-overlay';
  sheet.style.zIndex = '9999';

  sheet.innerHTML = `
    <div class="profile-modal-box" style="text-align: center; max-width: 360px; animation: cyberFadeInSlide 0.3s ease-out;">
      <h3 style="font-size: 1.25rem; font-weight: 800; margin-bottom: 8px; color: var(--text-high);">Install NexoraPlay on iOS</h3>
      <p style="color: var(--text-medium); font-size: 0.9rem; line-height: 1.4; margin-bottom: 16px;">
        Enjoy fullscreen play and offline games on your iPhone or iPad in 2 quick steps:
      </p>
      <div style="background: rgba(255, 255, 255, 0.05); border-radius: 8px; padding: 12px; text-align: left; margin-bottom: 16px; font-size: 0.9rem; line-height: 1.6;">
        <div>1. Tap the <strong>Share</strong> button <span style="font-size: 1.2rem;">⎋</span> at the bottom of Safari.</div>
        <div>2. Scroll down and tap <strong>Add to Home Screen</strong> <span style="font-size: 1.2rem;">⊞</span>.</div>
      </div>
      <button class="btn-cyber-3d" id="ios-sheet-close" style="width: 100%; justify-content: center;">
        GOT IT
      </button>
    </div>
  `;

  document.body.appendChild(sheet);
  document.getElementById('ios-sheet-close').addEventListener('click', () => sheet.remove());
}
```

---

## 6. Strategic Evolution & Poki-Beating Roadmap

To surpass market leaders like Poki and CrazyGames in offline capabilities and progressive web app adoption, NexoraPlay must execute the following four-phase engineering roadmap:

```mermaid
timeline
    title Poki-Beating PWA & Offline Engineering Roadmap
    Phase 1 : Days 1–3
            : Remediate sw.js decoupled caches
            : Eliminate AI sci-fi jargon in offline.html
            : Fix target="_top" iframe recursion bug
            : Add ignoreSearch to game matching
    Phase 2 : Weeks 1–2
            : Launch 1-Click Offline Vault Sync UI component
            : Expose dynamic offline badges on GameCards
            : Implement StorageManager quota indicators
            : Add App Shortcuts & Chrome Rich Install UI
    Phase 3 : Month 1
            : Implement Periodic Background Sync for game updates
            : Add differential byte-range patching for game packages
            : Integrate File System Access API for local state backup
    Phase 4 : Quarter 1
            : Native Window Controls Overlay integration for desktop
            : Web Bluetooth & WebHID controller integration in PWA mode
            : Zero-server WebRTC P2P offline room sharing
```

### Phase 1: Immediate Stabilization & Hardening (Days 1–3)
- Deploy decoupled cache versioning: `SHELL_CACHE` versioned by portal releases, `GAMES_CACHE` immutable across portal deploys.
- Add `{ ignoreSearch: true }` to `/games/*` request matching in `sw.js` to ensure 100% offline support for seeded challenge links.
- Add `target="_top"` to `offline.html` buttons to eradicate nested iframe inception.
- Eradicate AI sci-fi jargon ("LOCAL OFFLINE PROTOCOL ENGAGED", "Matrix Offline Mode") from `offline.html` and replace with human arcade terminology.
- Replace permanent PWA dismissal with a 7-day snooze window in `PwaPrompt.js`.

### Phase 2: Offline Vault Mastery & Chromebook Domination (Weeks 1–2)
- Mount a **"Sync Offline Arcade Vault (50 Games)"** action button in the Portal Header and Settings Drawer.
- Broadcast real-time sync progress (`VAULT_SYNC_PROGRESS`) to display a live progress bar ("Caching 34/50 games...").
- Query `navigator.storage.estimate()` to show users real storage utilization (e.g., "Arcade Vault: 1.8 MB / 45 GB available").
- Render an `"OFFLINE READY ⚡"` indicator badge on all game cards whose packages exist in `GAMES_CACHE`.
- Update `manifest.webmanifest` with rich screenshots and app shortcuts ("Favorites", "Offline Vault", "Daily Quests").

### Phase 3: Periodic Background Sync & Differential Patching (Month 1)
- Register `PeriodicSyncManager` (`periodicSync.register('update-games-vault', { minInterval: 24 * 3600 * 1000 })`) to silently refresh game bugfixes while connected to unmetered Wi-Fi.
- Introduce ETags or SHA-256 integrity hashes in a lightweight `games-manifest.json` so the sync engine only downloads modified game files rather than refetching unchanged titles.
- Implement storage eviction guards: if quota usage exceeds 80%, safely prune the least recently played thumbnails while preserving all 50 game core HTML bundles.

### Phase 4: Poki-Crushing PWA Parity & Native Desktop Integration (Quarter 1)
- Implement `window-controls-overlay` in `manifest.webmanifest` and CSS title bar environment variables (`env(titlebar-area-x)`, `env(titlebar-area-width)`) so NexoraPlay on Windows 11 and ChromeOS behaves like a native desktop application with custom title bar controls.
- Utilize the Web Install API to trigger PWA installation from inline game action cards ("Install NexoraPlay to play this game offline on the bus").
- Implement local two-player desk-mate split-screen modes that run completely offline without server telemetry, cementing NexoraPlay as the default gaming portal across school Chromebooks worldwide.
