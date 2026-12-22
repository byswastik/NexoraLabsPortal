import { showToast } from './Toast.js';
import { FocusTrap, announcer } from '../utils/a11y.js';
import {
  signChallenge,
  verifyChallenge,
  verifyChallengeStatus,
  verifyScore,
  sanitizeNickname,
  sanitizeSeed,
  sanitizeGameId,
  validateScoreInput,
  stripDangerousControlChars
} from '../utils/cryptoVerify.js';
import { i18n } from '../utils/i18n.js';
import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { XPManager } from '../utils/xpManager.js';
import { rankLabel } from '../utils/rankLabel.js';
import { SHARE_CARD_THEMES, getRankForLevel, getUnlockedShareThemes } from '../utils/xpRules.js';
import {
  GAME_ID_LOOKUP,
  computeAttestationSeal,
  hashSeed32,
  encodeBitPackToken,
  decodeBitPackToken,
  verifyBitPackChallengeStatus,
  createBitPackChallengeUrl,
  createChallengeUrl,
  parseChallengeFromUrl
} from '../utils/challengeManager.js';

export {
  GAME_ID_LOOKUP,
  computeAttestationSeal,
  hashSeed32,
  encodeBitPackToken,
  decodeBitPackToken,
  verifyBitPackChallengeStatus,
  createBitPackChallengeUrl,
  createChallengeUrl,
  parseChallengeFromUrl
};

/**
 * Nexora Social Share Card Modal Component
 * Draws a score card from the game's cover art and the moment the run ended, with
 * Web Share API (navigator.share) integration, deterministic HMAC verification,
 * and automatic PNG download fallback.
 */
export class ShareCardModal {
  constructor() {
    this.element = document.createElement('div');
    this.element.id = 'share-card-modal';
    this.element.className = 'share-modal-overlay hidden';
    this.gameId = '';
    this.gameInfo = null;
    this.score = 0;
    this.rankBadge = 'Contender';
    this.screenshotUrl = null;
    this.gameSeed = null;
    this.runDurationMs = 0;
    this.isVerifiedScore = false;
    this.inputDigest = '';
    this.tickCount = 0;
    this.cachedShareUrl = null;
    this.preRenderedFile = null;
    this.activeThemeId = this._loadSelectedThemeId();
    this.focusTrap = null;
    this.previousActiveElement = null;
    this.element.setAttribute('role', 'dialog');
    this.element.setAttribute('aria-modal', 'true');
    this.element.setAttribute('aria-labelledby', 'share-modal-title');
    this.init();
  }

  static encodeBitPackToken = encodeBitPackToken;
  static decodeBitPackToken = decodeBitPackToken;
  static verifyBitPackChallengeStatus = verifyBitPackChallengeStatus;
  static createBitPackChallengeUrl = createBitPackChallengeUrl;
  static createChallengeUrl = createChallengeUrl;
  static parseChallengeFromUrl = parseChallengeFromUrl;

  init() {
    const existing = document.getElementById('share-card-modal');
    if (existing && existing.parentNode) {
      existing.parentNode.removeChild(existing);
    }
    this.render();
    document.body.appendChild(this.element);
    this.bindEvents();
  }

  _loadSelectedThemeId() {
    try {
      const saved = typeof localStorage !== 'undefined' ? (localStorage.getItem('nexora_share_theme') || '') : '';
      const themes = getUnlockedShareThemes(XPManager.getLevel());
      const matched = themes.find(t => t.id === saved && t.unlocked);
      if (matched) return matched.id;
      const highestUnlocked = [...themes].reverse().find(t => t.unlocked);
      return highestUnlocked ? highestUnlocked.id : SHARE_CARD_THEMES[0].id;
    } catch (_) {
      return SHARE_CARD_THEMES[0].id;
    }
  }

  _getActiveTheme() {
    const themes = getUnlockedShareThemes(XPManager.getLevel());
    return themes.find(t => t.id === this.activeThemeId && t.unlocked) || themes[0] || SHARE_CARD_THEMES[0];
  }

  _renderThemeBar() {
    const bar = this.element?.querySelector('#share-theme-bar');
    if (!bar) return;
    const themes = getUnlockedShareThemes(XPManager.getLevel());
    const activeTheme = this._getActiveTheme();
    this.activeThemeId = activeTheme.id;
    bar.innerHTML = themes.map(t => `
      <button type="button"
        class="share-theme-chip ${t.id === activeTheme.id ? 'active' : ''} ${t.unlocked ? '' : 'locked'}"
        data-theme-id="${escapeAttribute(t.id)}"
        aria-pressed="${t.id === activeTheme.id ? 'true' : 'false'}"
        ${t.unlocked ? '' : 'disabled'}
        title="${escapeAttribute(t.unlocked ? `${t.name} (${i18n.t('share.theme_unlocked', { lvl: t.minLevel })})` : `${t.name}: ${i18n.t('share.theme_locked', { lvl: t.minLevel })}`)}">
        <span>${escapeHtml(t.name)}</span>
        ${t.unlocked ? '' : `<small>Lv.${t.minLevel}</small>`}
      </button>
    `).join('');
  }

  render() {
    const modalTitle = escapeHtml(i18n.t('common.share.title'));
    const shareCardLabel = escapeHtml(i18n.t('common.share.share_card'));
    const downloadPngLabel = escapeHtml(i18n.t('common.share.download_png'));
    const challengeLabel = escapeHtml(i18n.t('common.share.challenge_friend'));
    const themeLabel = escapeHtml(i18n.t('share.theme_label'));

    this.element.innerHTML = `
      <div class="share-modal">
        <div class="share-header">
          <h2 id="share-modal-title" class="share-modal-title">
            <svg class="share-title-icon" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92 1.61 0 2.92-1.31 2.92-2.92s-1.31-2.92-2.92-2.92z"/></svg>
            ${modalTitle}
          </h2>
          <button type="button" class="close-btn" aria-label="${escapeAttribute(i18n.t('common.close'))}">&times;</button>
        </div>
        <div class="share-canvas-container">
          <canvas id="share-canvas" class="share-canvas" width="1200" height="630" role="img" aria-label="${escapeAttribute(i18n.t('share.card_aria', { game: this.gameInfo?.title || 'NexoraPlay', score: (this.score || 0).toLocaleString() }))}"></canvas>
        </div>
        <div class="share-theme-section">
          <span class="share-theme-label">${themeLabel}:</span>
          <div class="share-theme-bar" id="share-theme-bar" role="group" aria-label="${themeLabel}"></div>
        </div>
        <div class="share-actions">
          <button type="button" id="btn-web-share" class="btn-cyber share-action-btn">
            <svg class="share-btn-icon" viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92 1.61 0 2.92-1.31 2.92-2.92s-1.31-2.92-2.92-2.92z"/></svg>
            ${shareCardLabel}
          </button>
          <button type="button" id="btn-download-png" class="btn-cyber-outline share-action-btn">
            <svg class="share-btn-icon" viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/></svg>
            ${downloadPngLabel}
          </button>
          <button type="button" id="btn-copy-link" class="btn-cyber-outline share-action-btn share-action-btn--wide">
            <svg class="share-btn-icon" viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"/></svg>
            ${challengeLabel}
          </button>
        </div>
      </div>
    `;
    this._renderThemeBar();
  }

  getSyncChallengeFallbackUrl() {
    const origin = (typeof window !== 'undefined' && window.location) ? window.location.origin : '';
    const cleanGameId = sanitizeGameId(this.gameId);
    const plainGameUrl = cleanGameId
      ? `${origin}/game/${encodeURIComponent(cleanGameId)}`
      : (typeof window !== 'undefined' ? window.location.href : '');

    // DEF-23-07: Never mint signed challenge links from unverified localStorage scores
    const scoreRes = validateScoreInput(this.score);
    if (!this.isVerifiedScore || !cleanGameId || !scoreRes.valid || scoreRes.value <= 0) {
      return plainGameUrl;
    }

    let pName = 'Arcade Master';
    try {
      const userProfile = JSON.parse(localStorage.getItem('nexora_user_profile') || '{}');
      if (userProfile && userProfile.username) pName = sanitizeNickname(userProfile.username, 24, 'Arcade Master');
    } catch (_) {}
    const activeSeed = sanitizeSeed(
      this.gameSeed || `${cleanGameId.slice(0, 2)}${Date.now().toString(36).slice(-2)}`,
      64,
      'nx01'
    );
    if (this.runDurationMs >= 16 && activeSeed.length === 4 && /^[\x20-\x7E]{4}$/.test(activeSeed)) {
      return ShareCardModal.createBitPackChallengeUrl(
        cleanGameId,
        scoreRes.value,
        pName,
        activeSeed,
        this.runDurationMs,
        Date.now(),
        this.inputDigest
      );
    }
    return plainGameUrl;
  }

  async getChallengeShareUrl() {
    const origin = (typeof window !== 'undefined' && window.location) ? window.location.origin : '';
    const cleanGameId = sanitizeGameId(this.gameId);
    const plainGameUrl = cleanGameId
      ? `${origin}/game/${encodeURIComponent(cleanGameId)}`
      : (typeof window !== 'undefined' ? window.location.href : '');

    const scoreRes = validateScoreInput(this.score);
    if (!this.isVerifiedScore || !cleanGameId || !scoreRes.valid || scoreRes.value <= 0) {
      return plainGameUrl;
    }

    let userProfile = {};
    try {
      userProfile = JSON.parse(localStorage.getItem('nexora_user_profile') || '{}');
    } catch (_) {}
    const pName = sanitizeNickname(userProfile.username, 24, 'Arcade Master');
    const activeSeed = sanitizeSeed(
      this.gameSeed || `${cleanGameId.slice(0, 2)}${Date.now().toString(36).slice(-2)}`,
      64,
      'nx01'
    );
    if (this.runDurationMs >= 16 && activeSeed.length === 4 && /^[\x20-\x7E]{4}$/.test(activeSeed)) {
      return ShareCardModal.createBitPackChallengeUrl(
        cleanGameId,
        scoreRes.value,
        pName,
        activeSeed,
        this.runDurationMs,
        Date.now(),
        this.inputDigest
      );
    }
    const opts = {};
    if (this.inputDigest) opts.inputDigest = this.inputDigest;
    if (this.tickCount > 0) opts.tickCount = this.tickCount;
    return await ShareCardModal.createChallengeUrl(
      cleanGameId,
      scoreRes.value,
      pName,
      activeSeed,
      Date.now(),
      this.runDurationMs > 0 ? this.runDurationMs : undefined,
      opts
    );
  }

  bindEvents() {
    this.element.querySelector('.close-btn').addEventListener('click', () => this.close());
    this.element.addEventListener('click', (e) => {
      if (e.target === this.element) {
        this.close();
        return;
      }
      const themeBtn = e.target.closest('.share-theme-chip[data-theme-id]');
      if (themeBtn && !themeBtn.disabled) {
        const nextId = themeBtn.dataset.themeId;
        this.activeThemeId = nextId;
        try { localStorage.setItem('nexora_share_theme', nextId); } catch (_) {}
        this._renderThemeBar();
        this.drawCanvas(this.gameInfo, this.score);
      }
    });

    // Primary action: Web Share API with immediate synchronous invocation of pre-rendered asset
    const webShareBtn = this.element.querySelector('#btn-web-share');
    if (webShareBtn) {
      webShareBtn.addEventListener('click', () => this.handleWebShare());
    }

    // Direct PNG download
    this.element.querySelector('#btn-download-png').addEventListener('click', () => {
      this.downloadPng();
    });

    // Share or copy seeded challenge link without yielding transient user gesture before navigator.share
    this.element.querySelector('#btn-copy-link').addEventListener('click', async () => {
      const url = this.cachedShareUrl || this.getSyncChallengeFallbackUrl();
      const linkPayload = {
        title: i18n.t('share.beat_title', { game: this.gameInfo?.title || 'NexoraPlay' }),
        text: i18n.t('share.beat_text', { score: (this.score || 0).toLocaleString(), game: this.gameInfo?.title || 'NexoraPlay' }),
        url
      };
      if (typeof navigator !== 'undefined' && navigator.share &&
          (typeof navigator.canShare !== 'function' || navigator.canShare(linkPayload))) {
        try {
          await navigator.share(linkPayload);
          showToast(i18n.t('common.share.link_shared'));
          return;
        } catch (err) {
          if (err && err.name === 'AbortError') return;
        }
      }
      this.copyLinkToClipboard(url);
    });
  }

  /**
   * Triggers the Web Share API (navigator.share) without losing transient user activation.
   * Leverages pre-rendered File and pre-calculated challenge URL for tick-0 execution.
   */
  async handleWebShare() {
    const gameTitle = this.gameInfo?.title || 'NexoraPlay';
    const scoreVal = (this.score || 0).toLocaleString();
    const shareUrl = this.cachedShareUrl || this.getSyncChallengeFallbackUrl();
    const shareTitle = i18n.t('share.beat_title', { game: gameTitle });
    const shareText = i18n.t('share.beat_text', { score: scoreVal, game: gameTitle });

    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        const fullPayload = {
          title: shareTitle,
          text: shareText,
          url: shareUrl
        };

        // Check exact filePayload with navigator.canShare to prevent dual files+url crashes on Windows/Android
        if (this.preRenderedFile && typeof navigator.canShare === 'function') {
          const filePayload = { ...fullPayload, files: [this.preRenderedFile] };
          if (navigator.canShare(filePayload)) {
            await navigator.share(filePayload);
            showToast(i18n.t('common.share.shared'));
            return;
          }
          const filesOnlyPayload = {
            title: shareTitle,
            text: `${shareText} ${shareUrl}`,
            files: [this.preRenderedFile]
          };
          if (navigator.canShare(filesOnlyPayload)) {
            await navigator.share(filesOnlyPayload);
            showToast(i18n.t('common.share.shared'));
            return;
          }
        }

        if (typeof navigator.canShare !== 'function' || navigator.canShare(fullPayload)) {
          await navigator.share(fullPayload);
          showToast(i18n.t('common.share.link_shared'));
          return;
        }
      } catch (err) {
        if (err && err.name === 'AbortError') return;
        console.warn('Web Share API failed, falling back to clipboard:', err);
      }
    }
    this.copyLinkToClipboard(shareUrl);
  }

  copyLinkToClipboard(url) {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(url).then(() => {
        const hasChallengeToken = url.includes('?challenge=') || url.includes('?c=');
        showToast(i18n.t(hasChallengeToken ? 'player.challenge_copied' : 'common.share.link_copied'));
      }).catch(() => {
        this.fallbackCopyText(url);
      });
    } else {
      this.fallbackCopyText(url);
    }
  }

  /**
   * Downloads the rendered canvas as an image/png asset
   */
  downloadPng() {
    const canvas = this.element.querySelector('#share-canvas');
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `NexoraPlay-${this.gameId || 'game'}-score.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    showToast(i18n.t('common.share.downloaded'));
  }

  fallbackCopyText(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.className = 'share-clipboard-ta';
    ta.setAttribute('readonly', '');
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast(i18n.t('common.share.copied'));
    } catch (_) {
      showToast(i18n.t('common.share.copy_failed'));
    }
    if (ta.parentNode) document.body.removeChild(ta);
  }

  /**
   * Opens the share modal and initiates canvas drawing.
   * Accepts an optional screenshot Data URL captured from the game iframe and active run seed.
   * @param {Object} gameInfo - Game metadata
   * @param {number|string} score - Player score
   * @param {string} [rankBadge='Operative'] - User rank tier
   * @param {string|null} [screenshotUrl=null] - Frame capture from postMessage
   * @param {string|null} [seed=null] - Active gameplay seed
   * @param {number} [runDurationMs=0] - Speedrun run duration
   * @param {boolean} [isVerifiedScore=false] - Whether local score seal was cryptographically verified
   */
  open(gameInfo, score, rankBadge = 'Contender', screenshotUrl = null, seed = null, runDurationMs = 0, isVerifiedScore = false, telemetry = {}, options = {}) {
    const explicitOpener = options && options.returnFocusElement ? options.returnFocusElement : null;
    const activeEl = typeof document !== 'undefined' ? document.activeElement : null;
    const preAssigned = (this.previousActiveElement && this.previousActiveElement !== document.body && this.previousActiveElement.isConnected !== false)
      ? this.previousActiveElement
      : null;
    this.previousActiveElement = explicitOpener || preAssigned || (activeEl && activeEl !== document.body ? activeEl : null);
    this.gameInfo = gameInfo || {};
    this.gameId = sanitizeGameId(gameInfo?.id || '') || '';
    const scoreRes = validateScoreInput(score);
    this.score = scoreRes.valid ? scoreRes.value : 0;
    this.rankBadge = sanitizeNickname(rankBadge, 24, 'Contender');
    this.screenshotUrl = screenshotUrl;
    this.gameSeed = seed ? sanitizeSeed(seed, 64, '') : null;
    this.runDurationMs = (Number.isFinite(Number(runDurationMs)) && Number(runDurationMs) >= 0) ? Math.floor(Number(runDurationMs)) : 0;
    this.isVerifiedScore = Boolean(isVerifiedScore) && scoreRes.valid && this.score > 0;
    this.inputDigest = (telemetry && typeof telemetry.inputDigest === 'string') ? telemetry.inputDigest : '';
    this.tickCount = (telemetry && Number.isInteger(Number(telemetry.tickCount)) && Number(telemetry.tickCount) >= 0) ? Number(telemetry.tickCount) : 0;
    this.cachedShareUrl = this.getSyncChallengeFallbackUrl();
    this.preRenderedFile = null;

    // Pre-calculate HMAC challenge share URL in background so Web Share never has to await
    this.getChallengeShareUrl().then(url => {
      if (url) this.cachedShareUrl = url;
    }).catch(() => {});

    this.element.setAttribute('dir', typeof i18n !== 'undefined' && i18n.isRTL() ? 'rtl' : 'ltr');
    this.render();
    this.bindEvents();
    this.element.classList.remove('hidden');

    const activeDrawer = document.getElementById('nexora-next-game-drawer');
    if (activeDrawer) {
      activeDrawer.classList.remove('slide-in');
      activeDrawer.classList.add('hidden');
    }

    this.drawCanvas(this.gameInfo, this.score);

    // Announce share modal open to screen readers
    announcer.announce(`${i18n.t('share.opened')} ${i18n.t('share.card_aria', { game: stripDangerousControlChars(gameInfo?.title || 'NexoraPlay'), score: this.score })}`, 'polite');

    // Centralized FocusTrap activation
    if (this.focusTrap) {
      this.focusTrap.deactivate({ restoreFocus: false });
      this.focusTrap = null;
    }

    this.focusTrap = new FocusTrap(this.element, {
      initialFocus: () => this.element.querySelector('.close-btn') || this.element.querySelector('#btn-web-share'),
      onEscape: () => this.close(),
      returnFocus: true,
      returnFocusElement: this.previousActiveElement
    });
    this.focusTrap.activate();
  }

  /**
   * Updates the screenshot capture dynamically if received via postMessage after modal was opened
   * @param {string} dataUrl - Screenshot image data
   */
  setScreenshot(dataUrl) {
    if (!dataUrl) return;
    this.screenshotUrl = dataUrl;
    if (this.gameInfo) {
      this.drawCanvas(this.gameInfo, this.score);
    }
  }

  close() {
    if (this.element.classList.contains('hidden') && !this.focusTrap) return;
    this.element.classList.add('hidden');
    this.screenshotUrl = null;
    if (this.focusTrap) {
      this.focusTrap.deactivate();
      this.focusTrap = null;
    }
    this.previousActiveElement = null;
  }

  /**
   * The picture players send: the game's drawn cover, their score, and a dare.
   * 1200x630, the size chat apps and social sites show whole.
   */
  async drawCanvas(gameInfo, score) {
    const canvas = this.element.querySelector('#share-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    // A second call (new style, late screenshot) wins over one still waiting for its pictures
    const turn = this._drawTurn = (this._drawTurn || 0) + 1;

    const stack = '"Noto Sans Arabic", "Noto Sans JP", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    const display = (size) => `800 ${size}px "Plus Jakarta Sans", ${stack}`;
    const body = (size, weight = 600) => `${weight} ${size}px "Inter", ${stack}`;

    const isRtl = i18n.isRTL();
    const title = stripDangerousControlChars(gameInfo?.title || 'NexoraPlay');
    const numericScore = Number(score) || 0;
    const headline = numericScore > 0 ? i18n.formatNumber(numericScore) : i18n.t('share.score_zero_cta');
    const label = numericScore > 0 ? i18n.t('share.card_score') : '';
    let userProfile = {};
    try {
      userProfile = JSON.parse(localStorage.getItem('nexora_user_profile') || '{}') || {};
    } catch (_) {}
    const player = sanitizeNickname(userProfile.username, 24, '');
    // The rank they earned on the site, the same words their profile shows
    const rank = rankLabel(getRankForLevel(XPManager.getLevel()).title);
    const byline = [player, rank].filter(Boolean).join('  ·  ');
    const dare = i18n.t(numericScore > 0 ? 'share.card_dare' : 'common.play_now');

    // The fonts have to be there before a canvas can write with them
    if (typeof document !== 'undefined' && document.fonts) {
      try {
        if (typeof document.fonts.load === 'function') {
          await Promise.allSettled([
            document.fonts.load(display(48), `${title}${headline}${dare}NexoraPlay`),
            document.fonts.load(body(26), `${label}${byline}`)
          ]);
        }
      } catch (_) {}
    }
    const cover = await this._loadCover(gameInfo);
    if (turn !== this._drawTurn) return;

    const width = 1200;
    const height = 630;
    const theme = this._getActiveTheme();
    const flip = (x, w = 0) => (isRtl ? width - x - w : x);
    ctx.direction = isRtl ? 'rtl' : 'ltr';
    ctx.textAlign = isRtl ? 'right' : 'left';

    this._drawBackdrop(ctx, theme, cover, { width, height, flip });
    if (this.screenshotUrl) {
      await this._drawMoment(ctx, { width, height, isRtl, stillMine: () => turn === this._drawTurn });
      if (turn !== this._drawTurn) return;
    }

    const LEFT = 64;
    const ROOM = 540; // how wide a line may run before it meets the picture
    const write = (text, y) => ctx.fillText(text, flip(LEFT), y);
    const fitted = (text, font, size, least) => {
      let px = size;
      ctx.font = font(px);
      while (px > least && ctx.measureText(text).width > ROOM) { px -= 4; ctx.font = font(px); }
      return px;
    };

    this._drawBrand(ctx, flip(LEFT, 52), 52, display(34), { isRtl, flip, x: LEFT + 68 });

    ctx.fillStyle = '#ffffff';
    fitted(title, display, 56, 36);
    write(title, 228);

    if (label) {
      ctx.fillStyle = theme.accent;
      ctx.font = body(28, 700);
      write(label, 300);
      ctx.fillStyle = '#ffffff';
      fitted(headline, display, 132, 64);
      write(headline, 420);
    } else {
      ctx.fillStyle = theme.accent;
      fitted(headline, display, 64, 36);
      write(headline, 350);
    }

    if (byline) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
      fitted(byline, body, 28, 20);
      write(byline, label ? 474 : 410);
    }

    // The dare, on a button in the card's own color
    ctx.font = display(28);
    const pill = Math.min(ROOM, ctx.measureText(dare).width + 56);
    ctx.fillStyle = theme.accent;
    this._roundRect(ctx, flip(LEFT, pill), 512, pill, 62, 31);
    ctx.fill();
    ctx.fillStyle = '#0b0a14';
    ctx.textAlign = 'center';
    ctx.fillText(dare, flip(LEFT, pill) + pill / 2, 553);
    ctx.textAlign = isRtl ? 'right' : 'left';

    // Ready as a file before anyone presses Share, so the press itself never has to wait
    if (typeof canvas.toBlob === 'function') {
      canvas.toBlob((blob) => {
        if (!blob || turn !== this._drawTurn) return;
        try {
          this.preRenderedFile = new File([blob], `NexoraPlay-${this.gameId || 'game'}-score.png`, { type: 'image/png' });
        } catch (_) {}
      }, 'image/png');
    }
  }

  /** The game's cover art in its larger size, or null when it has none or it will not load. */
  async _loadCover(gameInfo) {
    const src = String(gameInfo?.thumbnail || '');
    if (!src.startsWith('/') || typeof Image === 'undefined') return null;
    if (this._cover && this._cover.src === src) return this._cover.img;
    const large = src.replace(/^(\/thumbs\/[a-z0-9-]+)\.webp$/, '$1-lg.webp');
    const load = (url) => new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = url;
    });
    const img = (await load(large)) || (large !== src ? await load(src) : null);
    this._cover = { src, img };
    return img;
  }

  _roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') { ctx.roundRect(x, y, w, h, r); return; }
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /** Style color on the side of the words, the cover art on the other, one melting into the other. */
  _drawBackdrop(ctx, theme, cover, { width, height, flip }) {
    const ground = ctx.createLinearGradient(0, 0, 0, height);
    ground.addColorStop(0, theme.bgTop);
    ground.addColorStop(1, theme.bgBottom);
    ctx.fillStyle = ground;
    ctx.fillRect(0, 0, width, height);

    const from = 460;
    const artW = width - from;
    if (cover) {
      const k = Math.max(artW / cover.width, height / cover.height);
      const sw = artW / k;
      const sh = height / k;
      ctx.drawImage(cover, (cover.width - sw) / 2, (cover.height - sh) / 2, sw, sh, flip(from, artW), 0, artW, height);
      const melt = ctx.createLinearGradient(flip(from), 0, flip(from + 330), 0);
      melt.addColorStop(0, theme.bgTop);
      melt.addColorStop(0.35, this._fade(theme.bgTop, 0.82));
      melt.addColorStop(1, this._fade(theme.bgTop, 0));
      ctx.fillStyle = melt;
      ctx.fillRect(flip(from, 330), 0, 330, height);
    }
    const glow = ctx.createRadialGradient(flip(120), height, 20, flip(120), height, 560);
    glow.addColorStop(0, theme.glow);
    glow.addColorStop(1, this._fade(theme.bgTop, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = theme.accent;
    ctx.fillRect(flip(0, 12), 0, 12, height);
  }

  /** '#0a1220' at some strength, for a gradient that ends in nothing without passing through grey. */
  _fade(hex, alpha) {
    const n = parseInt(String(hex).slice(1), 16) || 0;
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
  }

  /** The mark and the name, as in the site's header. */
  _drawBrand(ctx, x, size, font, { isRtl, flip, x: nameX }) {
    const top = 56;
    const k = size / 100;
    const tile = ctx.createLinearGradient(x, top, x + size, top + size);
    tile.addColorStop(0, '#3f7bff');
    tile.addColorStop(1, '#6a35ee');
    ctx.fillStyle = tile;
    this._roundRect(ctx, x, top, size, size, 24 * k);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 14 * k;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x + 29 * k, top + 74 * k);
    ctx.lineTo(x + 29 * k, top + 32 * k);
    ctx.lineTo(x + 70 * k, top + 74 * k);
    ctx.lineTo(x + 70 * k, top + 42 * k);
    ctx.stroke();
    ctx.fillStyle = '#ffc53d';
    ctx.beginPath();
    ctx.arc(x + 70 * k, top + 28 * k, 11.5 * k, 0, Math.PI * 2);
    ctx.fill();

    // "NexoraPlay" reads left to right in every language
    ctx.font = font;
    ctx.direction = 'ltr';
    ctx.textAlign = 'left';
    const first = ctx.measureText('Nexora').width;
    const all = first + ctx.measureText('Play').width;
    const start = flip(nameX, all);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('Nexora', start, top + 38);
    ctx.fillStyle = '#a99bff';
    ctx.fillText('Play', start + first, top + 38);
    ctx.direction = isRtl ? 'rtl' : 'ltr';
    ctx.textAlign = isRtl ? 'right' : 'left';
  }

  /** A 3D game can hand over a see-through or one-color frame: that is no photo worth showing. */
  _looksEmpty(shot) {
    try {
      const probe = document.createElement('canvas');
      probe.width = 24;
      probe.height = 24;
      const c = probe.getContext('2d', { willReadFrequently: true });
      c.drawImage(shot, 0, 0, 24, 24);
      const px = c.getImageData(0, 0, 24, 24).data;
      let clear = 0;
      let dark = 255;
      let light = 0;
      for (let i = 0; i < px.length; i += 4) {
        if (px[i + 3] < 200) { clear++; continue; }
        const l = px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11;
        dark = Math.min(dark, l);
        light = Math.max(light, l);
      }
      return clear > 58 || light - dark < 14;
    } catch (_) {
      return false;
    }
  }

  /** The moment the run ended, as a small photo leaning on the cover art. */
  async _drawMoment(ctx, { width, height, isRtl, stillMine }) {
    let shot = null;
    try {
      if (typeof createImageBitmap === 'function' && typeof fetch === 'function') {
        const res = await fetch(this.screenshotUrl);
        shot = await createImageBitmap(await res.blob());
      }
    } catch (_) {
      shot = null;
    }
    if (!shot && typeof Image !== 'undefined') {
      shot = await new Promise((resolve) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = this.screenshotUrl;
      });
    }
    if (!shot) return;
    try {
      if (stillMine() && shot.width > 0 && shot.height > 0 && !this._looksEmpty(shot)) {
        const k = Math.min(330 / shot.width, 250 / shot.height);
        const w = shot.width * k;
        const h = shot.height * k;
        const edge = 9;
        ctx.save();
        ctx.translate(isRtl ? 56 + edge + w / 2 : width - 56 - edge - w / 2, height - 52 - edge - h / 2);
        ctx.rotate(isRtl ? -0.05 : 0.05);
        ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
        ctx.shadowBlur = 30;
        ctx.shadowOffsetY = 10;
        ctx.fillStyle = '#ffffff';
        this._roundRect(ctx, -w / 2 - edge, -h / 2 - edge, w + edge * 2, h + edge * 2, 12);
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;
        ctx.drawImage(shot, -w / 2, -h / 2, w, h);
        ctx.restore();
      }
    } finally {
      if (typeof shot.close === 'function') {
        try { shot.close(); } catch (_) {}
      }
    }
  }

  destroy() {
    this.close();
    if (this.element && this.element.parentNode) {
      this.element.parentNode.removeChild(this.element);
    }
    this.element = null;
  }
}
