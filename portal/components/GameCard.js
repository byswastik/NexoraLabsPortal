/**
 * Nexora Game Card Component
 * Shared, premium card renderer used across all portal pages.
 * Features holographic hover, 3D tilt effect, staggered entrance animations,
 * and a compact mobile horizontal variant.
 */

import { Prefetcher } from '../utils/prefetcher.js';
import { triggerStarBurst } from '../utils/confetti.js';

// ── Helper Utilities ──────────────────────────────────────────────────

/**
 * Escapes HTML entities to prevent XSS in user-supplied strings.
 * @param {string} str - Raw text to escape
 * @returns {string} Escaped HTML-safe string
 */
function escapeHtml(str) {
  if (!str) return '';
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

/**
 * Returns escaped text with a highlighted substring wrapped in an accent span.
 * @param {string} text - Raw text to render
 * @param {string} query - Substring to highlight
 * @returns {string} HTML string with highlighted match
 */
function highlightText(text, query) {
  if (!query) return escapeHtml(text);
  const escaped = escapeHtml(text);
  const escapedQuery = escapeHtml(query);
  const idx = escaped.toLowerCase().indexOf(escapedQuery.toLowerCase());
  if (idx === -1) return escaped;
  const before = escaped.slice(0, idx);
  const match = escaped.slice(idx, idx + escapedQuery.length);
  const after = escaped.slice(idx + escapedQuery.length);
  return `${before}<span style="color: var(--accent-cyan); text-shadow: var(--glow-cyan-sm);">${match}</span>${after}`;
}

// ── Render: Desktop Card ──────────────────────────────────────────────

/**
 * Renders a single game card HTML string for desktop grid layouts.
 * @param {Object} game - Game data object
 * @param {string} game.id - Unique game identifier
 * @param {string} game.title - Display title
 * @param {string} game.category - Game category label
 * @param {string} game.creator - Creator / studio name
 * @param {string} game.thumbnail - Thumbnail image URL
 * @param {string[]} [game.tags] - Tag labels (max 2 shown)
 * @param {string} [game.src] - Game source URL
 * @param {string} [game.description] - Short description
 * @param {Object} [options] - Rendering options
 * @param {string|null} [options.highlight] - Search query to highlight in title
 * @param {number} [options.staggerIndex] - Index for staggered entrance delay
 * @param {'1x1'|'2x1'|'2x2'} [options.cardSize='1x1'] - Masonry grid footprint
 * @returns {string} HTML string for the game card
 */
export function renderGameCard(game, options = {}) {
  const { highlight = null, staggerIndex = 0, cardSize = '1x1' } = options;
  const displayTitle = highlight ? highlightText(game.title, highlight) : escapeHtml(game.title);
  const tags = (game.tags || []).slice(0, 2);
  const tagsHtml = tags.map(t => `<span class="card-tag">${escapeHtml(t)}</span>`).join('');
  const delay = Math.min(staggerIndex * 60, 600); // Cap at 600ms
  const hash = (game.id || '').split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);

  // Check if currently favorited in localStorage
  let isFav = false;
  if (typeof localStorage !== 'undefined') {
    try {
      const favs = JSON.parse(localStorage.getItem('nexora_favorites') || '[]');
      isFav = Array.isArray(favs) && favs.includes(game.id);
    } catch (e) {
      isFav = false;
    }
  }

  // Category visual palette
  const categoryStyles = {
    action: { bg: 'rgba(239, 68, 68, 0.18)', color: '#f87171', border: 'rgba(239, 68, 68, 0.35)' },
    racing: { bg: 'rgba(245, 158, 11, 0.18)', color: '#fbbf24', border: 'rgba(245, 158, 11, 0.35)' },
    puzzle: { bg: 'rgba(59, 130, 246, 0.18)', color: '#60a5fa', border: 'rgba(59, 130, 246, 0.35)' },
    arcade: { bg: 'rgba(168, 85, 247, 0.18)', color: '#c084fc', border: 'rgba(168, 85, 247, 0.35)' }
  };
  const catTheme = categoryStyles[game.category] || { bg: 'rgba(0, 243, 255, 0.18)', color: '#00f3ff', border: 'rgba(0, 243, 255, 0.35)' };

  // Deterministic rating between 4.7 and 4.9
  const rating = (4.7 + (hash % 3) * 0.1).toFixed(1);

  // Deterministic badging
  let badgeHtml = '';
  if (cardSize === '2x2') {
    badgeHtml = `<div class="card-badge badge-flagship">FLAGSHIP</div>`;
  } else if (hash % 7 === 0) {
    badgeHtml = `<div class="card-badge badge-hot">HOT</div>`;
  } else if (hash % 11 === 0) {
    badgeHtml = `<div class="card-badge badge-new">NEW</div>`;
  }

  const sizeClass = `game-card--${cardSize}`;

  return `
    <a href="/game/${game.id}" class="game-card ${sizeClass} card-3d-container card-holographic card-stagger-enter" 
       data-link data-stagger-delay="${delay}" data-game-id="${escapeHtml(game.id)}" data-card-size="${cardSize}" data-category="${escapeHtml(game.category)}">
      <div class="card-thumbnail-wrapper card-glitch-hover">
        <div class="thumbnail-skeleton"></div>
        ${badgeHtml}
        
        <button class="quick-action-btn quick-action-fav ${isFav ? 'active' : ''}" 
                data-fav-id="${escapeHtml(game.id)}" 
                title="${isFav ? 'Remove from Favorites' : 'Add to Favorites'}" 
                aria-label="Toggle Favorite">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor">
            <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/>
          </svg>
        </button>

        <div class="card-media-box">
          <img class="card-thumbnail" 
               src="${escapeHtml(game.thumbnail)}" 
               alt="${escapeHtml(game.title)}" 
               loading="lazy"
               onload="this.classList.add('loaded'); const sk = this.parentElement.parentElement.querySelector('.thumbnail-skeleton'); if (sk) sk.style.display='none';">
          <canvas class="card-hover-canvas" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; pointer-events: none; opacity: 0; transition: opacity 0.3s ease; z-index: 5;"></canvas>
          
          <div class="card-center-play-cue" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
            <span>PLAY</span>
          </div>
        </div>

        <div class="card-info-slide">
          <div class="card-info-title" title="${escapeHtml(game.title)}">${displayTitle}</div>
          <div class="card-info-meta">
            <span class="card-genre-pill" style="background: ${catTheme.bg}; color: ${catTheme.color}; border: 1px solid ${catTheme.border};">
              ${escapeHtml(game.category).toUpperCase()}
            </span>
            <span class="card-rating-chip" title="Rating">
              <svg viewBox="0 0 24 24" width="11" height="11" fill="#fbbf24"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
              <span>${rating}</span>
            </span>
          </div>
        </div>
      </div>
    </a>
  `;
}

// ── Render: Mobile Card ───────────────────────────────────────────────

/**
 * Renders a compact horizontal card variant for mobile viewports.
 * @param {Object} game - Game data object (same shape as renderGameCard)
 * @returns {string} HTML string for the mobile game card
 */
export function renderGameCardMobile(game) {
  const hash = game.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const rating = (4.7 + (hash % 3) * 0.1).toFixed(1);
  return `
    <a href="/game/${game.id}" class="game-card-mobile" data-link>
      <img class="mobile-card-thumb" src="${escapeHtml(game.thumbnail)}" alt="${escapeHtml(game.title)}" loading="lazy">
      <div class="mobile-card-info">
        <div class="mobile-card-title">${escapeHtml(game.title)}</div>
        <div class="mobile-card-meta">
          <span class="mobile-card-category">${escapeHtml(game.category).toUpperCase()}</span>
          <span class="mobile-card-rating">★ ${rating}</span>
        </div>
      </div>
      <div class="mobile-card-play-btn" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
      </div>
    </a>
  `;
}

// ── Init: Stagger + 3D Tilt ──────────────────────────────────────────

/**
 * Attaches staggered entrance animations (IntersectionObserver) and
 * 3D perspective tilt effects to all game cards inside a container.
 * Tilt is only enabled on devices with a fine pointer (mouse / trackpad).
 * @param {HTMLElement} containerEl - DOM element wrapping the card grid
 */
export function initGameCards(containerEl) {
  if (!containerEl) return;

  // 1. Staggered entrance via IntersectionObserver
  const cards = containerEl.querySelectorAll('.card-stagger-enter');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const delay = parseInt(entry.target.dataset.staggerDelay || '0', 10);
          setTimeout(() => {
            entry.target.classList.add('visible');
          }, delay);
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

    cards.forEach(card => observer.observe(card));
  } else {
    // Fallback: show all cards immediately
    cards.forEach(card => card.classList.add('visible'));
  }

  // 2. Quick-Action Favorites Handler (Isolated from router navigation)
  containerEl.querySelectorAll('.quick-action-fav').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation(); // Critical: stops router navigation!

      const gameId = btn.dataset.favId;
      if (!gameId) return;

      let favs = [];
      try {
        favs = JSON.parse(localStorage.getItem('nexora_favorites') || '[]');
      } catch (err) {
        favs = [];
      }

      const isNowFav = !favs.includes(gameId);
      if (isNowFav) {
        favs.push(gameId);
      } else {
        favs = favs.filter(id => id !== gameId);
      }
      localStorage.setItem('nexora_favorites', JSON.stringify(favs));
      btn.classList.toggle('active', isNowFav);
      btn.title = isNowFav ? 'Remove from Favorites' : 'Add to Favorites';

      // Trigger localized starburst particle burst
      try {
        const rect = btn.getBoundingClientRect();
        triggerStarBurst(rect.left + rect.width / 2, rect.top + rect.height / 2);
      } catch (err) {
        // Fallback gracefully
      }

      // Broadcast update event for reactive components (like Home shelves)
      window.dispatchEvent(new CustomEvent('nexora_favorites_updated', {
        detail: { gameId, isFavorite: isNowFav }
      }));
    });
  });

  // Predictive Pre-fetching for zero-latency load
  Prefetcher.observe(cards);

  // 3. 3D tilt effect and Procedural Micro-Gameplay Hover Previews
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    cards.forEach(card => {
      const wrapper = card.querySelector('.card-thumbnail-wrapper');
      const canvas = card.querySelector('.card-hover-canvas');
      if (!wrapper || !canvas) return;

      const gameId = (card.dataset.gameId || '').toLowerCase();
      const category = (card.dataset.category || '').toLowerCase();

      // Determine micro-gameplay animation mode
      let mode = 'action';
      if (gameId === 'cyber-runner' || gameId.includes('runner') || gameId === 'stickman-rope') {
        mode = 'runner';
      } else if (category === 'racing' || gameId.includes('drift') || gameId.includes('racer') || gameId.includes('drive') || gameId.includes('moto')) {
        mode = 'racing';
      } else if (gameId === 'neon-drops' || gameId === 'suika-merge' || gameId === 'neon-fusion') {
        mode = 'suika';
      } else if (gameId === 'neon-chess' || gameId === 'grid-connect-4' || category === 'board') {
        mode = 'board';
      } else if (gameId === 'retro-blocks' || gameId === 'hex-merge' || gameId === 'hex-stack') {
        mode = 'blocks';
      } else if (gameId === 'water-sort' || gameId === 'laser-path' || gameId === 'hex-defense' || gameId === 'tower-defense-neon') {
        mode = 'logic';
      } else if (gameId === 'word-block' || gameId === 'glitch-typing') {
        mode = 'word';
      } else if (category === 'puzzle' || gameId.includes('puzzle') || gameId.includes('smash')) {
        mode = 'puzzle';
      } else if (category === 'arcade' || gameId === 'galaxy-dash' || gameId.includes('swarm') || gameId.includes('shooter') || gameId.includes('assault')) {
        mode = 'arcade';
      }

      let ctx = null;
      let animFrameId = null;
      let width = 0;
      let height = 0;
      let t = 0;

      // Ambient cursor particle system
      let ambientParticles = [];
      let mousePos = { x: 0, y: 0 };

      // Micro-gameplay state per card
      let state = {};

      function initAnimation() {
        ctx = canvas.getContext('2d', { alpha: true });
        const rect = wrapper.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        width = rect.width;
        height = rect.height;
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        ctx.resetTransform?.();
        ctx.scale(dpr, dpr);

        t = 0;
        ambientParticles = [];
        mousePos = { x: width / 2, y: height / 2 };

        // Initialize mode-specific simulation state
        if (mode === 'runner') {
          state = {
            groundOffset: 0,
            runPhase: 0,
            isJumping: false,
            jumpProgress: 0,
            obstacles: [
              { x: width + 30, size: 14, color: '#ff0055' },
              { x: width + 170, size: 12, color: '#ff7700' }
            ],
            sparks: []
          };
        } else if (mode === 'racing') {
          state = {
            roadOffset: 0,
            smokeParticles: [],
            skidMarks: []
          };
        } else if (mode === 'arcade') {
          state = {
            stars: Array.from({ length: 32 }, () => ({
              x: (Math.random() - 0.5) * width * 1.5,
              y: (Math.random() - 0.5) * height * 1.5,
              z: Math.random() * width + 20,
              size: Math.random() * 1.8 + 0.8
            })),
            lasers: [],
            targets: [
              { x: width * 0.35, y: height * 0.25, hp: 1, maxHp: 1, radius: 10, angle: 0 },
              { x: width * 0.65, y: height * 0.32, hp: 1, maxHp: 1, radius: 12, angle: 1 }
            ],
            explosions: [],
            fireTimer: 0
          };
        } else if (mode === 'suika') {
          state = {
            fruits: [
              { x: width * 0.32, y: height * 0.72, vy: 0, r: 12, color: '#ff0055', label: '🍒' },
              { x: width * 0.68, y: height * 0.72, vy: 0, r: 16, color: '#ffaa00', label: '🍋' },
              { x: width * 0.5, y: height * 0.62, vy: 0, r: 24, color: '#00ff88', label: '🍉' }
            ],
            dropperX: width * 0.5,
            dropperDir: 1,
            fallingFruit: { x: width * 0.5, y: 15, vy: 2, r: 14, color: '#ff3366', targetMerge: true },
            mergeRing: null,
            popParticles: []
          };
        } else if (mode === 'board') {
          state = {
            chips: [
              { col: 1, row: 4, color: '#00f3ff' },
              { col: 2, row: 4, color: '#ff0055' },
              { col: 3, row: 4, color: '#00f3ff' },
              { col: 3, row: 3, color: '#ff0055' }
            ],
            dropX: width * 0.5,
            dropY: 15,
            dropTargetY: height * 0.68,
            dropColor: '#00f3ff',
            dropTimer: 0
          };
        } else if (mode === 'blocks') {
          state = {
            blocks: [
              { x: width * 0.28, y: height * 0.75, color: '#00f3ff' },
              { x: width * 0.42, y: height * 0.75, color: '#ffe600' },
              { x: width * 0.56, y: height * 0.75, color: '#ff0055' },
              { x: width * 0.70, y: height * 0.75, color: '#00ff88' }
            ],
            dropY: 15,
            dropX: width * 0.5,
            flashTimer: 0
          };
        } else if (mode === 'logic') {
          state = {
            beamProgress: 0,
            reflectAngle: 0,
            pulseTimer: 0
          };
        } else if (mode === 'word') {
          state = {
            activeWord: ['N', 'E', 'O', 'N'],
            typedIdx: 0,
            keyTimer: 0
          };
        } else if (mode === 'puzzle') {
          state = {
            rotAngle: 0,
            nodes: [
              { x: width * 0.35, y: height * 0.45, active: true },
              { x: width * 0.65, y: height * 0.45, active: false },
              { x: width * 0.5, y: height * 0.65, active: true }
            ]
          };
        } else {
          // Action / Radar
          state = {
            radarAngle: 0,
            reticleAngle: 0,
            lockTargets: [
              { x: width * 0.3, y: height * 0.4, hp: 1, alpha: 1 },
              { x: width * 0.7, y: height * 0.35, hp: 1, alpha: 1 }
            ],
            blasts: []
          };
        }
      }

      function spawnAmbientParticle(x, y, count = 2) {
        for (let i = 0; i < count; i++) {
          ambientParticles.push({
            x: x + (Math.random() - 0.5) * 16,
            y: y + (Math.random() - 0.5) * 16,
            vx: (Math.random() - 0.5) * 2.5,
            vy: (Math.random() - 0.5) * 2.5 - 0.8,
            life: 1,
            decay: Math.random() * 0.03 + 0.02,
            size: Math.random() * 2.5 + 1.2,
            color: Math.random() > 0.5 ? '#00f3ff' : '#ff007a'
          });
        }
      }

      function drawRunnerMode() {
        t += 0.016;
        const groundY = height * 0.75;
        const runnerX = width * 0.28;

        // 1. Perspective speed grid lines
        state.groundOffset = (state.groundOffset + 3.8) % 24;
        ctx.strokeStyle = 'rgba(0, 243, 255, 0.22)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, groundY);
        ctx.lineTo(width, groundY);
        ctx.stroke();

        for (let x = -state.groundOffset; x < width + 24; x += 24) {
          ctx.beginPath();
          ctx.moveTo(x, groundY);
          ctx.lineTo(x - 20, height);
          ctx.strokeStyle = 'rgba(0, 243, 255, 0.12)';
          ctx.stroke();
        }

        // 2. Obstacles
        state.obstacles.forEach(obs => {
          obs.x -= 3.5;
          if (obs.x < -30) {
            obs.x = width + Math.random() * 120 + 40;
          }

          // Trigger auto-jump when obstacle approaches runner
          const dist = obs.x - runnerX;
          if (dist > 0 && dist < 55 && !state.isJumping) {
            state.isJumping = true;
            state.jumpProgress = 0;
          }

          // Draw neon hazard block
          ctx.fillStyle = obs.color;
          ctx.shadowBlur = 8;
          ctx.shadowColor = obs.color;
          ctx.fillRect(obs.x, groundY - obs.size, obs.size, obs.size);
          ctx.strokeStyle = '#fff';
          ctx.lineWidth = 1;
          ctx.strokeRect(obs.x, groundY - obs.size, obs.size, obs.size);
        });

        // 3. Jump mechanics
        let jumpY = 0;
        if (state.isJumping) {
          state.jumpProgress += 0.085;
          jumpY = Math.sin(state.jumpProgress) * 38;
          if (state.jumpProgress >= Math.PI) {
            state.isJumping = false;
            state.jumpProgress = 0;
            // Spawn landing sparks
            for (let i = 0; i < 6; i++) {
              state.sparks.push({
                x: runnerX, y: groundY,
                vx: (Math.random() - 0.5) * 4, vy: -Math.random() * 3,
                life: 1, decay: 0.06, color: '#00f3ff'
              });
            }
          }
        }

        // 4. Running character silhouette
        const curY = groundY - jumpY;
        state.runPhase = (state.runPhase + 0.28) % (Math.PI * 2);

        // Motion blur clone
        ctx.fillStyle = 'rgba(0, 243, 255, 0.18)';
        ctx.beginPath();
        ctx.arc(runnerX - 8, curY - 24, 4.5, 0, Math.PI * 2);
        ctx.fill();

        // Head with neon cyber visor
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#00f3ff';
        ctx.fillStyle = '#00f3ff';
        ctx.beginPath();
        ctx.arc(runnerX, curY - 24, 5, 0, Math.PI * 2);
        ctx.fill();

        // Visor
        ctx.fillStyle = '#ff007a';
        ctx.fillRect(runnerX + 2, curY - 25, 4, 2.5);

        // Torso
        ctx.strokeStyle = '#00f3ff';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(runnerX, curY - 19);
        ctx.lineTo(runnerX - 2, curY - 8);
        ctx.stroke();

        // Articulated legs
        const legSwing = Math.sin(state.runPhase) * (state.isJumping ? 0.3 : 1.1);
        ctx.lineWidth = 2;
        // Front leg
        ctx.beginPath();
        ctx.moveTo(runnerX - 2, curY - 8);
        ctx.lineTo(runnerX + legSwing * 10, curY - 2);
        ctx.lineTo(runnerX + legSwing * 14 + 3, curY);
        ctx.stroke();

        // Back leg
        ctx.beginPath();
        ctx.moveTo(runnerX - 2, curY - 8);
        ctx.lineTo(runnerX - legSwing * 10, curY - 2);
        ctx.lineTo(runnerX - legSwing * 14 - 3, curY);
        ctx.stroke();

        // Foot running sparks
        if (!state.isJumping && Math.random() < 0.4) {
          state.sparks.push({
            x: runnerX - 2, y: groundY,
            vx: -Math.random() * 3 - 1, vy: -Math.random() * 2,
            life: 1, decay: 0.08, color: '#ffe600'
          });
        }

        // Sparks update & draw
        for (let i = state.sparks.length - 1; i >= 0; i--) {
          const sp = state.sparks[i];
          sp.x += sp.vx;
          sp.y += sp.vy;
          sp.life -= sp.decay;
          if (sp.life <= 0) {
            state.sparks.splice(i, 1);
            continue;
          }
          ctx.fillStyle = sp.color;
          ctx.shadowBlur = 6;
          ctx.shadowColor = sp.color;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, 1.5 * sp.life, 0, Math.PI * 2);
          ctx.fill();
        }

        // HUD watermark
        ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(0, 243, 255, 0.7)';
        ctx.font = 'bold 9px "Outfit", monospace';
        ctx.fillText('⚡ INSTANT PLAY // 60 FPS', 10, 18);
      }

      function drawRacingMode() {
        t += 0.016;
        const vanishX = width * 0.5 + Math.sin(t * 1.6) * 32;
        const vanishY = height * 0.28;
        const carX = width * 0.5 + Math.sin(t * 1.6) * 26;
        const carY = height * 0.72;
        const driftAngle = -Math.cos(t * 1.6) * 0.38 - 0.12;

        state.roadOffset = (state.roadOffset + 6) % 36;

        // 1. Perspective Road
        ctx.strokeStyle = 'rgba(0, 243, 255, 0.35)';
        ctx.lineWidth = 2;
        // Left road curb
        ctx.beginPath();
        ctx.moveTo(vanishX - 20, vanishY);
        ctx.lineTo(width * 0.1, height);
        ctx.stroke();
        // Right road curb
        ctx.beginPath();
        ctx.moveTo(vanishX + 20, vanishY);
        ctx.lineTo(width * 0.9, height);
        ctx.stroke();

        // Dashed center dividing lane
        ctx.strokeStyle = 'rgba(255, 230, 0, 0.4)';
        ctx.lineWidth = 2;
        ctx.setLineDash([12, 16]);
        ctx.lineDashOffset = -state.roadOffset;
        ctx.beginPath();
        ctx.moveTo(vanishX, vanishY);
        ctx.lineTo(width * 0.5, height);
        ctx.stroke();
        ctx.setLineDash([]);

        // 2. Tire Smoke Particles
        if (Math.random() < 0.6) {
          state.smokeParticles.push({
            x: carX - 12 + (Math.random() - 0.5) * 6,
            y: carY + 8,
            vx: -Math.cos(driftAngle) * 2 + (Math.random() - 0.5) * 2,
            vy: (Math.random() - 0.5) * 1.5,
            r: Math.random() * 4 + 3,
            life: 1,
            decay: 0.04
          });
        }
        for (let i = state.smokeParticles.length - 1; i >= 0; i--) {
          const sm = state.smokeParticles[i];
          sm.x += sm.vx;
          sm.y += sm.vy;
          sm.r += 0.3;
          sm.life -= sm.decay;
          if (sm.life <= 0) {
            state.smokeParticles.splice(i, 1);
            continue;
          }
          ctx.fillStyle = `rgba(0, 243, 255, ${sm.life * 0.25})`;
          ctx.beginPath();
          ctx.arc(sm.x, sm.y, sm.r, 0, Math.PI * 2);
          ctx.fill();
        }

        // 3. 3D Wireframe Drift Car
        ctx.save();
        ctx.translate(carX, carY);
        ctx.rotate(driftAngle);

        // Underglow neon shadow
        ctx.shadowBlur = 16;
        ctx.shadowColor = '#00f3ff';

        // Chassis body
        ctx.fillStyle = '#07090e';
        ctx.strokeStyle = '#00f3ff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-16, -14); // Front left
        ctx.lineTo(16, -14);  // Front right
        ctx.lineTo(20, 16);   // Rear right
        ctx.lineTo(-20, 16);  // Rear left
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Windshield
        ctx.fillStyle = 'rgba(255, 0, 122, 0.45)';
        ctx.strokeStyle = '#ff007a';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-11, -8);
        ctx.lineTo(11, -8);
        ctx.lineTo(13, 2);
        ctx.lineTo(-13, 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Twin glowing LED taillights
        ctx.shadowColor = '#ff0033';
        ctx.shadowBlur = 10;
        ctx.fillStyle = '#ff0033';
        ctx.fillRect(-17, 13, 6, 3);
        ctx.fillRect(11, 13, 6, 3);

        ctx.restore();

        // Watermark HUD
        ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(0, 243, 255, 0.7)';
        ctx.font = 'bold 9px "Outfit", monospace';
        ctx.fillText('🏎️ DRIFT 3D // 142 MPH', 10, 18);
      }

      function drawArcadeMode() {
        t += 0.016;
        const centerX = width * 0.5;
        const centerY = height * 0.45;
        const shipX = width * 0.5 + Math.sin(t * 2.4) * 32;
        const shipY = height * 0.74;
        const tilt = Math.cos(t * 2.4) * 0.32;

        // 1. Warp Starfield
        ctx.fillStyle = '#fff';
        state.stars.forEach(st => {
          st.z -= 4.2;
          if (st.z <= 0) st.z = width;
          const k = 120 / st.z;
          const px = centerX + st.x * k;
          const py = centerY + st.y * k;
          if (px >= 0 && px <= width && py >= 0 && py <= height) {
            const size = Math.max(0.6, (1 - st.z / width) * 2.8);
            ctx.shadowBlur = 6;
            ctx.shadowColor = '#00f3ff';
            ctx.fillRect(px, py, size, size);
          }
        });

        // 2. Continuous Laser Fire
        state.fireTimer++;
        if (state.fireTimer % 11 === 0) {
          state.lasers.push(
            { x: shipX - 9, y: shipY - 14, vy: -7.5 },
            { x: shipX + 9, y: shipY - 14, vy: -7.5 }
          );
        }

        // Draw lasers & check collisions
        for (let i = state.lasers.length - 1; i >= 0; i--) {
          const lz = state.lasers[i];
          lz.y += lz.vy;
          if (lz.y < 0) {
            state.lasers.splice(i, 1);
            continue;
          }
          ctx.strokeStyle = '#00f3ff';
          ctx.shadowBlur = 8;
          ctx.shadowColor = '#00f3ff';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(lz.x, lz.y);
          ctx.lineTo(lz.x, lz.y + 10);
          ctx.stroke();

          // Check hit with targets
          state.targets.forEach(tgt => {
            const d = Math.hypot(lz.x - tgt.x, lz.y - tgt.y);
            if (d < tgt.radius + 6) {
              state.lasers.splice(i, 1);
              // Explosion burst
              for (let s = 0; s < 7; s++) {
                state.explosions.push({
                  x: tgt.x, y: tgt.y,
                  vx: (Math.random() - 0.5) * 5, vy: (Math.random() - 0.5) * 5,
                  life: 1, decay: 0.07, color: Math.random() > 0.5 ? '#ff007a' : '#ffe600'
                });
              }
              // Reset target
              tgt.x = width * (0.2 + Math.random() * 0.6);
              tgt.y = 20 + Math.random() * 40;
            }
          });
        }

        // 3. Targets
        state.targets.forEach(tgt => {
          tgt.y += 0.4;
          if (tgt.y > height * 0.55) tgt.y = 20;
          ctx.save();
          ctx.translate(tgt.x, tgt.y);
          ctx.rotate(t * 2);
          ctx.strokeStyle = '#ff007a';
          ctx.lineWidth = 1.8;
          ctx.shadowBlur = 8;
          ctx.shadowColor = '#ff007a';
          ctx.strokeRect(-tgt.radius, -tgt.radius, tgt.radius * 2, tgt.radius * 2);
          ctx.restore();
        });

        // 4. Explosions
        for (let i = state.explosions.length - 1; i >= 0; i--) {
          const ex = state.explosions[i];
          ex.x += ex.vx;
          ex.y += ex.vy;
          ex.life -= ex.decay;
          if (ex.life <= 0) {
            state.explosions.splice(i, 1);
            continue;
          }
          ctx.fillStyle = ex.color;
          ctx.shadowBlur = 8;
          ctx.shadowColor = ex.color;
          ctx.beginPath();
          ctx.arc(ex.x, ex.y, 2 * ex.life, 0, Math.PI * 2);
          ctx.fill();
        }

        // 5. Delta Spaceship
        ctx.save();
        ctx.translate(shipX, shipY);
        ctx.rotate(tilt);

        // Twin plasma engine exhaust plumes
        ctx.shadowBlur = 12;
        ctx.shadowColor = '#00f3ff';
        ctx.fillStyle = '#00f3ff';
        const flameLen = Math.random() * 8 + 10;
        ctx.beginPath();
        ctx.moveTo(-6, 12);
        ctx.lineTo(-3, 12 + flameLen);
        ctx.lineTo(0, 12);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(0, 12);
        ctx.lineTo(3, 12 + flameLen);
        ctx.lineTo(6, 12);
        ctx.fill();

        // Hull
        ctx.fillStyle = '#0a0d16';
        ctx.strokeStyle = '#00f3ff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -18);      // Nose cone
        ctx.lineTo(15, 12);      // Right wingtip
        ctx.lineTo(6, 8);        // Right inset
        ctx.lineTo(-6, 8);       // Left inset
        ctx.lineTo(-15, 12);     // Left wingtip
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Cockpit visor
        ctx.fillStyle = '#ff007a';
        ctx.shadowColor = '#ff007a';
        ctx.beginPath();
        ctx.arc(0, -5, 3, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();

        // Watermark HUD
        ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(0, 243, 255, 0.7)';
        ctx.font = 'bold 9px "Outfit", monospace';
        ctx.fillText('🚀 STARFIGHTER // ENGAGED', 10, 18);
      }

      function drawSuikaMode() {
        t += 0.016;
        const groundY = height * 0.82;

        // Container boundary
        ctx.strokeStyle = 'rgba(0, 243, 255, 0.25)';
        ctx.lineWidth = 2;
        ctx.strokeRect(width * 0.15, 15, width * 0.7, groundY - 15);

        // Dropping fruit animation
        state.dropperX += state.dropperDir * 1.2;
        if (state.dropperX > width * 0.75 || state.dropperX < width * 0.25) {
          state.dropperDir *= -1;
        }

        const ff = state.fallingFruit;
        if (ff) {
          ff.y += ff.vy;
          ff.vy += 0.25; // gravity
          if (ff.y >= groundY - ff.r) {
            ff.y = groundY - ff.r;
            // Merge event trigger!
            state.mergeRing = { x: ff.x, y: ff.y, r: ff.r, maxR: 45, alpha: 1 };
            for (let i = 0; i < 10; i++) {
              state.popParticles.push({
                x: ff.x, y: ff.y,
                vx: (Math.random() - 0.5) * 6, vy: -Math.random() * 5,
                color: Math.random() > 0.5 ? '#00ff88' : '#ffe600',
                life: 1, decay: 0.05
              });
            }
            // Reset drop
            ff.y = 20;
            ff.x = state.dropperX;
            ff.vy = 1.5;
          }

          // Draw falling fruit (Watermelon / Strawberry)
          ctx.shadowBlur = 10;
          ctx.shadowColor = ff.color;
          ctx.fillStyle = ff.color;
          ctx.beginPath();
          ctx.arc(ff.x, ff.y, ff.r, 0, Math.PI * 2);
          ctx.fill();
        }

        // Stationary fruits on container floor with elastic squash & stretch
        state.fruits.forEach((fr, i) => {
          const squash = Math.sin(t * 3 + i) * 0.12;
          ctx.save();
          ctx.translate(fr.x, fr.y);
          ctx.scale(1 + squash, 1 - squash);
          ctx.fillStyle = fr.color;
          ctx.shadowBlur = 8;
          ctx.shadowColor = fr.color;
          ctx.beginPath();
          ctx.arc(0, 0, fr.r, 0, Math.PI * 2);
          ctx.fill();

          // Fruit shine highlight
          ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
          ctx.beginPath();
          ctx.arc(-fr.r * 0.35, -fr.r * 0.35, fr.r * 0.25, 0, Math.PI * 2);
          ctx.fill();

          ctx.restore();
        });

        // Merge shockwave ring
        if (state.mergeRing) {
          state.mergeRing.r += 2.2;
          state.mergeRing.alpha -= 0.05;
          if (state.mergeRing.alpha <= 0) {
            state.mergeRing = null;
          } else {
            ctx.strokeStyle = `rgba(0, 255, 136, ${state.mergeRing.alpha})`;
            ctx.lineWidth = 2.5;
            ctx.shadowBlur = 12;
            ctx.shadowColor = '#00ff88';
            ctx.beginPath();
            ctx.arc(state.mergeRing.x, state.mergeRing.y, state.mergeRing.r, 0, Math.PI * 2);
            ctx.stroke();

            // +100 text popup
            ctx.fillStyle = `rgba(255, 255, 255, ${state.mergeRing.alpha})`;
            ctx.font = 'bold 11px "Outfit", sans-serif';
            ctx.fillText('+100 PTS!', state.mergeRing.x - 22, state.mergeRing.y - state.mergeRing.r - 4);
          }
        }

        // Pop particles
        for (let i = state.popParticles.length - 1; i >= 0; i--) {
          const pp = state.popParticles[i];
          pp.x += pp.vx;
          pp.y += pp.vy;
          pp.life -= pp.decay;
          if (pp.life <= 0) {
            state.popParticles.splice(i, 1);
            continue;
          }
          ctx.fillStyle = pp.color;
          ctx.shadowBlur = 6;
          ctx.shadowColor = pp.color;
          ctx.beginPath();
          ctx.arc(pp.x, pp.y, 2 * pp.life, 0, Math.PI * 2);
          ctx.fill();
        }

        // Watermark HUD
        ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(0, 243, 255, 0.7)';
        ctx.font = 'bold 9px "Outfit", monospace';
        ctx.fillText('🍉 SUIKA // QUANTUM MERGE', 10, 18);
      }

      function drawBoardMode() {
        t += 0.016;
        const cellW = width * 0.09;
        const startX = width * 0.18;
        const startY = height * 0.30;

        // Draw 7x5 Tactical Hologram Grid
        ctx.strokeStyle = 'rgba(0, 243, 255, 0.25)';
        ctx.lineWidth = 1;
        for (let c = 0; c <= 7; c++) {
          ctx.beginPath();
          ctx.moveTo(startX + c * cellW, startY);
          ctx.lineTo(startX + c * cellW, startY + 5 * cellW);
          ctx.stroke();
        }
        for (let r = 0; r <= 5; r++) {
          ctx.beginPath();
          ctx.moveTo(startX, startY + r * cellW);
          ctx.lineTo(startX + 7 * cellW, startY + r * cellW);
          ctx.stroke();
        }

        // Stationary chips
        state.chips.forEach(chip => {
          const cx = startX + (chip.col + 0.5) * cellW;
          const cy = startY + (chip.row + 0.5) * cellW;
          ctx.fillStyle = chip.color;
          ctx.shadowBlur = 8;
          ctx.shadowColor = chip.color;
          ctx.beginPath();
          ctx.arc(cx, cy, cellW * 0.38, 0, Math.PI * 2);
          ctx.fill();
        });

        // Dropping tactical chip
        state.dropY += 2.2;
        if (state.dropY >= state.dropTargetY) {
          state.dropY = 15;
          state.dropColor = state.dropColor === '#00f3ff' ? '#ff0055' : '#00f3ff';
        }
        ctx.fillStyle = state.dropColor;
        ctx.shadowBlur = 10;
        ctx.shadowColor = state.dropColor;
        ctx.beginPath();
        ctx.arc(startX + 3.5 * cellW, state.dropY, cellW * 0.38, 0, Math.PI * 2);
        ctx.fill();

        ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(0, 243, 255, 0.7)';
        ctx.font = 'bold 9px "Outfit", monospace';
        ctx.fillText('♟️ TACTICAL // BOARD ARENA', 10, 18);
      }

      function drawBlocksMode() {
        t += 0.016;
        const groundY = height * 0.8;
        const blockSize = 16;

        // Base blocks
        state.blocks.forEach(b => {
          ctx.fillStyle = b.color;
          ctx.shadowBlur = 8;
          ctx.shadowColor = b.color;
          ctx.fillRect(b.x, groundY - blockSize, blockSize, blockSize);
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1;
          ctx.strokeRect(b.x, groundY - blockSize, blockSize, blockSize);
        });

        // Falling piece
        state.dropY = (state.dropY + 1.8);
        if (state.dropY >= groundY - blockSize * 2) {
          state.dropY = 18;
          state.flashTimer = 1;
        }

        // Ghost outline
        ctx.strokeStyle = 'rgba(0, 243, 255, 0.3)';
        ctx.lineWidth = 1;
        ctx.strokeRect(state.dropX, groundY - blockSize * 2, blockSize, blockSize);

        // Falling solid
        ctx.fillStyle = '#00f3ff';
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#00f3ff';
        ctx.fillRect(state.dropX, state.dropY, blockSize, blockSize);
        ctx.strokeStyle = '#fff';
        ctx.strokeRect(state.dropX, state.dropY, blockSize, blockSize);

        if (state.flashTimer > 0) {
          state.flashTimer -= 0.05;
          ctx.fillStyle = `rgba(255, 255, 255, ${state.flashTimer * 0.3})`;
          ctx.fillRect(width * 0.25, groundY - blockSize, width * 0.5, blockSize);
        }

        ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(0, 243, 255, 0.7)';
        ctx.font = 'bold 9px "Outfit", monospace';
        ctx.fillText('🧱 GRID // BLOCK CASCADE', 10, 18);
      }

      function drawLogicMode() {
        t += 0.016;
        const eX = width * 0.22, eY = height * 0.45;
        const pX = width * 0.5, pY = height * 0.45;
        const tX = width * 0.75, tY = height * 0.7;

        // Emitter
        ctx.fillStyle = '#00f3ff';
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#00f3ff';
        ctx.beginPath();
        ctx.arc(eX, eY, 8, 0, Math.PI * 2);
        ctx.fill();

        // Prism
        ctx.strokeStyle = '#ffe600';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(pX, pY - 12);
        ctx.lineTo(pX + 12, pY + 10);
        ctx.lineTo(pX - 12, pY + 10);
        ctx.closePath();
        ctx.stroke();

        // Target receptor
        ctx.strokeStyle = '#ff0055';
        ctx.beginPath();
        ctx.arc(tX, tY, 10, 0, Math.PI * 2);
        ctx.stroke();

        // Animated laser beam
        ctx.strokeStyle = '#00f3ff';
        ctx.lineWidth = 2.5;
        ctx.shadowBlur = 12;
        ctx.shadowColor = '#00f3ff';
        ctx.beginPath();
        ctx.moveTo(eX, eY);
        ctx.lineTo(pX, pY);
        ctx.lineTo(tX, tY);
        ctx.stroke();

        // Pulsing spark on target
        const pulse = Math.sin(t * 8) * 4 + 6;
        ctx.fillStyle = '#ff0055';
        ctx.beginPath();
        ctx.arc(tX, tY, pulse, 0, Math.PI * 2);
        ctx.fill();

        ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(0, 243, 255, 0.7)';
        ctx.font = 'bold 9px "Outfit", monospace';
        ctx.fillText('🧪 LOGIC // NEON LAB', 10, 18);
      }

      function drawWordMode() {
        t += 0.016;
        const startX = width * 0.24;
        const cy = height * 0.52;
        const spacing = width * 0.14;

        state.keyTimer += 0.016;
        if (state.keyTimer > 0.8) {
          state.keyTimer = 0;
          state.typedIdx = (state.typedIdx + 1) % 5;
        }

        state.activeWord.forEach((ch, idx) => {
          const x = startX + idx * spacing;
          const isTyped = idx < state.typedIdx;
          
          ctx.strokeStyle = isTyped ? '#00f3ff' : 'rgba(255, 255, 255, 0.2)';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x - 12, cy - 14, 24, 28);

          ctx.fillStyle = isTyped ? '#00f3ff' : '#94a3b8';
          ctx.shadowBlur = isTyped ? 10 : 0;
          ctx.shadowColor = '#00f3ff';
          ctx.font = 'bold 16px "Courier New", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(ch, x, cy + 6);
        });

        ctx.textAlign = 'left';
        ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(0, 243, 255, 0.7)';
        ctx.font = 'bold 9px "Outfit", monospace';
        ctx.fillText('🔤 CIPHER // ARCADE KEY', 10, 18);
      }

      function drawPuzzleMode() {
        t += 0.016;
        const cx = width * 0.5;
        const cy = height * 0.52;
        const r = Math.min(width, height) * 0.26;

        state.rotAngle += 0.02;

        // Rotating hex core
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(state.rotAngle);
        ctx.strokeStyle = 'rgba(0, 243, 255, 0.5)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3;
          const px = Math.cos(a) * r;
          const py = Math.sin(a) * r;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();

        // Inner glowing node
        ctx.fillStyle = '#ff007a';
        ctx.shadowBlur = 12;
        ctx.shadowColor = '#ff007a';
        ctx.beginPath();
        ctx.arc(0, 0, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(0, 243, 255, 0.7)';
        ctx.font = 'bold 9px "Outfit", monospace';
        ctx.fillText('🧩 PUZZLE // LOGIC CORE', 10, 18);
      }

      function drawActionMode() {
        t += 0.016;
        const centerX = width * 0.5;
        const centerY = height * 0.5;

        // 1. Radar scan sweep
        const radarR = Math.min(width, height) * 0.35;
        const radarInner = radarR * 0.55;
        state.radarAngle = (state.radarAngle + 0.04) % (Math.PI * 2);
        ctx.strokeStyle = 'rgba(0, 243, 255, 0.15)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(centerX, centerY, radarR, 0, Math.PI * 2);
        ctx.arc(centerX, centerY, radarInner, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(0, 243, 255, 0.5)';
        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.lineTo(centerX + Math.cos(state.radarAngle) * radarR, centerY + Math.sin(state.radarAngle) * radarR);
        ctx.stroke();

        // 2. Lock-on Reticle
        state.reticleAngle = (state.reticleAngle + 0.02) % (Math.PI * 2);
        ctx.save();
        ctx.translate(centerX, centerY);
        ctx.rotate(state.reticleAngle);
        ctx.strokeStyle = '#ff007a';
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#ff007a';
        ctx.lineWidth = 2;

        // Brackets
        ctx.beginPath();
        ctx.arc(0, 0, 20, 0, Math.PI * 0.4);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, 20, Math.PI * 0.6, Math.PI);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, 20, Math.PI * 1.1, Math.PI * 1.5);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, 20, Math.PI * 1.6, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Target lock ping
        ctx.fillStyle = '#00f3ff';
        ctx.shadowBlur = 8;
        ctx.shadowColor = '#00f3ff';
        ctx.beginPath();
        ctx.arc(centerX, centerY, 3.5, 0, Math.PI * 2);
        ctx.fill();

        // Watermark HUD
        ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(0, 243, 255, 0.7)';
        ctx.font = 'bold 9px "Outfit", monospace';
        ctx.fillText('🎯 COMBAT // TARGET LOCKED', 10, 18);
      }

      function animate() {
        if (!canvas.isConnected) {
          animFrameId = null;
          ctx = null;
          return;
        }
        ctx.clearRect(0, 0, width, height);

        // 1. Render micro-gameplay simulation
        if (mode === 'runner') drawRunnerMode();
        else if (mode === 'racing') drawRacingMode();
        else if (mode === 'arcade') drawArcadeMode();
        else if (mode === 'suika') drawSuikaMode();
        else if (mode === 'board') drawBoardMode();
        else if (mode === 'blocks') drawBlocksMode();
        else if (mode === 'logic') drawLogicMode();
        else if (mode === 'word') drawWordMode();
        else if (mode === 'puzzle') drawPuzzleMode();
        else drawActionMode();

        // 2. Render ambient cursor particles with additive glow
        ctx.globalCompositeOperation = 'lighter';
        for (let i = ambientParticles.length - 1; i >= 0; i--) {
          const p = ambientParticles[i];
          p.x += p.vx;
          p.y += p.vy;
          p.life -= p.decay;

          if (p.life <= 0) {
            ambientParticles.splice(i, 1);
            continue;
          }

          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
          ctx.fillStyle = `${p.color}${Math.floor(p.life * 255).toString(16).padStart(2, '0')}`;
          ctx.shadowBlur = 10;
          ctx.shadowColor = p.color;
          ctx.fill();
        }
        ctx.globalCompositeOperation = 'source-over';

        animFrameId = requestAnimationFrame(animate);
      }

      card.addEventListener('mouseenter', () => {
        canvas.style.opacity = '1';
        initAnimation();
        animate();
      });

      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        card.style.setProperty('--mouse-x', `${x}px`);
        card.style.setProperty('--mouse-y', `${y}px`);
        mousePos.x = x;
        mousePos.y = y;

        const centerX = rect.width / 2;
        const centerY = rect.height / 2;
        const rotateY = ((x - centerX) / centerX) * 8;
        const rotateX = ((centerY - y) / centerY) * 8;

        wrapper.style.transform = `perspective(800px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(1.02)`;

        // Emit glowing ambient particles at cursor coordinates
        if (Math.random() < 0.6) {
          spawnAmbientParticle(x, y, 2);
        }
      });

      card.addEventListener('mouseleave', () => {
        card.style.removeProperty('--mouse-x');
        card.style.removeProperty('--mouse-y');
        wrapper.style.transform = 'perspective(800px) rotateX(0) rotateY(0) scale(1)';
        canvas.style.opacity = '0';
        if (animFrameId) {
          cancelAnimationFrame(animFrameId);
          animFrameId = null;
        }
        if (ctx) {
          ctx.clearRect(0, 0, width, height);
        }
      });
    });
  }
}
