/**
 * What is printed on the buttons of the controller in the player's hands. The site and the games speak
 * of A, B, X and Y; a PlayStation pad shows shapes there, and a Nintendo pad the same letters swapped.
 */
const NAMES = {
  ps: { A: '✕', B: '○', X: '□', Y: '△', LB: 'L1', RB: 'R1', LT: 'L2', RT: 'R2', Start: 'Options' },
  nin: { A: 'B', B: 'A', X: 'Y', Y: 'X', LB: 'L', RB: 'R', LT: 'ZL', RT: 'ZR', Start: '+' }
};

/** 'ps', 'nin' or '' for everything that carries the usual letters. */
export function padMake(id) {
  const s = String(id || '').toLowerCase();
  if (/054c|playstation|dualsense|dualshock/.test(s) || /^wireless controller\b/.test(s)) return 'ps';
  if (/057e|nintendo|joy-con|pro controller/.test(s)) return 'nin';
  return '';
}

export function padName(button, make) {
  return NAMES[make]?.[button] || button;
}

/** The make of the first controller plugged in. */
export function currentPadMake() {
  if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return '';
  try { return padMake(Array.from(navigator.getGamepads() || []).find((p) => p && p.connected !== false)?.id); } catch (_) { return ''; }
}

/** The names a line about the controller needs: {a}, {b} and {start}. */
export function padWords(make = currentPadMake()) {
  return { a: padName('A', make), b: padName('B', make), start: padName('Start', make) };
}
