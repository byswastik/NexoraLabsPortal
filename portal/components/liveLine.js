/**
 * The line between two devices that play each other. The server introduces them (functions/api/live.js),
 * after that the browsers talk to each other directly (WebRTC) and nobody else hears a word.
 *
 * Whoever opens the link makes the offer, so the inviting page may sleep in a pocket until then: the answer
 * is given the moment it wakes up, and both are awake while the connection is made.
 */
import { request } from '../creator/gamesApi.js';

const ICE = [{ urls: 'stun:stun.cloudflare.com:3478' }]; // tells a device how it is seen from outside; free, and carries nothing of the game
const MOST = 9000; // characters in one message
const ask = (body) => request('/api/live', { method: 'POST', body });
const wait = (ms, over) => new Promise((done) => {
  const wake = () => { if (!document.hidden) go(); };
  const go = () => { clearTimeout(t); document.removeEventListener('visibilitychange', wake); done(); };
  const t = setTimeout(go, ms);
  document.addEventListener('visibilitychange', wake); // back from the chat where the link went: look at once
  over?.push(go);
});

class Line {
  /** ways: a relay, should the server have one, for two networks that cannot meet */
  constructor(ways) {
    this.pc = new RTCPeerConnection({ iceServers: Array.isArray(ways) ? [...ICE, ...ways] : ICE });
    this.sure = this.pc.createDataChannel('sure', { negotiated: true, id: 0 });
    this.fast = this.pc.createDataChannel('fast', { negotiated: true, id: 1, ordered: false, maxRetransmits: 0 });
    this.closed = false;
    this.onword = null; this.onend = null; this._early = [];
    this.open = new Promise((yes, no) => {
      const both = () => { if (this.sure.readyState === 'open' && this.fast.readyState === 'open') yes(this); };
      this.sure.onopen = this.fast.onopen = both;
      this._no = no;
    });
    this.open.catch(() => {});
    this.sure.onmessage = this.fast.onmessage = (e) => this._hear(e.data);
    this.sure.onclose = () => this.close('lost');
    this.pc.onconnectionstatechange = () => {
      clearTimeout(this._grace);
      if (this.pc.connectionState === 'failed') this.close('lost');
      // A phone that changes from one mast to the next is back within seconds
      else if (this.pc.connectionState === 'disconnected') this._grace = setTimeout(() => this.close('lost'), 7000);
    };
    this._leave = () => this.close('left');
    window.addEventListener('pagehide', this._leave);
  }

  /** What this device has to say for itself, with every way it can be reached. */
  async describe(kind) {
    await this.pc.setLocalDescription(kind === 'offer' ? await this.pc.createOffer() : await this.pc.createAnswer());
    if (this.pc.iceGatheringState !== 'complete') {
      await new Promise((done) => {
        const t = setTimeout(done, 2500);
        this.pc.onicegatheringstatechange = () => { if (this.pc.iceGatheringState === 'complete') { clearTimeout(t); done(); } };
      });
    }
    return this.pc.localDescription.sdp;
  }

  _hear(data) {
    if (typeof data !== 'string' || data.length > MOST) return;
    let word;
    try { word = JSON.parse(data); } catch (_) { return; }
    if (!word || typeof word !== 'object') return;
    if (word.bye) { this.close('gone'); return; }
    if (this.onword) this.onword(word); else if (this._early.length < 50) this._early.push(word);
  }

  listen(onword) {
    this.onword = onword;
    this._early.splice(0).forEach(onword);
  }

  say(word, fast = false) {
    if (this.closed) return;
    const line = fast ? this.fast : this.sure;
    if (line.readyState !== 'open' || (fast && line.bufferedAmount > 16_384)) return;
    const text = JSON.stringify(word);
    if (text.length <= MOST) try { line.send(text); } catch (_) { /* closing */ }
  }

  /** why: 'left' (here), 'gone' (the other said so), 'lost' (nobody said anything) */
  close(why = 'left') {
    if (this.closed) return;
    if (why === 'left') this.say({ bye: 1 });
    this.closed = true;
    clearTimeout(this._grace);
    window.removeEventListener('pagehide', this._leave);
    this._no(new Error(why));
    setTimeout(() => this.pc.close(), why === 'left' ? 250 : 0);
    this.onend?.(why);
  }
}

const within = (promise, ms) => Promise.race([promise, new Promise((_, no) => setTimeout(() => no(new Error('slow')), ms))]);

/** A room for one game. wait() resolves with { line, name } each time somebody comes in. */
export async function openRoom(game, name) {
  const res = await ask({ do: 'open', game, name });
  if (!res.ok) return { error: res.error || 'offline', status: res.status };
  const { code, key, ways } = res;
  const naps = [];
  let shut = false, since = Date.now();
  return {
    code,
    async guest({ onCome, onMiss } = {}) {
      since = Date.now();
      while (!shut) {
        const seen = await ask({ do: 'host', code, key });
        if (shut) return null;
        if (seen.status === 404) return null;
        if (seen.offer) {
          onCome?.(seen.name);
          const line = new Line(ways);
          try {
            await line.pc.setRemoteDescription({ type: 'offer', sdp: seen.offer });
            const sdp = await line.describe('answer');
            const told = await ask({ do: 'answer', code, key, guest: seen.guest, answer: sdp });
            if (told.taken) { await within(line.open, 20_000); return { line, name: seen.name }; }
          } catch (_) { onMiss?.(); }
          line.close('lost');
        }
        const age = Date.now() - since;
        if (age > 3_500_000) return null;
        await wait(age < 90_000 ? 2000 : age < 600_000 ? 5000 : 15_000, naps);
      }
      return null;
    },
    shut() { if (shut) return; shut = true; naps.splice(0).forEach((go) => go()); ask({ do: 'close', code, key }); }
  };
}

/** The other side of the link. Resolves with { line, name } or { error }: 'over', 'blocked', 'offline', 'stopped'. */
export function enterRoom(code, name) {
  const naps = [];
  let stopped = false;
  let line = null;
  const run = async () => {
    const known = await ask({ do: 'ways', code });
    if (known.status === 404) return { error: 'over' };
    if (stopped) return { error: 'stopped' };
    line = new Line(known.ways);
    const offer = await line.describe('offer');
    const res = await ask({ do: 'join', code, name, offer });
    if (!res.ok) return { error: res.status === 404 ? 'over' : 'offline' };
    const since = Date.now();
    while (!stopped && Date.now() - since < 300_000) {
      const got = await ask({ do: 'guest', code, key: res.key });
      if (got.status === 404) return { error: 'over' };
      if (got.answer) {
        try {
          await line.pc.setRemoteDescription({ type: 'answer', sdp: got.answer });
          await within(line.open, 20_000);
          return { line, name: res.host, game: res.game };
        } catch (_) { return { error: 'blocked' }; }
      }
      await wait(Date.now() - since < 60_000 ? 1500 : 4000, naps);
    }
    return { error: stopped ? 'stopped' : 'away' };
  };
  return {
    done: run().catch(() => ({ error: 'blocked' })).then((r) => { if (r.error) line?.close('lost'); return r; }),
    stop() { stopped = true; naps.splice(0).forEach((go) => go()); }
  };
}
