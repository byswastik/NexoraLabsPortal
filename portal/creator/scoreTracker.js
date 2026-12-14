/**
 * Turns the stream of `NexoraCartridge.reportScore(n)` calls from a user game into at most a few
 * score submissions per run.
 *
 * Games call reportScore whenever they like (every frame, at game over, both). We keep the best
 * score of the current run, and send it once it has stopped rising for a moment, or when the player
 * leaves the page. Nothing is sent unless it beats this device's best for today, so the board gets
 * one row per player per day and the free-tier write budget stays tiny.
 *
 * Scores from user games are self-reported by code the creator wrote. They are for fun, not prizes.
 */

export const SCORE_SETTLE_MS = 4000;
export const MAX_SCORE = 1_000_000_000;

export function utcDay(now = Date.now()) {
  return new Date(now).toISOString().slice(0, 10);
}

export function normalizeScore(raw) {
  const n = Number(raw);
  if (!Number.isFinite(n)) return 0;
  const int = Math.floor(n);
  if (int < 1 || int > MAX_SCORE) return 0;
  return int;
}

function storageKey(gameId, day) {
  return `nexora_ugc_best:${gameId}:${day}`;
}

export class ScoreTracker {
  /**
   * @param {object} opts
   * @param {string} opts.gameId
   * @param {(score:number, opts:{keepalive:boolean}) => Promise<{ok:boolean}>} opts.submit
   * @param {(score:number) => void} [opts.onRunBest] called when the current run's best rises
   * @param {(score:number) => void} [opts.onSubmitted] called after the server accepted a score
   * @param {Storage} [opts.storage]
   * @param {() => number} [opts.now]
   */
  constructor({ gameId, submit, onRunBest, onSubmitted, storage, now } = {}) {
    this.gameId = gameId;
    this.submit = submit;
    this.onRunBest = onRunBest || (() => {});
    this.onSubmitted = onSubmitted || (() => {});
    this.storage = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
    this.now = now || (() => Date.now());
    this.runBest = 0;
    this._timer = null;
    this._inFlight = null;
  }

  storedBest() {
    try {
      return normalizeScore(this.storage?.getItem(storageKey(this.gameId, utcDay(this.now()))));
    } catch (_) {
      return 0;
    }
  }

  _storeBest(score) {
    try {
      this.storage?.setItem(storageKey(this.gameId, utcDay(this.now())), String(score));
    } catch (_) {}
  }

  /** Feed one reported score. */
  report(raw) {
    const score = normalizeScore(raw);
    if (!score || score <= this.runBest) return;
    this.runBest = score;
    this.onRunBest(score);
    clearTimeout(this._timer);
    this._timer = setTimeout(() => this.flush(), SCORE_SETTLE_MS);
  }

  /** A restart begins a new run; the old run's best is sent first. */
  newRun() {
    this.flush();
    this.runBest = 0;
  }

  /** Sends the run's best now if it beats today's stored best. */
  flush({ keepalive = false } = {}) {
    clearTimeout(this._timer);
    this._timer = null;
    const score = this.runBest;
    const previous = this.storedBest();
    if (!score || score <= previous) return Promise.resolve(false);
    // Store first so a second flush (page hide right after the timer) does not send twice.
    this._storeBest(score);
    const undo = () => {
      if (this.storedBest() === score) this._storeBest(previous);
      return false;
    };
    const pending = Promise.resolve()
      .then(() => this.submit(score, { keepalive }))
      .then((res) => {
        if (res && res.ok) {
          this.onSubmitted(score);
          return true;
        }
        return undo();
      })
      .catch(undo);
    this._inFlight = pending;
    return pending;
  }

  destroy() {
    this.flush({ keepalive: true });
    clearTimeout(this._timer);
    this._timer = null;
  }
}
