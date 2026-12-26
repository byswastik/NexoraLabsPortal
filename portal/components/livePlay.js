/**
 * "Play a friend online" on a game's page: the window that makes or answers the link, and, once the two are
 * connected, the strip above the game and the card for when the friend is gone. The line itself is liveLine.js.
 */
import { copyText } from '../utils/clipboard.js';
import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { FocusTrap, announcer } from '../utils/a11y.js';
import { getPlayerName, setPlayerName } from '../creator/creatorIdentity.js';
import { i18n } from '../utils/i18n.js';
import { qrSvg } from '../utils/qr.js';
import { showToast } from './Toast.js';
import { GAMES_DATABASE } from '../metadata/games-db.js';
import { canPlayLive, invitedTo, isLiveGame, LIVE_GAMES, liveMove } from './liveGames.js';
import { enterRoom, openRoom } from './liveLine.js';

const lt = (key, params) => i18n.t(`live.${key}`, params);
const named = (name) => ({ name: `\u2068${name}\u2069` });
const CHEERS = ['\u{1F44F}', '\u{1F602}', '\u{1F631}', '\u{1F525}', '\u{1F44B}'];
const tidy = (name) => String(name || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 24);

/** What a game page holds on to while a friend is invited or playing. One per page. */
export class LivePlay {
  /** view: a game's page, or a stand-in for the page of a game somebody made (creator/liveMade.js). */
  constructor(view) {
    this.view = view;
    this.room = null;
    this.line = null;
    this.names = null;
    this.seat = 0;
  }

  /** `&live=…&p1=…&p2=…` for the game's own address, while the line stands. */
  get address() {
    return this.line ? `&live=${this.seat}&p1=${encodeURIComponent(this.names[0])}&p2=${encodeURIComponent(this.names[1])}` : '';
  }

  // ── The window ──
  open(code = '') {
    if (this.sheet) return;
    const el = document.createElement('div');
    el.className = 'cartridge-modal-overlay creator-sheet-overlay';
    el.id = 'live-sheet';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-labelledby', 'live-title');
    el.innerHTML = `
      <div class="creator-sheet live-sheet">
        <div class="creator-sheet-head">
          <h2 id="live-title">${escapeHtml(code ? lt('invited', { game: this.view.game.title }) : lt('title'))}</h2>
          <button type="button" class="close-btn" data-live-close aria-label="${escapeAttribute(i18n.t('common.close'))}">&times;</button>
        </div>
        <div id="live-body"></div>
        <p class="creator-sheet-status" id="live-status" role="status" aria-live="polite"></p>
      </div>`;
    document.body.appendChild(el);
    this.sheet = el;
    this.code = code;
    el.addEventListener('click', (e) => { if (e.target === el || e.target.closest('[data-live-close]')) this.closeSheet(); else this._press(e); });
    el.addEventListener('submit', (e) => { e.preventDefault(); this._go(); });
    this._trap = new FocusTrap(el, { initialFocus: () => el.querySelector('#live-name, [data-live-close]'), onEscape: () => this.closeSheet(), returnFocus: true });
    if (!canPlayLive()) { this._body(`<p class="creator-sheet-lede">${escapeHtml(lt('unable'))}</p>`); }
    else this._form();
    this._trap.activate();
  }

  _body(html) { const b = this.sheet?.querySelector('#live-body'); if (b) b.innerHTML = html; }

  _status(text, kind = 'info') {
    const s = this.sheet?.querySelector('#live-status');
    if (!s) return;
    s.textContent = text; s.dataset.kind = kind;
    if (text) announcer.announce(text, kind === 'error' ? 'assertive' : 'polite');
  }

  _form() {
    this._body(`
      <form class="crew-form">
        <p class="creator-sheet-lede">${escapeHtml(this.code ? lt('invited_lede') : lt('lede', { game: this.view.game.title }))}</p>
        <label class="creator-field">
          <span class="creator-field-label">${escapeHtml(lt('name'))}</span>
          <input type="text" id="live-name" maxlength="14" required dir="auto" autocomplete="nickname" value="${escapeAttribute(getPlayerName().slice(0, 14))}">
        </label>
        <button type="submit" class="btn-cyber">${escapeHtml(this.code ? lt('join') : lt('make'))}</button>
        <p class="creator-sheet-fineprint">${escapeHtml(lt('direct'))}</p>
      </form>`);
  }

  async _go() {
    const field = this.sheet?.querySelector('#live-name');
    const me = tidy(field?.value);
    if (!me) { field?.focus(); return; }
    this.me = setPlayerName(me) || me;
    const button = this.sheet.querySelector('button[type="submit"]');
    button.disabled = true;
    this._status('');
    if (this.code) return this._join();
    const room = await openRoom(this.view.game.id, this.me);
    if (!this.sheet) { room.shut?.(); return; }
    if (room.error) { button.disabled = false; this._status(room.error, 'error'); return; }
    this.room = room;
    this._invite();
    this._await();
  }

  get link() {
    const lang = i18n.getLocale();
    return `${this.view.livePath || `${location.origin}${lang === 'en' ? '' : `/${lang}`}/game/${this.view.game.id}`}?live=${this.room.code}`;
  }

  _invite() {
    const url = this.link;
    this._body(`
      <p class="creator-sheet-lede">${escapeHtml(lt('send'))}</p>
      <div class="live-link"><input type="text" readonly value="${escapeAttribute(url)}" aria-label="${escapeAttribute(lt('link'))}" dir="ltr"><button type="button" class="btn-cyber-outline" data-live-copy>${escapeHtml(lt('copy'))}</button></div>
      ${typeof navigator.share === 'function' ? `<button type="button" class="btn-cyber" data-live-share>${escapeHtml(lt('share'))}</button>` : ''}
      <div class="live-scan"><div class="phone-code-card">${qrSvg(url) || ''}</div><p>${escapeHtml(lt('scan'))}</p></div>
      <p class="live-wait"><i aria-hidden="true"></i><span>${escapeHtml(lt('waiting'))}</span></p>`);
  }

  async _press(e) {
    if (e.target.closest('[data-live-copy]')) showToast(await copyText(this.link) ? lt('copied') : this.link);
    else if (e.target.closest('[data-live-share]')) navigator.share({ title: this.view.game.title, text: lt('dare', { name: this.me, game: this.view.game.title }), url: this.link }).catch(() => {});
    else if (e.target.closest('[data-live-again]')) { this.code = ''; const t = this.sheet?.querySelector('#live-title'); if (t) t.textContent = lt('title'); this._status(''); this._form(); }
    else if (e.target.closest('[data-live-retry]')) { this._status(''); this._form(); }
  }

  _say(text) { const s = this.sheet?.querySelector('.live-wait span'); if (s) s.textContent = text; }

  async _await() {
    const room = this.room;
    const come = await room.guest({
      onCome: (name) => this._say(lt('coming', named(tidy(name) || lt('friend')))),
      onMiss: () => { this._say(lt('waiting')); this._status(lt('blocked'), 'error'); }
    });
    if (this.room !== room) { come?.line.close(); return; }
    if (!come) { this.room = null; if (this.sheet) { this._body(''); this._over('over'); } else this._gone('over'); return; }
    if (!this.view.livePath) come.line.say({ go: this.view.game.id }); // the link may be older than the game they play now
    this._begin(come.line, 0, [this.me, tidy(come.name) || lt('friend')]);
  }

  async _join() {
    this._body(`<p class="live-wait"><i aria-hidden="true"></i><span>${escapeHtml(lt('ringing'))}</span></p>`);
    const call = this.call = enterRoom(this.code, this.me);
    const got = await call.done;
    if (this.call !== call) { got.line?.close(); return; }
    this.call = null;
    if (got.error) { this._over(got.error); return; }
    this._begin(got.line, 1, [tidy(got.name) || lt('friend'), this.me]);
  }

  /** The window's last word when it came to nothing. */
  _over(why) {
    if (why === 'stopped') return;
    const text = lt(['over', 'blocked', 'away'].includes(why) ? why : 'offline');
    this._body(`<p class="creator-sheet-lede">${escapeHtml(text)}</p>
      <div class="live-actions">${why === 'over' ? '' : `<button type="button" class="btn-cyber" data-live-retry>${escapeHtml(lt('retry'))}</button>`}
      <button type="button" class="${why === 'over' ? 'btn-cyber' : 'btn-cyber-outline'}" data-live-again>${escapeHtml(lt('make'))}</button></div>`);
    announcer.announce(text, 'assertive');
  }

  closeSheet(keep = false) {
    if (!this.sheet) return;
    this._trap?.deactivate(); this._trap = null;
    this.sheet.remove(); this.sheet = null;
    if (keep) return;
    this.call?.stop(); this.call = null;
    this.room?.shut(); this.room = null;
    this.view.focusGameFrame?.();
  }

  // ── The two are connected ──
  _begin(line, seat, names) {
    this.closeSheet(true);
    this._hold(line, seat, names);
    this._cover?.remove();
    this.show();
    this.view.currentSessionSeed = this.room?.code || this.code || this.view.currentSessionSeed;
    this._restart();
    announcer.announce(lt('with', named(names[1 - seat])), 'polite');
  }

  /** Which game a word belongs to, so that the last words of one never reach the next. */
  get _tag() { return this.view.livePath ? undefined : LIVE_GAMES.indexOf(this.view.game.id); }

  /** The line is this page's now, and so is every word that comes over it. */
  _hold(line, seat, names) {
    this.line = line; this.seat = seat; this.names = names;
    this._ready = false; this._queue = [];
    line.onend = (why) => this._end(why);
    line.listen((word) => this._hear(word));
  }

  _hear(word) {
    if (Number.isInteger(word.e)) this._cheer(word.e, true);
    if (typeof word.go === 'string') { this._follow(word.go, word.g); return; }
    if (!word.m || (word.g !== undefined && word.g !== this._tag)) return; // still from the game before
    if (this.view.hearLive) this.view.hearLive(word.m); else if (this._ready) this._toGame({ m: word.m }); else this._queue.push(word.m);
  }

  show() {
    this._strip();
    document.body.classList.add('is-live');
  }

  // ── On to another game, without a new link ──
  _choose() {
    if (this.sheet || !this.line) return;
    const el = document.createElement('div');
    el.className = 'cartridge-modal-overlay creator-sheet-overlay';
    el.id = 'live-sheet';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-labelledby', 'live-title');
    const games = LIVE_GAMES.filter((id) => id !== this.view.game.id).map((id) => GAMES_DATABASE.find((g) => g.id === id)).filter(Boolean);
    el.innerHTML = `
      <div class="creator-sheet live-sheet">
        <div class="creator-sheet-head">
          <h2 id="live-title">${escapeHtml(lt('next'))}</h2>
          <button type="button" class="close-btn" data-live-close aria-label="${escapeAttribute(i18n.t('common.close'))}">&times;</button>
        </div>
        <div class="live-next">${games.map((g) => `<button type="button" data-live-go="${escapeAttribute(g.id)}"><img src="/avatars/${escapeAttribute(g.id)}.webp" alt="" width="44" height="44"><span>${escapeHtml(g.title)}</span></button>`).join('')}</div>
      </div>`;
    el.addEventListener('click', (e) => {
      const go = e.target.closest('[data-live-go]');
      if (go) { const id = go.dataset.liveGo; this._shutChoice(); this.line?.say({ go: id, g: this._tag }); this._move(id); } else if (e.target === el || e.target.closest('[data-live-close]')) this._shutChoice();
    });
    document.body.appendChild(el);
    this.sheet = el;
    this._trap = new FocusTrap(el, { initialFocus: () => el.querySelector('[data-live-go]'), onEscape: () => this._shutChoice(), returnFocus: true });
    this._trap.activate();
  }

  _shutChoice() {
    this._trap?.deactivate(); this._trap = null;
    this.sheet?.remove(); this.sheet = null;
    this.view.focusGameFrame?.();
  }

  /**
   * The friend picked, from the game with the number `from`. Is that not the game open here, both picked at
   * once: then the choice of whoever made the link holds.
   */
  _follow(id, from) {
    if (this.view.livePath || !isLiveGame(id) || id === this.view.game.id) return;
    if (this.seat === 0 && from !== undefined && from !== this._tag) { this.line?.say({ go: this.view.game.id }); return; }
    const game = GAMES_DATABASE.find((g) => g.id === id);
    showToast(lt('picked', { ...named(this.names[1 - this.seat]), game: game?.title || '' }));
    this._move(id);
  }

  _move(id) {
    const router = this.view.router;
    if (!this.line || !router?.navigateTo) return;
    const { line, room, code, seat, names, me } = this;
    if (this.sheet) this._shutChoice();
    this.line = null; this.room = null; // the page that closes now has nothing left to hang up
    const early = [];
    let gone = '';
    line.listen((word) => early.push(word));
    line.onend = (why) => { gone = why; };
    const late = setTimeout(() => { liveMove.take = null; line.close('left'); room?.shut(); }, 20_000);
    liveMove.take = (view) => {
      if (view.game?.id !== id) return null;
      clearTimeout(late);
      liveMove.take = null;
      const next = new LivePlay(view);
      Object.assign(next, { room, code, me });
      next._hold(line, seat, names);
      if (gone) queueMicrotask(() => next._end(gone));
      setTimeout(() => early.forEach((word) => next._hear(word)), 0);
      setTimeout(() => { if (next.line && !next._bar) next.dispose(); }, 15_000); // that page never came to be
      return next;
    };
    router.navigateTo(router.localizePath?.(`/game/${id}`) || `/game/${id}`);
  }

  /** The game starts anew at its live address. A page that is still opening it gets the address a moment later. */
  async _restart() {
    const v = this.view;
    if (v.beginLive) { v.beginLive(); return; }
    for (let i = 0; i < 50 && (v.isMounting || v.isReloading || v._isTearingDown); i++) await new Promise((r) => setTimeout(r, 100));
    this.starting = true;
    v.reloadGame();
    this.starting = false;
  }

  _toGame(payload) {
    const v = this.view;
    v.iframeElement?.contentWindow?.postMessage({ type: 'NEXORA_LIVE', payload, nonce: v.sessionNonce }, '*');
  }

  /** What the game says: that it listens now, or a word for the other side. */
  fromGame(payload) {
    if (!this.line) return;
    if (payload.ready) { this._ready = true; this._queue.splice(0).forEach((m) => this._toGame({ m })); return; }
    if (payload.leave) { this.leave(); return; }
    if (!payload.m || typeof payload.m !== 'object') return;
    this.line.say({ m: payload.m, g: this._tag }, payload.fast === true);
  }

  say(m, fast = false) { this.line?.say({ m }, fast); }

  _strip() {
    this._bar?.remove();
    const bar = this._bar = document.createElement('div');
    bar.className = 'night-strip live-strip';
    bar.innerHTML = `<span class="live-on"><i aria-hidden="true"></i>${escapeHtml(lt('with', named(this.names[1 - this.seat])))}</span>
      <span class="live-cheers" role="group" aria-label="${escapeAttribute(lt('cheer'))}">${CHEERS.map((c, i) => `<button type="button" data-cheer="${i}" aria-label="${c}">${c}</button>`).join('')}</span>
      ${this.view.livePath ? '' : `<button type="button" class="night-leave live-other" aria-label="${escapeAttribute(lt('other'))}"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/></svg><span>${escapeHtml(lt('other'))}</span></button>`}
      <button type="button" class="night-leave" data-live-leave>${escapeHtml(lt('leave'))}</button>`;
    bar.addEventListener('click', (e) => {
      const cheer = e.target.closest('[data-cheer]');
      if (cheer) { this._cheer(Number(cheer.dataset.cheer), false); this.view.focusGameFrame?.(); } else if (e.target.closest('.live-other')) this._choose(); else if (e.target.closest('[data-live-leave]')) this.leave();
    });
    // A game somebody made has a bar of its own above it, with the word on passwords
    document.querySelector('.back-btn-container, .cartridge-top-bar')?.append(bar);
    const small = document.querySelector('.pocket-hud-title');
    if (small) small.textContent = lt('with', named(this.names[1 - this.seat]));
  }

  /** A face that floats up over the game, on both devices: the friend's on the right, yours on the left. */
  _cheer(i, theirs) {
    const now = Date.now(), lane = theirs ? '_heardAt' : '_saidAt';
    if (!CHEERS[i] || now - (this[lane] || 0) < 350) return;
    this[lane] = now;
    if (!theirs) this.line?.say({ e: i });
    const over = document.getElementById(this.view.livePath ? 'cartridge-viewport-frame' : 'player-viewport-frame');
    if (!over) return;
    const face = document.createElement('span');
    face.className = `live-cheer${theirs ? ' is-theirs' : ''}`;
    face.textContent = CHEERS[i];
    face.setAttribute('aria-hidden', 'true');
    face.addEventListener('animationend', () => face.remove());
    setTimeout(() => face.remove(), 2600);
    over.append(face);
  }

  _end(why) {
    if (!this.line) return;
    if (this.sheet) this._shutChoice();
    this.line = null;
    if (this.view.endLive) this.view.endLive(); else this._toGame({ end: true });
    this._bar?.remove(); this._bar = null;
    document.body.classList.remove('is-live');
    if (this.view._isDisposed || why === 'left') return;
    this._gone(why);
    // The host's link still opens the room: a friend whose train went through a tunnel is let in again
    if (this.room) this._await();
  }

  _gone(why) {
    const host = this.seat === 0, other = named(this.names?.[1 - this.seat] || lt('friend'));
    const cover = this._cover = document.createElement('div');
    cover.className = 'night-cover live-cover';
    cover.setAttribute('role', 'dialog');
    const head = why === 'over' ? lt('over') : lt(why === 'gone' ? 'left' : 'lost', other);
    cover.setAttribute('aria-label', head);
    cover.innerHTML = `<div class="night-card">
      <h2 class="night-line">${escapeHtml(head)}</h2>
      ${why === 'over' ? '' : `<p class="night-sub">${escapeHtml(lt(host ? 'may_return' : 'may_go_back', other))}</p>`}
      ${host || why === 'over' ? '' : `<button type="button" class="btn-cyber night-go" data-live-back>${escapeHtml(lt('back_in'))}</button>`}
      <button type="button" class="${host ? 'btn-cyber night-go' : 'night-leave'}" data-live-alone>${escapeHtml(lt('alone'))}</button></div>`;
    cover.addEventListener('click', (e) => {
      if (e.target.closest('[data-live-back]')) { this.open(this.code); this._go(); } else if (e.target.closest('[data-live-alone]')) this.leave();
    });
    document.getElementById(this.view.livePath ? 'cartridge-viewport-frame' : 'player-viewport-frame')?.append(cover);
    cover.querySelector('button')?.focus({ preventScroll: true });
    announcer.announce(head, 'assertive');
  }

  /** Back to the game as it is for one. */
  leave() {
    const line = this.line;
    document.body.classList.remove('is-live');
    this.line = null;
    line?.close('left');
    this.room?.shut(); this.room = null;
    this.call?.stop(); this.call = null;
    this._bar?.remove(); this._bar = null;
    this._cover?.remove(); this._cover = null;
    if (invitedTo()) try { history.replaceState(history.state, '', location.pathname); } catch (_) { /* the link stays in the bar */ }
    this.code = '';
    if (this.view.endLive) this.view.endLive();
    else if (!this.view._isDisposed) this.view.reloadGame();
  }

  dispose() {
    this.closeSheet();
    document.body.classList.remove('is-live');
    const line = this.line;
    this.line = null;
    line?.close('left');
    this.room?.shut(); this.room = null;
    this._bar?.remove(); this._cover?.remove();
  }
}
