/** The home page's one-line link to this week's theme (see pages/Jam.js). */

import { escapeHtml } from '../utils/escapeHtml.js';
import { currentJam } from '../../shared/jams.js';
import { jamArt } from './jamArt.js';
import { jt, themeTitle, themeBrief, weekDates } from './jamText.js';

export function renderJamStrip(now = Date.now()) {
  const jam = currentJam(now);
  if (!jam) return '';
  const title = themeTitle(jam.theme);
  return `
    <section class="home-jam-strip" aria-labelledby="home-jam-title">
      <a class="home-jam-card glass-panel" href="/jam" data-link>
        <div class="home-jam-copy">
        <span class="profile-eyebrow">${escapeHtml(jt('eyebrow_now', undefined, "This week's theme"))} · ${escapeHtml(weekDates(jam))}</span>
        <h2 class="home-jam-title" id="home-jam-title">${escapeHtml(title)}</h2>
        <p class="home-jam-brief">${escapeHtml(themeBrief(jam.theme))}</p>
        <span class="home-jam-go">${escapeHtml(jt('enter_cta', undefined, 'Make a game for it'))} <span class="go-arrow" aria-hidden="true">→</span></span>
        </div>
        ${jamArt(jam.theme, 'home-jam-art')}
      </a>
    </section>`;
}
