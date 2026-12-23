/**
 * Something was copied for an AI tool: a row of links to the ones most people use, right under the
 * button, so nobody has to go and look for the tool with the text already in the clipboard.
 */
import { escapeHtml } from '../utils/escapeHtml.js';
import { i18n } from '../utils/i18n.js';

const TOOLS = [
  ['Claude', 'https://claude.ai/new'],
  ['ChatGPT', 'https://chatgpt.com/'],
  ['Gemini', 'https://gemini.google.com/app']
];

/** Puts the links after `el`, once. */
export function offerTools(el) {
  if (!el || el.nextElementSibling?.classList.contains('tool-links')) return;
  el.insertAdjacentHTML('afterend', `
    <p class="tool-links">
      <span>${escapeHtml(i18n.t('creator.open_tool'))}</span>
      ${TOOLS.map(([name, url]) => `<a class="tool-link" href="${url}" target="_blank" rel="noopener noreferrer">${name}<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M7 7h8.6L6 16.6 7.4 18 17 8.4V17h2V5H7v2z"/></svg></a>`).join('')}
    </p>`);
}
