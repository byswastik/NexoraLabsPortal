/**
 * Custom PWA Installation Prompt
 * Overrides the default browser prompt with a premium, stylized "Install App" modal.
 */

let deferredPrompt = null;

export function initPwaPrompt() {
  window.addEventListener('beforeinstallprompt', (e) => {
    // Prevent the mini-infobar from appearing on mobile
    e.preventDefault();
    // Stash the event so it can be triggered later.
    deferredPrompt = e;
    // Show our custom UI
    showCustomPwaPrompt();
  });
}

function showCustomPwaPrompt() {
  if (document.getElementById('pwa-install-modal')) return;
  if (localStorage.getItem('nexora_pwa_dismissed') === 'true') return;

  const modal = document.createElement('div');
  modal.id = 'pwa-install-modal';
  modal.className = 'profile-modal-overlay';
  modal.style.zIndex = '9999';
  
  modal.innerHTML = `
    <div class="profile-modal-box" style="text-align: center; max-width: 400px; animation: cyberFadeInSlide 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);">
      <button class="profile-modal-close" id="pwa-close-btn" title="Dismiss">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
      </button>
      
      <div style="margin-bottom: 20px;">
        <svg viewBox="0 0 24 24" width="64" height="64" fill="var(--accent-cyan)" style="filter: drop-shadow(0 0 10px var(--accent-cyan));">
          <path d="M17 1H7c-1.1 0-2 .9-2 2v18c0 1.1.9 2 2 2h10c1.1 0 2-.9 2-2V3c0-1.1-.9-2-2-2zm0 18H7V5h10v14zM8 6h8v2H8zm0 4h8v2H8zm0 4h8v2H8z"/>
        </svg>
      </div>

      <h2 style="font-family: 'Outfit', sans-serif; font-size: 1.5rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-high); margin-bottom: 8px;">
        Install <span style="color: var(--accent-cyan);">Nexora OS</span>
      </h2>
      
      <p style="color: var(--text-medium); font-size: 0.95rem; line-height: 1.5; margin-bottom: 24px;">
        Install the Nexora App to your device for fullscreen gaming, offline access, and maximum performance.
      </p>

      <button id="pwa-install-btn" class="btn-cyber-3d" style="width: 100%; justify-content: center; margin-bottom: 12px; font-size: 1.1rem; padding: 14px 24px;">
        INSTALL SECURE NODE
      </button>
      
      <button id="pwa-decline-btn" style="background: none; border: none; color: var(--text-dim); font-size: 0.8rem; cursor: pointer; text-transform: uppercase; letter-spacing: 0.05em; padding: 8px;">
        Maybe Later
      </button>
    </div>
  `;

  document.body.appendChild(modal);

  document.getElementById('pwa-install-btn').addEventListener('click', async () => {
    if (!deferredPrompt) return;
    
    // Hide our user interface that shows our A2HS button
    modal.style.display = 'none';
    // Show the prompt
    deferredPrompt.prompt();
    // Wait for the user to respond to the prompt
    const { outcome } = await deferredPrompt.userChoice;
    
    console.log(`User response to the install prompt: ${outcome}`);
    
    // We've used the prompt, and can't use it again, throw it away
    deferredPrompt = null;
    document.body.removeChild(modal);
  });

  const dismiss = () => {
    localStorage.setItem('nexora_pwa_dismissed', 'true');
    modal.style.opacity = '0';
    setTimeout(() => {
      if (document.body.contains(modal)) {
        document.body.removeChild(modal);
      }
    }, 300);
  };

  document.getElementById('pwa-close-btn').addEventListener('click', dismiss);
  document.getElementById('pwa-decline-btn').addEventListener('click', dismiss);
}
