/**
 * Runs before anything else in the portal. The lists and the profile a browser keeps for
 * a player are read in many places; one damaged value must not blank a page, so whatever
 * is not the right shape is dropped here, once, and the rest of the save stays.
 */
const LISTS = ['nexora_favorites', 'nexora_recent_games', 'nexora_badges'];
const OBJECTS = ['nexora_user_profile', 'nexora_category_affinity', 'nexora_category_affinity_v2'];

export function tidySavedState(storage) {
  const dropped = [];
  const check = (key, keep) => {
    let raw = null;
    try { raw = storage.getItem(key); } catch (_) { return; }
    if (raw === null) return;
    let value;
    try { value = JSON.parse(raw); } catch (_) { value = undefined; }
    const kept = keep(value);
    try {
      if (kept === undefined) { storage.removeItem(key); dropped.push(key); }
      else if (kept !== value) { storage.setItem(key, JSON.stringify(kept)); dropped.push(key); }
    } catch (_) { /* storage is closed or full: the readers have their own fallbacks */ }
  };
  for (const key of LISTS) {
    check(key, (v) => {
      if (!Array.isArray(v)) return undefined;
      const sound = v.filter((x) => typeof x === 'string' || (x && typeof x === 'object'));
      return sound.length === v.length ? v : sound;
    });
  }
  for (const key of OBJECTS) {
    check(key, (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : undefined));
  }
  check('nexora_daily_quests', (v) => (v && Array.isArray(v.quests) && v.quests.every((q) => q && q.id) ? v : undefined));
  return dropped;
}

/** What stands in for storage a browser refuses: it lasts as long as the page. */
export function memoryStorage() {
  const kept = new Map();
  return {
    get length() { return kept.size; },
    key: (i) => [...kept.keys()][i] ?? null,
    getItem: (k) => (kept.has(String(k)) ? kept.get(String(k)) : null),
    setItem: (k, v) => { kept.set(String(k), String(v)); },
    removeItem: (k) => { kept.delete(String(k)); },
    clear: () => { kept.clear(); }
  };
}

/**
 * With every cookie blocked a browser throws at the mere mention of localStorage, `typeof` included, and
 * a page that only wanted to know a favorite stayed empty. Such a page gets a storage of its own.
 */
export function openStorage(scope) {
  const replaced = [];
  const put = (name, value) => {
    try { Object.defineProperty(scope, name, { configurable: true, writable: true, value }); replaced.push(name); } catch (_) { /* the readers have their own fallbacks */ }
  };
  for (const name of ['localStorage', 'sessionStorage']) {
    let there = null;
    try { there = scope[name]; } catch (_) { there = null; }
    if (!there) put(name, memoryStorage());
  }
  try { void scope.indexedDB; } catch (_) { put('indexedDB', undefined); }
  return replaced;
}

// Node, where the tests and the page builder run, has no window and keeps what it has
if (typeof window !== 'undefined' && window === globalThis) openStorage(window);

try { if (typeof localStorage !== 'undefined') tidySavedState(localStorage); } catch (_) { /* no storage here */ }
