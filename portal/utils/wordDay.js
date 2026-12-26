/** The word of the day in this browser. Days turn at midnight UTC, with the boards and the quests. */
const DAY = 864e5;

/** What the game keeps of the day: found or not, in how many tries, how many days in a row. */
export function wordState(day = Math.floor(Date.now() / DAY)) {
  let kept = null;
  try { kept = JSON.parse(localStorage.getItem('nexora_store_word-block_word_block_day')); } catch (_) { /* never played */ }
  const here = kept?.day === day, last = Number(kept?.last) || 0;
  return {
    done: last === day,
    begun: here && Array.isArray(kept.tried) && kept.tried.length > 0,
    tries: here && Array.isArray(kept.tried) ? kept.tried.length + (Number(kept.hints) || 0) * 2 : 0,
    streak: last >= day - 1 ? Math.max(0, Math.floor(Number(kept?.streak)) || 0) : 0
  };
}
