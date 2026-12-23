/**
 * What a page shows where a list did not come: what happened, and a button to ask again.
 * The button is answered in portal/main.js, for every page alike.
 */
import { escapeHtml } from '../utils/escapeHtml.js';
import { i18n } from '../utils/i18n.js';

export const retryButton = (kind = 'btn-cyber') => `<button type="button" class="${kind}" data-try-again>${escapeHtml(i18n.t('labels.try_again'))}</button>`;

export function failedPanel(title, message) {
  return `
        <div class="glass-panel empty-state-panel" role="alert">
          <h2 class="player-section-subhead">${escapeHtml(title)}</h2>
          <p class="player-sheet-body">${escapeHtml(message || '')}</p>
          ${retryButton()}
        </div>`;
}
