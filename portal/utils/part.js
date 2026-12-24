/**
 * Fetches a part of the site that is only needed now, `part(() => import('./Sheet.js'))`. A phone line
 * can drop such a request, and the button that asked for it would then do nothing at all: so it is
 * asked for once more, and after that the player is told, see the listener in portal/main.js.
 */
export const PART_MISSING = 'nexora_part_missing';

export async function part(load, wait = 500) {
  try {
    return await load();
  } catch (_) {
    await new Promise((done) => setTimeout(done, wait));
    try {
      return await load();
    } catch (err) {
      window.dispatchEvent(new CustomEvent(PART_MISSING));
      throw err;
    }
  }
}
