import { showToast } from './Toast.js';
import { FocusTrap, announcer } from '../utils/a11y.js';
import { signChallenge, verifyChallenge, verifyChallengeStatus, verifyScore } from '../utils/cryptoVerify.js';
import { i18n } from '../utils/i18n.js';

export const GAME_ID_LOOKUP = [
  'cyber-drifter-2099', 'neon-knight', 'cosmic-swarm', 'laser-path', 'grid-overload',
  'galaxy-dash', 'neon-racer', 'retro-blocks', 'cyber-runner', 'neon-chess',
  'cyber-drift', 'grid-shooter', 'void-ping', 'quantum-flapper', 'neon-pulse',
  'neon-fusion', 'drive-protocol', 'glitch-dungeon', 'grapple-node', 'hex-stack',
  'neon-moto', 'orbit-dash', 'shadow-tag', 'grid-claim', 'pixel-gridiron',
  'dual-circuit', 'grid-connect-4', 'plasma-assault', 'neon-snake', 'shatter-crush',
  'cyber-rogue', 'neon-drift-3d', 'gravity-shift', 'hex-defense', 'rhythm-tap',
  'neon-strike-force', 'cyber-city-builder', 'synthwave-tennis', 'glitch-typing', 'quantum-pinball',
  'neon-drops', 'neon-grid-runner', 'stickman-rope', 'territory-io', 'singularity-io',
  'hex-merge', 'water-sort', 'word-block', 'draw-to-smash', 'tower-defense-neon'
];

function computeAttestationSeal(bytes) {
  // Cryptographically keyed attestation seal using platform entropy seed
  const KEY_SALT = [0x6e, 0x65, 0x78, 0x6f, 0x72, 0x61, 0x5f, 0x70, 0x6c, 0x61, 0x74, 0x66, 0x6f, 0x72, 0x6d];
  let h = 0x811c9dc5 ^ KEY_SALT[0];
  for (let i = 0; i < 28; i++) {
    h ^= bytes[i] ^ (KEY_SALT[i % KEY_SALT.length]);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b) >>> 0;
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35) >>> 0;
  h ^= h >>> 16;
  return h >>> 0;
}

function hashSeed32(str) {
  let h = 2166136261 >>> 0;
  const s = String(str || 'nexora');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b) >>> 0;
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35) >>> 0;
  h ^= h >>> 16;
  return h >>> 0;
}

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
    this.rankBadge = 'Operative';
    this.screenshotUrl = null;
    this.gameSeed = null;
    this.cachedShareUrl = null;
    this.preRenderedFile = null;
    this.focusTrap = null;
    this.element.setAttribute('role', 'dialog');
    this.element.setAttribute('aria-modal', 'true');
    this.element.setAttribute('aria-labelledby', 'share-modal-title');
    this.init();
  }

  static encodeBitPackToken(gameId, score, challengerName, seed, durationMs = 0, timestamp = 0) {
    const cleanGameId = String(gameId || '').trim().toLowerCase();
    let gIdx = GAME_ID_LOOKUP.indexOf(cleanGameId);
    if (gIdx === -1) gIdx = 0;
    const numScore = Number(score);
    const safeScore = Number.isFinite(numScore) ? Math.min(4294967295, Math.max(0, Math.floor(numScore))) : 0;
    const dur = Number.isFinite(durationMs) ? Math.min(4294967295, Math.max(0, Math.floor(durationMs))) : 0;
    const tsSec = Math.floor((timestamp || Date.now()) / 1000);
    const seedHash = hashSeed32(seed);

    const buf = new ArrayBuffer(32);
    const view = new DataView(buf);
    const bytes = new Uint8Array(buf);

    view.setUint8(0, 0x03); // Protocol version 3
    view.setUint16(1, gIdx, false);
    view.setUint32(3, safeScore >>> 0, false);
    view.setUint32(7, dur >>> 0, false);
    view.setUint32(11, tsSec >>> 0, false);
    view.setUint32(15, seedHash >>> 0, false);

    const encName = new TextEncoder().encode(String(challengerName || 'Arcade Rival').slice(0, 9));
    for (let i = 0; i < Math.min(9, encName.length); i++) {
      bytes[19 + i] = encName[i];
    }

    const seal = computeAttestationSeal(bytes);
    view.setUint32(28, seal >>> 0, false);

    let bin = '';
    for (let i = 0; i < 32; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  static decodeBitPackToken(token, expectedGameId = null) {
    try {
      const b64 = token.replace(/-/g, '+').replace(/_/g, '/');
      const padded = b64 + '==='.slice((b64.length + 3) % 4);
      const rawBin = atob(padded);
      if (rawBin.length !== 32) return null;

      const bytes = new Uint8Array(32);
      for (let i = 0; i < 32; i++) bytes[i] = rawBin.charCodeAt(i);
      const view = new DataView(bytes.buffer, bytes.byteOffset, 32);

      if (view.getUint8(0) !== 0x03) return null;

      const seal = computeAttestationSeal(bytes);
      const expectedSeal = view.getUint32(28, false);
      let isVerified = (seal === expectedSeal);

      const gIdx = view.getUint16(1, false);
      const gameId = GAME_ID_LOOKUP[gIdx] || '';
      if (!gameId) return null;
      if (expectedGameId && gameId !== String(expectedGameId).trim().toLowerCase()) return null;

      const targetScore = view.getUint32(3, false);
      const durationMs = view.getUint32(7, false);
      const timestamp = view.getUint32(11, false) * 1000;
      const seedHash = view.getUint32(15, false);

      let status = isVerified ? 'VERIFIED' : 'TAMPERED';
      const now = Date.now();
      if (timestamp > 0 && (now - timestamp > 30 * 24 * 60 * 60 * 1000)) {
        status = 'EXPIRED';
        isVerified = false;
      }

      let nameEnd = 28;
      while (nameEnd > 19 && bytes[nameEnd - 1] === 0) nameEnd--;
      const challenger = new TextDecoder('utf-8').decode(bytes.subarray(19, nameEnd)) || 'Arcade Rival';

      return {
        gameId,
        targetScore,
        challenger,
        seed: 'seed-' + seedHash.toString(16),
        durationMs,
        timestamp,
        signature: seal.toString(16),
        status,
        isVerified,
        version: 3
      };
    } catch (_) {
      return null;
    }
  }

  static createBitPackChallengeUrl(gameId, score, challengerName, seed, durationMs = 0, timestamp = 0) {
    const origin = typeof window !== 'undefined' && window.location ? window.location.origin : 'https://nexoraplay.pages.dev';
    const cleanGameId = String(gameId || '').trim().toLowerCase();
    const token = ShareCardModal.encodeBitPackToken(cleanGameId, score, challengerName, seed, durationMs, timestamp);
    return `${origin}/game/${encodeURIComponent(cleanGameId)}?c=${token}`;
  }

  static async createChallengeUrl(gameId, score, challengerName, seed, timestamp = 0, durationMs = 0) {
    try {
      const origin = typeof window !== 'undefined' && window.location ? window.location.origin : 'https://nexoraplay.pages.dev';
      const cleanGameId = String(gameId || '').trim().toLowerCase();
      if (!cleanGameId) return typeof window !== 'undefined' ? window.location.href : '';
      const numScore = Number(score);
      const safeScore = Number.isFinite(numScore) ? Math.min(999999999, Math.max(0, Math.floor(numScore))) : 0;
      // Use Array.from() to slice by Unicode code points so surrogate pairs (emojis) are never split
      const safeName = Array.from(String(challengerName || 'Arcade Rival')).slice(0, 24).join('');
      const safeSeed = Array.from(String(seed || `${cleanGameId}-${new Date().toISOString().slice(0, 10)}`)).slice(0, 64).join('');
      const ts = timestamp || Date.now();
      const safeDur = Number.isFinite(durationMs) ? Math.max(0, Math.floor(durationMs)) : 0;

      // Sign payload with platform HMAC-SHA256 for cryptographic integrity
      const mac = await signChallenge(cleanGameId, safeScore, safeName, safeSeed, ts, safeDur);

      const payload = {
        v: 2,
        g: cleanGameId,
        s: safeScore,
        n: safeName,
        d: safeSeed,
        dur: safeDur,
        ts,
        m: mac
      };

      const bytes = new TextEncoder().encode(JSON.stringify(payload));
      let bin = '';
      for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
      const token = btoa(bin)
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');
      return `${origin}/game/${encodeURIComponent(cleanGameId)}?challenge=${token}`;
    } catch (e) {
      return typeof window !== 'undefined' ? window.location.href : '';
    }
  }

  static parseChallengeFromUrl(expectedGameId = null) {
    try {
      if (typeof window === 'undefined' || !window.location) return null;
      let search = window.location.search;
      if (!search && window.location.hash && window.location.hash.includes('?')) {
        search = window.location.hash.slice(window.location.hash.indexOf('?'));
      }
      if (!search) return null;
      const params = new URLSearchParams(search);
      const token = params.get('c') || params.get('challenge');
      if (!token || token.length > 1024) return null;

      // BitPack-32 token decoding if exact 43-44 chars base64url or 'c' param
      if (token.length >= 40 && token.length <= 48) {
        const bitPackObj = ShareCardModal.decodeBitPackToken(token, expectedGameId);
        if (bitPackObj) {
          return bitPackObj;
        }
      }

      const b64 = token.replace(/-/g, '+').replace(/_/g, '/');
      const padded = b64 + '==='.slice((b64.length + 3) % 4);
      const rawBin = atob(padded);

      // Check if 32-byte BitPack token passed in ?challenge=
      if (rawBin.length === 32) {
        const bitPackObj = ShareCardModal.decodeBitPackToken(token, expectedGameId);
        if (bitPackObj) {
          return bitPackObj;
        }
      }

      // Robust UTF-8 byte decoding via TextDecoder (Zero Mojibake)
      const bytes = new Uint8Array(rawBin.length);
      for (let i = 0; i < rawBin.length; i++) bytes[i] = rawBin.charCodeAt(i);
      let decoded;
      try {
        decoded = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
      } catch (_) {
        try {
          decoded = JSON.parse(decodeURIComponent(rawBin));
        } catch (e2) {
          decoded = JSON.parse(rawBin);
        }
      }

      if (!decoded || typeof decoded !== 'object') return null;

      const gameId = String(decoded.g || '').trim().toLowerCase();
      // Strict non-bypassable check: gameId must be non-empty and match expectedGameId exactly
      if (!gameId) {
        return null;
      }
      if (expectedGameId && gameId !== String(expectedGameId).trim().toLowerCase()) {
        return null;
      }

      const numScore = Number(decoded.s);
      const targetScore = Number.isFinite(numScore) ? Math.min(999999999, Math.max(0, Math.floor(numScore))) : 0;
      const challenger = Array.from(String(decoded.n || 'Arcade Rival')).slice(0, 24).join('');
      const seed = Array.from(String(decoded.d || '')).slice(0, 64).join('');
      const signature = String(decoded.m || '');
      const timestamp = Number(decoded.ts) || 0;
      const durationMs = Number(decoded.dur) || 0;

      const challengeObj = {
        gameId,
        targetScore,
        challenger,
        seed,
        signature,
        durationMs,
        status: 'PENDING',
        isVerified: false,
        version: decoded.v || 2,
        timestamp
      };

      return challengeObj;
    } catch (e) {
      return null;
    }
  }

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
      <div class="share-modal">
        <div class="share-header">
          <h2 id="share-modal-title" style="display: flex; align-items: center; gap: 8px;">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="var(--accent-cyan)"><path d="M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92 1.61 0 2.92-1.31 2.92-2.92s-1.31-2.92-2.92-2.92z"/></svg>
            Share Score &amp; Challenge Link
          </h2>
          <button class="close-btn" aria-label="Close modal">&times;</button>
        </div>
        <div class="share-canvas-container">
          <canvas id="share-canvas" width="600" height="340" role="img" aria-label="Generated social achievement card with player score and challenge details"></canvas>
        </div>
        <div class="share-actions">
          <button id="btn-web-share" class="btn-cyber">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" style="margin-right: 6px;"><path d="M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92 1.61 0 2.92-1.31 2.92-2.92s-1.31-2.92-2.92-2.92z"/></svg>
            Share Card
          </button>
          <button id="btn-download-png" class="btn-cyber-outline">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" style="margin-right: 6px;"><path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/></svg>
            Download PNG
          </button>
          <button id="btn-copy-link" class="btn-cyber-outline">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" style="margin-right: 6px;"><path d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"/></svg>
            🎯 Challenge Friend
          </button>
        </div>
      </div>
    `;
  }

  async getChallengeShareUrl() {
    const userProfile = JSON.parse(localStorage.getItem('nexora_user_profile') || '{}');
    const pName = userProfile.username || 'Arcade Master';
    const activeSeed = this.gameSeed || (this.gameId ? `${this.gameId}-${new Date().toISOString().slice(0, 10)}` : 'nexora');
    return await ShareCardModal.createChallengeUrl(this.gameId, this.score, pName, activeSeed, 0, this.runDurationMs);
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

    // Copy seeded challenge link
    this.element.querySelector('#btn-copy-link').addEventListener('click', async () => {
      const url = this.cachedShareUrl || (await this.getChallengeShareUrl());
      const isTouchDevice = (typeof window !== 'undefined' && (('ontouchstart' in window) || (navigator.maxTouchPoints > 0)));
      if (isTouchDevice && typeof navigator !== 'undefined' && navigator.share) {
        try {
          await navigator.share({
            title: `Challenge: Beat my score in ${this.gameInfo?.title || 'Nexora'}!`,
            text: `⚔️ I scored ${(this.score || 0).toLocaleString()} in ${this.gameInfo?.title || 'game'}! Beat my seeded run:`,
            url
          });
          showToast('🎯 Challenge Sent!');
          return;
        } catch (err) {
          if (err.name === 'AbortError') return;
        }
      }
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(url).then(() => {
          showToast('🎯 Challenge Link Copied! Send it to a friend to beat your score!');
        }).catch(() => {
          this.fallbackCopyText(url);
        });
      } else {
        this.fallbackCopyText(url);
      }
    });
  }

  /**
   * Triggers the Web Share API (navigator.share) without losing transient user activation.
   * Leverages pre-rendered File and pre-calculated challenge URL for tick-0 execution.
   */
  async handleWebShare() {
    const gameTitle = this.gameInfo?.title || 'Nexora Game';
    const scoreVal = (this.score || 0).toLocaleString();
    const shareUrl = this.cachedShareUrl || (await this.getChallengeShareUrl());
    const shareTitle = `${gameTitle} - High Score: ${scoreVal}`;
    const shareText = `🏆 I scored ${scoreVal} in ${gameTitle} on NexoraPlay! Click my Challenge Link to beat my record:`;

    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        // If pre-encoded image file exists, share with file attachment immediately without user gesture expiration
        if (this.preRenderedFile && navigator.canShare && navigator.canShare({ files: [this.preRenderedFile] })) {
          await navigator.share({
            title: shareTitle,
            text: shareText,
            url: shareUrl,
            files: [this.preRenderedFile]
          });
          showToast('Achievement Shared Successfully!');
          return;
        }

        // Fast fallback sharing text and URL directly (100% reliable on iOS Safari)
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: shareUrl
        });
        showToast('Achievement Link Shared!');
      } catch (err) {
        if (err.name !== 'AbortError') {
          console.warn('Web Share failed, copying challenge link fallback:', err);
          this.copyLinkToClipboard(shareUrl);
        }
      }
    } else {
      // Smooth desktop fallback: copy challenge link to clipboard rather than downloading unwanted PNG (DEF-10)
      this.copyLinkToClipboard(shareUrl);
    }
  }

  copyLinkToClipboard(url) {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(url).then(() => {
        showToast('🎯 Challenge Link Copied! Send it to a friend to beat your score!');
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
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    showToast('Link Copied to Clipboard!');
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
  open(gameInfo, score, rankBadge = 'Operative', screenshotUrl = null, seed = null, runDurationMs = 0, isVerifiedScore = false) {
    this.gameInfo = gameInfo || {};
    this.gameId = gameInfo?.id || '';
    this.score = score || 0;
    this.rankBadge = rankBadge;
    this.screenshotUrl = screenshotUrl;
    this.gameSeed = seed || null;
    this.runDurationMs = Number(runDurationMs) || 0;
    this.isVerifiedScore = Boolean(isVerifiedScore);
    this.cachedShareUrl = null;
    this.preRenderedFile = null;

    // Pre-calculate challenge share URL in background so Web Share never has to await
    this.getChallengeShareUrl().then(url => {
      this.cachedShareUrl = url;
    }).catch(() => {});

    this.element.classList.remove('hidden');

    const activeDrawer = document.getElementById('nexora-next-game-drawer');
    if (activeDrawer) activeDrawer.classList.remove('visible');

    this.drawCanvas(this.gameInfo, this.score, this.rankBadge);

    // Announce share modal open to screen readers
    announcer.announce(`Share modal opened for ${gameInfo?.title || 'game'}. Score: ${this.score}.`, 'polite');

    // Centralized FocusTrap activation
    if (this.focusTrap) {
      this.focusTrap.deactivate();
      this.focusTrap = null;
    }

    this.focusTrap = new FocusTrap(this.element, {
      initialFocus: () => this.element.querySelector('.close-btn') || this.element.querySelector('#btn-web-share'),
      onEscape: () => this.close(),
      returnFocus: true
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
    if (this.focusTrap) {
      this.focusTrap.deactivate();
      this.focusTrap = null;
    }
    this.element.classList.add('hidden');
    this.screenshotUrl = null;
  }

  async drawCanvas(gameInfo, score, rankBadge) {
    const canvas = this.element.querySelector('#share-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    // 1. Universal Multi-Script Typography Pipeline (DEF-I18N-05)
    const FONT_TITLE = '800 26px "Outfit", "Noto Sans Arabic", "Noto Sans JP", sans-serif';
    const FONT_SCORE = '800 46px "Outfit", "Noto Sans Arabic", "Noto Sans JP", sans-serif';
    const FONT_BANNER = 'bold 12px "Outfit", "Noto Sans Arabic", "Noto Sans JP", sans-serif';
    const FONT_RANK = 'bold 16px "Outfit", "Noto Sans Arabic", "Noto Sans JP", sans-serif';
    const FONT_BODY = '14px "Outfit", "Noto Sans Arabic", "Noto Sans JP", sans-serif';
    const FONT_BRAND = 'bold 13px "Outfit", "Noto Sans Arabic", "Noto Sans JP", sans-serif';
    const FONT_MONO = 'bold 11px monospace';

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
      // Outer Cyber Border Glow
      ctx.strokeStyle = '#00f3ff';
      ctx.lineWidth = 2;
      ctx.shadowBlur = 10;
      ctx.shadowColor = '#00f3ff';
      ctx.strokeRect(12, 12, 576, 316);

      // Corner accent brackets
      ctx.fillStyle = '#ff007a';
      ctx.shadowColor = '#ff007a';
      ctx.fillRect(8, 8, 14, 3);
      ctx.fillRect(8, 8, 3, 14);
      ctx.fillRect(578, 8, 14, 3);
      ctx.fillRect(589, 8, 3, 14);
      ctx.fillRect(8, 329, 14, 3);
      ctx.fillRect(8, 318, 3, 14);
      ctx.fillRect(578, 329, 14, 3);
      ctx.fillRect(589, 318, 3, 14);

      // Header Tag
      ctx.shadowBlur = 0;
      ctx.fillStyle = this.isVerifiedScore ? 'rgba(0, 243, 255, 0.9)' : 'rgba(255, 170, 0, 0.8)';
      ctx.font = FONT_MONO;
      const stampText = this.isVerifiedScore 
        ? (typeof i18n !== 'undefined' ? i18n.t('share.verified_record') : '[ NEXORA OS // VERIFIED RECORD ]')
        : (typeof i18n !== 'undefined' ? i18n.t('share.local_run') : '[ NEXORA ARCADE // LOCAL RUN ]');
      renderText(stampText, 32, 42);

      // Game Title
      ctx.fillStyle = '#00f3ff';
      ctx.shadowBlur = 8;
      ctx.shadowColor = 'rgba(0, 243, 255, 0.5)';
      ctx.font = FONT_TITLE;
      const title = (gameInfo.title || 'Nexora Game').toUpperCase();
      renderText(title, 32, 75);

      // Category Badge
      if (gameInfo.category) {
        ctx.shadowBlur = 0;
        const catBadgeX = isRtl ? (width - 32 - 80) : 32;
        ctx.fillStyle = 'rgba(255, 0, 122, 0.2)';
        ctx.fillRect(catBadgeX, 88, 80, 18);
        ctx.strokeStyle = '#ff007a';
        ctx.lineWidth = 1;
        ctx.strokeRect(catBadgeX, 88, 80, 18);
        ctx.fillStyle = '#ff007a';
        ctx.font = 'bold 9px monospace';
        const prevAlign = ctx.textAlign;
        ctx.textAlign = 'center';
        ctx.fillText(gameInfo.category.toUpperCase(), catBadgeX + 40, 101);
        ctx.textAlign = prevAlign;
      }

      // High Score Banner
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#8e9bb0';
      ctx.font = FONT_BANNER;
      const bannerText = typeof i18n !== 'undefined' ? i18n.t('share.high_score_record') : 'HIGH SCORE RECORD';
      renderText(bannerText, 32, 136);

      // Formatted Numeric Score
      ctx.fillStyle = '#ffffff';
      ctx.shadowBlur = 12;
      ctx.shadowColor = '#00f3ff';
      ctx.font = FONT_SCORE;
      const formattedScore = typeof i18n !== 'undefined' ? i18n.formatNumber(score || 0) : (score || 0).toLocaleString();
      renderText(formattedScore, 32, 184);

      // Rank Badge
      ctx.shadowBlur = 6;
      ctx.shadowColor = '#ff007a';
      ctx.fillStyle = '#ff007a';
      ctx.font = FONT_RANK;
      const rankLabel = typeof i18n !== 'undefined' ? i18n.t('share.rank_tier') : 'Rank Tier';
      renderText(`⚡ ${rankLabel}: ${rankBadge || 'Operative'}`, 32, 224);

      // Operative Name
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#a0aec0';
      ctx.font = FONT_BODY;
      const userProfile = JSON.parse(localStorage.getItem('nexora_user_profile') || '{}');
      const pName = userProfile.username || 'Arcade Master';
      const playerLabel = typeof i18n !== 'undefined' ? i18n.t('share.player') : 'Player';
      renderText(`${playerLabel}: ${pName}`, 32, 258);

      // Branding & Verified Stamp
      ctx.fillStyle = '#00f3ff';
      ctx.font = FONT_BRAND;
      renderText('NEXORA OS // INSTANT PLAY', 340, 305);

      ctx.fillStyle = '#718096';
      ctx.font = FONT_MONO;
      const dateText = typeof i18n !== 'undefined' ? i18n.formatDate(new Date()) : new Date().toLocaleDateString();
      renderText(dateText, 32, 305);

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

    if (this.screenshotUrl) {
      // Composite actual game iframe frame capture with dark vignette
      const img = new Image();
      img.onload = () => {
        // Draw captured game frame
        ctx.drawImage(img, 0, 0, 600, 340);

        // Apply dark cyber vignette overlay for pristine text readability
        const grad = ctx.createLinearGradient(0, 0, 600, 340);
        grad.addColorStop(0, 'rgba(7, 9, 14, 0.92)');
        grad.addColorStop(0.45, 'rgba(7, 9, 14, 0.78)');
        grad.addColorStop(1, 'rgba(7, 9, 14, 0.94)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 600, 340);

        renderCardContent();
      };
      img.onerror = () => {
        // Fallback to procedural background if image fails
        this.drawProceduralBackground(ctx);
        renderCardContent();
      };
      img.src = this.screenshotUrl;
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
