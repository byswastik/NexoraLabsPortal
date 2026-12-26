/**
 * Steering by tilting the phone or with a controller never touches the screen, so it went dark in the
 * middle of a run; the same while thinking over a chess move. Each sign of play keeps the screen on for
 * a while longer. A game left lying around lets go of it, and the device's own timer takes over again.
 */
const QUIET_MS = 150000;
let lock = null;
let asking = false;
let last = 0;
let timer = 0;

function letGo() {
  clearTimeout(timer);
  timer = 0;
  const held = lock;
  lock = null;
  held?.release?.().catch(() => {});
}

function watch() {
  timer = 0;
  const left = last + QUIET_MS - Date.now();
  if (left <= 0) letGo();
  else timer = setTimeout(watch, left);
}

/** Somebody just played: a press, a touch, a tilt. */
export async function stillPlaying() {
  last = Date.now();
  if (!timer) timer = setTimeout(watch, QUIET_MS);
  if (lock || asking || document.hidden || !navigator.wakeLock) return;
  asking = true;
  try {
    const got = await navigator.wakeLock.request('screen');
    got.addEventListener?.('release', () => { if (lock === got) lock = null; }); // the browser takes it back when the tab hides
    if (last) lock = got;
    else got.release().catch(() => {}); // the game ended while the browser was answering
  } catch (_) { /* a low battery says no */ }
  asking = false;
}

/** The round is over or the page is left. */
export function donePlaying() {
  last = 0;
  letGo();
}
