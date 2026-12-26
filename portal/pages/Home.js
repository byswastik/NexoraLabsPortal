/**
 * Nexora Home Page View (v2.0 Studio Bento Playground)
 * Content-first borderless Bento Mosaic (>85% above-the-fold playable artwork),
 * zero inline layout styles, instant category filters, and reactive shelves.
 */

import { renderLiveBand, renderNightBand } from '../components/nightBand.js';
import { GAMES_DATABASE } from '../metadata/games-db.js';
import { showToast } from '../components/Toast.js';
import { updatePageSEO } from '../metadata/seo-manager.js';
import { renderGameCard, initGameCards, playClipsOnHover, thumbnailDecoder, VideoHoverController, onFirstPicture } from '../components/GameCard.js';
import { renderResumeTile } from '../components/ResumeTile.js';
import { RecommendationEngine } from '../utils/recommendationEngine.js';
import { isSaved } from '../utils/offlineGames.js';
import { showOfflineShelf } from '../components/OfflineShelf.js';
import { isCrewCode } from '../creator/crew.js';
import { loadTodayBoard, initCrew, renderTodayGame, turnTodayGame } from '../components/TodayGame.js';
import { NEW_DAY } from '../utils/newDay.js';
import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { i18n } from '../utils/i18n.js';
import { StarRoad } from '../utils/starRoad.js';
import { part } from '../utils/part.js';
import { MONETIZATION_CONFIG } from '../config/monetization.config.js';
import { renderMakerNews, refreshMakerNews } from '../creator/makerNews.js';
import { heldRecords } from '../creator/heldRecords.js';
import { renderHomeHero, initHomeHero, loadFreshStrip, initPlayedStrip } from '../creator/homeHero.js';
import { renderJamStrip } from '../creator/jamStrip.js';

// Two wide tiles, so that sixteen games fill three even rows of six. None of them is in the banner above
const WIDE_TILES = new Set(['draw-to-smash', 'pixel-gridiron']);

function getActiveSponsoredTile() {
  const tile = MONETIZATION_CONFIG?.sponsoredTile;
  const rawUrl = String(tile?.url || '').trim();
  if (MONETIZATION_CONFIG?.zones?.homeSponsoredTile && tile?.enabled && /^https:\/\//i.test(rawUrl)) {
    return {
      title: String(tile.title || 'Featured Partner'),
      tagline: String(tile.tagline || 'Clean Direct Sponsor'),
      url: rawUrl,
      badge: String(tile.badge || 'Sponsor')
    };
  }
  return null;
}

const getCardSizeTier = (game) => (WIDE_TILES.has(game.id) ? '2x2' : '1x1');

// Someone new sees the banner's five games large already, so the tiles under it begin with the others.
// Who has played here gets their own order
function shelfOrder() {
  const sorted = RecommendationEngine.sortGamesByAffinity(GAMES_DATABASE);
  let played = [];
  try { played = JSON.parse(localStorage.getItem('nexora_recent_games') || '[]'); } catch (_) { /* nothing kept */ }
  if (Array.isArray(played) && played.length) return sorted;
  const inBanner = (g) => STAGE.some((s) => s.id === g.id);
  return [...sorted.filter((g) => !inBanner(g)), ...sorted.filter(inBanner)];
}

function renderSponsoredGridTile(tile) {
  return `
    <article class="game-card game-card--1x1 game-card--sponsored" data-card-size="1x1" data-tier="1x1">
      <a href="${escapeAttribute(tile.url)}" target="_blank" rel="sponsored noopener noreferrer" class="game-card-link" aria-label="${escapeAttribute(tile.title)} (${escapeAttribute(tile.badge)})">
        <div class="card-thumbnail-wrapper card-sponsored-surface">
          <div class="card-sponsored-badge">${escapeHtml(tile.badge)}</div>
          <div class="card-info-slide card-info-dock">
            <h3 class="card-info-title">${escapeHtml(tile.title)}</h3>
            <div class="card-info-meta">
              <span class="card-genre-pill">${escapeHtml(tile.tagline)}</span>
            </div>
          </div>
        </div>
      </a>
    </article>
  `;
}

// The first screen: a wide banner that turns through five games, with a strip to pick one.
const STAGE = ['neon-drift-3d', 'neon-knight', 'synthwave-tennis', 'grid-overload', 'glitch-dungeon'].map(id => ({ id }));

// "Find your kind of game" tiles, each with a few of its games fanned out.
const KINDS = ['racing', 'action', 'puzzle', 'arcade', '2-player'].map(id => ({ id }));

function categoryLabel(game) {
  const key = String(game.category || '').toLowerCase();
  return i18n.t(`common.categories.${key}`) || game.category;
}

function isTwoPlayer(g) {
  return String(g.category || '').toLowerCase() === '2-player'
    || (Array.isArray(g.tags) && g.tags.some(t => String(t).toLowerCase() === '2-player'))
    || Number(g.players) >= 2;
}

function lgThumb(g) {
  return String(g.thumbnail || '').replace(/\.webp$/, '-lg.webp');
}

const hp = (key, params) => i18n.t(`home_page.${key}`, params);
const sr = (key, params) => i18n.t(`star_road.${key}`, params);
const roadTitle = (m) => (m ? i18n.t(`star_road.titles.${m.id}`) : '');

// The banner art in two sizes: the large one is only fetched by wide screens with fine pixels.
const heroSet = (id) => `/hero/${id}.webp 1600w, /hero/${id}-xl.webp 2880w`;
const PLAY_ICON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';

function renderStage() {
  const picks = STAGE.map(f => ({ ...f, game: GAMES_DATABASE.find(g => g.id === f.id) })).filter(f => f.game);
  if (!picks.length) return '';
  return `
    <section class="home-stage" id="home-stage" aria-roledescription="carousel" aria-label="${escapeAttribute(hp('stage_label'))}">
      <div class="home-stage-glow" aria-hidden="true">
        ${picks.map((f, i) => `<img class="home-stage-glow-img${i === 0 ? ' is-active' : ''}" src="/glow/${escapeAttribute(f.game.id)}.webp" alt="" width="96" height="54" decoding="async">`).join('')}
      </div>
      <div class="home-stage-frame">
        ${picks.map((f, i) => {
          const g = f.game;
          const kicker = [hp(i === 0 ? 'featured' : 'top_pick'), categoryLabel(g), isTwoPlayer(g) ? hp('two_players') : ''].filter(Boolean).join(' · ');
          return `
          <a class="home-stage-slide${i === 0 ? ' is-active' : ''}" href="/game/${escapeAttribute(g.id)}" data-link data-index="${i}"
             role="group" aria-roledescription="slide" aria-label="${escapeAttribute(hp('stage_slide', { n: i + 1, total: picks.length, title: g.title }))}"${i === 0 ? '' : ' aria-hidden="true" tabindex="-1"'}>
            <img class="home-stage-img" ${i === 0 ? '' : `src="/glow/${escapeAttribute(g.id)}.webp" `}${i === 0 ? 'srcset' : 'data-srcset'}="${heroSet(escapeAttribute(g.id))}" sizes="(max-width: 900px) 90vw, 94vw" ${i === 0 ? 'src' : 'data-src'}="/hero/${escapeAttribute(g.id)}.webp" data-fallback="${escapeAttribute(lgThumb(g))}" alt="" width="1600" height="900" decoding="async"${i === 0 ? ' fetchpriority="high"' : ''}>
            <span class="home-stage-scrim" aria-hidden="true"></span>
            <span class="home-stage-copy">
              <span class="home-stage-kicker">${escapeHtml(kicker)}</span>
              <span class="home-stage-title">${escapeHtml(g.title)}</span>
              <span class="home-stage-line">${escapeHtml(hp(`lines.${g.id}`))}</span>
              <span class="home-play-btn">${PLAY_ICON} ${escapeHtml(hp('play_now'))}</span>
            </span>
          </a>`;
        }).join('')}
        <button type="button" class="home-stage-pause" id="home-stage-pause" aria-pressed="false" aria-label="${escapeAttribute(hp('pause_banner'))}">
          <svg class="home-stage-pause-icon" viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>
          <svg class="home-stage-resume-icon" viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>
        </button>
      </div>
      <div class="home-stage-rail" role="group" aria-label="${escapeAttribute(hp('stage_rail'))}">
        ${picks.map((f, i) => `
          <button type="button" class="home-stage-pick${i === 0 ? ' is-active' : ''}" data-index="${i}" aria-label="${escapeAttribute(hp('stage_show', { title: f.game.title }))}"${i === 0 ? ' aria-current="true"' : ''}>
            <img class="home-stage-pick-img" src="${escapeAttribute(f.game.thumbnail)}" alt="" width="400" height="300" decoding="async" loading="eager">
            <span class="home-stage-pick-copy">
              <span class="home-stage-pick-title">${escapeHtml(f.game.title)}</span>
              <span class="home-stage-pick-cat">${escapeHtml(categoryLabel(f.game))}</span>
            </span>
            <span class="home-stage-progress" aria-hidden="true"><span class="home-stage-progress-fill"></span></span>
          </button>`).join('')}
      </div>
    </section>
  `;
}

/** Things to send a friend: the word of the day, four games that open with their builder, one with a lap to drive, chess with a game played by links. */
const BUILDERS = [
  { id: 'word-block', art: '/build-art/word-block.webp', w: 1280, h: 400, to: 't=today' },
  { id: 'neon-drift-3d', art: '/build-art/neon-drift-3d.svg', w: 880, h: 440 },
  { id: 'glitch-dungeon', art: '/build-art/glitch-dungeon.webp', w: 960, h: 480 },
  { id: 'draw-to-smash', art: '/build-art/draw-to-smash.webp', w: 960, h: 450 },
  { id: 'laser-path', art: '/build-art/laser-path.webp', w: 960, h: 480 },
  { id: 'cyber-drifter-2099', art: '/build-art/cyber-drifter-2099.webp', w: 960, h: 480 },
  { id: 'neon-chess', art: '/build-art/neon-chess.webp', w: 900, h: 480 }
];

/** Whether this browser has found today's word, and on how many days in a row; days turn over with the clock of the game. */
function wordOfTheDay() {
  let kept = null;
  try { kept = JSON.parse(localStorage.getItem('nexora_store_word-block_word_block_day')); } catch (_) { /* never looked for one */ }
  const day = Math.floor(Date.now() / 864e5), last = Number(kept?.last) || 0;
  return { done: last === day, streak: last >= day - 1 ? Math.min(9999, Math.floor(Number(kept?.streak)) || 0) : 0 };
}

function renderBuilders() {
  const cards = BUILDERS.filter(b => GAMES_DATABASE.some(g => g.id === b.id));
  if (!cards.length) return '';
  const word = wordOfTheDay();
  return `
    <section class="home-build" aria-labelledby="home-build-title">
      <h2 class="home-kinds-title" id="home-build-title">${escapeHtml(hp('build.title'))}</h2>
      <p class="home-build-sub">${escapeHtml(hp('build.sub'))}</p>
      <ul class="home-build-row">
        ${cards.map(b => `
          <li>
            <a class="home-build-card" data-game="${escapeAttribute(b.id)}" href="/game/${escapeAttribute(b.id)}?${b.to || 'build=1'}" data-link>
              <img class="home-build-art" src="${escapeAttribute(b.art)}" alt="" width="${b.w}" height="${b.h}" loading="lazy" decoding="async">
              <span class="home-build-copy">
                <span class="home-build-name">${escapeHtml(hp(`build.${b.id}.title`))}</span>
                ${b.to && word.streak > 1 ? `<span class="home-build-streak">${escapeHtml(hp(`build.${b.id}.row`, { count: i18n.formatNumber(word.streak) }))}</span>` : ''}
                <span class="home-build-text">${escapeHtml(hp(`build.${b.id}.${b.to && word.done ? 'done' : 'text'}`))}</span>
                <span class="home-build-open">${escapeHtml(hp(`build.${b.id}.open`))}</span>
              </span>
            </a>
          </li>`).join('')}
      </ul>
      <ul class="builds-grid builds-grid--row builds-grid--home" id="home-builds" hidden></ul>
      <a class="home-build-all" href="/builds" data-link>${escapeHtml(i18n.t('builds.see'))}</a>
    </section>`;
}

/** Six games for two people beside each other; each card opens its game with both already in it. */
const DUO = ['stickman-rope', 'grid-overload', 'cyber-drifter-2099', 'retro-blocks', 'synthwave-tennis', 'neon-chess'];

function renderDuo() {
  const games = DUO.map(id => GAMES_DATABASE.find(g => g.id === id)).filter(Boolean);
  if (!games.length) return '';
  return `
    <section class="home-duo" aria-labelledby="home-duo-title">
      <div class="section-title">
        <h2 class="section-title-group" id="home-duo-title"><span class="home-duo-dots" aria-hidden="true"></span>${escapeHtml(hp('duo.title'))}</h2>
        <a class="home-duo-all" href="/category/2-player" data-link>${escapeHtml(hp('duo.all'))}</a>
      </div>
      <p class="home-build-sub">${escapeHtml(hp('duo.sub'))}</p>
      <ul class="home-duo-row">
        ${games.map(g => `
          <li>
            <a class="home-duo-card" href="/game/${escapeAttribute(g.id)}?two=1" data-link data-clip="/duo/${escapeAttribute(g.id)}.webm">
              <span class="card-media-box"><img class="home-duo-art" src="/duo/${escapeAttribute(g.id)}.webp" alt="" width="640" height="400" loading="lazy" decoding="async"></span>
              <span class="home-duo-copy">
                <span class="home-duo-name">${escapeHtml(hp(`duo.${g.id}`))}</span>
                <span class="home-duo-game">${escapeHtml(g.title)}</span>
              </span>
            </a>
          </li>`).join('')}
      </ul>
      ${renderNightBand()}
      ${renderLiveBand()}
    </section>`;
}

function renderKinds() {
  const tiles = KINDS.map(k => {
    const games = GAMES_DATABASE.filter(g => k.id === '2-player' ? isTwoPlayer(g) : String(g.category || '').toLowerCase() === k.id);
    return { ...k, games };
  }).filter(k => k.games.length);
  if (!tiles.length) return '';
  return `
    <section class="home-kinds" aria-labelledby="home-kinds-title">
      <h2 class="home-kinds-title" id="home-kinds-title">${escapeHtml(hp('kinds_title'))}</h2>
      <ul class="home-kinds-row">
        ${tiles.map(k => `
          <li>
            <a class="home-kind" data-kind="${escapeAttribute(k.id)}" href="/category/${escapeAttribute(k.id)}" data-link>
              <span class="home-kind-fan" aria-hidden="true">
                ${k.games.slice(0, 3).map(g => `<img class="home-kind-card" src="${escapeAttribute(g.thumbnail)}" alt="" width="400" height="300" fetchpriority="low" decoding="async">`).join('')}
              </span>
              <span class="home-kind-copy">
                <span class="home-kind-label">${escapeHtml(hp(`kinds.${k.id}.label`))}</span>
                <span class="home-kind-blurb">${escapeHtml(hp(`kinds.${k.id}.blurb`))}</span>
                <span class="home-kind-count">${escapeHtml(hp('games_count', { count: k.games.length }))}</span>
              </span>
            </a>
          </li>`).join('')}
      </ul>
    </section>
  `;
}

const STAR_PATH = '<path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/>';
const STAR_ROAD_STARTERS = ['water-sort', 'retro-blocks', 'cyber-drifter-2099'];

// Star Road: one star count across every built-in game, kept on this device.
function renderStarRoad() {
  const byId = new Map(GAMES_DATABASE.map(g => [g.id, g]));
  const played = StarRoad.games().filter(r => byId.has(r.id) && r.max > 0);
  const total = played.reduce((a, r) => a + r.stars, 0);
  const star = `<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">${STAR_PATH}</svg>`;

  if (!total) {
    const starters = STAR_ROAD_STARTERS.map(id => byId.get(id)).filter(Boolean);
    return `
    <section class="star-road star-road--new" aria-labelledby="star-road-title">
      <div class="star-road-copy">
        <h2 class="star-road-title" id="star-road-title">${star}<span>${escapeHtml(sr('name'))}</span></h2>
        <p class="star-road-line">${escapeHtml(sr('intro'))}</p>
      </div>
      <ul class="star-road-games">
        ${starters.map(g => `
          <li><a class="star-road-game" href="/game/${escapeAttribute(g.id)}" data-link>
            <img src="${escapeAttribute(g.thumbnail)}" alt="" width="400" height="300" loading="lazy" decoding="async">
            <span class="star-road-game-name">${escapeHtml(g.title)}</span>
            <span class="star-road-game-stars">${escapeHtml(sr('start_here'))}</span>
          </a></li>`).join('')}
      </ul>
    </section>`;
  }

  const { current, next } = StarRoad.milestone(total);
  const from = current ? current.stars : 0;
  const pct = next ? Math.max(4, Math.min(100, Math.round(((total - from) / (next.stars - from)) * 100))) : 100;
  const unplayed = GAMES_DATABASE.filter(g => !played.some(r => r.id === g.id));
  return `
    <section class="star-road" aria-labelledby="star-road-title">
      <div class="star-road-copy">
        <h2 class="star-road-title" id="star-road-title">${star}<span>${escapeHtml(sr('name'))}</span><span class="star-road-total">${total}</span></h2>
        <p class="star-road-line">${current ? `${escapeHtml(roadTitle(current))}. ` : ''}${escapeHtml(next ? sr('more_for', { count: next.stars - total, title: roadTitle(next) }) : sr('all_titles'))}</p>
        <div class="star-road-bar" role="progressbar" aria-label="${escapeAttribute(sr('progress_label'))}" aria-valuemin="${from}" aria-valuemax="${next ? next.stars : total}" aria-valuenow="${total}">
          <span class="star-road-bar-fill" data-pct="${pct}"></span>
        </div>
        ${unplayed.length ? `<p class="star-road-hint">${escapeHtml(sr('hint', { count: unplayed.length }))}</p>` : ''}
      </div>
      <ul class="star-road-games">
        ${played.slice(0, 6).map(r => {
          const g = byId.get(r.id);
          return `
          <li><a class="star-road-game" href="/game/${escapeAttribute(g.id)}" data-link aria-label="${escapeAttribute(sr('game_aria', { title: g.title, stars: r.stars, max: r.max }))}">
            <img src="${escapeAttribute(g.thumbnail)}" alt="" width="400" height="300" loading="lazy" decoding="async">
            <span class="star-road-game-name">${escapeHtml(g.title)}</span>
            <span class="star-road-game-stars">${star}${r.stars}/${r.max}</span>
          </a></li>`;
        }).join('')}
        ${unplayed.slice(0, Math.max(0, 6 - Math.min(6, played.length))).map(g => `
          <li><a class="star-road-game star-road-game--new" href="/game/${escapeAttribute(g.id)}" data-link aria-label="${escapeAttribute(sr('no_stars_aria', { title: g.title }))}">
            <img src="${escapeAttribute(g.thumbnail)}" alt="" width="400" height="300" loading="lazy" decoding="async">
            <span class="star-road-game-name">${escapeHtml(g.title)}</span>
            <span class="star-road-game-stars">${escapeHtml(sr('no_stars'))}</span>
          </a></li>`).join('')}
      </ul>
    </section>`;
}

const FILM_DELAY = 1500; // the drawn picture and the title get the first look

function createStageFilm(stage, slides) {
  const idle = { show() {}, hold() {}, stop() {} };
  if (typeof window === 'undefined' || !VideoHoverController.isDesktopEligible()) return idle;
  const line = navigator.connection && navigator.connection.effectiveType;
  if (line && line !== '4g') return idle;
  const probe = document.createElement('video');
  if (typeof probe.canPlayType !== 'function' || !probe.canPlayType('video/webm; codecs="vp9"')) return idle;

  let video = null;
  let timer = 0;
  let held = false;
  let inView = true;
  let current = 0;
  const clear = () => {
    clearTimeout(timer);
    if (!video) return;
    video.pause();
    video.removeAttribute('src');
    video.load();
    video.remove();
    video = null;
  };
  const start = () => {
    clear();
    if (held || !inView || document.hidden) return;
    timer = setTimeout(() => {
      const slide = slides[current];
      const img = slide && slide.querySelector('.home-stage-img');
      const id = slide && (slide.getAttribute('href') || '').split('/').pop();
      if (!img || !id || !stage.isConnected) return;
      const v = document.createElement('video');
      v.className = 'home-stage-film';
      v.muted = true;
      v.defaultMuted = true;
      v.loop = true;
      v.playsInline = true;
      v.setAttribute('muted', '');
      v.setAttribute('playsinline', '');
      v.setAttribute('aria-hidden', 'true');
      // Shown once a picture has really been drawn: "playing" can come a moment before the first one
      onFirstPicture(v, () => v.classList.add('is-playing'));
      v.addEventListener('error', () => v.remove(), { once: true });
      v.src = `/trailers/${encodeURIComponent(id)}.webm`;
      img.after(v);
      video = v;
      v.play()?.catch?.(() => {});
    }, FILM_DELAY);
  };
  // Off screen or in a hidden tab the film stops, so it never costs a frame of the page below
  const watcher = typeof IntersectionObserver === 'function'
    ? new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting === inView) return;
      inView = entry.isIntersecting;
      if (inView) start(); else clear();
    }, { threshold: 0.25 })
    : null;
  const onHidden = () => { if (document.hidden) clear(); else start(); };
  let begun = false;
  const begin = () => {
    begun = true;
    watcher?.observe(stage);
    document.addEventListener('visibilitychange', onHidden);
    start();
  };
  if (document.readyState === 'complete') begin();
  else window.addEventListener('load', begin, { once: true });

  return {
    show(i) { current = i; if (begun) start(); },
    hold(on) { held = on; if (on) video?.pause(); else if (video) video.play()?.catch?.(() => {}); else if (begun) start(); },
    stop() {
      clear();
      window.removeEventListener('load', begin);
      document.removeEventListener('visibilitychange', onHidden);
      watcher?.disconnect();
    }
  };
}

// Turns the banner: advances when the active progress bar finishes its CSS animation,
// so hovering, focusing or pausing (which pause the animation) also pause the turn.
function initStage() {
  const stage = document.getElementById('home-stage');
  if (!stage) return () => {};
  const slides = Array.from(stage.querySelectorAll('.home-stage-slide'));
  const picks = Array.from(stage.querySelectorAll('.home-stage-pick'));
  const glows = Array.from(stage.querySelectorAll('.home-stage-glow-img'));
  const pauseBtn = document.getElementById('home-stage-pause');
  let index = 0;

  const stageImgs = Array.from(stage.querySelectorAll('.home-stage-img'));
  stageImgs.forEach(img => {
    img.addEventListener('error', () => {
      const fb = img.getAttribute('data-fallback');
      img.removeAttribute('srcset');
      if (fb && img.getAttribute('src') !== fb) img.setAttribute('src', fb);
    }, { once: true });
  });

  // Only the first banner picture loads with the page; each later one is fetched
  // just before its turn, so the first screen stays light.
  const load = (i) => {
    const img = stageImgs[i];
    const src = img && img.getAttribute('data-src');
    if (!src) return;
    img.setAttribute('srcset', img.getAttribute('data-srcset') || '');
    img.setAttribute('src', src);
    img.removeAttribute('data-src');
  };
  const warmNext = () => load((index + 1) % stageImgs.length);
  const first = stageImgs[0];
  let warmTimer = 0;
  const scheduleWarm = () => { warmTimer = setTimeout(warmNext, 1200); };
  if (first && !first.complete) first.addEventListener('load', scheduleWarm, { once: true });
  else scheduleWarm();

  // On a computer the banner comes alive: a short silent film of the real game fades in over
  // the picture. Nothing is fetched on phones, on slow or metered lines, or before the page is done.
  const film = createStageFilm(stage, slides);

  const show = (next) => {
    const n = slides.length;
    index = ((next % n) + n) % n;
    load(index);
    load((index + 1) % n);
    slides.forEach((s, i) => {
      const on = i === index;
      s.classList.toggle('is-active', on);
      if (on) { s.removeAttribute('aria-hidden'); s.removeAttribute('tabindex'); }
      else { s.setAttribute('aria-hidden', 'true'); s.setAttribute('tabindex', '-1'); }
    });
    picks.forEach((p, i) => {
      const on = i === index;
      p.classList.toggle('is-active', on);
      if (on) p.setAttribute('aria-current', 'true'); else p.removeAttribute('aria-current');
    });
    glows.forEach((g, i) => g.classList.toggle('is-active', i === index));
    film.show(index);
  };

  const onPick = (e) => {
    const btn = e.target.closest('.home-stage-pick');
    if (!btn) return;
    show(Number(btn.dataset.index) || 0);
  };
  const onEnd = (e) => {
    if (!e.target.classList || !e.target.classList.contains('home-stage-progress-fill')) return;
    if (!e.target.closest('.home-stage-pick.is-active')) return;
    show(index + 1);
  };
  const onKey = (e) => {
    if (!e.target.closest('.home-stage-rail')) return;
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    show(index + (e.key === 'ArrowRight' ? 1 : -1));
    picks[index]?.focus();
  };
  const onPause = () => {
    const paused = !stage.classList.contains('is-paused');
    stage.classList.toggle('is-paused', paused);
    pauseBtn.setAttribute('aria-pressed', paused ? 'true' : 'false');
    pauseBtn.setAttribute('aria-label', hp(paused ? 'resume_banner' : 'pause_banner'));
    film.hold(paused);
  };

  // Swipe on touch screens; a swipe must not also open the game underneath.
  let sx = 0, sy = 0, swiped = false;
  const onTouchStart = (e) => { const t = e.touches[0]; sx = t.clientX; sy = t.clientY; swiped = false; };
  const onTouchEnd = (e) => {
    const t = e.changedTouches[0];
    const dx = t.clientX - sx, dy = t.clientY - sy;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.3) { swiped = true; show(index + (dx < 0 ? 1 : -1)); }
  };
  const onClickCapture = (e) => {
    if (swiped && e.target.closest('.home-stage-slide')) { e.preventDefault(); e.stopPropagation(); swiped = false; }
  };

  const frame = stage.querySelector('.home-stage-frame');
  stage.addEventListener('click', onPick);
  stage.addEventListener('animationend', onEnd);
  stage.addEventListener('keydown', onKey);
  pauseBtn?.addEventListener('click', onPause);
  frame?.addEventListener('touchstart', onTouchStart, { passive: true });
  frame?.addEventListener('touchend', onTouchEnd, { passive: true });
  frame?.addEventListener('click', onClickCapture, true);

  film.show(0);

  return () => {
    film.stop();
    clearTimeout(warmTimer);
    first?.removeEventListener('load', scheduleWarm);
    stage.removeEventListener('click', onPick);
    stage.removeEventListener('animationend', onEnd);
    stage.removeEventListener('keydown', onKey);
    pauseBtn?.removeEventListener('click', onPause);
    frame?.removeEventListener('touchstart', onTouchStart);
    frame?.removeEventListener('touchend', onTouchEnd);
    frame?.removeEventListener('click', onClickCapture, true);
  };
}

// The row "What you've built" comes only for a player who has something in it, so a first visit fetches none of it
function loadBuiltRow() {
  const section = document.getElementById('home-built');
  try {
    if (!section || !['retro-blocks_city_floors', 'word-block_word_block_library', 'laser-path_laser_path_stars', 'water-sort_level_stars', 'neon-chess_neon_chess_beaten'].some((key) => localStorage.getItem(`nexora_store_${key}`))) return;
  } catch (_) { return; }
  import('../components/BuiltRow.js').then((m) => m.showBuiltRow(section)).catch(() => {});
}

export class HomeView {
  constructor(params, router) {
    this.params = params;
    this.router = router;
    const savedHistoryState = (typeof window !== 'undefined' ? window.history.state : null) || {};
    this.visibleCount = (savedHistoryState.visibleCount && savedHistoryState.visibleCount >= 24) ? savedHistoryState.visibleCount : 24;
  }

  async render() {
    const sortedGames = shelfOrder();
    const gamesToShow = sortedGames.slice(0, this.visibleCount);
    const hasMore = sortedGames.length > this.visibleCount;
    const sponsoredTile = getActiveSponsoredTile();
    const gameCardsMarkup = gamesToShow.map((game, i) => {
      const cardSize = getCardSizeTier(game);
      return renderGameCard(game, { staggerIndex: i, cardSize });
    }).join('') + (sponsoredTile ? renderSponsoredGridTile(sponsoredTile) : '');

    let recentGameIds = [];
    let favoriteGameIds = [];
    try {
      recentGameIds = JSON.parse(localStorage.getItem('nexora_recent_games') || '[]');
      favoriteGameIds = JSON.parse(localStorage.getItem('nexora_favorites') || '[]');
      // A stored value that is valid JSON but not a list ("null", "{}") would crash the home page.
      if (!Array.isArray(recentGameIds)) recentGameIds = [];
      if (!Array.isArray(favoriteGameIds)) favoriteGameIds = [];
    } catch (_) {
      recentGameIds = [];
      favoriteGameIds = [];
    }

    const recentGames = recentGameIds.map(id => GAMES_DATABASE.find(g => g.id === id)).filter(Boolean);
    const favoriteGames = favoriteGameIds.map(id => GAMES_DATABASE.find(g => g.id === id)).filter(Boolean);
    const hasRecents = recentGames.length > 0;
    const hasFavs = favoriteGames.length > 0;

    const recentMarkup = hasRecents
      ? recentGames.map(g => renderResumeTile(g)).join('')
      : '';

    const favoritesMarkup = hasFavs
      ? favoriteGames.map(g => renderResumeTile(g)).join('')
      : '';

    const categories = ['racing', 'action', 'puzzle', 'arcade', '2-player'];
    const catCounts = {
      action: GAMES_DATABASE.filter(g => g.category === 'action').length,
      racing: GAMES_DATABASE.filter(g => g.category === 'racing').length,
      puzzle: GAMES_DATABASE.filter(g => g.category === 'puzzle').length,
      arcade: GAMES_DATABASE.filter(g => g.category === 'arcade').length,
      '2-player': GAMES_DATABASE.filter(g => g.category === '2-player' || (Array.isArray(g.tags) && g.tags.includes('2-player')) || Number(g.players) >= 2).length
    };

    const filterPillsMarkup = `
      <div class="bento-filter-bar">
        <div class="filter-pills" role="group" aria-label="${escapeAttribute(i18n.t('home_page.filter_aria'))}">
          <button type="button" class="category-pill-tab active" data-cat="all" aria-pressed="true">
            <span>${escapeHtml(i18n.t('home.all_games') || 'All Games')}</span>
            <span class="cat-pill-count">${GAMES_DATABASE.length}</span>
          </button>
          ${categories.map(cat => `
            <button type="button" class="category-pill-tab" data-cat="${cat}" aria-pressed="false">
              <span>${escapeHtml((cat === '2-player' ? i18n.t('navigation.two_player') : i18n.t(`common.categories.${cat}`)) || cat)}</span>
              <span class="cat-pill-count">${catCounts[cat] || 0}</span>
            </button>
          `).join('')}
          <button type="button" id="pill-filter-offline" class="category-pill-tab" data-cat="offline" aria-pressed="false">
            <span>${escapeHtml(i18n.t('home.offline_vault'))}</span>
          </button>
        </div>
        <button type="button" id="home-cmd-palette-btn" class="category-pill-tab home-cmd-trigger" aria-haspopup="dialog" aria-expanded="false" aria-controls="command-palette-modal" aria-label="${escapeAttribute(i18n.t('header.command_palette_aria'))}">
          <span>${(typeof navigator !== 'undefined' && /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent || '')) ? '⌘K' : 'Ctrl K'}</span>
          <span>${escapeHtml(i18n.t('header.search_short'))}</span>
        </button>
      </div>
    `;

    const shelvesMarkup = `
      <div class="discovery-shelves-container${hasRecents || hasFavs ? '' : ' hidden'}">
        <section class="carousel-shelf${hasRecents ? '' : ' hidden'}" id="shelf-recent" data-shelf="recent">
          <div class="shelf-header">
            <div class="shelf-title">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>
              <span id="shelf-recent-title">${escapeHtml(i18n.t('home.jump_back_in'))}</span>
              <span class="shelf-pill-badge" id="shelf-recent-badge">${recentGames.length}</span>
            </div>
            ${recentGames.length > 5 ? `
            <div class="shelf-actions">
              <button type="button" class="shelf-nav-btn shelf-prev" data-target="shelf-recent-track" aria-label="${escapeAttribute(i18n.t('common.previous'))}">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z"/></svg>
              </button>
              <button type="button" class="shelf-nav-btn shelf-next" data-target="shelf-recent-track" aria-label="${escapeAttribute(i18n.t('common.next'))}">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z"/></svg>
              </button>
            </div>
            ` : ''}
          </div>
          <div class="shelf-track" id="shelf-recent-track">
            ${recentMarkup}
          </div>
        </section>

        <section class="carousel-shelf${hasFavs ? '' : ' hidden'}" id="shelf-favorites" data-shelf="favorites">
          <div class="shelf-header">
            <div class="shelf-title">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
              <span>${escapeHtml(i18n.t('home.favorites'))}</span>
              <span class="shelf-pill-badge" id="shelf-favorites-badge">${favoriteGames.length}</span>
            </div>
            ${favoriteGames.length > 5 ? `
            <div class="shelf-actions">
              <button type="button" class="shelf-nav-btn shelf-prev" data-target="shelf-fav-track" aria-label="${escapeAttribute(i18n.t('common.previous'))}">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z"/></svg>
              </button>
              <button type="button" class="shelf-nav-btn shelf-next" data-target="shelf-fav-track" aria-label="${escapeAttribute(i18n.t('common.next'))}">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z"/></svg>
              </button>
            </div>
            ` : ''}
          </div>
          <div class="shelf-track" id="shelf-fav-track">
            ${favoritesMarkup}
          </div>
        </section>
      </div>
    `;

    return `
      <div class="page-container home-page">
        <div class="home-intro">
          <h1 class="home-intro-title">${escapeHtml(hp('intro_title'))}</h1>
          <p class="home-intro-sub">${escapeHtml(hp('intro_sub'))}</p>
        </div>

        ${renderStage()}

        ${renderMakerNews()}
        <div id="record-news"></div>

        ${shelvesMarkup}

        ${hasRecents ? renderTodayGame() : ''}

        <section class="home-fresh-strip hidden" id="home-played-strip" aria-labelledby="home-played-title">
          <div class="section-title">
            <h2 class="section-title-group" id="home-played-title">${escapeHtml(hp('played_title'))}</h2>
            <button type="button" class="player-tag" id="home-played-clear">${escapeHtml(hp('played_clear'))}</button>
          </div>
          <div class="shelf-track" id="home-played-track"></div>
        </section>

        <div class="section-title home-starter-title">
          <h2 class="section-title-group">${escapeHtml(hp('all_games'))}</h2>
          <span class="section-meta-count">${escapeHtml(hp('all_games_meta', { count: GAMES_DATABASE.length }))}</span>
        </div>

        ${filterPillsMarkup}

        <div class="home-offline hidden" id="home-offline" role="status"></div>
        <div class="game-grid" id="home-game-grid">
          ${gameCardsMarkup}
        </div>

        ${hasMore ? `
          <div class="load-more-wrapper">
            <button type="button" class="btn-cyber-3d" id="load-more-btn">
              ${escapeHtml(i18n.t('home.load_more'))}
              <span class="cat-pill-count">(${sortedGames.length - this.visibleCount})</span>
            </button>
          </div>
        ` : ''}

        <section class="home-built hidden" id="home-built" aria-labelledby="home-built-title">
          <div class="section-title"><h2 class="section-title-group" id="home-built-title">${escapeHtml(i18n.t('built.title'))}</h2></div>
          <p class="home-built-sub">${escapeHtml(i18n.t('built.sub'))}</p>
          <div class="built-row"></div>
        </section>

        ${hasRecents ? '' : renderTodayGame()}

        ${renderDuo()}

        ${renderBuilders()}

        ${renderKinds()}

        ${renderStarRoad()}

        ${renderJamStrip()}

        <section class="home-fresh-strip hidden" id="home-fresh-strip" aria-labelledby="home-fresh-title">
          <div class="section-title">
            <h2 class="section-title-group" id="home-fresh-title">${escapeHtml(hp('fresh_title'))}</h2>
            <a href="/explore" data-link class="player-tag">${escapeHtml(hp('see_all'))}</a>
          </div>
          <div class="ugc-row" id="home-fresh-track"></div>
        </section>

        ${renderHomeHero()}
      </div>
    `;
  }

  init(options = {}) {
    const { isPopState = false } = options;
    if (!isPopState) {
      const viewport = document.querySelector('.main-viewport');
      if (viewport) viewport.scrollTop = 0;
    }

    const grid = document.querySelector('.game-grid');
    if (grid) initGameCards(grid);
    playClipsOnHover(document.querySelectorAll('.home-duo-card'));

    const roadFill = document.querySelector('.star-road-bar-fill');
    if (roadFill) {
      const pct = Math.max(0, Math.min(100, Number(roadFill.dataset.pct) || 0));
      roadFill.style.setProperty('--road-fill', String(pct / 100));
    }

    this._shelfNavHandler = (e) => {
      const btn = e.target.closest('.shelf-nav-btn');
      if (!btn) return;
      e.preventDefault();
      const track = document.getElementById(btn.dataset.target);
      if (!track) return;
      const isRtl = (typeof document !== 'undefined' && document.documentElement.dir === 'rtl') ||
        (typeof i18n !== 'undefined' && i18n.isRTL());
      const scrollAmount = (btn.classList.contains('shelf-prev') ? -340 : 340) * (isRtl ? -1 : 1);
      track.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    };
    document.addEventListener('click', this._shelfNavHandler);

    this._onFavoritesUpdated = () => this._refreshFavoritesShelf();
    window.addEventListener('nexora_favorites_updated', this._onFavoritesUpdated);
    this._onRecentUpdated = () => this._refreshRecentShelf();
    window.addEventListener('nexora_recent_updated', this._onRecentUpdated);

    this._bindLoadMore();

    this._stageCleanup = initStage();
    this._heroCleanup = initHomeHero(this.router);
    this._playedCleanup = initPlayedStrip();
    loadBuiltRow();
    loadFreshStrip();
    refreshMakerNews();
    if (Object.keys(heldRecords().held).length) part(() => import('../creator/lostRecords.js')).then((m) => m.showLostRecords(document.getElementById('record-news'))).catch(() => {});
    loadTodayBoard();
    this._onNewDay = () => turnTodayGame();
    window.addEventListener(NEW_DAY, this._onNewDay);
    // An invite link to a crew (/crew/CODE); it opens once, and the page behind it is the home page
    const [, invited] = window.location.pathname.match(/\/crew\/([^/]+)\/?$/) || [];
    if (invited) {
      try { window.history.replaceState({ ...(window.history.state || {}) }, '', window.location.pathname.replace(/crew\/[^/]+\/?$/, '')); } catch (_) {}
    }
    this._crewCleanup = initCrew(isCrewCode(invited) ? invited : '');

    // What players built lately: asked for only when somebody scrolls that far
    const section = document.querySelector('.home-build');
    if (section && typeof IntersectionObserver === 'function') {
      this._buildsWatch = new IntersectionObserver((seen) => {
        if (!seen.some((s) => s.isIntersecting)) return;
        this._buildsWatch.disconnect();
        part(() => import('../components/buildCards.js')).then((m) => m.fillHome(document.getElementById('home-builds'))).catch(() => {});
      }, { rootMargin: '200px' });
      this._buildsWatch.observe(section);
    }

    updatePageSEO(
      'NexoraPlay | Free browser games, and a home for games you made with AI',
      'Play free browser games with no download: racing, puzzle, action and 2-player games. Made a game with Claude, ChatGPT or Gemini? Drop the HTML file and get a link to share.',
      {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: 'NexoraPlay',
        url: 'https://nexoraplay.pages.dev',
        potentialAction: {
          '@type': 'SearchAction',
          target: 'https://nexoraplay.pages.dev/search?q={search_term_string}',
          'query-input': 'required name=search_term_string'
        }
      }
    );

    const homeCmdBtn = document.getElementById('home-cmd-palette-btn');
    if (homeCmdBtn) {
      homeCmdBtn.addEventListener('click', () => {
        if (window.commandPalette) window.commandPalette.open();
        else if (typeof window.openCommandPalette === 'function') window.openCommandPalette();
      });
    }

    if (typeof window !== 'undefined' && window.location && window.location.pathname.endsWith('/create')) {
      const shared = new URLSearchParams(window.location.search).has('shared');
      setTimeout(async () => {
        if (shared) {
          window.history.replaceState(window.history.state, '', window.location.pathname);
          const input = await import('../creator/sharedGame.js').then((m) => m.takeShared()).catch(() => null);
          if (input && window.bringGame) return window.bringGame(input);
        }
        if (window.cartridgeStudioModal) window.cartridgeStudioModal.open();
        else if (typeof window.openCartridgeStudio === 'function') window.openCartridgeStudio();
      }, 60);
    }

    const pills = document.querySelectorAll('.filter-pills .category-pill-tab[data-cat]');
    const applyCategoryFilter = (cat, { persist = true } = {}) => {
      const targetPill = Array.from(pills).find(p => p.dataset.cat === cat) || Array.from(pills).find(p => p.dataset.cat === 'all');
      const resolvedCat = targetPill ? targetPill.dataset.cat : 'all';

      pills.forEach(p => {
        const isCurrent = p.dataset.cat === resolvedCat;
        p.classList.toggle('active', isCurrent);
        p.setAttribute('aria-pressed', isCurrent ? 'true' : 'false');
      });

      if (persist) {
        try {
          const state = (typeof window !== 'undefined' ? window.history.state : null) || {};
          window.history.replaceState({ ...state, activeCategory: resolvedCat }, '', window.location.href);
        } catch (_) {}
        try {
          if (typeof sessionStorage !== 'undefined') {
            if (resolvedCat === 'all') sessionStorage.removeItem('nexora_home_active_cat');
            else sessionStorage.setItem('nexora_home_active_cat', resolvedCat);
          }
        } catch (_) {}
      }

      const sortedCatalog = shelfOrder();
      let filtered;
      if (resolvedCat === 'all') {
        filtered = sortedCatalog;
      } else if (resolvedCat === '2-player') {
        filtered = sortedCatalog.filter(g =>
          String(g.category || '').toLowerCase() === '2-player' ||
          (Array.isArray(g.tags) && g.tags.some(t => t.toLowerCase() === '2-player')) ||
          Number(g.players) >= 2
        );
      } else if (resolvedCat === 'offline') {
        filtered = sortedCatalog.filter(g => isSaved(g.id));
      } else {
        filtered = sortedCatalog.filter(g => g.category.toLowerCase() === resolvedCat.toLowerCase());
      }

      const shelf = document.getElementById('home-offline');
      if (shelf) {
        if (resolvedCat === 'offline') showOfflineShelf(shelf, () => { if (this._shownCat === 'offline') applyCategoryFilter('offline', { persist: false }); });
        else shelf.classList.add('hidden');
      }
      this._shownCat = resolvedCat;

      const homeGrid = document.getElementById('home-game-grid');
      if (homeGrid) {
        if (resolvedCat === 'offline' && filtered.length === 0) {
          homeGrid.innerHTML = `
            <div class="glass-panel empty-state-panel">
              <h2 class="player-section-subhead">${escapeHtml(i18n.t('home.offline_empty_title'))}</h2>
              <p class="player-sheet-body">${escapeHtml(i18n.t('home.offline_empty_body'))}</p>
            </div>
          `;
          document.querySelector('.load-more-wrapper')?.classList.toggle('hidden', true);
          return;
        }
        homeGrid.innerHTML = filtered.slice(0, resolvedCat === 'all' ? this.visibleCount : filtered.length)
          .map((game, idx) => {
            const cardSize = (resolvedCat === 'all') ? getCardSizeTier(game) : '1x1';
            return renderGameCard(game, { staggerIndex: idx, cardSize });
          }).join('');
        initGameCards(homeGrid);
      }

      const loadMoreWrapper = document.querySelector('.load-more-wrapper');
      if (loadMoreWrapper) {
        loadMoreWrapper.classList.toggle('hidden', !(resolvedCat === 'all' && this.visibleCount < GAMES_DATABASE.length));
      }
    };

    pills.forEach(pill => {
      pill.addEventListener('click', (e) => {
        e.preventDefault();
        applyCategoryFilter(pill.dataset.cat, { persist: true });
      });
    });

    if (isPopState) {
      let restoredCat = null;
      try {
        restoredCat = window.history.state?.activeCategory ||
          (typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('nexora_home_active_cat') : null);
      } catch (_) {}
      if (restoredCat && restoredCat !== 'all') {
        applyCategoryFilter(restoredCat, { persist: false });
      }
    } else {
      try {
        if (typeof sessionStorage !== 'undefined') sessionStorage.removeItem('nexora_home_active_cat');
      } catch (_) {}
    }

    try {
      const urlParams = new URLSearchParams(window.location.search);
      const hash = window.location.hash;
      if (urlParams.get('filter') === 'offline' || hash === '#vault') {
        const offlinePill = document.getElementById('pill-filter-offline') || document.querySelector('.category-pill-tab[data-cat="offline"]');
        if (offlinePill) offlinePill.click();
      }
      if (urlParams.get('action') === 'quests') {
        if (!isPopState) {
          try { window.history.replaceState({ ...(window.history.state || {}) }, '', '/'); } catch (_) {}
        }
        setTimeout(() => {
          if (window.dailyQuestsModal?.open) window.dailyQuestsModal.open();
          else if (typeof window.openDailyQuests === 'function') window.openDailyQuests();
          else document.getElementById('header-quests-badge')?.click();
        }, 300);
      }
      if (urlParams.get('action') === 'shuffle') {
        if (!isPopState) {
          try { window.history.replaceState({ ...(window.history.state || {}) }, '', '/'); } catch (_) {}
        }
        // The "Play a random game" shortcut of the installed app: any game but the one played last
        let last = '';
        try { last = JSON.parse(localStorage.getItem('nexora_recent_games') || '[]')[0] || ''; } catch (_) { /* no list yet */ }
        const pool = GAMES_DATABASE.filter(g => g.id !== last);
        const pick = pool[Math.floor(Math.random() * pool.length)];
        showToast(i18n.t('mobile_nav.shuffle_toast', { title: pick.title }));
        setTimeout(() => {
          if (this.router?.navigateTo) this.router.navigateTo(`/game/${pick.id}`);
          else window.location.href = `/game/${pick.id}`;
        }, 0);
      }
      if (!isPopState && urlParams.get('action') === 'favorites') {
        try { window.history.replaceState({ ...(window.history.state || {}) }, '', '/'); } catch (_) {}
        if (this.router?.navigateTo) this.router.navigateTo('/favorites');
        else window.location.href = '/favorites';
      }
    } catch (_) {}
  }

  _bindLoadMore() {
    const btn = document.getElementById('load-more-btn');
    if (!btn) return;
    btn.addEventListener('click', () => {
      const prevCount = this.visibleCount;
      this.visibleCount = Math.min(this.visibleCount + 24, GAMES_DATABASE.length);
      try {
        window.history.replaceState({ ...(window.history.state || {}), visibleCount: this.visibleCount }, '', window.location.href);
      } catch (_) {}

      const sortedGames = shelfOrder();
      const newGames = sortedGames.slice(prevCount, this.visibleCount);
      const grid = document.querySelector('.game-grid');
      if (grid && newGames.length) {
        const fragment = document.createRange().createContextualFragment(
          newGames.map((game, i) => {
            const cardSize = getCardSizeTier(game);
            return renderGameCard(game, { staggerIndex: i, cardSize });
          }).join('')
        );
        grid.appendChild(fragment);
        initGameCards(grid);
      }

      const remaining = sortedGames.length - this.visibleCount;
      if (remaining <= 0) btn.closest('.load-more-wrapper')?.remove();
      else btn.innerHTML = `${escapeHtml(i18n.t('home.load_more'))} <span class="cat-pill-count">(${remaining})</span>`;
    });
  }

  /** A game opened in another tab joins "Jump back in" here too. */
  _refreshRecentShelf() {
    const shelf = document.getElementById('shelf-recent');
    const track = document.getElementById('shelf-recent-track');
    if (!shelf || !track) return;
    let ids = [];
    try { ids = JSON.parse(localStorage.getItem('nexora_recent_games') || '[]'); } catch (_) {}
    const games = (Array.isArray(ids) ? ids : []).map(id => GAMES_DATABASE.find(g => g.id === id)).filter(Boolean);
    if (!games.length) return;
    track.innerHTML = games.map(g => renderResumeTile(g)).join('');
    const badge = document.getElementById('shelf-recent-badge');
    if (badge) badge.textContent = games.length;
    shelf.classList.remove('hidden');
    shelf.parentElement?.classList.remove('hidden');
  }

  _refreshFavoritesShelf() {
    const shelf = document.getElementById('shelf-favorites');
    const track = document.getElementById('shelf-fav-track');
    const badge = document.getElementById('shelf-favorites-badge');
    if (!track) return;

    let favIds = [];
    try { favIds = JSON.parse(localStorage.getItem('nexora_favorites') || '[]'); } catch (_) {}
    if (!Array.isArray(favIds)) favIds = [];
    const favGames = favIds.map(id => GAMES_DATABASE.find(g => g.id === id)).filter(Boolean);
    if (badge) badge.textContent = favGames.length;

    if (favGames.length === 0) {
      if (shelf) shelf.classList.add('hidden');
      track.innerHTML = '';
    } else {
      if (shelf) {
        shelf.classList.remove('hidden');
        shelf.parentElement?.classList.remove('hidden');
      }
      track.innerHTML = favGames.map(g => renderResumeTile(g)).join('');
    }
  }

  unmount() {
    this._buildsWatch?.disconnect();
    if (typeof this._stageCleanup === 'function') {
      this._stageCleanup();
      this._stageCleanup = null;
    }
    if (typeof this._heroCleanup === 'function') {
      this._heroCleanup();
      this._heroCleanup = null;
    }
    window.removeEventListener(NEW_DAY, this._onNewDay);
    this._crewCleanup?.();
    this._crewCleanup = null;
    if (typeof this._playedCleanup === 'function') {
      this._playedCleanup();
      this._playedCleanup = null;
    }
    VideoHoverController.detach();
    if (this._shelfNavHandler) {
      document.removeEventListener('click', this._shelfNavHandler);
      this._shelfNavHandler = null;
    }
    if (this._onFavoritesUpdated) {
      window.removeEventListener('nexora_favorites_updated', this._onFavoritesUpdated);
      window.removeEventListener('nexora_recent_updated', this._onRecentUpdated);
      this._onFavoritesUpdated = null;
    }
    thumbnailDecoder.clear();
  }

  destroy() {
    this.unmount();
  }
}
