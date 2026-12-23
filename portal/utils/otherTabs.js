/**
 * Games open in tabs of their own, and the page left behind kept yesterday's level, quests and shelves
 * until it was loaded again. What another tab writes is told here as if it had happened on this page.
 * `elsewhere` marks it, so nothing is rewarded or announced twice.
 */
import { StarRoad } from './starRoad.js';

const TOLD = [
  [/^nexora_progression_ledger$/, 'nexora_xp_updated'],
  [/^nexora_daily_quests/, 'nexora_quests_updated'],
  [/^nexora_highscore_/, 'nexora_highscore_updated'],
  [/^nexora_favorites$/, 'nexora_favorites_updated'],
  [/^nexora_recent_games$/, 'nexora_recent_updated']
];

export function listenToOtherTabs(win = window) {
  const waiting = new Set();
  let timer = 0;
  win.addEventListener('storage', (e) => {
    if (!e.key || e.newValue === e.oldValue) return;
    const name = e.key === StarRoad.STORAGE_KEY ? StarRoad.CHANGE_EVENT : TOLD.find(([key]) => key.test(e.key))?.[1];
    if (!name) return;
    waiting.add(name);
    clearTimeout(timer);
    timer = setTimeout(() => {
      const names = [...waiting];
      waiting.clear();
      for (const one of names) win.dispatchEvent(new CustomEvent(one, { detail: { elsewhere: true } }));
    }, 250);
  });
}
