/**
 * Which games are saved on this device, and saving more of them. The service worker does the
 * storing; this module knows every file a game needs, so a game marked as saved really opens
 * without internet, level lists, end cards and language included.
 *
 * A first visit saves nothing but the site itself. A game is saved when it is played. The rest
 * follow quietly for people who come back (never on data saver, a slow line or mobile data), or
 * at once when the player asks for it under "Plays offline".
 */

import { GAMES_DATABASE } from '../metadata/games-db.js';
import { SMALL_GAMES } from '../metadata/small-games.js';
import { i18n } from './i18n.js';

/** Loaded by every game. tests/test-offline-games.js compares this with what the games ask for. */
const EVERY_GAME = [
  '/games/shared/nexora-sdk.js',
  '/games/shared/nexora-lang.js',
  '/games/shared/nexora-feel.js',
  '/games/shared/nexora-screens.js',
  '/games/shared/nexora-game-ui.css'
];

const ENGINE = '/games/shared/nexora-engine.js';
const OWN_FILES = {
  'cyber-drifter-2099': [ENGINE],
  'neon-knight': [ENGINE],
  'quantum-pinball': [ENGINE],
  'retro-blocks': [ENGINE],
  'draw-to-smash': [ENGINE, '/games/shared/vendor/matter.min.js', '/games/active/draw-to-smash/smash-rapier2d.mjs', '/vendor/rapier2d-compat.mjs'],
  'neon-drift-3d': [
    '/games/active/neon-drift-3d/touge-webgl.mjs',
    '/games/active/neon-drift-3d/assets/ae86-coupe.glb',
    '/games/active/neon-drift-3d/assets/gt-proto.glb',
    '/games/active/neon-drift-3d/assets/alpine-props.glb',
    '/vendor/three.module.min.js',
    '/vendor/GLTFLoader.js'
  ]
};

/** What saving every game takes over the line, packed, rounded up. */
export const ALL_GAMES_MB = 3;

const SAVED_AT_KEY = 'nexora_vault_synced_at';
const WEEK = 7 * 24 * 60 * 60 * 1000;

export function filesFor(id, locale = i18n.getLocale()) {
  return [
    ...EVERY_GAME,
    ...(locale === 'en' ? [] : [`/games/shared/lang/${locale}.js`]),
    ...(OWN_FILES[id] || []),
    `/thumbs/${id}.webp`,
    `/avatars/${id}.webp`,
    `/games/active/${id}/index.html`
  ];
}

const flag = (id) => `nexora_cached_${id}`;

export function isSaved(id) {
  try { return localStorage.getItem(flag(id)) === 'true'; } catch { return false; }
}

export function canSaveGames() {
  return typeof navigator !== 'undefined' && 'serviceWorker' in navigator;
}

/**
 * Has the service worker store these games, and marks each one saved only when all its files are in.
 * @param {string[]} ids
 * @param {{ onProgress?: (share: number) => void }} [options]
 * @returns {Promise<{ saved: string[], failed: string[] }>}
 */
export async function saveGames(ids, { onProgress } = {}) {
  if (!canSaveGames()) return { saved: [], failed: ids };
  const failedUrls = await store([...new Set(ids.flatMap((id) => filesFor(id)))], onProgress);
  const saved = ids.filter((id) => !filesFor(id).some((url) => failedUrls.has(url)));
  try {
    saved.forEach((id) => localStorage.setItem(flag(id), 'true'));
    if (saved.length === GAMES_DATABASE.length) localStorage.setItem(SAVED_AT_KEY, String(Date.now()));
  } catch { /* storage is closed: the games are saved all the same */ }
  return { saved, failed: ids.filter((id) => !saved.includes(id)) };
}

/** The service worker fetches and keeps these files. Tells which it could not get. */
async function store(urls, onProgress) {
  const container = navigator.serviceWorker;
  const worker = container.controller || (await container.ready).active;
  const job = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  return new Promise((resolve) => {
    const done = (list) => {
      clearTimeout(giveUp);
      container.removeEventListener('message', listen);
      resolve(new Set(list));
    };
    const giveUp = setTimeout(() => done(urls), 4 * 60 * 1000);
    const listen = ({ data }) => {
      if (data?.payload?.job !== job) return;
      if (data.type === 'VAULT_SYNC_PROGRESS') onProgress?.(data.payload.completed / data.payload.total);
      else if (data.type === 'VAULT_SYNC_COMPLETE') done(data.payload.failedUrls || []);
    };
    container.addEventListener('message', listen);
    container.startMessages?.();
    worker.postMessage({ type: 'PRECACHE_ALL_GAMES', urls, job });
  });
}

/** The small games weigh little more than one picture together, so whoever plays one has them all without internet. */
const SMALL_KEY = 'nexora_small_saved';
export const smallFiles = (locale = i18n.getLocale()) => [
  `/starters/words-${locale}.json`,
  ...SMALL_GAMES.flatMap((g) => [g.thumbnail, g.thumbnail.replace('.webp', '.txt')])
];
/** The page such a game runs in, opened once out of sight: Firefox can only take it from its own cache later. */
function keepHost() {
  return new Promise((done) => {
    const frame = document.createElement('iframe');
    const end = () => { frame.remove(); done(); };
    frame.setAttribute('sandbox', 'allow-scripts');
    frame.hidden = true;
    frame.onload = end;
    setTimeout(end, 8000);
    frame.src = '/games/shared/cartridge-host.html?run=1'; // the address the first game of a visit gets
    document.body.append(frame);
  });
}
export async function saveSmallGames() {
  if (!canSaveGames()) return;
  const what = `${i18n.getLocale()} ${SMALL_GAMES.length}`;
  try { if (localStorage.getItem(SMALL_KEY) === what) return; } catch { return; }
  const failed = await store(smallFiles());
  await keepHost();
  if (!failed.size) try { localStorage.setItem(SMALL_KEY, what); } catch { /* storage is closed */ }
}

/** True when a download nobody asked for would cost this visitor money or patience. */
export function shouldSpareData() {
  const line = typeof navigator !== 'undefined' ? navigator.connection : null;
  return Boolean(line && (line.saveData || line.type === 'cellular' || /2g|3g/.test(line.effectiveType || '')));
}

/** For people who come back, or have installed the site: saves the whole shelf once a week. */
export async function saveAllQuietly() {
  if (!canSaveGames() || shouldSpareData()) return;
  let last = 0;
  let knowsUs = false;
  try {
    last = Number(localStorage.getItem(SAVED_AT_KEY)) || 0;
    knowsUs = GAMES_DATABASE.some((g) => isSaved(g.id));
  } catch { return; }
  const installed = typeof window.matchMedia === 'function' && window.matchMedia('(display-mode: standalone)').matches;
  if ((!knowsUs && !installed) || Date.now() - last < WEEK) return;
  await saveGames(GAMES_DATABASE.map((g) => g.id)).catch(() => {});
  await saveSmallGames().catch(() => {});
}
