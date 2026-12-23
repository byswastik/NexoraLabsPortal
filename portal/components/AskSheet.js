/**
 * The site's own small questions, in place of the browser's grey boxes: a yes or no before something is
 * replaced or deleted, and why a game is reported. Each opens over whatever is there and answers with a promise.
 */

import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { FocusTrap } from '../utils/a11y.js';
import { i18n } from '../utils/i18n.js';

/** Reads the answer from the window when its main button is pressed; closing it any other way gives `none`. */
function ask({ title, body, button, danger = false, focus, read, none }) {
  return new Promise((answer) => {
    const el = document.createElement('div');
    el.className = 'cartridge-modal-overlay creator-sheet-overlay';
    el.id = 'ask-sheet';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-labelledby', 'ask-title');
    el.innerHTML = `
      <form class="creator-sheet ask-sheet">
        <div class="creator-sheet-head">
          <h2 id="ask-title" dir="auto">${escapeHtml(title)}</h2>
          <button type="button" class="close-btn" data-ask-close aria-label="${escapeAttribute(i18n.t('common.close'))}">&times;</button>
        </div>
        ${body}
        <div class="creator-sheet-actions">
          <button type="submit" class="${danger ? 'btn-cyber-outline creator-danger-btn' : 'btn-cyber'}">${escapeHtml(button)}</button>
          <button type="button" class="btn-cyber-outline" data-ask-close>${escapeHtml(i18n.t('cpub.cancel'))}</button>
        </div>
      </form>`;
    document.body.appendChild(el);
    let trap = null;
    const done = (value) => {
      trap?.deactivate();
      el.remove();
      answer(value);
    };
    trap = new FocusTrap(el, { initialFocus: () => el.querySelector(focus), onEscape: () => done(none), returnFocus: true });
    trap.activate();
    el.addEventListener('click', (e) => {
      if (e.target === el || e.target.closest('[data-ask-close]')) done(none);
    });
    el.addEventListener('submit', (e) => {
      e.preventDefault();
      done(read(el));
    });
  });
}

/** True when the person goes on. The careful answer has the focus. */
export function askFirst({ title, text, button, danger = false }) {
  return ask({
    title,
    button,
    danger,
    body: `<p class="creator-sheet-lede" dir="auto">${escapeHtml(text)}</p>`,
    focus: '.creator-sheet-actions [data-ask-close]',
    read: () => true,
    none: false
  });
}

// What the people who look at reports read, in one language whatever the player's
const REASONS = {
  broken: 'Does not work',
  adult: 'Sexual content',
  violent: 'Cruel or frightening',
  hate: 'Hateful or bullying',
  copied: "Copy of somebody's game",
  tricks: 'Asks for passwords or money',
  other: 'Something else'
};

/** Why a game is reported, as one line of text, or null when the person thinks better of it. */
export function askReport() {
  const t = (key) => i18n.t(`report.${key}`);
  return ask({
    title: t('title'),
    button: t('send'),
    focus: 'input[name="why"]',
    body: `
      <fieldset class="creator-field creator-tool-field">
        <legend class="creator-field-label">${escapeHtml(t('why'))}</legend>
        <div class="creator-tool-chips">
          ${Object.keys(REASONS).map((id, i) => `
            <label class="creator-tool-chip">
              <input type="radio" name="why" value="${id}" ${i === 0 ? 'checked' : ''}>
              <span>${escapeHtml(t(id))}</span>
            </label>`).join('')}
        </div>
      </fieldset>
      <label class="creator-field">
        <span class="creator-field-label">${escapeHtml(t('more'))}</span>
        <textarea name="more" rows="3" maxlength="160" dir="auto"></textarea>
      </label>
      <p class="creator-sheet-fineprint">${escapeHtml(t('fine'))}</p>`,
    read: (el) => {
      const why = REASONS[el.querySelector('input[name="why"]:checked')?.value] || REASONS.other;
      const more = el.querySelector('textarea').value.trim();
      return more ? `${why}: ${more}` : why;
    },
    none: null
  });
}
