/**
 * Small finished games to begin from, for people who have an idea and an AI tool but no code yet.
 * Each opens on the usual game page; "Remix" takes its code along, and what comes back is the player's
 * own game. The games stand in public/starters/ as text, so the site never runs one outside the frame.
 */
import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { i18n } from '../utils/i18n.js';
import { SMALL_GAMES } from '../metadata/small-games.js';

const rt = (key, params) => i18n.t(`remix.${key}`, params);

export const STARTERS = [
  { id: 'cave-bat', title: 'Cave Bat', kind: 'kind_one' },
  { id: 'roof-runner', title: 'Roof Runner', kind: 'kind_run' },
  { id: 'brick-pop', title: 'Brick Pop', kind: 'kind_ball' },
  { id: 'pairs', title: 'Pairs', kind: 'kind_cards' },
  { id: 'marble-tray', title: 'Marble Tray', kind: 'kind_tilt' },
  { id: 'four-in-line', title: 'Four in Line', kind: 'kind_link' },
  { id: 'puck-duel', title: 'Puck Duel', kind: 'kind_live' },
  { id: 'paper-plane', title: 'Paper Plane', kind: 'kind_3d' },
  { id: 'solitaire', title: 'Solitaire', kind: 'kind_solo' },
  { id: 'sudoku', title: 'Sudoku', kind: 'kind_numbers' },
  { id: 'mole-patch', title: 'Mole Patch', kind: 'kind_dig' },
  { id: 'garden-snake', title: 'Garden Snake', kind: 'kind_grow' },
  { id: 'checkers', title: 'Checkers', kind: 'kind_board' },
  { id: 'double-up', title: 'Double Up', kind: 'kind_double' },
  { id: 'bubble-reef', title: 'Bubble Reef', kind: 'kind_aim' },
  { id: 'tile-garden', title: 'Tile Garden', kind: 'kind_match' },
  { id: 'reversi', title: 'Reversi', kind: 'kind_flip' },
  { id: 'spider', title: 'Spider', kind: 'kind_solo' },
  { id: 'nonogram', title: 'Nonogram', kind: 'kind_picture' },
  { id: 'word-search', title: 'Word Search', kind: 'kind_letters' },
  { id: 'tower-stack', title: 'Tower Stack', kind: 'kind_stack' },
  { id: 'cloud-hop', title: 'Cloud Hop', kind: 'kind_hop' },
  { id: 'rock-storm', title: 'Rock Storm', kind: 'kind_shoot' },
  { id: 'flower-pipes', title: 'Flower Pipes', kind: 'kind_water' },
  { id: 'freecell', title: 'FreeCell', kind: 'kind_solo' },
  { id: 'tic-tac-toe', title: 'Tic Tac Toe', kind: 'kind_three' },
  { id: 'sea-battle', title: 'Sea Battle', kind: 'kind_ships' },
  { id: 'balloon-words', title: 'Balloon Words', kind: 'kind_guess' },
  { id: 'road-hop', title: 'Road Hop', kind: 'kind_cross' },
  { id: 'mini-golf', title: 'Mini Golf', kind: 'kind_golf' },
  { id: 'pool-table', title: 'Pool Table', kind: 'kind_cue' },
  { id: 'hedge-maze', title: 'Hedge Maze', kind: 'kind_maze' },
  { id: 'fruit-swap', title: 'Fruit Swap', kind: 'kind_swap' },
  { id: 'fruit-drop', title: 'Fruit Drop', kind: 'kind_merge' },
  { id: 'block-fit', title: 'Block Fit', kind: 'kind_fit' },
  { id: 'ludo', title: 'Ludo', kind: 'kind_ludo' },
  { id: 'five-dice', title: 'Five Dice', kind: 'kind_dice' },
  { id: 'traffic-run', title: 'Traffic Run', kind: 'kind_drive' },
  { id: 'snow-slope', title: 'Snow Slope', kind: 'kind_ski' },
  { id: 'hill-cart', title: 'Hill Cart', kind: 'kind_hills' }
];
// What people look for by name, in front on the home page
const KNOWN = ['solitaire', 'sudoku', 'fruit-swap', 'ludo', 'word-search', 'garden-snake', 'fruit-drop', 'pool-table', 'checkers', 'block-fit', 'traffic-run', 'spider', 'double-up', 'hill-cart', 'tic-tac-toe', 'mini-golf',
  'snow-slope', 'five-dice', 'reversi', 'hedge-maze', 'mole-patch', 'freecell', 'nonogram', 'bubble-reef',
  'road-hop', 'sea-battle', 'balloon-words', 'tower-stack', 'tile-garden', 'cloud-hop', 'flower-pipes', 'rock-storm'];
/** The same games by what one feels like: for the page with all of them, and for "more like this" under each. */
export const GROUPS = [
  ['mini_think', ['sudoku', 'fruit-swap', 'word-search', 'block-fit', 'fruit-drop', 'nonogram', 'balloon-words', 'mole-patch', 'double-up', 'flower-pipes', 'pairs', 'marble-tray']],
  ['mini_boards', ['solitaire', 'ludo', 'spider', 'freecell', 'checkers', 'reversi', 'tic-tac-toe', 'sea-battle', 'four-in-line', 'five-dice', 'tile-garden']],
  ['mini_quick', ['garden-snake', 'traffic-run', 'pool-table', 'hill-cart', 'mini-golf', 'snow-slope', 'hedge-maze', 'road-hop', 'bubble-reef', 'tower-stack', 'cloud-hop', 'rock-storm', 'brick-pop', 'cave-bat', 'roof-runner', 'paper-plane', 'puck-duel']]
];
const PATH = 'starter-';

// What this device scored today, for the row under "Today's game"; days turn at midnight UTC, with the boards
const TODAY = 'nexora_small_today';
const dayNow = () => new Date().toISOString().slice(0, 10);
function scoresToday() {
  try {
    const kept = JSON.parse(localStorage.getItem(TODAY) || 'null');
    if (kept?.day === dayNow()) return kept;
  } catch (_) { /* nothing kept */ }
  return { day: dayNow() };
}
export const bestToday = (id) => Number(scoresToday()[id]) || 0;
/** @returns {boolean} whether this score solved the puzzle of the day, for the first time today */
export function noteToday(id, score) {
  const kept = scoresToday();
  if (!(score > (kept[id] || 0))) return false;
  try { localStorage.setItem(TODAY, JSON.stringify({ ...kept, [id]: score })); } catch (_) { /* no storage */ }
  if (!(score >= DAILY.get(id))) return false;
  puzzleDays(true);
  return !(kept[id] >= DAILY.get(id));
}

/** The small games whose first round of a day is everybody's, and from how many points on it is solved. */
export const DAILY = new Map([['sudoku', 1], ['word-search', 1], ['nonogram', 1], ['solitaire', 1040], ['spider', 1000]]);

// On how many days in a row a puzzle of the day was solved, one or all of them
const DAYS = 'nexora_puzzle_days';
export function puzzleDays(solvedOne = false, today = Math.floor(Date.now() / 864e5)) {
  let last = 0, n = 0;
  try { ({ last, n } = JSON.parse(localStorage.getItem(DAYS) || '{"last":0,"n":0}')); } catch (_) { /* nothing kept */ }
  if (!(last >= today - 1 && n > 0)) n = 0;
  if (!solvedOne || last === today) return n;
  n += 1;
  try { localStorage.setItem(DAYS, JSON.stringify({ last: today, n })); } catch (_) { /* no storage */ }
  return n;
}

// The ones played on this device, the last one first: they lead the row on the home page
const LATELY = 'nexora_small_played';
export function lately() {
  let ids = [];
  try { ids = JSON.parse(localStorage.getItem(LATELY) || '[]'); } catch (_) { /* nothing kept */ }
  return Array.isArray(ids) ? STARTERS.filter((s) => ids.includes(s.id)).sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id)) : [];
}
export function rememberSmall(id) {
  try { localStorage.setItem(LATELY, JSON.stringify([id, ...lately().map((s) => s.id).filter((x) => x !== id)].slice(0, 6))); } catch (_) { /* no storage */ }
}

/** Where one of them stands: a page of its own that search engines may show. /cartridge/starter-<id> still opens it too. */
export const smallPath = (id) => `/mini/${String(id).replace(PATH, '')}`;

/** The starter a play page asks for by its address, or null. */
export function starterFor(cartridgeId) {
  const id = String(cartridgeId || '');
  return id.startsWith(PATH) ? STARTERS.find((s) => s.id === id.slice(PATH.length)) || null : null;
}

/** What the page of a small game says about it, in the reader's language; null when it cannot be had. */
export async function smallWords(id, locale = i18n.currentLocale) {
  const words = await fetch(`/starters/words-${locale}.json`).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  return words?.games?.[id] ? wordsOf(words, id) : null;
}
export function wordsOf(words, id) {
  const { title } = STARTERS.find((s) => s.id === id), { what, about } = words.games[id];
  return { texts: words.texts, heading: words.heading.replace('{title}', title), seo: words.seo.replace('{title}', title).replace('{what}', what), about, keep: words.keep, more: words.more };
}

/** The part of the page under the game: what it is, the board of the day where there is one, and four others like it. */
export function aboutSmall(id, w, { challenge = '', board = '' } = {}) {
  const like = GROUPS.find(([, ids]) => ids.includes(id))[1], at = like.indexOf(id);
  const others = [1, 2, 3, 4].map((n) => ({ id: like[(at + n) % like.length] }));
  return `
          <section class="glass-panel small-about">
            ${challenge}
            <div class="creator-panel-grid">
              <div class="small-text">
                <h2 class="player-section-subhead">${escapeHtml(w.heading)}</h2>
                <p>${escapeHtml(w.about)}</p>
                <p>${escapeHtml(w.keep)}</p>
              </div>
              ${board}
            </div>
          </section>
          <section class="glass-panel small-more">
            <h2 class="player-section-subhead">${escapeHtml(w.more)}</h2>
            <div class="starters-row">${others.map(starterCard).join('')}</div>
          </section>`;
}

/** The same for search engines. `site` is the site's address without a slash at the end. */
export function smallSchema(id, w, { site, locale = 'en' }) {
  const s = STARTERS.find((x) => x.id === id);
  const url = `${site}${locale === 'en' ? '' : `/${locale}`}${smallPath(id)}`;
  return {
    '@context': 'https://schema.org',
    '@type': ['WebApplication', 'VideoGame'],
    '@id': `${url}#game`,
    name: s.title,
    description: w.about,
    url,
    image: `${site}/starters/${id}.webp`,
    applicationCategory: 'GameApplication',
    operatingSystem: 'Web Browser',
    gamePlatform: ['Web Browser', 'Desktop', 'Mobile'],
    playMode: /^kind_(li|board|flip|three|ships|ludo)/.test(s.kind) ? ['SinglePlayer', 'MultiPlayer'] : 'SinglePlayer',
    inLanguage: locale,
    offers: { '@type': 'Offer', price: '0.00', priceCurrency: 'USD' },
    author: { '@type': 'Organization', name: 'NexoraPlay' }
  };
}

/** The page as a search engine or a slow phone first gets it, before the game itself is there. */
export function smallFrame(id, w) {
  const s = STARTERS.find((x) => x.id === id);
  return `
        <div class="page-container player-wrapper">
          <h1 class="player-title">${escapeHtml(s.title)}</h1>
          <p class="player-sheet-body">${escapeHtml(rt(s.kind))}</p>
          <img class="small-first" src="/starters/${id}.webp" alt="" width="480" height="300" fetchpriority="high">
          ${aboutSmall(id, w)}
        </div>`;
}

/**
 * The game's own sentences in the reader's language. The files stay plain English code, made to be read and
 * changed; each entry of `texts` is a piece of that code with its quotes on, and what stands there instead.
 */
export function inWords(html, texts, locale) {
  if (!texts) return html;
  return Object.entries(texts).reduce((code, [english, own]) => code.split(english).join(own), html).replace('<html lang="en">', `<html lang="${locale}">`);
}

export async function loadStarter(starter, coming = null) {
  const [res, words] = await Promise.all([fetch(`/starters/${starter.id}.txt`), coming]);
  if (!res.ok) throw new Error('starter');
  const html = inWords(await res.text(), words?.texts, i18n.currentLocale);
  return { id: PATH + starter.id, title: starter.title, author: 'NexoraPlay', html, byteSize: html.length, source: 'starter' };
}

/** One of them as a card, by its own id or by the one its address has. */
export function starterCard({ id }) {
  const s = STARTERS.find((x) => x.id === id || PATH + x.id === id);
  return `
          <a class="starter-card" href="${smallPath(s.id)}" data-link aria-label="${escapeAttribute(`${s.title}, ${rt(s.kind)}`)}">
            <img src="/starters/${s.id}.webp" alt="" width="480" height="300" loading="lazy" decoding="async">
            <span class="starter-name">${escapeHtml(s.title)}</span>
            <span class="starter-kind">${escapeHtml(rt(s.kind))}</span>
          </a>`;
}

/** The small games of one kind as a row under the larger ones; '' where there are none. */
export function smallRow(category) {
  const own = SMALL_GAMES.filter((g) => g.category === category);
  return own.length ? `
        <section class="search-small" aria-labelledby="small-row-title">
          <h2 id="small-row-title" class="category-more-title">${escapeHtml(i18n.t('pages.search_small'))}</h2>
          <div class="starters-row">${own.map(starterCard).join('')}</div>
        </section>` : '';
}

/** All of them for somebody who wants to play right now, the ones that everybody knows first. */
export function smallShelf() {
  return `
        <section class="home-small" aria-labelledby="home-small-title">
          <div class="section-title"><h2 class="section-title-group" id="home-small-title">${escapeHtml(i18n.t('pages.search_small'))}</h2></div>
          <p class="home-built-sub">${escapeHtml(i18n.t('pages.small_sub', { count: STARTERS.length }))}</p>
          <div class="starters-row">${[...new Set([...lately(), ...KNOWN.map((id) => STARTERS.find((s) => s.id === id)), ...STARTERS])].map(starterCard).join('')}</div>
          <a class="home-build-all" href="/mini" data-link>${escapeHtml(i18n.t('pages.mini_all'))}</a>
        </section>`;
}

/** @param {{ panel?: boolean }} [how] on a panel of its own, for pages with nothing to list yet */
export function renderStarters({ panel = false } = {}) {
  const row = `
    <section class="starters" aria-labelledby="starters-title">
      <h3 class="starters-title" id="starters-title">${escapeHtml(rt('starters_title'))}</h3>
      <p class="starters-body">${escapeHtml(rt('starters_body'))}</p>
      <div class="starters-row">
        ${STARTERS.slice(0, panel ? 8 : 4).map(starterCard).join('')}
      </div>
    </section>`;
  return panel ? `<div class="glass-panel starters-panel">${row.replaceAll('h3', 'h2')}</div>` : row;
}
