/**
 * Nexora Cyber Toast Notification Module
 * Lightweight, glassmorphic, and dynamic.
 * Features an integrated programmatic oscillator SFX cue that respects the global mute state.
 */

import { announcer } from '../utils/a11y.js';
import { getPortalHostAudioContext, isUiSoundActive } from '../utils/audioSynth.js';

const MAX_TOASTS = 2;

export function showToast(message, { announce = true } = {}) {
  // 1. Ensure Toast Container exists in DOM (decorative only; screen reader speech routes through announcer singleton)
  let container = document.getElementById('nexora-toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'nexora-toast-container';
    container.className = 'toast-container';
    container.setAttribute('aria-hidden', 'true');
    document.body.appendChild(container);
  }

  // Announce to screen reader cleanly without decorative pictographs
  if (message && announce !== false) {
    let spoken = String(message).trim();
    try {
      spoken = spoken.replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}\uFE0F\u200D]/gu, '').replace(/\s+/g, ' ').trim();
    } catch (_) {}
    if (spoken) {
      announcer.announce(spoken, 'polite');
    }
  }

  // 2. Enforce max toast limit — remove oldest if exceeding threshold
  const existingToasts = container.querySelectorAll('.toast');
  if (existingToasts.length >= MAX_TOASTS) {
    const oldest = existingToasts[0];
    if (oldest.parentNode) {
      oldest.parentNode.removeChild(oldest);
    }
  }

  // 3. Determine active theme class to sync border colors
  let themeClass = '';
  if (document.body.classList.contains('theme-pink') || document.body.classList.contains('theme-synthwave')) {
    themeClass = 'toast-pink';
  } else if (document.body.classList.contains('theme-green') || document.body.classList.contains('theme-matrix')) {
    themeClass = 'toast-green';
  } else if (document.body.classList.contains('theme-orange') || document.body.classList.contains('theme-cyberpunk')) {
    themeClass = 'toast-orange';
  }

  // 4. Create the Toast Node
  const toast = document.createElement('div');
  toast.className = `toast ${themeClass}`;
  toast.setAttribute('title', 'Click to dismiss');

  let dismissed = false;
  let autoDismissTimer = null;
  const dismissToast = () => {
    if (dismissed) return;
    dismissed = true;
    if (autoDismissTimer) {
      clearTimeout(autoDismissTimer);
      autoDismissTimer = null;
    }
    toast.classList.remove('show');
    setTimeout(() => {
      if (toast.parentNode) {
        toast.parentNode.removeChild(toast);
      }
    }, 260);
  };
  toast.addEventListener('click', dismissToast);
  
  // Cyberpunk SVG info icon
  const iconSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  iconSvg.setAttribute('viewBox', '0 0 24 24');
  iconSvg.setAttribute('width', '16');
  iconSvg.setAttribute('height', '16');
  iconSvg.setAttribute('fill', 'var(--accent-cyan)');
  iconSvg.style.flexShrink = '0';
  const iconPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  iconPath.setAttribute('d', 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z');
  iconSvg.appendChild(iconPath);

  const msgSpan = document.createElement('span');
  msgSpan.className = 'toast-message';
  msgSpan.textContent = message;

  toast.appendChild(iconSvg);
  toast.appendChild(msgSpan);

  // 5. Trigger synthesized Audio Context SFX
  triggerToastBeep();

  // 6. Append & Animation triggers
  container.appendChild(toast);
  
  // Fast trigger for enter slide animation
  setTimeout(() => {
    toast.classList.add('show');
  }, 10);

  // 7. Dismiss Lifecycle loop (auto-dismiss at 2400ms or click-to-dismiss)
  autoDismissTimer = setTimeout(dismissToast, 2400);
}

/**
 * Triggers a short synthesized cyber-beep sound node.
 * Multiplexed strictly through the shared singleton getPortalHostAudioContext() (DEF-20-03, DEF-04-03).
 * Decoupled from nexora_game_muted per GEMINI.md Rule 6.
 * Self-cleaning AudioNode lifecycle eliminates memory leaks (DEF-04-02).
 */
function triggerToastBeep() {
  if (!isUiSoundActive()) return;

  try {
    const ctx = getPortalHostAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    // Quick double synthesized beep
    const playBeep = (freq, time, duration) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, time);
      
      gain.gain.setValueAtTime(0.04, time);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + duration - 0.005);
      gain.gain.linearRampToValueAtTime(0, time + duration);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.onended = () => {
        try {
          osc.disconnect();
          gain.disconnect();
        } catch (_) {}
      };
      
      osc.start(time);
      osc.stop(time + duration);
    };

    const now = ctx.currentTime;
    playBeep(880, now, 0.08); // High tone
    playBeep(1200, now + 0.08, 0.12); // Slightly higher slide tone
  } catch (err) {
    // Fail silently to prevent audio context blockades
  }
}
