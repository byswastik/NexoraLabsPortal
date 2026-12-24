/**
 * Short notes that slide in at the corner of the screen.
 * The same note sent twice in a row shows once, and a longer note stays up longer so it can be read.
 * A soft two-note sound plays with each note unless interface sounds are off.
 */

import { announcer } from '../utils/a11y.js';
import { getPortalHostAudioContext, isUiSoundActive } from '../utils/audioSynth.js';

const MAX_TOASTS = 2;
const REPEAT_WINDOW_MS = 1500;
let lastMessage = '';
let lastShownAt = 0;

function readingTime(text) {
  return Math.min(7000, Math.max(2400, 1200 + String(text).length * 55));
}

const ICON_PATHS = {
  info: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z',
  medal: 'M7 2h4.2l1.6 4.1A7 7 0 0 0 8.6 7.2L7 2zm5.8 0H17l-1.6 5.2a7 7 0 0 0-1-.5L12.8 2zM12 8a7 7 0 1 1 0 14 7 7 0 0 1 0-14zm0 2.6-1.3 2.8-3 .3 2.2 2-.6 3L12 17.2l2.7 1.5-.6-3 2.2-2-3-.3L12 10.6z',
  flame: 'M13.5.67s.74 2.65.74 4.8c0 2.06-1.35 3.73-3.41 3.73-2.07 0-3.63-1.67-3.63-3.73l.03-.36C5.21 7.51 4 10.62 4 14c0 4.42 3.58 8 8 8s8-3.58 8-8C20 8.61 17.41 3.8 13.5.67z',
  shield: 'M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z',
  star: 'M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z'
};

export function showToast(message, { announce = true, icon = 'info' } = {}) {
  const now = Date.now();
  const text = String(message ?? '');
  if (text && text === lastMessage && now - lastShownAt < REPEAT_WINDOW_MS) return;
  lastMessage = text;
  lastShownAt = now;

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

  // 3. Create the Toast Node matching active Sunlit / OLED design tokens
  const toast = document.createElement('div');
  toast.className = icon !== 'info' && ICON_PATHS[icon] ? 'toast toast--star' : 'toast';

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
  
  // Info icon
  const iconSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  iconSvg.setAttribute('class', 'toast-icon');
  iconSvg.setAttribute('viewBox', '0 0 24 24');
  iconSvg.setAttribute('width', '16');
  iconSvg.setAttribute('height', '16');
  iconSvg.setAttribute('fill', 'currentColor');
  const iconPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  iconPath.setAttribute('d', ICON_PATHS[icon] || ICON_PATHS.info);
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

  // 7. Goes away on its own once there has been time to read it, or on a click
  autoDismissTimer = setTimeout(dismissToast, readingTime(text));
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
    if (/^(?:suspended|interrupted)$/.test(ctx.state)) {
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
