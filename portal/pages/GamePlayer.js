/**
 * Nexora Game Player View
 * Handles loading, canvas full-screen mapping, and iframe lifecycle purging.
 * Premium build: CSS-class driven, shared GameCard component, mobile fullscreen prompt.
 */

import { isSaved, saveGames } from '../utils/offlineGames.js';
import { GAMES_DATABASE } from '../metadata/games-db.js';
import { updatePageSEO, gameShots, generateGameSchema, linkPicture } from '../metadata/seo-manager.js';
import { renderGameCard, initGameCards } from '../components/GameCard.js';
import { RecommendationEngine } from '../utils/recommendationEngine.js';
import { Leaderboard } from '../components/Leaderboard.js';
import { ShareCardModal } from '../components/ShareCardModal.js';
import { MONETIZATION_CONFIG } from '../config/monetization.config.js';
import { mountBannerAd, hasBannerToShow } from '../components/AdContainer.js';
import { showToast } from '../components/Toast.js';
import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { i18n } from '../utils/i18n.js';
import {
  signScore,
  verifyScore,
  verifyChallengeStatus,
  validateScoreInput,
  sanitizeSeed,
  sanitizeNickname,
  computeChallengeFingerprint,
  hasConsumedChallenge,
  markChallengeConsumed,
  signGameplayTelemetry,
  verifyGameplayPlausibility,
  DEFAULT_MAX_POINTS_PER_SECOND,
  MIN_NONZERO_SCORE_DURATION_MS,
  EMPTY_INPUT_TRACE_DIGEST
} from '../utils/cryptoVerify.js';
import { verifyBitPackChallengeStatus } from '../utils/challengeManager.js';
import { awardFirstPlayToday, awardRoundCompleted, clampGameXp, XP_AWARDS, XP_LIMITS } from '../utils/xpRules.js';
import { XPManager } from '../utils/xpManager.js';
import { QuestManager } from '../utils/questManager.js';
import { analytics } from '../utils/analytics.js';
import { GAME_TO_PORTAL, PORTAL_TO_GAME } from '../../games/shared/protocol.js';
import { BUILD_KINDS } from '../../shared/builds.js';
import { canPlayLive, invitedTo, isLiveGame, liveMove } from '../components/liveGames.js';
import { isModalOpen } from '../utils/a11y.js';
import { StorageVault } from '../utils/storageEngine.js';
import { icon } from '../utils/icons.js';
import { padMake, padName, padWords, currentPadMake } from '../utils/padNames.js';
import { backInView } from '../utils/backInView.js';
import { roomForBar } from '../utils/barRoom.js';
import { donePlaying, stillPlaying } from '../utils/keepAwake.js';
import { capFor, keyLayout, withCaps } from '../utils/keyLayout.js';
import { StarRoad } from '../utils/starRoad.js';
import { part } from '../utils/part.js';

/** The game opens in the player's language and names the keys on their keyboard (games/shared/nexora-lang.js). */
const gameLangParam = () => {
  const locale = i18n.getLocale();
  return (locale && locale !== 'en' ? `&lang=${encodeURIComponent(locale)}` : '') + (keyLayout() ? `&kb=${keyLayout()}` : '');
};

function computeDailySeed4(gameId = 'nx') {
  const dayUtc = new Date().toISOString().slice(0, 10);
  const input = `${String(gameId || 'nx')}:${dayUtc}`;
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return (h % 1679616).toString(36).toUpperCase().padStart(4, '0').slice(-4);
}

const SAFE_STATE_KEY_RE = /^[A-Za-z0-9_.:-]{1,64}$/;
const SAFE_STATE_STR_RE = /^[A-Za-z0-9_.:/#%, +-]{0,160}$/;
const DANGEROUS_SCHEME_RE = /^(?:javascript|vbscript|data)\s*(?::|%3a)/i;
const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

// Some games keep a list or a table as JSON text (Touge's garage, a level you built). It goes through
// only when everything inside it would go through by itself; text inside that text never does.
function isSoundJsonText(text) {
  if (!/^[[{]/.test(text) || text.length > 2048) return false;
  try {
    const value = JSON.parse(text);
    return JSON.stringify(sanitizeInitialStateValue(value, 1, false)) === JSON.stringify(value);
  } catch (_) { return false; }
}

function sanitizeInitialStateValue(val, depth = 0, allowJson = true) {
  if (depth > 4) return undefined;
  if (val === null || typeof val === 'boolean') return val;
  if (typeof val === 'number') return Number.isFinite(val) ? val : undefined;
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (allowJson && isSoundJsonText(trimmed)) return trimmed;
    if (trimmed.length > 160 || DANGEROUS_SCHEME_RE.test(trimmed)) return undefined;
    if (!SAFE_STATE_STR_RE.test(trimmed)) return undefined;
    return trimmed;
  }
  if (Array.isArray(val)) {
    const out = [];
    const len = Math.min(val.length, 128);
    for (let i = 0; i < len; i++) {
      const cleaned = sanitizeInitialStateValue(val[i], depth + 1, allowJson);
      if (cleaned !== undefined) out.push(cleaned);
    }
    return out;
  }
  if (typeof val === 'object') {
    const proto = Object.getPrototypeOf(val);
    if (proto !== null && proto !== Object.prototype) return undefined;
    const out = Object.create(null);
    let count = 0;
    for (const key of Object.keys(val)) {
      if (count >= 64) break;
      if (DANGEROUS_KEYS.has(key) || !SAFE_STATE_KEY_RE.test(key)) continue;
      const cleaned = sanitizeInitialStateValue(val[key], depth + 1, allowJson);
      if (cleaned !== undefined) {
        out[key] = cleaned;
        count++;
      }
    }
    return out;
  }
  return undefined;
}

const canFilm = () => typeof MediaRecorder === 'function' && typeof HTMLCanvasElement !== 'undefined' && typeof HTMLCanvasElement.prototype.captureStream === 'function';

export class GamePlayerView {
  constructor(params, router) {
    this.params = params;
    this.router = router;
    
    // Find active game details in database (support clean ID and legacy slugAliases)
    this.game = GAMES_DATABASE.find(item => item.id === params.id || (Array.isArray(item.slugAliases) && item.slugAliases.includes(params.id)));
    if (this.game && this.game.id !== params.id && typeof window !== 'undefined') {
      try {
        const search = window.location.search || '';
        const currentState = window.history.state || {};
        // Keep the locale prefix (/es/game/...) so a reload does not switch the page language.
        const cleanPath = `/game/${this.game.id}`;
        const localizedPath = typeof router?.localizePath === 'function' ? router.localizePath(cleanPath) : cleanPath;
        window.history.replaceState(currentState, '', `${localizedPath}${search}`);
      } catch (_) {}
    }
    this.iframeElement = null;
    this.onMessageReceived = this.handleSdkMessage.bind(this);
    
    // Generate 128-bit cryptographically secure session nonce (SEC-06)
    const nonceBytes = new Uint8Array(16);
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      crypto.getRandomValues(nonceBytes);
    } else {
      for (let i = 0; i < 16; i++) nonceBytes[i] = Math.floor(Math.random() * 256);
    }
    this.sessionNonce = Array.from(nonceBytes).map(b => b.toString(16).padStart(2, '0')).join('');
    this._invalidatedNonces = new Set();
    this._isDisposed = false;
    this._isTearingDown = false;
    this.isMounting = false;
    this.mountWatchdogTimer = null;
    this.MOUNT_TIMEOUT_THRESHOLD = 12000;
    
    // Diagnostic FPS state
    this.diagTime = 0;
    this.diagFrames = 0;
    this.diagActive = false;
    this.loadStartTime = Date.now();
    this.lastBreakTimestamp = 0;
    this.isReloading = false;
    this._suppressNextLoadXp = false;
    // Without internet a game that was never saved cannot open: say so, and show the ones that can.
    this._outOfReach = Boolean(this.game) && typeof navigator !== 'undefined' && navigator.onLine === false && !isSaved(this.game.id);
    this.isGameRunning = false;
    this.isGamePaused = false;
    this._isGraphicsContextLost = false;
    this._lastContextLostToastAt = 0;
    this._lastContextRestoredToastAt = 0;

    // Parse Zero-Backend Viral Challenge Link if present (validated against active gameId)
    const rawSeedParam = params?.seed || params?.queryMap?.seed;
    const sanitizedParamSeed = sanitizeSeed(rawSeedParam, 64, '');
    this.challenge = this.game ? ShareCardModal.parseChallengeFromUrl(this.game.id) : null;
    this.challengeBeaten = false;
    this._activeChallengeFingerprint = this.challenge ? computeChallengeFingerprint(this.challenge) : '';
    this._challengeAlreadyConsumed = !!(this._activeChallengeFingerprint && hasConsumedChallenge(this._activeChallengeFingerprint));
    if (this.challenge && this._challengeAlreadyConsumed) {
      this.challenge.alreadyClaimed = true;
    }
    this.currentSessionSeed = this.challenge?.seed ||
                              sanitizedParamSeed ||
                              computeDailySeed4(this.game?.id);
    this.gameplayStartTime = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    this._bootPerfNow = this.gameplayStartTime;
    this._sessionInteractionCount = 0;
    this._hasGameplayStarted = false;
    this._hasAwardedActivePlay = false;
    this._activePlaySeconds = 0;
    this._playtimeAccumSec = 0;
    this._lastInteractionTs = 0;
    this._roundCompletedOnce = false;
    this._runTokenPending = false;
    this._latestTelemetry = null;
    this._latestTelemetrySig = null;
    this.breakTimeout = null;
    this._readyFailsafeTimer = null;
    this._hasRecordedSessionPlay = false;
    this._activeRunToken = null;
    this._isTabHidden = (typeof document !== 'undefined') ? Boolean(document.hidden) : false;
    this._isScrolledOut = false;
    this._inAdBreak = false;
    this._hasTrackedReady = false;
    this._hasSentChallengeInit = false;
    this._pendingScoreSealPromise = null;
    this._saveStateLastSentAt = 0;
    this._saveStateThrottleTimer = null;
    this._saveStatePending = null;
    this._saveStateChain = Promise.resolve();

    // Sub-components are instantiated in init() to avoid DOM/window leaks during aborted router navigations
    this.shareCardModal = null;
    this.leaderboard = null;
    this.reviews = null;
    this.highScoreToastTimeout = null;
    this._lastGameOverTime = 0;
    this._lastScoreTime = 0;
    this._lastXpTime = 0;
    this._lastSubmittedScoreKey = null;
    this._lastSubmittedScoreAt = 0;
    this._onIframeInteraction = () => {
      this._sessionInteractionCount = (this._sessionInteractionCount || 0) + 1;
      this._lastInteractionTs = Date.now();
    };
    this._onWindowBlur = null;
    this._lastHapticTime = 0;
    this._gamepadHudActive = false;
    this._gamepadHudFocusedEl = null;
  }

  /** Keys and touch in one line, for the "how do you play" answer. */
  /** Games where Shift is a move (dash, drift, nitro) or letters are typed: Shift+S there is play, not Share. */
  _playsWithShift() {
    return (this.game?.controls?.keybindings || []).some((b) => (b.keys || []).some((k) => /^(Shift|A-Z)$/.test(k)));
  }

  /** Questions and answers under the game; the page's search data says exactly the same. */
  _faq() {
    const words = { title: this.game.title, cat: i18n.t(`common.categories.${String(this.game.category || '').toLowerCase()}`), controls: this._faqControls() };
    const list = [1, 2, 3, 4].map((n) => [i18n.t(`seo.faq_q${n}`, words), String(i18n.t(`seo.faq_a${n}`, words)).replace(/\.{2,}/g, '.')]);
    if (isLiveGame(this.game.id)) list.unshift([i18n.t('seo.faq_live_q', words), i18n.t('seo.faq_live_a', { button: i18n.t('live.button') })]);
    const { kind } = BUILD_KINDS[this.game.id] || {};
    if (kind === 'road') list.unshift([i18n.t('seo.faq_road_q'), i18n.t('seo.faq_road_a')]);
    if (kind === 'trap') list.unshift([i18n.t('seo.faq_trap_q'), i18n.t('seo.faq_trap_a')]);
    if (kind === 'puzzle') list.unshift([i18n.t('seo.faq_puzzle_q'), i18n.t('seo.faq_puzzle_a')]);
    if (kind === 'word') list.unshift([i18n.t('seo.faq_word_q'), i18n.t('seo.faq_word_a')]);
    if (kind === 'room') list.unshift([i18n.t('seo.faq_room_q'), i18n.t('seo.faq_room_a')]);
    if (this.game.id === 'neon-chess') list.unshift([i18n.t('seo.faq_friend_q'), i18n.t('seo.faq_friend_a')]);
    return list;
  }

  _faqControls() {
    const local = this._localControls();
    const own = this.game.controls || {};
    const tidy = (t) => String(t || '').trim().replace(/[.。]+$/, '');
    const keys = withCaps(tidy(local.summary || own.summary));
    const touch = tidy(local.touch || own.touch);
    if (keys && touch && keys !== touch) return `${keys}. ${i18n.t('common.player_controls.touchscreen_mobile')}: ${touch}`;
    return keys || touch || tidy(i18n.t('player.tap_drag'));
  }

  _safeStorageGet(key, fallback = null) {
    try {
      if (typeof localStorage === 'undefined') return fallback;
      const val = localStorage.getItem(key);
      return val !== null && val !== undefined ? val : fallback;
    } catch (_) {
      return fallback;
    }
  }

  _safeStorageSet(key, value) {
    try {
      if (typeof localStorage === 'undefined') return false;
      localStorage.setItem(key, String(value));
      return true;
    } catch (_) {
      return false;
    }
  }

  _safeStorageRemove(key) {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(key);
      }
    } catch (_) {}
  }

  _safeJsonParse(raw, fallback = null) {
    if (!raw || typeof raw !== 'string') return fallback;
    try {
      const parsed = JSON.parse(raw);
      return parsed ?? fallback;
    } catch (_) {
      return fallback;
    }
  }

  _isAnyPaused() {
    return Boolean(this._isTabHidden || this._isScrolledOut || this._gamepadHudActive || this._inAdBreak || this._clipOpen);
  }

  _syncPauseState({ allowResume = true, breakPayload = null } = {}) {
    const shouldPause = this._isAnyPaused();
    const wasPaused = this.isGamePaused;
    this.isGamePaused = shouldPause;
    const cw = this.iframeElement?.contentWindow;
    if (!cw || this._isDisposed) return;
    try {
      if (shouldPause) {
        if (!wasPaused) {
          cw.postMessage({
            type: PORTAL_TO_GAME.PAUSE_GAME,
            nonce: this.sessionNonce,
            payload: { isPaused: true }
          }, '*');
        }
      } else if (allowResume && (wasPaused || breakPayload)) {
        const msg = {
          type: PORTAL_TO_GAME.RESUME_GAME,
          nonce: this.sessionNonce
        };
        if (breakPayload) msg.payload = breakPayload;
        cw.postMessage(msg, '*');
      }
    } catch (_) {}
  }

  /** The built-in games' own end card names a new best and who won a dare, so no note covers it. */
  _endCardTells() {
    return String(this.game?.src || '').startsWith('/games/active/');
  }

  /**
   * Constructs the deterministic iframe src URL, injecting the challenge seed, origin, session nonce,
   * Frame-0 mute state, and bounded initial save state (<= 8192 chars) for sandboxed instant hydration.
   */
  _getIframeSrc() {
    if (!this.game) return 'about:blank';
    const sep = this.game.src.includes('?') ? '&' : '?';
    const origin = (typeof window !== 'undefined' && window.location.origin) ? encodeURIComponent(window.location.origin) : '';

    const isMuted = this._safeStorageGet('nexora_game_muted') === 'true';
    let initialStateParam = '';
    const rawSave = this._safeStorageGet('nexora_savestate_' + this.game.id);
    if (rawSave) {
      const parsed = this._safeJsonParse(rawSave, null);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        const isEnvelope = Object.prototype.hasOwnProperty.call(parsed, 'state') &&
          (Object.prototype.hasOwnProperty.call(parsed, 'updatedAt') || Object.prototype.hasOwnProperty.call(parsed, 'version'));
        const unwrapped = isEnvelope ? parsed.state : parsed;
        if (unwrapped && typeof unwrapped === 'object' && !Array.isArray(unwrapped)) {
          try {
            const safeState = sanitizeInitialStateValue(unwrapped, 0);
            if (safeState && Object.keys(safeState).length > 0) {
              const json = JSON.stringify(safeState);
              if (typeof json === 'string' && json.length > 0 && json.length <= 8192) {
                initialStateParam = `&initialState=${encodeURIComponent(json)}`;
              }
            }
          } catch (_) {}
        }
      }
    }

    let forwardedShareParams = '';
    if (typeof window !== 'undefined' && window.location && window.location.search) {
      try {
        const sp = new URLSearchParams(window.location.search);
        for (const key of ['t', 'g', 'p']) {
          const val = sp.get(key);
          if (val && /^[A-Za-z0-9._-]{1,1800}$/.test(val)) {
            forwardedShareParams += `&${key}=${encodeURIComponent(val)}`;
          }
        }
        if (sp.get('build') === '1') forwardedShareParams += '&build=1';   // straight to the game's builder
        if (sp.get('two') === '1') forwardedShareParams += '&two=1';       // straight to a game for two
      } catch (_) {}
    }

    return `${this.game.src}${sep}seed=${encodeURIComponent(this.currentSessionSeed)}&origin=${origin}&nonce=${this.sessionNonce}&muted=${isMuted ? '1' : '0'}${gameLangParam()}${initialStateParam}${forwardedShareParams}${this._nightNames || ''}${this._build?.address || ''}${this._live?.address || ''}`;
  }

  /**
   * Two-phase asynchronous teardown with bounded postMessage handshake race.
   * Guarantees WebGL loseContext, canvas purge, and AudioContext close before DOM detachment.
   * Completely eliminates cross-origin SecurityError exceptions on sandboxed iframes (DEF-11-01, DEF-11-02).
   */
  async _teardownIframeRuntime(targetFrame = null) {
    const iframe = targetFrame || this.iframeElement;
    if (!iframe) return;
    if (iframe.__nexoraTeardownPromise) {
      return iframe.__nexoraTeardownPromise;
    }

    const teardownNonce = this.sessionNonce;
    const teardownPromise = (async () => {
      let cw = null;
      try {
        cw = iframe.contentWindow;
      } catch (_) {}

      if (!cw) {
        try { iframe.src = 'about:blank'; } catch (_) {}
        return;
      }

      // Phase 1: Bounded postMessage handshake race (strict 150ms upper bound) (DEF-11-01, DEF-11-02)
      await new Promise((resolve) => {
        let settled = false;
        let timeout = null;
        let ackHandler = null;

        const finish = () => {
          if (settled) return;
          settled = true;
          if (timeout !== null) {
            clearTimeout(timeout);
            timeout = null;
          }
          if (ackHandler) {
            try { window.removeEventListener('message', ackHandler); } catch (_) {}
            ackHandler = null;
          }
          resolve();
        };

        timeout = setTimeout(finish, 150);

        ackHandler = (e) => {
          if (!e || e.source !== cw) return;
          const msgType = e.data?.type;
          if (msgType !== 'NEXORA_ACK_DESTROY' && msgType !== GAME_TO_PORTAL?.ACK_DESTROY) return;
          const ackNonce = e.data?.payload?.nonce ?? e.data?.nonce;
          if (teardownNonce && ackNonce !== teardownNonce) return;
          finish();
        };
        window.addEventListener('message', ackHandler);

        // Dispatch destroy message strictly via postMessage (Zero illegal cross-origin DOM inspection)
        try {
          cw.postMessage({ type: PORTAL_TO_GAME.DESTROY_GAME, nonce: teardownNonce }, '*');
        } catch (_) {
          finish();
        }
      });

      // Phase 2: Sever browsing context while STILL CONNECTED to DOM
      // Flushes canvas backing store, WebGL textures, and Web Audio in Blink/WebKit
      try {
        iframe.src = 'about:blank';
      } catch (_) {}
    })();

    iframe.__nexoraTeardownPromise = teardownPromise;
    try {
      await teardownPromise;
    } finally {
      if (iframe.__nexoraTeardownPromise === teardownPromise) {
        delete iframe.__nexoraTeardownPromise;
      }
    }
  }

  /**
   * Restores keyboard focus directly to the game iframe and contentWindow
   */
  focusGameFrame() {
    if (!this.iframeElement || this._gamepadHudActive) return;
    try {
      if (document.activeElement && document.activeElement !== this.iframeElement && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
      }
      this.iframeElement.focus({ preventScroll: true });
      if (this.iframeElement.contentWindow) {
        this.iframeElement.contentWindow.focus();
      }
    } catch (_) {}
  }

  /** The plain one-line pitch in the player's language; the catalog text is English only. */
  _gameLine() {
    const key = `home_page.lines.${this.game?.id}`;
    const line = i18n.t(key);
    return line && line !== key ? line : (this.game?.description || '');
  }

  async render() {
    if (!this.game) {
      return `
        <div class="page-container">
          <div class="glass-panel player-not-found-card">
            <h1 class="player-not-found-title">${escapeHtml(i18n.t('player.missing_title'))}</h1>
            <p class="player-not-found-desc">${escapeHtml(i18n.t('player.missing_desc'))}</p>
            <a href="/" data-link class="btn-cyber-3d">${escapeHtml(i18n.t('player.missing_back'))}</a>
          </div>
        </div>
      `;
    }

    if (this._outOfReach) {
      const saved = GAMES_DATABASE.filter((g) => isSaved(g.id));
      return `
        <div class="page-container">
          <div class="glass-panel player-not-found-card" id="player-not-saved">
            <h1 class="player-not-found-title">${escapeHtml(i18n.t('player.unsaved_title', { title: this.game.title }))}</h1>
            <p class="player-not-found-desc">${escapeHtml(i18n.t(saved.length ? 'player.unsaved_desc' : 'player.unsaved_none'))}</p>
          </div>
          <div class="game-grid">${saved.map((g, i) => renderGameCard(g, { staggerIndex: i })).join('')}</div>
          <div class="load-more-wrapper"><a href="/" data-link class="btn-cyber">${escapeHtml(i18n.t('player.missing_back'))}</a></div>
        </div>
      `;
    }

    // A round of a game night (pages/Night.js): both play it with the seed of that round
    if (new URLSearchParams(window.location?.search || '').get('night') === '1') {
      this._nightPart = await part(() => import('../components/NightBar.js')).catch(() => null);
      this.currentSessionSeed = this._nightPart?.nightSeed(this.game.id) || this.currentSessionSeed;
      this._nightNames = this._nightPart?.nightNames(this.game.id) || '';
    }

    // Two friends who go from one game to the next bring their line along (components/livePlay.js)
    this._live = liveMove.take?.(this) || null;

    // Somebody's road or trap from the players' gallery (/builds)
    const asked = new URLSearchParams(window.location?.search || '').get('b');
    if (asked && !this._live) this._build = await part(() => import('../components/BuildBar.js')).then((m) => m.openBuild(this, asked)).catch(() => null);

    // The six most alike stand under the game, all the others beside it: no cover shows twice
    const sameKind = (g) => (g.category === this.game.category ? 0 : 1);
    const relatedGames = RecommendationEngine.getRelatedGames(this.game, GAMES_DATABASE, 6).sort((a, b) => sameKind(a) - sameKind(b));
    const relatedMarkup = relatedGames.map((rg, i) => renderGameCard(rg, { staggerIndex: i })).join('');

    // Beside the game on a wide screen
    const sideRailGames = RecommendationEngine.getRelatedGames(this.game, GAMES_DATABASE, GAMES_DATABASE.length).filter((g) => !relatedGames.includes(g));
    const sideRailMarkup = sideRailGames.map((rg) => {
      const rgId = escapeAttribute(rg.id);
      const rgTitle = escapeHtml(rg.title);
      const rgCatKey = String(rg.category || 'arcade').toLowerCase();
      const rgCatLabel = rgCatKey === '2-player' ? i18n.t('navigation.two_player') : i18n.t(`common.categories.${rgCatKey}`);
      const rgCat = escapeHtml(rgCatLabel);
      const honestMeta = this._getGameHonestMeta(rg);
      return `
        <a href="/game/${rgId}" data-link class="quick-play-card" aria-label="${escapeAttribute(rg.title)}, ${escapeAttribute(rgCatLabel)}${escapeAttribute(honestMeta.ariaSuffix)}">
          <img src="${escapeHtml(rg.thumbnail)}" alt="" width="84" height="63" loading="eager" decoding="async" class="quick-play-thumb">
          <div class="quick-play-info">
            <div class="quick-play-title">${rgTitle}</div>
            <div class="quick-play-meta">
              <span class="quick-play-cat">${rgCat}</span>
              ${honestMeta.badge ? `<span class="quick-play-rating">${escapeHtml(honestMeta.badge)}</span>` : ''}
            </div>
          </div>
        </a>
      `;
    }).join('');

    // Dynamic Tags with crawlable deep links to /tag/:tag (P2-26)
    const tagsMarkup = (this.game.tags || []).map(tag => `
      <a href="/tag/${encodeURIComponent(tag.toLowerCase())}" data-link class="player-tag">#${escapeHtml(((k) => { const v = i18n.t(k); return typeof v === 'string' && v !== k ? v : tag; })(`tag_names.${tag.toLowerCase()}`))}</a>
    `).join('');

    // Generate authentic controls diagram markup (P1-17, P1-18)
    let controlsContent = '';
    if (typeof this.game.controls === 'string') {
      controlsContent = `
        <div class="controls-text-block">
          <p class="controls-text-desc">${escapeHtml(this.game.controls)}</p>
          <div class="controls-platform-badges">
            <span class="controls-platform-badge controls-platform-badge--desktop">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M20 5H4c-1.1 0-1.99.9-1.99 2L2 17c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm-9 3h2v2h-2V8zm0 3h2v2h-2v-2zM8 8h2v2H8V8zm0 3h2v2H8v-2zm-1 2H5v-2h2v2zm0-3H5V8h2v2zm9 7H8v-2h8v2zm0-4h-2v-2h2v2zm0-3h-2V8h2v2zm3 3h-2v-2h2v2zm0-3h-2V8h2v2z"/></svg>
              ${escapeHtml(i18n.t('common.player_controls.desktop_keyboard'))}
            </span>
            <span class="controls-platform-badge controls-platform-badge--touch">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M17 1.01L7 1c-1.1 0-2 .9-2 2v18c0 1.1.9 2 2 2h10c1.1 0 2-.9 2-2V3c0-1.1-.9-1.99-2-1.99zM17 19H7V5h10v14z"/></svg>
              ${escapeHtml(i18n.t('common.player_controls.touchscreen_mobile'))}
            </span>
          </div>
        </div>
      `;
    } else if (this.game.controls && typeof this.game.controls === 'object') {
      const kb = this.game.controls.keybindings || [];
      const localControls = this._localControls();
      const pad = this.game.controls.pad?.rows || null;
      controlsContent = `
        <div class="controls-diagram-grid">
          <div class="controls-group-box controls-group-box--keys">
            <div class="controls-group-title">${escapeHtml(i18n.t('common.player_controls.keyboard_commands'))}</div>
            <div class="controls-binding-list">
              ${kb.map((b, i) => `
                <div class="controls-binding-row">
                  <div class="controls-keycap-cluster">${b.keys.map(k => `<kbd class="cyber-keycap">${escapeHtml(capFor(k))}</kbd>`).join('')}</div>
                  <span class="controls-binding-label">${escapeHtml(localControls.bindings[i] || b.label)}</span>
                </div>
              `).join('')}
            </div>
          </div>
          ${pad ? `
          <div class="controls-group-box controls-group-box--keys">
            <div class="controls-group-title">${escapeHtml(i18n.t('common.player_controls.controller'))}</div>
            <div class="controls-binding-list">
              ${pad.map(([names, i]) => `
                <div class="controls-binding-row">
                  <div class="controls-keycap-cluster">${names.split(' ').map((k) => (k === '+' ? '<span>+</span>' : `<kbd class="cyber-keycap" data-pad-key="${escapeAttribute(k)}">${escapeHtml(k === 'Stick' ? i18n.t('common.player_controls.stick') : padName(k, currentPadMake()))}</kbd>`)).join('')}</div>
                  <span class="controls-binding-label">${escapeHtml(String(localControls.bindings[i] || kb[i]?.label || '').replace(/\s*[(（][^)）]*[)）]\s*$/, ''))}</span>
                </div>
              `).join('')}
            </div>
          </div>` : ''}
          <div class="controls-group-box">
            <div class="controls-group-title">${escapeHtml(i18n.t('common.player_controls.mobile_touch_gestures'))}</div>
            <div class="touch-control-badge">
              <span>${escapeHtml(localControls.touch || this.game.controls.touch || i18n.t('player.tap_drag'))}</span>
            </div>
          </div>
        </div>
      `;
    } else {
      controlsContent = `
        <p class="controls-fallback-note">${escapeHtml(i18n.t('player.controls_in_game'))}</p>
      `;
    }

    const controlsMarkup = `
      <div class="glass-panel controls-diagram-card">
        <div class="controls-card-header">
          <h2 class="player-section-heading">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M20 5H4c-1.1 0-1.99.9-1.99 2L2 17c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm-9 3h2v2h-2V8zm0 3h2v2h-2v-2zM8 8h2v2H8V8zm0 3h2v2H8v-2zm-1 2H5v-2h2v2zm0-3H5V8h2v2zm9 7H8v-2h8v2zm0-4h-2v-2h2v2zm0-3h-2V8h2v2zm3 3h-2v-2h2v2zm0-3h-2V8h2v2z"/></svg>
            ${escapeHtml(i18n.t('common.player_controls.game_controls'))}
          </h2>
        </div>
        ${controlsContent}
        <div class="controls-hotkeys-bar">
          <span><strong class="controls-hotkeys-label">${escapeHtml(this._pageShortcutsLabel())}</strong></span>
          <span><kbd class="cyber-keycap cyber-keycap--sm">Shift+F</kbd> ${escapeHtml(i18n.t('hud.fullscreen'))}</span>
          <span><kbd class="cyber-keycap cyber-keycap--sm">Shift+T</kbd> ${escapeHtml(i18n.t('hud.theater'))}</span>
          <span><kbd class="cyber-keycap cyber-keycap--sm">Shift+C</kbd> ${escapeHtml(i18n.t('hud.lights_out'))}</span>
          <span><kbd class="cyber-keycap cyber-keycap--sm">Shift+M</kbd> ${escapeHtml(i18n.t('hud.mute'))}</span>
          <span><kbd class="cyber-keycap cyber-keycap--sm">Shift+S</kbd> ${escapeHtml(i18n.t('hud.share'))}</span>
        </div>
      </div>
    `;

    const challengeBadgeClass = this.challenge
      ? (this.challenge.status === 'VERIFIED'
          ? (this._challengeAlreadyConsumed ? 'status-consumed' : 'status-verified')
          : this.challenge.status === 'TAMPERED'
            ? 'status-tampered'
            : this.challenge.status === 'EXPIRED'
              ? 'status-expired'
              : 'status-verifying')
      : '';

    return `
      <div class="page-container player-wrapper">
        <!-- Cinema Lights-Out Ambient Backdrop (Inside page-container for matching stacking context) -->
        <div id="cinema-backdrop" class="cinema-backdrop"></div>

        <!-- Soft blurred copy of the game's art that lights the top of the page -->
        <div class="player-ambient" aria-hidden="true"><img class="player-ambient-img" src="/glow/${escapeAttribute(this.game.id)}.webp" alt="" width="96" height="54" decoding="async"></div>

        <!-- Back Navigation Row -->
        <div class="back-btn-container">
          <a href="/" data-link class="control-btn player-back-btn">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>
            <span>${escapeHtml(i18n.t('hud.back_to_dashboard'))}</span>
          </a>
        </div>

        ${this.challenge ? `
        <div id="challenge-mode-banner" class="glass-panel challenge-mode-banner">
          <div class="challenge-banner-info">
            <span class="challenge-banner-icon">${icon('target', 26)}</span>
            <div>
              <div id="challenge-banner-title" class="challenge-banner-title">
                ${escapeHtml(i18n.t('player.challenge_title', { name: sanitizeNickname(this.challenge.challenger, 24, i18n.t('player.rival')) }))}
              </div>
              <div class="challenge-banner-sub">
                ${escapeHtml(i18n.t('player.challenge_target'))}: <strong class="challenge-target-val">${escapeHtml(i18n.t('player.points', { score: i18n.formatNumber(this.challenge.targetScore) }))}</strong>
              </div>
            </div>
          </div>
          <span id="challenge-status-badge" class="challenge-status-badge ${challengeBadgeClass}">
            ${escapeHtml(i18n.t(this.challenge.status === 'VERIFIED' ? (this._challengeAlreadyConsumed ? 'player.badge_done' : 'player.badge_signed') : this.challenge.status === 'TAMPERED' ? 'player.badge_unverified' : this.challenge.status === 'EXPIRED' ? 'player.badge_expired' : 'player.badge_verifying'))}
          </span>
        </div>
        ` : ''}

        <!-- Two columns on a computer: the game and more games beside it -->
        ${(() => {
          const rawAspect = String(this.game?.aspectRatio || this.game?.aspect || (this.game?.orientation === 'portrait' ? '9 / 16' : '16 / 9')).trim().replace(/\s*:\s*/g, ' / ');
          const aspectMatch = rawAspect.match(/^(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)$/);
          const isPortraitViewport = this.game?.orientation === 'portrait' || (aspectMatch && Number(aspectMatch[1]) < Number(aspectMatch[2]));
          const rawThumb = String(this.game?.thumbnail || '').trim();
          const safeThumbCss = (rawThumb && !/['"()\\\n\r]/.test(rawThumb)) ? `url('${escapeAttribute(rawThumb)}')` : 'none';
          const isMutedNow = this._safeStorageGet('nexora_game_muted') === 'true';
          const pocketMuteIcon = isMutedNow
            ? '<path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.21.05-.42.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73 4.27 3zM12 4L9.91 6.09 12 8.18V4z"/>'
            : '<path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/>';
          const pocketMuteLabel = isMutedNow ? i18n.t('pocket_hud.unmute') : i18n.t('pocket_hud.mute');
          return `
        <div class="player-stage-grid">
          <div class="player-stage-main">
            <!-- Phone bar: above the game when upright, over a corner of it when sideways -->
            <div class="pocket-console-hud" id="pocket-console-hud" role="toolbar" aria-label="${escapeAttribute(i18n.t('common.back_to_home'))}">
              <a href="/" data-link class="pocket-hud-btn" id="pocket-back-btn" aria-label="${escapeAttribute(i18n.t('pocket_hud.back'))}" title="${escapeAttribute(i18n.t('pocket_hud.back'))}">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>
              </a>
              <span class="pocket-hud-title">${escapeHtml(this.game.title)}</span>
              <button type="button" class="pocket-hud-btn" id="pocket-mute-btn" aria-label="${escapeAttribute(pocketMuteLabel)}" aria-pressed="${isMutedNow ? 'true' : 'false'}" title="${escapeAttribute(pocketMuteLabel)}">
                <svg viewBox="0 0 24 24" id="pocket-volume-icon" width="20" height="20" fill="currentColor" aria-hidden="true">${pocketMuteIcon}</svg>
              </button>
              <button type="button" class="pocket-hud-btn" id="pocket-fs-btn" aria-label="${escapeAttribute(i18n.t('pocket_hud.fullscreen'))}" title="${escapeAttribute(i18n.t('pocket_hud.fullscreen'))}">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z"/></svg>
              </button>
            </div>
            <!-- Dynamic Game Player Iframe Container -->
            <div class="iframe-container ${isPortraitViewport ? 'portrait-mode' : ''} ${this.game?.wideOnComputers === true ? 'wide-on-computers' : ''}" id="player-viewport-frame" style="--game-aspect: ${escapeAttribute(rawAspect)}; --game-thumb: ${safeThumbCss};">
              <!-- Clean loading overlay -->
              <div id="player-loading-overlay" class="player-loading-overlay">
                <div class="player-loading-inner">
                  <div class="player-loading-spinner"></div>
                  <div class="player-loading-label">
                    ${escapeHtml(i18n.t('player.loading_game', { title: this.game.title }))}
                  </div>
                </div>
              </div>

              <!-- In-Viewport Floating Pseudo-Fullscreen Exit Button -->
              <button type="button" class="pseudo-fs-exit-btn hidden" id="pseudo-fs-exit-btn" aria-label="${escapeAttribute(i18n.t('player.exit_fullscreen'))}">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M5 16h3v3h2v-5H5v2zm3-8H5v2h5V5H8v3zm6 11h2v-3h3v-2h-5v5zm2-14v3h3v2h-5V5h2z"/></svg>
                <span>${escapeHtml(i18n.t('player.exit_fullscreen'))}</span>
              </button>

              <!-- Accessible Keyboard Skip Bar (WCAG 2.1.2 No Keyboard Trap) -->
              <div class="canvas-a11y-bar">
                <button type="button" class="skip-canvas-btn" id="skip-canvas-btn">
                  ${escapeHtml(i18n.t('player.skip_game'))}
                </button>
                <span class="sr-only" id="canvas-keyboard-help">
                  ${escapeHtml(i18n.t('player.keys_help'))}
                </span>
              </div>

              <div tabindex="0" id="iframe-sentinel-before" class="sr-only" aria-label="${escapeAttribute(i18n.t('player.frame_start'))}"></div>
              <iframe 
                src="${this._getIframeSrc()}" 
                class="game-iframe" 
                id="nexora-game-frame"
                title="${escapeAttribute(this.game.title)}"
                tabindex="0"
                aria-describedby="canvas-keyboard-help"
                sandbox="allow-scripts allow-pointer-lock allow-same-origin"
                allow="fullscreen; gamepad; autoplay; vibrate; focus-without-user-activation"
                allowfullscreen
              ></iframe>
              <div tabindex="0" id="iframe-sentinel-after" class="sr-only" aria-label="${escapeAttribute(i18n.t('player.frame_end'))}"></div>
            </div>`;
        })()}

            <!-- Custom Player Control Panel -->
            <div class="control-bar">
              <div class="control-bar-header">
                <div class="player-title-row">
                  <h1 class="player-game-title">
                    ${escapeHtml(this.game.title)}
                  </h1>
                  <span class="player-category-chip">
                    ${escapeHtml(this._categoryLabel())}
                  </span>
                  <span class="player-category-chip player-tool-chip">${escapeHtml(i18n.t('player.made_by_nexora'))}</span>
                  ${this._starsChipMarkup()}
                </div>

                <!-- System Rating Buttons -->
                <div class="player-rating-group">
                  <button class="player-rating-btn" id="ctrl-favorite-btn" title="${escapeAttribute(i18n.t('player.favorite_title'))}" aria-label="${escapeAttribute(i18n.t('player.favorite_title'))}" aria-pressed="false">
                    <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
                  </button>
                  <button class="player-rating-btn" id="ctrl-like-btn" title="${escapeAttribute(i18n.t('player.like_title'))}" aria-label="${escapeAttribute(i18n.t('player.like_title'))}" aria-pressed="false">
                    <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M1 21h4V9H1v12zm22-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2z"/></svg>
                    <span id="ctrl-like-count" class="player-like-count"></span>
                  </button>
                  <button class="player-rating-btn" id="ctrl-dislike-btn" title="${escapeAttribute(i18n.t('player.dislike_title'))}" aria-label="${escapeAttribute(i18n.t('player.dislike_title'))}" aria-pressed="false">
                    <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M15 3H6c-.83 0-1.54.5-1.84 1.22l-3.02 7.05c-.09.23-.14.47-.14.73v2c0 1.1.9 2 2 2h6.31l-.95 4.57-.03.32c0 .41.17.79.44 1.06L8.83 23l6.59-6.59c.37-.36.58-.86.58-1.41V5c0-1.1-.9-2-2-2zm4 0h4v12h-4V3z"/></svg>
                  </button>
                </div>
              </div>

              <div class="control-group">
                <button class="control-btn control-btn--icon" id="ctrl-mute-btn" title="${escapeAttribute(i18n.t('player.t_mute'))}" aria-label="${escapeAttribute(i18n.t('hud.mute'))}" aria-pressed="false">
                  <svg viewBox="0 0 24 24" id="volume-icon" width="15" height="15" aria-hidden="true"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/></svg>
                  <span>${escapeHtml(i18n.t('hud.mute'))}</span>
                </button>
                <button class="control-btn control-btn--icon" id="ctrl-reload-btn" title="${escapeAttribute(i18n.t('hud.reload'))}" aria-label="${escapeAttribute(i18n.t('hud.reload'))}">
                  <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M17.65 6.35C16.2 4.9 14.21 4 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08c-.82 2.33-3.04 4-5.65 4-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z"/></svg>
                  <span>${escapeHtml(i18n.t('hud.reload'))}</span>
                </button>
                <button class="control-btn control-btn--primary" id="ctrl-fs-btn" title="${escapeAttribute(i18n.t('player.t_fs'))}" aria-label="${escapeAttribute(i18n.t('hud.fullscreen'))}" aria-pressed="false">
                  <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z"/></svg>
                  <span>${escapeHtml(i18n.t('hud.fullscreen'))}</span>
                </button>
                <button class="control-btn control-btn--icon" id="ctrl-theater-btn" title="${escapeAttribute(i18n.t('player.t_theater'))}" aria-label="${escapeAttribute(i18n.t('hud.theater'))}" aria-pressed="false">
                  <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M19 6H5c-1.1 0-2 .9-2 2v8c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zm0 10H5V8h14v8z"/></svg>
                  <span>${escapeHtml(i18n.t('hud.theater'))}</span>
                </button>
                <button class="control-btn control-btn--icon" id="ctrl-cinema-btn" title="${escapeAttribute(i18n.t('player.t_lights'))}" aria-label="${escapeAttribute(i18n.t('hud.lights_out'))}" aria-pressed="false">
                  <svg viewBox="0 0 24 24" width="15" height="15" id="cinema-icon" aria-hidden="true"><path d="M9 21c0 .55.45 1 1 1h4c.55 0 1-.45 1-1v-1H9v1zm3-19C8.14 2 5 5.14 5 9c0 2.38 1.19 4.47 3 5.74V17c0 .55.45 1 1 1h6c.55 0 1-.45 1-1v-2.26c1.81-1.27 3-3.36 3-5.74 0-3.86-3.14-7-7-7z"/></svg>
                  <span>${escapeHtml(i18n.t('hud.lights_out'))}</span>
                </button>
                ${isLiveGame(this.game.id) && canPlayLive() ? `<button class="control-btn control-btn--live" id="ctrl-live-btn" title="${escapeAttribute(i18n.t('live.title'))}">
                  <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><circle cx="8" cy="8" r="3.5"/><circle cx="16.5" cy="8" r="3.5"/><path d="M1.5 19c0-3.6 2.9-6 6.500-6 1.700 0 3.200.5 4.300 1.500C13.400 13.500 14.900 13 16.500 13c3.400 0 6 2.400 6 6v1h-21z"/></svg>
                  <span>${escapeHtml(i18n.t('live.button'))}</span>
                </button>` : ''}
                <button class="control-btn" id="ctrl-share-btn" title="${escapeAttribute(i18n.t('player.t_share'))}" aria-label="${escapeAttribute(i18n.t('hud.share'))}">
                  <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor"><path d="M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92 1.61 0 2.92-1.31 2.92-2.92s-1.31-2.92-2.92-2.92z"/></svg>
                  <span>${escapeHtml(i18n.t('hud.share'))}</span>
                </button>
                ${canFilm() ? `<button class="control-btn control-btn--icon control-btn--clip" id="ctrl-clip-btn" title="${escapeAttribute(i18n.t('clip.button'))}" aria-label="${escapeAttribute(i18n.t('clip.button'))}">
                  <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M17 10.5V7a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-3.5l4 4v-11l-4 4z"/></svg>
                  <span>${escapeHtml(i18n.t('clip.button'))}</span>
                </button>` : ''}
                <button class="control-btn control-btn--icon control-btn--phone" id="ctrl-phone-btn" title="${escapeAttribute(i18n.t('phone.title'))}">
                  <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M17 1H7c-1.1 0-2 .9-2 2v18c0 1.1.9 2 2 2h10c1.1 0 2-.9 2-2V3c0-1.1-.9-2-2-2zm0 17H7V4h10v14zm-3.5 3h-3v-1h3v1z"/></svg>
                  <span>${escapeHtml(i18n.t('phone.title'))}</span>
                </button>
              </div>
            </div>
          </div>

          <!-- Instant Side-Rail Discovery (Desktop >= 1280px) -->
          <aside class="player-side-rail">
            <div class="player-side-rail-title">
              <svg class="player-side-rail-icon" viewBox="0 0 24 24" width="16" height="16"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>
              <span>${escapeHtml(i18n.t('player.quick_play'))}</span>
            </div>
            <div class="player-side-rail-grid">
              ${sideRailMarkup}
            </div>
          </aside>
        </div>

        <!-- Sponsor banner: a labelled link, never video or a third-party ad script. Left out
             when nothing is booked, so players never see a placeholder ad. -->
        ${hasBannerToShow() ? `<div class="player-ad-wrap">
          <div id="nexora-banner-slot" class="nexora-ad-slot-wrapper ad-zone-leaderboard" data-game-id="${this.game ? escapeHtml(this.game.id) : 'portal'}" data-creator-id="${this.game ? escapeHtml(this.game.creator || '') : ''}" role="region" aria-label="Sponsor">
            <!-- Mounted dynamically with contain: layout size by mountBannerAd() -->
          </div>
        </div>` : ''}

        <!-- Graphical Controls Diagram -->
        ${controlsMarkup}

        <!-- Related Systems Carousel (Up Next) -->
        ${relatedGames.length > 0 ? `
        <div class="glass-panel related-section-card">
          <h2 class="player-section-heading">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M4 4h7v7H4V4zm9 0h7v7h-7V4zM4 13h7v7H4v-7zm9 0h7v7h-7v-7z"/></svg>
            ${escapeHtml(i18n.t('common.player_controls.more_games_like_this'))}
          </h2>
          <div class="related-scroller">
            ${relatedMarkup}
          </div>
        </div>
        ` : ''}

        ${BUILD_KINDS[this.game.id] ? '<section class="glass-panel related-section-card" id="player-builds-row" hidden></section><div id="player-builds-near"></div>' : ''}

        <!-- Pictures taken inside the game, further in than its first screen -->
        <section class="glass-panel related-section-card" aria-labelledby="game-shots-title">
          <h2 class="player-section-heading" id="game-shots-title">${escapeHtml(i18n.t('common.player_controls.pictures'))}</h2>
          <div class="game-shots">
            ${gameShots(this.game.id).map((shot, i) => `<img class="game-shot" src="${shot}" alt="${escapeAttribute(this.game.title)} ${i + 1}" width="800" height="450" loading="lazy" decoding="async">`).join('')}
          </div>
        </section>

        <!-- Leaderboard -->
        <div id="player-leaderboard-mount" class="player-widget-mount"></div>

        <!-- Under Player Metadata Description Sheet -->
        <div class="player-meta-grid">
          <div class="glass-panel player-sheet-card player-meta-col player-meta-col--about">
            <div>
              <h2 class="player-section-heading">${escapeHtml(i18n.t('common.player_controls.about_game'))}</h2>
              <p class="player-sheet-body">
                ${escapeHtml(this._gameLine())}
              </p>
              ${this._howToText() ? `
              <p class="player-sheet-body">
                ${escapeHtml(this._howToText())}
              </p>
              ` : ''}
            </div>
          </div>

          <div class="glass-panel player-meta-col">
            <div>
              <div class="player-meta-label">${escapeHtml(i18n.t('player.made_by'))}</div>
              <div class="player-creator-row">
                <div class="player-creator-name">${escapeHtml(this.game.creator)}</div>
                <span class="kid-safe-chip">${escapeHtml(i18n.t('seo.kid_safe_badge'))}</span>
              </div>
            </div>
            <div>
              <div class="player-meta-label">${escapeHtml(i18n.t('player.tags_label'))}</div>
              <div class="player-tags-list">
                ${tagsMarkup}
              </div>
            </div>
          </div>
        </div>

        <!-- Visible FAQ Section Matching Schema.org FAQPage (DEF-12-02) -->
        <section class="glass-panel game-faq-section" aria-label="${escapeAttribute(i18n.t('seo.faq_heading'))}">
          <h2 class="player-section-heading">${escapeHtml(i18n.t('seo.faq_heading'))}</h2>
          <div class="faq-list">
            ${this._faq().map(([q, a]) => `
            <div class="faq-item">
              <h3>${escapeHtml(q)}</h3>
              <p>${escapeHtml(a)}</p>
            </div>`).join('')}
          </div>
        </section>

      </div>
    `;
  }


  /** The short how-to line in the player's language, or the game's own text when none is written. */
  _howToText() {
    const key = `game_howto.${this.game?.id}`;
    const val = i18n.t(key);
    return typeof val === 'string' && val !== key ? val : (this.game?.howToPlay || '');
  }

  /**
   * This game's control labels in the player's language (game_controls.<id> in the locale files).
   * Missing pieces fall back to the English in games-db, so a new game still shows its controls.
   */
  /** "Page shortcuts:" heading for the Shift+key list, translated where a locale has it. */
  _pageShortcutsLabel() {
    const v = i18n.t('player.page_shortcuts');
    return typeof v === 'string' && v !== 'player.page_shortcuts' ? v : 'Page shortcuts:';
  }

  _localControls() {
    const key = `game_controls.${this.game?.id}`;
    const val = i18n.t(key);
    const obj = val && typeof val === 'object' ? val : {};
    return {
      bindings: Array.isArray(obj.bindings) ? obj.bindings : [],
      touch: typeof obj.touch === 'string' ? obj.touch : '',
      summary: typeof obj.summary === 'string' ? obj.summary : ''
    };
  }

  /** The Star Road count for this game, beside its title. Built-in games only. */
  /** The game's category in the player's language ("Racing" reads سباقات in Arabic). */
  _categoryLabel() {
    const raw = String(this.game?.category || '');
    const key = `common.categories.${raw.toLowerCase()}`;
    const label = raw ? i18n.t(key) : '';
    return label && label !== key ? label : raw;
  }

  _starsChipMarkup() {
    const road = StarRoad.forGame(this.game?.id);
    const text = road.stars > 0 ? i18n.t('star_road.chip_count', { stars: road.stars, max: road.max }) : i18n.t('star_road.chip_new');
    return `<span class="player-stars-chip${road.stars > 0 ? '' : ' player-stars-chip--new'}" id="player-stars-chip" title="${escapeAttribute(i18n.t('star_road.chip_title'))}">
      <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
      <span id="player-stars-text">${escapeHtml(text)}</span>
    </span>`;
  }

  _refreshStarsChip() {
    const chip = document.getElementById('player-stars-chip');
    const label = document.getElementById('player-stars-text');
    if (!chip || !label) return;
    const road = StarRoad.forGame(this.game?.id);
    if (road.stars > 0) {
      label.textContent = i18n.t('star_road.chip_count', { stars: road.stars, max: road.max });
      chip.classList.remove('player-stars-chip--new');
    }
  }
  _stopWaitingForLine() {
    if (!this._onBackOnline) return;
    window.removeEventListener('online', this._onBackOnline);
    clearInterval(this._lineTimer);
    this._onBackOnline = null;
  }

  init() {
    if (this._outOfReach && !this._isDisposed) {
      // The browser says when the line is back. Not every one does, so look as well.
      this._onBackOnline = () => {
        this._stopWaitingForLine();
        this.router?.handleRoute?.();
      };
      window.addEventListener('online', this._onBackOnline);
      this._lineTimer = setInterval(() => { if (navigator.onLine) this._onBackOnline?.(); }, 2000);
      return;
    }
    if (!this.game || this._isDisposed || this.isMounting) return;
    this.isMounting = true;
    try {
    const frameContainer = document.getElementById('player-viewport-frame');
    if (frameContainer) {
      const gameAspect = String(this.game?.aspectRatio || this.game?.aspect || (this.game?.orientation === 'portrait' ? '9 / 16' : '16 / 9'));
      if (frameContainer.style && typeof frameContainer.style.setProperty === 'function') {
        frameContainer.style.setProperty('--game-aspect', gameAspect);
      }
    }
    try { this.shareCardModal = new ShareCardModal(); } catch (_) { this.shareCardModal = null; }
    try { this.leaderboard = new Leaderboard(this.game.id); } catch (_) { this.leaderboard = null; }

    // Perform asynchronous challenge cryptographic verification (DEF-23-02, DEF-23-10)
    if (this.challenge) {
      this._verifyActiveChallenge();
    }

    // Centralized Zero-KYC Monetization Config
    this.monetizationConfig = MONETIZATION_CONFIG;

    // Scroll view to top
    const viewport = document.querySelector('.main-viewport');
    if (viewport) viewport.scrollTop = 0;

    // Suppress background shader/aurora animations during active game session (P2-28)
    document.body.classList.add('on-game-page');
    if (typeof window !== 'undefined' && window.synthDrone && typeof window.synthDrone.suspendDrone === 'function') {
      window.synthDrone.suspendDrone();
    }

    // Dynamically update Search Engine Optimization tags & structured schema JSON-LD
    updatePageSEO(
      i18n.t('seo.game_title', { title: this.game.title, site: 'NexoraPlay' }),
      i18n.t('seo.game_desc', { title: this.game.title, site: 'NexoraPlay', desc: this._gameLine() }),
      linkPicture(this.game),
      generateGameSchema(this.game, this._faq())
    );

    this.iframeElement = document.getElementById('nexora-game-frame');
    this._barRoom = roomForBar(document.querySelector('.player-wrapper'));
    this._night = this._nightPart?.openNight(this) || null;
    this._live?.show();
    this._build?.show();
    const near = document.getElementById('player-builds-near');
    if (near && typeof IntersectionObserver === 'function') {
      const watch = new IntersectionObserver((seen) => {
        if (!seen.some((s) => s.isIntersecting)) return;
        watch.disconnect();
        part(() => import('../components/BuildBar.js')).then((m) => m.fillBuildsRow(document.getElementById('player-builds-row'), this.game.id)).catch(() => {});
      }, { rootMargin: '300px' });
      watch.observe(near);
    }
    const loadingOverlay = document.getElementById('player-loading-overlay');

    // P1-40: Track privacy-compliant game open event
    try { analytics.trackGameOpen(this.game.id); } catch (_) {}

    // Best-effort signed run-token request for online leaderboard submissions
    this._requestRunToken();

    // A game someone plays is kept on the device, so it opens without internet from then on
    this._keepTimer = setTimeout(() => {
      saveGames([this.game.id]).catch(() => {});
    }, 6000);

    // Retrieve Global Volume mute settings from localStorage
    this.isMuted = this._safeStorageGet('nexora_game_muted') === 'true';

    // Sync button UI with stored Mute preference
    const muteBtn = typeof document !== 'undefined' ? document.getElementById('ctrl-mute-btn') : null;
    const volIcon = typeof document !== 'undefined' ? document.getElementById('volume-icon') : null;
    const pocketMuteBtn = typeof document !== 'undefined' ? document.getElementById('pocket-mute-btn') : null;
    const pocketVolIcon = typeof document !== 'undefined' ? document.getElementById('pocket-volume-icon') : null;
    const iconSvgPaths = this.isMuted
      ? `<path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.21.05-.42.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73 4.27 3zM12 4L9.91 6.09 12 8.18V4z"/>`
      : `<path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/>`;
    if (muteBtn) {
      muteBtn.setAttribute('aria-pressed', String(this.isMuted));
      const label = muteBtn.querySelector('span');
      if (label) label.textContent = this.isMuted ? i18n.t('pocket_hud.unmute') : i18n.t('hud.mute');
    }
    if (volIcon) {
      volIcon.innerHTML = iconSvgPaths;
    }
    if (pocketMuteBtn) {
      const pocketLabel = this.isMuted ? i18n.t('pocket_hud.unmute') : i18n.t('pocket_hud.mute');
      pocketMuteBtn.setAttribute('aria-pressed', String(this.isMuted));
      pocketMuteBtn.setAttribute('aria-label', pocketLabel);
      pocketMuteBtn.setAttribute('title', pocketLabel);
    }
    if (pocketVolIcon) {
      pocketVolIcon.innerHTML = iconSvgPaths;
    }

    // Immediate overlay hiding on iframe load or SDK game ready
    const hideLoadingOverlay = () => {
      if (loadingOverlay && !loadingOverlay.classList.contains('hidden')) {
        loadingOverlay.classList.add('hidden');
      }
    };

    if (this.iframeElement && loadingOverlay) {
      this.iframeLoadHandler = () => {
        // Send initial mute state and optional Challenge display metadata to the newly booted game frame.
        // Bundled games retain their origin. Keep wildcard messages limited to public display data.
        try {
          const cw = this.iframeElement?.contentWindow;
          if (cw) {
            cw.postMessage({
              type: PORTAL_TO_GAME.MUTE_TOGGLE,
              payload: { isMuted: this.isMuted },
              nonce: this.sessionNonce
            }, '*');
            if (this.challenge && !this._hasSentChallengeInit) {
              this._hasSentChallengeInit = true;
              const safeChallengeMeta = {
                seed: sanitizeSeed(this.challenge.seed, 64, ''),
                targetScore: Math.max(0, Math.floor(Number(this.challenge.targetScore) || 0)),
                challenger: sanitizeNickname(this.challenge.challenger, 24, 'Arcade Rival')
              };
              cw.postMessage({
                type: PORTAL_TO_GAME.CHALLENGE_INIT,
                payload: safeChallengeMeta,
                nonce: this.sessionNonce
              }, '*');
            }
          }
        } catch (_) {}

        if (this.iframeElement) {
          try {
            const active = document.activeElement;
            if (!active || active === document.body || active === document.documentElement || active === this.iframeElement) {
              this.iframeElement?.focus?.({ preventScroll: true });
            }
          } catch (e) {}

          // Bind cross-iframe interaction listener inside same-origin curated frame
          try {
            const childDoc = this.iframeElement.contentDocument || this.iframeElement.contentWindow?.document;
            if (childDoc) {
              childDoc.addEventListener('pointerdown', this._onIframeInteraction, { passive: true });
              childDoc.addEventListener('touchstart', this._onIframeInteraction, { passive: true });
              childDoc.addEventListener('keydown', this._onIframeInteraction, { passive: true });
            }
          } catch (_) {
            // Cross-origin fallback handled by window.blur
          }
        }
        
        // Hide loading spinner when NEXORA_GAME_READY / NEXORA_SDK_READY arrives,
        // with a 2.5s failsafe in case a legacy cartridge does not emit ready promptly.
        if (this._readyFailsafeTimer) {
          clearTimeout(this._readyFailsafeTimer);
          this._readyFailsafeTimer = null;
        }
        if (this.isGameRunning) {
          hideLoadingOverlay();
        } else {
          this._readyFailsafeTimer = setTimeout(() => {
            this._readyFailsafeTimer = null;
            if (!this._isDisposed) {
              hideLoadingOverlay();
            }
          }, 2500);
        }
        this.isReloading = false;
        this._suppressNextLoadXp = false;
      };
      this.iframeElement.addEventListener('load', this.iframeLoadHandler);
    }

    // Mount the zero-CLS sponsor banner below the game
    const slot = document.getElementById('nexora-banner-slot');
    if (slot && !slot.dataset.nexoraMounted) {
      slot.dataset.nexoraMounted = 'true';
      mountBannerAd(slot, { gameId: this.game?.id, creatorId: this.game?.creator });
    }

    // Attach control listeners
    const reloadBtn = document.getElementById('ctrl-reload-btn');
    const fsBtn = document.getElementById('ctrl-fs-btn');

    if (reloadBtn) {
      reloadBtn.addEventListener('click', () => this.reloadGame());
    }

    if (fsBtn) {
      fsBtn.addEventListener('click', () => this.toggleFullscreen());
    }

    const pseudoFsExitBtn = document.getElementById('pseudo-fs-exit-btn');
    if (pseudoFsExitBtn) {
      pseudoFsExitBtn.addEventListener('click', () => {
        const container = document.getElementById('player-viewport-frame');
        if (container) this._exitPseudoFullscreen(container);
        this.focusGameFrame();
      });
    }

    if (muteBtn) {
      muteBtn.addEventListener('click', () => this.toggleMute());
    }

    if (pocketMuteBtn) {
      pocketMuteBtn.addEventListener('click', () => this.toggleMute());
    }
    const pocketFsBtn = document.getElementById('pocket-fs-btn');
    if (pocketFsBtn) {
      pocketFsBtn.addEventListener('click', () => this.toggleFullscreen());
    }

    const theaterBtn = document.getElementById('ctrl-theater-btn');
    if (theaterBtn) {
      theaterBtn.addEventListener('click', () => this.toggleTheaterMode());
    }

    const cinemaBtn = document.getElementById('ctrl-cinema-btn');
    if (cinemaBtn) {
      cinemaBtn.addEventListener('click', () => this.toggleCinemaMode());
    }

    const cinemaBackdrop = document.getElementById('cinema-backdrop');
    if (cinemaBackdrop) {
      cinemaBackdrop.addEventListener('click', () => {
        if (document.body.classList.contains('cinema-lights-active')) {
          this.toggleCinemaMode();
        }
      });
    }

    document.getElementById('ctrl-phone-btn')?.addEventListener('click', async () => {
      const { openPhoneCode } = await part(() => import('../components/PhoneCode.js'));
      openPhoneCode(this.game.title);
    });

    document.getElementById('ctrl-clip-btn')?.addEventListener('click', () => this._film());
    document.getElementById('ctrl-live-btn')?.addEventListener('click', () => this.openLive());
    if (isLiveGame(this.game.id)) {
      if (invitedTo()) this.openLive(invitedTo());
      else if (new URLSearchParams(window.location.search).get('online') === '1') this.openLive();
    }

    const shareBtn = document.getElementById('ctrl-share-btn');
    if (shareBtn) {
      shareBtn.addEventListener('click', () => this.openShareCard());
    }

    // Prevent control buttons and rating buttons from stealing keyboard focus away from canvas on pointerdown
    const allControlButtons = document.querySelectorAll('.control-btn, .player-rating-btn, .pseudo-fs-exit-btn, button.pocket-hud-btn');
    allControlButtons.forEach(btn => {
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault(); // Retains focus inside iframe while allowing click event to fire!
      });
    });

    // Accessible Skip Canvas Button Handler (WCAG 2.1.2)
    const skipCanvasBtn = document.getElementById('skip-canvas-btn');
    if (skipCanvasBtn) {
      skipCanvasBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation(); // a click on the stage around it hands the keys to the game
        const targetBtn = document.getElementById('ctrl-mute-btn') || document.querySelector('.control-bar button');
        if (targetBtn && typeof targetBtn.focus === 'function') {
          targetBtn.focus();
        }
      });
    }

    // Direction-Aware Bidirectional Sentinel Boundary Navigation (WCAG 2.1.2 - DEF-13-01)
    const sentinelBefore = document.getElementById('iframe-sentinel-before');
    const sentinelAfter = document.getElementById('iframe-sentinel-after');
    let lastNonSentinelFocus = null;
    let isSentinelRedirecting = false;

    if (this._onSentinelFocusIn) {
      document.removeEventListener('focusin', this._onSentinelFocusIn, true);
    }
    this._onSentinelFocusIn = (e) => {
      if (isSentinelRedirecting) return;
      if (e.target && e.target !== sentinelBefore && e.target !== sentinelAfter) {
        lastNonSentinelFocus = e.target;
      }
    };
    document.addEventListener('focusin', this._onSentinelFocusIn, true);

    const getControlBarTarget = () =>
      document.getElementById('ctrl-mute-btn') ||
      document.querySelector('.control-bar button:not([disabled])');

    if (sentinelBefore) {
      sentinelBefore.addEventListener('focus', (e) => {
        if (isSentinelRedirecting) return;
        const fromEl = (e && e.relatedTarget) || lastNonSentinelFocus;
        const skipBtn = document.getElementById('skip-canvas-btn');
        const iframeEl = this.iframeElement || document.getElementById('nexora-game-frame');
        const cameBeforeSentinel = Boolean(
          fromEl &&
          fromEl !== iframeEl &&
          (fromEl === skipBtn ||
            (typeof sentinelBefore.compareDocumentPosition === 'function' &&
              (sentinelBefore.compareDocumentPosition(fromEl) & 2) !== 0))
        );

        isSentinelRedirecting = true;
        try {
          if (cameBeforeSentinel) {
            // Forward Tab from Skip button (or preceding portal chrome) -> enter game canvas cleanly
            this.focusGameFrame();
            lastNonSentinelFocus = this.iframeElement || iframeEl;
          } else if (skipBtn && typeof skipBtn.focus === 'function') {
            // Reverse Shift+Tab out of game canvas -> exit canvas upward to Skip button
            skipBtn.focus();
            lastNonSentinelFocus = skipBtn;
          }
        } finally {
          isSentinelRedirecting = false;
        }
      });
    }

    if (sentinelAfter) {
      sentinelAfter.addEventListener('focus', (e) => {
        if (isSentinelRedirecting) return;
        const fromEl = (e && e.relatedTarget) || lastNonSentinelFocus;
        const controlBar = document.querySelector('.control-bar');
        const iframeEl = this.iframeElement || document.getElementById('nexora-game-frame');
        const cameAfterSentinel = Boolean(
          fromEl &&
          fromEl !== iframeEl &&
          (controlBar?.contains(fromEl) ||
            (typeof sentinelAfter.compareDocumentPosition === 'function' &&
              (sentinelAfter.compareDocumentPosition(fromEl) & 4) !== 0))
        );

        isSentinelRedirecting = true;
        try {
          if (cameAfterSentinel) {
            // Reverse Shift+Tab from control bar -> re-enter game canvas cleanly
            this.focusGameFrame();
            lastNonSentinelFocus = this.iframeElement || iframeEl;
          } else {
            // Forward Tab exiting game canvas -> focus game control bar
            const targetBtn = getControlBarTarget();
            if (targetBtn && typeof targetBtn.focus === 'function') {
              targetBtn.focus();
              lastNonSentinelFocus = targetBtn;
            }
          }
        } finally {
          isSentinelRedirecting = false;
        }
      });
    }

    // Start mount watchdog
    this._startMountWatchdog();

    this.onFullscreenChanged = () => {
      const isFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
      if (fsBtn) {
        fsBtn.classList.toggle('active', isFs);
        fsBtn.setAttribute('aria-pressed', String(isFs));
        const label = fsBtn.querySelector('span');
        if (label) label.textContent = isFs ? i18n.t('player.exit_fullscreen') : i18n.t('hud.fullscreen');
      }
    };
    document.addEventListener('fullscreenchange', this.onFullscreenChanged);
    document.addEventListener('webkitfullscreenchange', this.onFullscreenChanged);

    this.onKeyDown = (e) => {
        // Never hijack input elements or active modal dialogs
        if (isModalOpen()) return;
        const isEditable = e.target.tagName === 'INPUT' || 
                           e.target.tagName === 'TEXTAREA' || 
                           e.target.tagName === 'SELECT' || 
                           e.target.isContentEditable;
        if (isEditable) return;

        // Prevent Space and Arrow keys from scrolling parent viewport during active canvas gameplay
        if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
          if (document.activeElement === this.iframeElement || e.target === this.iframeElement) {
            e.preventDefault();
          }
        }

        const key = e.key.toLowerCase();
        if (e.key === 'Escape' || (e.ctrlKey && e.altKey && key === 'e')) {
          let handledOverlay = false;
          if (document.body.classList.contains('cinema-lights-active')) {
            this.toggleCinemaMode();
            handledOverlay = true;
          }
          const container = document.getElementById('player-viewport-frame');
          if (container && container.classList.contains('is-pseudo-fullscreen')) {
            this._exitPseudoFullscreen(container);
            handledOverlay = true;
          }
          if (document.fullscreenElement) {
            document.exitFullscreen().catch(() => {});
            handledOverlay = true;
          }
          if (!handledOverlay) {
            const targetBtn = document.getElementById('ctrl-mute-btn') || document.querySelector('.control-bar button');
            if (targetBtn && typeof targetBtn.focus === 'function') {
              targetBtn.focus();
              showToast(i18n.t('player.focus_released'));
            }
          }
        }

        // Require Shift modifier (without Ctrl/Meta/Alt) for portal shortcuts to prevent hijacking in-game WASD/actions
        if (e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey) {
          if (key === 'f') { e.preventDefault(); this.toggleFullscreen(); }
          if (key === 't') { e.preventDefault(); this.toggleTheaterMode(); }
          if (key === 'c') { e.preventDefault(); this.toggleCinemaMode(); }
          if (key === 'm') { e.preventDefault(); this.toggleMute(); }
          if (key === 's') { e.preventDefault(); this.openShareCard(); }
        }
    };
    document.addEventListener('keydown', this.onKeyDown);

    // Auto-focus game iframe when clicking or tapping viewport frame
    const viewportFrame = frameContainer || document.getElementById('player-viewport-frame');
    if (viewportFrame) {
      viewportFrame.addEventListener('click', (e) => {
        if (e.target && typeof e.target.closest === 'function' && e.target.closest('.pocket-console-hud')) {
          return;
        }
        this.focusGameFrame();
      });
    }

    // Window blur fallback: when focus transfers from parent into game iframe, auto-dismiss drawer
    this._onWindowBlur = () => {
      if (document.activeElement === this.iframeElement) {
        this._onIframeInteraction();
      }
    };
    window.addEventListener('blur', this._onWindowBlur);

    // Mount Leaderboard
    const lbMount = document.getElementById('player-leaderboard-mount');
    if (lbMount && this.leaderboard) lbMount.appendChild(this.leaderboard.getElement());

    // System ratings click event handlers
    this.initRatings();

    // Initialize 3D card effects, entrance observers, and favorite buttons for both related scroller and side rail
    const relatedScroller = document.querySelector('.related-scroller');
    if (relatedScroller) {
      initGameCards(relatedScroller);
    }
    const sideRailGrid = document.querySelector('.player-side-rail-grid');
    if (sideRailGrid) {
      initGameCards(sideRailGrid);
    }

    // Listen to SDK iframe messages
    window.addEventListener('message', this.onMessageReceived);

    // Attach tab visibility change auto-pause listeners
    this.onVisibilityChanged = this.handleVisibilityChange.bind(this);
    document.addEventListener('visibilitychange', this.onVisibilityChanged);

    // Viewport Intersection Observer: Throttle game RAF when scrolled out of view (DEF-07-09)
    const container = document.getElementById('player-viewport-frame');
    if (container && typeof IntersectionObserver !== 'undefined') {
      this.intersectionObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          const isVisible = entry.isIntersecting && entry.intersectionRatio >= 0.15;
          this._isScrolledOut = !isVisible;
          this._syncPauseState({ allowResume: isVisible });
        });
      }, { threshold: [0.0, 0.15] });
      this.intersectionObserver.observe(container);
    }

    // Heartbeat logic for active non-idle Playtime tracking (15s anti-bounce threshold + 60s XP/quest cadence)
    this.playtimeHeartbeat = setInterval(() => {
      this._isTabHidden = (typeof document !== 'undefined') ? Boolean(document.hidden) : false;
      if (this._isAnyPaused() || !this.isGameRunning || !this._hasGameplayStarted) return;

      const lastInteraction = this._lastInteractionTs || 0;
      if (!lastInteraction || (Date.now() - lastInteraction) > 15000) return;

      this._activePlaySeconds = (this._activePlaySeconds || 0) + 5;
      this._playtimeAccumSec = (this._playtimeAccumSec || 0) + 5;

      if (!this._hasAwardedActivePlay && this._activePlaySeconds >= 15 && (this._sessionInteractionCount || 0) > 0) {
        this._commitActivePlayRewards();
      }

      if (this._playtimeAccumSec < 60) return;
      this._playtimeAccumSec -= 60;

      let playtime = parseInt(this._safeStorageGet('nexora_total_playtime', '0'), 10) || 0;
      playtime++;
      this._safeStorageSet('nexora_total_playtime', playtime.toString());

      // Advance Daily Playtime Quest ('play_5_mins')
      QuestManager.recordPlayTime(1);

      // Enforce daily heartbeat cap from xpRules.js
      const today = new Date().toISOString().split('T')[0];
      const hbDateKey = 'nexora_hb_date';
      const hbCountKey = 'nexora_hb_mins';
      if (this._safeStorageGet(hbDateKey) !== today) {
        this._safeStorageSet(hbDateKey, today);
        this._safeStorageSet(hbCountKey, '0');
      }
      const minsToday = parseInt(this._safeStorageGet(hbCountKey, '0'), 10) || 0;
      if (minsToday < XP_LIMITS.MAX_DAILY_HEARTBEAT_MINS) {
        this._safeStorageSet(hbCountKey, String(minsToday + 1));
        if (typeof window.addPlayerXp === 'function') {
          window.addPlayerXp(XP_AWARDS.ACTIVE_PLAY_MINUTE);
        }
      }
    }, 5000);

    // Initialize Gamepad API support
    this.initGamepadSupport();
    } finally {
      this.isMounting = false;
    }
  }

  /**
   * Continuous Radial Deadzone Vector Scaling (DEF-27-05)
   * Eliminates axial cross-snapping and discontinuous 0.0 -> 0.18 jumps.
   */
  _applyRadialDeadzone(rawX = 0, rawY = 0, deadzone = 0.18) {
    const x = Number(rawX) || 0;
    const y = Number(rawY) || 0;
    const mag = Math.hypot(x, y);
    if (mag <= deadzone || mag === 0) {
      return { x: 0, y: 0 };
    }
    const clampedMag = Math.min(1.0, mag);
    const scaledMag = (clampedMag - deadzone) / (1.0 - deadzone);
    const factor = scaledMag / mag;
    return {
      x: x * factor,
      y: y * factor
    };
  }

  /**
   * Dispatches a guaranteed zeroed/released neutral gamepad packet for a slot (DEF-27-08, DEF-08-02)
   */
  _dispatchNeutralGamepadState(slot, connected = false) {
    if (!this.iframeElement || !this.iframeElement.contentWindow) return;
    try {
      this.iframeElement.contentWindow.postMessage({
        type: 'NEXORA_GAMEPAD_INPUT',
        payload: {
          playerIndex: slot,
          connected,
          x: 0, y: 0, rightStickX: 0, rightStickY: 0, rx: 0, ry: 0,
          triggerL: 0, triggerR: 0,
          up: false, down: false, left: false, right: false,
          btnA: false, btnB: false, btnX: false, btnY: false,
          bumperL: false, bumperR: false,
          actionA: false, actionB: false, action: false, pause: false,
          timestamp: (typeof performance !== 'undefined' ? performance.now() : Date.now())
        },
        nonce: this.sessionNonce
      }, '*');
    } catch (_) {}
    if (!connected && this.lastGamepadStateHashes) {
      this.lastGamepadStateHashes[slot] = 'DISCONNECTED';
    }
  }

  /**
   * Host-level DualSense / Xbox / Mobile Haptic Proxy (DEF-27-04)
   */
  _triggerHostHaptic(payload = {}) {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now - (this._lastHapticTime || 0) < 40) return false;
    this._lastHapticTime = now;

    const duration = Math.max(10, Math.min(1000, Math.round(Number(payload.duration) || 140)));
    const weakMagnitude = Math.max(0, Math.min(1, Number(payload.weakMagnitude ?? 0.5)));
    const strongMagnitude = Math.max(0, Math.min(1, Number(payload.strongMagnitude ?? 0.5)));
    const leftTrigger = Math.max(0, Math.min(1, Number(payload.leftTrigger ?? weakMagnitude)));
    const rightTrigger = Math.max(0, Math.min(1, Number(payload.rightTrigger ?? strongMagnitude)));
    const wantTriggerRumble = Boolean(payload.triggerRumble || payload.leftTrigger > 0 || payload.rightTrigger > 0);

    let triggered = false;
    if (typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function') {
      try {
        const pads = navigator.getGamepads() || [];
        for (let i = 0; i < pads.length; i++) {
          const gp = pads[i];
          if (gp && gp.vibrationActuator && typeof gp.vibrationActuator.playEffect === 'function') {
            const act = gp.vibrationActuator;
            const supportsTrigger = Array.isArray(act.effects) && act.effects.includes('trigger-rumble');
            const effectType = (wantTriggerRumble && supportsTrigger) ? 'trigger-rumble' : 'dual-rumble';
            const options = effectType === 'trigger-rumble'
              ? { startDelay: 0, duration, weakMagnitude, strongMagnitude, leftTrigger, rightTrigger }
              : { startDelay: 0, duration, weakMagnitude, strongMagnitude };
            act.playEffect(effectType, options).catch(() => {});
            triggered = true;
          }
        }
      } catch (_) {}
    }

    if (!triggered && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        const ms = Math.max(10, Math.min(500, Math.round(duration * Math.max(0.25, (weakMagnitude + strongMagnitude) / 2))));
        navigator.vibrate(ms);
        triggered = true;
      } catch (_) {}
    }
    return triggered;
  }

  _getFirstActiveGamepad(rawGamepads) {
    const pads = rawGamepads || [];
    for (let i = 0; i < Math.min(pads.length, 4); i++) {
      if (pads[i]) return { gp: pads[i], slot: i };
    }
    return { gp: null, slot: 0 };
  }

  _getOpenShareModal() {
    if (this.shareCardModal && this.shareCardModal.isOpen) {
      return (typeof document !== 'undefined' && typeof document.getElementById === 'function')
        ? (document.getElementById('share-card-modal') || this.shareCardModal.modalElement || null)
        : (this.shareCardModal.modalElement || null);
    }
    if (typeof document === 'undefined' || typeof document.getElementById !== 'function') return null;
    const modal = document.getElementById('share-card-modal');
    if (!modal) return null;
    if (modal.hidden || modal.classList?.contains('hidden')) return null;
    if (modal.style?.display === 'none' || modal.style?.visibility === 'hidden') return null;
    if (typeof modal.getAttribute === 'function' && modal.getAttribute('aria-hidden') === 'true') return null;
    return modal;
  }

  _getCouchHudTargets() {
    if (typeof document === 'undefined') return [];
    const shareModal = this._getOpenShareModal();
    if (shareModal && typeof shareModal.querySelectorAll === 'function') {
      const modalBtns = Array.from(shareModal.querySelectorAll('button:not([disabled])')).filter(
        el => !el.hidden && !el.classList?.contains('hidden') && el.style?.display !== 'none'
      );
      if (modalBtns.length > 0) return modalBtns;
    }

    const selectors = [
      '#pseudo-fs-exit-btn',
      '#ctrl-fs-btn',
      '#ctrl-mute-btn',
      '#ctrl-reload-btn',
      '#ctrl-restart-btn',
      '#ctrl-theater-btn',
      '#ctrl-cinema-btn',
      '#ctrl-live-btn',
      '#ctrl-share-btn',
      '.back-btn-container a[href="/"][data-link]',
      '.back-btn-container a[data-link]'
    ];
    const targets = [];
    const seen = new Set();
    for (const sel of selectors) {
      const el = document.querySelector(sel);
      if (!el || seen.has(el)) continue;
      if (el.disabled || el.classList?.contains('hidden') || el.closest?.('.hidden')) continue;
      if (el.style?.display === 'none' || el.style?.visibility === 'hidden') continue;
      seen.add(el);
      targets.push(el);
    }
    return targets;
  }

  _setCouchHudFocus(el) {
    if (this._gamepadHudFocusedEl && this._gamepadHudFocusedEl !== el) {
      this._gamepadHudFocusedEl.classList?.remove('gamepad-focused');
    }
    this._gamepadHudFocusedEl = el || null;
    if (el) {
      el.classList?.add('gamepad-focused');
      try { el.scrollIntoView?.({ behavior: 'smooth', block: 'nearest', inline: 'nearest' }); } catch (_) {}
      try { el.focus?.({ preventScroll: true }); } catch (_) {}
    }
  }

  _enterCouchHudMode(activeSlot = 0) {
    this._gamepadHudActive = true;
    this._hudHeldDir = null;
    this._hudHasRepeated = false;
    if (typeof document !== 'undefined' && document.body) {
      document.body.classList.add('gamepad-mode-active');
    }
    // Neutralize active in-game inputs so character does not drift while navigating HUD
    this._dispatchNeutralGamepadState(activeSlot, true);
    if (activeSlot !== 0) {
      this._dispatchNeutralGamepadState(0, true);
    }
    if (this.lastGamepadStateHashes) {
      this.lastGamepadStateHashes[activeSlot] = 'HUD_PAUSED';
      this.lastGamepadStateHashes[0] = 'HUD_PAUSED';
    }
    // Pause active gameplay while operating 10-foot Couch HUD (DEF-38-02)
    this._syncPauseState({ allowResume: false });
    const targets = this._getCouchHudTargets();
    if (targets.length > 0) {
      this._setCouchHudFocus(targets[0]);
    }
    showToast(i18n.t('player.pad_menu', padWords()));
  }

  _exitCouchHudMode(restoreFrameFocus = true) {
    this._gamepadHudActive = false;
    this._hudHeldDir = null;
    this._hudHasRepeated = false;
    if (this._gamepadHudFocusedEl) {
      this._gamepadHudFocusedEl.classList?.remove('gamepad-focused');
      this._gamepadHudFocusedEl = null;
    }
    if (typeof document !== 'undefined' && document.body) {
      document.body.classList.remove('gamepad-mode-active');
    }
    if (this.lastGamepadStateHashes) {
      for (let i = 0; i < this.lastGamepadStateHashes.length; i++) {
        if (this.lastGamepadStateHashes[i] === 'HUD_PAUSED') {
          this.lastGamepadStateHashes[i] = '';
        }
      }
    }
    this._syncPauseState({ allowResume: restoreFrameFocus });
    if (restoreFrameFocus) {
      this.focusGameFrame();
    }
  }

  _navigateCouchHud(step) {
    const targets = this._getCouchHudTargets();
    if (targets.length === 0) return;
    let idx = targets.indexOf(this._gamepadHudFocusedEl);
    if (idx === -1) idx = 0;
    else idx = (idx + step + targets.length) % targets.length;
    this._setCouchHudFocus(targets[idx]);
  }

  _navigateHomeFromGamepad() {
    this._exitCouchHudMode(false);
    if (this.router && typeof this.router.navigateTo === 'function') {
      const homePath = typeof this.router.localizePath === 'function' ? this.router.localizePath('/') : '/';
      this.router.navigateTo(homePath);
    } else if (this.router && typeof this.router.navigate === 'function') {
      this.router.navigate('/');
    } else if (typeof window !== 'undefined') {
      window.location.href = '/';
    }
  }

  /**
   * Hardware Gamepad Controller API Integration (P1-16, DEF-08-04, DEF-38-01..04)
   * Dual-Gamepad Multiplexer: polls all connected gamepads across slots 0..3 and routes by playerIndex (0 | 1)
   * Includes 10-foot Couch HUD Focus Control Mode (DEF-27-02)
   */
  initGamepadSupport() {
    this.lastGamepadStateHashes = ['', '', '', ''];
    this.gamepadRaf = null;
    this._hudToggleChordDown = false;
    this._hudLastBtnA = false;
    this._hudLastBtnB = false;
    this._hudLastBtnX = false;
    this._hudLastNavTime = 0;
    this._hudHeldDir = null;
    this._hudHasRepeated = false;
    this._btnBHoldStart = 0;
    this._btnBHoldTriggered = false;

    const pollGamepad = () => {
      if (this._isDisposed || !this.iframeElement || !this.iframeElement.contentWindow) return;
      const rawGamepads = navigator.getGamepads ? navigator.getGamepads() : [];

      if (!document.hidden) {
        const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
        const { gp: primaryGp, slot: primarySlot } = this._getFirstActiveGamepad(rawGamepads);

        // 10-Foot Couch HUD Escape Hatches across any connected slot 0..3 (DEF-38-01)
        if (primaryGp) {
          const pBtns = primaryGp.buttons || [];
          const pAxes = primaryGp.axes || [];
          const chordActive = Boolean(
            pBtns[16]?.pressed ||
            (pBtns[4]?.pressed && pBtns[5]?.pressed) ||
            (pBtns[8]?.pressed && pBtns[9]?.pressed)
          );
          if (chordActive && !this._hudToggleChordDown) {
            if (this._gamepadHudActive) this._exitCouchHudMode(true);
            else this._enterCouchHudMode(primarySlot);
          }
          this._hudToggleChordDown = chordActive;

          const btnBPressed = !!pBtns[1]?.pressed;
          if (btnBPressed) {
            if (!this._btnBHoldStart) {
              this._btnBHoldStart = now;
              this._btnBHoldTriggered = false;
            } else if (!this._btnBHoldTriggered && (now - this._btnBHoldStart) >= 650) {
              this._btnBHoldTriggered = true;
              if (!this._gamepadHudActive) {
                this._enterCouchHudMode(primarySlot);
              } else {
                this._navigateHomeFromGamepad();
                return;
              }
            }
          } else {
            this._btnBHoldStart = 0;
            this._btnBHoldTriggered = false;
          }

          if (this._gamepadHudActive) {
            const stickL = this._applyRadialDeadzone(pAxes[0], pAxes[1], 0.18);
            const hUp = !!pBtns[12]?.pressed || stickL.y < -0.35;
            const hDown = !!pBtns[13]?.pressed || stickL.y > 0.35;
            const hLeft = !!pBtns[14]?.pressed || stickL.x < -0.35;
            const hRight = !!pBtns[15]?.pressed || stickL.x > 0.35;
            const dir = (hLeft || hUp) ? -1 : ((hRight || hDown) ? 1 : 0);

            // Two-stage typematic repeat curve: 380ms initial hold delay, 95ms rapid repeat (DEF-38-04)
            if (dir === 0) {
              this._hudHeldDir = null;
              this._hudHasRepeated = false;
            } else if (dir !== this._hudHeldDir) {
              if (now - this._hudLastNavTime > 40) {
                this._navigateCouchHud(dir);
                this._hudLastNavTime = now;
              }
              this._hudHeldDir = dir;
              this._hudHasRepeated = false;
            } else {
              const delay = this._hudHasRepeated ? 95 : 380;
              if (now - this._hudLastNavTime >= delay) {
                this._navigateCouchHud(dir);
                this._hudLastNavTime = now;
                this._hudHasRepeated = true;
              }
            }

            const btnAPressed = !!pBtns[0]?.pressed;
            if (btnAPressed && !this._hudLastBtnA) {
              const target = this._gamepadHudFocusedEl;
              if (target && typeof target.click === 'function') {
                target.click();
              }
            }
            this._hudLastBtnA = btnAPressed;

            if (btnBPressed && !this._hudLastBtnB && !this._btnBHoldTriggered) {
              const openShare = this._getOpenShareModal();
              if (openShare || (this.shareCardModal && this.shareCardModal.isOpen)) {
                if (this.shareCardModal && typeof this.shareCardModal.close === 'function') {
                  this.shareCardModal.close();
                } else if (openShare) {
                  openShare.classList?.add('hidden');
                }
                const shareBtn = typeof document !== 'undefined' ? document.getElementById('ctrl-share-btn') : null;
                if (shareBtn) this._setCouchHudFocus(shareBtn);
              } else {
                this._exitCouchHudMode(true);
              }
            }
            this._hudLastBtnB = btnBPressed;

            const btnXPressed = !!pBtns[2]?.pressed;
            if (btnXPressed && !this._hudLastBtnX) {
              this._navigateHomeFromGamepad();
              return;
            }
            this._hudLastBtnX = btnXPressed;
          } else {
            this._hudLastBtnA = !!pBtns[0]?.pressed;
            this._hudLastBtnB = btnBPressed;
            this._hudLastBtnX = !!pBtns[2]?.pressed;
          }
        }

        const processPadSlot = (slot) => {
          const gp = rawGamepads[slot];
          if (!gp) {
            // Controller disconnected or absent: immediately dispatch zeroed state once (DEF-08-02, DEF-27-08)
            if (this.lastGamepadStateHashes[slot] !== 'DISCONNECTED') {
              this._dispatchNeutralGamepadState(slot, false);
            }
            return;
          }

          // Suppress piping active primary slot into iframe while player is operating Couch HUD Mode
          if ((slot === 0 || slot === primarySlot) && this._gamepadHudActive) {
            return;
          }

          const axes = gp.axes || [];
          const buttons = gp.buttons || [];
          const deadzone = 0.18; // Continuous radial deadzone threshold (DEF-27-05)

          // Primary Stick (Left Thumbstick) - Continuous Radial Scaling
          const leftStick = this._applyRadialDeadzone(axes[0], axes[1], deadzone);
          const ax0 = leftStick.x;
          const ax1 = leftStick.y;

          // Secondary Stick (Right Thumbstick) - Continuous Radial Scaling
          const rightStick = this._applyRadialDeadzone(axes[2], axes[3], deadzone);
          const ax2 = rightStick.x;
          const ax3 = rightStick.y;

          // Analog Triggers (LT = buttons[6], RT = buttons[7])
          const triggerL = (buttons[6]?.value !== undefined) ? buttons[6].value : (buttons[6]?.pressed ? 1.0 : 0.0);
          const triggerR = (buttons[7]?.value !== undefined) ? buttons[7].value : (buttons[7]?.pressed ? 1.0 : 0.0);

          // Suppress btnB leakage once B is held >= 150ms toward the 650ms Couch HUD threshold (DEF-38-02)
          const suppressHoldB = (slot === primarySlot) && (this._btnBHoldTriggered || (this._btnBHoldStart > 0 && (now - this._btnBHoldStart) >= 150));
          const btnAPressed = !!buttons[0]?.pressed;
          const btnBPressed = !suppressHoldB && !!buttons[1]?.pressed;
          const chordHud = Boolean(buttons[16]?.pressed || (buttons[4]?.pressed && buttons[5]?.pressed) || (buttons[8]?.pressed && buttons[9]?.pressed));

          const commands = {
            playerIndex: slot, // Preserves hardware slot index (0 | 1) across disconnects (DEF-27-09)
            x: +ax0.toFixed(3),
            y: +ax1.toFixed(3),
            rightStickX: +ax2.toFixed(3),
            rightStickY: +ax3.toFixed(3),
            rx: +ax2.toFixed(3),
            ry: +ax3.toFixed(3),
            triggerL: +triggerL.toFixed(3),
            triggerR: +triggerR.toFixed(3),
            up: ax1 < -0.25 || !!buttons[12]?.pressed,
            down: ax1 > 0.25 || !!buttons[13]?.pressed,
            left: ax0 < -0.25 || !!buttons[14]?.pressed,
            right: ax0 > 0.25 || !!buttons[15]?.pressed,
            btnA: btnAPressed,
            btnB: btnBPressed,
            btnX: !!buttons[2]?.pressed,
            btnY: !!buttons[3]?.pressed,
            bumperL: !!buttons[4]?.pressed,
            bumperR: !!buttons[5]?.pressed,
            actionA: btnAPressed, // Cross / A
            actionB: btnBPressed, // Circle / B
            action: btnAPressed || btnBPressed,
            select: !!buttons[8]?.pressed,
            chordHud,
            pause: !chordHud && !!buttons[9]?.pressed,  // Start / Options
            keys: this.game?.controls?.pad?.keys || null,  // this game's own button layout
            make: padMake(gp.id)
          };

          // Deduplicate state strictly on inputs WITHOUT volatile timestamp (DEF-27-05)
          const stateHash = `${commands.x},${commands.y},${commands.rightStickX},${commands.rightStickY},` +
            `${commands.triggerL},${commands.triggerR},${commands.up ? 1 : 0}${commands.down ? 1 : 0}${commands.left ? 1 : 0}${commands.right ? 1 : 0}` +
            `${commands.btnA ? 1 : 0}${commands.btnB ? 1 : 0}${commands.btnX ? 1 : 0}${commands.btnY ? 1 : 0}${commands.bumperL ? 1 : 0}${commands.bumperR ? 1 : 0}${commands.pause ? 1 : 0}`;

          if (stateHash !== this.lastGamepadStateHashes[slot]) {
            this._onIframeInteraction(); // playing with a controller counts as playing
            if (commands.up || commands.down || commands.left || commands.right || buttons.some((b) => b?.pressed)) backInView(this.iframeElement);
            try {
              this.iframeElement.contentWindow.postMessage({
                type: 'NEXORA_GAMEPAD_INPUT',
                payload: {
                  ...commands,
                  timestamp: (typeof performance !== 'undefined' ? performance.now() : Date.now())
                },
                nonce: this.sessionNonce
              }, '*');
            } catch (_) {}
            this.lastGamepadStateHashes[slot] = stateHash;
          }
        };

        for (let slot = 0; slot < Math.min(rawGamepads.length, 2); slot++) {
          processPadSlot(slot);
        }
        for (let slot = 2; slot < Math.min(rawGamepads.length, 4); slot++) {
          if (rawGamepads[slot] || this.lastGamepadStateHashes[slot] !== 'DISCONNECTED') {
            processPadSlot(slot);
          }
        }
      }

      // Continue polling if any gamepad remains connected
      if ([...(navigator.getGamepads ? navigator.getGamepads() : [])].some(Boolean)) {
        this.gamepadRaf = requestAnimationFrame(pollGamepad);
      } else {
        this.gamepadRaf = null;
      }
    };

    this.onGamepadConnected = () => {
      // The list under the game names the buttons this controller really has
      const make = currentPadMake();
      document.querySelectorAll('.controls-diagram-card [data-pad-key]').forEach((el) => {
        if (el.dataset.padKey !== 'Stick') el.textContent = padName(el.dataset.padKey, make);
      });
      if (!this._padGreeted && this.game?.controls?.pad) {
        this._padGreeted = true;
        showToast(i18n.t('player.pad_ready', padWords()));
      }
      if (!this.gamepadRaf) {
        this.gamepadRaf = requestAnimationFrame(pollGamepad);
      }
    };

    this.onGamepadDisconnected = (e) => {
      // Immediately zero out disconnected gamepad to prevent infinite latched inputs (DEF-08-02, DEF-27-08)
      const disconnectedIndex = e?.gamepad?.index ?? -1;
      const slotsToCheck = (disconnectedIndex >= 0 && disconnectedIndex < 4) ? [disconnectedIndex] : [0, 1, 2, 3];
      slotsToCheck.forEach(slot => {
        this._dispatchNeutralGamepadState(slot, false);
      });

      const raw = navigator.getGamepads ? navigator.getGamepads() : [];
      if (![...raw].some(Boolean)) {
        this._exitCouchHudMode(false);
        if (this.gamepadRaf) {
          cancelAnimationFrame(this.gamepadRaf);
          this.gamepadRaf = null;
        }
      }
    };

    window.addEventListener('gamepadconnected', this.onGamepadConnected);
    window.addEventListener('gamepaddisconnected', this.onGamepadDisconnected);

    // Initial check in case a gamepad is already plugged in
    if ([...(navigator.getGamepads ? navigator.getGamepads() : [])].some(Boolean)) {
      this.gamepadRaf = requestAnimationFrame(pollGamepad);
    }
  }



  /**
   * Ratings localStorage memory sync with CSS class toggling
   */
  initRatings() {
    const likeBtn = document.getElementById('ctrl-like-btn');
    const dislikeBtn = document.getElementById('ctrl-dislike-btn');
    const favoriteBtn = document.getElementById('ctrl-favorite-btn');

    if (favoriteBtn) {
      const parsedFavs = this._safeJsonParse(this._safeStorageGet('nexora_favorites', '[]'), []);
      const favs = Array.isArray(parsedFavs) ? parsedFavs : [];
      const isFavInit = favs.includes(this.game.id);
      favoriteBtn.setAttribute('aria-pressed', String(isFavInit));
      if (isFavInit) {
        favoriteBtn.classList.add('active');
      }
      favoriteBtn.addEventListener('click', () => {
        const parsedCurrent = this._safeJsonParse(this._safeStorageGet('nexora_favorites', '[]'), []);
        let currentFavs = Array.isArray(parsedCurrent) ? parsedCurrent : [];
        if (currentFavs.includes(this.game.id)) {
          currentFavs = currentFavs.filter(id => id !== this.game.id);
          favoriteBtn.classList.remove('active');
          favoriteBtn.setAttribute('aria-pressed', 'false');
          analytics.trackFavorite(this.game.id, false);
        } else {
          currentFavs.push(this.game.id);
          favoriteBtn.classList.add('active');
          favoriteBtn.setAttribute('aria-pressed', 'true');
          showToast(i18n.t('player.saved'));
          analytics.trackFavorite(this.game.id, true);
        }
        this._safeStorageSet('nexora_favorites', JSON.stringify(currentFavs));
        this.focusGameFrame();
      });
    }

    if (!likeBtn || !dislikeBtn) return;

    const savedRating = this._safeStorageGet(`nexora_rating_${this.game.id}`);
    likeBtn.setAttribute('aria-pressed', String(savedRating === 'like'));
    dislikeBtn.setAttribute('aria-pressed', String(savedRating === 'dislike'));
    if (savedRating === 'like') {
      likeBtn.classList.add('active');
    } else if (savedRating === 'dislike') {
      dislikeBtn.classList.add('active');
    }

    // Real votes, one per device: nothing shows until somebody has liked the game
    const countEl = document.getElementById('ctrl-like-count');
    const showCount = (n) => {
      if (!countEl) return;
      countEl.textContent = n > 0 ? i18n.formatNumber(n) : '';
      likeBtn.classList.toggle('has-count', n > 0);
    };
    const url = `/api/games/${encodeURIComponent(this.game.id)}/like`;
    const ask = async (init) => {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      try {
        const res = await fetch(url, init);
        const data = res.ok ? await res.json() : null;
        if (data && !this._isDisposed) showCount(Number(data.likes) || 0);
      } catch (_) { /* the player's own mark stays, the count comes next time */ }
    };
    // The game comes first: the number is asked for once the page is quiet
    setTimeout(() => { if (!this._isDisposed) ask(); }, 2500);

    let liked = savedRating === 'like';
    const rate = (next) => {
      const now = this._safeStorageGet(`nexora_rating_${this.game.id}`) === next ? '' : next; // pressed again: taken back
      this._safeStorageSet(`nexora_rating_${this.game.id}`, now);
      for (const [btn, name] of [[likeBtn, 'like'], [dislikeBtn, 'dislike']]) {
        btn.classList.toggle('active', now === name);
        btn.setAttribute('aria-pressed', String(now === name));
      }
      if ((now === 'like') !== liked) {
        liked = now === 'like';
        const on = liked;
        Promise.resolve(StorageVault.getOrCreateDeviceId()).then((deviceId) => ask({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ deviceId, on }) })).catch(() => {});
      }
      this.focusGameFrame();
    };
    likeBtn.addEventListener('click', () => rate('like'));
    dislikeBtn.addEventListener('click', () => rate('dislike'));
  }

  /**
   * Safe reload with awaited teardown flush (eliminates VRAM leaks and race conditions)
   */
  /** Play a friend on another device: the window for the link, or the answer to one. */
  async openLive(code = '') {
    if (this._live?.line) return;
    const { LivePlay } = await part(() => import('../components/livePlay.js'));
    if (this._isDisposed) return;
    this._live = this._live || new LivePlay(this);
    this._live.open(code);
  }

  async reloadGame() {
    if (this._live?.line && !this._live.starting) return; // the friend would wait for a game that began again alone
    if (this._isTearingDown || this.isReloading || this.isMounting || this._isDisposed || !this.iframeElement) return;
    this._isTearingDown = true;
    this.isReloading = true;
    this._lastGameOverTime = 0;
    this.isGameRunning = false;
    this._inAdBreak = false;
    this._hasTrackedReady = false;
    this._hasSentChallengeInit = false;
    this._pendingScoreSealPromise = null;
    this._suppressNextLoadXp = true;
    this._isGraphicsContextLost = false;
    if (this.mountWatchdogTimer) {
      clearTimeout(this.mountWatchdogTimer);
      this.mountWatchdogTimer = null;
    }
    if (this.highScoreToastTimeout) {
      clearTimeout(this.highScoreToastTimeout);
      this.highScoreToastTimeout = null;
    }
    if (this.breakTimeout) {
      clearTimeout(this.breakTimeout);
      this.breakTimeout = null;
    }
    if (this._readyFailsafeTimer) {
      clearTimeout(this._readyFailsafeTimer);
      this._readyFailsafeTimer = null;
    }
    if (this._saveStateThrottleTimer) {
      clearTimeout(this._saveStateThrottleTimer);
      this._saveStateThrottleTimer = null;
    }
    this._saveStatePending = null;
    this._saveStateChain = Promise.resolve();
    this._isTabHidden = (typeof document !== 'undefined') ? Boolean(document.hidden) : false;
    this.isGamePaused = this._isAnyPaused();
    this.loadStartTime = Date.now();
    this.gameplayStartTime = performance.now();
    this._bootPerfNow = this.gameplayStartTime;
    this._sessionInteractionCount = 0;
    this._hasGameplayStarted = false;
    this._roundCompletedOnce = false;
    this._hasRecordedSessionPlay = false;
    this._latestTelemetry = null;
    this._latestTelemetrySig = null;
    this._lastSubmittedScoreKey = null;
    this._lastSubmittedScoreAt = 0;
    this._flushBoardScore();
    this._requestRunToken();
    this.challengeBeaten = false;
    analytics.trackGameRestart(this.game.id);
    const loadingOverlay = document.getElementById('player-loading-overlay');
    if (loadingOverlay) {
      // The boot watchdog replaces the spinner with a timeout card; put the spinner back for the retry.
      if (loadingOverlay.querySelector('.player-timeout-card')) {
        loadingOverlay.innerHTML = `
          <div class="player-loading-inner">
            <div class="player-loading-spinner"></div>
            <div class="player-loading-label">
              ${escapeHtml(i18n.t('player.loading_game', { title: this.game.title }))}
            </div>
          </div>
        `;
      }
      loadingOverlay.classList.remove('hidden');
    }

    // Phase 1: Wait up to 150ms for clean WebGL/Audio teardown handshake and about:blank blanking
    await this._teardownIframeRuntime();

    // Guard against view disposal during async await
    if (this._isDisposed) {
      this._isTearingDown = false;
      this.isReloading = false;
      return;
    }

    // Invalidate old nonce and generate fresh session nonce (DEF-11-04)
    this._invalidatedNonces.add(this.sessionNonce);
    const nonceBytes = new Uint8Array(16);
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      crypto.getRandomValues(nonceBytes);
    } else {
      for (let i = 0; i < 16; i++) nonceBytes[i] = Math.floor(Math.random() * 256);
    }
    this.sessionNonce = Array.from(nonceBytes).map(b => b.toString(16).padStart(2, '0')).join('');

    // Clean 4-phase iframe replacement (P0-11: eliminates dirty iframe memory leaks)
    const container = document.getElementById('player-viewport-frame');
    const oldFrame = this.iframeElement;
    if (oldFrame) {
      if (this.iframeLoadHandler) {
        oldFrame.removeEventListener('load', this.iframeLoadHandler);
      }
      if (oldFrame.parentNode) {
        oldFrame.parentNode.removeChild(oldFrame);
      }
    }

    // Guard against view disposal or detached container
    if (this._isDisposed || !container) {
      this._isTearingDown = false;
      this.isReloading = false;
      return;
    }

      const newIframe = document.createElement('iframe');
      newIframe.id = 'nexora-game-frame';
      newIframe.className = 'game-iframe';
      newIframe.title = this.game.title;
      // Split-Trust Sandbox: curated /games/active/* retain allow-same-origin for NexoraSDK + assets; /c/* cartridges stay opaque
      newIframe.setAttribute('sandbox', 'allow-scripts allow-pointer-lock allow-same-origin');
      newIframe.setAttribute('allow', 'autoplay; fullscreen; gamepad; vibrate; focus-without-user-activation');
      newIframe.setAttribute('tabindex', '0');
      newIframe.setAttribute('aria-describedby', 'canvas-keyboard-help');

      this.iframeElement = newIframe;
      if (this.iframeLoadHandler) {
        newIframe.addEventListener('load', this.iframeLoadHandler);
      }
      newIframe.src = this._getIframeSrc();
      const sentinelAfter = document.getElementById('iframe-sentinel-after');
      if (sentinelAfter && sentinelAfter.parentNode === container) {
        container.insertBefore(newIframe, sentinelAfter);
      } else {
        container.appendChild(newIframe);
      }
      this._isTearingDown = false;
      this._startMountWatchdog();
      this.focusGameFrame();
  }

  _startMountWatchdog() {
    if (this.mountWatchdogTimer) {
      clearTimeout(this.mountWatchdogTimer);
      this.mountWatchdogTimer = null;
    }
    if (this._isDisposed) return;
    this.mountWatchdogTimer = setTimeout(() => {
      this.mountWatchdogTimer = null;
      this.isReloading = false;
      if (!this.isGameRunning && !this._isDisposed) {
        console.warn(`[Watchdog] Game [${this.game?.id}] failed to boot within ${this.MOUNT_TIMEOUT_THRESHOLD}ms.`);
        analytics.trackMountTimeout(this.game?.id, this.MOUNT_TIMEOUT_THRESHOLD);
        
        const overlay = document.getElementById('player-loading-overlay');
        if (overlay) {
          overlay.classList.remove('hidden');
          overlay.innerHTML = `
            <div class="glass-panel player-timeout-card">
              <h3 class="player-timeout-title">${escapeHtml(i18n.t('player.timeout_title'))}</h3>
              <p class="player-timeout-desc">${escapeHtml(i18n.t('player.timeout_desc'))}</p>
              <button type="button" id="retry-boot-btn" class="control-btn active player-retry-btn">${escapeHtml(i18n.t('player.timeout_retry'))}</button>
            </div>
          `;
          document.getElementById('retry-boot-btn')?.addEventListener('click', () => {
            this.reloadGame();
          });
        }
      }
    }, this.MOUNT_TIMEOUT_THRESHOLD);
  }

  /**
   * Fullscreen API Orchestrator with iOS Safari Pseudo-Fullscreen Fallback (P1-15)
   */
  toggleFullscreen() {
    const container = document.getElementById('player-viewport-frame');
    if (!container) return;

    const isFullscreen = document.fullscreenElement || 
                         document.webkitFullscreenElement || 
                         container.classList.contains('is-pseudo-fullscreen');

    if (!isFullscreen) {
      if (document.fullscreenEnabled && container.requestFullscreen) {
        container.requestFullscreen().catch(() => this._enterPseudoFullscreen(container));
      } else if (document.webkitFullscreenEnabled && container.webkitRequestFullscreen) {
        container.webkitRequestFullscreen();
      } else {
        this._enterPseudoFullscreen(container);
      }
    } else {
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      } else if (document.webkitFullscreenElement && document.webkitExitFullscreen) {
        document.webkitExitFullscreen();
      }
      this._exitPseudoFullscreen(container);
    }
    this.focusGameFrame();
  }

  _enterPseudoFullscreen(container) {
    container.classList.add('is-pseudo-fullscreen');
    document.body.classList.add('has-pseudo-fullscreen');
    const exitBtn = document.getElementById('pseudo-fs-exit-btn');
    if (exitBtn) exitBtn.classList.remove('hidden');
    const fsBtn = document.getElementById('ctrl-fs-btn');
    if (fsBtn) {
      fsBtn.classList.add('active');
      fsBtn.setAttribute('aria-pressed', 'true');
      const label = fsBtn.querySelector('span');
      if (label) label.textContent = i18n.t('player.exit_fullscreen');
    }
    showToast(i18n.t('player.expanded'));
  }

  _exitPseudoFullscreen(container) {
    container.classList.remove('is-pseudo-fullscreen');
    document.body.classList.remove('has-pseudo-fullscreen');
    const exitBtn = document.getElementById('pseudo-fs-exit-btn');
    if (exitBtn) exitBtn.classList.add('hidden');
    const fsBtn = document.getElementById('ctrl-fs-btn');
    if (fsBtn) {
      fsBtn.classList.remove('active');
      fsBtn.setAttribute('aria-pressed', 'false');
      const label = fsBtn.querySelector('span');
      if (label) label.textContent = i18n.t('hud.fullscreen');
    }
  }

  /**
   * Redesigned True Full-Bleed Theater Mode in Document Flow
   * Expands viewport to full width while keeping header, control bar, and scroll content accessible
   */
  toggleTheaterMode() {
    const wrapper = document.querySelector('.player-wrapper');
    const container = document.getElementById('player-viewport-frame');
    const theaterBtn = document.getElementById('ctrl-theater-btn');
    if (!wrapper || !container) return;

    const isTheater = wrapper.classList.toggle('theater-mode');
    container.classList.toggle('theater-mode', isTheater);

    if (theaterBtn) {
      theaterBtn.classList.toggle('active', isTheater);
      theaterBtn.setAttribute('aria-pressed', String(isTheater));
      const label = theaterBtn.querySelector('span');
      if (label) label.textContent = isTheater ? i18n.t('player.exit_theater') : i18n.t('hud.theater');
    }

    showToast(i18n.t(isTheater ? 'player.theater_on' : 'player.theater_off'));
    this.focusGameFrame();
  }

  /**
   * Cinema "Lights-Out" Mode (5% Surrounding Dimming + Ambilight Backglow)
   */
  toggleCinemaMode() {
    const isCinema = document.body.classList.toggle('cinema-lights-active');
    const cinemaBtn = document.getElementById('ctrl-cinema-btn');
    if (cinemaBtn) {
      cinemaBtn.classList.toggle('active', isCinema);
      cinemaBtn.setAttribute('aria-pressed', String(isCinema));
      const label = cinemaBtn.querySelector('span');
      if (label) label.textContent = isCinema ? i18n.t('player.lights_on') : i18n.t('hud.lights_out');
    }

    showToast(i18n.t(isCinema ? 'player.lights_dim_toast' : 'player.lights_on_toast'));
    this.focusGameFrame();
  }

  /**
   * Opens Social Share Card Modal and captures live canvas screenshot (both direct same-origin + postMessage)
   */
  openShareCard() {
    const capturedTrigger = (document.activeElement && document.activeElement !== document.body)
      ? document.activeElement
      : (document.getElementById('ctrl-share-btn') || this.iframeElement);
    this._openShareModal(capturedTrigger);
  }

  /** The first press starts filming the game, the second one ends it and shows the film (components/clipRecorder.js). */
  async _film() {
    const button = document.getElementById('ctrl-clip-btn'), clips = await part(() => import('../components/clipRecorder.js')).catch(() => null);
    if (!clips || !button) return;
    const words = button.querySelector('span');
    if (button.dataset.filming) { clips.stopClip(); return; }
    button.dataset.filming = '1';
    const ok = await clips.startClip(this, {
      tick: (s) => { words.textContent = `${i18n.t('clip.stop')} 0:${String(s).padStart(2, '0')}`; },
      ending: () => { // the game waits meanwhile, and leaves the machine to the film
        if (this._isDisposed) return;
        button.disabled = true;
        words.textContent = '…';
        this._clipOpen = true;
        this._syncPauseState({ allowResume: false });
      },
      done: (film) => {
        button.disabled = this._clipOpen = false;
        delete button.dataset.filming;
        words.textContent = i18n.t('clip.button');
        button.setAttribute('aria-label', i18n.t('clip.button'));
        if (this._isDisposed || !button.isConnected) return;
        if (film) {
          this._clipOpen = true;
          this._syncPauseState({ allowResume: false });
          clips.showClip(this, film, () => { this._clipOpen = false; if (!this._isDisposed) this._syncPauseState({ allowResume: true }); });
        } else { this._syncPauseState({ allowResume: true }); showToast(i18n.t('clip.failed')); }
      }
    });
    if (!ok) { delete button.dataset.filming; if (!this._isDisposed) showToast(i18n.t('clip.failed')); return; }
    button.setAttribute('aria-label', i18n.t('clip.stop'));
    this.focusGameFrame();
  }

  _extractRawBitPackToken() {
    try {
      if (typeof window === 'undefined' || !window.location) return '';
      let search = window.location.search || '';
      if (!search && window.location.hash && window.location.hash.includes('?')) {
        search = window.location.hash.slice(window.location.hash.indexOf('?'));
      }
      if (!search) return '';
      const params = new URLSearchParams(search);
      const cParam = params.get('c');
      if (cParam) return cParam;
      const challengeParam = params.get('challenge');
      if (challengeParam && this.challenge?.isBitPack) return challengeParam;
    } catch (_) {}
    return '';
  }

  async _verifyActiveChallenge() {
    if (!this.challenge || this._isDisposed) return;
    const c = this.challenge;
    const activeNavNonce = this.sessionNonce;
    let res;
    try {
      const rawToken = this._extractRawBitPackToken();
      const isBitPack = c.isBitPack === true || c.version === 5 || c.version === 3;
      if (isBitPack && rawToken) {
        res = await verifyBitPackChallengeStatus(rawToken, c.gameId);
      } else if (isBitPack) {
        res = { status: c.status || 'TAMPERED', isVerified: !!c.isVerified, reason: c.reason || 'BITPACK_STATUS' };
      } else {
        res = await verifyChallengeStatus(
          c.gameId,
          c.targetScore,
          c.challenger,
          c.seed,
          c.signature,
          c.timestamp,
          c.durationMs,
          { inputDigest: c.inputDigest, tickCount: c.tickCount, nonce: c.nonce }
        );
      }
    } catch (_) {
      res = { status: 'TAMPERED', reason: 'VERIFICATION_ERROR' };
    }

    if (this._isDisposed || this.sessionNonce !== activeNavNonce) return;

    this.challenge.status = res.status;
    this.challenge.isVerified = (res.status === 'VERIFIED');
    this.challenge.reason = res.reason || '';

    const fp = computeChallengeFingerprint(this.challenge);
    this._activeChallengeFingerprint = fp;
    const alreadyConsumed = !!(fp && hasConsumedChallenge(fp));
    this._challengeAlreadyConsumed = alreadyConsumed;
    if (alreadyConsumed) {
      this.challenge.alreadyClaimed = true;
    }

    const badge = document.getElementById('challenge-status-badge');
    if (!badge || badge.classList.contains('status-crushed')) return;

    badge.classList.remove('status-verified', 'status-consumed', 'status-tampered', 'status-expired', 'status-verifying', 'status-crushed');
    if (this.challenge.status === 'VERIFIED') {
      if (alreadyConsumed) {
        badge.textContent = i18n.t('player.badge_done');
        badge.classList.add('status-consumed');
      } else {
        badge.textContent = i18n.t('player.badge_signed');
        badge.classList.add('status-verified');
      }
    } else if (this.challenge.status === 'EXPIRED') {
      badge.textContent = i18n.t('player.badge_expired');
      badge.classList.add('status-expired');
    } else {
      badge.textContent = i18n.t('player.badge_unverified');
      badge.classList.add('status-tampered');
    }
  }

  _extractIncomingTelemetry(rawData) {
    const p = rawData?.payload || rawData || {};
    const rawDur = p.durationMs ?? rawData?.durationMs;
    const rawTicks = p.tickCount ?? rawData?.tickCount;
    const rawDigest = p.inputDigest ?? rawData?.inputDigest;
    const rawSeed = p.seed ?? rawData?.seed ?? this.currentSessionSeed;
    const elapsedFallback = this.gameplayStartTime ? Math.max(0, Math.floor(performance.now() - this.gameplayStartTime)) : 0;
    return {
      durationMs: (rawDur !== undefined && rawDur !== null && typeof rawDur !== 'boolean' && rawDur !== '' && Number.isFinite(Number(rawDur)) && Number(rawDur) >= 0)
        ? Math.floor(Number(rawDur))
        : elapsedFallback,
      tickCount: (rawTicks !== undefined && rawTicks !== null && typeof rawTicks !== 'boolean' && rawTicks !== '' && Number.isInteger(Number(rawTicks)) && Number(rawTicks) >= 0)
        ? Number(rawTicks)
        : undefined,
      inputDigest: (typeof rawDigest === 'string' && rawDigest.trim()) ? rawDigest.trim().toLowerCase() : undefined,
      seed: sanitizeSeed(rawSeed, 64, this.currentSessionSeed)
    };
  }

  async _openShareModal(returnFocusTarget = null) {
    const shareTrigger = (returnFocusTarget && returnFocusTarget !== document.body && returnFocusTarget.isConnected !== false)
      ? returnFocusTarget
      : ((document.activeElement && document.activeElement !== document.body)
          ? document.activeElement
          : (document.getElementById('ctrl-share-btn') || this.iframeElement));
    let directScreenshot = null;
    try {
      const iframeDoc = this.iframeElement?.contentDocument || this.iframeElement?.contentWindow?.document;
      const gameCanvas = iframeDoc?.querySelector('canvas');
      if (gameCanvas && typeof gameCanvas.toDataURL === 'function') {
        directScreenshot = gameCanvas.toDataURL('image/webp', 0.85);
      }
    } catch (e) {}

    if (this.iframeElement && this.iframeElement.contentWindow) {
      this.iframeElement.contentWindow.postMessage({ type: 'NEXORA_REQUEST_SCREENSHOT', nonce: this.sessionNonce }, '*');
    }
    if (this._pendingScoreSealPromise) {
      try {
        await this._pendingScoreSealPromise;
      } catch (_) {}
      if (this._isDisposed) return;
    }

    const rawScore = Math.max(0, parseInt(this._safeStorageGet(`nexora_highscore_${this.game.id}`, '0'), 10) || 0);
    const seal = this._safeStorageGet(`nexora_scoreseal_${this.game.id}`, null);
    const ts = parseInt(this._safeStorageGet(`nexora_scorets_${this.game.id}`, '0'), 10) || 0;
    const storedDur = Math.max(0, parseInt(this._safeStorageGet(`nexora_scoredur_${this.game.id}`, '0'), 10) || 0);
    const storedTicks = Math.max(0, parseInt(this._safeStorageGet(`nexora_scoreticks_${this.game.id}`, '0'), 10) || 0);
    const storedDigest = this._safeStorageGet(`nexora_scoretrace_${this.game.id}`, '');

    const hasStoredPog = storedDur > 0 && storedTicks > 0 && storedDigest && storedDigest !== EMPTY_INPUT_TRACE_DIGEST;
    const telemetryForVerify = hasStoredPog
      ? { durationMs: storedDur, tickCount: storedTicks, inputDigest: storedDigest }
      : null;

    const rank = sanitizeNickname(this.leaderboard?.getMyRank() || 'Contender', 24, 'Contender');
    const activeSeed = sanitizeSeed(this.currentSessionSeed, 64, `${this.game.id}-daily`);
    const runDurationMs = storedDur;

    verifyScore(this.game.id, rawScore, ts, seal, telemetryForVerify).then(async isSealValid => {
      if (this._isDisposed) return;
      let isVerified = !!isSealValid && rawScore > 0;
      if (isVerified && hasStoredPog && this._latestTelemetrySig && this._latestTelemetry?.score === rawScore) {
        const plausibility = await verifyGameplayPlausibility({
          gameId: this.game.id,
          seed: activeSeed,
          score: rawScore,
          durationMs: storedDur,
          tickCount: storedTicks,
          inputDigest: storedDigest,
          timestamp: ts,
          signature: this._latestTelemetrySig
        });
        isVerified = plausibility.plausible;
      }
      if (!this._isDisposed && this.shareCardModal) {
        analytics.trackShare(this.game.id, 'share_card');
        this.shareCardModal.open(this.game, rawScore, rank, directScreenshot, activeSeed, runDurationMs, isVerified, {
          inputDigest: storedDigest,
          tickCount: storedTicks
        }, { returnFocusElement: shareTrigger });
      }
    }).catch(() => {
      if (!this._isDisposed && this.shareCardModal) {
        analytics.trackShare(this.game.id, 'share_card');
        this.shareCardModal.open(this.game, rawScore, rank, directScreenshot, activeSeed, runDurationMs, false, {
          inputDigest: storedDigest,
          tickCount: storedTicks
        }, { returnFocusElement: shareTrigger });
      }
    });
  }

  /**
   * Mutes game inside iframe and saves preference in localStorage
   */
  toggleMute() {
    this.isMuted = !this.isMuted;
    this._safeStorageSet('nexora_game_muted', String(this.isMuted));

    const muteBtn = typeof document !== 'undefined' ? document.getElementById('ctrl-mute-btn') : null;
    const volIcon = typeof document !== 'undefined' ? document.getElementById('volume-icon') : null;
    const pocketMuteBtn = typeof document !== 'undefined' ? document.getElementById('pocket-mute-btn') : null;
    const pocketVolIcon = typeof document !== 'undefined' ? document.getElementById('pocket-volume-icon') : null;
    const iconSvgPaths = this.isMuted
      ? `<path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.21.05-.42.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73 4.27 3zM12 4L9.91 6.09 12 8.18V4z"/>`
      : `<path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/>`;
    if (muteBtn) {
      muteBtn.setAttribute('aria-pressed', String(this.isMuted));
      const label = muteBtn.querySelector('span');
      if (label) label.textContent = this.isMuted ? i18n.t('pocket_hud.unmute') : i18n.t('hud.mute');
    }
    if (volIcon) {
      volIcon.innerHTML = iconSvgPaths;
    }
    if (pocketMuteBtn) {
      const pocketLabel = this.isMuted ? i18n.t('pocket_hud.unmute') : i18n.t('pocket_hud.mute');
      pocketMuteBtn.setAttribute('aria-pressed', String(this.isMuted));
      pocketMuteBtn.setAttribute('aria-label', pocketLabel);
      pocketMuteBtn.setAttribute('title', pocketLabel);
    }
    if (pocketVolIcon) {
      pocketVolIcon.innerHTML = iconSvgPaths;
    }

    if (this.iframeElement && this.iframeElement.contentWindow) {
      this.iframeElement.contentWindow.postMessage({
        type: 'NEXORA_SDK_MUTE_TOGGLE',
        payload: { isMuted: this.isMuted },
        nonce: this.sessionNonce
      }, '*');
    }

    showToast(i18n.t(this.isMuted ? 'player.audio_off' : 'player.audio_on'));
    this.focusGameFrame();
  }

  /**
   * Catches postMessage payloads from game iframe SDK to handle achievements/ad triggers
   */
  handleSdkMessage(event) {
    if (this._isDisposed) return;
    // Validate sender window strictly (checking cw truthiness prevents null === null detached-iframe bypass)
    const cw = this.iframeElement?.contentWindow;
    if (!cw || event.source !== cw) {
      return;
    }
    const data = event.data;
    if (!data || !data.type) return;

    // DEF-14-01 & DEF-10-01: Mandatory Cryptographic Session Nonce Validation
    const incomingNonce = data.payload?.nonce ?? data.nonce;
    if (this._invalidatedNonces && incomingNonce && this._invalidatedNonces.has(incomingNonce)) {
      console.warn(`[Nexora Security] Blocked postMessage from invalidated/dead session: type=${data.type}`);
      return; // Reject messages from dead/reloaded sessions
    }
    if (this.sessionNonce) {
      if (!incomingNonce || incomingNonce !== this.sessionNonce) {
        console.warn(`[Nexora Security] Blocked unauthenticated postMessage: type=${data.type}. Expected nonce=${this.sessionNonce}, received=${incomingNonce}`);
        return; // Reject unauthenticated payloads
      }
    }

    switch (data.type) {
      case 'NEXORA_SDK_READY':
      case 'NEXORA_GAME_READY':
      case GAME_TO_PORTAL.SDK_READY:
      case GAME_TO_PORTAL.GAME_READY:
        {
          if (this.mountWatchdogTimer) {
            clearTimeout(this.mountWatchdogTimer);
            this.mountWatchdogTimer = null;
          }
          if (this._readyFailsafeTimer) {
            clearTimeout(this._readyFailsafeTimer);
            this._readyFailsafeTimer = null;
          }
          this.isGameRunning = true;
          this._roundOpen = false;
          this._isTabHidden = (typeof document !== 'undefined') ? Boolean(document.hidden) : false;
          this.isGamePaused = this._isAnyPaused();
          const overlay = document.getElementById('player-loading-overlay');
          if (overlay) overlay.classList.add('hidden');
          if (!this._hasTrackedReady) {
            this._hasTrackedReady = true;
            const duration = Date.now() - (this.loadStartTime || Date.now());
            analytics.trackGameReady(this.game.id, duration);
          }
          try {
            cw.postMessage({
              type: PORTAL_TO_GAME.MUTE_TOGGLE,
              payload: { isMuted: this.isMuted },
              nonce: this.sessionNonce
            }, '*');
            if (this.challenge && !this._hasSentChallengeInit) {
              this._hasSentChallengeInit = true;
              // DEF-23-13: Sanitize public display fields only (never leak tokens/keys across opaque sandbox boundary)
              const safeChallengeMeta = {
                seed: sanitizeSeed(this.challenge.seed, 64, ''),
                targetScore: Math.max(0, Math.floor(Number(this.challenge.targetScore) || 0)),
                challenger: sanitizeNickname(this.challenge.challenger, 24, 'Arcade Rival')
              };
              cw.postMessage({
                type: PORTAL_TO_GAME.CHALLENGE_INIT,
                payload: safeChallengeMeta,
                nonce: this.sessionNonce
              }, '*');
            }
          } catch (_) {}
        }
        break;
      case 'NEXORA_CRASH_REPORT':
      case GAME_TO_PORTAL.CRASH_REPORT:
        {
          console.error(`[Game Exception] [${this.game?.id}]`, data.payload);
          analytics.trackCrash(this.game?.id, data.payload?.message, data.payload);
        }
        break;
      case 'NEXORA_WEBGL_CONTEXT_LOST':
      case 'NEXORA_GPU_CONTEXT_LOST':
      case 'NEXORA_CANVAS2D_CONTEXT_LOST':
      case GAME_TO_PORTAL.WEBGL_CONTEXT_LOST:
      case GAME_TO_PORTAL.GPU_CONTEXT_LOST:
      case GAME_TO_PORTAL.CANVAS2D_CONTEXT_LOST:
        {
          console.warn(`[GPU Context Lost] [${this.game?.id}]`, data.payload);
          const now = Date.now();
          if (!this._isGraphicsContextLost || (now - this._lastContextLostToastAt) > 500) {
            this._isGraphicsContextLost = true;
            this._lastContextLostToastAt = now;
            analytics.trackWebGLContextLoss(this.game?.id, data.payload);
            showToast(i18n.t('player.gfx_reset'));
          }
        }
        break;
      case 'NEXORA_WEBGL_CONTEXT_RESTORED':
      case 'NEXORA_GPU_CONTEXT_RESTORED':
      case 'NEXORA_CANVAS2D_CONTEXT_RESTORED':
      case GAME_TO_PORTAL.WEBGL_CONTEXT_RESTORED:
      case GAME_TO_PORTAL.GPU_CONTEXT_RESTORED:
      case GAME_TO_PORTAL.CANVAS2D_CONTEXT_RESTORED:
        {
          console.log(`[GPU Context Restored] [${this.game?.id}]`, data.payload);
          // GEMINI.md Rule 4: Absolute Honesty. Strictly require verified === true and healthy context before claiming restoration.
          const isVerified = data.payload?.verified === true && data.payload?.isContextLost !== true;
          if (!isVerified) {
            console.warn(`[GPU Context Restored] [${this.game?.id}] Context recovery unverified.`, data.payload);
            break;
          }
          const now = Date.now();
          if (this._isGraphicsContextLost || (now - this._lastContextRestoredToastAt) > 500) {
            this._isGraphicsContextLost = false;
            this._lastContextRestoredToastAt = now;
            showToast(i18n.t('player.gfx_back'));
          }
        }
        break;
      case 'NEXORA_ESCAPE_GAME_FOCUS':
      case GAME_TO_PORTAL.ESCAPE_GAME_FOCUS:
      case 'NEXORA_PORTAL_SHORTCUT':
      case GAME_TO_PORTAL.PORTAL_SHORTCUT:
        {
          if (isModalOpen()) break;
          const { key, shiftKey, ctrlKey, metaKey, altKey } = data.payload || {};
          if (data.type === 'NEXORA_ESCAPE_GAME_FOCUS' || (ctrlKey && altKey && key?.toLowerCase() === 'e')) {
            const muteBtn = document.getElementById('ctrl-mute-btn') || document.querySelector('.control-bar button');
            if (muteBtn && typeof muteBtn.focus === 'function') {
              muteBtn.focus();
              showToast(i18n.t('player.focus_released'));
            }
            break;
          }

          if ((ctrlKey || metaKey) && !altKey && key?.toLowerCase() === 'k') {
            if (typeof window.openCommandPalette === 'function') {
              window.openCommandPalette();
            } else if (window.commandPalette && typeof window.commandPalette.open === 'function') {
              window.commandPalette.open();
            }
            break;
          }

          if (key === 'Escape') {
            let handledOverlay = false;
            if (document.body.classList.contains('cinema-lights-active')) {
              this.toggleCinemaMode();
              handledOverlay = true;
            }
            const container = document.getElementById('player-viewport-frame');
            if (container && container.classList.contains('is-pseudo-fullscreen')) {
              this._exitPseudoFullscreen(container);
              handledOverlay = true;
            }
            if (document.fullscreenElement) {
              document.exitFullscreen().catch(() => {});
              handledOverlay = true;
            }
            // In a round Escape is the game's own pause key, and pressed again it goes on: the keyboard
            // stays with the game. Before and after a round it leads out to the page's buttons.
            if (!handledOverlay && !this._roundOpen) {
              const muteBtn = document.getElementById('ctrl-mute-btn') || document.querySelector('.control-bar button');
              if (muteBtn && typeof muteBtn.focus === 'function') {
                muteBtn.focus();
                showToast(i18n.t('player.focus_released'));
              }
            }
          } else if (shiftKey && !ctrlKey && !metaKey && !altKey && typeof key === 'string' && !(this.isGameRunning && this._roundOpen && this._playsWithShift())) {
            const k = key.toLowerCase();
            if (k === 'f') this.toggleFullscreen();
            if (k === 't') this.toggleTheaterMode();
            if (k === 'c') this.toggleCinemaMode();
            if (k === 'm') this.toggleMute();
            if (k === 's') this.openShareCard();
          }
        }
        break;
      case 'NEXORA_GAMEPLAY_START':
      case GAME_TO_PORTAL.GAMEPLAY_START:
        {
          this.isGameRunning = true;
          this._roundOpen = true;
          const wasStarted = this._hasGameplayStarted;
          this._hasGameplayStarted = true;
          this._lastInteractionTs = Date.now();
          this._isTabHidden = (typeof document !== 'undefined') ? Boolean(document.hidden) : false;
          this.isGamePaused = this._isAnyPaused();
          // Resuming after a pause sends this too: the round keeps the time it began
          if (this._roundCompletedOnce || !wasStarted) this.gameplayStartTime = performance.now();
          if (this._roundCompletedOnce || (!this._activeRunToken && !this._runTokenPending)) {
            this._requestRunToken();
          }
          this._roundCompletedOnce = false;
        }
        break;
      case 'NEXORA_GAMEPLAY_STOP':
      case GAME_TO_PORTAL.GAMEPLAY_STOP:
        {
          this.isGameRunning = false;
          donePlaying();
        }
        break;
      case 'NEXORA_COMMERCIAL_BREAK':
      case 'NEXORA_REWARDED_BREAK':
      case GAME_TO_PORTAL.COMMERCIAL_BREAK:
      case GAME_TO_PORTAL.REWARDED_BREAK:
        {
          const isRewarded = (data.type === 'NEXORA_REWARDED_BREAK' || data.type === GAME_TO_PORTAL.REWARDED_BREAK);
          const now = Date.now();
          const cooldownSec = MONETIZATION_CONFIG.intermission?.minCooldownSeconds || 180;
          const cooldownMs = cooldownSec * 1000;
          const sessionDurationMs = now - (this.loadStartTime || now);
          const bootShieldMs = 120 * 1000; // 120s boot shield
          const isBootShielded = !isRewarded && (sessionDurationMs < bootShieldMs);
          const isCooldownActive = !isRewarded && (now - this.lastBreakTimestamp < cooldownMs);
          const canShowBreak = !isBootShielded && !isCooldownActive;

          if (this.iframeElement) {
            try {
              const cwBreak = this.iframeElement.contentWindow;
              if (cwBreak) {
                if (!canShowBreak && !isRewarded) {
                  // Enforce 180s Cooldown & Boot Shield: Resume immediately without showing ad
                  cwBreak.postMessage({
                    type: PORTAL_TO_GAME.RESUME_GAME,
                    nonce: this.sessionNonce,
                    payload: {
                      success: true,
                      rewardGranted: false,
                      breakComplete: true,
                      reason: isBootShielded ? 'BOOT_SHIELD_ACTIVE' : 'COOLDOWN_ACTIVE'
                    }
                  }, '*');
                  return;
                }

                // DEF-02-01: Freeze game loop & WebAudio while break is active
                this._inAdBreak = true;
                this._syncPauseState({ allowResume: false });

                this.lastBreakTimestamp = now;
                const reqNonce = this.sessionNonce;
                const finishBreak = (breakPayload) => {
                  this.breakTimeout = null;
                  if (this._isDisposed || this.sessionNonce !== reqNonce) return;
                  this._inAdBreak = false;
                  if (this._isAnyPaused()) {
                    // Keep game paused for remaining active pause reasons while settling break promise
                    try {
                      this.iframeElement?.contentWindow?.postMessage({
                        type: PORTAL_TO_GAME.RESUME_GAME,
                        nonce: reqNonce,
                        payload: breakPayload
                      }, '*');
                      this.iframeElement?.contentWindow?.postMessage({
                        type: PORTAL_TO_GAME.PAUSE_GAME,
                        nonce: reqNonce,
                        payload: { isPaused: true }
                      }, '*');
                    } catch (_) {}
                  } else {
                    this._syncPauseState({ allowResume: true, breakPayload });
                  }
                };

                if (this.breakTimeout) {
                  clearTimeout(this.breakTimeout);
                  this.breakTimeout = null;
                }
                if (isRewarded) {
                  finishBreak({ success: true, rewardGranted: true, breakComplete: true });
                } else {
                  finishBreak({ success: true, rewardGranted: false, breakComplete: true });
                }
              }
            } catch (_) {}
          }
        }
        break;
      case 'NEXORA_SCREENSHOT_DATA':
      case 'NEXORA_SCREENSHOT_CAPTURED':
      case GAME_TO_PORTAL.SCREENSHOT_DATA:
      case GAME_TO_PORTAL.SCREENSHOT_CAPTURED:
        {
          const dataUrl = data.payload?.dataUrl || data.dataUrl;
          if (
            typeof dataUrl === 'string' &&
            dataUrl.length <= 4_194_304 &&
            /^data:image\/(?:webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(dataUrl) &&
            this.shareCardModal
          ) {
            this.shareCardModal.setScreenshot(dataUrl);
          }
        }
        break;
      case 'NEXORA_SEED_SYNCHRONIZED':
        {
          const s = data.payload?.seed || data.seed;
          if (s && !this.challenge?.seed) {
            this.currentSessionSeed = sanitizeSeed(s, 64, this.currentSessionSeed);
          }
        }
        break;
      case 'NEXORA_LEVEL_COMPLETE':
      case GAME_TO_PORTAL.LEVEL_COMPLETE:
        {
          const levelScore = data.payload?.score ?? data.score ?? 0;
          const telemetry = this._extractIncomingTelemetry(data);
          this.registerNewScore(levelScore, telemetry, { midRun: true });
          const xp = clampGameXp(data.payload?.xp ?? data.xp ?? 15);
          if (xp > 0 && typeof window.addPlayerXp === 'function') {
            window.addPlayerXp(xp);
          }
        }
        break;
      case 'NEXORA_STARS':
      case GAME_TO_PORTAL.STARS:
        {
          const now = performance.now();
          if (now - (this._lastStarsTime || 0) < 800) break;
          this._lastStarsTime = now;
          const p = data.payload || data;
          const gameId = this.game?.id;
          if (!gameId) break;
          const before = StarRoad.total();
          const added = StarRoad.record(gameId, p.goal, p.stars, p.goalCount);
          // a finished stage or level is real play: count it as played (recents, quests) now
          if (added > 0 || Number(p.stars) > 0) this._commitActivePlayRewards();
          if (added > 0) {
            QuestManager.recordStar();
            const total = before + added;
            const xp = clampGameXp(added * XP_AWARDS.STAR_EARNED);
            if (xp > 0 && typeof window.addPlayerXp === 'function') window.addPlayerXp(xp);
            const passed = StarRoad.milestone(before).next;
            const reached = passed && total >= passed.stars ? passed : null;
            const line = reached
              ? i18n.t('star_road.toast_title', { title: i18n.t(`star_road.titles.${reached.id}`), total })
              : i18n.t('star_road.toast_added', { count: added, total });
            showToast(line, { icon: 'star' });
            this._refreshStarsChip();
          }
        }
        break;
      case 'NEXORA_LIVE':
        this._live?.fromGame(data.payload || {});
        break;

      case 'NEXORA_CANVAS_INTERACTION':
        this._sessionInteractionCount = (this._sessionInteractionCount || 0) + 1;
        this._lastInteractionTs = Date.now();
        if (this.isGameRunning) stillPlaying();
        break;
      case 'NEXORA_GAME_OVER':
      case GAME_TO_PORTAL.GAME_OVER:
        {
          this._roundOpen = false;
          const now = Date.now();
          // Debounce rapid multi-hit game over postMessages (minimum 1.5s separation)
          if (now - this._lastGameOverTime < 1500) break;
          this._lastGameOverTime = now;

          this.isGameRunning = false;
          this._roundCompletedOnce = true;
          this._night?.over({ score: data.payload?.score ?? data.score ?? 0, winner: data.payload?.winner });
          awardRoundCompleted(this.game.id, window.addPlayerXp);
          const finalScore = data.payload?.score ?? data.score ?? 0;
          const telemetry = this._extractIncomingTelemetry(data);
          const accepted = this.registerNewScore(finalScore, telemetry);
          this._flushBoardScore();
          const playDuration = (Date.now() - (this.loadStartTime || Date.now())) / 1000;
          analytics.trackGameOver(this.game.id, accepted ? finalScore : 0, playDuration);

          // Record category play once >=15s active play elapsed (never auto-redirect or force PAUSE_GAME on death)
          this._recordSessionPlay(playDuration);
        }
        break;
      case 'NEXORA_SUBMIT_SCORE':
      case 'NEXORA_HIGHSCORE':
      case GAME_TO_PORTAL.SUBMIT_SCORE:
      case GAME_TO_PORTAL.HIGHSCORE:
        {
          const now = performance.now();
          if (now - this._lastScoreTime < 1000) {
            console.warn('Nexora Security: Highscore submission throttled.');
            break;
          }
          this._lastScoreTime = now;
          const score = data.payload ? data.payload.score : data.score;
          const telemetry = this._extractIncomingTelemetry(data);
          this.registerNewScore(score, telemetry);
        }
        break;
      case 'NEXORA_GAME_XP':
      case GAME_TO_PORTAL.GAME_XP:
        {
          const now = performance.now();
          if (now - this._lastXpTime < 1000) {
            console.warn('Nexora Security: NEXORA_GAME_XP rate limit exceeded. Dropping event.');
            break;
          }
          this._lastXpTime = now;
          const xp = clampGameXp(data.payload?.xp ?? data.xp);
          if (xp > 0 && typeof window.addPlayerXp === 'function') {
            window.addPlayerXp(xp);
          }
        }
        break;
      case 'NEXORA_SAVE_STATE':
      case GAME_TO_PORTAL.SAVE_STATE:
        {
          const reqNonce = this.sessionNonce;
          const reqGameId = this.game?.id;
          const txId = data.payload?.txId || data.txId || null;
          const sendSaveResult = (ackIds, success, errMsg) => {
            if (this._isDisposed || this.sessionNonce !== reqNonce) return;
            const targetCw = this.iframeElement?.contentWindow;
            if (!targetCw) return;
            const idsToAck = ackIds.length > 0 ? ackIds : [null];
            for (const id of idsToAck) {
              try {
                targetCw.postMessage({
                  type: success ? PORTAL_TO_GAME.SAVE_STATE_ACK : PORTAL_TO_GAME.SAVE_STATE_ERROR,
                  payload: { txId: id, success: !!success, ...(success ? {} : { error: errMsg || 'STORAGE_WRITE_FAILED' }) },
                  txId: id,
                  success: !!success,
                  nonce: reqNonce
                }, '*');
              } catch (_) {}
            }
          };

          const rawState = data.payload ? data.payload.state : data.state;
          if (!rawState || typeof rawState !== 'object' || Array.isArray(rawState)) {
            sendSaveResult(txId ? [txId] : [], false, 'INVALID_SAVE_PAYLOAD');
            break;
          }

          let serializedState = '';
          try {
            serializedState = JSON.stringify(rawState);
          } catch (_) {
            sendSaveResult(txId ? [txId] : [], false, 'CYCLIC_SAVE_PAYLOAD');
            break;
          }
          if (typeof serializedState !== 'string' || serializedState.length > 524288) {
            sendSaveResult(txId ? [txId] : [], false, 'SAVE_PAYLOAD_TOO_LARGE');
            break;
          }

          let safeState = rawState;
          try {
            safeState = JSON.parse(serializedState);
          } catch (_) {
            sendSaveResult(txId ? [txId] : [], false, 'INVALID_SAVE_PAYLOAD');
            break;
          }

          const isPartial = Boolean(data.payload?.partial === true || data.partial === true);
          const safeKeyList = (arr, fallbackKeys = []) => {
            const list = Array.isArray(arr) ? arr : fallbackKeys;
            const out = new Set();
            for (let i = 0; i < list.length && out.size < 10000; i++) {
              const k = list[i];
              if (typeof k === 'string' && k !== '__proto__' && k !== 'constructor' && k !== 'prototype') {
                out.add(k);
              }
            }
            return out;
          };
          const incomingDirty = isPartial ? safeKeyList(data.payload?.dirtyKeys ?? data.dirtyKeys, Object.keys(safeState)) : new Set();
          const incomingDeleted = isPartial ? safeKeyList(data.payload?.deletedKeys ?? data.deletedKeys, []) : new Set();

          const rawVer = safeState._version;
          const version = (typeof rawVer === 'number' && Number.isSafeInteger(rawVer) && rawVer >= 0) ? rawVer : Date.now();
          const envelope = {
            state: safeState,
            updatedAt: Date.now(),
            version
          };

          const commitSave = (saveGameId, saveEntry, ackIds) => {
            this._saveStateLastSentAt = Date.now();
            const prevChain = this._saveStateChain || Promise.resolve();
            this._saveStateChain = prevChain.catch(() => {}).then(async () => {
              if (this._isDisposed || this.sessionNonce !== reqNonce) return;
              let finalEnvelope = saveEntry.envelope;
              if (saveEntry.isPartial) {
                let existing = null;
                try {
                  existing = await StorageVault.loadGameState(saveGameId);
                } catch (_) {
                  const savedRaw = this._safeStorageGet(`nexora_savestate_${saveGameId}`, null);
                  const parsed = this._safeJsonParse(savedRaw, null);
                  const isEnv = Boolean(
                    parsed && typeof parsed === 'object' && !Array.isArray(parsed) &&
                    Object.prototype.hasOwnProperty.call(parsed, 'state') &&
                    (Object.prototype.hasOwnProperty.call(parsed, 'updatedAt') || Object.prototype.hasOwnProperty.call(parsed, 'version'))
                  );
                  existing = isEnv ? parsed.state : parsed;
                }
                if (this._isDisposed || this.sessionNonce !== reqNonce) return;
                const merged = {};
                if (existing && typeof existing === 'object' && !Array.isArray(existing)) {
                  for (const k of Object.keys(existing)) {
                    if (k !== '__proto__' && k !== 'constructor' && k !== 'prototype') {
                      merged[k] = existing[k];
                    }
                  }
                }
                const patchState = saveEntry.envelope.state;
                for (const k of saveEntry.dirtyKeys) {
                  if (Object.prototype.hasOwnProperty.call(patchState, k)) {
                    merged[k] = patchState[k];
                  }
                }
                for (const k of saveEntry.deletedKeys) {
                  delete merged[k];
                }
                let mergedStr = '';
                try {
                  mergedStr = JSON.stringify(merged);
                } catch (_) {
                  sendSaveResult(ackIds, false, 'INVALID_SAVE_PAYLOAD');
                  return;
                }
                if (typeof mergedStr !== 'string' || mergedStr.length > 524288) {
                  sendSaveResult(ackIds, false, 'SAVE_PAYLOAD_TOO_LARGE');
                  return;
                }
                finalEnvelope = {
                  state: merged,
                  updatedAt: Date.now(),
                  version: saveEntry.envelope.version
                };
              }

              let success = false;
              try {
                success = await StorageVault.saveGameState(saveGameId, finalEnvelope);
              } catch (_) {
                success = false;
              }
              if (!success && typeof StorageVault._checkStorageQuota === 'function') {
                StorageVault._checkStorageQuota().catch(() => {});
              }
              sendSaveResult(ackIds, success, success ? null : 'STORAGE_WRITE_FAILED');
            });
          };

          const nowMs = Date.now();
          const throttleMs = 200;
          const elapsedSinceSave = nowMs - (this._saveStateLastSentAt || 0);
          if (!this._saveStateThrottleTimer && elapsedSinceSave >= throttleMs) {
            commitSave(reqGameId, { isPartial, envelope, dirtyKeys: incomingDirty, deletedKeys: incomingDeleted }, txId ? [txId] : []);
          } else {
            const pending = this._saveStatePending && this._saveStatePending.reqNonce === reqNonce
              ? this._saveStatePending
              : { reqGameId, isPartial, envelope, dirtyKeys: new Set(incomingDirty), deletedKeys: new Set(incomingDeleted), txIds: [], reqNonce };
            if (pending !== this._saveStatePending) {
              this._saveStatePending = pending;
            } else if (!isPartial) {
              pending.isPartial = false;
              pending.envelope = envelope;
              pending.dirtyKeys.clear();
              pending.deletedKeys.clear();
            } else if (pending.isPartial) {
              for (const k of incomingDirty) {
                if (Object.prototype.hasOwnProperty.call(safeState, k)) {
                  pending.envelope.state[k] = safeState[k];
                }
                pending.dirtyKeys.add(k);
                pending.deletedKeys.delete(k);
              }
              for (const k of incomingDeleted) {
                delete pending.envelope.state[k];
                pending.deletedKeys.add(k);
                pending.dirtyKeys.delete(k);
              }
              pending.envelope.updatedAt = envelope.updatedAt;
              pending.envelope.version = envelope.version;
            } else {
              for (const k of incomingDirty) {
                if (Object.prototype.hasOwnProperty.call(safeState, k)) {
                  pending.envelope.state[k] = safeState[k];
                }
              }
              for (const k of incomingDeleted) {
                delete pending.envelope.state[k];
              }
              pending.envelope.updatedAt = envelope.updatedAt;
              pending.envelope.version = envelope.version;
            }
            if (txId) pending.txIds.push(txId);
            if (!this._saveStateThrottleTimer) {
              const delay = Math.max(16, throttleMs - elapsedSinceSave);
              this._saveStateThrottleTimer = setTimeout(() => {
                this._saveStateThrottleTimer = null;
                const p = this._saveStatePending;
                this._saveStatePending = null;
                if (!p || this._isDisposed || this.sessionNonce !== p.reqNonce) return;
                commitSave(p.reqGameId, p, p.txIds);
              }, delay);
            }
          }
        }
        break;
      case 'NEXORA_LOAD_STATE':
      case GAME_TO_PORTAL.LOAD_STATE:
        {
          const reqNonce = this.sessionNonce;
          const reqGameId = this.game?.id;
          const dispatchLoaded = (stateObj) => {
            if (this._isDisposed || this.sessionNonce !== reqNonce || !this.iframeElement) return;
            try {
              const targetCw = this.iframeElement.contentWindow;
              if (targetCw) {
                targetCw.postMessage({
                  type: PORTAL_TO_GAME.STATE_LOADED,
                  payload: { state: stateObj },
                  state: stateObj,
                  nonce: reqNonce
                }, '*');
              }
            } catch (_) {}
          };

          // Serialize behind any in-flight partial/full save before reconciled dual-tier load
          const waitSaves = this._saveStateChain ? this._saveStateChain.catch(() => {}) : Promise.resolve();
          waitSaves.then(() => StorageVault.loadGameState(reqGameId)).then((reconciledState) => {
            dispatchLoaded(reconciledState || null);
          }).catch(() => {
            // Emergency fallback to localStorage if IndexedDB completely fails
            const saved = this._safeStorageGet(`nexora_savestate_${reqGameId}`, null);
            const parsed = this._safeJsonParse(saved, null);
            const isEnvelope = Boolean(
              parsed &&
              typeof parsed === 'object' &&
              !Array.isArray(parsed) &&
              Object.prototype.hasOwnProperty.call(parsed, 'state') &&
              (Object.prototype.hasOwnProperty.call(parsed, 'updatedAt') || Object.prototype.hasOwnProperty.call(parsed, 'version'))
            );
            const unwrapped = isEnvelope ? parsed.state : parsed;
            dispatchLoaded((unwrapped && typeof unwrapped === 'object' && !Array.isArray(unwrapped)) ? unwrapped : null);
          });
        }
        break;
      case 'NEXORA_BFCACHE_RESUMED':
        {
          this._isTabHidden = (typeof document !== 'undefined') ? Boolean(document.hidden) : false;
          this._inAdBreak = false;
          try {
            cw.postMessage({
              type: PORTAL_TO_GAME.MUTE_TOGGLE,
              payload: { isMuted: this.isMuted },
              nonce: this.sessionNonce
            }, '*');
          } catch (_) {}
          this._syncPauseState({ allowResume: true });
        }
        break;
      case 'NEXORA_TRIGGER_HAPTIC':
        this._triggerHostHaptic(data.payload || {});
        break;
      case 'NEXORA_BUILD':
        part(() => import('../components/BuildBar.js')).then((m) => m.buildFromGame(this, data.payload || {})).catch(() => ({ ok: false }))
          .then((said) => {
            // In braces on purpose: Safari forgets who called when a function ends in this call, and the game
            // then takes the message for one of its own and leaves it unread
            this.iframeElement?.contentWindow?.postMessage({ type: 'NEXORA_BUILD_RESULT', payload: said, nonce: this.sessionNonce }, '*');
          });
        break;
      case 'NEXORA_SHARE_GAME_URL':
        {
          const rawQuery = String(data.payload?.query || '').trim();
          const normalizedQuery = rawQuery.startsWith('?') ? rawQuery : (rawQuery ? `?${rawQuery}` : '');
          if (!normalizedQuery || normalizedQuery.length > 1800 || !/^\?(?:[tgp]=[A-Za-z0-9._-]+)(?:&[tgp]=[A-Za-z0-9._-]+)*$/.test(normalizedQuery)) {
            break;
          }
          const baseOrigin = (typeof window !== 'undefined' && window.location && window.location.origin !== 'null')
            ? window.location.origin
            : 'https://nexoraplay.pages.dev';
          const portalShareUrl = `${baseOrigin}/game/${encodeURIComponent(this.game.id)}${normalizedQuery}`;
          try {
            if (!this._build && typeof window !== 'undefined' && window.history && typeof window.history.replaceState === 'function') {
              const cleanPath = `/game/${encodeURIComponent(this.game.id)}`;
              const localizedPath = typeof this.router?.localizePath === 'function' ? this.router.localizePath(cleanPath) : cleanPath;
              window.history.replaceState(window.history.state || {}, '', `${localizedPath}${normalizedQuery}`);
            }
          } catch (_) {}
          const text = String(data.payload?.text || '').slice(0, 200);
          const toCopy = text && data.payload.copyWords === true ? `${text}\n${portalShareUrl}` : portalShareUrl; // a result goes along with its words
          const replyToFrame = (copied) => {
            try {
              this.iframeElement?.contentWindow?.postMessage({
                type: 'NEXORA_SHARE_GAME_URL_RESULT',
                payload: { ok: Boolean(copied), url: portalShareUrl, query: normalizedQuery },
                nonce: this.sessionNonce
              }, '*');
            } catch (_) {}
          };
          const fallbackTextareaCopy = (text) => {
            try {
              const ta = document.createElement('textarea');
              ta.value = text;
              ta.className = 'share-clipboard-ta';
              document.body.appendChild(ta);
              ta.focus();
              ta.select();
              const ok = document.execCommand('copy');
              ta.remove();
              return Boolean(ok);
            } catch (_) {
              return false;
            }
          };
          if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            navigator.clipboard.writeText(toCopy)
              .then(() => {
                showToast(i18n.t('player.challenge_copied'));
                replyToFrame(true);
              })
              .catch(() => {
                const ok = fallbackTextareaCopy(toCopy);
                showToast(i18n.t(ok ? 'player.challenge_copied_short' : 'player.challenge_in_bar'));
                replyToFrame(ok);
              });
          } else {
            const ok = fallbackTextareaCopy(toCopy);
            showToast(i18n.t(ok ? 'player.challenge_copied_short' : 'player.challenge_in_bar'));
            replyToFrame(ok);
          }
          // On a phone the chats are one press away
          if (navigator.share && window.matchMedia?.('(pointer: coarse)').matches) {
            navigator.share({ title: this.game.title, ...(text && { text }), url: portalShareUrl }).catch(() => {});
          }
        }
        break;
      default:
        break;
    }
  }

  /**
   * Processes score handshakes with Proof-of-Gameplay plausibility checks,
   * commits personal bests to localStorage with POG telemetry seals, and updates UI.
   */
  /**
   * A level or stage finished while the run goes on: the world board hears about it once in a while,
   * and always at the end of the run or when the player leaves. Every level would use up the hourly limit.
   */
  _holdBoardScore(board) {
    this._heldBoard = board;
    if (this._heldBoardTimer) return;
    const wait = Math.max(3000, (this._boardPostedAt || -1e9) + 240000 - performance.now());
    this._heldBoardTimer = setTimeout(() => this._flushBoardScore(), wait);
  }

  _flushBoardScore(leaving = false) {
    if (this._heldBoard) this._postBoardScore(this._heldBoard, leaving);
  }

  _postBoardScore(board, leaving = false) {
    if (this._heldBoardTimer) clearTimeout(this._heldBoardTimer);
    this._heldBoardTimer = null;
    const best = this._heldBoard && this._heldBoard.score > board.score ? this._heldBoard : board;
    this._heldBoard = null;
    this._boardPostedAt = performance.now();
    if (!this.leaderboard || typeof this.leaderboard.submitGlobalScore !== 'function') return;
    this.leaderboard.submitGlobalScore(best.score, { ...best.opts, runToken: best.opts.runToken || this._activeRunToken || undefined, leaving });
  }

  registerNewScore(submittedScore, telemetry = {}, { midRun = false } = {}) {
    const scoreCheck = validateScoreInput(submittedScore);
    if (!scoreCheck.valid || scoreCheck.value <= 0) {
      if (!scoreCheck.valid) {
        console.warn(`[Nexora Security] Rejected invalid score (${scoreCheck.reason}):`, submittedScore);
      }
      return false;
    }
    const scoreVal = scoreCheck.value;
    if (this._night || this._live?.line) return false; // two people take turns on this device: whose record would it be?

    const nowPerf = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    const maxHostElapsed = Math.max(0, Math.floor(nowPerf - (this._bootPerfNow ?? nowPerf)));
    const fallbackDuration = this.gameplayStartTime ? Math.max(0, Math.floor(nowPerf - this.gameplayStartTime)) : 0;
    const explicitDur = telemetry && telemetry.durationMs !== undefined && telemetry.durationMs !== null;
    const rawDur = explicitDur && Number.isFinite(Number(telemetry.durationMs)) && Number(telemetry.durationMs) >= 0
      ? Math.floor(Number(telemetry.durationMs))
      : fallbackDuration;
    const durationMs = Math.min(rawDur, maxHostElapsed + 250);
    const explicitTicks = telemetry && telemetry.tickCount !== undefined && telemetry.tickCount !== null;
    const tickCount = explicitTicks && Number.isInteger(Number(telemetry.tickCount)) && Number(telemetry.tickCount) >= 0
      ? Number(telemetry.tickCount)
      : Math.max(1, Math.floor(durationMs / 16));
    const inputDigest = (telemetry && typeof telemetry.inputDigest === 'string' && /^[0-9a-fA-F]{32,64}$/.test(telemetry.inputDigest.trim()))
      ? telemetry.inputDigest.trim().toLowerCase()
      : '';

    // Reject implausible duration, zero-frame, impossible tick density, or implausible score-rate submissions
    if (scoreVal > 0 && durationMs < MIN_NONZERO_SCORE_DURATION_MS) {
      console.warn(`[Nexora Security] Rejected score with implausible durationMs=${durationMs}`);
      return false;
    }
    if (explicitTicks && Number(telemetry.tickCount) === 0) {
      console.warn('[Nexora Security] Rejected score with zero animation ticks');
      return false;
    }
    const maxPlausibleTicks = Math.ceil((durationMs / 1000) * 300) + 120;
    if (tickCount > maxPlausibleTicks) {
      console.warn(`[Nexora Security] Rejected implausible tick density (${tickCount} > ${maxPlausibleTicks})`);
      return false;
    }
    const effectiveSec = Math.max(0.25, durationMs / 1000);
    if ((scoreVal / effectiveSec) > DEFAULT_MAX_POINTS_PER_SECOND) {
      console.warn(`[Nexora Security] Rejected implausible score rate (${scoreVal} pts / ${durationMs}ms)`);
      return false;
    }

    const hasValidInputTrace = Boolean(inputDigest && inputDigest !== EMPTY_INPUT_TRACE_DIGEST && !/^0+$/.test(inputDigest));
    const hasValidPogTelemetry = Boolean(
      durationMs >= MIN_NONZERO_SCORE_DURATION_MS &&
      tickCount >= 1 &&
      hasValidInputTrace
    );

    const fp = this._activeChallengeFingerprint || (this.challenge ? computeChallengeFingerprint(this.challenge) : '');
    const alreadyClaimed = Boolean(this.challenge?.alreadyClaimed || (fp && hasConsumedChallenge(fp)));

    // Check if player beat an active Friend Challenge! (Strict Anti-Exploit: Verified + Valid POG + First Claim Only)
    let challengeBeatenThisRound = false;
    if (
      this.challenge &&
      !this.challengeBeaten &&
      !alreadyClaimed &&
      hasValidPogTelemetry &&
      scoreVal > this.challenge.targetScore &&
      this.challenge.isVerified
    ) {
      this.challengeBeaten = true;
      challengeBeatenThisRound = true;
      window.dispatchEvent(new CustomEvent('nexora:feat', { detail: 'DARE_WON' }));
      if (fp) {
        markChallengeConsumed(fp, { gameId: this.game.id, score: scoreVal });
        this.challenge.alreadyClaimed = true;
        this._challengeAlreadyConsumed = true;
      }
      const safeChallenger = sanitizeNickname(this.challenge.challenger, 24, i18n.t('player.rival'));
      const badge = document.getElementById('challenge-status-badge');
      const title = document.getElementById('challenge-banner-title');
      if (badge) {
        badge.textContent = i18n.t('player.badge_won');
        badge.classList.remove('status-verified', 'status-consumed', 'status-tampered', 'status-expired', 'status-verifying');
        badge.classList.add('status-crushed');
      }
      if (title) {
        title.textContent = i18n.t('player.victory_title', { name: safeChallenger, score: i18n.formatNumber(this.challenge.targetScore) });
        title.classList.add('is-victory');
      }
      if (!this._endCardTells()) showToast(i18n.t('player.victory_toast', { name: safeChallenger, score: i18n.formatNumber(scoreVal) }));
    }

    const gameId = this.game.id;
    const nowScoreMs = Date.now();
    const scoreDedupKey = `${gameId}:${scoreVal}`;
    if (this._lastSubmittedScoreKey === scoreDedupKey && (nowScoreMs - (this._lastSubmittedScoreAt || 0)) < 2000) {
      return false;
    }
    this._lastSubmittedScoreKey = scoreDedupKey;
    this._lastSubmittedScoreAt = nowScoreMs;

    const todayUtc = new Date().toISOString().slice(0, 10);
    const currentHigh = Math.max(0, parseInt(this._safeStorageGet(`nexora_highscore_${gameId}`, '0'), 10) || 0);
    const isNewPersonalBest = scoreVal > currentHigh;
    const dailyKey = `nexora_daily_best_${gameId}_${todayUtc}`;
    const currentDailyBest = Math.max(0, parseInt(this._safeStorageGet(dailyKey, '0'), 10) || 0);
    const isNewDailyBest = scoreVal > currentDailyBest;

    // Award XP once: only award challenge XP if not already receiving new personal best XP below (DEF-GAM-01)
    if (challengeBeatenThisRound && !isNewPersonalBest) {
      if (typeof window.addPlayerXp === 'function') {
        window.addPlayerXp(XP_AWARDS.NEW_PERSONAL_BEST);
      }
    }

    if (isNewDailyBest && hasValidPogTelemetry) {
      this._safeStorageSet(dailyKey, scoreVal.toString());
    }

    const edgeSeed = sanitizeSeed(
      telemetry?.seed || (telemetry?.mode === 'daily-gauntlet' ? todayUtc : todayUtc),
      64,
      todayUtc
    );
    if (isNewPersonalBest || isNewDailyBest) {
      const board = { score: scoreVal, opts: { seed: edgeSeed, durationMs, runToken: this._activeRunToken || undefined, deviceId: StorageVault._cachedDeviceId || undefined } };
      if (midRun) this._holdBoardScore(board);
      else this._postBoardScore(board);
    }

    if (isNewPersonalBest) {
      const scoreTs = Date.now();
      const sealSessionNonce = this.sessionNonce;
      const pogSeed = sanitizeSeed(telemetry?.seed || this.currentSessionSeed, 64, `${gameId}-daily`);
      const pogTelemetry = hasValidPogTelemetry
        ? {
            gameId,
            seed: pogSeed,
            score: scoreVal,
            durationMs,
            tickCount,
            inputDigest,
            timestamp: scoreTs
          }
        : null;
      this._latestTelemetry = pogTelemetry;
      this._latestTelemetrySig = null;

      // 1. Save locally with cryptographic seal & Proof-of-Gameplay telemetry binding
      this._safeStorageSet(`nexora_highscore_${gameId}`, scoreVal.toString());
      this._safeStorageSet(`nexora_scorets_${gameId}`, scoreTs.toString());
      if (pogTelemetry) {
        this._safeStorageSet(`nexora_scoredur_${gameId}`, String(durationMs));
        this._safeStorageSet(`nexora_scoreticks_${gameId}`, String(tickCount));
        this._safeStorageSet(`nexora_scoretrace_${gameId}`, inputDigest);
        const sealPromise = signScore(gameId, scoreVal, scoreTs, pogTelemetry).then(seal => {
          if (seal && !this._isDisposed && this.sessionNonce === sealSessionNonce) {
            this._safeStorageSet(`nexora_scoreseal_${gameId}`, seal);
          }
        }).catch(() => {}).finally(() => {
          if (this._pendingScoreSealPromise === sealPromise) {
            this._pendingScoreSealPromise = null;
          }
        });
        this._pendingScoreSealPromise = sealPromise;
        signGameplayTelemetry(pogTelemetry).then(sig => {
          if (sig && sig !== 'unverified' && !this._isDisposed && this.sessionNonce === sealSessionNonce) {
            this._latestTelemetrySig = sig;
          }
        }).catch(() => {});
      } else {
        // Zero-input / unattested runs do not receive a verifiable challenge share seal
        this._pendingScoreSealPromise = null;
        this._safeStorageRemove(`nexora_scoredur_${gameId}`);
        this._safeStorageRemove(`nexora_scoreticks_${gameId}`);
        this._safeStorageRemove(`nexora_scoretrace_${gameId}`);
        this._safeStorageRemove(`nexora_scoreseal_${gameId}`);
      }

      window.dispatchEvent(new CustomEvent('nexora_highscore_updated', {
        detail: { gameId, score: scoreVal }
      }));

      // 3. Update active DOM labels & re-render Leaderboard component
      if (this.leaderboard && typeof this.leaderboard.render === 'function') {
        try { this.leaderboard.render(); } catch (e) {}
      }

      // 3.5 Quest Progress: Record personal best achievement
      if (typeof QuestManager.recordPersonalBest === 'function') {
        QuestManager.recordPersonalBest();
      }

      // 4. Award Personal-Best XP synchronously & guard debounced toast against overwrite/unmount leaks
      if (typeof window.addPlayerXp === 'function') {
        window.addPlayerXp(XP_AWARDS.NEW_PERSONAL_BEST);
      }
      if (this.highScoreToastTimeout) {
        clearTimeout(this.highScoreToastTimeout);
        this.highScoreToastTimeout = null;
      }
      this.highScoreToastTimeout = setTimeout(() => {
        this.highScoreToastTimeout = null;
        if (this._isDisposed) return;
        if (!this._endCardTells()) showToast(i18n.t('player.new_best', { score: i18n.formatNumber(scoreVal) }));
      }, 500);
    }

    // Record calibrated score quest once per deduplicated positive submission
    QuestManager.recordScore(scoreVal, gameId);
    return true;
  }

  _getGameHonestMeta(gameObj) {
    if ((Array.isArray(gameObj.tags) && gameObj.tags.includes('2-player')) || Number(gameObj.players) >= 2) {
      return { badge: '2P', ariaSuffix: ', 2-Player' };
    }
    return { badge: '', ariaSuffix: '' };
  }

  async _requestRunToken() {
    if (!this.game || !this.game.id || typeof fetch !== 'function') return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    this._activeRunToken = null;
    this._runTokenPending = true;
    const nonceSnapshot = this.sessionNonce;
    try {
      const deviceId = await StorageVault.getOrCreateDeviceId();
      if (this._isDisposed || this.sessionNonce !== nonceSnapshot) return;
      const body = deviceId ? { gameId: this.game.id, deviceId } : { gameId: this.game.id };
      const res = await fetch('/api/run/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      if (!res || !res.ok) return;
      const data = await res.json();
      if (this._isDisposed || this.sessionNonce !== nonceSnapshot) return;
      const token = data?.runToken || data?.token;
      if (typeof token === 'string' && token.trim()) {
        this._activeRunToken = token.trim().slice(0, 512);
      }
    } catch (_) {
    } finally {
      if (this.sessionNonce === nonceSnapshot) {
        this._runTokenPending = false;
      }
    }
  }

  _commitActivePlayRewards() {
    if (this._hasAwardedActivePlay || !this.game) return;
    this._hasAwardedActivePlay = true;
    if (!this._suppressNextLoadXp) {
      awardFirstPlayToday(this.game.id, window.addPlayerXp);
    }
    try {
      const parsedRecents = this._safeJsonParse(this._safeStorageGet('nexora_recent_games', '[]'), []);
      let recentGames = Array.isArray(parsedRecents) ? parsedRecents : [];
      recentGames = recentGames.filter(id => id !== this.game.id);
      recentGames.unshift(this.game.id);
      if (recentGames.length > 10) recentGames.pop();
      this._safeStorageSet('nexora_recent_games', JSON.stringify(recentGames));

      QuestManager.recordGamePlay(this.game.id, this.game.category || '');
    } catch (err) {
      console.warn('Storage parsing error in active play handler:', err);
    }
  }

  _recordSessionPlay(explicitDurationSec = null) {
    if (this._hasRecordedSessionPlay || !this.game) return;
    if (!this._hasGameplayStarted || (this._activePlaySeconds || 0) < 15) return;
    this._hasRecordedSessionPlay = true;
    const elapsedSec = Math.max(15, Math.round(this._activePlaySeconds || explicitDurationSec || 15));
    RecommendationEngine.recordPlay(this.game.category, this.game.id, elapsedSec);
  }

  /**
   * Safe tab visibility changes auto-pause/resume handshakes
   */
  handleVisibilityChange() {
    if (!this.iframeElement || this._isDisposed) return;
    this._isTabHidden = (typeof document !== 'undefined') ? Boolean(document.hidden) : false;
    this._syncPauseState({ allowResume: !this._isTabHidden });
    if (this._isTabHidden) this._flushBoardScore(true); // the tab may never come back
  }

  /**
   * MANDATORY CLEANUP Lifecycle Hook
   */
  async unmount() {
    this._recordSessionPlay();
    this._isDisposed = true;
    this._isTearingDown = true;
    this.isMounting = false;
    this.isReloading = false;
    this._suppressNextLoadXp = false;
    this._isGraphicsContextLost = false;
    if (this._invalidatedNonces && this.sessionNonce) {
      this._invalidatedNonces.add(this.sessionNonce);
    }
    if (import.meta.env?.DEV) {
      console.log('Teardown active: purging client-side iframe memory...');
    }
    
    clearTimeout(this._keepTimer);
    this._night?.close();
    this._live?.dispose();
    this._stopWaitingForLine();
    // Clear pending toast timeouts & mount watchdog timer (DEF-11-03, DEF-11-05)
    if (this.highScoreToastTimeout) {
      clearTimeout(this.highScoreToastTimeout);
      this.highScoreToastTimeout = null;
    }
    if (this.mountWatchdogTimer) {
      clearTimeout(this.mountWatchdogTimer);
      this.mountWatchdogTimer = null;
    }
    if (this._readyFailsafeTimer) {
      clearTimeout(this._readyFailsafeTimer);
      this._readyFailsafeTimer = null;
    }
    if (this.breakTimeout) {
      clearTimeout(this.breakTimeout);
      this.breakTimeout = null;
    }
    if (this._saveStateThrottleTimer) {
      clearTimeout(this._saveStateThrottleTimer);
      this._saveStateThrottleTimer = null;
    }
    this._saveStatePending = null;
    this._saveStateChain = Promise.resolve();
    this._pendingScoreSealPromise = null;
    this._inAdBreak = false;

    // Stop diagnostic ticking
    this.diagActive = false;

    XPManager.flushPendingLevelUp();

    if (this._onWindowBlur) {
      window.removeEventListener('blur', this._onWindowBlur);
      this._onWindowBlur = null;
    }

    // Remove SDK Message listeners
    window.removeEventListener('message', this.onMessageReceived);

    // Remove tab visibility change listeners to force GC
    if (this.onVisibilityChanged) {
      document.removeEventListener('visibilitychange', this.onVisibilityChanged);
    }

    if (this.intersectionObserver) {
      this.intersectionObserver.disconnect();
      this.intersectionObserver = null;
    }

    if (this._onSentinelFocusIn) {
      document.removeEventListener('focusin', this._onSentinelFocusIn, true);
      this._onSentinelFocusIn = null;
    }

    if (this.onKeyDown) {
      document.removeEventListener('keydown', this.onKeyDown);
    }

    if (this.onFullscreenChanged) {
      document.removeEventListener('fullscreenchange', this.onFullscreenChanged);
      document.removeEventListener('webkitfullscreenchange', this.onFullscreenChanged);
    }

    // Clean up cinema, pseudo-fullscreen, and game page GPU suppression modes
    document.body.classList.remove('cinema-lights-active');
    document.body.classList.remove('has-pseudo-fullscreen');
    document.body.classList.remove('on-game-page');
    if (typeof window !== 'undefined' && window.synthDrone && typeof window.synthDrone.resumeDrone === 'function') {
      window.synthDrone.resumeDrone();
    }
    const container = document.getElementById('player-viewport-frame');
    if (container) {
      container.classList.remove('is-pseudo-fullscreen');
    }

    if (this.shareCardModal) {
      this.shareCardModal.destroy();
      this.shareCardModal = null;
    }

    this._flushBoardScore();
    if (this.leaderboard && typeof this.leaderboard.destroy === 'function') {
      this.leaderboard.destroy();
      this.leaderboard = null;
    }

    donePlaying();
    if (this.playtimeHeartbeat) {
      clearInterval(this.playtimeHeartbeat);
      this.playtimeHeartbeat = null;
    }
    
    if (this.gamepadRaf) {
      cancelAnimationFrame(this.gamepadRaf);
      this.gamepadRaf = null;
    }
    this._exitCouchHudMode(false);
    if (this.onGamepadConnected) {
      window.removeEventListener('gamepadconnected', this.onGamepadConnected);
      this.onGamepadConnected = null;
    }
    if (this.onGamepadDisconnected) {
      window.removeEventListener('gamepaddisconnected', this.onGamepadDisconnected);
      this.onGamepadDisconnected = null;
    }

    if (this.iframeElement) {
      const frameToClean = this.iframeElement;
      this.iframeElement = null;

      if (this.iframeLoadHandler) {
        frameToClean.removeEventListener('load', this.iframeLoadHandler);
        this.iframeLoadHandler = null;
      }

      // Dispatch bounded teardown and sever context while connected to DOM (DEF-11-01, DEF-11-02)
      await this._teardownIframeRuntime(frameToClean);

      if (frameToClean.parentNode) {
        frameToClean.parentNode.removeChild(frameToClean);
      }
    }

    // Safety sweep: eliminate any lingering game iframes in the viewport container (DEF-11-02, DEF-11-03)
    try {
      const lingeringFrame = document.getElementById('nexora-game-frame');
      if (lingeringFrame) {
        try { lingeringFrame.src = 'about:blank'; } catch (_) {}
        if (lingeringFrame.parentNode) {
          lingeringFrame.parentNode.removeChild(lingeringFrame);
        }
      }
    } catch (_) {}
  }

  async unmountAsync() {
    if (this.mountWatchdogTimer) {
      clearTimeout(this.mountWatchdogTimer);
      this.mountWatchdogTimer = null;
    }
    return this.unmount();
  }

  destroy() {
    this._barRoom?.();
    if (this.mountWatchdogTimer) {
      clearTimeout(this.mountWatchdogTimer);
      this.mountWatchdogTimer = null;
    }
    return this.unmount();
  }

  onBfcacheFreeze(isPersisted) {
    this._isTabHidden = true;
    this._syncPauseState({ allowResume: false });
  }

  onBfcacheRestore() {
    this._isTabHidden = (typeof document !== 'undefined') ? Boolean(document.hidden) : false;
    this._inAdBreak = false;
    this._syncPauseState({ allowResume: true });
    this.focusGameFrame();
  }
}
