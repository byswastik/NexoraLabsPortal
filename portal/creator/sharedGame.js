/**
 * Games handed to the installed app: "Share" in another app on a phone (the worker keeps what came in,
 * see /share-game in sw.js), or "Open with" on a computer.
 */

const SHARE_CACHE = 'nexora-share-v1';

/** What the worker kept from the last share, once. Null when there is nothing. */
export async function takeShared() {
  if (typeof caches === 'undefined' || !(await caches.has(SHARE_CACHE).catch(() => false))) return null;
  const cache = await caches.open(SHARE_CACHE);
  const files = [];
  let text = '';
  for (const key of await cache.keys()) {
    const res = await cache.match(key);
    if (!res) continue;
    const name = res.headers.get('x-file-name');
    if (name) files.push(new File([await res.blob()], decodeURIComponent(name)));
    else text = await res.text();
  }
  await caches.delete(SHARE_CACHE);
  return files.length ? { files } : (text.trim() ? { text } : null);
}

/**
 * The app was started again while it was already open: a shortcut, a link, or a file. The browser then
 * only brings the window to the front and leaves the rest to the page.
 */
export function followLaunches(bring) {
  if (!window.launchQueue?.setConsumer) return;
  const began = performance.now();
  window.launchQueue.setConsumer(async (launch) => {
    const handles = Array.from(launch.files || []);
    if (handles.length) {
      // A reload hands the same files over again
      if (performance.getEntriesByType('navigation')[0]?.type === 'reload' && performance.now() - began < 5000) return;
      bring({ files: await Promise.all(handles.map((h) => h.getFile())) });
      return;
    }
    // The first call is the start of this very page
    if (!launch.targetURL || performance.now() - began < 5000) return;
    const to = new URL(launch.targetURL, window.location.href);
    if (to.origin !== window.location.origin || to.href === window.location.href) return;
    // The app's own icon only asks for the window, not to leave the game in it
    if (to.searchParams.get('source') === 'pwa') return;
    window.location.assign(to.href);
  });
}
