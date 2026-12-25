/** The records this browser holds on players' builds, by id: { at, held: { id: result }, lost: [build] }. Read by lostRecords.js. */
export const HELD_KEY = 'nexora_held_v1';
const KEEP = 20;

export function heldRecords() {
  try {
    const h = JSON.parse(localStorage.getItem(HELD_KEY) || 'null');
    if (h && typeof h.held === 'object' && h.held) return { at: Number(h.at) || 0, held: h.held, lost: Array.isArray(h.lost) ? h.lost : [] };
  } catch (_) { /* nothing kept */ }
  return { at: 0, held: {}, lost: [] };
}
export function keepHeld(h) {
  h.held = Object.fromEntries(Object.entries(h.held).slice(-KEEP));
  try {
    if (Object.keys(h.held).length) localStorage.setItem(HELD_KEY, JSON.stringify(h)); else localStorage.removeItem(HELD_KEY);
  } catch (_) { /* storage full or blocked: no reminder then */ }
}
export function letRecordGo(id) {
  const h = heldRecords();
  delete h.held[id];
  h.lost = h.lost.filter((b) => b.id !== id);
  keepHeld(h);
}
export function holdRecord(id, result) {
  letRecordGo(id);
  const h = heldRecords();
  h.held[id] = Number(result);
  keepHeld(h);
}
