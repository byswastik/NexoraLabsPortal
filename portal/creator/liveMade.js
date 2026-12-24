/**
 * Live play for the games people made: what `NexoraCartridge.live` in the frame (cartridgeValidator.js) asks
 * for. The window, the link and the line are those of our own games (components/livePlay.js); here is only
 * what a game nobody wrote for this needs: rounds. Both sides start each round with the same number, a word
 * from an earlier round never reaches a later one, and a game that reloads itself takes the friend along.
 */
import { LivePlay } from '../components/livePlay.js';

/** Which of two rounds counts: the later one; of two begun at once, that of the one who invited. */
export const newer = (a, b) => !b || a.n > b.n || (a.n === b.n && a.by < b.by);
const nameOf = (round) => `${round.n}.${round.by}`;
const isRound = (r) => r && Number.isInteger(r.n) && r.n > 0 && r.n < 1e6 && (r.by === 0 || r.by === 1) && Number.isInteger(r.seed);

export class MadeLive {
  /** @param {{ id: string, title: string, link: string, post: (payload: object) => void, focus: () => void }} page */
  constructor(page) {
    this.page = page;
    this.game = { id: page.id, title: page.title };
    this.livePath = page.link;
    this._isDisposed = false;
    this.round = null;
    this.play = new LivePlay(this);
  }

  get on() { return Boolean(this.play.line); }
  open(code = '') { if (!this.on) this.play.open(code); }
  focusGameFrame() { this.page.focus(); }

  // ── What the window and the line say ──
  beginLive() {
    this.round = null;
    if (this.play.seat === 0) this._begin(1);
  }

  hearLive(m) {
    if (isRound(m.r)) {
      if (newer(m.r, this.round)) { this.round = m.r; this._tell(); }
    } else if (typeof m.s === 'string' && this.round && m.k === nameOf(this.round)) this.page.post({ say: m.s, round: m.k });
  }

  endLive() {
    this.round = null;
    this.page.post({ end: true });
  }

  _begin(n) {
    this.round = { n, by: this.play.seat, seed: crypto.getRandomValues(new Uint32Array(1))[0] >>> 1 };
    this.play.say({ r: this.round });
    this._tell();
  }

  _tell() {
    this.toldAt = Date.now();
    this.told = this.heard === true;
    if (this.told) this.page.post({ start: { player: this.play.seat, seed: this.round.seed, names: this.play.names, round: nameOf(this.round) } });
  }

  // ── What the game says ──
  /** A frame that came up and knows of live play: the first one, or one that loaded again. */
  _here() {
    this.heard = true;
    if (!this.on || !this.round) return;
    // It began again in the middle of a round, so the friend begins again too; one that reloads to begin is left to it
    if (this.told && Date.now() - this.toldAt > 1500) this._begin(this.round.n + 1); else this._tell();
  }

  fromGame(p) {
    if (p.uses) this._here();
    else if (p.invite) this.open();
    else if (p.leave) { if (this.on) this.play.leave(); } else if (!this.on || !this.round || p.round !== nameOf(this.round)) return;
    else if (p.rematch) this._begin(this.round.n + 1);
    else if (typeof p.say === 'string' && p.say.length <= 3500) this.play.say({ s: p.say, k: p.round }, p.fast === true);
  }

  dispose() {
    this._isDisposed = true;
    this.play.dispose();
  }
}
