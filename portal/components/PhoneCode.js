/**
 * "Play on your phone": the game's address as a code for the phone's camera, on computers only.
 * Drawn here (utils/qr.js), so no outside service learns which game it was.
 */
import { i18n } from '../utils/i18n.js';
import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { FocusTrap } from '../utils/a11y.js';
import { copyText } from '../utils/clipboard.js';
import { showToast } from './Toast.js';
import { qrSvg } from '../utils/qr.js';

/** The page's own address without what belongs to this visit (a friend's dare, a search word). */
export function phoneAddress(loc = window.location) {
  return `${loc.origin}${loc.pathname}`;
}

export function openPhoneCode(title, url = phoneAddress()) {
  const code = qrSvg(url);
  if (!code) return null;
  const t = (key) => i18n.t(`phone.${key}`);
  const el = document.createElement('div');
  el.className = 'cartridge-modal-overlay';
  el.id = 'phone-code-overlay';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-labelledby', 'phone-code-title');
  el.innerHTML = `
    <div class="phone-code">
      <div class="phone-code-head">
        <h2 id="phone-code-title">${escapeHtml(t('title'))}</h2>
        <button type="button" class="close-btn" data-phone-close aria-label="${escapeAttribute(i18n.t('common.close'))}">&times;</button>
      </div>
      <div class="phone-code-card">${code}</div>
      <p class="phone-code-name" dir="auto">${escapeHtml(title)}</p>
      <p class="phone-code-how">${escapeHtml(t('how'))}</p>
      <button type="button" class="btn-cyber-outline" data-phone-copy>${escapeHtml(t('copy'))}</button>
    </div>`;
  document.body.appendChild(el);
  let trap = null;
  const close = () => {
    trap?.deactivate();
    window.removeEventListener('popstate', close);
    el.remove();
  };
  trap = new FocusTrap(el, { initialFocus: () => el.querySelector('[data-phone-copy]'), onEscape: close, returnFocus: true });
  trap.activate();
  window.addEventListener('popstate', close);
  el.addEventListener('click', async (e) => {
    if (e.target === el || e.target.closest('[data-phone-close]')) close();
    else if (e.target.closest('[data-phone-copy]')) showToast(await copyText(url) ? i18n.t('cplay.link_copied') : url);
  });
  return el;
}
