/**
 * NexoraPlay Air-Gapped AI Cartridge Player Page (`/cartridge/:id`, `/c/:id`, `#cart=...`)
 *
 * Security & Experience Invariants:
 *  - Executes untrusted HTML strictly inside `<iframe id="nexora-cartridge-frame"
 *    sandbox="allow-scripts allow-pointer-lock" referrerpolicy="no-referrer">` ('null' origin),
 *    loaded through /games/shared/cartridge-host.html so the portal's CSP does not block it.
 *  - Displays a permanent "Sandboxed game: never type a password here" pill.
 *  - Injects local offline `/vendor/` importmap + strict CSP + PostMessage touch/gamepad/mute bridge.
 *  - Provides 1-click Share (Tier 1 #cart= -> Tier 2 /api/cart -> Tier 3 the game as a file),
 *    Save to Vault, Mute, Restart, Touch Controls, and Fullscreen.
 *  - Renders a "More games" row below the stage: games made with the same AI tool when there are
 *    enough, otherwise the starter games.
 */

import { retryButton } from '../components/FailedPanel.js';
import { friendlyError } from '../utils/friendlyErrors.js';
import { backInView } from '../utils/backInView.js';
import { donePlaying, stillPlaying } from '../utils/keepAwake.js';
import { roomForBar } from '../utils/barRoom.js';
import { listenToTilt, usesTilt } from '../cartridge/tilt.js';
import { GAMES_DATABASE } from '../metadata/games-db.js';
import { SITE_CONFIG } from '../../site.config.js';
import { updatePageSEO } from '../metadata/seo-manager.js';
import { renderGameCard, initGameCards } from '../components/GameCard.js';
import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { showToast } from '../components/Toast.js';
import { offerTools } from '../creator/toolLinks.js';
import { i18n } from '../utils/i18n.js';
import { STARTER_PROMPT } from '../creator/starterPrompt.js';
import { copyText } from '../utils/clipboard.js';
import { downloadText } from '../utils/download.js';
import { rememberPlayedGame, forgetPlayedGame } from '../creator/playedGames.js';
import { XPManager } from '../utils/xpManager.js';
import { awardFirstPlayToday, XP_AWARDS } from '../utils/xpRules.js';
import { isGameSaved, saveGame, unsaveGame } from '../creator/savedGames.js';
import {
  compileSandboxedCartridge,
  resolveCartridgeLibraries,
  gameAsFile,
  saveFile,
  decodeCartridgeHash,
  fetchRemoteCartridge,
  buildCartridgeShareLink
} from '../cartridge/cartridgeValidator.js';
import {
  getCartridge,
  saveCartridge,
  updateCartridgeThumbnail,
  markCartridgePublished,
  isOwnDraftName,
  isNobody,
  goesWithTheTab
} from '../cartridge/cartridgeVault.js';
import {
  DEMO_CARTRIDGE_ID,
  DEMO_THREEJS_CARTRIDGE
} from '../cartridge/antigravityPrompt.js';
import { capFor, takesTyping } from '../utils/keyLayout.js';
import { fingerFor, fitFor, growFor, isTouchScreen, keyFor, keysInGame, labelFor, paceFor, PLAIN_KEYS, readsTouch, shareOf } from '../cartridge/gameControls.js';
import { mountTouchPad } from '../cartridge/touchPad.js';
import { brokenLine, withSavedState, tidySave, saveSlotFor } from '../cartridge/browserStandIns.js';
import { pageCode, tidyPlace, wholeCode } from '../cartridge/morePages.js';
import { StorageVault } from '../utils/storageEngine.js';
import { getSupporterStatus } from '../cartridge/supporterKey.js';
import { getGame, getGameHtml, getCreator, countPlay, likeGame, listGames, reportGame, startRun, submitScore, toolLabel } from '../creator/gamesApi.js';
import { renderCreatorGrid } from '../creator/creatorCards.js';
import { saveSmallGames } from '../utils/offlineGames.js';
import { aboutSmall, loadStarter, noteToday, rememberSmall, smallPath, smallSchema, smallWords, starterFor } from '../creator/starters.js';
import { jamById } from '../../shared/jams.js';
import { jt, themeTitle } from '../creator/jamText.js';
import { ownPlay } from '../creator/makerNews.js';
import { canPlayLive, invitedTo } from '../components/liveGames.js';
import { askReport } from '../components/AskSheet.js';
import { getCreatorId, getPlayerName, setPlayerName, hasLiked, markLiked, hasReported, markReported, keyIsKept, markKeyKept } from '../creator/creatorIdentity.js';
import { followButton } from '../creator/following.js';
import { bestIn } from '../creator/savedBest.js';
import { ScoreTracker } from '../creator/scoreTracker.js';
import { QuestManager } from '../utils/questManager.js';
import { mountSponsorSlot, hasLiveBanner } from '../components/SponsorSlot.js';
import {
  renderBoard,
  renderChallenge,
  renderCreatorPanel,
  refreshBoard,
  readChallenge,
  buildChallengeUrl,
  formatCount,
  formatScore
} from '../creator/creatorGamePanel.js';
import { part } from '../utils/part.js';

/** What a game may put on the player's disk, and the ending it gets: nothing a computer would run. */
const GAME_FILES = {
  'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif',
  'video/webm': 'webm', 'video/mp4': 'mp4', 'audio/wav': 'wav', 'audio/webm': 'weba', 'audio/mpeg': 'mp3',
  'application/json': 'json', 'text/plain': 'txt', 'text/csv': 'csv'
};

// Same-site host page for cartridges (served with the /games/* CSP, see public/_headers).
const CARTRIDGE_HOST_URL = '/games/shared/cartridge-host.html';

/** Creator game page copy in the visitor's language. */
const cp = (key, params) => i18n.t(`cplay.${key}`, params);

const FLAGSHIP_TRENDING_IDS = [
  'neon-drift-3d',
  'neon-knight',
  'draw-to-smash',
  'pixel-gridiron',
  'neon-chess',
  'grid-overload'
];


/**
 * What stands behind the page's address goes on to the game: links a game makes about itself (a shared
 * level, a match between two people) then work here as they do anywhere. Tracking marks are left out.
 */
export function linkPart({ search = '', hash = '' } = {}) {
  const parts = String(search).replace(/^\?/, '').split('&').filter((p) => p && !/^(?:utm_\w*|fbclid|gclid|run|lang)(?:=|$)/i.test(p)).join('&');
  const mark = /^#(?!cart=)[!-~]+$/.test(hash) ? hash : '';
  if (parts.length + mark.length > 6000) return { search: '', hash: '' };
  return { search: parts && `${parts}&`, hash: mark };
}

const ICON = (d) => `<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="${d}"/></svg>`;
const ICONS = {
  share: ICON('M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92s2.92-1.31 2.92-2.92-1.31-2.92-2.92-2.92z'),
  download: ICON('M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z'),
  phone: ICON('M17 1H7c-1.1 0-2 .9-2 2v18c0 1.1.9 2 2 2h10c1.1 0 2-.9 2-2V3c0-1.1-.9-2-2-2zm0 17H7V4h10v14zm-3.5 3h-3v-1h3v1z'),
  pad: ICON('M21 6H3c-1.1 0-2 .9-2 2v8c0 1.1.9 2 2 2h18c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zm-10 7H8v3H6v-3H3v-2h3V8h2v3h3v2zm4.5 2c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm4-3c-.83 0-1.5-.67-1.5-1.5S18.67 9 19.5 9s1.5.67 1.5 1.5-.67 1.5-1.5 1.5z'),
  sound: ICON('M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z'),
  restart: ICON('M17.65 6.35C16.2 4.9 14.21 4 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08c-.82 2.33-3.04 4-5.65 4-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z'),
  flag: ICON('M14.4 6L14 4H5v17h2v-7h5.6l.4 2h7V6z'),
  pair: ICON('M8 4.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 1 0 0-7zM16.500 4.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 1 0 0-7zM1.5 19c0-3.6 2.9-6 6.500-6 1.700 0 3.200.5 4.300 1.500C13.400 13.500 14.900 13 16.500 13c3.400 0 6 2.400 6 6v1h-21z'),
  plus: ICON('M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z'),
  remix: ICON('M10.59 9.17 5.41 4 4 5.41l5.17 5.17 1.42-1.41zM14.5 4l2.04 2.04L4 18.59 5.41 20 17.96 7.46 20 9.5V4h-5.5zm.33 9.41-1.41 1.41 3.13 3.13L14.5 20H20v-5.5l-2.04 2.04-3.13-3.13z'),
  star: ICON('M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z'),
  close: ICON('M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z'),
  fullscreen: ICON('M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z')
};

export class CartridgePlayView {
  constructor(params, router) {
    this.params = params || {};
    this.router = router;
    this.cartridge = null;
    this.cartridgeId = null;
    this.compiled = null;
    this.loadError = null;
    this.isSavedLocally = false;
    this.isMuted = false;
    this._pad = null;
    this._messageHandler = null;
    this._problem = '';
    this._gamepadRaf = null;
    this._onGamepadConnected = null;
    this._onGamepadDisconnected = null;
    this._thumbTimers = [];
    this._coverDetail = 0;
    this._latestCover = '';
    this._lastPadState = {};
    // Set when the page shows a published creator game (`/g/:id`).
    this.creatorGame = null;
    this.scoreTracker = null;
  }

  async _resolveCreatorGame(gameId) {
    const meta = await getGame(gameId);
    if (!meta.ok || !meta.game) {
      if (meta.status === 404) forgetPlayedGame(gameId);
      return { error: meta.status === 404 ? cp('removed') : meta.error, again: meta.status !== 404 };
    }
    const file = await getGameHtml(gameId, meta.game.build);
    if (!file.ok) return { error: file.error || cp('load_body'), again: true };
    this.creatorGame = meta.game;
    return {
      cartridge: {
        id: `g-${meta.game.id}`,
        title: meta.game.title,
        author: meta.game.author,
        html: file.html,
        byteSize: meta.game.byteSize,
        source: 'creator-game'
      },
      savedLocally: false
    };
  }

  async _resolveCartridge() {
    this.creatorGame = null;
    this.starter = null;
    this.updated = null;
    const gameId = String(this.params.gameId || '').trim();
    if (gameId) {
      if (!/^[A-Za-z0-9_-]{10}$/.test(gameId)) return { error: cp('bad_link') };
      return this._resolveCreatorGame(gameId);
    }

    const id = this.params.mini ? `starter-${this.params.mini}` : String(this.params.id || '').trim();
    // Only cartridges served by the edge (/api/cart/:id) can be reported; set below when one loads.
    this.cartridgeId = null;
    const hash = typeof window !== 'undefined' ? String(window.location.hash || '') : '';

    // 1. Direct Tier 1 #cart=... hash link
    if (hash.startsWith('#cart=')) {
      const decoded = await decodeCartridgeHash(hash);
      if (decoded.valid) {
        return {
          cartridge: {
            id: `shared-${Date.now().toString(36)}`,
            title: decoded.title,
            author: decoded.author,
            html: decoded.html,
            byteSize: decoded.byteSize,
            source: 'url-hash'
          },
          savedLocally: false
        };
      }
      return { error: decoded.error ? friendlyError(decoded.error) : cp('share_broken') };
    }

    const starter = starterFor(id);
    if (starter) {
      this.starter = starter;
      const coming = smallWords(starter.id);
      const cartridge = await loadStarter(starter, coming).catch(() => null);
      this.smallWords = await coming;
      if (cartridge && !navigator.connection?.saveData) setTimeout(() => saveSmallGames().catch(() => {}), 6000); // all of them, for the train
      return cartridge ? { cartridge, savedLocally: false } : { error: cp('load_body'), again: true };
    }

    // 2. Local IndexedDB vault lookup
    if (id) {
      const local = await getCartridge(id);
      if (local && local.html) {
        if (local.updates && getCreatorId()) {
          const { game } = await getGame(local.updates);
          if (game && game.creatorId === getCreatorId()) this.updated = game;
        }
        return { cartridge: local, savedLocally: true };
      }
    }

    // 3. Built-in 1-click Three.js Demo Cartridge
    if (id === DEMO_CARTRIDGE_ID) {
      return { cartridge: { ...DEMO_THREEJS_CARTRIDGE }, savedLocally: false };
    }

    // 4. Tier 2 Cloudflare Edge /api/cart/:id lookup
    if (id && id !== 'shared') {
      const remote = await fetchRemoteCartridge(id);
      if (remote.valid) {
        this.cartridgeId = id;
        return { cartridge: remote, savedLocally: false };
      }
      return { error: remote.error ? friendlyError(remote.error) : cp('not_found') };
    }

    return { error: cp('no_game') };
  }

  async render() {
    try {
      this.isMuted = localStorage.getItem('nexora_game_muted') === 'true';
    } catch (_) {
      this.isMuted = false;
    }

    const resolved = await this._resolveCartridge();
    if (resolved.error || !resolved.cartridge) {
      this.loadError = resolved.error || cp('unavailable');
      this.cartridge = null;
      this.compiled = null;
    } else {
      this.cartridge = resolved.cartridge;
      this.isSavedLocally = Boolean(resolved.savedLocally);
      const origin = (typeof window !== 'undefined' && window.location && window.location.origin !== 'null')
        ? window.location.origin
        : 'https://nexoraplay.pages.dev';
      this.compiled = compileSandboxedCartridge(this.cartridge.html, {
        portalOrigin: origin,
        title: this.cartridge.title
      });
      if (!this.compiled.valid) {
        this.loadError = this.compiled.error ? friendlyError(this.compiled.error) : cp('failed_check');
      }
    }

    const trendingFlagships = FLAGSHIP_TRENDING_IDS
      .map(fid => GAMES_DATABASE.find(g => g.id === fid))
      .filter(Boolean);
    const flagshipCardsHtml = trendingFlagships
      .map((g, idx) => renderGameCard(g, { staggerIndex: idx, cardSize: '1x1' }))
      .join('');

    if (this.loadError || !this.compiled?.valid) {
      return `
        <div class="page-container player-wrapper cartridge-player-wrapper">
          <div class="back-btn-container">
            <a href="/" data-link class="player-back-link">
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>
              <span>${escapeHtml(cp('all_games'))}</span>
            </a>
          </div>

          <section class="glass-panel cartridge-error-panel">
            <h1>${escapeHtml(cp('load_title'))}</h1>
            <p class="player-sheet-body">${escapeHtml(this.loadError || cp('load_body'))}</p>
            <div class="cartridge-error-actions">
              ${resolved.again ? retryButton() : ''}
              <button type="button" id="cartridge-open-studio-btn" class="${resolved.again ? 'btn-cyber-outline' : 'btn-cyber'}">${escapeHtml(i18n.t('creator.add_your_game'))}</button>
              <a href="/explore" data-link class="btn-cyber-outline">${escapeHtml(i18n.t('creator.browse_gallery'))}</a>
            </div>
          </section>

          <section class="glass-panel related-section-card">
            <h2 class="player-section-heading">${escapeHtml(cp('more_games'))}</h2>
            <div class="related-scroller" id="cartridge-flagships-grid">
              ${flagshipCardsHtml}
            </div>
          </section>
        </div>
      `;
    }

    const safeTitle = escapeHtml(this.cartridge.title);
    const rawAuthor = String(this.cartridge.author || '').trim();
    const authorLine = !this.creatorGame && isNobody(rawAuthor)
      ? i18n.t(this.isSavedLocally && isOwnDraftName(rawAuthor) ? 'studio.by_you' : 'studio.by_link')
      : cp('by', { author: `\u2068${rawAuthor || cp('anon_author')}\u2069` }); // an Arabic name keeps to itself in an English line
    const kb = Math.max(1, Math.round((this.compiled.byteSize || 0) / 1024));
    const game = this.creatorGame;
    const isOwner = Boolean(game && getCreatorId() && getCreatorId() === game.creatorId);
    const liked = Boolean(game && hasLiked(game.id));
    const canPublish = !game && this.isSavedLocally && this.cartridge.id !== DEMO_CARTRIDGE_ID;
    this.challenge = this.starter || (game && game.hasScores) ? readChallenge() : null;
    // A draft that began as the player's own published game can go back onto that game's page
    const next = canPublish && this.updated ? { title: this.updated.title } : null;

    return `
      <div class="page-container player-wrapper cartridge-player-wrapper">
        <div class="cartridge-top-bar">
          <a href="/" data-link class="player-back-link">
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>
            <span>${escapeHtml(cp('all_games'))}</span>
          </a>

          ${this.starter ? '' /* our own game: nobody to warn about */ : `
          <div class="cartridge-sandbox-pill" id="cartridge-sandbox-pill" role="status">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm0 10.99h7c-.53 4.12-3.28 7.79-7 8.94V12H5V6.3l7-3.11v8.8z"/></svg>
            <span>${escapeHtml(cp('sandbox_pill'))}</span>
          </div>`}
        </div>

        <div class="cartridge-stage-shell">
          <div class="iframe-container cartridge-iframe-container" id="cartridge-viewport-frame">
            <iframe
              id="nexora-cartridge-frame"
              class="game-iframe"
              sandbox="allow-scripts allow-pointer-lock"
              allow="autoplay *; gamepad *"
              referrerpolicy="no-referrer"
              title="${escapeAttribute(cp('frame_title', { title: this.cartridge.title }))}"
            ></iframe>

            <button type="button" class="pseudo-fs-exit-btn hidden" id="cartridge-fs-exit" aria-label="${escapeAttribute(i18n.t('player.exit_fullscreen'))}">
              ${ICONS.close}<span>${escapeHtml(i18n.t('player.exit_fullscreen'))}</span>
            </button>
            <div class="cartridge-touch-overlay hidden" id="cartridge-touch-overlay" aria-label="${escapeAttribute(cp('touch_controls'))}"></div>
          </div>

          <div class="control-bar cartridge-control-bar">
            <div class="control-bar-header">
              <div class="player-title-row">
                <h1 class="player-game-title"><bdi>${safeTitle}</bdi></h1>
                <span class="player-category-chip player-tool-chip">${escapeHtml(this.starter ? i18n.t(`remix.${this.starter.kind}`) : game ? cp('made_with', { tool: toolLabel(game.tool) }) : this.isSavedLocally ? cp('private_chip') : i18n.t('creator.state_unlisted'))}</span>
                ${game && game.pickedAt ? `<span class="player-category-chip player-stars-chip player-pick-chip">★ ${escapeHtml(i18n.t('creator.picked'))}</span>` : ''}
                ${this._jamChip(game)}
                ${(!game && !this.starter) || isOwner ? `<span class="player-category-chip">${kb} KB</span>` : ''}
              </div>
              ${game
                ? `<a class="cartridge-author-label creator-maker-link" href="/u/${escapeAttribute(encodeURIComponent(game.creatorId))}" data-link>${escapeHtml(authorLine)}</a>${followButton(game.creatorId, game.author, 'follow-chip')}`
                : `<span class="cartridge-author-label">${escapeHtml(authorLine)}</span>`}
            </div>

            <div class="control-group">
              ${canPublish ? `
                <button type="button" id="cartridge-publish-btn" class="control-btn control-btn--primary">
                  ${escapeHtml(cp('publish'))}
                </button>
              ` : ''}
              ${isOwner ? `
                <button type="button" id="cartridge-edit-btn" class="control-btn control-btn--primary">
                  ${escapeHtml(cp('edit'))}
                </button>
              ` : ''}
              ${isOwner && game?.visibility === 'listed' ? `
                <button type="button" id="cartridge-badge-btn" class="control-btn">
                  ${escapeHtml(jt('badge_btn', undefined, 'Get a badge'))}
                </button>
              ` : ''}
              ${game ? `
                <button type="button" id="cartridge-like-btn" class="control-btn control-btn--like" aria-pressed="${liked ? 'true' : 'false'}">
                  <span>${escapeHtml(cp(liked ? 'liked' : 'like'))}</span>
                  <span class="control-btn-count" id="cartridge-like-count">${Number(game.likes) > 0 ? escapeHtml(formatCount(game.likes)) : ''}</span>
                </button>
              ` : ''}
              ${game?.remixable || isOwner || this.starter ? `
                <button type="button" id="cartridge-remix-btn" class="control-btn${this.starter ? ' control-btn--primary' : ''}" data-remix>
                  ${ICONS.remix}<span>${escapeHtml(i18n.t(isOwner ? 'remix.own_btn' : 'remix.btn'))}</span>
                </button>
              ` : ''}
              ${game && !isOwner ? `
                <button type="button" id="cartridge-keep-btn" class="control-btn control-btn--icon control-btn--keep" aria-pressed="${isGameSaved(game.id) ? 'true' : 'false'}" title="${escapeAttribute(cp('keep'))}">
                  ${ICONS.star}<span class="sr-only">${escapeHtml(cp('keep'))}</span>
                </button>
              ` : ''}
              ${!this.isSavedLocally && !game && !this.starter ? `
                <button type="button" id="cartridge-save-btn" class="control-btn control-btn--primary">
                  ${escapeHtml(cp('save_here'))}
                </button>
              ` : ''}
              <button type="button" id="cartridge-live-btn" class="control-btn control-btn--live" title="${escapeAttribute(i18n.t('live.title'))}" hidden>
                ${ICONS.pair}<span>${escapeHtml(i18n.t('live.button'))}</span>
              </button>
              <button type="button" id="cartridge-share-btn" class="control-btn">
                ${ICONS.share}<span>${escapeHtml(cp('share'))}</span>
              </button>
              ${game ? `
                <button type="button" id="cartridge-phone-btn" class="control-btn control-btn--icon control-btn--phone" title="${escapeAttribute(i18n.t('phone.title'))}">
                  ${ICONS.phone}<span>${escapeHtml(i18n.t('phone.title'))}</span>
                </button>
              ` : ''}
              <span class="control-group-divider" aria-hidden="true"></span>
              ${game && !isOwner ? '' : `
                <button type="button" id="cartridge-export-btn" class="control-btn control-btn--icon" title="${escapeAttribute(cp('download_file'))}">
                  ${ICONS.download}<span class="sr-only">${escapeHtml(cp('download_file'))}</span>
                </button>
              `}
              <button type="button" id="cartridge-touch-btn" class="control-btn control-btn--icon" aria-pressed="false" title="${escapeAttribute(cp('touch_pad'))}">
                ${ICONS.pad}<span class="sr-only">${escapeHtml(cp('touch_pad'))}</span>
              </button>
              <button type="button" id="cartridge-mute-btn" class="control-btn control-btn--icon" aria-pressed="${this.isMuted ? 'true' : 'false'}" title="${escapeAttribute(cp('sound'))}">
                <span class="sr-only">${escapeHtml(cp(this.isMuted ? 'unmute' : 'mute'))}</span>${ICONS.sound}
              </button>
              <button type="button" id="cartridge-restart-btn" class="control-btn control-btn--icon" title="${escapeAttribute(cp('restart'))}">
                ${ICONS.restart}<span class="sr-only">${escapeHtml(cp('restart'))}</span>
              </button>
              ${(this.cartridgeId && this.cartridgeId !== DEMO_CARTRIDGE_ID) || (game && !isOwner) ? `
                <button type="button" id="cartridge-report-btn" class="control-btn control-btn--icon" title="${escapeAttribute(i18n.t('pocket_hud.report_btn'))}">
                  ${ICONS.flag}<span class="sr-only">${escapeHtml(i18n.t('pocket_hud.report_btn'))}</span>
                </button>
              ` : ''}
              ${!game || isOwner ? `
                <button type="button" id="cartridge-studio-switch-btn" class="control-btn control-btn--icon" title="${escapeAttribute(i18n.t('navigation.ai_lab'))}">
                  ${ICONS.plus}<span class="sr-only">${escapeHtml(i18n.t('navigation.ai_lab'))}</span>
                </button>
              ` : ''}
              <button type="button" id="cartridge-fullscreen-btn" class="control-btn control-btn--icon control-btn--fs" title="${escapeAttribute(cp('fullscreen'))}">
                ${ICONS.fullscreen}<span class="sr-only">${escapeHtml(cp('fullscreen'))}</span>
              </button>
            </div>
          </div>
        </div>

        ${this._keysLine()}
        ${game ? renderCreatorPanel(game, { challenge: this.challenge, isOwner }) : ''}
        ${!game || isOwner ? `
          <section class="glass-panel creator-publish-nudge creator-game-problem hidden" id="cartridge-problem" role="status">
            <div>
              <h2 class="player-section-subhead">${escapeHtml(cp('problem_title'))}</h2>
              <p class="player-sheet-body" dir="auto" id="cartridge-problem-text"></p>
            </div>
            <div class="creator-nudge-actions">
              <button type="button" class="btn-cyber" id="cartridge-problem-btn">${escapeHtml(cp('problem_copy'))}</button>
            </div>
          </section>
        ` : ''}
        ${game && isOwner && !keyIsKept() ? `
          <section class="glass-panel creator-publish-nudge" id="cartridge-key">
            <div>
              <h2 class="player-section-subhead">${escapeHtml(i18n.t('cpub.key_title'))}</h2>
              <p class="player-sheet-body">${escapeHtml(i18n.t('ask.key_body'))}</p>
            </div>
            <div class="creator-nudge-actions">
              <button type="button" class="btn-cyber-outline" id="cartridge-key-later">${escapeHtml(i18n.t('ask.got_it'))}</button>
              <button type="button" class="btn-cyber" id="cartridge-key-save">${escapeHtml(i18n.t('cpub.key_backup'))}</button>
            </div>
          </section>
        ` : ''}
        ${game && hasLiveBanner('game-below') ? `
        <div class="player-ad-wrap">
          <div id="cartridge-sponsor-slot" class="nexora-ad-slot-wrapper ad-zone-leaderboard" role="region" aria-label="${escapeAttribute(cp('sponsor'))}"></div>
        </div>` : ''}
        ${this.starter ? `
          ${this.smallWords ? aboutSmall(this.starter.id, this.smallWords, { challenge: renderChallenge(this.challenge), board: renderBoard() }) : ''}
          <section class="glass-panel creator-publish-nudge">
            <div>
              <h2 class="player-section-subhead">${escapeHtml(i18n.t('remix.make_title'))}</h2>
              <p class="player-sheet-body">${escapeHtml(i18n.t('remix.starter_body'))}</p>
            </div>
            <button type="button" class="btn-cyber" data-remix>${escapeHtml(i18n.t('remix.btn'))}</button>
          </section>
        ` : ''}
        ${canPublish ? `
          <section class="glass-panel creator-publish-nudge">
            <div>
              <h2 class="player-section-subhead">${escapeHtml(next ? i18n.t('remix.next_title', next) : cp('nudge_title'))}</h2>
              <p class="player-sheet-body">${escapeHtml(next ? i18n.t('remix.next_body') : cp(goesWithTheTab(this.cartridge.id) ? 'nudge_body_now' : 'nudge_body'))}</p>
            </div>
            <div class="creator-nudge-actions">
              <button type="button" class="btn-cyber-outline" data-remix>${escapeHtml(i18n.t('remix.own_btn'))}</button>
              <button type="button" class="${next ? 'btn-cyber-outline' : 'btn-cyber'}" id="cartridge-publish-nudge-btn">${escapeHtml(next ? i18n.t('remix.as_new') : cp('nudge_btn'))}</button>
              ${next ? `<button type="button" class="btn-cyber" id="cartridge-update-btn">${escapeHtml(i18n.t('remix.update', next))}</button>` : ''}
            </div>
          </section>
        ` : ''}

        ${game?.remixes?.length ? `
          <section class="glass-panel related-section-card" aria-labelledby="cartridge-remixes-heading">
            <div class="controls-card-header">
              <h2 class="player-section-heading" id="cartridge-remixes-heading">${escapeHtml(i18n.t('remix.list'))}</h2>
            </div>
            <div class="cartridge-more-grid" id="cartridge-remixes-grid">${renderCreatorGrid(game.remixes)}</div>
          </section>
        ` : ''}

        ${game ? `
          <section class="glass-panel related-section-card hidden" id="cartridge-maker-section" aria-labelledby="cartridge-maker-heading">
            <div class="controls-card-header">
              <h2 class="player-section-heading" id="cartridge-maker-heading">${escapeHtml(cp('more_from', { name: game.author }))}</h2>
              <a href="/u/${escapeAttribute(encodeURIComponent(game.creatorId))}" data-link class="player-tag">${escapeHtml(cp('see_all'))}</a>
            </div>
            <div class="cartridge-more-grid" id="cartridge-maker-grid"></div>
          </section>
        ` : ''}

        <section class="glass-panel related-section-card">
          <div class="controls-card-header">
            <h2 class="player-section-heading" id="cartridge-more-heading">${escapeHtml(cp('more_games'))}</h2>
            <a href="/explore" data-link class="player-tag" id="cartridge-more-link">${escapeHtml(cp('see_all'))}</a>
          </div>
          <div class="related-scroller" id="cartridge-flagships-grid">
            ${flagshipCardsHtml}
          </div>
        </section>
      </div>
    `;
  }

  init() {
    getSupporterStatus().catch(() => {});

    const flagshipsGrid = document.getElementById('cartridge-flagships-grid');
    if (flagshipsGrid) {
      initGameCards(flagshipsGrid);
    }

    const openStudioFallback = document.getElementById('cartridge-open-studio-btn');
    if (openStudioFallback) {
      openStudioFallback.addEventListener('click', () => {
        if (typeof window.openCartridgeStudio === 'function') {
          window.openCartridgeStudio();
        }
      });
    }

    if (this.loadError || !this.compiled?.valid || !this.cartridge) {
      updatePageSEO(cp('seo_missing_title'), cp('seo_missing_desc'));
      return;
    }

    const game = this.creatorGame;
    if (game) {
      updatePageSEO(
        cp('seo_game_title', { title: game.title, author: game.author, tool: toolLabel(game.tool) }),
        game.description || cp('seo_game_desc', { title: game.title, author: game.author, tool: toolLabel(game.tool) })
      );
    } else if (this.starter && this.smallWords) {
      updatePageSEO(`${this.smallWords.seo} | NexoraPlay`, this.smallWords.about, `/og/mini-${this.starter.id}.jpg`,
        smallSchema(this.starter.id, this.smallWords, { site: SITE_CONFIG.url, locale: i18n.currentLocale }));
    } else {
      updatePageSEO(
        cp('seo_private_title', { title: this.cartridge.title }),
        cp('seo_private_desc', { title: this.cartridge.title })
      );
    }

    const iframe = document.getElementById('nexora-cartridge-frame');
    const stageContainer = document.getElementById('cartridge-viewport-frame');

    // The cartridge runs in /games/shared/cartridge-host.html rather than a srcdoc frame: a srcdoc
    // document inherits this page's CSP (script-src 'self'), which blocks the cartridge's inline
    // scripts in production. The host page gets the /games/* policy, stays in the same opaque-origin
    // sandbox, and asks for the document once it has loaded (NEXORA_CARTRIDGE_HOST_READY below).
    // Many games start over by reloading their page, which brings the host page back: it then gets the
    // document again, with what the game had saved by then.
    this._pendingCartridgeHtml = null;
    this._reloads = [];
    this._save = undefined;
    const saveKey = (game || this.isSavedLocally) && this.cartridge?.id ? saveSlotFor(this.cartridge.id) : '';
    this._hostLoadCount = (this._hostLoadCount || 0);
    const loadIntoFrame = async () => {
      if (!iframe) return;
      const origin = (typeof window !== 'undefined' && window.location && window.location.origin !== 'null')
        ? window.location.origin
        : 'https://nexoraplay.pages.dev';
      let html;
      try {
        html = await resolveCartridgeLibraries(this.compiled.compiledHtml, origin);
      } catch (_) {
        html = this.compiled.compiledHtml;
      }
      if (this._save === undefined) {
        // A store that does not answer must not keep the game from starting. It then plays without
        // its save, and writes none, because that would wipe the one we could not read.
        const kept = saveKey
          ? await Promise.race([StorageVault.get('game_saves', saveKey).catch(() => null), new Promise((late) => { setTimeout(late, 4000, 'no answer'); })])
          : null;
        this._saveUnread = kept === 'no answer';
        this._save = tidySave(kept?.data);
        this._savedBest = bestIn(this._save);
      }
      if (!iframe.isConnected) return;
      this._pendingCartridgeHtml = html;
      this._note = null;
      // A new query each time makes Restart load a fresh host document.
      this._hostLoadCount += 1;
      // An invitation is for the page. A game that never heard of live play may mean something else by it.
      if (this._liveLink === undefined) this._liveLink = this._invited = Boolean(invitedTo()) && /NexoraCartridge/.test(wholeCode(this.cartridge?.html));
      const { search, hash } = linkPart(this._at || (this._liveLink ? { search: window.location.search.replace(/([?&])live=[^&]*&?/, '$1'), hash: window.location.hash } : window.location));
      iframe.src = `${CARTRIDGE_HOST_URL}?${search}run=${this._hostLoadCount}${hash}`;
    };
    loadIntoFrame();

    // `location.href = 'index.html'` and the like take the frame to a page that is not there. No answer
    // from a game that did answer before means that it is gone: it starts again, a few times at most.
    let heardAt = 0;
    let playing = false;
    const lost = [];
    iframe?.addEventListener('load', () => {
      if (!playing) return;
      const asked = Date.now();
      postToCartridge({ type: 'NEXORA_CARTRIDGE_PING' });
      clearTimeout(this._lostTimer);
      this._lostTimer = setTimeout(() => {
        if (heardAt >= asked || !iframe.isConnected || lost.filter((t) => asked - t < 60_000).length >= 3) return;
        lost.push(asked);
        loadIntoFrame();
      }, 2500);
    });

    const postToCartridge = (msg) => {
      try {
        if (iframe && iframe.contentWindow) {
          iframe.contentWindow.postMessage(msg, '*');
        }
      } catch (_) {}
    };

    // A loop that never ends leaves a dead picture and says nothing. Where the browser runs the frame apart
    // from the page, the page notices that the game no longer answers.
    let askedAt = 0; // the question still open, 0 for none
    let watched = false; // from the moment the game is handed to its frame
    let tickAt = Date.now();
    clearInterval(this._watch);
    this._watch = setInterval(() => {
      const now = Date.now();
      const late = now - tickAt > 4000; // the page itself stood still, asleep or busy
      tickAt = now;
      if (!watched || late || document.hidden) { askedAt = 0; return; }
      if (askedAt && heardAt < askedAt) {
        if (now - askedAt > 9000) this._sayStuck(true);
        return;
      }
      if (askedAt) this._sayStuck(false);
      askedAt = now;
      postToCartridge({ type: 'NEXORA_CARTRIDGE_PING' });
    }, 2000);

    // Listen for bridge messages (ready, thumbnail capture, score)
    this._messageHandler = (event) => {
      if (!iframe || event.source !== iframe.contentWindow) return;
      const data = event.data;
      if (!data || typeof data !== 'object') return;
      heardAt = Date.now();
      playing = data.type !== 'NEXORA_CARTRIDGE_HOST_READY';
      if (data.type === 'NEXORA_CARTRIDGE_KEPT') {
        this._whenKept?.();
        return;
      }
      if (data.type === 'NEXORA_CARTRIDGE_LINK') {
        showToast(cp('link_out', { host: String(data.payload?.host || '').slice(0, 60) }));
        return;
      }
      if (data.type === 'NEXORA_CARTRIDGE_HOST_READY') {
        if (typeof this._pendingCartridgeHtml === 'string') {
          // A game that does nothing but reload itself is left alone after a few turns.
          const now = Date.now();
          this._reloads = this._reloads.filter((t) => now - t < 4000);
          if (this._reloads.length >= 8) return;
          this._reloads.push(now);
          const note = this._note && now - this._note.at < 3000 ? this._note.text : '';
          this._note = null;
          this._sentHtml = withSavedState(this._pendingCartridgeHtml, this._save, note, isTouchScreen() ? fingerFor(pageCode(this.cartridge?.html, this._at)) : null, paceFor(pageCode(this.cartridge?.html, this._at)), this._gameLink(), takesTyping(pageCode(this.cartridge?.html, this._at)));
          postToCartridge({ type: 'NEXORA_CARTRIDGE_HOST_LOAD', html: this._sentHtml });
          watched = true;
          askedAt = 0;
        }
        return;
      }
      if (data.type === 'NEXORA_CARTRIDGE_SAVE') {
        this._save = tidySave(data.payload?.data);
        // A game that reports its scores itself knows them better than its save does
        const best = this._reportsScores ? 0 : bestIn(this._save);
        if (best > this._savedBest) {
          this._savedBest = best;
          this.scoreTracker?.report(best);
        }
        if (saveKey && !this._saveUnread) StorageVault.set('game_saves', saveKey, { data: this._save }).catch(() => {});
        return;
      }
      if (data.type === 'NEXORA_CARTRIDGE_GO') {
        const at = tidyPlace(this.cartridge.html, data.payload);
        if (!at) return;
        const page = compileSandboxedCartridge(this.cartridge.html, { portalOrigin: window.location.origin, title: this.cartridge.title, at });
        if (!page.valid) return;
        this._at = at;
        this.compiled = page;
        watched = false;
        loadIntoFrame();
        return;
      }
      if (data.type === 'NEXORA_CARTRIDGE_PROBLEM') {
        this._showProblem(data.payload);
        return;
      }
      if (data.type === 'NEXORA_CARTRIDGE_OUTSIDE') {
        this._showOutside(data.payload?.urls);
        return;
      }
      if (data.type === 'NEXORA_CARTRIDGE_SOUNDS') {
        this._showOutside(data.payload?.urls, 'sounds');
        return;
      }
      if (data.type === 'NEXORA_CARTRIDGE_PICTURES') {
        this._showOutside(data.payload?.urls, 'pictures');
        return;
      }
      if (data.type === 'NEXORA_CARTRIDGE_SIZE') {
        this._fitGame(stageContainer, data.payload);
        return;
      }
      if (data.type === 'NEXORA_CARTRIDGE_SHARE') {
        if (navigator.userActivation?.isActive !== false) this._shareFromGame(data.payload || {});
        return;
      }
      if (data.type === 'NEXORA_CARTRIDGE_FILE') {
        this._saveFromGame(data.payload || {});
        return;
      }
      if (data.type === 'NEXORA_CARTRIDGE_FULLSCREEN') {
        // Only right after a press of the player: no game takes the whole screen by itself
        const on = data.payload?.on === true;
        if (!on || navigator.userActivation?.isActive !== false) this._fillScreen(stageContainer, on);
        return;
      }
      if (data.type === 'NEXORA_CARTRIDGE_KEYBOARD') {
        this._otherHands?.();
        return;
      }
      if (data.type === 'NEXORA_CARTRIDGE_TILT_ASK') {
        this._answerTilt?.();
        return;
      }
      if (data.type === 'NEXORA_CARTRIDGE_NO_3D') {
        this._no3d = true;
        this._problem = null; // the game's own error about it may have come first
        document.getElementById('cartridge-problem')?.classList.add('hidden');
        showToast(cp('no_3d'));
        return;
      }
      if (data.type === 'NEXORA_CARTRIDGE_DENIED') {
        this._sayDenied();
        return;
      }
      if (data.type === 'NEXORA_CARTRIDGE_NOTE') {
        this._note = { text: String(data.payload?.text || '').slice(0, 240), at: Date.now() };
        return;
      }
      if (data.type === 'NEXORA_CARTRIDGE_LIVE') {
        this._fromLive(data.payload || {});
        return;
      }
      if (data.type === 'NEXORA_CARTRIDGE_SCORE') {
        this._reportsScores = true;
        if (this.scoreTracker) this.scoreTracker.report(data.payload?.score);
        return;
      }
      if (data.type === 'NEXORA_CARTRIDGE_READY') {
        if (game && !this._playCounted) {
          this._playCounted = true;
          this._counted = countPlay(game.id, game.hasScores).then((res) => ({ ...res, at: Date.now() })).catch(() => null);
          this._counted.then((res) => { if (res?.counted && getCreatorId() === game.creatorId) ownPlay(game.id); });
        } else if (this.starter && this.scoreTracker && !this._playCounted) { // the ticket for the board of the day
          this._playCounted = true;
          rememberSmall(this.starter.id);
          this._counted = startRun(`starter-${this.starter.id}`).then((res) => ({ ...res, at: Date.now() })).catch(() => null);
        }
        this._handKeys();
        if (!this._holdTold && isTouchScreen() && fingerFor(pageCode(this.cartridge?.html, this._at))?.hold) {
          this._holdTold = true;
          showToast(cp('hold_hint'));
        }
        if (this.isMuted) {
          postToCartridge({ type: 'NEXORA_SDK_MUTE_TOGGLE', payload: { isMuted: true } });
        }
        // Take pictures through the first minute and a half, so real play is among them. Each comes with
        // a detail score, and the most detailed frame becomes the cover on publish.
        (this._thumbTimers || []).forEach(clearTimeout);
        this._thumbTimers = [];
        // Only for whoever may still publish or change it: a player's phone has better things to do
        if (game && getCreatorId() !== game.creatorId) return;
        this._thumbTimers = [900, 2500, 4500, 8000, 15000, 25000, 40000, 60000, 90000].map(ms => setTimeout(() => {
          postToCartridge({ type: 'NEXORA_CARTRIDGE_CAPTURE_THUMB' });
        }, ms));
      } else if (data.type === 'NEXORA_CARTRIDGE_THUMB' && typeof data.payload?.dataUrl === 'string') {
        const dataUrl = data.payload.dataUrl;
        if (!/^data:image\/(?:webp|jpeg|png);base64,/.test(dataUrl) || dataUrl.length > 140000) return;
        const raw = Number(data.payload.detail);
        const detail = Number.isFinite(raw) ? Math.min(1, Math.max(0, raw)) : 0;
        // A later frame wins unless it is clearly plainer than the best one so far.
        if (this._latestCover && detail < (this._coverDetail || 0) * 0.85) return;
        this._latestCover = dataUrl;
        this._coverDetail = Math.max(detail, this._coverDetail || 0);
        if (this.isSavedLocally && this.cartridge?.id) {
          updateCartridgeThumbnail(this.cartridge.id, dataUrl).catch(() => {});
        }
      }
    };
    window.addEventListener('message', this._messageHandler);

    if (game) this._initCreatorGame(game);
    else if (this.starter && this.smallWords) this._initBoard({ id: `starter-${this.starter.id}`, title: this.starter.title, path: smallPath(this.starter.id) });
    const remix = async (wish = '') => {
      const { RemixSheet } = await part(() => import('../creator/RemixSheet.js'));
      new RemixSheet().open({
        game: game && getCreatorId() !== game.creatorId ? game : {
          id: '',
          title: this.cartridge.title,
          author: this.cartridge.author,
          own: !this.starter,
          draft: this.isSavedLocally ? this.cartridge.id : '',
          updates: game?.id || this.cartridge.updates || '',
          remixOf: this.cartridge.remixOf || game?.remixOf || null
        },
        html: this.cartridge.html,
        wish,
        onReady: (id) => {
          const to = `/cartridge/${encodeURIComponent(id)}`;
          if (id === this.cartridge.id) window.location.reload();
          else if (this.router?.navigateTo) this.router.navigateTo(to);
          else window.location.href = to;
        }
      });
    };
    document.querySelectorAll('[data-remix]').forEach((btn) => btn.addEventListener('click', () => remix()));
    this._initPublishButtons();
    const problemBtn = document.getElementById('cartridge-problem-btn');
    problemBtn?.addEventListener('click', async () => {
      const words = cp(`${this._outside || 'problem'}_prompt`, { error: this._problem || '' });
      const copied = await copyText(words);
      showToast(copied ? cp('problem_copied') : i18n.t('cpub.prompt_copy_failed'));
      // The repaired file comes back the way a change does
      if (game || document.getElementById('cartridge-fixed-btn')) return;
      problemBtn.insertAdjacentHTML('afterend', `<button type="button" class="btn-cyber-outline" id="cartridge-fixed-btn">${escapeHtml(i18n.t('remix.back'))}</button>`);
      document.getElementById('cartridge-fixed-btn').addEventListener('click', () => remix(words.slice(0, 2000)));
    });

    // Save to local IndexedDB Vault
    const saveBtn = document.getElementById('cartridge-save-btn');
    if (saveBtn) {
      saveBtn.addEventListener('click', async () => {
        try {
          const saved = await saveCartridge({
            id: this.cartridge.id === DEMO_CARTRIDGE_ID ? DEMO_CARTRIDGE_ID : undefined,
            title: this.cartridge.title,
            author: this.cartridge.author,
            html: this.cartridge.html,
            source: this.cartridge.source || 'shared-save'
          });
          this.cartridge = saved;
          this.isSavedLocally = true;
          saveBtn.classList.add('hidden');
          postToCartridge({ type: 'NEXORA_CARTRIDGE_CAPTURE_THUMB' });
          showToast(cp('saved_here', { title: saved.title }));
        } catch (err) {
          showToast(err?.message || cp('save_failed'));
        }
      });
    }

    // Share (Tier 1 #cart= -> Tier 2 /api/cart -> Tier 3 the game as a file)
    const shareBtn = document.getElementById('cartridge-share-btn');
    if (shareBtn) {
      shareBtn.addEventListener('click', async () => {
        if (game) {
          const link = `${window.location.origin}/g/${encodeURIComponent(game.id)}`;
          // Phones get the share sheet with a sentence a maker would send; desktop copies the bare link.
          if (navigator.share && window.matchMedia?.('(pointer: coarse)').matches) {
            navigator.share({ title: game.title, text: this._shareText(game), url: link }).catch(() => {});
            return;
          }
          const copied = await copyText(link);
          showToast(copied ? cp('link_copied') : link);
          return;
        }
        if (this.starter) {
          const link = `${window.location.origin}${window.location.pathname}`;
          showToast(await copyText(link) ? cp('link_copied') : link);
          return;
        }
        const res = await buildCartridgeShareLink(this.cartridge, {
          portalOrigin: window.location.origin
        });
        if (res.ok && res.url) {
          await copyText(res.url);
          showToast(cp('link_copied'));
        } else {
          saveFile(await gameAsFile(this.cartridge, window.location.origin));
          showToast(cp('file_downloaded'));
        }
      });
    }

    document.getElementById('cartridge-phone-btn')?.addEventListener('click', async () => {
      const { openPhoneCode } = await part(() => import('../components/PhoneCode.js'));
      openPhoneCode(game.title);
    });

    document.getElementById('cartridge-export-btn')?.addEventListener('click', async () => {
      saveFile(await gameAsFile(this.cartridge, window.location.origin));
      showToast(cp('file_downloaded'));
    });

    // Mute toggle
    const muteBtn = document.getElementById('cartridge-mute-btn');
    if (muteBtn) {
      muteBtn.addEventListener('click', () => {
        this.isMuted = !this.isMuted;
        try { localStorage.setItem('nexora_game_muted', String(this.isMuted)); } catch (_) {}
        muteBtn.setAttribute('aria-pressed', String(this.isMuted));
        const label = muteBtn.querySelector('span');
        if (label) label.textContent = cp(this.isMuted ? 'unmute' : 'mute');
        postToCartridge({ type: 'NEXORA_SDK_MUTE_TOGGLE', payload: { isMuted: this.isMuted } });
      });
    }

    // A mouse that pressed Mute or Restart is done there: Space is the game's again, not one more press.
    // Whoever walks the buttons with the keyboard stays on them.
    document.querySelector('.cartridge-control-bar')?.addEventListener('click', (e) => {
      const button = e.detail > 0 && e.target.closest('#cartridge-mute-btn, #cartridge-restart-btn, #cartridge-like-btn, #cartridge-keep-btn');
      if (button) { button.blur(); this._handKeys(); }
    });

    // Chrome hands a new frame the frozen process of the old one for as long as that lives, which is a
    // few seconds after its last frame is gone. So the frame stays out until the process has ended.
    const thaw = async () => {
      const place = iframe.parentNode, next = iframe.nextSibling;
      for (const wait of [3000, 9500]) {
        iframe.removeAttribute('src');
        iframe.remove();
        await new Promise((done) => { setTimeout(done, wait); });
        if (!place.isConnected) return;
        place.insertBefore(iframe, next);
        const since = Date.now();
        loadIntoFrame();
        while (Date.now() - since < 5000) {
          await new Promise((done) => { setTimeout(done, 200); });
          if (heardAt > since) { showToast(cp('restarted')); return; }
          if (!iframe.isConnected) return;
        }
      }
      const { pathname, search, hash } = window.location;
      window.location.replace(`/games/shared/fresh-start.html#${encodeURIComponent(pathname + search + hash)}`);
    };

    // Restart cartridge cleanly
    const restartBtn = document.getElementById('cartridge-restart-btn');
    if (restartBtn) {
      restartBtn.addEventListener('click', () => {
        if (this.scoreTracker) this.scoreTracker.newRun();
        postToCartridge({ type: 'NEXORA_CARTRIDGE_DESTROY' });
        if (this._at) {
          this._at = null;
          this.compiled = compileSandboxedCartridge(this.cartridge.html, { portalOrigin: window.location.origin, title: this.cartridge.title });
        }
        watched = false;
        if (this._stuck) {
          this._sayStuck(false);
          showToast(cp('stuck_again'));
          restartBtn.disabled = true;
          thaw().finally(() => { restartBtn.disabled = false; });
          return;
        }
        Promise.race([
          new Promise((kept) => { this._whenKept = kept; }),
          new Promise((late) => { setTimeout(late, 250); })
        ]).then(loadIntoFrame);
        showToast(cp('restarted'));
      });
    }

    // Fullscreen toggle
    const fsBtn = document.getElementById('cartridge-fullscreen-btn');
    if (fsBtn && stageContainer) {
      fsBtn.addEventListener('click', () => this._fillScreen(stageContainer, !this._fillsScreen(stageContainer)));
      this._onFullscreenChange = () => {
        postToCartridge({ type: 'NEXORA_CARTRIDGE_FULLSCREEN_STATE', payload: { on: this._fillsScreen(stageContainer) } });
      };
      document.addEventListener('fullscreenchange', this._onFullscreenChange);
      document.getElementById('cartridge-fs-exit')?.addEventListener('click', () => this._fillScreen(stageContainer, false));
    }

    // Report Abuse -> POST /api/cart/report
    const reportBtn = document.getElementById('cartridge-report-btn');
    if (reportBtn && game) {
      reportBtn.addEventListener('click', async () => {
        if (hasReported(game.id)) {
          showToast(cp('already_reported'));
          return;
        }
        const reason = await askReport();
        if (reason === null) return;
        reportBtn.disabled = true;
        const res = await reportGame(game.id, reason);
        reportBtn.disabled = false;
        if (res.ok) {
          markReported(game.id);
          showToast(cp('report_thanks'));
        } else {
          showToast(res.error);
        }
      });
    } else if (reportBtn && this.cartridgeId) {
      reportBtn.addEventListener('click', async () => {
        const reason = await askReport();
        if (reason === null) return;
        reportBtn.disabled = true;
        try {
          const res = await fetch('/api/cart/report', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ cartridgeId: this.cartridgeId, reason })
          });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          showToast(i18n.t('pocket_hud.report_sent'));
        } catch (_) {
          showToast(i18n.t('pocket_hud.report_failed'));
        } finally {
          reportBtn.disabled = false;
        }
      });
    }

    // Studio modal launcher
    const studioSwitchBtn = document.getElementById('cartridge-studio-switch-btn');
    if (studioSwitchBtn) {
      studioSwitchBtn.addEventListener('click', () => {
        if (typeof window.openCartridgeStudio === 'function') {
          window.openCartridgeStudio();
        }
      });
    }

    this._initTouchPad(postToCartridge, stageContainer);
    this._barRoom = roomForBar(stageContainer?.closest('.player-wrapper'));
    this._initTilt(postToCartridge, stageContainer);

    // Standard Gamepad relay -> PostMessage bridge (zero idle CPU burn when disconnected)
    // A game that reads the controller itself gets it untouched, not every press twice
    if (typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function' && !/getGamepads\s*\(/.test(wholeCode(this.cartridge?.html) || '')) {
      const hasConnectedPad = () => {
        try {
          const pads = navigator.getGamepads();
          return Boolean(pads && Array.from(pads).some(p => p && p.connected));
        } catch (_) {
          return false;
        }
      };

      const read = keysInGame(wholeCode(this.cartridge?.html));
      // Two players at one keyboard: the second controller is the second player's
      const hands = [{ move: read?.second ? read.move : { ...PLAIN_KEYS.move, ...read?.move }, act: read?.act.length ? read.act : PLAIN_KEYS.act }, read?.second].filter(Boolean);
      const aside = read?.aside || PLAIN_KEYS.aside;
      // A controller that is switched off or runs empty lets go of what it held
      const letGo = () => {
        for (const c of Object.keys(this._lastPadState).filter((k) => this._lastPadState[k])) {
          this._lastPadState[c] = false;
          postToCartridge({ type: 'NEXORA_CARTRIDGE_KEY', payload: { key: keyFor(c), code: c, pressed: false } });
        }
      };
      const pollGamepad = () => {
        if (!hasConnectedPad()) {
          this._gamepadRaf = null;
          letGo();
          return;
        }
        try {
          const pads = Array.from(navigator.getGamepads() || []).filter(p => p && p.connected);
          const now = new Map();
          hands.forEach((hand, i) => {
            const pad = pads[i];
            // While the player walks the page's own buttons the game hears nothing, see GamepadNavigation
            const ours = document.getElementById('nexora-cartridge-frame')?.dataset.pad !== 'page';
            const down = (n) => ours && Boolean(pad?.buttons[n]?.pressed);
            const stick = (n) => (ours ? pad?.axes[n] || 0 : 0);
            const left = stick(0) < -0.45 || down(14);
            const right = stick(0) > 0.45 || down(15);
            const up = stick(1) < -0.45 || down(12);
            const below = stick(1) > 0.45 || down(13);

            // The keys this game reads, on the buttons where a hand expects them
            const [a, b, x, y] = hand.act;
            [
              [hand.move.left, left], [hand.move.right, right], [hand.move.up, up], [hand.move.down, below],
              [a, down(0) || down(7)], [b, down(1) || down(5)], [x, down(2)], [y, down(3)],
              [aside[0], down(9)], [aside[1], down(8)]
            ].forEach(([code, active]) => { if (code) now.set(code, active || now.get(code) || false); });
          });
          for (const [c, active] of now) {
            if (Boolean(this._lastPadState[c]) !== active) {
              this._lastPadState[c] = active;
              if (active) {
                this._otherHands?.();
                backInView(document.getElementById('nexora-cartridge-frame'));
                stillPlaying();
              }
              postToCartridge({ type: 'NEXORA_CARTRIDGE_KEY', payload: { key: keyFor(c), code: c, pressed: active } });
            }
          }
        } catch (_) {}
        this._gamepadRaf = requestAnimationFrame(pollGamepad);
      };

      const startPadLoop = () => {
        if (this._gamepadRaf === null && hasConnectedPad()) {
          this._gamepadRaf = requestAnimationFrame(pollGamepad);
        }
      };

      this._onGamepadConnected = () => startPadLoop();
      this._onGamepadDisconnected = () => {
        if (!hasConnectedPad() && this._gamepadRaf !== null) {
          cancelAnimationFrame(this._gamepadRaf);
          this._gamepadRaf = null;
          letGo();
        }
      };
      window.addEventListener('gamepadconnected', this._onGamepadConnected);
      window.addEventListener('gamepaddisconnected', this._onGamepadDisconnected);
      startPadLoop();
    }
  }

  /** For people with a keyboard: which keys do something in this game. */
  _keysLine() {
    const keys = keysInGame(wholeCode(this.cartridge?.html));
    if (!keys) return '';
    const hand = ({ move, act }) => [[move.left, move.up, move.down, move.right].filter(Boolean), ...act.map((c) => [c])];
    const groups = [...hand(keys), ...(keys.second ? hand(keys.second) : []), ...keys.aside.map((c) => [c])].filter((g) => g.length);
    const caps = (g) => `<span class="controls-keycap-cluster">${g.map((c) => `<kbd class="cyber-keycap cyber-keycap--sm">${escapeHtml(capFor(labelFor(c)))}</kbd>`).join('')}</span>`;
    return `<p class="cartridge-keys">${escapeHtml(cp('keys'))} <bdi dir="ltr">${groups.map(caps).join('')}</bdi></p>`;
  }

  /** Buttons for the keys this game reads: shown on a phone when the game knows no fingers, and on request. */
  _initTouchPad(postToCartridge, stage) {
    const btn = document.getElementById('cartridge-touch-btn');
    const overlay = document.getElementById('cartridge-touch-overlay');
    if (!btn || !overlay || !stage) return;
    const html = wholeCode(this.cartridge?.html || '');
    const keys = keysInGame(html);
    const show = (on) => {
      if (on && !this._pad) {
        this._pad = mountTouchPad(overlay, keys || PLAIN_KEYS, (payload) => postToCartridge({ type: 'NEXORA_CARTRIDGE_KEY', payload }), {
          left: cp('move_left'), right: cp('move_right'), up: cp('move_up'), down: cp('move_down')
        });
      }
      if (!on) this._pad?.release();
      overlay.classList.toggle('hidden', !on);
      stage.classList.toggle('has-pad', on);
      btn.setAttribute('aria-pressed', String(on));
    };
    // Buttons that came by themselves go when a keyboard or a controller is in use; asked for, they stay
    let asked = false;
    btn.addEventListener('click', () => { asked = true; show(overlay.classList.contains('hidden')); });
    this._otherHands = () => { if (!asked && !overlay.classList.contains('hidden')) show(false); };
    const useful = keys && (Object.keys(keys.move).length || keys.act.length);
    if (useful && isTouchScreen() && !readsTouch(html, keys)) show(true);
  }

  /** A game steered by tilting the phone: the page hears the sensors for it, on an iPhone after a yes. */
  _initTilt(postToCartridge, stage) {
    this._answerTilt = null;
    if (!stage || !usesTilt(wholeCode(this.cartridge?.html))) return;
    let known = null; // what the player has said, once they have
    const answer = () => { if (known !== null) postToCartridge({ type: 'NEXORA_CARTRIDGE_TILT_ANSWER', payload: { on: known } }); };
    let held = { beta: 0, gamma: 0 };
    this._tilt = listenToTilt({
      send: (payload) => {
        if (document.hidden) return;
        postToCartridge({ type: 'NEXORA_CARTRIDGE_TILT', payload });
        // A phone in a hand moves, one on a table does not
        if (payload.type !== 'deviceorientation' || Math.hypot(payload.beta - held.beta, payload.gamma - held.gamma) < 6) return;
        held = payload;
        stillPlaying();
      }
    });
    if (!this._tilt.needsYes) { known = true; this._answerTilt = answer; return; }
    this._answerTilt = answer;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tilt-ask';
    btn.id = 'cartridge-tilt-btn';
    btn.textContent = cp('tilt_ask');
    btn.addEventListener('click', async () => {
      known = Boolean(await this._tilt?.ask());
      btn.remove();
      if (!known) showToast(cp('tilt_no'));
      answer();
    });
    stage.append(btn);
  }

  /**
   * A game drawn for a window of its own size is shown whole: its frame gets the room it asks for and
   * is then made smaller. A layout that grows with its window can never fit that way, so when the
   * first steps do not help, it keeps its natural size and can be scrolled. A small board of a fixed
   * size gets larger the same way, which full screen is for.
   */
  _fitGame(stage, size) {
    const need = Object.fromEntries(['wide', 'high', 'innerWide', 'innerHigh', 'boardWide', 'boardHigh', 'boardLeft', 'reach'].map((k) => [k, Number(size?.[k]) || 0]));
    if (!stage || !(need.innerWide > 0) || !(need.innerHigh > 0)) return;
    const fit = this._fit || (this._fit = { scale: 1, share: 1, middle: 0, tries: 0, was: 1, room: 0, grown: 0, done: false });
    const apply = (scale) => {
      fit.scale = scale;
      if (scale === 1) stage.style.removeProperty('--game-fit');
      else stage.style.setProperty('--game-fit', scale.toFixed(4));
    };
    const stand = (share) => {
      fit.share = share;
      if (share === 1) ['--game-share', '--game-back'].forEach((name) => stage.style.removeProperty(name));
      else {
        stage.style.setProperty('--game-share', share.toFixed(4));
        if (/^rgba?\([\d., /]+\)$/.test(size.back) && size.back !== 'rgba(0, 0, 0, 0)') stage.style.setProperty('--game-back', size.back);
      }
    };
    // The window itself changed (turned, full screen, buttons shown): measure again from the start
    const room = Math.round(need.innerWide * fit.scale / fit.share) + Math.round(need.innerHigh * fit.scale);
    if (Math.abs(room - fit.room) > 6) {
      Object.assign(fit, { room, middle: 0, tries: 0, was: 1, grown: 0, done: false });
      if (fit.scale !== 1 || fit.share !== 1) { apply(1); stand(1); return; }
    }
    if (fit.done) return;
    // A board that shrank with its smaller window is one that sizes itself: hands off
    if (fit.grown && Math.abs(need.boardWide - fit.grown) > 3) {
      fit.done = true;
      apply(1);
      return;
    }
    const ratio = fitFor(need);
    // The narrower frame has to leave the game as it was, or it goes back to the full width
    if (fit.middle && (Math.abs(need.boardWide - fit.middle) > 3 || ratio < 0.985)) {
      fit.done = true;
      stand(1);
      return;
    }
    if (ratio > 0.985) {
      // A wide game in an upright phone is whole but small: say once that turning the phone helps
      if (!this._turnTold && fit.scale < 0.62 && need.boardWide > need.boardHigh * 1.25 && window.innerHeight > window.innerWidth && isTouchScreen()) {
        this._turnTold = true;
        showToast(cp('turn_phone'));
      }
      const grow = fit.tries || fit.grown || fit.middle ? 1 : growFor(need);
      if (grow > 1) {
        fit.grown = need.boardWide;
        apply(grow);
      } else if (!fit.middle && shareOf(need) < 1) {
        fit.middle = need.boardWide;
        stand(shareOf(need));
      }
      return;
    }
    if (fit.tries && ratio < fit.was + (1 - fit.was) * 0.5) {
      fit.done = true;
      apply(1);
      return;
    }
    if (fit.tries >= 6) { fit.done = true; return; }
    fit.tries += 1;
    fit.was = ratio;
    apply(Math.max(0.3, fit.scale * ratio));
  }

  /** The rows under the game are asked for when somebody comes near them: many only play. */
  _whenNear(el, then) {
    if (!el || typeof IntersectionObserver !== 'function') { then(); return; }
    this._nearby = new IntersectionObserver((entries, seer) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      seer.disconnect();
      then();
    }, { rootMargin: '900px 0px' });
    this._nearby.observe(el);
  }

  /** "More from <maker>": their other gallery games. Returns their ids so the tool row skips them. */
  async _loadMoreFromMaker(game) {
    const res = await getCreator(game.creatorId).catch(() => null);
    const more = (res?.games || []).filter(g => g.id !== game.id).slice(0, 6);
    const section = document.getElementById('cartridge-maker-section');
    const grid = document.getElementById('cartridge-maker-grid');
    if (!more.length || !section || !grid || !grid.isConnected) return new Set();
    grid.innerHTML = renderCreatorGrid(more);
    section.classList.remove('hidden');
    return new Set(more.map(g => g.id));
  }

  /** Swaps the starter-game row for games made with the same AI tool, when there are enough. */
  async _loadMoreFromTool(game, skip = new Set()) {
    const res = await listGames({ tool: game.tool, sort: 'popular' }).catch(() => null);
    const more = (res?.games || []).filter(g => g.id !== game.id && !skip.has(g.id)).slice(0, 6);
    const grid = document.getElementById('cartridge-flagships-grid');
    if (more.length < 2 || !grid || !grid.isConnected) return;
    grid.className = 'cartridge-more-grid';
    grid.innerHTML = renderCreatorGrid(more);
    const heading = document.getElementById('cartridge-more-heading');
    if (heading) heading.textContent = cp('more_made_with', { tool: toolLabel(game.tool) });
    const link = document.getElementById('cartridge-more-link');
    if (link) link.setAttribute('href', `/made-with/${encodeURIComponent(game.tool)}`);
  }

  _initCreatorGame(game) {
    // Remember other makers' games for "Played lately" on the home page; your own are in My games.
    if (!(getCreatorId() && getCreatorId() === game.creatorId)) rememberPlayedGame(game);
    mountSponsorSlot(document.getElementById('cartridge-sponsor-slot'), 'game-below');
    this._whenNear(document.getElementById('cartridge-flagships-grid'), () => {
      this._loadMoreFromMaker(game).then(skip => this._loadMoreFromTool(game, skip));
    });
    const promptCopy = document.getElementById('creator-prompt-copy');
    if (promptCopy && game.prompt) {
      promptCopy.addEventListener('click', async () => {
        const ok = await copyText(game.prompt);
        showToast(ok ? i18n.t('cpub.prompt_copied') : i18n.t('cpub.prompt_copy_failed'));
        if (ok) offerTools(promptCopy.parentElement);
      });
    }
    const promptRemix = document.getElementById('creator-prompt-remix');
    if (promptRemix && game.prompt) {
      promptRemix.addEventListener('click', async () => {
        // NexoraPlay's rules first (one file, no network, reportScore), then this game's idea.
        const ok = await copyText(`${STARTER_PROMPT}${game.prompt}`);
        showToast(ok ? i18n.t('cpub.prompt_remixed') : i18n.t('cpub.prompt_copy_failed'));
        if (ok) offerTools(promptRemix.parentElement);
      });
    }
    const keepBtn = document.getElementById('cartridge-keep-btn');
    if (keepBtn) {
      keepBtn.addEventListener('click', () => {
        const kept = keepBtn.getAttribute('aria-pressed') === 'true';
        if (kept) unsaveGame(game.id);
        else saveGame(game);
        keepBtn.setAttribute('aria-pressed', String(!kept));
        showToast(cp(kept ? 'kept_removed' : 'kept_added'));
      });
    }
    document.getElementById('cartridge-key')?.addEventListener('click', async (e) => {
      const save = e.target.closest('#cartridge-key-save');
      if (!save && !e.target.closest('#cartridge-key-later')) return;
      if (save) {
        const { saveKeyBackupFile } = await part(() => import('../creator/GameDetailsSheet.js'));
        if (!saveKeyBackupFile()) return;
        showToast(i18n.t('cpub.key_downloaded'));
      } else markKeyKept();
      document.getElementById('cartridge-key').remove();
    });
    const likeBtn = document.getElementById('cartridge-like-btn');
    if (likeBtn) {
      likeBtn.addEventListener('click', async () => {
        if (hasLiked(game.id)) return;
        likeBtn.disabled = true;
        const res = await likeGame(game.id);
        likeBtn.disabled = false;
        if (!res.ok) {
          showToast(res.error);
          return;
        }
        markLiked(game.id);
        likeBtn.setAttribute('aria-pressed', 'true');
        const label = likeBtn.querySelector('span');
        if (label) label.textContent = cp('liked');
        const text = formatCount(res.likes);
        const count = document.getElementById('cartridge-like-count');
        if (count) count.textContent = text;
      });
    }

    // A "Play on NexoraPlay" badge makers can paste on their own site or README: a picture and a
    // link, no frame and no script, so nothing of theirs or ours runs on the other site.
    const badgeBtn = document.getElementById('cartridge-badge-btn');
    if (badgeBtn && game) {
      badgeBtn.addEventListener('click', async () => {
        const origin = window.location.origin;
        const alt = jt('badge_alt', { title: game.title }, `Play ${game.title} on NexoraPlay`).replace(/[<>"&]/g, '');
        const code = `<a href="${origin}/g/${encodeURIComponent(game.id)}"><img src="${origin}/badge.svg" alt="${alt}" width="196" height="40"></a>`;
        const copied = await copyText(code);
        showToast(copied ? jt('badge_copied', undefined, 'Badge code copied. Paste it on your site or README.') : code);
      });
    }

    const editBtn = document.getElementById('cartridge-edit-btn');
    if (editBtn) {
      editBtn.addEventListener('click', async () => {
        const { GameDetailsSheet } = await part(() => import('../creator/GameDetailsSheet.js'));
        const result = await new GameDetailsSheet().open({ mode: 'edit', game, cover: this._latestCover || '' });
        if (!result) return;
        if (result.action === 'deleted') {
          showToast(cp('deleted'));
          if (this.router?.navigateTo) this.router.navigateTo('/me');
          else window.location.href = '/me';
          return;
        }
        showToast(cp('changes_saved'));
        if (this.router?.navigateTo) this.router.navigateTo(`/g/${encodeURIComponent(game.id)}`, { replace: true });
        else window.location.reload();
      });
    }

    if (game.hasScores) this._initBoard(game);
  }

  /** The board of the day: `game` is one that a player published, or `{ id, title, path }` of a small one. */
  _initBoard(game) {
    const runBestEl = () => document.getElementById('creator-run-best');
    const challengeBtn = document.getElementById('creator-challenge-btn');
    // The server only takes a score with a ticket it signed when this run started.
    let ticket = null;
    let ticketAt = 0;
    const freshTicket = async () => {
      if (ticket && Date.now() - ticketAt < 5 * 60 * 60 * 1000) return ticket;
      // The answer to the play that was counted when the game opened brings the first one along
      const first = await this._counted;
      this._counted = null;
      const res = first?.ticket && Date.now() - first.at < 4 * 60 * 60 * 1000 ? first : await startRun(game.id).catch(() => null);
      if (res?.ok && typeof res.ticket === 'string') {
        ticket = res.ticket;
        ticketAt = res.at || Date.now();
      }
      return ticket;
    };
    this.scoreTracker = new ScoreTracker({
      gameId: game.id,
      submit: async (score, opts) => submitScore(game.id, { score, name: getPlayerName(), ticket: await freshTicket() }, opts),
      onRunBest: (score) => {
        const el = runBestEl();
        if (el) el.textContent = formatScore(score);
        if (challengeBtn) challengeBtn.disabled = false;
        if (score > 0) awardFirstPlayToday(game.id, window.addPlayerXp);
        if (game.path && noteToday(this.starter.id, score)) {
          const paid = window.addPlayerXp?.(XP_AWARDS.QUEST_DEFAULT);
          if (paid) showToast(i18n.t('quests_modal.quest_claimed_toast', { reward: paid, title: game.title }));
        }
        if (score >= 25 && !this._questScored) { this._questScored = true; QuestManager.recordScore(score); }
        if (this.challenge && score > this.challenge.beat && !this._beatAnnounced) {
          this._beatAnnounced = true;
          showToast(cp('beat', { name: this.challenge.by }));
        }
      },
      onSubmitted: () => refreshBoard(game.id)
    });
    refreshBoard(game.id);

    if (challengeBtn) {
      challengeBtn.addEventListener('click', async () => {
        const score = this.scoreTracker?.runBest || 0;
        if (!score) return;
        const url = buildChallengeUrl(window.location.origin, game.id, score, getPlayerName(), game.path);
        const say = (link) => cp('challenge_text', { score: formatScore(score), title: game.title, url: link }).trim();
        if (navigator.share && window.matchMedia?.('(pointer: coarse)').matches) {
          navigator.share({ title: game.title, text: say('').replace(/\s*[:：]$/, '.'), url }).catch(() => {}); // the share window adds the link
          return;
        }
        const copied = await copyText(say(url));
        showToast(copied ? cp('challenge_copied') : url);
      });
    }

    const nameInput = document.getElementById('creator-player-name');
    if (nameInput) {
      nameInput.addEventListener('change', () => {
        nameInput.value = setPlayerName(nameInput.value);
      });
    }

    this._onVisibility = () => {
      if (document.visibilityState === 'hidden') this.scoreTracker?.flush({ keepalive: true });
    };
    document.addEventListener('visibilitychange', this._onVisibility);

    // Daily quests count these games too: only time spent with the game itself, not reading the page
    let played = 0;
    this._questClock = setInterval(() => {
      if (document.hidden || document.activeElement?.id !== 'nexora-cartridge-frame') return;
      played += 5;
      if (played === 15) QuestManager.recordGamePlay(game.id);
      if (played % 60 === 0) QuestManager.recordPlayTime(1);
    }, 5000);
  }

  /** A game played with keys gets them without a click first, unless they are wanted somewhere else. */
  _handKeys() {
    const at = document.activeElement;
    const free = !at || at === document.body || at.id === 'cartridge-restart-btn' || (at.tabIndex < 0 && !at.matches('input, textarea, select'));
    const windowOpen = [...document.querySelectorAll('[aria-modal="true"]')].some((el) => el.getClientRects().length > 0);
    if (!free || windowOpen || isTouchScreen() || !keysInGame(wholeCode(this.cartridge?.html))) return;
    document.getElementById('nexora-cartridge-frame')?.focus({ preventScroll: true });
  }

  /** The game speaks of playing with a friend on another device (`NexoraCartridge.live`). */
  async _fromLive(said) {
    const link = this._gameLink();
    if (said.uses) this._liveKnown = true;
    if (said.uses && link && canPlayLive()) {
      const button = document.getElementById('cartridge-live-btn');
      if (button?.hidden) {
        button.hidden = false;
        button.addEventListener('click', () => this._fromLive({ invite: true }));
        // From the list of games to play with a friend elsewhere: that is what they came for
        if (new URLSearchParams(window.location.search).get('online') === '1' && !this._invited) this._fromLive({ invite: true, asked: true });
      }
    }
    if (said.invite) {
      if (!said.asked && navigator.userActivation && !navigator.userActivation.hasBeenActive) return; // nobody pressed anything yet
      if (!link) { showToast(cp('live_publish')); return; }
    }
    const invited = said.uses && this._invited ? invitedTo() : '';
    if (!this._live && !said.invite && !invited) return;
    const { MadeLive } = await part(() => import('../creator/liveMade.js'));
    if (this._isGone || !document.getElementById('nexora-cartridge-frame')) return;
    this._live = this._live || new MadeLive({
      id: String(this.creatorGame?.id || this.cartridge.id),
      title: this.creatorGame?.title || this.cartridge.title,
      link,
      post: (payload) => document.getElementById('nexora-cartridge-frame')?.contentWindow?.postMessage({ type: 'NEXORA_CARTRIDGE_LIVE', payload }, '*'),
      focus: () => document.getElementById('nexora-cartridge-frame')?.focus({ preventScroll: true })
    });
    // The game said that it listens before anybody asked for a friend, and says it only once
    if (this._liveKnown) this._live.heard = true;
    this._live.fromGame(said);
    if (invited) { this._invited = false; this._live.open(invited); }
  }

  /** Where others open this game, or '' for a draft nobody else can open. */
  _gameLink() {
    if (this.creatorGame) return `${window.location.origin}/g/${encodeURIComponent(this.creatorGame.id)}`;
    const id = String(this.cartridge?.id || '');
    return id.startsWith('starter-') ? `${window.location.origin}${smallPath(id)}` : '';
  }

  /** The game's own Share button: its words, with the address of the game and no other. */
  async _shareFromGame({ title, text }) {
    const game = this.creatorGame;
    let url = this._gameLink();
    // A link the game made about itself, with a level or a match in it, goes out as it is
    const own = url ? String(text || '').split(url)[1]?.match(/^[?#]\S{1,6000}/) : null;
    if (own) url += own[0];
    const words = String(text || '').replace(/https?:\/\/\S+/g, '').replace(/[ \t]+$/gm, '').trim().slice(0, 1000);
    if (navigator.share) {
      try {
        await navigator.share({ title: String(title || game?.title || '').slice(0, 120), ...(words && { text: words }), ...(url && { url }) });
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
    }
    if (await copyText([words, url].filter(Boolean).join('\n'))) showToast(cp('result_copied'));
    document.getElementById('nexora-cartridge-frame')?.focus({ preventScroll: true });
  }

  /** A picture, a clip or a save the player asked the game for. Nothing that could run, and only right after a press. */
  _saveFromGame({ name, file }) {
    if (!(file instanceof Blob) || navigator.userActivation?.isActive === false || Date.now() - (this._fileAt || 0) < 800) return;
    this._fileAt = Date.now();
    const said = String(name || '').replace(/[^\p{L}\p{N} ._-]+/gu, ' ').trim();
    const ending = /\.([a-z0-9]{2,5})$/i.exec(said)?.[1].toLowerCase();
    const type = file.type.split(';')[0].toLowerCase();
    const kind = GAME_FILES[type] ? type : Object.keys(GAME_FILES).find((k) => (!type || type === 'application/octet-stream') && GAME_FILES[k] === ending);
    if (!kind || file.size > 25_000_000) { showToast(cp('file_refused')); return; }
    const full = `${said.replace(/(?:\.[a-z0-9]{2,5})+$/i, '').replace(/^[. ]+/, '').slice(0, 60) || 'game'}.${GAME_FILES[kind]}`;
    downloadText(full, file, kind);
    showToast(cp('file_saved', { file: full }));
  }

  _fillsScreen(stage) {
    return Boolean(document.fullscreenElement) || stage.classList.contains('is-pseudo-fullscreen');
  }

  /** Shows the game on the whole screen or back in its page; an iPhone only has the second-best way. */
  _fillScreen(stage, on) {
    const instead = (yes) => {
      stage.classList.toggle('is-pseudo-fullscreen', yes);
      document.body.classList.toggle('has-pseudo-fullscreen', yes);
      document.getElementById('cartridge-fs-exit')?.classList.toggle('hidden', !yes);
      this._onFullscreenChange?.();
    };
    if (!on) {
      if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
      if (stage.classList.contains('is-pseudo-fullscreen')) instead(false);
    } else if (!this._fillsScreen(stage)) {
      if (stage.requestFullscreen) stage.requestFullscreen().catch(() => instead(true));
      else instead(true);
    }
    document.getElementById('nexora-cartridge-frame')?.focus({ preventScroll: true });
  }

  /** The sentence that goes with a shared game link. A maker sharing an entry names the theme. */
  _shareText(game) {
    const mine = Boolean(getCreatorId() && getCreatorId() === game.creatorId);
    const jam = game.jam ? jamById(game.jam) : null;
    if (mine && jam) {
      return jt('share_entry', { title: game.title, theme: themeTitle(jam.theme) }, `I made ${game.title} for this week's NexoraPlay theme, ${themeTitle(jam.theme)}. Play it free in your browser.`);
    }
    if (mine) {
      return jt('share_mine', { title: game.title }, `I made ${game.title} with AI. Play it free in your browser.`);
    }
    return jt('share_other', { title: game.title }, `Play ${game.title}, free in your browser.`);
  }

  /** A link to the weekly theme the game was entered in, if any. */
  _jamChip(game) {
    const jam = game?.jam ? jamById(game.jam) : null;
    if (!jam) return '';
    const label = jt('chip', { theme: themeTitle(jam.theme) }, `Theme: ${themeTitle(jam.theme)}`);
    return `<a class="player-category-chip player-jam-chip" href="/jam/${escapeAttribute(jam.id)}" data-link>${escapeHtml(label)}</a>`;
  }

  _initPublishButtons() {
    const open = async () => {
      const { GameDetailsSheet } = await part(() => import('../creator/GameDetailsSheet.js'));
      const result = await new GameDetailsSheet().open({
        mode: 'publish',
        html: this.cartridge.html,
        title: this.cartridge.title,
        tool: this.cartridge.tool,
        remixOf: this.cartridge.remixOf || null,
        cover: this._latestCover || ''
      });
      if (!result || result.action !== 'published' || !result.game) return;
      if (this.isSavedLocally) await markCartridgePublished(this.cartridge.id, result.game.id).catch(() => false);
      const link = `${window.location.origin}/g/${encodeURIComponent(result.game.id)}`;
      // A clipboard write can stay pending (a permission prompt, or focus inside the game
      // frame), so it never holds up the move to the game's public page.
      const copied = await Promise.race([
        copyText(link),
        new Promise(resolve => setTimeout(() => resolve(false), 700))
      ]);
      const enteredJam = result.game.jam ? jamById(String(result.game.jam)) : null;
      showToast(enteredJam
        ? jt(copied ? 'published_entered_copied' : 'published_entered', { theme: themeTitle(enteredJam.theme) }, `Published and entered in this week's theme, ${themeTitle(enteredJam.theme)}.`)
        : cp(copied ? 'published_copied' : 'published'));
      if (this.router?.navigateTo) this.router.navigateTo(`/g/${encodeURIComponent(result.game.id)}`);
      else window.location.href = `/g/${encodeURIComponent(result.game.id)}`;
    };
    document.getElementById('cartridge-publish-btn')?.addEventListener('click', open);
    document.getElementById('cartridge-update-btn')?.addEventListener('click', async () => {
      const { GameDetailsSheet } = await part(() => import('../creator/GameDetailsSheet.js'));
      const game = this.updated;
      const result = await new GameDetailsSheet().open({ mode: 'edit', game, html: this.cartridge.html, cover: this._latestCover || '' });
      if (!result) return;
      if (result.action === 'saved') await markCartridgePublished(this.cartridge.id, game.id).catch(() => false);
      showToast(cp(result.action === 'saved' ? 'changes_saved' : 'deleted'));
      const to = result.action === 'saved' ? `/g/${encodeURIComponent(game.id)}` : '/me';
      if (this.router?.navigateTo) this.router.navigateTo(to);
      else window.location.href = to;
    });
    document.getElementById('cartridge-publish-nudge-btn')?.addEventListener('click', open);
  }

  unmount() {
    this._isGone = true;
    XPManager.flushPendingLevelUp();
    this._live?.dispose();
    this._live = null;
    this._barRoom?.();
    this._tilt?.stop();
    donePlaying();
    this._tilt = null;
    this._pad?.release();
    this._pad = null;
    if (this.scoreTracker) {
      this.scoreTracker.destroy();
      this.scoreTracker = null;
    }
    if (this._onVisibility) {
      document.removeEventListener('visibilitychange', this._onVisibility);
      this._onVisibility = null;
    }
    clearInterval(this._questClock);
    this._nearby?.disconnect();
    (this._thumbTimers || []).forEach(clearTimeout);
    this._thumbTimers = [];
    if (this._onFullscreenChange) {
      document.removeEventListener('fullscreenchange', this._onFullscreenChange);
      this._onFullscreenChange = null;
      document.body.classList.remove('has-pseudo-fullscreen');
    }
    if (this._onGamepadConnected) {
      window.removeEventListener('gamepadconnected', this._onGamepadConnected);
      this._onGamepadConnected = null;
    }
    if (this._onGamepadDisconnected) {
      window.removeEventListener('gamepaddisconnected', this._onGamepadDisconnected);
      this._onGamepadDisconnected = null;
    }
    if (this._gamepadRaf !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this._gamepadRaf);
      this._gamepadRaf = null;
    }
    if (this._messageHandler) {
      clearInterval(this._watch);
      clearTimeout(this._lostTimer);
      window.removeEventListener('message', this._messageHandler);
      this._messageHandler = null;
    }
    const iframe = document.getElementById('nexora-cartridge-frame');
    if (iframe) {
      try {
        iframe.contentWindow?.postMessage({ type: 'NEXORA_CARTRIDGE_DESTROY' }, '*');
      } catch (_) {}
      try {
        this._pendingCartridgeHtml = null;
        iframe.src = 'about:blank';
      } catch (_) {}
    }
  }

  /** An error in a game goes to the person who made it, in words their AI tool can work with. */
  _showProblem({ message, line, col, here } = {}) {
    const panel = document.getElementById('cartridge-problem');
    if (!panel || this._problem || typeof message !== 'string') return;
    // The line as the game has it, when it is one of its own and short enough to help
    const code = brokenLine(this._sentHtml, { message, line, col, here });
    const known = code && code.length <= 300 && String(this.cartridge?.html || '').includes(code);
    const text = message.slice(0, 300) + (known ? `\n${code}` : '');
    // A browser without 3D graphics makes the same noise, and there the game is not to blame
    setTimeout(() => {
      if (this._no3d || this._outside || !panel.isConnected) return;
      this._problem = text;
      document.getElementById('cartridge-problem-text').textContent = message.slice(0, 300);
      panel.classList.remove('hidden');
    }, /webgl/i.test(message) ? 2000 : 900);
  }

  /** The game wants to see or hear the player. Its maker gets the question for the AI, a player the reason. */
  _sayDenied() {
    const panel = document.getElementById('cartridge-problem');
    if (!panel) {
      if (!this._outside) showToast(cp('denied_toast'));
      this._outside = 'denied';
      return;
    }
    if (this._outside === 'denied') return;
    this._outside = 'denied';
    panel.querySelector('h2').textContent = cp('denied_title');
    document.getElementById('cartridge-problem-text').textContent = cp('denied_body');
    panel.classList.remove('hidden');
  }

  /** The game no longer answers, or answers again. Its maker gets the question for the AI, a player the way out. */
  _sayStuck(on) {
    if (on === Boolean(this._stuck)) return;
    this._stuck = on;
    const panel = document.getElementById('cartridge-problem');
    if (on) {
      showToast(cp('stuck_toast'));
      if (!panel || this._outside || this._problem) return;
      this._outside = 'stuck';
      panel.querySelector('h2').textContent = cp('stuck_title');
      document.getElementById('cartridge-problem-text').textContent = cp('stuck_body');
      panel.classList.remove('hidden');
    } else if (this._outside === 'stuck') {
      this._outside = '';
      panel?.classList.add('hidden');
      if (panel) panel.querySelector('h2').textContent = cp('problem_title');
    }
  }

  /** Files the game asks for and cannot have: said before any error, which often only follows from them. */
  _showOutside(urls, kind = '') {
    const panel = document.getElementById('cartridge-problem');
    const list = (Array.isArray(urls) ? urls : []).filter((u) => typeof u === 'string' && /^https?:\/\//.test(u)).map((u) => u.slice(0, 200)).slice(0, 8);
    // Hand and face trackers come from elsewhere too, but bringing them along would not help: they need the camera
    if (list.some((u) => /mediapipe|handpose|hand-pose|face-?api|facemesh|posenet|pose-detection|webgazer|jeelizFace/i.test(u))) { this._sayDenied(); return; }
    if (!panel || !list.length || this._outside === 'denied') return;
    // Whatever stays out ends up in the words for the AI, whichever message came first
    this._far = [...new Set([...(this._far || []), ...list.filter((u) => !u.startsWith(`${window.location.origin}/`))])].slice(0, 12);
    const say = (what) => {
      this._stoodIn = what;
      document.getElementById('cartridge-problem-text').textContent = cp(`outside_${what}`, { host: this._far[0].split('/')[2].replace(/^www\./, '') });
    };
    if (kind && (this._outside || this._problem)) {
      if (this._outside === 'outside') this._problem = this._far.join('\n');
      // Pictures and sounds report one after the other: the note then speaks of both
      if (this._stoodIn && this._stoodIn !== kind) say('both');
      return;
    }
    // Addresses on our own site are files of the game that did not come along with its page
    const here = `${window.location.origin}/`;
    const own = list.filter((u) => u.startsWith(here)).map((u) => u.slice(here.length).replace(/^games\/shared\//, '').replace(/[?#].*$/, ''));
    const far = list.filter((u) => !u.startsWith(here));
    this._outside = far.length ? 'outside' : 'lacking';
    this._problem = (far.length ? this._far : own).join('\n');
    panel.querySelector('h2').textContent = cp(`${this._outside}_title`);
    if (far.length) say(kind || 'body');
    else document.getElementById('cartridge-problem-text').textContent = cp('lacking_body', { file: own.slice(0, 2).join(', ') + (own.length > 2 ? '…' : '') });
    if (!kind) this._stoodIn = '';
    panel.classList.remove('hidden');
  }

  destroy() {
    this.unmount();
  }
}
