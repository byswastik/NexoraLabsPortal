/**
 * Six puzzles that are the same for everybody today, which of them are solved, and on how many days in a row.
 * Under today's game on the home page, and above all the small games on /mini.
 */
import { bestToday, DAILY, puzzleDays, smallPath, STARTERS } from '../creator/starters.js';
import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { i18n } from '../utils/i18n.js';
import { wordState } from '../utils/wordDay.js';

const tt = (key, params) => i18n.t(`today.${key}`, params);

export function renderDaily() {
  const word = wordState(), number = (n) => i18n.formatNumber(n);
  const tiles = [{
    href: '/word', art: '/build-art/word-block.webp', name: i18n.t('home_page.build.word-block.title'), done: word.done,
    line: word.done ? i18n.t('word.found', { count: word.tries }) : tt('same'),
    row: word.streak > 1 ? i18n.t('home_page.build.word-block.row', { count: number(word.streak) }) : ''
  }, ...[...DAILY].map(([id, solved]) => {
    const best = bestToday(id);
    return { href: smallPath(id), art: `/starters/${id}.webp`, name: STARTERS.find((s) => s.id === id).title, done: best >= solved, line: best ? tt('best', { score: number(best) }) : tt('same') };
  })];
  const solved = tiles.filter((t) => t.done).length, days = Math.max(puzzleDays(solved > 0), word.streak);
  const said = [solved ? tt('solved', { count: number(solved), all: number(tiles.length) }) : '', days > 1 ? i18n.t('home_page.build.word-block.row', { count: number(days) }) : ''].filter(Boolean).join(' · ');
  return `
    <section class="today-more" id="home-daily" aria-labelledby="home-daily-title">
      <h2 class="today-more-title" id="home-daily-title">${escapeHtml(tt('more'))}${said ? ` <span class="today-more-count">${escapeHtml(said)}</span>` : ''}</h2>
      <ul class="today-more-row">
        ${tiles.map((t) => `
          <li><a class="today-tile${t.done ? ' is-done' : ''}" href="${escapeAttribute(t.href)}" data-link>
            <img src="${escapeAttribute(t.art)}" alt="" width="480" height="300" loading="lazy" decoding="async">
            <span class="today-tile-copy">
              <span class="today-tile-name">${escapeHtml(t.name)}</span>
              <span class="today-tile-line">${escapeHtml(t.line)}</span>
              ${t.row ? `<span class="today-tile-row">${escapeHtml(t.row)}</span>` : ''}
            </span>
          </a></li>`).join('')}
      </ul>
    </section>`;
}
