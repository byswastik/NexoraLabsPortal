/**
 * The home page's "Made a game with AI?" band, below the games.
 *
 * Three ways in, all ending on the game's private play page (`/cartridge/:id`), where the
 * Publish button lives: drop or choose a file, paste the code, or copy a starter prompt to take
 * to any AI tool. The game is checked by the same validator as the Cartridge Studio and saved
 * only in this browser until the person publishes it.
 */

import { friendlyError } from '../utils/friendlyErrors.js';
import { escapeHtml } from '../utils/escapeHtml.js';
import { showToast } from '../components/Toast.js';
import { announcer } from '../utils/a11y.js';
import { validateCartridgeHtml } from '../cartridge/cartridgeValidator.js';
import { saveCartridge } from '../cartridge/cartridgeVault.js';
import { STARTER_PROMPT } from './starterPrompt.js';
import { GAME_TOOLS, listGames } from './gamesApi.js';
import { readPlayedGames, clearPlayedGames } from './playedGames.js';
import { renderCreatorGameCard } from './creatorCards.js';
import { renderCreatorResumeTile } from '../components/ResumeTile.js';
import { i18n } from '../utils/i18n.js';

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
        <input type="file" id="byog-hero-file" class="sr-only" accept=".html,.htm,text/html" tabindex="-1" aria-hidden="true">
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

/** Validates, saves to this browser and opens the private play page. */
async function ingest(html, fallbackTitle, router, setStatus) {
  const check = validateCartridgeHtml(html, { fallbackTitle: fallbackTitle || ct('my_game') });
  if (!check.valid) {
    setStatus(check.error ? friendlyError(check.error) : ct('not_playable'), 'error');
    return false;
  }
  try {
    const saved = await saveCartridge({
      title: check.title,
      author: 'Me',
      html: check.sanitizedHtml,
      source: 'home-drop'
    });
    const path = `/cartridge/${encodeURIComponent(saved.id)}`;
    if (router?.navigateTo) router.navigateTo(path);
    else window.location.href = path;
    return true;
  } catch (err) {
    setStatus(err?.message || ct('save_failed'), 'error');
    return false;
  }
}

export function initHomeHero(router) {
  const hero = document.getElementById('byog-hero');
  if (!hero) return () => {};
  const statusEl = hero.querySelector('#byog-hero-status');
  const setStatus = (text, kind = 'info') => {
    if (!statusEl) return;
    statusEl.textContent = text;
    statusEl.dataset.kind = kind;
    if (text) announcer.announce(text, kind === 'error' ? 'assertive' : 'polite');
  };
  const fileInput = hero.querySelector('#byog-hero-file');
  const drop = hero.querySelector('#byog-hero-drop');
  const pasteForm = hero.querySelector('#byog-hero-paste');
  const pasteToggle = hero.querySelector('#byog-hero-paste-toggle');

  const handleFile = async (file) => {
    if (!file) return;
    if (!/\.(html?|txt)$/i.test(file.name || '') && file.type && file.type !== 'text/html') {
      setStatus(ct('need_html'), 'error');
      return;
    }
    const text = await file.text().catch(() => '');
    const title = String(file.name || '').replace(/\.(html?|txt)$/i, '').replace(/[-_]+/g, ' ').trim();
    setStatus(ct('checking'));
    await ingest(text, title, router, setStatus);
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
  const onChange = () => handleFile(fileInput.files && fileInput.files[0]);
  const onSubmit = async (e) => {
    e.preventDefault();
    const text = pasteForm.querySelector('textarea')?.value || '';
    if (!text.trim()) {
      setStatus(ct('paste_first'), 'error');
      return;
    }
    await ingest(text, ct('my_game'), router, setStatus);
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
  const onDrop = (e) => {
    if (!e.dataTransfer?.files?.length) return;
    e.preventDefault();
    dragDepth = 0;
    hero.classList.remove('is-dragging');
    handleFile(e.dataTransfer.files[0]);
  };

  hero.addEventListener('click', onClick);
  drop?.addEventListener('keydown', onKey);
  fileInput?.addEventListener('change', onChange);
  pasteForm?.addEventListener('submit', onSubmit);
  hero.addEventListener('dragenter', onDragEnter);
  hero.addEventListener('dragover', onDragOver);
  hero.addEventListener('dragleave', onDragLeave);
  hero.addEventListener('drop', onDrop);

  return () => {
    hero.removeEventListener('click', onClick);
    drop?.removeEventListener('keydown', onKey);
    fileInput?.removeEventListener('change', onChange);
    pasteForm?.removeEventListener('submit', onSubmit);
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
 * Fills the home row of games people made with AI: Picks first (with the line on why), then
 * the newest gallery games, eight at most. Stays hidden when the gallery is empty.
 */
export async function loadFreshStrip() {
  if (typeof document === 'undefined') return;
  let picks;
  let fresh;
  try {
    [picks, fresh] = await Promise.all([
      listGames({ sort: 'new', picked: true }).catch(() => null),
      listGames({ sort: 'new' }).catch(() => null)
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
  const seen = new Set(picked.map(g => g.id));
  const games = [...picked, ...newest.filter(g => !seen.has(g.id))].slice(0, 8);
  if (!games.length) return;
  track.innerHTML = games.map(g => renderCreatorGameCard(g, { pickNote: true })).join('');
  strip.classList.remove('hidden');
}
