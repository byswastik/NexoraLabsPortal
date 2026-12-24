/**
 * "Remix this game": say what should change, take the request with the game's code to any AI tool,
 * bring its answer back here. What comes back is a private game of the player's own, which knows the
 * game it began from and names it when it is published. Only for games whose maker allows it, for our
 * starters, and for the player's own drafts, where each change becomes the next draft.
 */
import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { FocusTrap, announcer } from '../utils/a11y.js';
import { showToast } from '../components/Toast.js';
import { copyText } from '../utils/clipboard.js';
import { downloadText } from '../utils/download.js';
import { saveCartridge } from '../cartridge/cartridgeVault.js';
import { GAME_FILE_TYPES } from './fileTypes.js';
import { LIVE_PROMPT, wantsLive } from './livePrompt.js';
import { offerTools } from './toolLinks.js';
import { i18n } from '../utils/i18n.js';
import { part } from '../utils/part.js';

const rt = (key, params) => i18n.t(`remix.${key}`, params);

/** Longer code than this chokes a chat window: it goes along as a file. */
export const PASTE_MAX = 60_000;

/** The request for the AI tool. English like the starter prompt, with the player's wish as typed. */
export function remixRequest({ title, author, wish, html = '', file = '', own = false }) {
  return `Here is a finished browser game called "${title}"${own ? '' : ` by ${author}`}. Change it like this:

${wish}

Keep everything else as it is. The result must still be ONE self-contained file that runs without a network: no fetch, no pictures, fonts or sounds from other sites, no camera or microphone, and no libraries besides the ones it uses now. Keep what it does with window.NexoraCartridge (scores, live play), if anything. Links work as on any page: what the game puts behind its own address with ? or # comes back in location.search and location.hash, so a turn-based match can travel from one player to the other in a link.${own ? '' : ' Give it a new name in <title>.'} Answer with the complete changed file, not only the parts you changed.${wantsLive(wish) ? `\n\nHow live play works here:\n${LIVE_PROMPT}` : ''}

${file ? `The game is in the file I attached: ${file}` : `The game:\n\n\`\`\`html\n${html}\n\`\`\``}
`;
}

const slug = (title) => title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'game';

export class RemixSheet {
  /**
   * @param {{ game: object, html: string, wish?: string, onReady: (id: string) => void }} what
   * `wish` is what the player has just copied for the tool to repair their draft: the sheet then waits
   * for the answer, which takes the draft's place.
   */
  open({ game, html, wish = '', onReady }) {
    this.game = game;
    this.html = html;
    this.onReady = onReady;
    this.replaces = wish ? game.draft : '';
    const long = html.length > PASTE_MAX;
    const el = document.createElement('div');
    el.className = 'cartridge-modal-overlay creator-sheet-overlay';
    el.id = 'remix-sheet';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-labelledby', 'remix-title');
    el.innerHTML = `
      <div class="creator-sheet">
        <div class="creator-sheet-head">
          <h2 id="remix-title">${escapeHtml(rt(game.own ? 'own_title' : 'title', { title: game.title }))}</h2>
          <button type="button" class="close-btn" data-remix-close aria-label="${escapeAttribute(i18n.t('common.close'))}">&times;</button>
        </div>
        <p class="creator-sheet-lede">${escapeHtml(rt(wish ? 'fix_lede' : game.own ? 'own_lede' : game.id ? 'lede' : 'starter_body'))}</p>
        <section class="remix-step">
          <label class="creator-field">
            <span class="creator-field-label"><span class="remix-number" aria-hidden="true">1</span>${escapeHtml(rt('wish'))}</span>
            <textarea id="remix-wish" rows="3" maxlength="2000" dir="auto" placeholder="${escapeAttribute(rt('wish_ph'))}">${escapeHtml(wish)}</textarea>
          </label>
          ${wish ? '' : `<div class="creator-tool-chips remix-ideas" role="group" aria-label="${escapeAttribute(rt('ideas'))}">
            ${['idea_space', 'idea_hard', 'idea_boss', 'idea_live', 'idea_two', 'idea_link', 'idea_tilt'].map((k) => `<button type="button" class="creator-filter-chip" data-idea="${escapeAttribute(rt(k))}">${escapeHtml(rt(k))}</button>`).join('')}
          </div>`}
          <button type="button" class="btn-cyber" id="remix-copy">${escapeHtml(rt(long ? 'copy_file' : 'copy'))}</button>
          <p class="creator-sheet-status" id="remix-copied" role="status" aria-live="polite" data-kind="hint">${long ? escapeHtml(rt('copy_file_sub')) : ''}</p>
        </section>
        <form class="remix-step" id="remix-back">
          <label class="creator-field">
            <span class="creator-field-label"><span class="remix-number" aria-hidden="true">2</span>${escapeHtml(rt('back'))}</span>
            <textarea id="remix-code" rows="4" spellcheck="false" class="creator-prompt-input" placeholder="&lt;!DOCTYPE html&gt;…"></textarea>
          </label>
          <p class="creator-sheet-status" id="remix-status" role="status" aria-live="polite"></p>
          <div class="creator-sheet-actions">
            <button type="button" class="btn-cyber-outline" id="remix-file-btn">${escapeHtml(i18n.t('creator.choose_file'))}</button>
            <input type="file" class="sr-only" id="remix-file" accept="${GAME_FILE_TYPES}" multiple tabindex="-1" aria-hidden="true">
            <span class="creator-sheet-spacer"></span>
            <button type="submit" class="btn-cyber">${escapeHtml(rt('play'))}</button>
          </div>
        </form>
      </div>`;
    document.body.appendChild(el);
    this.element = el;
    this._bind();
    this._trap = new FocusTrap(el, { initialFocus: () => el.querySelector(wish ? '#remix-code' : '#remix-wish'), onEscape: () => this.close(), returnFocus: true });
    this._trap.activate();
    this._leave = () => this.close();
    window.addEventListener('popstate', this._leave);
  }

  _status(text, kind = 'info', at = '#remix-status') {
    const s = this.element?.querySelector(at);
    if (!s) return;
    s.textContent = text;
    s.dataset.kind = kind;
    if (text) announcer.announce(text, kind === 'error' ? 'assertive' : 'polite');
  }

  _bind() {
    const el = this.element;
    const wish = el.querySelector('#remix-wish');
    el.addEventListener('click', (e) => {
      if (e.target === el || e.target.closest('[data-remix-close]')) this.close();
      const idea = e.target.closest('[data-idea]');
      if (idea) {
        const now = wish.value.trim();
        wish.value = now ? `${now.replace(/[.。]?$/, '.')} ${idea.dataset.idea}` : idea.dataset.idea;
        wish.focus();
      }
    });
    el.querySelector('#remix-copy').addEventListener('click', async () => {
      if (!wish.value.trim()) {
        this._status(rt('need_wish'), 'error', '#remix-copied');
        wish.focus();
        return;
      }
      const long = this.html.length > PASTE_MAX;
      const file = long ? `${slug(this.game.title)}.html` : '';
      const copied = await copyText(remixRequest({ title: this.game.title, author: this.game.author, wish: wish.value.trim(), html: this.html, file, own: this.game.own }));
      if (long) downloadText(file, this.html, 'text/html');
      this._status(copied ? rt(long ? 'copied_file' : 'copied') : i18n.t('cpub.prompt_copy_failed'), copied ? 'info' : 'error', '#remix-copied');
      if (copied) offerTools(el.querySelector('#remix-copied'));
    });
    el.querySelector('#remix-file-btn').addEventListener('click', () => el.querySelector('#remix-file').click());
    el.querySelector('#remix-file').addEventListener('change', (e) => {
      const files = Array.from(e.target.files || []);
      if (files.length) this._bring({ files });
    });
    el.querySelector('#remix-back').addEventListener('submit', (e) => {
      e.preventDefault();
      const text = el.querySelector('#remix-code').value;
      if (text.trim()) this._bring({ text });
      else this._status(rt('need_code'), 'error');
    });
  }

  async _bring(input) {
    this._status(i18n.t('creator.checking'));
    try {
      const { takeGame } = await part(() => import('./takeGame.js'));
      const { own, title } = this.game;
      const made = await takeGame(input, own ? title : rt('name', { title }));
      if (!this.element) return;
      if (!made.ok) {
        this._status(made.message, 'error');
        return;
      }
      const bare = (code) => code.replace(/\s+/g, '');
      if (bare(made.html) === bare(this.html)) {
        this._status(rt('same'), 'error');
        return;
      }
      if (made.html.length < this.html.length * 0.3) {
        this._status(rt('only_part'), 'error');
        return;
      }
      const saved = await saveCartridge({
        id: this.replaces || undefined,
        title: made.title === title && !own ? rt('name', { title }) : made.title,
        author: 'Local Creator',
        html: made.html,
        tool: made.tool,
        source: this.replaces ? undefined : 'remix',
        // One of our starters is nobody's game: what comes of it needs no mention
        updates: this.game.updates,
        remixOf: own ? this.game.remixOf : this.game.id ? { id: this.game.id, title, author: this.game.author } : null
      });
      this.close();
      if (made.note) showToast(made.note);
      this.onReady(saved.id);
    } catch (err) {
      this._status(err?.message || i18n.t('creator.not_playable'), 'error');
    }
  }

  close() {
    this._trap?.deactivate();
    this._trap = null;
    window.removeEventListener('popstate', this._leave);
    this.element?.remove();
    this.element = null;
  }
}
