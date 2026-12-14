/**
 * The home page's first screen: "Your AI made a game. Give it a home."
 *
 * Three ways in, all ending on the game's private play page (`/cartridge/:id`), where the
 * Publish button lives: drop or choose a file, paste the code, or copy a starter prompt to take
 * to any AI tool. The game is checked by the same validator as the Cartridge Studio and saved
 * only in this browser until the person publishes it.
 */

import { escapeHtml } from '../utils/escapeHtml.js';
import { showToast } from '../components/Toast.js';
import { announcer } from '../utils/a11y.js';
import { validateCartridgeHtml } from '../cartridge/cartridgeValidator.js';
import { saveCartridge } from '../cartridge/cartridgeVault.js';
import { STARTER_PROMPT } from './starterPrompt.js';
import { GAME_TOOLS, listGames } from './gamesApi.js';
import { renderCreatorGameCard } from './creatorCards.js';

const TOOL_NAMES = GAME_TOOLS.filter(t => t.id !== 'other').map(t => t.label);

export function renderHomeHero() {
  return `
    <section class="byog-hero" id="byog-hero" aria-labelledby="byog-hero-title">
      <div class="byog-hero-copy">
        <p class="byog-hero-eyebrow">For games made with ${escapeHtml(TOOL_NAMES.slice(0, 4).join(', '))} and other AI tools</p>
        <h1 class="byog-hero-title" id="byog-hero-title">Your AI made a game.<span class="byog-hero-title-break"> Give it a home.</span></h1>
        <p class="byog-hero-sub">Drop the HTML file to play it in a locked-down sandbox. Publish it to get a link with plays, likes and a daily score board. Free, no account.</p>
        <div class="byog-hero-actions">
          <button type="button" class="btn-cyber" id="byog-hero-pick">Choose a file</button>
          <button type="button" class="btn-cyber-outline" id="byog-hero-paste-toggle" aria-expanded="false" aria-controls="byog-hero-paste">Paste code</button>
          <button type="button" class="btn-cyber-outline" id="byog-hero-prompt">Copy a starter prompt</button>
        </div>
        <input type="file" id="byog-hero-file" class="sr-only" accept=".html,.htm,text/html" tabindex="-1" aria-hidden="true">
      </div>

      <div class="byog-hero-drop" id="byog-hero-drop" tabindex="0" role="button" aria-describedby="byog-hero-drop-sub">
        <span class="byog-hero-drop-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor"><path d="M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm-1 7V3.5L18.5 9H13zM9.5 18 6 14.5l1.41-1.41 2.09 2.08 5.09-5.08L16 11.5 9.5 18z"/></svg>
        </span>
        <span class="byog-hero-drop-title">Drop your game's .html file here</span>
        <span class="byog-hero-drop-sub" id="byog-hero-drop-sub">One file, up to 512 KB</span>
      </div>

      <form class="byog-hero-paste hidden" id="byog-hero-paste">
        <label for="byog-hero-paste-text" class="creator-field-label">Paste the whole file your AI gave you</label>
        <textarea id="byog-hero-paste-text" rows="6" spellcheck="false" placeholder="<!DOCTYPE html>…"></textarea>
        <button type="submit" class="btn-cyber">Play it</button>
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
  const check = validateCartridgeHtml(html, { fallbackTitle: fallbackTitle || 'My game' });
  if (!check.valid) {
    setStatus(check.error || 'That does not look like a playable HTML game.', 'error');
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
    setStatus(err?.message || 'This browser could not save the game. Try again, or use a different browser.', 'error');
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
      setStatus('Choose the .html file your AI tool made.', 'error');
      return;
    }
    const text = await file.text().catch(() => '');
    const title = String(file.name || '').replace(/\.(html?|txt)$/i, '').replace(/[-_]+/g, ' ').trim();
    setStatus('Checking your game…');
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
        showToast('Prompt copied. Paste it into your AI tool and add your idea at the end.');
      } else {
        pasteForm.classList.remove('hidden');
        const ta = pasteForm.querySelector('textarea');
        if (ta) {
          ta.value = STARTER_PROMPT;
          ta.select();
        }
        setStatus('Copy the prompt from the box, then clear it before pasting a game.');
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
      setStatus('Paste the game code first.', 'error');
      return;
    }
    await ingest(text, 'My game', router, setStatus);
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

/** Fills "Fresh from creators" with the newest gallery games; stays hidden when there are none. */
export async function loadFreshStrip() {
  if (typeof document === 'undefined') return;
  let res;
  try {
    res = await listGames({ sort: 'new' });
  } catch (_) {
    return;
  }
  if (typeof document === 'undefined') return;
  const strip = document.getElementById('home-fresh-strip');
  const track = document.getElementById('home-fresh-track');
  if (!strip || !track || !res.ok || !Array.isArray(res.games) || res.games.length === 0) return;
  track.innerHTML = res.games.slice(0, 8).map(g => renderCreatorGameCard(g)).join('');
  strip.classList.remove('hidden');
}
