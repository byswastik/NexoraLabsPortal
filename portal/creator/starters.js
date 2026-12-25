/**
 * Eight small finished games to begin from, for people who have an idea and an AI tool but no code yet.
 * Each opens on the usual game page; "Remix" takes its code along, and what comes back is the player's
 * own game. The games stand in public/starters/ as text, so the site never runs one outside the frame.
 */
import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { i18n } from '../utils/i18n.js';

const rt = (key, params) => i18n.t(`remix.${key}`, params);

export const STARTERS = [
  { id: 'cave-bat', title: 'Cave Bat', kind: 'kind_one' },
  { id: 'roof-runner', title: 'Roof Runner', kind: 'kind_run' },
  { id: 'brick-pop', title: 'Brick Pop', kind: 'kind_ball' },
  { id: 'pairs', title: 'Pairs', kind: 'kind_cards' },
  { id: 'marble-tray', title: 'Marble Tray', kind: 'kind_tilt' },
  { id: 'four-in-line', title: 'Four in Line', kind: 'kind_link' },
  { id: 'puck-duel', title: 'Puck Duel', kind: 'kind_live' },
  { id: 'paper-plane', title: 'Paper Plane', kind: 'kind_3d' }
];
const PATH = 'starter-';

/** The starter a play page asks for by its address, or null. */
export function starterFor(cartridgeId) {
  const id = String(cartridgeId || '');
  return id.startsWith(PATH) ? STARTERS.find((s) => s.id === id.slice(PATH.length)) || null : null;
}

export async function loadStarter(starter) {
  const res = await fetch(`/starters/${starter.id}.txt`);
  if (!res.ok) throw new Error('starter');
  const html = await res.text();
  return { id: PATH + starter.id, title: starter.title, author: 'NexoraPlay', html, byteSize: html.length, source: 'starter' };
}

/** One of them as a card, by its own id or by the one its address has. */
export function starterCard({ id }) {
  const s = STARTERS.find((x) => x.id === id || PATH + x.id === id);
  return `
          <a class="starter-card" href="/cartridge/${PATH}${s.id}" data-link aria-label="${escapeAttribute(`${s.title}, ${rt(s.kind)}`)}">
            <img src="/starters/${s.id}.webp" alt="" width="480" height="300" loading="lazy" decoding="async">
            <span class="starter-name">${escapeHtml(s.title)}</span>
            <span class="starter-kind">${escapeHtml(rt(s.kind))}</span>
          </a>`;
}

/** @param {{ panel?: boolean }} [how] on a panel of its own, for pages with nothing to list yet */
export function renderStarters({ panel = false } = {}) {
  const row = `
    <section class="starters" aria-labelledby="starters-title">
      <h3 class="starters-title" id="starters-title">${escapeHtml(rt('starters_title'))}</h3>
      <p class="starters-body">${escapeHtml(rt('starters_body'))}</p>
      <div class="starters-row">
        ${STARTERS.map((s) => starterCard(s)).join('')}
      </div>
    </section>`;
  return panel ? `<div class="glass-panel starters-panel">${row.replaceAll('h3', 'h2')}</div>` : row;
}
