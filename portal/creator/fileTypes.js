/** What a file box or a drop may hand over. Small on purpose: the home page loads this file. */

export const GAME_FILE_TYPES = '.html,.htm,.jsx,.tsx,.js,.mjs,.ts,.vue,.svelte,.css,.json,.txt,.md,.zip,.svg,.png,.jpg,.jpeg,.gif,.webp,.mp3,.ogg,.wav,.glb,.gltf,text/html';

/** Parts of a project folder that are never the game. */
export const IGNORED = /(?:^|\/)(?:node_modules|\.git|__MACOSX|\.next)\/|(?:^|\/)\.[^/]*$|(?:package-lock|tsconfig[^/]*|package|components)\.json$|(?:^|\/)(?:README|LICENSE)[^/]*$|(?:vite|eslint|postcss|next)\.config\.\w+$|\.d\.ts$/i;

/** A project's shopping list: no part of the game, but it says which Phaser it was written for. */
export const SHOPPING_LIST = /(?:^|\/)package\.json$/i;

/** What a project's own build step made. The game itself when the folder holds nothing else. */
export const BUILT = /(?:^|\/)(?:dist|build|out)\//i;

/** Files of a drop, looking into dropped folders where the browser lets us. */
export async function droppedFiles(dataTransfer) {
  const entries = Array.from(dataTransfer?.items || []).map((i) => i.webkitGetAsEntry?.()).filter(Boolean);
  if (!entries.some((e) => e.isDirectory)) return Array.from(dataTransfer?.files || []);
  const out = [];
  const walk = async (entry, path) => {
    const name = `${path}${entry.name}${entry.isDirectory ? '/' : ''}`;
    if (out.length > 400 || (IGNORED.test(name) && !(SHOPPING_LIST.test(name) && !/node_modules\//.test(name)))) return;
    if (entry.isFile) {
      const file = await new Promise((ok, no) => entry.file(ok, no));
      Object.defineProperty(file, 'path', { value: `${path}${entry.name}`, configurable: true });
      out.push(file);
      return;
    }
    const reader = entry.createReader();
    for (let batch = await new Promise((ok, no) => reader.readEntries(ok, no)); batch.length; batch = await new Promise((ok, no) => reader.readEntries(ok, no))) {
      for (const child of batch) await walk(child, `${path}${entry.name}/`);
    }
  };
  for (const entry of entries) await walk(entry, '');
  return out;
}

/** A page that asks for the app it was made to run in: buildPlatforms.js answers in its place. */
// Also the small packages the builder writes into a game itself, by name or by address.
export const ASKS_A_PLATFORM = /(?:\bfrom|\bimport)\s*\(?\s*["'](?:[^"'\n]*(?:@farcaster\/|@telegram-apps\/|@tma\.js\/|@twa-dev\/|@discord\/embedded|@devvit\/|@instantdb\/|@clerk\/|@capacitor\/|\bconvex\/)|(?:[^"'\n]*[/*])?(?:lucide-react|nanoid|uuid|clsx|react-icons|class-variance-authority|superjson|@gsap\/react)(?:@[^"'\n/?]*)?["'/?])/;
