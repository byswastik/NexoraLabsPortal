import { showToast } from './Toast.js';

/**
 * Nexora Social Share Card Modal Component
 * Generates dynamic cyberpunk achievement cards with game canvas frame capture,
 * Web Share API (navigator.share) integration, and automatic PNG download fallback.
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
    this.element.setAttribute('role', 'dialog');
    this.element.setAttribute('aria-modal', 'true');
    this.element.setAttribute('aria-labelledby', 'share-modal-title');
    this.init();
  }

  static createChallengeUrl(gameId, score, challengerName, seed) {
    try {
      const origin = typeof window !== 'undefined' && window.location ? window.location.origin : 'https://nexoraplay.pages.dev';
      const numScore = Number(score);
      const safeScore = Number.isFinite(numScore) ? Math.min(999999999, Math.max(0, Math.floor(numScore))) : 0;
      // Use Array.from() to slice by Unicode code points so surrogate pairs (emojis) are never split
      const safeName = Array.from(String(challengerName || 'Arcade Rival')).slice(0, 24).join('');
      const safeSeed = Array.from(String(seed || `${gameId}-${new Date().toISOString().slice(0, 10)}`)).slice(0, 64).join('');
      const payload = {
        g: String(gameId || ''),
        s: safeScore,
        n: safeName,
        d: safeSeed
      };
      const bytes = new TextEncoder().encode(JSON.stringify(payload));
      let bin = '';
      for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
      const token = btoa(bin)
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');
      return `${origin}/game/${encodeURIComponent(gameId)}?challenge=${token}`;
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
      const token = params.get('challenge');
      if (!token || token.length > 512) return null;
      const b64 = token.replace(/-/g, '+').replace(/_/g, '/');
      const padded = b64 + '==='.slice((b64.length + 3) % 4);
      const rawBin = atob(padded);
      let decoded;
      try {
        // Support both legacy encodeURIComponent tokens and UTF-8 byte tokens
        decoded = JSON.parse(decodeURIComponent(rawBin));
      } catch (_) {
        const bytes = Uint8Array.from(rawBin, c => c.charCodeAt(0));
        decoded = JSON.parse(new TextDecoder().decode(bytes));
      }
      if (!decoded || typeof decoded !== 'object') return null;

      const gameId = String(decoded.g || '');
      if (expectedGameId && gameId && gameId !== expectedGameId) {
        return null;
      }
      const numScore = Number(decoded.s);
      const targetScore = Number.isFinite(numScore) ? Math.min(999999999, Math.max(0, Math.floor(numScore))) : 0;

      return {
        gameId,
        targetScore,
        challenger: Array.from(String(decoded.n || 'Arcade Rival')).slice(0, 24).join(''),
        seed: Array.from(String(decoded.d || '')).slice(0, 64).join('')
      };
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
          <canvas id="share-canvas" width="600" height="340"></canvas>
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

  getChallengeShareUrl() {
    const userProfile = JSON.parse(localStorage.getItem('nexora_user_profile') || '{}');
    const pName = userProfile.username || 'Arcade Master';
    return ShareCardModal.createChallengeUrl(this.gameId, this.score, pName);
  }

  bindEvents() {
    this.element.querySelector('.close-btn').addEventListener('click', () => this.close());
    this.element.addEventListener('click', (e) => {
      if (e.target === this.element) this.close();
    });

    // Primary action: Web Share API with automatic download fallback
    const webShareBtn = this.element.querySelector('#btn-web-share');
    if (webShareBtn) {
      webShareBtn.addEventListener('click', () => this.handleWebShare());
    }

    // Direct PNG download
    this.element.querySelector('#btn-download-png').addEventListener('click', () => {
      this.downloadPng();
    });

    // Copy seeded challenge link
    this.element.querySelector('#btn-copy-link').addEventListener('click', () => {
      const url = this.getChallengeShareUrl();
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
   * Triggers the Web Share API (navigator.share) with PNG file payload,
   * falling back automatically to PNG download if unsupported.
   */
  async handleWebShare() {
    const canvas = this.element.querySelector('#share-canvas');
    if (!canvas) return;

    const gameTitle = this.gameInfo?.title || 'Nexora Game';
    const scoreVal = (this.score || 0).toLocaleString();
    const shareUrl = this.getChallengeShareUrl();
    const shareTitle = `${gameTitle} - High Score: ${scoreVal}`;
    const shareText = `🏆 I scored ${scoreVal} in ${gameTitle} on NexoraPlay! Click my Challenge Link to beat my record:`;

    if (typeof navigator !== 'undefined' && navigator.share) {
      canvas.toBlob(async (blob) => {
        if (!blob) {
          this.downloadPng();
          return;
        }

        const fileName = `Nexora-${this.gameId || 'game'}-Achievement.png`;
        const file = new File([blob], fileName, { type: 'image/png' });

        try {
          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({
              title: shareTitle,
              text: shareText,
              url: shareUrl,
              files: [file]
            });
            showToast('Achievement Shared Successfully!');
          } else {
            await navigator.share({
              title: shareTitle,
              text: shareText,
              url: shareUrl
            });
            showToast('Achievement Link Shared!');
          }
        } catch (err) {
          if (err.name !== 'AbortError') {
            console.warn('Web Share API error, executing automatic PNG download fallback:', err);
            this.downloadPng();
          }
        }
      }, 'image/png');
    } else {
      // Automatic download fallback for browsers without Web Share API
      showToast('Web Share unavailable — downloading PNG card...');
      this.downloadPng();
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
   * Accepts an optional screenshot Data URL captured from the game iframe.
   * @param {Object} gameInfo - Game metadata
   * @param {number|string} score - Player score
   * @param {string} [rankBadge='Operative'] - User rank tier
   * @param {string|null} [screenshotUrl=null] - Frame capture from postMessage
   */
  open(gameInfo, score, rankBadge = 'Operative', screenshotUrl = null) {
    this.gameInfo = gameInfo || {};
    this.gameId = gameInfo?.id || '';
    this.score = score || 0;
    this.rankBadge = rankBadge;
    this.screenshotUrl = screenshotUrl;

    this.previousActiveElement = document.activeElement;
    this.element.classList.remove('hidden');

    const activeDrawer = document.getElementById('nexora-next-game-drawer');
    if (activeDrawer) activeDrawer.classList.remove('visible');

    this.drawCanvas(this.gameInfo, this.score, this.rankBadge);

    const closeBtn = this.element.querySelector('.close-btn');
    if (closeBtn) closeBtn.focus();

    if (this.trapFocusHandler) {
      document.removeEventListener('keydown', this.trapFocusHandler);
      this.trapFocusHandler = null;
    }

    this.trapFocusHandler = (e) => {
      if (this.element.classList.contains('hidden')) return;
      if (e.key === 'Tab') {
        const focusables = this.element.querySelectorAll('button:not([disabled]), [tabindex="0"]');
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        this.close();
      }
    };
    document.addEventListener('keydown', this.trapFocusHandler);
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
    if (this.trapFocusHandler) {
      document.removeEventListener('keydown', this.trapFocusHandler);
      this.trapFocusHandler = null;
    }
    this.element.classList.add('hidden');
    this.screenshotUrl = null;
    if (this.previousActiveElement && typeof this.previousActiveElement.focus === 'function') {
      try { this.previousActiveElement.focus(); } catch (_) {}
      this.previousActiveElement = null;
    }
  }

  drawCanvas(gameInfo, score, rankBadge) {
    const canvas = this.element.querySelector('#share-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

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
      ctx.fillStyle = 'rgba(0, 243, 255, 0.75)';
      ctx.font = 'bold 11px monospace';
      ctx.fillText('[ NEXORA OS // VERIFIED RECORD ]', 32, 42);

      // Game Title
      ctx.fillStyle = '#00f3ff';
      ctx.shadowBlur = 8;
      ctx.shadowColor = 'rgba(0, 243, 255, 0.5)';
      ctx.font = '800 26px "Outfit", sans-serif';
      const title = (gameInfo.title || 'Nexora Game').toUpperCase();
      ctx.fillText(title, 32, 75);

      // Category Badge
      if (gameInfo.category) {
        ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(255, 0, 122, 0.2)';
        ctx.fillRect(32, 88, 80, 18);
        ctx.strokeStyle = '#ff007a';
        ctx.lineWidth = 1;
        ctx.strokeRect(32, 88, 80, 18);
        ctx.fillStyle = '#ff007a';
        ctx.font = 'bold 9px monospace';
        ctx.fillText(gameInfo.category.toUpperCase(), 40, 101);
      }

      // High Score Banner
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#8e9bb0';
      ctx.font = 'bold 12px "Outfit", sans-serif';
      ctx.fillText('HIGH SCORE RECORD', 32, 136);

      // Formatted Numeric Score
      ctx.fillStyle = '#ffffff';
      ctx.shadowBlur = 12;
      ctx.shadowColor = '#00f3ff';
      ctx.font = '800 46px "Outfit", sans-serif';
      const formattedScore = (score || 0).toLocaleString();
      ctx.fillText(formattedScore, 32, 184);

      // Rank Badge
      ctx.shadowBlur = 6;
      ctx.shadowColor = '#ff007a';
      ctx.fillStyle = '#ff007a';
      ctx.font = 'bold 16px "Outfit", sans-serif';
      ctx.fillText(`⚡ Rank Tier: ${rankBadge || 'Operative'}`, 32, 224);

      // Operative Name
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#a0aec0';
      ctx.font = '14px "Outfit", sans-serif';
      const userProfile = JSON.parse(localStorage.getItem('nexora_user_profile') || '{}');
      const pName = userProfile.username || 'Arcade Master';
      ctx.fillText(`Player: ${pName}`, 32, 258);

      // Branding & Verified Stamp
      ctx.fillStyle = '#00f3ff';
      ctx.font = 'bold 13px "Outfit", sans-serif';
      ctx.fillText('NEXORA OS // INSTANT PLAY', 340, 305);

      ctx.fillStyle = '#718096';
      ctx.font = '11px monospace';
      ctx.fillText(new Date().toLocaleDateString(), 32, 305);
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