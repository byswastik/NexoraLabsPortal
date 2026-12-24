/**
 * `/night`: game night for two people at one screen. Names and faces, a line-up of three, five or
 * seven rounds, the score between them, and the winner at the end (components/gameNight.js).
 */
import { GAMES_DATABASE } from '../metadata/games-db.js';
import { updatePageSEO } from '../metadata/seo-manager.js';
import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { i18n } from '../utils/i18n.js';
import { fireConfetti } from '../utils/confetti.js';
import { heroPicture } from '../utils/playerProfile.js';
import { sharePicture } from '../components/sharePicture.js';
import { nightDots, roundName } from '../components/NightBar.js';
import {
  LENGTHS, NAME_MAX, TOGETHER, cleanName, clearNight, countNight, current, deal, isTurns, loadNight, newNight, nightsWon, points, roundLink, saveNight, swapGame, winner
} from '../components/gameNight.js';

const nt = (key, params) => i18n.t(`night.${key}`, params);
const number = (n) => i18n.formatNumber(Number(n) || 0);
const gameOf = (id) => GAMES_DATABASE.find((g) => g.id === id);
const artOf = (id) => (TOGETHER.includes(id) ? `/duo/${id}.webp` : String(gameOf(id)?.thumbnail || '').replace(/\.webp$/, '-lg.webp'));
const FACES = GAMES_DATABASE.map((g) => g.id);

export class NightView {
  constructor() {
    this.night = loadNight();
    if (this.night?.done) countNight(this.night);
    this._fresh();
  }

  /** What the form starts with: last time's names and faces, or two heroes picked at random. */
  _fresh() {
    const last = this.night, a = Math.floor(Math.random() * FACES.length);
    const faces = last?.faces.every((f) => FACES.includes(f)) ? last.faces : [FACES[a], FACES[(a + 3 + Math.floor(Math.random() * 9)) % FACES.length]];
    this.form = { names: last ? [...last.names] : ['', ''], faces: [...faces], length: last?.length || 5 };
    this.form.rounds = deal(this.form.length);
  }

  async render() {
    return `<div class="page-container night-page" id="night-page">${this._body()}</div>`;
  }

  _body() {
    if (!this.night) return this._setup();
    return this.night.done ? this._finale() : this._board();
  }

  _lineUp(rounds, night = null) {
    return `
      <ol class="night-rounds">
        ${rounds.map((r, i) => {
          const won = r.won === 0 || r.won === 1 ? r.won : null, now = night && !night.done && i === night.at;
          return `
          <li class="night-round${now ? ' is-now' : ''}${r.won !== null ? ' is-played' : ''}">
            <img src="${escapeAttribute(artOf(r.game))}" alt="" width="640" height="400" loading="lazy" decoding="async">
            <span class="night-round-n">${escapeHtml(night && i >= night.length ? nt('decider') : number(i + 1))}</span>
            <span class="night-round-copy"><b>${escapeHtml(gameOf(r.game)?.title || r.game)}</b><small>${escapeHtml(
              r.won === 2 ? nt('drawn') : won !== null ? nt('won_by', { name: night.names[won] }) : nt(isTurns(r) ? 'in_turns' : 'together'))}</small></span>
            ${won !== null ? `<span class="night-face" data-p="${won}">${heroPicture(night.faces[won], 40)}</span>` : ''}
          </li>`;
        }).join('')}
      </ol>`;
  }

  _setup() {
    const f = this.form;
    const player = (p) => `
      <div class="night-player" data-p="${p}">
        <button type="button" class="night-face" data-p="${p}" data-next-face="${p}" aria-label="${escapeAttribute(nt('face', { name: nt('player', { n: number(p + 1) }) }))}">${heroPicture(f.faces[p], 112)}<span class="night-face-turn" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 1 0-2.3 6.3"/><path d="M20 4v7h-7"/></svg></span></button>
        <label class="night-name"><span>${escapeHtml(nt('player', { n: number(p + 1) }))}</span>
          <input type="text" data-name="${p}" maxlength="${NAME_MAX}" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" placeholder="${escapeAttribute(nt('name'))}" value="${escapeAttribute(f.names[p])}"></label>
      </div>`;
    return `
      <header class="night-head">
        <h1>${escapeHtml(nt('title'))}</h1>
        <p>${escapeHtml(nt('sub'))}</p>
      </header>
      <form class="night-form" id="night-form">
        <div class="night-players">${player(0)}<span class="night-versus" aria-hidden="true">VS</span>${player(1)}</div>
        <fieldset class="night-lengths"><legend>${escapeHtml(nt('rounds'))}</legend>
          ${LENGTHS.map((n) => `<label><input type="radio" name="length" value="${n}"${n === f.length ? ' checked' : ''}><span>${escapeHtml(nt('best_of', { count: number(n) }))}</span></label>`).join('')}
        </fieldset>
        <div class="night-lineup-head">
          <h2>${escapeHtml(nt('lineup'))}</h2>
          <button type="button" class="btn-cyber-outline" data-shuffle>${escapeHtml(nt('shuffle'))}</button>
        </div>
        <div id="night-lineup">${this._lineUp(f.rounds)}</div>
        <button type="submit" class="btn-cyber night-start">${escapeHtml(nt('start'))}</button>
      </form>`;
  }

  _sides(night, size) {
    const [a, b] = points(night), won = winner(night);
    const side = (p) => `<span class="night-side${won === p ? ' is-winner' : ''}"><span class="night-face" data-p="${p}">${heroPicture(night.faces[p], size)}</span><b>${escapeHtml(night.names[p])}</b></span>`;
    return `<div class="night-board">${side(0)}<span class="night-score"><b>${number(a)}</b><i>:</i><b>${number(b)}</b></span>${side(1)}</div>`;
  }

  _board() {
    const { night } = this, r = current(night);
    return `
      <header class="night-head"><h1>${escapeHtml(nt('title'))}</h1><p>${escapeHtml(roundName(night))} · ${escapeHtml(gameOf(r.game)?.title || r.game)}</p></header>
      ${this._sides(night, 112)}
      ${nightDots(night)}
      <div class="night-actions">
        <a class="btn-cyber night-start" href="${escapeAttribute(roundLink(r))}" data-link>${escapeHtml(night.at >= night.length ? nt('play_decider') : nt('play', { n: number(night.at + 1) }))}</a>
        ${r.scores.every((s) => s === null) ? `<button type="button" class="btn-cyber-outline" data-swap>${escapeHtml(nt('swap'))}</button>` : ''}
        <button type="button" class="btn-cyber-outline" data-new>${escapeHtml(nt('again'))}</button>
      </div>
      ${this._lineUp(night.rounds, night)}`;
  }

  _finale() {
    const { night } = this, won = winner(night), nights = nightsWon(night.names);
    return `
      <header class="night-head night-head--won" data-p="${won}">
        <p>${escapeHtml(nt('title'))}</p>
        <h1>${escapeHtml(nt('wins', { name: night.names[won] }))}</h1>
      </header>
      ${this._sides(night, 144)}
      ${nights[0] + nights[1] > 1 ? `<p class="night-tally">${escapeHtml(nt('tally', { a: night.names[0], x: number(nights[0]), b: night.names[1], y: number(nights[1]) }))}</p>` : ''}
      <div class="night-actions">
        <button type="button" class="btn-cyber night-start" data-rematch>${escapeHtml(nt('rematch'))}</button>
        <button type="button" class="btn-cyber-outline" data-share>${escapeHtml(nt('share'))}</button>
        <button type="button" class="btn-cyber-outline" data-new>${escapeHtml(nt('again'))}</button>
      </div>
      ${this._lineUp(night.rounds, night)}`;
  }

  _paint() {
    const page = document.getElementById('night-page');
    if (page) page.innerHTML = this._body();
  }

  _readForm(page) {
    for (const p of [0, 1]) this.form.names[p] = page.querySelector(`[data-name="${p}"]`)?.value ?? this.form.names[p];
  }

  _begin(night) {
    this.night = saveNight(night);
    this._paint();
    const top = document.querySelector('.main-viewport');
    if (top) top.scrollTop = 0;
    document.querySelector('#night-page .night-start')?.focus({ preventScroll: true });
  }

  init() {
    updatePageSEO(nt('seo_title'), nt('seo_desc'));
    const page = document.getElementById('night-page');
    if (!page) return;
    if (this.night?.done) fireConfetti({ count: 160, spread: 120 });
    page.addEventListener('change', (e) => {
      if (e.target.name !== 'length') return;
      this.form.length = Number(e.target.value);
      this.form.rounds = deal(this.form.length);
      page.querySelector('#night-lineup').innerHTML = this._lineUp(this.form.rounds);
    });
    page.addEventListener('submit', (e) => {
      e.preventDefault();
      this._readForm(page);
      const f = this.form, names = f.names.map((n, p) => cleanName(n, nt('player', { n: number(p + 1) })));
      if (names[0].toLocaleLowerCase() === names[1].toLocaleLowerCase()) names[1] = cleanName(`${Array.from(names[1]).slice(0, NAME_MAX - 2).join('')} 2`);
      this._begin(newNight({ ...f, names }));
    });
    page.addEventListener('click', (e) => {
      const on = (what) => e.target.closest?.(`[${what}]`);
      const turn = on('data-next-face');
      if (turn) {
        const p = Number(turn.dataset.nextFace), f = this.form.faces;
        do { f[p] = FACES[(FACES.indexOf(f[p]) + 1) % FACES.length]; } while (f[p] === f[1 - p]);
        turn.querySelector('img').src = `/avatars/${f[p]}.webp`;
      } else if (on('data-shuffle')) {
        this.form.rounds = deal(this.form.length);
        page.querySelector('#night-lineup').innerHTML = this._lineUp(this.form.rounds);
      } else if (on('data-swap')) {
        this._begin(swapGame(this.night));
      } else if (on('data-rematch')) {
        this._begin(newNight({ names: this.night.names, faces: this.night.faces, length: this.night.length }));
      } else if (on('data-new')) {
        this._fresh();
        this.night = null;
        clearNight();
        this._paint();
      } else if (on('data-share')) this._share();
    });
  }

  /** The end of the night as a picture: both faces, the score and every round. */
  async _share() {
    const { night } = this, won = winner(night), [a, b] = points(night), W = 1200, H = 860;
    const load = (src) => new Promise((done) => { const img = new Image(); img.onload = () => done(img); img.onerror = () => done(null); img.src = src; });
    const faces = await Promise.all(night.faces.map((f) => load(`/avatars/${f}.webp`)));
    const canvas = document.createElement('canvas'), c = canvas.getContext('2d');
    canvas.width = W; canvas.height = H;
    const sky = c.createLinearGradient(0, 0, W, 0);
    sky.addColorStop(0, '#6d1f2f'); sky.addColorStop(0.5, '#1a1330'); sky.addColorStop(1, '#123f6e');
    c.fillStyle = sky; c.fillRect(0, 0, W, H);
    const font = (size, weight = 800) => { c.font = `${weight} ${size}px "Plus Jakarta Sans", system-ui, sans-serif`; };
    c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.direction = i18n.isRTL() ? 'rtl' : 'ltr';
    c.fillStyle = '#d9cfee'; font(32, 700); c.fillText(nt('title'), W / 2, 86, 900);
    c.fillStyle = '#ffffff'; font(68); c.fillText(nt('wins', { name: night.names[won] }), W / 2, 166, 1100);
    [0, 1].forEach((p) => {
      const x = p ? W - 285 : 285, y = 380, r = won === p ? 138 : 112;
      c.fillStyle = p ? '#2fa8ff' : '#ff5a4a'; c.beginPath(); c.arc(x, y, r + 10, 0, 7); c.fill();
      if (faces[p]) { c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.clip(); c.drawImage(faces[p], x - r, y - r, r * 2, r * 2); c.restore(); }
      c.fillStyle = '#ffffff'; font(44); c.fillText(night.names[p], x, 592, 460);
    });
    font(150); c.direction = 'ltr'; c.fillStyle = '#ffffff'; c.fillText(`${number(a)} : ${number(b)}`, W / 2, 430, 300);
    const played = night.rounds.filter((r) => r.won !== null), step = Math.min(120, 1040 / played.length);
    const arts = await Promise.all(played.map((r) => load(artOf(r.game))));
    played.forEach((r, i) => {
      const w = step - 16, x = W / 2 - (played.length * step) / 2 + i * step + 8, y = 652, h = w * 0.625;
      c.fillStyle = r.won === 2 ? '#8b83a3' : r.won ? '#2fa8ff' : '#ff5a4a'; c.fillRect(x - 5, y - 5, w + 10, h + 10);
      if (arts[i]) { const s = Math.min(arts[i].width / 1.6, arts[i].height); c.drawImage(arts[i], (arts[i].width - s * 1.6) / 2, (arts[i].height - s) / 2, s * 1.6, s, x, y, w, h); }
    });
    c.fillStyle = '#c9c2e6'; font(28, 700); c.fillText(`${location.host}/night`, W / 2, 806, 900);
    sharePicture(canvas, { file: 'NexoraPlay-game-night.png', title: nt('title'), text: `${nt('wins', { name: night.names[won] })} ${a}:${b} ${location.origin}/night`, saved: i18n.t('built.saved') });
  }
}
