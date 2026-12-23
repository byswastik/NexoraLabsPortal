/** NexoraPlay's own stand-in for Firebase's Realtime Database, kept on the player's device. */
const KEY = '__nexora_tree';
let tree = {};
try { tree = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (_) { /* damaged or no storage: start empty */ }
let later = 0;
const save = () => { if (!later) later = setTimeout(() => { later = 0; try { localStorage.setItem(KEY, JSON.stringify(tree)); } catch (_) { /* this visit only */ } }, 60); };
const split = (path) => String(path || '').split('/').filter((p) => p && p !== '__proto__');
const read = (parts) => parts.reduce((o, k) => (o && typeof o === 'object' && Object.hasOwn(o, k) ? o[k] : undefined), tree);
function put(value, old) {
  if (value && value.__do) return value.__do(old);
  if (value && typeof value === 'object') {
    const kept = Object.entries(value).map(([k, v]) => [k, put(v, old?.[k])]).filter(([, v]) => v !== null && v !== undefined);
    return kept.length ? (Array.isArray(value) && kept.length === value.length ? kept.map(([, v]) => v) : Object.fromEntries(kept)) : null;
  }
  return value;
}
function write(parts, value) {
  const fresh = put(value, read(parts));
  if (!parts.length) tree = fresh || {};
  else {
    let at = tree;
    for (const p of parts.slice(0, -1)) at = at[p] && typeof at[p] === 'object' ? at[p] : (at[p] = {});
    if (fresh === null || fresh === undefined) delete at[parts.at(-1)]; else at[parts.at(-1)] = fresh;
  }
  save();
  for (const w of [...watchers]) w.look();
}

export const getDatabase = () => ({ type: 'database' });
export const connectDatabaseEmulator = () => {};
export const goOnline = () => {};
export const goOffline = () => {};
export const serverTimestamp = () => ({ __do: () => Date.now() });
export const increment = (n) => ({ __do: (old) => (Number(old) || 0) + n });
const at = (parts, rules = []) => ({ parts, rules, key: parts.at(-1) ?? null, toString: () => `/${parts.join('/')}`, get ref() { return at(parts); }, get parent() { return parts.length ? at(parts.slice(0, -1)) : null; }, get root() { return at([]); } });
export const ref = (_, path) => at(split(path));
export const child = (from, path) => at([...from.parts, ...split(path)]);
let count = 0;
export function push(from, value) {
  count += 1;
  const made = at([...from.parts, `-${Date.now().toString(36)}${String(count).padStart(4, '0')}`]);
  if (value !== undefined) write(made.parts, value);
  return Object.assign(made, { then: (ok, bad) => Promise.resolve(at(made.parts)).then(ok, bad) });
}
export const set = async (r, value) => write(r.parts, value);
export const remove = async (r) => write(r.parts, null);
export async function update(r, values) { for (const [k, v] of Object.entries(values)) write([...r.parts, ...split(k)], v); }
export async function runTransaction(r, run) {
  const next = run(structuredClone(read(r.parts) ?? null));
  if (next !== undefined) write(r.parts, next);
  return { committed: next !== undefined, snapshot: snap(r) };
}
export const onDisconnect = () => ({ set: async () => {}, remove: async () => {}, update: async () => {}, cancel: async () => {} });

const rule = (kind) => (value) => ({ kind, value });
export const query = (r, ...rules) => at(r.parts, [...r.rules, ...rules]);
export const orderByChild = rule('child');
export const orderByKey = rule('key');
export const orderByValue = rule('value');
export const limitToFirst = rule('first');
export const limitToLast = rule('last');
export const equalTo = rule('equal');
export const startAt = rule('from');
export const startAfter = rule('after');
export const endAt = rule('to');
export const endBefore = rule('before');

const rank = (v) => (v === undefined || v === null ? 0 : v === false ? 1 : v === true ? 2 : typeof v === 'number' ? 3 : typeof v === 'string' ? 4 : 5);
const compare = (a, b) => rank(a) - rank(b) || (a === b ? 0 : a < b ? -1 : 1);
function snap(r) {
  const value = read(r.parts);
  let entries = value && typeof value === 'object' ? Object.entries(value) : null;
  if (entries) {
    const order = r.rules.find((x) => ['child', 'key', 'value'].includes(x.kind));
    const by = (e) => (order?.kind === 'child' ? split(order.value).reduce((o, k) => o?.[k], e[1]) : order?.kind === 'value' ? e[1] : e[0]);
    entries.sort((a, b) => compare(by(a), by(b)) || compare(a[0], b[0]));
    for (const { kind, value: v } of r.rules) {
      if (kind === 'equal') entries = entries.filter((e) => by(e) === v);
      else if (kind === 'from') entries = entries.filter((e) => compare(by(e), v) >= 0);
      else if (kind === 'after') entries = entries.filter((e) => compare(by(e), v) > 0);
      else if (kind === 'to') entries = entries.filter((e) => compare(by(e), v) <= 0);
      else if (kind === 'before') entries = entries.filter((e) => compare(by(e), v) < 0);
    }
    for (const { kind, value: v } of r.rules) if (kind === 'first') entries = entries.slice(0, v); else if (kind === 'last') entries = entries.slice(-v);
  }
  const shown = entries && r.rules.length ? (entries.length ? Object.fromEntries(entries) : null) : value ?? null;
  return {
    key: r.key, ref: at(r.parts), size: entries ? entries.length : 0, numChildren: () => (entries ? entries.length : 0),
    exists: () => shown !== null, val: () => (shown && typeof shown === 'object' ? structuredClone(shown) : shown), toJSON: () => shown,
    hasChildren: () => Boolean(entries?.length), hasChild: (p) => split(p).reduce((o, k) => o?.[k], shown) !== undefined, child: (p) => snap(child(at(r.parts), p)),
    forEach: (f) => (entries || []).some(([k]) => f(snap(child(at(r.parts), k))) === true)
  };
}
export const get = async (r) => snap(r);

const watchers = new Set();
function watch(r, look, kind) {
  const w = { path: r.parts.join('/'), kind, look: () => Promise.resolve().then(() => { if (watchers.has(w)) look(); }) };
  watchers.add(w);
  w.look();
  return () => watchers.delete(w);
}
export function onValue(r, next, more, how) {
  let last;
  const once = (how || more)?.onlyOnce;
  const stop = watch(r, () => {
    const s = snap(r);
    const now = JSON.stringify(s.val());
    if (now === last) return;
    last = now;
    if (once) stop();
    next(s);
  }, 'value');
  return stop;
}
function onChild(kind) {
  return (r, next) => {
    let was = new Map();
    let first = true;
    return watch(r, () => {
      const now = new Map();
      snap(r).forEach((s) => { now.set(s.key, JSON.stringify(s.val())); });
      for (const [k, v] of now) if (kind === 'added' ? !was.has(k) : kind === 'changed' ? !first && was.has(k) && was.get(k) !== v : false) next(snap(child(at(r.parts), k)), null);
      if (kind === 'removed') for (const [k, v] of was) if (!now.has(k)) next({ key: k, val: () => JSON.parse(v), exists: () => true });
      was = now;
      first = false;
    }, kind);
  };
}
export const onChildAdded = onChild('added');
export const onChildChanged = onChild('changed');
export const onChildRemoved = onChild('removed');
export const off = (r) => { for (const w of [...watchers]) if (w.path === r.parts.join('/')) watchers.delete(w); };
export default { getDatabase };
