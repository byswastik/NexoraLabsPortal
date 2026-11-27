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
 * Generates dynamic cyberpunk achievement cards with game canvas frame capture,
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

  render() {
    this.element.innerHTML = `
      <div class="share-modal" style="width: min(94vw, 660px); box-sizing: border-box; padding: 20px; background: var(--surface-modal, rgba(13, 18, 30, 0.97)); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px);">
        <div class="share-header" style="margin-bottom: 14px;">
          <h2 id="share-modal-title" style="display: flex; align-items: center; gap: 8px; font-size: clamp(1rem, 3.6vw, 1.2rem);">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="var(--accent-cyan)" aria-hidden="true"><path d="M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92 1.61 0 2.92-1.31 2.92-2.92s-1.31-2.92-2.92-2.92z"/></svg>
            Share Score &amp; Challenge Link
          </h2>
          <button type="button" class="close-btn" aria-label="Close modal" style="min-width: 36px; min-height: 36px;">&times;</button>
        </div>
        <div class="share-canvas-container">
          <canvas id="share-canvas" width="600" height="340" role="img" aria-label="Generated social achievement card with player score and challenge details"></canvas>
        </div>
        <div class="share-actions" style="display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; margin-top: 16px;">
          <button type="button" id="btn-web-share" class="btn-cyber" style="flex: 1 1 auto; min-width: 130px; justify-content: center;">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true" style="margin-right: 6px;"><path d="M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92 1.61 0 2.92-1.31 2.92-2.92s-1.31-2.92-2.92-2.92z"/></svg>
            Share Card
          </button>
          <button type="button" id="btn-download-png" class="btn-cyber-outline" style="flex: 1 1 auto; min-width: 130px; justify-content: center;">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true" style="margin-right: 6px;"><path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/></svg>
            Download PNG
          </button>
          <button type="button" id="btn-copy-link" class="btn-cyber-outline" style="flex: 1 1 auto; min-width: 150px; justify-content: center;">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true" style="margin-right: 6px;"><path d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"/></svg>
            Challenge Friend
          </button>
        </div>
      </div>
    `;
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
      if (e.target === this.element) this.close();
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
        title: `Challenge: Beat my score in ${this.gameInfo?.title || 'NexoraPlay'}!`,
        text: `⚔️ I scored ${(this.score || 0).toLocaleString()} in ${this.gameInfo?.title || 'game'}! Beat my seeded run:`,
        url
      };
      if (typeof navigator !== 'undefined' && navigator.share &&
          (typeof navigator.canShare !== 'function' || navigator.canShare(linkPayload))) {
        try {
          await navigator.share(linkPayload);
          showToast('🎯 Challenge Sent!');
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
    const gameTitle = this.gameInfo?.title || 'Nexora Game';
    const scoreVal = (this.score || 0).toLocaleString();
    const shareUrl = this.cachedShareUrl || this.getSyncChallengeFallbackUrl();
    const shareTitle = `${gameTitle} - High Score: ${scoreVal}`;
    const shareText = `🏆 I scored ${scoreVal} in ${gameTitle} on NexoraPlay! Click my Challenge Link to beat my record:`;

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
            showToast('Achievement Card Shared!');
            return;
          }
          const filesOnlyPayload = {
            title: shareTitle,
            text: `${shareText} ${shareUrl}`,
            files: [this.preRenderedFile]
          };
          if (navigator.canShare(filesOnlyPayload)) {
            await navigator.share(filesOnlyPayload);
            showToast('Achievement Card Shared!');
            return;
          }
        }

        if (typeof navigator.canShare !== 'function' || navigator.canShare(fullPayload)) {
          await navigator.share(fullPayload);
          showToast('Achievement Link Shared!');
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
        showToast(hasChallengeToken ? '🎯 Challenge Link Copied! Send it to a friend to beat your score!' : '🔗 Game Link Copied!');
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
    link.download = `Nexora-${this.gameId || 'game'}-Score.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    showToast('Achievement Card Downloaded!');
  }

  fallbackCopyText(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.top = '0';
    ta.style.left = '0';
    ta.style.opacity = '0';
    ta.setAttribute('readonly', '');
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast('Link Copied to Clipboard!');
    } catch (_) {
      showToast('Could not copy link automatically.');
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

    this.element.classList.remove('hidden');

    const activeDrawer = document.getElementById('nexora-next-game-drawer');
    if (activeDrawer) activeDrawer.classList.remove('visible');

    this.drawCanvas(this.gameInfo, this.score, this.rankBadge);

    // Announce share modal open to screen readers
    announcer.announce(`Share modal opened for ${stripDangerousControlChars(gameInfo?.title || 'game')}. Score: ${this.score}.`, 'polite');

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
      this.drawCanvas(this.gameInfo, this.score, this.rankBadge);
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

  async drawCanvas(gameInfo, score, rankBadge) {
    const canvas = this.element.querySelector('#share-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    // 1. Universal Multi-Script Typography Pipeline (DEF-I18N-05, DEF-26-02)
    const FONT_TITLE = '800 26px "Outfit", "Noto Sans Arabic", "Noto Sans JP", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    const FONT_SCORE = '800 46px "Outfit", "Noto Sans Arabic", "Noto Sans JP", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    const FONT_BANNER = 'bold 12px "Outfit", "Noto Sans Arabic", "Noto Sans JP", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    const FONT_RANK = 'bold 16px "Outfit", "Noto Sans Arabic", "Noto Sans JP", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    const FONT_BODY = '14px "Outfit", "Noto Sans Arabic", "Noto Sans JP", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    const FONT_BRAND = 'bold 13px "Outfit", "Noto Sans Arabic", "Noto Sans JP", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    const FONT_MONO = 'bold 11px ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace';

    // 2. Asynchronous Font Loading Barrier Synchronization (DEF-I18N-08)
    if (typeof document !== 'undefined' && document.fonts) {
      try {
        if (document.fonts.ready) {
          await document.fonts.ready;
        }
        if (typeof document.fonts.load === 'function') {
          await Promise.allSettled([
            document.fonts.load(FONT_TITLE),
            document.fonts.load(FONT_SCORE),
            document.fonts.load(FONT_BODY)
          ]);
        }
      } catch (_) {}
    }

    const isRtl = typeof i18n !== 'undefined' ? i18n.isRTL() : false;
    const width = 600;
    const height = 340;

    // Configure Context BiDi Alignment (DEF-I18N-05)
    ctx.direction = isRtl ? 'rtl' : 'ltr';
    ctx.textAlign = isRtl ? 'right' : 'left';

    const renderText = (text, ltrX, y) => {
      const renderX = isRtl ? (width - ltrX) : ltrX;
      ctx.fillText(text, renderX, y);
    };

    const renderCardContent = () => {
      // Crisp studio hairline card frame
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.shadowBlur = 0;
      ctx.strokeRect(14, 14, 572, 312);

      // Header Tag
      ctx.fillStyle = this.isVerifiedScore ? '#38bdf8' : '#fbbf24';
      ctx.font = FONT_MONO;
      const rawStamp = this.isVerifiedScore
        ? (typeof i18n !== 'undefined' ? i18n.t('share.verified_record') : 'NEXORAPLAY • VERIFIED CHALLENGE')
        : (typeof i18n !== 'undefined' ? i18n.t('share.local_run') : 'NEXORAPLAY • ARCADE RECORD');
      const stampText = String(rawStamp).replace(/^\[\s*NEXORA(?:\s+(?:ARCADE|OS))?\s*\/\/\s*/i, 'NEXORAPLAY • ').replace(/\s*\]$/, '');
      renderText(stampText, 32, 44);

      // Game Title
      ctx.fillStyle = '#f8fafc';
      ctx.font = FONT_TITLE;
      const title = stripDangerousControlChars(gameInfo.title || 'Nexora Game').toUpperCase();
      renderText(title, 32, 78);

      // Category Badge
      if (gameInfo.category) {
        const catBadgeX = isRtl ? (width - 32 - 84) : 32;
        ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
        ctx.fillRect(catBadgeX, 90, 84, 20);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
        ctx.lineWidth = 1;
        ctx.strokeRect(catBadgeX, 90, 84, 20);
        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 10px sans-serif';
        const prevAlign = ctx.textAlign;
        ctx.textAlign = 'center';
        ctx.fillText(stripDangerousControlChars(gameInfo.category).toUpperCase(), catBadgeX + 42, 104);
        ctx.textAlign = prevAlign;
      }

      // High Score Banner
      ctx.fillStyle = '#94a3b8';
      ctx.font = FONT_BANNER;
      const bannerText = typeof i18n !== 'undefined' ? i18n.t('share.high_score_record') : 'HIGH SCORE RECORD';
      renderText(bannerText, 32, 140);

      // Formatted Numeric Score
      ctx.fillStyle = '#ffffff';
      ctx.font = FONT_SCORE;
      const formattedScore = typeof i18n !== 'undefined' ? i18n.formatNumber(score || 0) : (score || 0).toLocaleString();
      renderText(formattedScore, 32, 188);

      // Rank Badge
      ctx.fillStyle = '#fbbf24';
      ctx.font = FONT_RANK;
      const rawRankLabel = typeof i18n !== 'undefined' ? i18n.t('share.rank_tier') : 'Player Rank';
      const rankLabel = rawRankLabel === 'Rank Tier' ? 'Player Rank' : rawRankLabel;
      const safeRank = sanitizeNickname(rankBadge === 'Operative' ? 'Contender' : rankBadge, 24, 'Contender');
      renderText(`${rankLabel}: ${safeRank}`, 32, 228);

      // Player Name
      ctx.fillStyle = '#cbd5e1';
      ctx.font = FONT_BODY;
      let userProfile = {};
      try {
        userProfile = JSON.parse(localStorage.getItem('nexora_user_profile') || '{}');
      } catch (_) {}
      const pName = sanitizeNickname(userProfile.username, 24, 'Arcade Master');
      const playerLabel = typeof i18n !== 'undefined' ? i18n.t('share.player') : 'Player';
      renderText(`${playerLabel}: ${pName}`, 32, 260);

      // Platform Footer Stamp
      ctx.fillStyle = '#38bdf8';
      ctx.font = FONT_BRAND;
      renderText('NEXORAPLAY • FREE INSTANT GAMES', 320, 304);

      ctx.fillStyle = '#64748b';
      ctx.font = FONT_MONO;
      const dateText = typeof i18n !== 'undefined' ? i18n.formatDate(new Date()) : new Date().toLocaleDateString();
      renderText(dateText, 32, 304);

      // Pre-encode canvas to Blob and File for instant zero-gesture-loss Web Share
      if (typeof canvas.toBlob === 'function') {
        canvas.toBlob((blob) => {
          if (blob) {
            try {
              this.preRenderedFile = new File([blob], `Nexora-${this.gameId || 'game'}-Achievement.png`, { type: 'image/png' });
            } catch (_) {}
          }
        }, 'image/png');
      }
    };

    const drawVignetteAndContent = () => {
      // Apply dark cyber vignette overlay for pristine text readability
      const grad = ctx.createLinearGradient(0, 0, 600, 340);
      grad.addColorStop(0, 'rgba(7, 9, 14, 0.92)');
      grad.addColorStop(0.45, 'rgba(7, 9, 14, 0.78)');
      grad.addColorStop(1, 'rgba(7, 9, 14, 0.94)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 600, 340);

      renderCardContent();
    };

    if (this.screenshotUrl) {
      // Composite actual game iframe frame capture with off-thread createImageBitmap decoding
      let drawn = false;
      if (typeof createImageBitmap === 'function' && typeof fetch === 'function') {
        let bitmap = null;
        try {
          const res = await fetch(this.screenshotUrl);
          const blob = await res.blob();
          bitmap = await createImageBitmap(blob);
          ctx.drawImage(bitmap, 0, 0, 600, 340);
          drawn = true;
          drawVignetteAndContent();
        } catch (_) {
          // Fallback to HTMLImageElement + decode() below
        } finally {
          if (bitmap && typeof bitmap.close === 'function') {
            try { bitmap.close(); } catch (_) {}
          }
        }
      }

      if (!drawn) {
        try {
          const img = new Image();
          img.decoding = 'async';
          await new Promise((resolve, reject) => {
            img.onload = () => resolve();
            img.onerror = (e) => reject(e || new Error('Screenshot load failed'));
            img.src = this.screenshotUrl;
          });
          if (typeof img.decode === 'function') {
            try { await img.decode(); } catch (_) {}
          }
          ctx.drawImage(img, 0, 0, 600, 340);
          drawn = true;
          drawVignetteAndContent();
        } catch (_) {
          // Fallback to procedural background if image fails
          this.drawProceduralBackground(ctx);
          renderCardContent();
        }
      }
    } else {
      // Draw procedural cyberpunk grid background
      this.drawProceduralBackground(ctx);
      renderCardContent();
    }
  }

  drawProceduralBackground(ctx) {
    // Background obsidian gradient
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 340);
    bgGrad.addColorStop(0, '#06080e');
    bgGrad.addColorStop(1, '#0c1018');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 600, 340);

    // Cyan circuit grid pattern
    ctx.strokeStyle = 'rgba(0, 243, 255, 0.08)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 600; i += 24) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 340); ctx.stroke();
    }
    for (let i = 0; i < 340; i += 24) {
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(600, i); ctx.stroke();
    }

    // Ambient radial glow in upper-right
    const radial = ctx.createRadialGradient(500, 60, 10, 500, 60, 200);
    radial.addColorStop(0, 'rgba(0, 243, 255, 0.15)');
    radial.addColorStop(0.5, 'rgba(255, 0, 122, 0.08)');
    radial.addColorStop(1, 'transparent');
    ctx.fillStyle = radial;
    ctx.fillRect(0, 0, 600, 340);
  }

  destroy() {
    this.close();
    if (this.element && this.element.parentNode) {
      this.element.parentNode.removeChild(this.element);
    }
    this.element = null;
  }
}
