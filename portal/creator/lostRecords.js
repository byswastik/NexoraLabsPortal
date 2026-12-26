/**
 * The home page's line for somebody whose record on a player's build was beaten: by whom, by how much, and
 * the way back to it. Fetched only for a browser that holds a record, and asks at most every ten minutes.
 */
import { request } from './gamesApi.js';
import { heldRecords, keepHeld, letRecordGo } from './heldRecords.js';
import { bt, nameOf, resultText } from '../components/buildCards.js';
import { BUILD_KINDS, beats } from '../../shared/builds.js';
import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';

const ASK_AGAIN_MS = 10 * 60 * 1000;

function draw(el) {
  const { held, lost } = heldRecords();
  el.innerHTML = lost.filter((b) => held[b.id] !== undefined && BUILD_KINDS[b.game]).slice(0, 2).map((b) => `
    <div class="maker-news record-news">
      <span class="maker-news-text"><strong>${escapeHtml(bt('lost_title', { name: b.bestBy }))}</strong> <span>${escapeHtml(bt('lost_text', { what: nameOf(b), result: resultText(b.game, b.best), yours: resultText(b.game, held[b.id]) }))}</span></span>
      <span class="record-news-acts">
        <a class="record-news-go" href="/game/${escapeAttribute(b.game)}?b=${escapeAttribute(b.id)}" data-link data-lost="${escapeAttribute(b.id)}">${escapeHtml(bt('lost_open'))}</a>
        <button type="button" data-lost="${escapeAttribute(b.id)}">${escapeHtml(bt('lost_close'))}</button>
      </span>
    </div>`).join('');
}

export async function showLostRecords(el) {
  // Said once: a press on either of the two lets the old record go, a new one is kept again
  el.addEventListener('click', (e) => {
    const id = e.target.closest('[data-lost]')?.dataset.lost;
    if (!id) return;
    letRecordGo(id);
    if (e.target.closest('button')) draw(el);
  });
  const h = heldRecords();
  if (Date.now() - h.at > ASK_AGAIN_MS) {
    const res = await request(`/api/builds?ids=${Object.keys(h.held).join(',')}`);
    if (res.ok && Array.isArray(res.builds)) {
      const now = heldRecords();
      now.at = Date.now();
      now.lost = res.builds.filter((b) => now.held[b.id] !== undefined && beats(b.game, b.best, now.held[b.id]))
        .map(({ id, game, plan, by, best, bestBy }) => ({ id, game, plan, by, best, bestBy }));
      keepHeld(now);
    }
  }
  if (el.isConnected) draw(el);
}
