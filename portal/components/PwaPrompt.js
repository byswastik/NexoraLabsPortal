/**
 * Custom PWA Installation Prompt (P2-22)
 * Shows an install prompt only after the user's 3rd session,
 * never during active gameplay, with full keyboard accessibility.
 */

let deferredPrompt = null;

export function initPwaPrompt() {
  // Track unique browser sessions using sessionStorage guard
  try {
    if (typeof window !== 'undefined' && typeof sessionStorage !== 'undefined') {
      if (!sessionStorage.getItem('nexora_session_tracked')) {
        sessionStorage.setItem('nexora_session_tracked', '1');
        const currentSessions = parseInt(localStorage.getItem('nexora_session_count') || '0', 10);
        localStorage.setItem('nexora_session_count', String(currentSessions + 1));
      }
    }
  } catch (_) {}

  window.addEventListener('beforeinstallprompt', (e) => {
    // Prevent the mini-infobar from appearing on mobile
    e.preventDefault();
    deferredPrompt = e;

    // Show custom prompt only after the 3rd session and not mid-gameplay (P2-22)
    const sessionCount = parseInt(localStorage.getItem('nexora_session_count') || '0', 10);
    const isGameplay = document.body.classList.contains('on-game-page') || 
                       (typeof window !== 'undefined' && window.location.pathname.startsWith('/game/'));

    if (sessionCount >= 3 && !isGameplay) {
      showCustomPwaPrompt();
    }
  });
}

export function showCustomPwaPrompt() {
  if (document.getElementById('pwa-install-modal')) return;
  if (localStorage.getItem('nexora_pwa_dismissed') === 'true') return;

  const previousActiveElement = document.activeElement;
  const modal = document.createElement('div');
  modal.id = 'pwa-install-modal';
  modal.className = 'profile-modal-overlay';
  modal.style.zIndex = '9999';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-labelledby', 'pwa-prompt-title');
  
  modal.innerHTML = `
    <div class="profile-modal-box" style="text-align: center; max-width: 400px; animation: cyberFadeInSlide 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);">
      <button class="profile-modal-close" id="pwa-close-btn" aria-label="Dismiss install prompt" title="Dismiss">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
      </button>
      
      <div style="margin-bottom: 20px;">
        <svg viewBox="0 0 24 24" width="64" height="64" fill="var(--accent-cyan)" style="filter: drop-shadow(0 0 10px var(--accent-cyan));">
          <path d="M17 1H7c-1.1 0-2 .9-2 2v18c0 1.1.9 2 2 2h10c1.1 0 2-.9 2-2V3c0-1.1-.9-2-2-2zm0 18H7V5h10v14zM8 6h8v2H8zm0 4h8v2H8zm0 4h8v2H8z"/>
        </svg>
      </div>

      <h2 id="pwa-prompt-title" style="font-family: 'Outfit', sans-serif; font-size: 1.5rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-high); margin-bottom: 8px;">
        Install <span style="color: var(--accent-cyan);">NexoraPlay</span>
      </h2>
      
      <p style="color: var(--text-medium); font-size: 0.95rem; line-height: 1.5; margin-bottom: 24px;">
        Install the NexoraPlay App for fast fullscreen play, offline caching, and instant access to all 50+ games.
      </p>

      <button id="pwa-install-btn" class="btn-cyber-3d" style="width: 100%; justify-content: center; margin-bottom: 12px; font-size: 1.1rem; padding: 14px 24px;">
        INSTALL APP
      </button>
      
      <button id="pwa-decline-btn" style="background: none; border: none; color: var(--text-dim); font-size: 0.8rem; cursor: pointer; text-transform: uppercase; letter-spacing: 0.05em; padding: 8px;">
        Maybe Later
      </button>
    </div>
  `;

  document.body.appendChild(modal);

  const installBtn = document.getElementById('pwa-install-btn');
  if (installBtn) installBtn.focus();

  // Focus trap and escape key handler
  const keyHandler = (e) => {
    if (e.key === 'Escape') {
      dismiss();
    } else if (e.key === 'Tab') {
      const focusables = modal.querySelectorAll('button:not([disabled])');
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
    }
  };
  document.addEventListener('keydown', keyHandler);

  const dismiss = () => {
    document.removeEventListener('keydown', keyHandler);
    localStorage.setItem('nexora_pwa_dismissed', 'true');
    modal.style.opacity = '0';
    if (previousActiveElement && typeof previousActiveElement.focus === 'function') {
      try { previousActiveElement.focus(); } catch (_) {}
    }
    setTimeout(() => {
      if (document.body.contains(modal)) {
        document.body.removeChild(modal);
      }
    }, 300);
  };

  document.getElementById('pwa-close-btn').addEventListener('click', dismiss);
  document.getElementById('pwa-decline-btn').addEventListener('click', dismiss);

  installBtn.addEventListener('click', async () => {
    if (!deferredPrompt) return;
    
    modal.style.display = 'none';
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (import.meta.env?.DEV) {
      console.log(`User response to the install prompt: ${outcome}`);
    }
    deferredPrompt = null;
    dismiss();
  });
}
