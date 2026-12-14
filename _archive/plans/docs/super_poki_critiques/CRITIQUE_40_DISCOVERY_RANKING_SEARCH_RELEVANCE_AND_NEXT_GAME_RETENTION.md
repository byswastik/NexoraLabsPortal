# CRITIQUE 40: Discovery Ranking, Search Relevance & Next-Game Retention Audit

**Audit Type:** Round 5 — Stage A Forensic Critique (Code & Live Playwright Chromium Audit; Zero Code Modifications)  
**Target Modules:** `portal/utils/fuzzySearch.js`, `portal/utils/recommendationEngine.js`, `portal/components/NextGameDrawer.js`, `portal/components/CommandPalette.js`, `portal/components/Header.js`, `portal/components/GameCard.js`, `portal/pages/Home.js`, `portal/pages/Category.js`, `portal/pages/Tag.js`, `portal/pages/Search.js`, `portal/pages/Favorites.js`, `portal/pages/GamePlayer.js`, `portal/utils/prefetcher.js`, `portal/metadata/games-db.js`  
**Methodology:** Static source inspection + deterministic Node catalog/graph probe across all 50 games + live Playwright Chromium execution (`1280×800`, ephemeral `127.0.0.1:0` server)  

---

## 1. Executive Summary

NexoraPlay's discovery stack already enforces several critical architectural invariants: `NextGameDrawer` strictly respects `GEMINI.md` Rule 5 (zero hostile auto-redirects on 8s expiry, instant dismiss on canvas interaction), `HomeView` avoids empty-state dead zones per Rule 10 (fallback to `🔥 TRENDING TOP PICKS`, hiding empty `#shelf-favorites`), and category/catalog badges match the 50-title catalog (`ALL GAMES 50` = `13` Action + `5` Racing + `16` Puzzle + `16` Arcade).

However, empirical probing across all 50 titles and live browser flows uncovers **6 high-impact discovery, search, and retention defects (`DEF-40-01`–`DEF-40-06`)**, yielding a composite score of **5.75 / 10**:

1. **Severe Search Ranking Inversions & False Positives (`DEF-40-01`)**: Searching `"tetris"` ranks `Cyber Court Tennis` (`synthwave-tennis`, score `300.2`) at **#2** above `Cipher Blocks` (`word-block`, `127.7`) due to `fastLevenshtein('tetris', 'tennis') === 2` on both `title` and `id`. Searching `"ping"` ranks `Type Defense` (`glitch-typing`, `350.2`) at **#2** above `Cyber Court Tennis` (`315.2`) via mid-word `"ping"` inside `"typing"`, plus 5 unrelated games via description substrings (`"sweeping"`, etc.). Broad genre tokens in `QUERY_SYNONYMS` cause `"snake"` to return **34 / 50 games (68% of the catalog)** and `"shoot"` to return **25 / 50 games (50%)**.
2. **Dead-End Discovery Queries & Zero Multilingual Support (`DEF-40-02`)**: `"flapy"` returns **0 results** (even though `'flappy'` is in `QUERY_SYNONYMS`), `"multiplayer"` returns **0 results**, `"two player"` returns **0 results**, `"offline"` returns **0 results**, and all non-English queries (`"أركيد"`, `"لعبة"`, `"carreras"`, `"パズル"`) return **0 results**.
3. **Cross-Surface Search Highlight & Empty-Query Mismatch (`DEF-40-03`)**: `/search?q=puzle` returns 18 games with **0 highlighted titles** because `SearchView` passes `highlight` to `GameCard.js` (`safeHighlight`, exact substring only) rather than `fuzzySearch`'s `highlightedTitle`. Empty `CommandPalette` / `/search` renders raw `GAMES_DATABASE` order instead of affinity/rating ranking.
4. **Recommendation Echo Chambers, Dead `difficulty` Weight & Cold-Start Orphans (`DEF-40-04`)**: In `RecommendationEngine.getScoredRelatedGames()`, **0 / 50 games** define `difficulty`, making the 20% `diffMatch` term a constant `+0.20` offset on every game. On cold start, the deterministic Top-1 graph has **20 / 50 (40.0%) orphan games (`in-degree === 0`)** and **13 closed 2-cycles (52% of catalog)**. In `GamePlayer.js` **Quick Play (`top-4`)**, `orbit-dash`, `gravity-shift`, and `glitch-typing` have **`in-degree === 0`** (`glitch-typing` stays at `in-degree === 0` even in Top-6 Related!), while `neon-snake` dominates **15 / 50 (30%)** of Quick Play sidebars, **84.0%** of Quick Play edges stay inside the same category, and `sideRailGames` (4) simply duplicates the first 4 of `relatedGames` (6).
5. **Non-LRU `sessionPlayed` Window (`DEF-40-05`)**: `NextGameDrawer.js:78` skips pushing `curId` when already present in `nexora_session_played_games`, so revisited games fall out of the 5-game exclusion window and can immediately re-trigger loops.
6. **Back-Navigation Filter/Pagination Loss & Cold-Start `PLAY OFFLINE` Empty State (`DEF-40-06`)**: Pressing Back after opening a game resets Home's active category pill (`action` -> `all`) and resets `/tag/arcade`'s expanded pagination (`34` -> `24` cards). Clicking `PLAY OFFLINE` before the 5s idle SW vault sync completes displays `0` games (`Syncing Offline Vault...`) even for cards already cached by `Prefetcher`.

---

## 2. Assessment Scorecard

| Audit Dimension | Weight | Score (/10) | Empirical Evidence & Key Gap |
| :--- | :---: | :---: | :--- |
| **Search Precision & Ranking Integrity** | 25% | **4.2** | `"tetris"` -> `Cyber Court Tennis` #2 (`300.2`); `"ping"` -> `Type Defense` #2 (`350.2`); `"snake"` -> `34/50` hits |
| **Typo, Synonym & Multilingual Recall** | 20% | **4.0** | `"flapy"`, `"multiplayer"`, `"two player"`, `"offline"`, `"أركيد"`, `"carreras"`, `"パズル"` all return `0` hits |
| **Cross-Surface Search Consistency (`Header` / `/search` / `Ctrl+K`)** | 10% | **6.5** | `Search.js` (`0` marks on `/search?q=puzle`) diverges from `Header`/`CommandPalette`; whitespace/empty inconsistency |
| **Next-Game Graph Reachability & Diversity** | 25% | **4.8** | `3/50` Top-4 orphans, `1/50` Top-6 orphan (`glitch-typing`), `84.0%` same-cat echo chamber, dead `0.20` `difficulty` |
| **Anti-Retention-Killer Compliance (`GEMINI.md` Rule 5)** | 10% | **9.5** | Zero auto-redirects on 8s countdown; instant canvas-tap & `Esc` dismiss |
| **Discovery Pages, Badges & Back-Nav State (`Home`/`Tag`/`Cat`/`Fav`)** | 10% | **7.0** | `50` badges & empty states pass; Home filter pill & Tag/Category/Fav `visibleCount` lost on Back; cold `PLAY OFFLINE` = `0` |
| **Weighted Composite Score** | **100%** | **5.75 / 10** | **Action Required (Stage B)** |

---

## 3. Architecture & Dataflow Diagnostics

```mermaid
flowchart TD
    Q["User Query: Header / Ctrl+K / SearchView"] --> FS["fuzzySearch.js: scoreField + QUERY_SYNONYMS"]
    FS -->|"EditDist <= 2 on title/id"| FP1["False Positive: 'tetris' -> 'Cyber Court Tennis' (300.2)"]
    FS -->|"Broad synonym 'arcade'/'action'"| FP2["Noise Flood: 'snake' -> 34/50 games, 'shoot' -> 25/50"]
    FS -->|"Exact key lookup only"| MISS["Zero Hits: 'flapy', 'multiplayer', 'offline', i18n"]
    FS -->|"q.length > 3 in desc"| FP3["Mid-word Substring: 'ping' in 'sweeping' (49.2)"]
    FS -->|"SearchView ignores highlightedTitle"| UIM["GameCard safeHighlight -> 0 marks on 'puzle'"]

    GP["GamePlayer.js (Current Game)"] --> RE["RecommendationEngine.getScoredRelatedGames"]
    RE -->|"difficulty undefined on 50/50"| CONST["Constant +0.20 Dead Weight"]
    RE -->|"Top-4 & Top-6 Deterministic"| GRAPH["84% Same-Cat Echo | 3 Orphans (Top-4) | 15/50 -> neon-snake"]
    RE -->|"Duplicate Slice (4 subset of 6)"| RAIL["Quick Play (4) == Related[0..3]"]
    RE -->|"Top-16 Pool + Non-LRU sessionPlayed"| NGD["NextGameDrawer (Rule 5 Compliant: Dismiss on 8s / Tap)"]
```

---

## 4. Detailed Forensic Findings

### `DEF-40-01` [P0] Search Ranking Inversions, Mid-Word Substring Noise & Synonym Flooding
- **Files & Lines:**
  - `portal/utils/fuzzySearch.js:67-86` (`QUERY_SYNONYMS`)
  - `portal/utils/fuzzySearch.js:139-146` (`scoreField` Step 4 substring fallback)
  - `portal/utils/fuzzySearch.js:168-186` (`scoreField` Step 6 word-level Levenshtein)
  - `portal/utils/fuzzySearch.js:337-349` (concept/synonym scoring loop)
- **Root Cause:**
  1. **Unconstrained Levenshtein (`maxDist = 2`) on `title` + `id` (`169-185`)**: For `q.length > 4`, `maxAllowedDist = 2` allows a 6-letter query like `"tetris"` to match `"tennis"` (`fastLevenshtein('tetris', 'tennis') === 2`) in BOTH `title` (`50 * 3.5 = 175.0`) and `id` (`50 * 2.5 = 125.0`), summing to **`300.2`**. Meanwhile `retro-blocks` (`Master Blocks`) has no `"tetris"` in `title`/`id`, relying solely on `QUERY_SYNONYMS['tetris'] = ['blocks', 'retro-blocks']` (`462.2`), and `word-block` (`Cipher Blocks`) scores **`127.7`** — placing `Cyber Court Tennis` at **#2** in the live Header dropdown (`["Master Blocks", "Cyber Court Tennis", "Cipher Blocks"]`).
  2. **Mid-Word Substring Bypass in Descriptions & IDs (`140-145`)**: `if (isShortField || q.length > 3)` matches `q` anywhere inside a word whenever `q.length > 3` (descriptions) or unconditionally (short fields). Consequently `"ping"` matches `"glitch-typing"` (`Type Defense`, **`350.2`**) inside `"typing"` — beating `"Cyber Court Tennis"` (`315.2`) — and matches 5 unrelated games (`cyber-drifter-2099`, `grid-claim`, `cyber-rogue`, `neon-grid-runner`, `rhythm-tap`, all **`49.2`**) inside words like `"sweeping"`.
  3. **Ultra-Broad Genre Tokens in `QUERY_SYNONYMS` (`67-86`)**: `'snake': ['viper', 'arcade']` (`L83`) injects `'arcade'` (tagged on **34 / 50** games) into every `"snake"` search; `'shoot': ['shooter', 'action']` (`L79`) injects `'action'` (tagged on **20+** games).
- **Empirical Evidence (Node + Playwright Probe):**
  - `"tetris"` -> `3` results: `#1 retro-blocks (462.2)`, **`#2 synthwave-tennis (300.2)`**, `#3 word-block (127.7)`.
  - `"ping"` -> `8` results: `#1 void-ping (1327.7)`, **`#2 glitch-typing (350.2)`**, `#3 synthwave-tennis (315.2)`, plus 5 false positives at `49.2`.
  - `"snake"` -> **`34 / 50` results (68% of catalog)**; `"shoot"` -> **`25 / 50` results (50% of catalog)**.

---

### `DEF-40-02` [P0] Missing Intent Synonyms (`flapy`, `multiplayer`, `offline`) & Zero Localized Search Support
- **Files & Lines:**
  - `portal/utils/fuzzySearch.js:67-86` (`QUERY_SYNONYMS`)
  - `portal/utils/fuzzySearch.js:309, 337-349` (exact-key `QUERY_SYNONYMS[q]` lookup)
- **Root Cause:**
  1. `QUERY_SYNONYMS` only maps exact string keys (`QUERY_SYNONYMS[q]`). When a user mistypes `"flapy"` (edit distance `1` from `'flappy'`), `QUERY_SYNONYMS['flapy']` is `undefined`, while `quantum-flapper`'s de-slopped title is `"Aero Flutter"` and `id` token `"flapper"` is edit distance `3` from `"flapy"` (`> maxDist = 2`), yielding **0 results** (`Header` live dropdown: `"No games found matching \"flapy\""`).
  2. High-intent discovery terms `"multiplayer"`, `"two player"`, `"coop"`, `"local"`, and `"offline"` have zero synonym mappings in `QUERY_SYNONYMS` (and `"offline"` isn't cross-referenced against cached offline availability). `"2p"` only succeeds accidentally via Step 5 acronym (`"2-player"` -> `"2p"`).
  3. Despite Domain 26/36 shipping 8-locale routing (`en`, `es`, `pt-br`, `de`, `fr`, `tr`, `ar`, `ja`), `fuzzySearch.js` contains zero localized genre/keyword aliases (e.g., `i18n` category/tag translations or synonym mappings).
- **Empirical Evidence:**
  - `fuzzySearch('flapy')` -> `0`; `fuzzySearch('multiplayer')` -> `0` (`CommandPalette`: `"No games found matching your search."`); `fuzzySearch('two player')` -> `0`; `fuzzySearch('offline')` -> `0`; `fuzzySearch('أركيد')` / `fuzzySearch('carreras')` / `fuzzySearch('パズル')` -> `0`.

---

### `DEF-40-03` [P1] Cross-Surface Search Highlight & Empty-Query Ranking Divergence
- **Files & Lines:**
  - `portal/pages/Search.js:23-29, 106-130` (`render()`, `updateSearch()`)
  - `portal/components/GameCard.js:22-24, 38-40` (`highlightText` -> `safeHighlight`)
  - `portal/components/CommandPalette.js:189-203` (`filterGames`)
  - `portal/components/Header.js:334-340` (`renderDropdown`)
- **Root Cause:**
  1. `Header.js:362` and `CommandPalette.js:243` render `m.highlightedTitle` computed by `fuzzySearch`, whereas `Search.js:29, 129` passes `{ highlight: this.query }` to `renderGameCard()`, which runs `safeHighlight(game.title, query)` (exact literal substring match only). Typo, acronym, and multi-word matches render `<mark>` highlights in Header and Command Palette, but **zero highlights** on `/search?q=...`.
  2. When `query` is empty (`CommandPalette` initial state or `/search` with no `q`), `fuzzySearch('', games)` returns raw `GAMES_DATABASE` order (`score: 0`) rather than `RecommendationEngine.sortGamesByAffinity` / rating-sorted order.
  3. On `CommandPalette.js:191-200`, `fuzzySearch` scores the query across all categories before filtering by `this.activeCategory`, and special-character/whitespace queries behave inconsistently (`Header` hides on `"   "`, `Search` shows `"All Games (50)"`).
- **Empirical Evidence (Playwright):**
  - On `/search?q=puzle`: `searchPuzleCount = 18`, **`searchPuzleMarks = 0`**.

---

### `DEF-40-04` [P0] Recommendation Echo Chambers, Dead `difficulty` Weight & Unreachable Cold-Start Games
- **Files & Lines:**
  - `portal/utils/recommendationEngine.js:184-264` (`getScoredRelatedGames`)
  - `portal/utils/recommendationEngine.js:126-173` (`sortGamesByAffinity`)
  - `portal/pages/GamePlayer.js:291-298` (`relatedGames` & `sideRailGames`)
  - `portal/metadata/games-db.js` (0/50 entries define `difficulty`)
- **Root Cause:**
  1. **Dead 20% `difficulty` Scoring Component (`recommendationEngine.js:239-241`)**: All 50 games in `GAMES_DATABASE` omit `difficulty` (`0 / 50`), so `currentDiff` and `gDiff` both default to `2`, adding an identical `+0.20` to every single candidate.
  2. **Cold-Start Orphans & Closed Cycles (`184-256`)**: Because scoring weights `0.60 * jaccard + 0.20 * catBonus + 0.20 (constant)` with deterministic index tie-breaking:
     - **Top-1 deterministic graph**: **20 / 50 (40.0%) orphan games (`in-degree === 0`)** and **13 closed 2-cycles** (26 / 50 = 52% of the catalog locked in mutual pairs like `neon-chess <-> grid-connect-4`, `void-ping <-> synthwave-tennis`, `cyber-city-builder <-> water-sort`).
     - **Quick Play Side Rail (Top-4)**: **3 games (`orbit-dash`, `gravity-shift`, `glitch-typing`) have `in-degree === 0`** across the entire portal, while `neon-snake` appears in **15 / 50 (30%)** of all Quick Play side rails (`retro-blocks` `9`, `shatter-crush` `9`).
     - **Related Games (Top-6)**: **`glitch-typing` still has `in-degree === 0`** (zero incoming links from any game page in cold start!), while `neon-snake` and `singularity-io` each appear in **16 / 50 (32%)** of Related Games carousels.
     - **Genre Echo Chamber**: **84.0%** (`168 / 200` edges) in Top-4 Quick Play and **83.0%** (`249 / 300` edges) in Top-6 Related stay strictly inside the same category.
  3. **Duplicate Sidebar vs Bottom Carousel (`GamePlayer.js:292-297`)**: Calling `getRelatedGames(..., 6)` and `getRelatedGames(..., 4)` guarantees `sideRailGames` is an exact duplicate of `relatedGames[0..3]` (empirically verified on `/game/neon-chess`: `sideRailIds = ["grid-connect-4", "dual-circuit", "tower-defense-neon", "hex-defense"]` === `relatedIds[0..3]`), wasting 4 discovery slots on desktop `>= 1280px`.
  4. **Within-Category Unranked `sortGamesByAffinity` (`126-173`)**: Cold-start returns raw `GAMES_DATABASE` order; warm-start interleaves categories without sorting pools by rating or filtering/demoting disliked games.

---

### `DEF-40-05` [P1] Non-LRU Session Exclusion & Top-16 Pool Truncation in `NextGameDrawer`
- **Files & Lines:**
  - `portal/components/NextGameDrawer.js:58, 78-95, 108-121, 418-422`
- **Root Cause:**
  1. `selectNextGame()` (`L78`) and `navigate()` (`L419-420`) guard with `if (curId && !sessionPlayed.includes(curId)) sessionPlayed.push(curId)`. Replaying an earlier title does **not** move it to the end of `sessionPlayed` (not LRU), so `sessionPlayed.slice(-5)` (`L88`) fails to exclude recently revisited games once 5+ titles have been touched in a session.
  2. `getScoredRelatedGames(this.currentGame, GAMES_DATABASE, 16)` (`L58`) caps the candidate pool at 16 before excluding `recentWindow`; for 16-game categories (`arcade`, `puzzle`), 85% of draws remain locked inside that category, while 5-game `racing` rapidly exhausts its cluster.
- **Compliance Note (`GEMINI.md` Rule 5):** Verified `startAutoHideTimer()` (`L268-269`) calls `this.dismiss()` (never `this.navigate()`) and `bindEvents()` (`L359-364`) auto-dismisses on `NEXORA_CANVAS_INTERACTION` / `NEXORA_USER_INPUT`. **Zero retention-killer auto-redirects.**

---

### `DEF-40-06` [P1] Lost Filter/Pagination State on Back-Navigation & Cold-Start `PLAY OFFLINE` False Empty
- **Files & Lines:**
  - `portal/pages/Home.js:587-637` (category pill click handler)
  - `portal/pages/Tag.js:18, 152-173` (`visibleCount`, `_loadMore()`)
  - `portal/pages/Category.js:17, 130-150`
  - `portal/pages/Favorites.js:15, 139-162`
  - `portal/pages/Home.js:603-621` (`PLAY OFFLINE` pill filter) & `portal/utils/prefetcher.js:81-87`
- **Root Cause:**
  1. `Home.js` stores `visibleCount` in `window.history.state`, but its in-place category pill click handler (`587-637`) does **not** save the active filter (`cat`) in `history.state`. Navigating from Home (`ACTION` -> `13` games) into a game and pressing Back resets Home to `ALL GAMES` (`24` games).
  2. `Tag.js:18`, `Category.js:17`, and `Favorites.js:15` hardcode `this.visibleCount = 24` without reading/writing `history.state.visibleCount`. On `/tag/arcade` (`34` titles), expanding `LOAD MORE GAMES` (`24 -> 34`), opening a game, and pressing Back resets `/tag/arcade` to `24` cards, breaking `router.js`'s scroll restoration for cards 25–34.
  3. `Home.js:604-607` filters `PLAY OFFLINE` exclusively via `localStorage.nexora_cached_* || localStorage.nexora_offline_*`, while `Prefetcher.processQueue()` (`prefetcher.js:81-87`) caches viewport cards into CacheStorage without writing `nexora_cached_*`. On cold load before the 5s idle `syncAllGames` completes, `PLAY OFFLINE` reports `0` games (`Syncing Offline Vault...`).
- **Compliance Note:** `TAGS_METADATA` (`15` keys) matches all `15` distinct tags across all `50` games (`0` dead tags, `0` unindexed tags). `Home` (`#shelf-favorites` hidden, `🔥 TRENDING TOP PICKS` fallback) and `FavoritesView` (`No Favorites Yet`) comply with Rule 10.

---

## 5. Remediation Blueprint (Stage B Plan)

1. **`portal/utils/fuzzySearch.js` (`DEF-40-01`, `DEF-40-02`, `DEF-40-03`)**:
   - **Tighten typo tolerance & prevent `"tetris"->"tennis"` / `"ping"->"typing"`**:
     - Restrict Step 6 Levenshtein to `q.length >= 4` (`maxDist = 1` for len `4–6`, `2` only for `>= 7`) and require matching first character (`q[0] === w[0]`) OR transposition check so `"tetris"` does not match `"tennis"` (`t-e-t` vs `t-e-n`, 2 non-adjacent substitutions), and down-weight typo matches when `id` + `title` both match the same token (avoid double-counting `title` + `id` on a noisy edit).
     - Enforce **word-start boundary** on `isShortField === false` (descriptions) even when `q.length > 3` (`!isShortField` should never match mid-word `"sweeping"` for `"ping"`), and prefer word-boundary over mid-word substring in `id` (`"glitch typing"` vs `"ping"` -> penalize non-boundary substring below synonym/tag matches).
   - **Clean `QUERY_SYNONYMS` & add typo-tolerant + localized synonym lookup**:
     - Remove `'arcade'` from `'snake'` (use `['slither', 'viper', 'worm']`) and `'action'` from `'shoot'` (use `['shooter', 'blaster', 'swarm', 'vortex']`).
     - Add missing discovery synonyms: `'multiplayer': ['2-player', 'coop', 'versus']`, `'2p': ['2-player', 'multiplayer']`, `'two': ['2-player']`, `'two player': ['2-player']`, `'coop': ['2-player', 'dual-circuit']`, `'flappy': ['quantum-flapper', 'flutter', 'bird']`, `'tetris': ['blocks', 'retro-blocks', 'word-block']`.
     - Run typo check (`fastLevenshtein <= 1`) over `Object.keys(QUERY_SYNONYMS)` when `synonyms.length === 0` so `"flapy"` -> `'flappy'` -> `quantum-flapper`, `"puzle"` -> `'puzzle'`.
     - Add localized category/genre alias map (`es`, `pt-br`, `de`, `fr`, `tr`, `ar`, `ja` — e.g. `'أركيد' -> 'arcade'`, `'ألغاز' -> 'puzzle'`, `'سباق' -> 'racing'`, `'أكشن' -> 'action'`, `'carreras' -> 'racing'`, `'パズル' -> 'puzzle'`, `'لعبة' -> 'arcade'`, etc.) and `'offline'` filter integration (querying cached/SW-ready titles when `'offline'` is searched, or matching all offline-capable catalog titles with offline status).
   - **Empty-query fallback**: When `q === ''`, sort by `RecommendationEngine.sortGamesByAffinity` / rating instead of raw DB index.

2. **`portal/pages/Search.js` & `portal/components/GameCard.js` (`DEF-40-03`)**:
   - Pass `highlightedTitle` (or range matches) from `fuzzySearch` into `renderGameCard(r.game, { highlightedTitle: r.highlightedTitle, highlight: this.query, staggerIndex: i })` and honor `options.highlightedTitle` in `GameCard.js` (while keeping XSS-safe `escapeHtml` inside `highlightRanges`).
   - Synchronize empty/whitespace query handling cleanly across `Header.js`, `CommandPalette.js`, and `Search.js`.

3. **`portal/utils/recommendationEngine.js`, `portal/components/NextGameDrawer.js`, `portal/pages/GamePlayer.js` (`DEF-40-04`, `DEF-40-05`)**:
   - **Fix `getScoredRelatedGames()`**:
     - Remove dead constant `difficulty` term (or replace only when `difficulty` exists) and reallocate that `0.20` weight toward **catalog balance / anti-hub damping** (`1 / sqrt(tagPopularity)` / IDF + cross-genre bridge bonus `+0.10` for shared non-genre mechanic tags like `physics`, `strategy`, `runner`, `2-player` across different categories).
     - Add **MMR (Maximal Marginal Relevance) diversity re-ranking** when picking top `limit` candidates: cap same-category items in Top-4 at `2` (or `3` in Top-6) and penalize over-represented global hubs (`neon-snake`, `singularity-io`) unless direct rare-tag match exists, eliminating all **Top-4 / Top-6 cold-start orphans** (`in-degree >= 1` for all 50 games!) and reducing Top-4 same-category echo chamber from `84%` to `~50–65%`.
   - **De-duplicate `GamePlayer.js` Quick Play vs Related**: Fetch `const recPool = RecommendationEngine.getRelatedGames(this.game, GAMES_DATABASE, 10)` once (also fixing `DEF-39-07` duplicate call!): put `recPool.slice(0, 4)` in Quick Play and `recPool.slice(4, 10)` (cross-genre / extended discoveries) in `More Games Like This`, giving **10 distinct recommendations** instead of 4 duplicated + 2 new!
   - **Fix `NextGameDrawer.js` LRU history**: Replace `if (!arr.includes(id)) arr.push(id)` with true LRU move-to-end (`arr = arr.filter(x => x !== id); arr.push(id);`), and pull top `24` scored candidates so `recentWindow` exclusions keep diverse options.

4. **`portal/pages/Home.js`, `portal/pages/Tag.js`, `portal/pages/Category.js`, `portal/pages/Favorites.js`, `portal/utils/prefetcher.js` (`DEF-40-06`)**:
   - Persist Home's active filter pill (`activeCategory`) in `window.history.state` and restore it on `popstate` / mount.
   - Persist `visibleCount` in `window.history.state` in `Tag.js`, `Category.js`, and `Favorites.js` (matching `Home.js`).
   - In `Prefetcher.processQueue()`, record `localStorage.setItem('nexora_cached_' + gameId, 'true')` upon successful fetch (when `res.ok`), and in `Home.js` `offline` pill check `caches` / `nexora_vault_synced_at` fallback so `PLAY OFFLINE` reflects already-cached titles immediately.

5. **Verification Suite (`tests/test-domain40-discovery-search.js`)**:
   - Real Node + Playwright verification against `fuzzySearch.js`, `recommendationEngine.js`, `NextGameDrawer.js`, `Home.js`, `Tag.js`, `Search.js`, and `GamePlayer.js` asserting:
     - `"tetris"` ranks `Master Blocks` / `Cipher Blocks` above `Cyber Court Tennis` (zero tennis false positive); `"ping"` excludes `"sweeping"` and ranks `Void Ping` + `Cyber Court Tennis` above `Type Defense`; `"snake"` <= 5 relevant games; `"flapy"`, `"multiplayer"`, `"two player"`, `"offline"`, `"أركيد"`, `"carreras"`, `"パズル"` all return `>= 1` relevant hit.
     - `/search?q=puzle` renders `<mark>` highlights cleanly.
     - Top-4 / Top-6 cold-start recommendation graph has **`0` orphan games (`in-degree >= 1` for all 50 games)**, Quick Play & Related Games are disjoint (`0` duplicates), and `NextGameDrawer` maintains LRU `sessionPlayed` + zero auto-redirect.
     - Home filter pill and `/tag/arcade` expanded `visibleCount` survive game visit + `page.goBack()`.


---

## Remediation & Verification Log (Stage B)

### Modified / Created Files (Strictly Within Exclusive Ownership)
1. **`portal/utils/fuzzySearch.js` (`DEF-40-01`, `DEF-40-02`, `DEF-40-03`)**:
   - Upgraded `fastLevenshtein()` to Optimal String Alignment (adjacent transpositions = `1` edit) and tightened Step 6 typo distance to `maxAllowedDist = q.length >= 7 ? 2 : 1` so `"tetris"` no longer matches `"tennis"` (`synthwave-tennis`).
   - Restricted Step 4 mid-word substring matching to `isShortField` only at reduced weight (`20 * fieldWeight`), preventing mid-word description matches (`"sweeping"` for `"ping"`) and ranking `Void Ping` (`void-ping`) + `Cyber Court Tennis` (`synthwave-tennis`) ahead of `Type Defense` (`glitch-typing`).
   - Cleaned `QUERY_SYNONYMS` (removed overly broad `'arcade'` from `'snake'` and `'action'` from `'shoot'`), added `'multiplayer'`, `'2p'`, `'two player'`, `'2 player'`, `'coop'`, `'co-op'`, `'flappy'`, localized genre/query aliases (`ar`, `es`, `pt-br`, `de`, `fr`, `tr`, `ja`), `OFFLINE_INTENT_QUERIES` (`'offline'`, `'offline-vault'`, `'cached'`, localized offline queries), and `resolveSynonymsWithTypo()` (`fastLevenshtein <= 1` over synonym keys for `"flapy"` -> `'flappy'`, plus multi-word synonym fallback).
   - Sorted empty/whitespace queries by `rating` descending instead of raw DB index.
2. **`portal/utils/recommendationEngine.js` (`DEF-40-04`)**:
   - Replaced dead constant `difficulty` scoring with `_computeTagFreqAndIdf()`, `_scoreCandidateList()`, cross-category mechanic bridges (`2-player`, `physics`, `runner`, `strategy`, `shooter`, `rhythm`, `merge`, `word`, `sports`, `board`), forward-arc asymmetry + single-step ring anchor (`forwardDist === 1`), mutual Top-1 2-cycle breaking, and MMR category capping (`maxSameCat = Math.max(2, Math.ceil(limit * 0.5))`).
   - Updated `sortGamesByAffinity()` to rank by `rating` descending within categories and interleave cleanly on cold start.
3. **`portal/components/NextGameDrawer.js` (`DEF-40-05`)**:
   - Added `_pushSessionLru()` so `selectNextGame()` and `navigate()` maintain true-LRU `nexora_session_played_games` ordering, expanded candidate pool from `16` to `24` (`20%` epsilon-greedy), and preserved Rule 5 (`dismiss()` on 8s expiry, zero auto-redirects).
4. **`portal/pages/Search.js` & `portal/components/CommandPalette.js` (`DEF-40-03`)**:
   - `SearchView` (`_renderResultCards()`) now injects `fuzzySearch`'s sanitized `highlightedTitle` (`<mark class="fuzzy-match">`) in both `render()` and `updateSearch()`, and sorts empty queries by rating.
   - `CommandPalette.filterGames()` filters by active category cleanly and inherits rating-sorted empty queries.
5. **`portal/utils/prefetcher.js`, `portal/pages/Home.js`, `portal/pages/Tag.js`, `portal/pages/Category.js`, `portal/pages/Favorites.js` (`DEF-40-06`)**:
   - `Prefetcher.processQueue()` records `nexora_cached_<id>` when `res.ok`.
   - `HomeView` persists and restores active category filter pills via `window.history.state` + `sessionStorage` on `isPopState`, and enhances `PLAY OFFLINE` with `Prefetcher.prefetchedUrls`, `nexora_vault_synced_at`, and real `CacheStorage` (`caches.match`) probing.
   - `TagView`, `CategoryView`, and `FavoritesView` persist and restore expanded `visibleCount` via `window.history.state` + `sessionStorage`.
6. **`tests/test-domain40-discovery-search.js`**:
   - Created real 4-suite Node + live Playwright Chromium (`127.0.0.1:0`) verification suite covering search false-positive elimination, typos/2P/offline/i18n queries, 50-game graph `0` Top-1 2-cycles & `0` Top-4/Top-6 orphans (`neon-snake <= 6`), LRU `NextGameDrawer`, and Back-navigation state retention.

### Observed Verification Results (All Exit `0` After Final Edits)
- `node --check` on all 11 edited/created JS files: exit `0`
- `node scripts/test-fuzzy-search.js`: passed cleanly (`"car"` `7`, `"space shooter"` `2`, 3-letter false recall `0%–16%`, typos `"cybr"` / `"tetrs"` / `"drfit"` recovered)
- `node tests/test-domain40-discovery-search.js`: **`4 / 4` checks passed** (`🎉 DOMAIN 40 DISCOVERY & SEARCH SUITE PASSED (4 / 4 checks)`)
- `node scripts/test-codebase.js`: **`1117 / 1117` checks passed (`0` failures)**
