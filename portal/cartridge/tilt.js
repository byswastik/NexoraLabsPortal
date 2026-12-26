/**
 * "Tilt your phone to roll the marble": a favourite wish to an AI tool, and nothing moved here, because a
 * game's locked frame gets no word from the phone's sensors. The page listens in its place and passes on
 * what it hears, only to a game that asks for it. An iPhone wants its player's yes first, with a press.
 */

/** Does this game listen to how the phone is held? */
export const usesTilt = (html) => /\b(?:device(?:orientation|motion)|DeviceOrientationEvent|DeviceMotionEvent)\b/.test(String(html || ''));

const part = (from, keys) => (from ? Object.fromEntries(keys.map((k) => [k, Number.isFinite(from[k]) ? from[k] : null])) : null);

/** The numbers of a sensor event, or null when this device has no such sensor (computers send one empty event). */
export function readTilt(e) {
  if (e.type === 'deviceorientation') {
    if (!Number.isFinite(e.beta) || !Number.isFinite(e.gamma)) return null;
    return { type: e.type, ...part(e, ['alpha', 'beta', 'gamma']), absolute: Boolean(e.absolute) };
  }
  const pull = part(e.accelerationIncludingGravity, ['x', 'y', 'z']);
  if (!pull || pull.x === null) return null;
  return { type: 'devicemotion', acceleration: part(e.acceleration, ['x', 'y', 'z']), accelerationIncludingGravity: pull, rotationRate: part(e.rotationRate, ['alpha', 'beta', 'gamma']), interval: Number(e.interval) || 16 };
}

/** @returns {{ needsYes: boolean, ask: () => Promise<boolean>, stop: () => void }} */
export function listenToTilt({ send, onFirst = () => {}, win = window }) {
  const events = ['deviceorientation', 'devicemotion'];
  const asks = [win.DeviceOrientationEvent, win.DeviceMotionEvent].filter((E) => typeof E?.requestPermission === 'function');
  const latest = new Map();
  let frame = 0;
  let first = true;
  let on = false;
  const hear = (e) => {
    const now = readTilt(e);
    if (!now) return;
    if (first) { first = false; onFirst(); }
    latest.set(now.type, now);
    // Sensors can speak faster than the screen draws; the last word before each picture is enough
    frame = frame || win.requestAnimationFrame(() => {
      frame = 0;
      for (const one of latest.values()) send(one);
      latest.clear();
    });
  };
  const start = () => {
    if (on) return;
    on = true;
    events.forEach((type) => win.addEventListener(type, hear));
  };
  if (!asks.length) start();
  return {
    needsYes: asks.length > 0,
    async ask() {
      try {
        // Both in the same press: an iPhone forgets the press while it waits for the first answer
        const said = await Promise.all(asks.map((E) => E.requestPermission()));
        if (!said.every((a) => a === 'granted')) return false;
      } catch (_) { return false; }
      start();
      return true;
    },
    stop() {
      events.forEach((type) => win.removeEventListener(type, hear));
      if (frame) win.cancelAnimationFrame(frame);
      frame = 0;
      on = false;
    }
  };
}
