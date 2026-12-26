/**
 * The home page's "Made a game with AI?" band, below the games.
 *
 * Three ways in, all ending on the game's private play page (`/cartridge/:id`), where the
 * Publish button lives: drop or choose files, paste the code, or copy a starter prompt to take
 * to any AI tool. takeGame.js turns what comes in into one HTML file, the same way everywhere, and it is saved
 * only in this browser until the person publishes it.
 */

import { escapeHtml } from '../utils/escapeHtml.js';
import { sendForm } from '../utils/sendForm.js';
import { showToast } from '../components/Toast.js';
import { announcer } from '../utils/a11y.js';
import { GAME_FILE_TYPES, droppedFiles } from './fileTypes.js';
import { STARTER_PROMPT } from './starterPrompt.js';
import { GAME_TOOLS, listGames } from './gamesApi.js';
import { readPlayedGames, clearPlayedGames } from './playedGames.js';
import { renderCreatorGameCard } from './creatorCards.js';
import { followed } from './following.js';
import { renderCreatorResumeTile } from '../components/ResumeTile.js';
import { renderStarters } from './starters.js';
import { offerTools } from './toolLinks.js';
import { i18n } from '../utils/i18n.js';
import { part } from '../utils/part.js';

const FOLLOWED_FOR_MS = 21 * 86400000;
const TOOL_NAMES = GAME_TOOLS.filter(t => t.id !== 'other').map(t => t.label);
const ct = (key, params) => i18n.t(`creator.${key}`, params);

export function renderHomeHero() {
  return `
    <section class="byog-hero" id="byog-hero" aria-labelledby="byog-hero-title">
      <div class="byog-hero-copy">
        <p class="byog-hero-eyebrow">${escapeHtml(ct('hero_eyebrow', { tools: TOOL_NAMES.slice(0, 4).join(', ') }))}</p>
        <h2 class="byog-hero-title" id="byog-hero-title">${escapeHtml(ct('hero_title'))}</h2>
        <p class="byog-hero-sub">${escapeHtml(ct('hero_sub'))}</p>
        <div class="byog-hero-actions">
          <button type="button" class="btn-cyber" id="byog-hero-pick">${escapeHtml(ct('choose_file'))}</button>
          <button type="button" class="btn-cyber-outline" id="byog-hero-paste-toggle" aria-expanded="false" aria-controls="byog-hero-paste">${escapeHtml(ct('paste_code'))}</button>
          <button type="button" class="btn-cyber-outline" id="byog-hero-prompt">${escapeHtml(ct('copy_prompt'))}</button>
        </div>
        <input type="file" id="byog-hero-file" class="sr-only" accept="${GAME_FILE_TYPES}" multiple tabindex="-1" aria-hidden="true">
      </div>

      <div class="byog-hero-drop" id="byog-hero-drop" tabindex="0" role="button" aria-describedby="byog-hero-drop-sub">
        <span class="byog-hero-drop-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/></svg>
        </span>
        <span class="byog-hero-drop-title">${escapeHtml(ct('drop_title'))}</span>
        <span class="byog-hero-drop-sub" id="byog-hero-drop-sub">${escapeHtml(ct('drop_sub'))}</span>
      </div>

      <form class="byog-hero-paste hidden" id="byog-hero-paste">
        <label for="byog-hero-paste-text" class="creator-field-label">${escapeHtml(ct('paste_label'))}</label>
        <textarea id="byog-hero-paste-text" rows="6" spellcheck="false" placeholder="<!DOCTYPE html>…"></textarea>
        <button type="submit" class="btn-cyber">${escapeHtml(ct('play_it'))}</button>
      </form>

      <p class="byog-hero-status" id="byog-hero-status" role="status" aria-live="polite"></p>

      ${renderStarters()}
    </section>
  `;
}

async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (_) {
    return false;
  }
}

// Reading, checking and keeping a game is a lot of code that most visitors never need, so it is fetched
// when somebody comes near the band, not with the page.
async function gameTools() {
  const [{ takeGame }, { saveCartridge }] = await Promise.all([part(() => import('./takeGame.js')), part(() => import('../cartridge/cartridgeVault.js'))]);
  return { takeGame, saveCartridge };
}

/** Builds and checks the game, saves to this browser and opens the private play page. */
async function ingest(input, router, setStatus) {
  setStatus(ct('checking'));
  const { takeGame, saveCartridge } = await gameTools();
  const game = await takeGame(input, ct('my_game'));
  if (!game.ok) {
    setStatus(game.message, 'error');
    return false;
  }
  try {
    const saved = await saveCartridge({
      title: game.title,
      author: 'Me',
      html: game.html,
      tool: game.tool,
      source: 'home-drop'
    });
    if (game.note) showToast(game.note);
    const path = `/cartridge/${encodeURIComponent(saved.id)}`;
    if (router?.navigateTo) router.navigateTo(path);
    else window.location.href = path;
    return true;
  } catch (err) {
    setStatus(err?.message || ct('save_failed'), 'error', err?.code === 'full');
    return false;
  }
}

export function initHomeHero(router) {
  const hero = document.getElementById('byog-hero');
  if (!hero) return () => {};
  const statusEl = hero.querySelector('#byog-hero-status');
  const setStatus = (text, kind = 'info', toMyGames = false) => {
    if (!statusEl) return;
    statusEl.textContent = text;
    // No room left: the way to make some stands beside the words
    if (toMyGames) statusEl.insertAdjacentHTML('beforeend', ` <a href="/me">${escapeHtml(i18n.t('cpub.mg_title'))}</a>`);
    statusEl.dataset.kind = kind;
    if (text) announcer.announce(text, kind === 'error' ? 'assertive' : 'polite');
  };
  const fileInput = hero.querySelector('#byog-hero-file');
  const drop = hero.querySelector('#byog-hero-drop');
  const pasteForm = hero.querySelector('#byog-hero-paste');
  const pasteToggle = hero.querySelector('#byog-hero-paste-toggle');

  const handleFiles = async (files) => {
    if (files?.length) await ingest({ files }, router, setStatus);
  };

  const onClick = async (e) => {
    if (e.target.closest('#byog-hero-pick') || e.target.closest('#byog-hero-drop')) {
      fileInput?.click();
      return;
    }
    if (e.target.closest('#byog-hero-paste-toggle')) {
      const open = pasteForm.classList.toggle('hidden') === false;
      pasteToggle.setAttribute('aria-expanded', String(open));
      if (open) pasteForm.querySelector('textarea')?.focus();
      return;
    }
    if (e.target.closest('#byog-hero-prompt')) {
      const ok = await copyToClipboard(STARTER_PROMPT);
      if (ok) {
        showToast(ct('prompt_copied'));
        offerTools(e.target.closest('.byog-hero-actions'));
      } else {
        pasteForm.classList.remove('hidden');
        const ta = pasteForm.querySelector('textarea');
        if (ta) {
          ta.value = STARTER_PROMPT;
          ta.select();
        }
        setStatus(ct('prompt_manual'));
      }
    }
  };
  const onKey = (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target === drop) {
      e.preventDefault();
      fileInput?.click();
    }
  };
  const onChange = async () => {
    const files = Array.from(fileInput.files || []);
    // Emptied so that the same file, mended, can be chosen again.
    fileInput.value = '';
    await handleFiles(files);
  };
  const onSubmit = async (e) => {
    e.preventDefault();
    const text = pasteForm.querySelector('textarea')?.value || '';
    if (!text.trim()) {
      setStatus(ct('paste_first'), 'error');
      return;
    }
    await ingest({ text }, router, setStatus);
  };

  // A game pasted into the empty box plays at once; the button is there for what was typed or changed.
  const onPaste = (e) => {
    const box = e.target;
    if (box?.id !== 'byog-hero-paste-text' || box.value.trim()) return;
    const text = e.clipboardData?.getData('text/plain') || '';
    if (text.length > 200) setTimeout(() => sendForm(pasteForm), 0);
  };

  // Accept drops anywhere on the hero, not just the box: people aim loosely.
  let dragDepth = 0;
  const onDragEnter = (e) => {
    if (!Array.from(e.dataTransfer?.types || []).includes('Files')) return;
    e.preventDefault();
    dragDepth += 1;
    hero.classList.add('is-dragging');
  };
  const onDragOver = (e) => {
    if (!Array.from(e.dataTransfer?.types || []).includes('Files')) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  };
  const onDragLeave = () => {
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) hero.classList.remove('is-dragging');
  };
  const onDrop = async (e) => {
    if (!e.dataTransfer?.files?.length) return;
    e.preventDefault();
    dragDepth = 0;
    hero.classList.remove('is-dragging');
    // Read before anything is awaited: the browser empties a drop as soon as this event is over.
    const dropped = droppedFiles(e.dataTransfer);
    await handleFiles(await dropped);
  };

  const warm = () => { gameTools().catch(() => {}); };
  hero.addEventListener('pointerenter', warm, { once: true });
  hero.addEventListener('click', onClick);
  drop?.addEventListener('keydown', onKey);
  fileInput?.addEventListener('change', onChange);
  pasteForm?.addEventListener('submit', onSubmit);
  pasteForm?.addEventListener('paste', onPaste);
  hero.addEventListener('dragenter', onDragEnter);
  hero.addEventListener('dragover', onDragOver);
  hero.addEventListener('dragleave', onDragLeave);
  hero.addEventListener('drop', onDrop);

  hero.dataset.ready = 'yes';
  return () => {
    hero.removeEventListener('pointerenter', warm);
    hero.removeEventListener('click', onClick);
    drop?.removeEventListener('keydown', onKey);
    fileInput?.removeEventListener('change', onChange);
    pasteForm?.removeEventListener('submit', onSubmit);
    pasteForm?.removeEventListener('paste', onPaste);
    hero.removeEventListener('dragenter', onDragEnter);
    hero.removeEventListener('dragover', onDragOver);
    hero.removeEventListener('dragleave', onDragLeave);
    hero.removeEventListener('drop', onDrop);
  };
}

/** Fills "Played lately" from this browser's list; stays hidden when it is empty. */
export function fillPlayedStrip() {
  if (typeof document === 'undefined') return;
  const strip = document.getElementById('home-played-strip');
  const track = document.getElementById('home-played-track');
  if (!strip || !track) return;
  const games = readPlayedGames();
  track.innerHTML = games.slice(0, 8).map(g => renderCreatorResumeTile(g)).join('');
  strip.classList.toggle('hidden', games.length === 0);
}

export function initPlayedStrip() {
  fillPlayedStrip();
  const btn = document.getElementById('home-played-clear');
  if (!btn) return () => {};
  const onClear = () => {
    clearPlayedGames();
    fillPlayedStrip();
  };
  btn.addEventListener('click', onClear);
  return () => btn.removeEventListener('click', onClear);
}

/**
 * Fills the home row of games people made with AI: what makers the player follows brought out in the
 * last weeks, then Picks (with the line on why), then the newest gallery games, eight at most. Stays hidden when the gallery is empty.
 */
export async function loadFreshStrip() {
  if (typeof document === 'undefined') return;
  let picks;
  let fresh;
  let theirs;
  const makers = followed().map((m) => m.id);
  try {
    [picks, fresh, theirs] = await Promise.all([
      listGames({ sort: 'new', picked: true }).catch(() => null),
      listGames({ sort: 'new' }).catch(() => null),
      makers.length ? listGames({ makers }).catch(() => null) : null
    ]);
  } catch (_) {
    return;
  }
  if (typeof document === 'undefined') return;
  const strip = document.getElementById('home-fresh-strip');
  const track = document.getElementById('home-fresh-track');
  if (!strip || !track) return;
  const picked = picks && picks.ok && Array.isArray(picks.games) ? picks.games : [];
  const newest = fresh && fresh.ok && Array.isArray(fresh.games) ? fresh.games : [];
  const first = (theirs?.ok && Array.isArray(theirs.games) ? theirs.games : []).filter(g => Date.now() - (g.listedAt || 0) < FOLLOWED_FOR_MS).slice(0, 4);
  const games = [...new Map([...first, ...picked, ...newest].map(g => [g.id, g])).values()].slice(0, 8);
  if (!games.length) return;
  track.innerHTML = games.map(g => renderCreatorGameCard(g, { pickNote: true, followed: makers.includes(g.creatorId) })).join('');
  strip.classList.remove('hidden');
}
