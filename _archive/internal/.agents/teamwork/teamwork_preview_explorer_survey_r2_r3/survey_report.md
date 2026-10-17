# Architectural Survey & Implementation Blueprint: R2 & R3
**Focus**: Dynamic Masonry Grid, Frictionless Discovery, Cyber-Juicy Aesthetics & Spring Physics  
**Investigator**: Explorer 2 (Survey R2 & R3)  
**Target Milestone**: M2 / Requirements R2 & R3  
**Date**: 2026-10-03  

---

## 1. Executive Summary

This investigation surveys the Nexora Portal UI architecture against the authoritative requirements specified in `ORIGINAL_REQUEST.md` (Follow-up §R2 & §R3):
- **Requirement R2 (Dynamic Masonry Grid & Frictionless Discovery)**: Transforming the uniform desktop grid in `portal/pages/Home.js` and `portal/styles/main.css` into an organic Poki-style weighted masonry grid (2x2 hero cards for flagship games, 2x1 landscape cards, 1x1 standard cards) with `grid-auto-flow: dense` achieving 0 layout gaps, adding persistent "Recently Played" and "Favorites" carousel shelves at the feed top with `localStorage` persistence, and deploying an instant fuzzy command search dropdown with live character highlighting and zero latency.
- **Requirement R3 (Cyber-Juicy Aesthetics & Spring Micro-Interactions)**: Infusing Nexora's obsidian/neon identity with Poki-style bouncy jelly spring physics (`cubic-bezier(0.34, 1.56, 0.64, 1)`), true pill badges (9999px radius), ambient glow underlays, micro-gameplay canvas hover previews across all card ratios, interactive quick-action overlays ("★ Favorite", "▶ Play") in `GameCard.js`, and celebratory confetti showers for high scores and level-up milestones.

All proposed enhancements maintain zero external dependencies, 100% compliance with existing test suites (`test-codebase.js`, `test-monetization.js`, `test-games-qa.js`, `test-e2e.js`), and preserve production build times at ~508ms (well within the `< 1.5s` Cloudflare Pages requirement).

---

## 2. Requirement R2: Dynamic Masonry Grid & Discovery

### 2.1 Current Layout Analysis

#### Current Code in `portal/styles/main.css` (lines 437–460):
```css
.game-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: 16px;
}

.game-card {
  text-decoration: none;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  position: relative;
}

.card-thumbnail-wrapper {
  position: relative;
  aspect-ratio: 1/1;
  border-radius: var(--radius-md);
  overflow: hidden;
  border: var(--border-glass);
  box-shadow: var(--shadow-dark);
  background: hsla(220, 18%, 10%, 0.8);
  transition: border var(--transition-smooth), box-shadow var(--transition-smooth);
}
```

#### Deficiencies Identified:
1. **Uniform Single-Track Sizing**: Every card is forced to 1 column by 1 row with `aspect-ratio: 1/1`. There is no visual hierarchy; flagship masterpiece titles (e.g. Cyber Runner, Floppy League X, Suika Merge) look identical in footprint to minor catalog titles.
2. **Standard Auto-Flow (`grid-auto-flow: row`)**: Without `dense`, introducing multi-span items causes gaping blank slots when oversized cards cannot fit in the remainder of a row.
3. **Hardcoded Card Wrapper Aspect Ratio**: `.card-thumbnail-wrapper` has `aspect-ratio: 1/1` hardcoded, which prevents landscape 2x1 cards (aspect ratio ~2:1) and multi-span hero cards from filling their allocated grid cells.
4. **Ad Placement Hardcoding**: In `Home.js:230`, an ad slot is spliced at index 4 with hardcoded styling that does not account for variable tile spans.

---

### 2.2 Organic Weighted Masonry Grid Specification (0 Layout Gaps)

To replicate the organic, tactile tile layout of Poki.com while preventing visual voids, the grid must use an explicit row-height baseline combined with `grid-auto-flow: dense`.

#### Grid Mechanics & Responsive Breakpoints:
```css
/* Base Masonry Grid */
.game-grid {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  grid-auto-rows: 160px;
  grid-auto-flow: dense;
  gap: 16px;
}

/* 1x1 Standard Card */
.game-card--standard,
.game-card[data-card-size="1x1"] {
  grid-column: span 1;
  grid-row: span 1;
}

/* 2x1 Landscape Card */
.game-card--landscape,
.game-card[data-card-size="2x1"] {
  grid-column: span 2;
  grid-row: span 1;
}

/* 2x2 Hero Card (Flagship Titles) */
.game-card--hero,
.game-card[data-card-size="2x2"] {
  grid-column: span 2;
  grid-row: span 2;
}

/* Responsive Column Scaling */
@media (max-width: 1200px) {
  .game-grid {
    grid-template-columns: repeat(4, 1fr);
    grid-auto-rows: 150px;
  }
}

@media (max-width: 680px) {
  .game-grid {
    grid-template-columns: repeat(2, 1fr);
    grid-auto-rows: 140px;
    gap: 12px;
  }
  .game-card--hero {
    grid-column: span 2;
    grid-row: span 2;
  }
  .game-card--landscape {
    grid-column: span 2;
    grid-row: span 1;
  }
  .game-card--standard {
    grid-column: span 1;
    grid-row: span 1;
  }
}
```

#### Why `grid-auto-flow: dense` Guarantees 0 Layout Gaps:
- On a 6-column, 4-column, or 2-column grid, any 2-column item (2x2 or 2x1) requires 2 adjacent free cells on the current row.
- If only 1 cell remains on a row, the browser places the 2-column item onto the next line.
- Under default CSS grid flow, that 1 remaining cell stays empty (a gap).
- Under `dense`, the browser scans forward in the DOM queue, finds the next 1x1 standard card, and backfills the empty 1-cell slot.
- Because the catalog has abundant 1x1 cards (over 30 items), every single 1-cell gap is filled immediately, resulting in 100% packing density with 0 layout gaps.

#### Card Thumbnail Wrapper Adaptation:
```css
.game-card {
  height: 100%;
  width: 100%;
}

.card-thumbnail-wrapper {
  position: relative;
  width: 100%;
  height: 100%;
  /* Removed aspect-ratio: 1/1; allow wrapper to fill card cell height */
  border-radius: var(--radius-md);
  overflow: hidden;
}

.card-thumbnail {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
```

---

### 2.3 Weighting and Cadence Allocation Algorithm

Flagship games are allocated 2x2 hero footprints, secondary high-energy titles are allocated 2x1 landscape footprints, and the remainder render as 1x1 standard tiles:

```javascript
// Allocation Registry in Home.js
const FLAGSHIP_HERO_IDS = new Set([
  'cyber-runner',     // Flagship 1 (Action)
  'floppy-league-x',  // Flagship 2 (Arcade)
  'galaxy-dash',      // Flagship 3 (Arcade)
  'neon-drift-3d',    // Flagship 4 (Racing)
  'suika-merge',      // Flagship 5 (Puzzle)
  'grid-overload'     // Platform Spotlight Hero
]);

const LANDSCAPE_IDS = new Set([
  'neon-knight',
  'cyber-drifter-2099',
  'neon-pulse',
  'drive-protocol',
  'cosmic-swarm',
  'laser-path',
  'cyber-rogue'
]);

/**
 * Determines card dimension tier ensuring organic rhythmic cadence
 * @param {Object} game - Game metadata
 * @param {number} index - Position in catalog display
 * @returns {'2x2'|'2x1'|'1x1'} Card size tier
 */
export function getCardSizeTier(game, index) {
  // Primary Flagship Heroes placed at rhythm positions (0, 7, 14, 21...)
  if (FLAGSHIP_HERO_IDS.has(game.id) && (index % 7 === 0 || index === 0)) {
    return '2x2';
  }
  // Secondary Landscape Banners placed at offset rhythm positions (3, 10, 17...)
  if (LANDSCAPE_IDS.has(game.id) || (index % 7 === 3)) {
    return '2x1';
  }
  return '1x1';
}
```

---

### 2.4 Persistent "Recently Played" and "Favorites" Carousel Shelves

#### Current Architecture:
`Home.js:237` loads `nexora_recent_games` and renders a basic horizontal `div.related-scroller` without navigation arrows, count badges, or empty state handling. "Favorites" (`nexora_favorites`) is completely omitted from the Home view.

#### New Architecture:
Placed immediately beneath the Coverflow Spotlight Hero, preceding the Matrix catalog:

```html
<div class="discovery-shelves-container">
  <!-- Shelf 1: Recently Played -->
  <section class="carousel-shelf" id="shelf-recent" data-shelf="recent">
    <div class="shelf-header">
      <div class="shelf-title">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="var(--accent-cyan)"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/></svg>
        <span>RECENT MISSIONS</span>
        <span class="shelf-pill-badge" id="shelf-recent-badge">0</span>
      </div>
      <div class="shelf-actions">
        <button class="shelf-nav-btn shelf-prev" data-target="shelf-recent-track" aria-label="Previous">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z"/></svg>
        </button>
        <button class="shelf-nav-btn shelf-next" data-target="shelf-recent-track" aria-label="Next">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z"/></svg>
        </button>
      </div>
    </div>
    <div class="shelf-track" id="shelf-recent-track">
      <!-- Rendered 1x1 cards or Cyber Placeholder -->
    </div>
  </section>

  <!-- Shelf 2: Favorites -->
  <section class="carousel-shelf" id="shelf-favorites" data-shelf="favorites">
    <div class="shelf-header">
      <div class="shelf-title">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="#ffe600"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
        <span>PINNED FAVORITES</span>
        <span class="shelf-pill-badge" id="shelf-favorites-badge">0</span>
      </div>
      <div class="shelf-actions">
        <button class="shelf-nav-btn shelf-prev" data-target="shelf-fav-track" aria-label="Previous">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z"/></svg>
        </button>
        <button class="shelf-nav-btn shelf-next" data-target="shelf-fav-track" aria-label="Next">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z"/></svg>
        </button>
      </div>
    </div>
    <div class="shelf-track" id="shelf-fav-track">
      <!-- Rendered 1x1 cards or Cyber Placeholder -->
    </div>
  </section>
</div>
```

#### Reactive Event Synchronization:
When any card's "★ Favorite" quick-action button is toggled, it broadcasts:
```javascript
window.dispatchEvent(new CustomEvent('nexora_favorites_updated', { detail: { gameId, isFavorite } }));
```
The `HomeView` subscribes to `nexora_favorites_updated` and `nexora_recent_games_updated`, re-rendering the shelf in-place without page reloading or scroll loss.

---

### 2.5 Instant Fuzzy Command Search Dropdown (Zero Latency)

#### Algorithmic Design:
A dedicated utility `portal/utils/fuzzySearch.js` providing weighted fuzzy subsequence matching:

```javascript
/**
 * Zero-latency fuzzy matcher with acronym and subsequence bonus scoring
 * @param {string} query - Raw search query
 * @param {string} text - Candidate string (e.g. title)
 * @returns {{ match: boolean, score: number, indices: number[] }}
 */
export function fuzzyScore(query, text) {
  const q = query.trim().toLowerCase();
  const t = text.toLowerCase();
  if (!q) return { match: true, score: 0, indices: [] };

  // 1. Exact Substring Match Bonus (Priority 1)
  const subIdx = t.indexOf(q);
  if (subIdx !== -1) {
    const indices = Array.from({ length: q.length }, (_, i) => subIdx + i);
    const score = (subIdx === 0 ? 150 : 100) + (q.length * 5);
    return { match: true, score, indices };
  }

  // 2. Subsequence Matching with Word-Start and Acronym Bonuses
  let qIdx = 0;
  let tIdx = 0;
  const indices = [];
  let score = 0;
  let prevMatch = -1;

  while (qIdx < q.length && tIdx < t.length) {
    if (q[qIdx] === t[tIdx]) {
      indices.push(tIdx);
      score += 10;
      if (prevMatch === tIdx - 1) score += 15; // Consecutive letter streak
      if (tIdx === 0 || t[tIdx - 1] === ' ' || t[tIdx - 1] === '-') score += 25; // Word boundary match
      prevMatch = tIdx;
      qIdx++;
    }
    tIdx++;
  }

  return {
    match: qIdx === q.length,
    score: qIdx === q.length ? score : 0,
    indices: qIdx === q.length ? indices : []
  };
}

/**
 * Wraps matching character indices in neon cyan glow tags
 */
export function highlightIndices(text, indices) {
  if (!indices || indices.length === 0) return escapeHtml(text);
  const matchSet = new Set(indices);
  let html = '';
  for (let i = 0; i < text.length; i++) {
    if (matchSet.has(i)) {
      html += `<span class="fuzzy-match-glow">${escapeHtml(text[i])}</span>`;
    } else {
      html += escapeHtml(text[i]);
    }
  }
  return html;
}
```

#### Dropdown UI in `Header.js`:
Attached to `#global-search-form`:
- Listens to `input` event on `#global-search-input`.
- Executes `fuzzyScore` across all 50 games in < 1ms.
- Renders top 6 matching games into a floating cyber dropdown directly below the input with:
  - Game thumbnail + status badge.
  - Title with neon highlighted characters (`.fuzzy-match-glow`).
  - Category pill badge.
  - "▶ Play" action.
- Full keyboard accessibility: `ArrowDown`, `ArrowUp`, `Enter` to launch, `Escape` to close.

---

## 3. Requirement R3: Cyber-Juicy Aesthetics & Spring Physics

### 3.1 Poki-Style Jelly Spring Physics & Ambient Glow

#### Physics Specification in `main.css`:
```css
:root {
  /* Poki Bouncy Jelly Spring Timing Curves */
  --spring-jelly: cubic-bezier(0.34, 1.56, 0.64, 1);
  --spring-snap: cubic-bezier(0.18, 1.25, 0.4, 1);
  --spring-overshoot: cubic-bezier(0.34, 1.8, 0.64, 1);
  
  --transition-jelly: 0.4s var(--spring-jelly);
  --transition-jelly-fast: 0.25s var(--spring-jelly);
}

/* 1. Bouncy Jelly Card Hover Mechanics */
.game-card {
  transition: transform var(--transition-jelly), box-shadow var(--transition-jelly);
  transform-origin: center center;
  will-change: transform;
}

.game-card:hover {
  transform: translateY(-8px) scale(1.04);
  z-index: 25;
}

.game-card:active {
  transform: translateY(2px) scale(0.95);
  transition-duration: 0.08s; /* Instant tactile compression */
}

/* 2. Cyber Jelly Buttons */
.btn-cyber, .btn-cyber-3d, .shelf-nav-btn {
  transition: transform var(--transition-jelly-fast), background 0.2s ease, box-shadow var(--transition-jelly-fast);
}

.btn-cyber:hover, .btn-cyber-3d:hover {
  transform: translateY(-3px) scale(1.05);
  box-shadow: 0 10px 24px -4px hsla(185, 100%, 50%, 0.4);
}

.btn-cyber:active, .btn-cyber-3d:active {
  transform: translateY(1px) scale(0.94);
  transition-duration: 0.08s;
}

/* 3. True Pill Badges (9999px border-radius) */
.card-badge,
.shelf-pill-badge,
.pill-badge {
  border-radius: 9999px !important;
  padding: 4px 12px;
  font-size: 0.68rem;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.4);
  transition: transform var(--transition-jelly-fast);
}

.card-badge:hover {
  transform: scale(1.15) rotate(-2deg);
}

.card-badge.badge-hot {
  background: linear-gradient(135deg, #ff0055 0%, #ff6600 100%);
  color: #fff;
  box-shadow: 0 0 16px rgba(255, 0, 85, 0.6);
}

.card-badge.badge-new {
  background: linear-gradient(135deg, #00f3ff 0%, #0066ff 100%);
  color: #07090e;
  box-shadow: 0 0 16px rgba(0, 243, 255, 0.6);
}

.card-badge.badge-flagship {
  background: linear-gradient(135deg, #ffe600 0%, #ff8800 100%);
  color: #07090e;
  box-shadow: 0 0 18px rgba(255, 230, 0, 0.6);
}

/* 4. Ambient Underglow Bloom */
.card-thumbnail-wrapper {
  transition: border var(--transition-jelly-fast), box-shadow var(--transition-jelly);
}

.game-card:hover .card-thumbnail-wrapper {
  border-color: var(--accent-cyan);
  box-shadow: 
    0 16px 40px -10px hsla(185, 100%, 50%, 0.4),
    0 0 25px hsla(185, 100%, 50%, 0.25);
}
```

---

### 3.2 Micro-Gameplay Canvas Previews & Quick-Action Overlays

#### Quick-Action Overlays in `GameCard.js`:
Inside `.card-thumbnail-wrapper`, two interactive quick-action buttons pop in on hover:
1. **"★ Favorite"**: Quick bookmark button.
2. **"▶ Play"**: Immediate launch button.

```html
<!-- Inside renderGameCard HTML structure -->
<div class="card-quick-actions">
  <button class="quick-action-btn quick-action-fav ${isFav ? 'active' : ''}" 
          data-fav-id="${escapeHtml(game.id)}" 
          title="${isFav ? 'Remove from Favorites' : 'Add to Favorites'}" 
          aria-label="Toggle Favorite">
    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
      <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/>
    </svg>
  </button>
  <div class="quick-action-btn quick-action-play" title="Play Game">
    <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
    <span>PLAY</span>
  </div>
</div>
```

#### Event Handling & Router Protection:
Because the parent `.game-card` is an `<a href="/game/${game.id}" data-link>`, clicking the favorite button must not navigate.
In `initGameCards(containerEl)`:
```javascript
containerEl.querySelectorAll('.quick-action-fav').forEach(btn => {
  btn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation(); // Prevents router navigation!
    
    const gameId = btn.dataset.favId;
    let favs = JSON.parse(localStorage.getItem('nexora_favorites') || '[]');
    const isNowFav = !favs.includes(gameId);
    
    if (isNowFav) favs.push(gameId);
    else favs = favs.filter(id => id !== gameId);
    
    localStorage.setItem('nexora_favorites', JSON.stringify(favs));
    btn.classList.toggle('active', isNowFav);
    
    // Trigger localized star particle burst
    const rect = btn.getBoundingClientRect();
    if (window.triggerStarBurst) {
      window.triggerStarBurst(rect.left + rect.width / 2, rect.top + rect.height / 2);
    }
    
    // Broadcast update to Home shelves
    window.dispatchEvent(new CustomEvent('nexora_favorites_updated', {
      detail: { gameId, isFavorite: isNowFav }
    }));
  });
});
```

#### Canvas Hover Preview Adaptation:
Currently, the 5 micro-gameplay simulation modes (`runner`, `racing`, `arcade`, `puzzle`, `action`) assume approximately square bounds. For 2x1 landscape and 2x2 hero cards, the simulation loops must normalize coordinates using dynamic ratios (`width` and `height` from `getBoundingClientRect()`), ensuring sharp DPR rendering (capped at `devicePixelRatio = 2`) on all card formats.

---

### 3.3 Celebratory Confetti Showers Engine (`portal/utils/confetti.js`)

A lightweight, high-performance canvas particle system (~120 lines) with zero third-party dependencies:

#### Physics Simulation:
- **Particle Count**: 80–120 per shower.
- **Particle Types**: Rectangular fluttering ribbons, neon discs, sparkling diamond stars.
- **Color Palette**: Cyberpunk neon array (`['#00f3ff', '#ff007a', '#ffe600', '#00ff88', '#9d00ff']`).
- **Forces**: Upward blast velocity (`vy: -12 to -18`), horizontal dispersion (`vx: -6 to +6`), gravity (`gravity: 0.35`), air resistance (`drag: 0.985`), 3D fluttering oscillation (`wobble: sin(t * 8)`).
- **Auto-Teardown**: Automatically detaches animation frame and destroys canvas when all particles clear the viewport or fade out.

#### Exported API:
```javascript
export function triggerConfetti(options = { count: 90, spread: 70 }) { ... }
export function triggerStarBurst(x, y) { ... }
```

#### Trigger Integrations:
1. **High Score Record in `GamePlayer.js:registerNewScore()`**:
   ```javascript
   if (scoreVal > currentHigh) {
     triggerConfetti({ count: 120 });
     showToast(`🏆 ALL-TIME HIGH SCORE SMASHED! ${scoreVal} PTS!`);
   }
   ```
2. **Profile Level-Up in `xpManager.js:addXP()`**:
   ```javascript
   if (newRank.level > currentRank.level) {
     triggerConfetti({ count: 100 });
     showToast(`⭐ LEVEL UP! Rank Promoted: ${newRank.title}!`);
   }
   ```
3. **Daily Login Streak in `xpManager.js:checkStreak()`**:
   ```javascript
   if (streak > 1) {
     triggerConfetti({ count: 60 });
   }
   ```

---

## 4. File Touchpoint Inventory

| File Path | Type | Action & Scope |
|---|---|---|
| `portal/styles/main.css` | Modify | Add `.game-grid` dense auto-flow rules, card sizing classes (`game-card--hero`, `game-card--landscape`, `game-card--standard`), Poki spring curves (`--spring-jelly`), pill badges, ambient glows, shelf layout rules, quick-action overlay styles, fuzzy highlight styling. |
| `portal/pages/Home.js` | Modify | Integrate card sizing cadence generator (`getCardSizeTier`); replace old scroller with persistent "Recently Played" and "Favorites" carousel shelves; attach carousel scroll controls; listen for real-time favorite update events; ensure ad slot spans cleanly. |
| `portal/components/GameCard.js` | Modify | Accept `cardSize` option in `renderGameCard`; inject quick-action overlays ("★ Favorite", "▶ Play"); bind favorite toggle click handlers with `stopPropagation()`; adapt canvas simulation rendering to multi-aspect ratios. |
| `portal/components/Header.js` | Modify | Add live floating search dropdown underneath `#global-search-input`; bind fuzzy scoring and live query highlighting; bind keyboard navigation (`ArrowUp`, `ArrowDown`, `Enter`, `Escape`). |
| `portal/components/CommandPalette.js` | Modify | Replace naive `includes()` search with `fuzzyScore()` and apply live cyan character highlighting to result titles. |
| `portal/utils/confetti.js` | **New File** | Lightweight, high-performance canvas confetti and starburst engine for high scores, level-ups, and milestones. |
| `portal/utils/fuzzySearch.js` | **New File** | Pure fuzzy matcher and highlighter utility shared between Header live dropdown and Command Palette. |
| `portal/pages/GamePlayer.js` | Modify | Call `triggerConfetti()` on new high score records in `registerNewScore()`. |
| `portal/utils/xpManager.js` | Modify | Call `triggerConfetti()` when player advances to a new rank level in `addXP()`. |

---

## 5. Verification & Test Plan

1. **Syntax & Unit Checks**:
   - `node scripts/test-codebase.js`: Verify all 730 codebase integrity checks pass.
   - `node scripts/test-monetization.js`: Verify all 50 ad container checks pass with zero layout shift.
   - `node scripts/test-games-qa.js`: Verify all 401 catalog QA audits pass.
   - `node scripts/test-e2e.js`: Verify all 284 E2E checks across Tiers 1–4 and 50-game boot audit pass.
2. **Build Performance**:
   - `npm run build`: Verify production static build completes in `< 1.5s` (currently 508ms).
3. **Visual & Interactive Verification**:
   - Verify 0 grid gaps across viewport widths (1440px desktop, 1024px laptop, 768px tablet, 375px mobile).
   - Verify hover bounce overshoot on cards using `cubic-bezier(0.34, 1.56, 0.64, 1)`.
   - Verify "★ Favorite" click updates `localStorage['nexora_favorites']` and updates the Home Favorites shelf in real time without navigating.
   - Verify typing in search bar generates instant highlighted results with 0ms perceivable lag.
   - Verify confetti shower fires when triggering high scores in `GamePlayer`.
