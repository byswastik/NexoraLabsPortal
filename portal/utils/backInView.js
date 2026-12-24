/**
 * A controller in the hands of someone who scrolled down to read the page still plays the game above.
 * The first press brings the game back on screen, so nobody plays what they cannot see.
 */
let lastPlayed = 0;

export function backInView(el, now = performance.now()) {
  const quiet = now - lastPlayed > 1200;
  lastPlayed = now;
  if (!quiet || !el || typeof el.getBoundingClientRect !== 'function') return false;
  const box = el.getBoundingClientRect();
  const screen = window.innerHeight || 0;
  if (!box.height || !screen) return false;
  const seen = Math.min(box.bottom, screen) - Math.max(box.top, 0);
  if (seen >= Math.min(box.height, screen) * 0.6) return false;
  el.scrollIntoView({ block: 'center', inline: 'nearest' }); // smooth, or at once where less motion is asked for
  return true;
}
