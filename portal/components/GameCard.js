/**
 * Nexora Game Card Component (v2.0 Studio Edition)
 * Full-bleed borderless Bento card with permanent bottom scrim metadata,
 * zero-CLS eager/lazy image loading, and pooled O(1) VideoHoverController
 * (strictly gated to desktop pointer-fine devices with 120ms intent delay).
 */

import { Prefetcher } from '../utils/prefetcher.js';
import { triggerStarBurst } from '../utils/confetti.js';
import { escapeHtml, escapeAttribute, safeHighlight } from '../utils/escapeHtml.js';
import { announcer } from '../utils/a11y.js';
import { i18n } from '../utils/i18n.js';
import { StarRoad } from '../utils/starRoad.js';

function highlightText(text, query) {
  return safeHighlight(text, query);
}

/**
 * Renders a full-bleed Bento game card HTML string with zero inline layout styles.
 *
 * @param {Object} game - Game metadata object
 * @param {Object} [options] - Rendering options
 * @returns {string} HTML string for the game card
 */
function getCardHonestMeta(game, cardSize = '1x1') {
  if (typeof localStorage !== 'undefined' && game?.id) {
    try {
      const raw = localStorage.getItem('nexora_reviews_' + game.id);
      if (raw) {
        const list = JSON.parse(raw);
        if (Array.isArray(list) && list.length > 0) {
          const valid = list.filter(r => Number.isFinite(Number(r?.rating)) && Number(r.rating) >= 1 && Number(r.rating) <= 5);
          if (valid.length > 0) {
            const avg = (valid.reduce((acc, r) => acc + Number(r.rating), 0) / valid.length).toFixed(1);
            return { isRating: true, text: avg, aria: `, ${i18n.t('common.card_rated', { rating: avg })}`, title: i18n.t('common.card_rated', { rating: avg }) };
          }
        }
      }
    } catch (_) {}
  }
  // A 1x1 card already shows 2-player support as its corner badge, so the chip only
  // carries it on featured cards, whose corner says "Featured".
  if (cardSize === '2x2' && ((Array.isArray(game?.tags) && game.tags.includes('2-player')) || Number(game?.players) >= 2)) {
    const label2p = typeof i18n !== 'undefined' ? i18n.t('common.players_2p') : '2P';
    return { isRating: false, text: label2p, aria: `, ${label2p}`, title: label2p };
  }
  // No filler badges: a card shows a chip only for a real player rating or 2-player support.
  return { isRating: false, text: '', aria: '', title: '' };
}

export function renderGameCard(game, options = {}) {
  // hideGenre: on a genre's own page every card would repeat the same genre pill.
  const { highlight = null, staggerIndex = 0, cardSize = '1x1', hideGenre = false } = options;
  const displayTitle = highlight ? highlightText(game.title, highlight) : escapeHtml(game.title);
  const delay = Math.min(staggerIndex * 45, 450);

  let isFav = false;
  if (typeof localStorage !== 'undefined') {
    try {
      const favs = JSON.parse(localStorage.getItem('nexora_favorites') || '[]');
      isFav = Array.isArray(favs) && favs.includes(game.id);
    } catch (_) {
      isFav = false;
    }
  }

  const honestMeta = getCardHonestMeta(game, cardSize);
  const road = game?.id ? StarRoad.forGame(game.id) : { stars: 0, max: 0 };
  const starsHtml = road.stars > 0
    ? `<span class="card-stars-chip" title="${escapeAttribute(i18n.t('star_road.card_title'))}"><svg viewBox="0 0 24 24" width="11" height="11" fill="currentColor" aria-hidden="true"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg><span>${road.stars}/${road.max}</span></span>`
    : '';
  const starsAria = road.stars > 0 ? i18n.t('star_road.card_aria', { stars: road.stars, max: road.max }) : '';

  let badgeHtml = '';
  if (cardSize === '2x2') {
    const featuredTxt = escapeHtml(i18n.t('common.featured_badge') || 'Featured');
    badgeHtml = `<div class="card-badge badge-flagship">${featuredTxt}</div>`;
  } else if ((game.tags && game.tags.includes('2-player')) || game.players > 1) {
    const p2Txt = escapeHtml(i18n.t('common.players_2p') || '2P');
    badgeHtml = `<div class="card-badge badge-2player">${p2Txt}</div>`;
  } else if (game.badge === 'hot' || game.isHot) {
    const hotTxt = escapeHtml(i18n.t('home.hot_badge') || 'Hot');
    badgeHtml = `<div class="card-badge badge-hot">${hotTxt}</div>`;
  }

  // Built-in games ship a sharp 800x600 picture beside the 400x300 one; let wide and
  // high-density screens pick it.
  const thumbSrc = String(game.thumbnail || '');
  const lgMatch = /^\/thumbs\/([a-z0-9-]+)\.webp$/.exec(thumbSrc);
  const srcsetAttr = lgMatch
    ? ` srcset="${escapeAttribute(thumbSrc)} 400w, /thumbs/${lgMatch[1]}-lg.webp 800w" sizes="${cardSize === '2x2' ? '(max-width: 640px) 100vw, 460px' : '(max-width: 640px) 50vw, 230px'}"`
    : '';

  const sizeClass = `game-card--${cardSize}`;
  const isAboveFold = staggerIndex < 16;
  const loadingAttr = isAboveFold ? 'eager' : 'lazy';
  const priorityAttr = (staggerIndex < 2 || cardSize === '2x2') ? ' fetchpriority="high"' : '';
  const safeIdAttr = escapeAttribute(game.id);
  const safeTitleAttr = escapeAttribute(game.title);
  const safeCatAttr = escapeAttribute(game.category);
  const genreName = i18n.t(`common.categories.${String(game.category || '').toLowerCase()}`) || game.category;
  const favAriaLabel = isFav
    ? escapeAttribute(i18n.t('common.card_unsave', { title: game.title }))
    : escapeAttribute(i18n.t('common.card_save', { title: game.title }));

  return `
    <div class="game-card ${sizeClass} card-stagger-enter"
         style="--stagger-delay: ${delay}ms;"
         data-stagger-delay="${delay}" data-game-id="${safeIdAttr}" data-card-size="${cardSize}" data-category="${safeCatAttr}">
      <a href="/game/${safeIdAttr}" class="game-card-link" data-link
         aria-label="${safeTitleAttr}, ${escapeAttribute(genreName)}${escapeAttribute(honestMeta.aria)}${starsAria}">
        <div class="card-thumbnail-wrapper">
          <div class="thumbnail-skeleton"></div>
          ${badgeHtml}

          <div class="card-media-box">
            <img class="card-thumbnail"
                 src="${escapeHtml(game.thumbnail)}"${srcsetAttr}
                 alt="${safeTitleAttr}"
                 width="400"
                 height="300"
                 loading="${loadingAttr}"${priorityAttr}
                 decoding="async">

            <div class="card-center-play-cue" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
              <span>${escapeHtml(i18n.t('common.palette.play'))}</span>
            </div>
          </div>

          <div class="card-info-slide card-info-dock">
            <div class="card-info-title" title="${safeTitleAttr}">${displayTitle}</div>
            <div class="card-info-meta">
              ${hideGenre ? '' : `<span class="card-genre-pill">${escapeHtml(i18n.t(`common.categories.${String(game.category || '').toLowerCase()}`) || game.category)}</span>`}
              ${honestMeta.text ? `<span class="card-rating-chip" title="${escapeAttribute(honestMeta.title)}">
                ${honestMeta.isRating ? '<svg viewBox="0 0 24 24" width="11" height="11" fill="currentColor" aria-hidden="true"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>' : ''}
                <span>${escapeHtml(honestMeta.text)}</span>
              </span>` : ''}
              ${starsHtml}
            </div>
          </div>
        </div>
      </a>

      <button type="button" class="quick-action-fav ${isFav ? 'active' : ''}"
              data-fav-id="${safeIdAttr}"
              data-game-title="${safeTitleAttr}"
              title="${favAriaLabel}"
              aria-pressed="${isFav ? 'true' : 'false'}"
              aria-label="${favAriaLabel}">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true">
          <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/>
        </svg>
      </button>
    </div>
  `;
}

/**
 * Renders a compact horizontal card variant for mobile viewports.
 */
export function renderGameCardMobile(game) {
  const honestMeta = getCardHonestMeta(game, '1x1');
  return `
    <a href="/game/${escapeAttribute(game.id)}" class="game-card-mobile" data-link
       aria-label="${escapeAttribute(game.title)}, ${escapeAttribute(i18n.t(`common.categories.${String(game.category || '').toLowerCase()}`) || game.category)}${escapeAttribute(honestMeta.aria)}">
      <img class="mobile-card-thumb" src="${escapeHtml(game.thumbnail)}" alt="${escapeAttribute(game.title)}" width="400" height="300" loading="lazy" decoding="async">
      <div class="mobile-card-info">
        <div class="mobile-card-title">${escapeHtml(game.title)}</div>
        <div class="mobile-card-meta">
          <span class="mobile-card-category">${escapeHtml(i18n.t(`common.categories.${String(game.category || '').toLowerCase()}`) || game.category)}</span>
          ${honestMeta.text ? `<span class="mobile-card-rating">${honestMeta.isRating ? `★ ${escapeHtml(honestMeta.text)}` : escapeHtml(honestMeta.text)}</span>` : ''}
        </div>
      </div>
      <div class="mobile-card-play-btn" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
      </div>
    </a>
  `;
}

/**
 * Pooled O(1) Real Gameplay Video Hover Controller.
 * Replaces legacy procedural doodle canvas with real muted .webm clips on desktop hover.
 */
export const VideoHoverController = {
  video: null,
  activeCard: null,
  intentTimer: null,
  initializedGlobalEvents: false,

  isDesktopEligible() {
    if (typeof window === 'undefined' || typeof document === 'undefined') return false;
    if (typeof navigator !== 'undefined' && navigator.connection && navigator.connection.saveData === true) return false;
    if (typeof window.matchMedia === 'function') {
      if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return false;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    }
    return true;
  },

  ensureVideo() {
    if (!this.video && typeof document !== 'undefined') {
      const vid = document.createElement('video');
      vid.className = 'card-hover-video';
      vid.muted = true;
      vid.defaultMuted = true;
      vid.loop = true;
      vid.playsInline = true;
      vid.preload = 'none';
      vid.setAttribute('muted', '');
      vid.setAttribute('playsinline', '');
      vid.setAttribute('aria-hidden', 'true');

      vid.addEventListener('playing', () => {
        if (this.activeCard && vid.parentNode) {
          vid.classList.add('is-playing');
        }
      });

      vid.addEventListener('error', () => {
        vid.classList.remove('is-playing');
      });

      this.video = vid;
    }

    if (!this.initializedGlobalEvents && typeof window !== 'undefined') {
      this.initializedGlobalEvents = true;
      window.addEventListener('blur', () => this.detach());
      if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', () => {
          if (document.hidden) this.detach();
        });
      }
    }
    return this.video;
  },

  activate(card) {
    if (!card || !this.isDesktopEligible()) return;
    if (this.activeCard === card && this.video && this.video.parentNode) return;

    const gameId = card.getAttribute('data-game-id');
    if (!gameId) return;

    this.detach();
    this.activeCard = card;

    this.intentTimer = setTimeout(() => {
      if (this.activeCard !== card || !card.isConnected) return;
      const mediaBox = card.querySelector('.card-media-box');
      if (!mediaBox) return;

      const vid = this.ensureVideo();
      if (!vid) return;

      vid.classList.remove('is-playing');
      const targetSrc = `/previews/${encodeURIComponent(gameId)}.webm`;
      if (vid.getAttribute('data-preview-id') !== gameId) {
        vid.setAttribute('data-preview-id', gameId);
        vid.src = targetSrc;
      }

      if (vid.parentNode !== mediaBox) {
        mediaBox.appendChild(vid);
      }

      const playPromise = vid.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          vid.classList.remove('is-playing');
        });
      }
    }, 120);
  },

  detach(card = null) {
    if (card && this.activeCard && card !== this.activeCard) return;

    if (this.intentTimer !== null) {
      clearTimeout(this.intentTimer);
      this.intentTimer = null;
    }

    this.activeCard = null;
    if (this.video) {
      this.video.classList.remove('is-playing');
      try {
        this.video.pause();
      } catch (_) {}
      if (this.video.parentNode) {
        this.video.parentNode.removeChild(this.video);
      }
    }
  }
};

/**
 * Bounded Concurrency Offscreen Thumbnail Decoder Queue (Domain 28)
 */
export class ThumbnailDecodeQueue {
  constructor(concurrency = 3) {
    this.concurrency = concurrency;
    this.active = 0;
    this.queue = [];
    this._seq = 0;
    this._observers = new Set();
  }

  enqueue(imgEl, skeletonEl, priority = 0) {
    if (!imgEl || imgEl.isConnected === false) return;
    if (imgEl.dataset && imgEl.dataset.decodeScheduled === 'true') {
      const existing = this.queue.find(t => t.imgEl === imgEl);
      if (existing && priority > existing.priority) {
        existing.priority = priority;
      }
      return;
    }
    if (imgEl.dataset) imgEl.dataset.decodeScheduled = 'true';
    this.queue.push({ imgEl, skeletonEl, priority, seq: ++this._seq });
    this.process();
  }

  updatePriority(imgEl, priority) {
    if (!imgEl) return;
    const existing = this.queue.find(t => t.imgEl === imgEl);
    if (existing) existing.priority = priority;
  }

  cancel(imgEl) {
    if (!imgEl) return;
    for (let i = this.queue.length - 1; i >= 0; i--) {
      if (this.queue[i].imgEl === imgEl) {
        this.queue.splice(i, 1);
      }
    }
    if (imgEl.dataset) delete imgEl.dataset.decodeScheduled;
  }

  trackObserver(observer) {
    if (observer && typeof observer.disconnect === 'function') {
      this._observers.add(observer);
    }
    return observer;
  }

  disconnectObservers() {
    this._observers.forEach(obs => {
      try { obs.disconnect(); } catch (_) {}
    });
    this._observers.clear();
  }

  _popHighestPriority() {
    while (this.queue.length > 0) {
      let bestIdx = 0;
      for (let i = 1; i < this.queue.length; i++) {
        const a = this.queue[i];
        const b = this.queue[bestIdx];
        if (a.priority > b.priority || (a.priority === b.priority && a.seq < b.seq)) {
          bestIdx = i;
        }
      }
      const [task] = this.queue.splice(bestIdx, 1);
      if (task && task.imgEl && task.imgEl.isConnected !== false) {
        return task;
      }
      if (task && task.imgEl && task.imgEl.dataset) {
        delete task.imgEl.dataset.decodeScheduled;
      }
    }
    return null;
  }

  process() {
    while (this.active < this.concurrency && this.queue.length > 0) {
      const task = this._popHighestPriority();
      if (!task) break;
      this.active++;
      this.decodeTask(task).finally(() => {
        this.active--;
        this.process();
      });
    }
  }

  async decodeTask({ imgEl, skeletonEl }) {
    if (!imgEl || imgEl.isConnected === false) return;
    const markDone = () => {
      if (imgEl.isConnected === false) return;
      imgEl.classList.add('loaded');
      if (skeletonEl) skeletonEl.classList.add('hidden');
    };

    if (imgEl.complete && imgEl.naturalWidth > 0) {
      markDone();
      return;
    }

    try {
      if (typeof imgEl.decode === 'function') {
        await imgEl.decode();
      }
      markDone();
    } catch (_) {
      markDone();
    }
  }

  get pendingCount() {
    return this.queue.length;
  }

  get activeCount() {
    return this.active;
  }

  clear() {
    for (let i = 0; i < this.queue.length; i++) {
      const task = this.queue[i];
      if (task && task.imgEl && task.imgEl.dataset) {
        delete task.imgEl.dataset.decodeScheduled;
      }
    }
    this.queue.length = 0;
    this.disconnectObservers();
  }
}

export const thumbnailDecoder = new ThumbnailDecodeQueue(3);

export function initGameCards(containerEl) {
  if (!containerEl) return;

  const hasIO = typeof window !== 'undefined' && 'IntersectionObserver' in window;
  const thumbMeta = new WeakMap();
  let decodeObserver = null;

  if (hasIO) {
    decodeObserver = thumbnailDecoder.trackObserver(new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        const img = entry.target;
        const meta = thumbMeta.get(img);
        if (!meta) return;

        if (img.complete && img.naturalWidth > 0) {
          meta.markLoaded();
          decodeObserver.unobserve(img);
          return;
        }

        if (entry.isIntersecting) {
          const priority = entry.intersectionRatio > 0 ? 100 : 50;
          thumbnailDecoder.enqueue(img, meta.skeleton, priority);
          decodeObserver.unobserve(img);
        }
      });
    }, { rootMargin: '150px 0px', threshold: [0, 0.01] }));
  }

  containerEl.querySelectorAll('.card-thumbnail:not([data-bound]), .mobile-card-thumb:not([data-bound])').forEach(img => {
    img.dataset.bound = 'true';
    const skeleton = img.closest('.card-thumbnail-wrapper')?.querySelector('.thumbnail-skeleton') ||
      img.closest('.game-card-mobile')?.querySelector('.thumbnail-skeleton') ||
      null;

    let handled = false;
    const markLoaded = () => {
      if (handled) return;
      handled = true;
      thumbnailDecoder.cancel(img);
      if (decodeObserver) {
        try { decodeObserver.unobserve(img); } catch (_) {}
      }
      img.classList.add('loaded');
      if (skeleton) skeleton.classList.add('hidden');
    };

    if (img.complete && img.naturalWidth > 0) {
      markLoaded();
    } else {
      thumbMeta.set(img, { skeleton, markLoaded });
      img.addEventListener('load', markLoaded, { once: true });
      img.addEventListener('error', () => {
        handled = true;
        thumbnailDecoder.cancel(img);
        if (decodeObserver) {
          try { decodeObserver.unobserve(img); } catch (_) {}
        }
        if (skeleton) skeleton.classList.add('hidden');
      }, { once: true });

      if (decodeObserver) {
        decodeObserver.observe(img);
      } else {
        const scheduleDecode = () => {
          if (!handled) thumbnailDecoder.enqueue(img, skeleton, 0);
        };
        if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
          window.requestIdleCallback(scheduleDecode, { timeout: 250 });
        } else {
          setTimeout(scheduleDecode, 16);
        }
      }
    }
  });

  const cards = containerEl.querySelectorAll('.card-stagger-enter');
  if (hasIO) {
    const observer = thumbnailDecoder.trackObserver(new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const delay = parseInt(entry.target.dataset.staggerDelay || '0', 10);
          setTimeout(() => {
            entry.target.classList.add('visible');
          }, delay);
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' }));

    cards.forEach(card => observer.observe(card));
  } else {
    cards.forEach(card => card.classList.add('visible'));
  }

  containerEl.querySelectorAll('.quick-action-fav:not([data-fav-bound])').forEach(btn => {
    btn.dataset.favBound = 'true';
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();

      const gameId = btn.dataset.favId;
      if (!gameId) return;

      let favs = [];
      try {
        favs = JSON.parse(localStorage.getItem('nexora_favorites') || '[]');
        if (!Array.isArray(favs)) favs = [];
      } catch (_) {
        favs = [];
      }

      const isNowFav = !favs.includes(gameId);
      if (isNowFav) favs.push(gameId);
      else favs = favs.filter(id => id !== gameId);

      try {
        localStorage.setItem('nexora_favorites', JSON.stringify(favs));
      } catch (_) {
        // Storage full or blocked (private mode): keep the toggle for this page view.
      }
      btn.classList.toggle('active', isNowFav);
      btn.setAttribute('aria-pressed', isNowFav ? 'true' : 'false');
      const cardTitle = btn.dataset.gameTitle ||
        btn.closest('.game-card')?.querySelector('.card-info-title')?.textContent?.trim() ||
        'Game';
      const label = i18n.t(isNowFav ? 'common.card_unsave' : 'common.card_save', { title: cardTitle });
      btn.title = label;
      btn.setAttribute('aria-label', label);
      announcer.announce(i18n.t(isNowFav ? 'common.card_saved' : 'common.card_unsaved', { title: cardTitle }), 'polite');

      try {
        const rect = btn.getBoundingClientRect();
        triggerStarBurst(rect.left + rect.width / 2, rect.top + rect.height / 2);
      } catch (_) {}

      window.dispatchEvent(new CustomEvent('nexora_favorites_updated', {
        detail: { gameId, isFavorite: isNowFav }
      }));
    });
  });

  Prefetcher.observe(cards);

  if (VideoHoverController.isDesktopEligible()) {
    cards.forEach(card => {
      if (card.dataset.cardInitialized === 'true') return;
      card.dataset.cardInitialized = 'true';

      card.addEventListener('pointerenter', () => VideoHoverController.activate(card));
      card.addEventListener('pointerleave', () => VideoHoverController.detach(card));
      card.addEventListener('click', () => VideoHoverController.detach(card));
      card.addEventListener('contextmenu', () => VideoHoverController.detach(card));
    });
  }
}
