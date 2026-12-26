/**
 * `/word`: the word of the day. Its clues, whether this browser has found it and on how many days in a row, the words
 * of the days before, how it is played, and the newest words that players hid. It is played in Cipher Blocks.
 */
import { updatePageSEO } from '../metadata/seo-manager.js';
import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { i18n } from '../utils/i18n.js';
import { wordOfDay } from '../../shared/daily-words.js';

const wt = (key, params) => i18n.t(`word.${key}`, params);
const DAY = 864e5, PLAY = '/game/word-block?t=today';

/** What the game keeps of the day: found or not, in how many tries, how many days in a row. */
export function wordState(day) {
  let kept = null;
  try { kept = JSON.parse(localStorage.getItem('nexora_store_word-block_word_block_day')); } catch (_) { /* never played */ }
  const here = kept?.day === day, last = Number(kept?.last) || 0;
  return {
    done: last === day,
    begun: here && Array.isArray(kept.tried) && kept.tried.length > 0,
    tries: here && Array.isArray(kept.tried) ? kept.tried.length + (Number(kept.hints) || 0) * 2 : 0,
    streak: last >= day - 1 ? Math.max(0, Math.floor(Number(kept?.streak)) || 0) : 0
  };
}

const dateOf = (day, options) => new Intl.DateTimeFormat(i18n.getLocale(), { timeZone: 'UTC', ...options }).format(day * DAY);
const tiles = (letters, small = false) => `<span class="word-tiles${small ? ' word-tiles--small' : ''}" dir="ltr">${[...letters].map((c) => `<span${c === '?' ? '' : ' class="is-known"'}>${escapeHtml(c)}</span>`).join('')}</span>`;
const notes = (clues) => `<span class="word-notes" dir="ltr">${clues.map((c) => `<span>${escapeHtml(c)}</span>`).join('')}</span>`;

export class WordView {
  /** `still`: the page as a search engine or a slow phone first gets it, made on another day than it is read. */
  constructor(params, router, { still = false } = {}) {
    this.still = still;
  }

  async render() {
    return `
      <div class="page-container word-page" id="word-page">
        <header class="builds-head">
          <h1>${escapeHtml(wt('title'))}</h1>
          <p>${escapeHtml(wt('sub'))}</p>
        </header>
        <section class="word-bench" id="word-today">${this._today()}</section>
        <div id="word-past">${this.still ? '' : this._past()}</div>
        <section class="glass-panel word-how">
          <h2 class="player-section-heading">${escapeHtml(wt('how'))}</h2>
          <ol>${[1, 2, 3].map((n) => `<li>${escapeHtml(wt(`how${n}`))}</li>`).join('')}</ol>
        </section>
        <section class="glass-panel word-hide">
          <div>
            <h2 class="player-section-heading">${escapeHtml(wt('hide'))}</h2>
            <p>${escapeHtml(wt('hide_text'))}</p>
          </div>
          <a class="btn-cyber" href="/game/word-block?build=1" data-link>${escapeHtml(i18n.t('builds.make_word'))}</a>
        </section>
        <section id="word-players" hidden></section>
      </div>`;
  }

  _today() {
    const day = Math.floor(Date.now() / DAY), { word, clues } = wordOfDay(day);
    if (this.still) return `${tiles('??????')}<a class="btn-cyber word-go" href="${PLAY}" data-link>${escapeHtml(wt('find'))}</a>`;
    const { done, begun, tries, streak } = wordState(day);
    return `
      <p class="word-date">${escapeHtml(dateOf(day, { day: 'numeric', month: 'long' }))}</p>
      ${notes(clues)}
      ${tiles(done ? word : '?'.repeat(word.length))}
      <p class="word-said" role="status">${escapeHtml([
    done ? wt('found', { count: tries }) : i18n.t('builds.letters', { count: word.length }),
    ...(streak > 1 ? [i18n.t('home_page.build.word-block.row', { count: i18n.formatNumber(streak) })] : [])
  ].join(' · '))}</p>
      <a class="btn-cyber word-go" href="${PLAY}" data-link>${escapeHtml(wt(done ? 'see' : begun ? 'go_on' : 'find'))}</a>`;
  }

  _past() {
    const day = Math.floor(Date.now() / DAY);
    return `
      <section class="glass-panel word-past">
        <h2 class="player-section-heading">${escapeHtml(wt('past'))}</h2>
        <ul>${[1, 2, 3, 4, 5, 6, 7].map((ago) => {
    const { word, clues } = wordOfDay(day - ago);
    return `<li><span class="word-past-day">${escapeHtml(ago === 1 ? wt('yesterday') : dateOf(day - ago, { weekday: 'long' }))}</span>${tiles(word, true)}<span class="word-past-clues" dir="ltr">${escapeHtml(clues.join(' · '))}</span></li>`;
  }).join('')}</ul>
      </section>`;
  }

  async init() {
    updatePageSEO(wt('seo_title'), wt('seo_desc'), '/og/word-block.jpg');
    const row = document.getElementById('word-players');
    const { fillBuildsRow } = await import('../components/BuildBar.js');
    if (row?.isConnected) await fillBuildsRow(row, 'word-block').catch(() => {});
  }
}
