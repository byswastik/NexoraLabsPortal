/**
 * The bar under a game takes one line or two, depending on the window, the language and the game's name.
 * The game leaves it exactly that much room, so both are on the first screen (see --bar-room in player.css).
 */
export function roomForBar(root) {
  const bar = root?.querySelector?.('.control-bar');
  if (!bar || typeof bar.getBoundingClientRect !== 'function') return () => {};
  let was = 0;
  const measure = () => {
    const high = Math.ceil(bar.getBoundingClientRect().height);
    if (!high || high === was) return;
    was = high;
    root.style.setProperty('--bar-room', `${high}px`);
  };
  measure();
  if (typeof ResizeObserver !== 'function') return () => {};
  const watch = new ResizeObserver(measure);
  watch.observe(bar);
  return () => watch.disconnect();
}
