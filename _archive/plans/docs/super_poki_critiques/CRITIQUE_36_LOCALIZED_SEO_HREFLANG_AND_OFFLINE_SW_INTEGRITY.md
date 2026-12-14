# Domain 36: Localized SEO, Hreflang Matrix, RTL Rendering & Offline Service Worker Integrity — Forensic Technical Critique

> **Standard Benchmark**: Google Search Central International SEO (Reciprocal `hreflang` & JSON-LD Localization), W3C Bidirectional Layout (`dir="rtl"`, CSS Logical Properties), Cloudflare Pages `_headers` & Strict CSP, W3C Service Worker Lifecycle & Offline Navigation Resilience, `GEMINI.md` Rules 1, 3, 4, 6, & 11  
> **Target Subsystems**: `scripts/generate-seo.js`, `portal/utils/i18n.js`, `portal/metadata/seo-manager.js`, `portal/components/Sidebar.js`, `portal/components/MobileNav.js`, `portal/components/ConsentBanner.js`, `portal/pages/Home.js`, `portal/pages/GamePlayer.js`, `portal/styles/main.css`, `index.html`, `sw.js`, `public/sw.js`, `public/_headers`, `public/offline.html`, and `dist/**`  
> **Audit Generation**: Round 4 / Wave 11 — Stage B Part 1 Remediation & Verification Complete  
> **Status**: STAGE B PART 1 COMPLETE — VERIFIED (PORTAL BODY i18n HOOKS QUEUED FOR PART 2)  

---

## 1. Executive Summary & Assessment Scorecard

### 1.1 Executive Overview

A full static and live Playwright Chromium (`127.0.0.1:0` serving `dist/`) forensic audit was executed across all **618** pre-rendered HTML files in `dist/`, the **600** URLs in `dist/sitemap.xml`, `public/_headers`, `sw.js` / `public/sw.js` / `dist/sw.js`, `public/offline.html`, and live Arabic RTL (`/ar/`, `/ar/game/quantum-flapper`) viewports (`1280x720` and `390x844`).

While several foundational Round 2/3 pieces now pass cleanly—specifically, `dist/sitemap.xml` has **0 missing HTML routes** across all 600 unique URLs (`75` `<loc>` entries × `8` locales) and **0 missing images** (`50/50`), all `616` pre-rendered pages carry valid `canonical`, `9` reciprocal `hreflang` tags (`x-default` + `en`, `es`, `pt-br`, `de`, `fr`, `tr`, `ar`, `ja`), valid `JSON-LD`, and `dist/sw.js` successfully precaches all `25` shell entries (`12/12` Vite hashed bundles) and `7` shared engine scripts—the audit uncovered **4 systemic defects** across localized SSR content, Arabic RTL UI rendering, Cloudflare edge CSP headers, and Service Worker offline navigation fallback:

1. **100% Untranslated English Pre-Rendered SSR HTML Across All 7 Non-EN Locales (`DEF-36-01`)**: `504 / 504` localized sub-pages (`es`, `pt-br`, `de`, `fr`, `tr`, `ar`, `ja`) ship **English `<title>` and `<meta name="description">`** tags, and all `7` non-English localized homepages (`ar/index.html`, `es/index.html`, etc.) ship **English** sidebar/hero/card HTML despite `<html lang="ar" dir="rtl">`. Search crawlers indexing `/ar/` or `/es/game/*` see English copy under localized `hreflang` URLs.
2. **Untranslated Client UI Chrome & Broken Arabic RTL Visuals (`DEF-36-02`)**: Only `Header.js` (`13` calls) uses `i18n.t()`. `Sidebar.js`, `MobileNav.js`, `Home.js`, `GamePlayer.js`, and `ConsentBanner.js` (`0` calls each) render hardcoded English strings inside `dir="rtl"`, causing Unicode BiDi punctuation flips (`.dominate the bioluminescent arena`, `!Complete fun challenges`), reversing the flex wordmark to **`PLAY NEXORA`**, overlapping `.carousel-dot-nav` (`right: 24px`) directly behind the RTL `PLAY NOW` button, and clipping `AERO FLUTTE[R]` in `/ar/game/quantum-flapper`.
3. **Cloudflare `_headers` Locale Gap & CSP Blocking Inline Font `onload` (`DEF-36-03`)**: `public/_headers` omits all 7 localized URL trees (`/es/*`, `/pt-br/*`, `/de/*`, `/fr/*`, `/tr/*`, `/ar/*`, `/ja/*`) and `/tag/*` from CSP rules, while `index.html:36` (and **616 / 618** built HTML files) relies on an inline `onload="this.onload=null;this.rel='stylesheet'"` handler that Cloudflare's strict `script-src 'self'` CSP (`public/_headers:25`) blocks in production.
4. **Dead `/offline.html` Navigation Fallback & Static `SHELL_VERSION` Cache Bloat (`DEF-36-04`)**: `sw.js:294` falls back to `await caches.match('/')` before ever reaching line 333 (`caches.match('/offline.html')`). Because `/` is always precached, `/offline.html` is **unreachable dead code** for offline navigations—verified in Chromium where offline navigation to uncached `/ar/game/quantum-flapper` returned HTTP 200 English `/` (`dir="ltr"`). Furthermore, `SHELL_VERSION = 'v2.2.0'` is never updated on asset hash changes, and `public/sw.js` retains dev `/portal/*` paths unless post-processed by `scripts/generate-seo.js`.

---

### 1.2 Assessment Scorecard

| Evaluation Dimension | Empirical Score | Poki.com Benchmark | Industry Gold Standard | Core Forensic Rationale |
| :--- | :---: | :---: | :---: | :--- |
| **1. Reciprocal `hreflang`, Canonical & Sitemap Integrity** | **8.8 / 10** | 9.7 / 10 | 10.0 / 10 | `600/600` sitemap URLs & `616/616` page `hreflang` alternates resolve to real `dist/` files; `0` invalid JSON-LD blocks; `0` missing images. |
| **2. Localized SSR & Client UI Translation Coverage** | **3.0 / 10** | 9.6 / 10 | 9.9 / 10 | `504/504` non-EN `dist/` pages ship English `<title>`/`<meta>`/FAQ/HTML; `Sidebar`, `MobileNav`, `Home`, `GamePlayer`, `ConsentBanner` have `0` `i18n.t()` calls. |
| **3. Arabic RTL (`dir="rtl"`) Layout & BiDi Fidelity** | **4.6 / 10** | 9.4 / 10 | 9.8 / 10 | `0` horizontal overflow (`scrollWidth === clientWidth`), but wordmark renders `PLAY NEXORA`, `.carousel-dot-nav` collides with `PLAY NOW`, BiDi flips English periods, and `AERO FLUTTER` clips. |
| **4. Edge Security Headers & CSP Compliance** | **4.8 / 10** | 9.5 / 10 | 9.9 / 10 | `public/_headers` omits all 7 localized prefixes from CSP/caching; `script-src 'self'` blocks `index.html:36` inline `onload` font activation across 616 files. |
| **5. Service Worker Precache & Offline Resilience** | **6.2 / 10** | 3.5 / 10 | 9.8 / 10 | `dist/sw.js` precaches `25/25` shell + `7/7` shared + `12/12` hashed assets cleanly, but `sw.js:294` renders `/offline.html` dead code and `SHELL_VERSION` never rotates. |
| **DOMAIN 36 COMPOSITE** | **5.48 / 10** | **8.34 / 10** | **9.88 / 10** | **STRUCTURAL ROUTE TREE SOLID; LOCALIZATION, CSP INLINE-HANDLER & SW OFFLINE FALLBACK BROKEN.** |

---

## 2. SEO, Pre-Render & Service Worker Architecture Flow

```mermaid
flowchart TD
    subgraph Build ["Build & SEO Pipeline (vite build -> generate-seo.js)"]
        B1["index.html (inline onload font handler)"] --> B2["vite build copies public/sw.js (dev /portal/* paths) -> dist/"]
        B2 --> B3["generate-seo.js patches dist/sw.js with /assets/*.js|css (still v2.2.0)"]
        B3 --> B4["generate-seo.js loops LOCALES[8] -> writes 616 dist/**/*.html WITHOUT i18n.setLocale()"]
    end

    subgraph Edge ["Cloudflare Pages (_headers) & Browser Runtime"]
        E1["Request /ar/ or /es/game/*"] --> E2["_headers: misses /ar/*, /es/* CSP & Cache-Control"]
        E2 --> E3["CSP script-src 'self' blocks link[onload] font activation"]
        E3 --> E4["Arabic SSR shell loads English Sidebar/Home/Consent + PLAY NEXORA + dot overlap"]
    end

    subgraph SW ["Service Worker Fetch Router (dist/sw.js)"]
        S1["Offline navigate /ar/game/foo"] --> S2["sw.js:294 caches.match(req) || caches.match('/')"]
        S2 --> S3["'/' always matches in PRECACHE_SHELL -> returns EN index.html (dir=ltr)"]
        S3 --> S4["sw.js:333 caches.match('/offline.html') is UNREACHABLE DEAD CODE"]
    end

    Build --> Edge
    Edge --> SW
```

---

## 3. Concrete Defect Registry (`DEF-36-01` – `DEF-36-04`)

### `DEF-36-01`: Pre-Rendered Localized Pages Ship 100% English HTML, Titles, Descriptions & FAQ Schema
- **Severity**: **CRITICAL (P0)**
- **Locations**:
  - `scripts/generate-seo.js:337-357` (`wrapInPortalShell`)
  - `scripts/generate-seo.js:512-570` (legal pages), `572-665` (categories), `667-759` (tags), `761-877` (games + FAQ), `905-927` (homepages)
  - `dist/{es,pt-br,de,fr,tr,ar,ja}/**` (`504` non-EN content HTML files inspected)
- **Empirical Evidence**:
  - Static scan (`audit_domain36.mjs`) of `618` HTML files in `dist/`:
    - `504` non-English HTML pages have English `<title>` and `<meta name="description">` (e.g., `dist/ar/category/action/index.html` -> `<title>Free Action Games Online (Instant Play) | NexoraPlay</title>`).
    - All `7` localized homepages (`ar/index.html`, `de/index.html`, `es/index.html`, `fr/index.html`, `ja/index.html`, `pt-br/index.html`, `tr/index.html`) pre-render English UI (`<span>Dashboard</span>`, `Play Free HTML5 Games Online`).
    - `dist/ar/game/quantum-flapper/index.html` emits `"inLanguage": "ar"` in JSON-LD while `FAQPage` questions (`How do you play Aero Flutter online?`) and visible breadcrumbs (`Home > Action > Aero Flutter`) remain English.
- **Root Cause**: `generatePreRenderedRoutes()` passes `loc` to `applyMetaReplacements()` and `getLocalizedSchema()`, but never calls `i18n.setLocale(loc)` before invoking `HomeView.render()`, `renderSidebar()`, `renderHeader()`, `renderFooter()`, or `renderMobileNav()`, and hardcodes English template strings for titles, descriptions, category headings, and FAQs.

### `DEF-36-02`: Untranslated Client Chrome & Arabic RTL (`dir="rtl"`) Layout Collisions
- **Severity**: **HIGH (P1)**
- **Locations & Live Chromium Evidence (`ar-desktop-1280x720.png`, `ar-mobile-390x844.png`, `ar-game-1280x720.png`)**:
  1. **Zero `i18n.t()` Wiring in Core Views**: Grep across components/pages shows `Header.js` has `13` `i18n.t()` calls, whereas `portal/components/Sidebar.js` (`0`), `portal/components/MobileNav.js` (`0`), `portal/pages/Home.js` (`0`), `portal/pages/GamePlayer.js` (`0`), and `portal/components/ConsentBanner.js` (`0`) hardcode English strings. Additionally, `portal/utils/i18n.js` lacks `common.quests_modal.shields.{one,other}` in the 7 non-EN locales (though `shields_plural` exists).
  2. **BiDi Punctuation Inversion**: Un-translated English descriptions inside `dir="rtl"` render with inverted leading punctuation: `.dominate the bioluminescent arena`, `!Complete fun challenges to earn XP and level up`, `.non-invasive ads to keep all 50+ games 100% free`.
  3. **Reversed Brand Wordmark (`portal/components/Sidebar.js:86-89`)**: `.brand-logo` uses `display: flex; align-items: center; gap: 8px;` with sibling text node `NEXORA` and `<span>PLAY</span>`. Under `dir="rtl"`, Flexbox reverses their inline order to render **`PLAY NEXORA [logo]`** in both `ar-desktop-1280x720.png` and `ar-game-1280x720.png`.
  4. **Hero Carousel Dot Collision (`portal/styles/main.css:2496-2503`)**: `.carousel-dot-nav` uses physical `right: 24px;` instead of logical `inset-inline-end: 24px;`. In RTL, the hero CTA (`PLAY NOW`) sits at inline-start (right), overlapping the 4 carousel dots directly behind the pill (`ar-desktop-1280x720.png`, `ar-mobile-390x844.png`).
  5. **GamePlayer Title Clipping & Physical Margin (`portal/pages/GamePlayer.js:465-473`, `ar-game-1280x720.png`)**: `AERO FLUTTE` has its trailing `R` clipped under the right edge/ConsentBanner, and the rating button group uses physical `margin-left: 12px;` instead of `margin-inline-start: 12px;`. Also `index.html:90,100` critical shell CSS uses physical `border-right` and `transform: translateX(-100%)` before `main.css:2716` overrides it.

### `DEF-36-03`: Cloudflare `_headers` Locale Coverage Gap & CSP Inline-Handler Block
- **Severity**: **HIGH (P1)**
- **Locations**:
  - `public/_headers:10, 21-49, 108-120`
  - `index.html:36` (and `616 / 618` built HTML files in `dist/`)
- **Forensic Findings**:
  1. **CSP Blocks Font Stylesheet Activation**: `index.html:36` uses `<link rel="preload" as="style" href="https://fonts.googleapis.com/css2?..." onload="this.onload=null;this.rel='stylesheet'">`. In `public/_headers:25` (`/` CSP), `script-src 'self' https://pagead2.googlesyndication.com ...` does **not** permit `'unsafe-inline'` or a hash, so Cloudflare production CSP blocks `onload="..."` across all `616` HTML pages, leaving `Inter`/`Outfit` fonts permanently unactivated for non-`<noscript>` browsers.
  2. **Missing Localized Rules in `_headers`**: `_headers` defines `Cache-Control` and `Content-Security-Policy` for `/`, `/index.html`, `/*.html`, `/game/*`, `/category/*` (note `/tag/*` at line 47 also lacks CSP!), but omits `/es/*`, `/pt-br/*`, `/de/*`, `/fr/*`, `/tr/*`, `/ar/*`, `/ja/*`.
  3. **Permissions-Policy Alignment**: `public/_headers:10` sets `accelerometer=(), camera=(), geolocation=(), microphone=(), payment=(), unload=()`, omitting explicit `vibrate=(self)` while `GamePlayer.js:456` grants `allow="... vibrate ..."`.

### `DEF-36-04`: Dead `/offline.html` Navigation Fallback, Static SW Cache Version & `public/sw.js` Drift
- **Severity**: **HIGH (P1)**
- **Locations**:
  - `sw.js:13, 68, 294, 333`
  - `public/sw.js` vs `dist/sw.js`
  - `scripts/generate-seo.js:218-244`
- **Forensic Findings**:
  1. **Unreachable `/offline.html` Navigation Fallback (`sw.js:294, 333`)**: `sw.js:294` executes `const cachedShell = await caches.match(req) || await caches.match('/');`. Because `'/'` is unconditionally precached in `PRECACHE_SHELL`, `cachedShell` is never falsy—making line 333 (`caches.match('/offline.html')`) unreachable dead code. Verified live in Chromium (`audit_domain36.mjs`): offline navigation to an uncached localized route `/ar/game/quantum-flapper` returned HTTP `200` with English `/` (`dir="ltr"`) instead of either a cached localized shell or `/offline.html`.
  2. **Static `SHELL_VERSION = 'v2.2.0'` Prevents Stale Hash Cleanup (`sw.js:13, 68`)**: `generate-seo.js:230-241` injects hashed Vite asset filenames into `dist/sw.js`, but `SHELL_VERSION` remains hardcoded `'v2.2.0'`. On subsequent builds with new Vite hashes, `nexora-shell-v2.2.0` is never deleted in `activate`, accumulating stale JS/CSS bundles in Cache Storage.
  3. **`public/sw.js` Contains Unbundled Dev Paths**: `public/sw.js` is identical to root `sw.js` (`/portal/main.js`, `/portal/pages/Home.js`, `/portal/pages/GamePlayer.js`, `/portal/styles/main.css`), which 404 in `dist/`. Only `generate-seo.js` running *after* `vite build` patches `dist/sw.js`. Any `vite build` or `vite preview` run without `generate-seo.js` breaks `cache.addAll(PRECACHE_SHELL)` atomically.

---

## 4. Remediation Blueprint (Stage B Execution Plan)

1. **Localize Pre-Rendered Routes in `scripts/generate-seo.js` (`DEF-36-01`)**:
   - Call `i18n.setLocale(loc)` inside `LOCALES.forEach(loc => ...)` before rendering `wrapInPortalShell()`, `HomeView`, legal pages, categories, tags, and game pages (resetting back to `'en'` cleanly afterward).
   - Provide localized title/description/breadcrumb/FAQ templates (backed by `i18n.t()`) for all 8 locales so `504` non-EN pages emit authentic localized `<title>`, `<meta name="description">`, and `FAQPage` / `BreadcrumbList` text matching `inLanguage`.
2. **Wire `i18n.t()` & Fix RTL Visual Glitches (`DEF-36-02`)**:
   - Wire `i18n.t(...)` across `Sidebar.js`, `MobileNav.js`, `Home.js`, `GamePlayer.js`, and `ConsentBanner.js` (plus add missing `shields.{one,other}` keys in `i18n.js`).
   - Wrap `NEXORA<span>PLAY</span>` in `<span class="brand-wordmark" dir="ltr">NEXORA<span>PLAY</span></span>` in `Sidebar.js:88` so the brand never flips to `PLAY NEXORA`.
   - Change `.carousel-dot-nav` (`portal/styles/main.css:2499`) from `right: 24px` to `inset-inline-end: 24px;`, `GamePlayer.js:473` `margin-left: 12px` to `margin-inline-start: 12px`, fix `.control-bar` title wrapping/flex shrinking so `AERO FLUTTER` never clips, and convert `index.html:90,100` critical CSS physical properties to logical `border-inline-end` / `[dir="rtl"]`.
3. **Eliminate Inline `onload` CSP Violation & Complete `public/_headers` (`DEF-36-03`)**:
   - Replace `<link rel="preload" ... onload="...">` in `index.html:36` with a standard non-blocking `<link rel="stylesheet" href="..." media="print" ...>` handled by a CSP-compliant external module or standard `<link rel="stylesheet">` (with `font-display: swap` already in the Google Fonts URL) so `0` inline event handlers exist in `dist/`.
   - Add explicit `Cache-Control` + `Content-Security-Policy` blocks for `/tag/*` and all 7 locale prefixes (`/es/*`, `/pt-br/*`, `/de/*`, `/fr/*`, `/tr/*`, `/ar/*`, `/ja/*`) in `public/_headers`.
4. **Fix Service Worker Offline Navigation & Build Hash Versioning (`DEF-36-04`)**:
   - Update `sw.js:294` so uncached navigation requests try network (with `2.5s` Lie-Fi timeout) first or fall back to locale-matched `/<loc>/` shell or `/offline.html` cleanly when offline on an uncached route, rather than masking every uncached offline route with English `/`.
   - Have `scripts/generate-seo.js` stamp a build-deterministic `SHELL_VERSION` (e.g., hash of `extraAssets`) into `dist/sw.js` so `activate` automatically purges stale hashed asset caches, and keep `public/sw.js` synchronized or cleanly documented.
5. **Verification Gate**:
   - Rebuild (`npm run build`), re-run the full `dist/` static + live Chromium RTL/SW verification suite (`127.0.0.1:0`), visually inspect updated `/ar/` desktop & mobile screenshots via `read_file`, and run `npm test`.


---

## 5. Remediation & Verification Log (Stage B Part 1)

### 5.1 Implemented Fixes Across Owned Files
1. **`index.html` & `scripts/generate-seo.js` (`DEF-36-03` CSP Cleanliness)**:
   - Replaced `<link rel="preload" as="style" ... onload="this.onload=null;this.rel='stylesheet'">` in `index.html:36,128` with standard CSP-compliant `<link rel="stylesheet">` tags, and converted `index.html:90,100` critical shell CSS physical `border-right` / sidebar offscreen transform to `border-inline-end` + `[dir="rtl"] .sidebar`.
   - Normalized `vite.config.js`'s `asyncCssPlugin` `<link rel="preload" ... onload="...">` back to `<link rel="stylesheet" crossorigin href="...">` inside `scripts/generate-seo.js` so all `616` pre-rendered HTML files in `dist/` contain **0** inline event handlers under `script-src 'self'`.
   - Added explicit `Cache-Control`, `Cloudflare-CDN-Cache-Control`, and `Content-Security-Policy` headers in `public/_headers` for `/tag/*` and all 7 localized prefixes (`/es`, `/es/*`, `/pt-br`, `/pt-br/*`, `/de`, `/de/*`, `/fr`, `/fr/*`, `/tr`, `/tr/*`, `/ar`, `/ar/*`, `/ja`, `/ja/*`).
2. **`portal/utils/i18n.js`, `portal/components/Sidebar.js`, `portal/components/MobileNav.js` (`DEF-36-02`)**:
   - Expanded `TRANSLATIONS` across all 8 locales (`en`, `es`, `pt-br`, `de`, `fr`, `tr`, `ar`, `ja`) with complete `sidebar.*`, `mobile_nav.*`, `home.*`, `player.*`, `consent.*`, and `seo.*` namespaces.
   - Wired `i18n.t(...)` across `Sidebar.js` and `MobileNav.js`, and isolated the brand wordmark in `<span class="brand-wordmark" dir="ltr">NEXORA<span>PLAY</span></span>` (`Sidebar.js:89`)—visually verified in `/ar/` Chromium (`1280x720`) rendering `NEXORAPLAY` cleanly instead of `PLAY NEXORA`.
3. **`scripts/generate-seo.js` (`DEF-36-01` & `DEF-36-04`)**:
   - Switched `wrapInPortalShell()`, legal pages, category pages, tag pages, game pages (headings, breadcrumbs, visible FAQ + JSON-LD `FAQPage` & `BreadcrumbList`), search/favorites meta, and all 8 homepage shells to call `i18n.setLocale(loc)` and render localized copy across all 8 locales.
   - Stamped deterministic 8-char SHA-256 build hash `SHELL_VERSION = 'v2.2.0-<hash>'` into `dist/sw.js` in `syncServiceWorker()`.
4. **`sw.js` & `public/sw.js` (`DEF-36-04`)**:
   - Updated Route B navigation cache lookup so `caches.match('/')` only serves `'/'` or `'/index.html'`; offline navigations to uncached routes (e.g., `/ar/game/quantum-flapper`) now cleanly reach line 333 and serve `/offline.html` (`Offline Arcade | NexoraPlay`).
5. **Cross-File Follow-Up Hooks for Part 2 (`@portal-hydration` / `vite.config.js`)**:
   - `portal/pages/Home.js` can now consume `i18n.t('home.*')` (`featured_game`, `play_now`, `trending_picks`, `hot_badge`, `jump_back_in`, `favorites`, `curated_playlists`, `arcade_vault`, `all_games`, `load_more`, `quests_banner_title`, `quests_banner_desc`, `open_quests`, `offline_vault`).
   - `portal/pages/GamePlayer.js` can now consume `i18n.t('hud.*')` and `i18n.t('player.*')` (`quick_play`, `touch_hud`, `favorite_title`, `like_title`, `dislike_title`, `loading_game`).
   - `portal/components/ConsentBanner.js` can now consume `i18n.t('consent.*')` (`banner_aria`, `title`, `body_prefix`, `privacy_policy`, `accept_all`, `essential_only`, `customize`, `modal_aria`, `modal_title`, `close_aria`).
   - `vite.config.js:59-69` (`asyncCssPlugin`) still injects `onload=` during `vite build` (neutralized post-build by `generate-seo.js`, optionally removable in `vite.config.js` directly).

### 5.2 Observed Post-Edit Verification Runs
- `node --check` on `scripts/generate-seo.js`, `portal/utils/i18n.js`, `portal/components/Sidebar.js`, `portal/components/MobileNav.js`, `sw.js`, `public/sw.js`, `tests/test-domain36-seo-sw-i18n.js`: **0** syntax errors.
- `npm run build`: Vite built 54 modules in `1.54s` + `generate-seo.js` pre-rendered 616 localized routes + stamped `dist/sw.js` (`v2.2.0-a7f18e46`).
- `node tests/test-domain22-offline-vault.js`: **passed** (exit `0`, all 7 sections green).
- `node tests/test-i18n-locale.js`: **passed** (exit `0`, all 14 checks green).
- `node tests/test-domain36-seo-sw-i18n.js`: **4 / 4** checks passed (exit `0`).
- `audit_domain36.mjs` (static `dist/` scan + live Chromium `127.0.0.1:0`):
  - **618** HTML files scanned: `missingCanonical: 0`, `canonicalMismatch: 0`, `missingHreflang: 0`, `brokenHreflangTarget: 0`, `invalidJsonLd: 0`, `missingJsonLd: 0`, `wrongLangAttr: 0`, `wrongDirAttr: 0`, `inlineHandlers: 0`, `untranslatedLocaleTitle: 0`, `untranslatedSidebarInLocale: 0`.
  - **600** sitemap URLs: `missingHtmlRoutes: 0`, `missingImages: 0`.
  - Live `/ar/` Chromium (`1280x720` & `390x844`): `0` console/page errors, `overflowX: false`, offline uncached `/ar/game/quantum-flapper` returned `/offline.html` (`Offline Arcade | NexoraPlay`), and visual PNG inspection confirmed `NEXORAPLAY` wordmark, Arabic Sidebar, Arabic MobileNav, and `.carousel-dot-nav` clearance.
