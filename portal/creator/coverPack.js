/**
 * Covers of AI-made games, many to a request. Each one alone asks the server once, and the free plan
 * counts every question: a gallery page cost 25 of the 100,000 a day. Cards name their cover in
 * `data-cover`; the ones about to come into view are fetched together and shown as each arrives.
 */
import { escapeHtml } from '../utils/escapeHtml.js';

/** The name on a cover without a picture. A long one is set smaller, clear of the labels in the corners. */
export const coverName = (title) => `<span class="ugc-cover-name${String(title || '').length > 13 ? ' ugc-cover-name--long' : ''}">${escapeHtml(title)}</span>`;

const PACK_SIZE = 24;
const ID_LENGTH = 10;
const HEAD = ID_LENGTH + 1 + 4;
const TYPES = ['image/webp', 'image/jpeg', 'image/png'];

const kept = new Map(); // cover address -> address of the picture in this tab
const waiting = new Map(); // cover address -> the images that want it
let timer = 0;
let seer = null;

/** Cuts a pack into pictures while it arrives: id, kind, length, bytes, and again. */
export async function readPack(body, onPicture) {
  const reader = body.getReader();
  let rest = new Uint8Array(0);
  for (let step = await reader.read(); !step.done; step = await reader.read()) {
    const all = new Uint8Array(rest.length + step.value.length);
    all.set(rest);
    all.set(step.value, rest.length);
    let at = 0;
    while (all.length - at >= HEAD) {
      const length = new DataView(all.buffer, at + ID_LENGTH + 1, 4).getUint32(0);
      if (all.length - at < HEAD + length) break;
      const id = String.fromCharCode(...all.subarray(at, at + ID_LENGTH));
      onPicture(id, TYPES[all[at + ID_LENGTH]] || TYPES[0], all.slice(at + HEAD, at + HEAD + length));
      at += HEAD + length;
    }
    rest = all.slice(at);
  }
}

const parts = (address) => /^\/api\/games\/([A-Za-z0-9_-]{10})\/cover\?v=(\d+)$/.exec(address);

function show(address, source) {
  const images = waiting.get(address) || [];
  waiting.delete(address);
  for (const img of images) img.src = source;
}

async function send() {
  timer = 0;
  const wanted = [...waiting.keys()].filter((a) => !kept.has(a));
  for (let i = 0; i < wanted.length; i += PACK_SIZE) {
    const some = wanted.slice(i, i + PACK_SIZE).sort();
    // One alone is best left to the browser, which keeps it for the next visit
    if (some.length === 1) { show(some[0], some[0]); continue; }
    fetchPack(some);
  }
}

async function fetchPack(addresses) {
  const byId = new Map(addresses.map((a) => [parts(a)[1], a]));
  try {
    const res = await fetch(`/api/games/covers?g=${addresses.map((a) => parts(a).slice(1).join('.')).join(',')}`);
    if (res.ok) {
      await readPack(res.body, (id, type, bytes) => {
        const address = byId.get(id);
        if (!address) return;
        kept.set(address, URL.createObjectURL(new Blob([bytes], { type })));
        show(address, kept.get(address));
      });
    }
  } catch (_) { /* what did not come is asked for one by one */ }
  addresses.forEach((a) => show(a, a));
}

function want(img) {
  const address = img.dataset.cover;
  if (kept.has(address)) { img.src = kept.get(address); return; }
  if (!waiting.has(address)) waiting.set(address, []);
  waiting.get(address).push(img);
  timer = timer || setTimeout(send, 30);
}

/** A cover that cannot be had, without internet for example: the game's name takes its place. */
function showName(img) {
  const box = img.closest('.ugc-cover');
  const title = img.closest('.ugc-card')?.querySelector('.ugc-card-title')?.textContent;
  if (!box || !title) return;
  box.classList.remove('ugc-cover--picture');
  img.insertAdjacentHTML('afterend', coverName(title));
  img.remove();
}

function take(img) {
  if (img.dataset.coverSeen || !parts(img.dataset.cover)) return;
  img.dataset.coverSeen = '1';
  img.addEventListener('error', () => showName(img), { once: true });
  if (seer && !kept.has(img.dataset.cover)) seer.observe(img);
  else want(img);
}

function look(node) {
  if (node.nodeType !== 1) return;
  if (node.matches('img[data-cover]')) take(node);
  else if (node.firstElementChild) node.querySelectorAll('img[data-cover]').forEach(take);
}

/** Once per page load: every card that ever appears below `root` gets its picture. */
export function watchCovers(root = document.body) {
  if (typeof IntersectionObserver === 'function') {
    seer = new IntersectionObserver((entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        seer.unobserve(target);
        want(target);
      }
    }, { rootMargin: '500px' });
  }
  look(root);
  new MutationObserver((changes) => changes.forEach((c) => c.addedNodes.forEach(look))).observe(root, { childList: true, subtree: true });
}
