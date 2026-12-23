/**
 * NexoraPlay's own stand-in for Firestore. Same calls, but the documents live in the game's storage on
 * the player's device: a score list then holds this player's own runs, and nothing is sent anywhere.
 */
const KEY = '__nexora_documents';
const MAX = 400_000; // letters; the oldest documents make room
let docs = new Map();
try { docs = new Map(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch (_) { /* damaged or no storage: start empty */ }
let later = 0;
function save() {
  if (later) return;
  later = setTimeout(() => {
    later = 0;
    let text = JSON.stringify([...docs]);
    while (text.length > MAX && docs.size > 1) { docs.delete(docs.keys().next().value); text = JSON.stringify([...docs]); }
    try { localStorage.setItem(KEY, text); } catch (_) { /* full: this visit only */ }
  }, 60);
}

export class Timestamp {
  constructor(seconds, nanoseconds = 0) { this.seconds = seconds; this.nanoseconds = nanoseconds; }
  static now() { return Timestamp.fromMillis(Date.now()); }
  static fromMillis(ms) { return new Timestamp(Math.floor(ms / 1000), Math.round((ms % 1000) * 1e6)); }
  static fromDate(d) { return Timestamp.fromMillis(d.getTime()); }
  toMillis() { return this.seconds * 1000 + this.nanoseconds / 1e6; }
  toDate() { return new Date(this.toMillis()); }
  valueOf() { return this.toMillis(); }
  toJSON() { return { __time: this.toMillis() }; }
}
export class GeoPoint { constructor(latitude, longitude) { this.latitude = latitude; this.longitude = longitude; } }

/** What a field becomes on the way in: sentinels are carried out, dates become times. */
function put(value, old) {
  if (value && value.__do) return value.__do(old);
  if (value instanceof Timestamp) return { __time: value.toMillis() };
  if (value instanceof Date) return { __time: value.getTime() };
  if (Array.isArray(value)) return value.map((v) => put(v));
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, put(v, old?.[k])]).filter(([, v]) => v !== undefined));
  return value;
}
const out = (v) => (Array.isArray(v) ? v.map(out) : v && typeof v === 'object' ? ('__time' in v ? Timestamp.fromMillis(v.__time) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, out(x)]))) : v);
const plain = (v) => (v && typeof v === 'object' && '__time' in v ? v.__time : v instanceof Date ? v.getTime() : v instanceof Timestamp ? v.toMillis() : v);
const field = (data, path) => (path === '__name__' ? undefined : String(path).split('.').reduce((o, k) => (o == null ? undefined : o[k]), data));

export const serverTimestamp = () => ({ __do: () => ({ __time: Date.now() }) });
export const increment = (n) => ({ __do: (old) => (typeof old === 'number' ? old : 0) + n });
export const arrayUnion = (...items) => ({ __do: (old) => [...(Array.isArray(old) ? old : []), ...items.map((i) => put(i)).filter((i) => !(Array.isArray(old) ? old : []).some((o) => JSON.stringify(o) === JSON.stringify(i)))] });
export const arrayRemove = (...items) => ({ __do: (old) => (Array.isArray(old) ? old : []).filter((o) => !items.some((i) => JSON.stringify(put(i)) === JSON.stringify(o))) });
export const deleteField = () => ({ __do: () => undefined });
export const documentId = () => '__name__';

const db = { type: 'firestore', toJSON: () => ({}) };
export const getFirestore = () => db;
export const initializeFirestore = getFirestore;
const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(20)), (b) => 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'[b % 62]).join('');
const join = (from, parts) => [from?.path || '', ...parts].join('/').split('/').filter(Boolean);
const same = { withConverter() { return this; } };
function docAt(parts) {
  const path = parts.join('/');
  return { ...same, type: 'document', path, id: parts.at(-1), firestore: db, get parent() { return colAt(parts.slice(0, -1)); } };
}
function colAt(parts) {
  return { ...same, type: 'collection', path: parts.join('/'), id: parts.at(-1), firestore: db, rules: [], get parent() { return parts.length > 1 ? docAt(parts.slice(0, -1)) : null; } };
}
export const doc = (from, ...parts) => docAt(join(from, parts.length ? parts : [newId()]));
export const collection = (from, ...parts) => colAt(join(from, parts));
export const collectionGroup = (_, id) => ({ ...same, type: 'query', group: id, path: id, rules: [] });
export const query = (from, ...rules) => ({ ...same, ...from, type: 'query', path: from.path, rules: [...(from.rules || []), ...rules.filter(Boolean)] });
export const where = (path, op, value) => ({ kind: 'where', path, op, value });
export const orderBy = (path, way = 'asc') => ({ kind: 'order', path, down: way === 'desc' });
export const limit = (n) => ({ kind: 'limit', n });
export const limitToLast = (n) => ({ kind: 'last', n });
export const or = (...tests) => ({ kind: 'or', tests });
export const and = (...tests) => ({ kind: 'and', tests });
const edge = (kind) => (...values) => ({ kind, values });
export const startAt = edge('startAt');
export const startAfter = edge('startAfter');
export const endAt = edge('endAt');
export const endBefore = edge('endBefore');

function snap(ref) {
  const data = docs.get(ref.path);
  return { id: ref.id, ref, exists: () => data !== undefined, data: () => (data === undefined ? undefined : out(data)), get: (p) => out(field(data, p)), metadata: { fromCache: false, hasPendingWrites: false } };
}
const TESTS = {
  '==': (a, b) => JSON.stringify(a) === JSON.stringify(b), '!=': (a, b) => a !== undefined && JSON.stringify(a) !== JSON.stringify(b),
  '<': (a, b) => a < b, '<=': (a, b) => a <= b, '>': (a, b) => a > b, '>=': (a, b) => a >= b,
  in: (a, b) => b.includes(a), 'not-in': (a, b) => a !== undefined && !b.includes(a),
  'array-contains': (a, b) => Array.isArray(a) && a.includes(b), 'array-contains-any': (a, b) => Array.isArray(a) && b.some((x) => a.includes(x))
};
const holds = (r, d, id) => (r.kind === 'or' ? r.tests.some((t) => holds(t, d, id)) : r.kind === 'and' ? r.tests.every((t) => holds(t, d, id)) : (TESTS[r.op] || (() => true))(r.path === '__name__' ? id : plain(field(d, r.path)), Array.isArray(r.value) ? r.value.map(plain) : plain(r.value)));
const compare = (a, b) => (a === b ? 0 : a === undefined || a === null ? -1 : b === undefined || b === null ? 1 : a < b ? -1 : 1);

function list(q) {
  const inside = q.path ? q.path.split('/').length : 0;
  let found = [...docs].filter(([path]) => {
    const parts = path.split('/');
    return q.group ? parts.at(-2) === q.group : parts.length === inside + 1 && path.startsWith(`${q.path}/`);
  });
  const orders = (q.rules || []).filter((r) => r.kind === 'order');
  for (const r of q.rules || []) if (['where', 'or', 'and'].includes(r.kind)) found = found.filter(([p, d]) => holds(r, d, p.split('/').pop()));
  for (const o of orders) if (o.path !== '__name__') found = found.filter(([, d]) => field(d, o.path) !== undefined);
  const by = ([pa, a], [pb, b]) => {
    for (const o of orders) {
      const c = o.path === '__name__' ? compare(pa, pb) : compare(plain(field(a, o.path)), plain(field(b, o.path)));
      if (c) return o.down ? -c : c;
    }
    return compare(pa, pb);
  };
  found.sort(by);
  for (const r of q.rules || []) {
    if (r.kind === 'limit') found = found.slice(0, r.n);
    else if (r.kind === 'last') found = found.slice(-r.n);
    else if (r.values) {
      const at = ([p, d]) => {
        if (r.values[0]?.ref) return by([p, d], [r.values[0].ref.path, docs.get(r.values[0].ref.path) || {}]);
        for (const [i, v] of r.values.entries()) {
          const o = orders[i];
          const c = o ? compare(plain(field(d, o.path)), plain(v)) * (o.down ? -1 : 1) : 0;
          if (c) return c;
        }
        return 0;
      };
      found = found.filter((e) => ({ startAt: at(e) >= 0, startAfter: at(e) > 0, endAt: at(e) <= 0, endBefore: at(e) < 0 })[r.kind]);
    }
  }
  return found.map(([path]) => snap(docAt(path.split('/'))));
}

function answer(q, before) {
  const now = list(q);
  const was = new Map((before || []).map((d) => [d.id, JSON.stringify(d.data())]));
  const changes = [];
  now.forEach((d, i) => { if (!was.has(d.id)) changes.push({ type: 'added', doc: d, newIndex: i, oldIndex: -1 }); else if (was.get(d.id) !== JSON.stringify(d.data())) changes.push({ type: 'modified', doc: d, newIndex: i, oldIndex: i }); });
  (before || []).forEach((d, i) => { if (!now.some((n) => n.id === d.id)) changes.push({ type: 'removed', doc: d, newIndex: -1, oldIndex: i }); });
  return { docs: now, size: now.length, empty: !now.length, query: q, forEach: (f) => now.forEach(f), docChanges: () => changes, metadata: { fromCache: false, hasPendingWrites: false } };
}

const watchers = new Set();
function changed(path) {
  save();
  for (const w of [...watchers]) if (w.ref.type === 'document' ? w.ref.path === path : true) w.look();
}
export function onSnapshot(ref, ...rest) {
  const next = rest.find((r) => typeof r === 'function') || ((s) => rest.find((r) => r && typeof r.next === 'function')?.next(s));
  let last = null;
  let text = null;
  const w = {
    ref,
    look: () => Promise.resolve().then(() => {
      if (!watchers.has(w)) return;
      const s = ref.type === 'document' ? snap(ref) : answer(ref, last);
      const now = JSON.stringify(ref.type === 'document' ? [s.exists(), docs.get(ref.path)] : s.docs.map((d) => [d.id, d.data()]));
      if (now === text) return;
      text = now;
      if (s.docs) last = s.docs;
      next(s);
    })
  };
  watchers.add(w);
  w.look();
  return () => watchers.delete(w);
}

export const getDoc = async (ref) => snap(ref);
export const getDocs = async (q) => answer(q);
export const getDocFromServer = getDoc;
export const getDocFromCache = getDoc;
export const getDocsFromServer = getDocs;
export const getDocsFromCache = getDocs;
export const getCountFromServer = async (q) => ({ data: () => ({ count: list(q).length }) });

const join2 = (a, b) => { // merge: nested fields too
  const r = { ...a };
  for (const [k, v] of Object.entries(b)) r[k] = v && typeof v === 'object' && !Array.isArray(v) && !('__time' in v) && r[k] && typeof r[k] === 'object' ? join2(r[k], v) : v;
  return r;
};
function write(path, data) {
  docs.delete(path); // the newest go last, the oldest make room first
  docs.set(path, data);
  changed(path);
}
export async function setDoc(ref, data, how = {}) {
  const old = docs.get(ref.path);
  const fresh = put(data, old);
  write(ref.path, (how.merge || how.mergeFields) && old ? join2(old, fresh) : fresh);
}
export async function addDoc(col, data) {
  const ref = doc(col);
  await setDoc(ref, data);
  return ref;
}
export async function updateDoc(ref, data, ...more) {
  const old = docs.get(ref.path);
  if (old === undefined) throw Object.assign(new Error(`No document to update: ${ref.path}`), { code: 'not-found' });
  const all = typeof data === 'string' ? { [data]: more[0] } : data;
  const next = structuredClone(old);
  for (const [path, value] of Object.entries(all)) {
    const parts = path.split('.');
    let at = next;
    for (const p of parts.slice(0, -1)) at = at[p] && typeof at[p] === 'object' ? at[p] : (at[p] = {});
    const v = put(value, at[parts.at(-1)]);
    if (v === undefined) delete at[parts.at(-1)]; else at[parts.at(-1)] = v;
  }
  write(ref.path, next);
}
export async function deleteDoc(ref) { docs.delete(ref.path); changed(ref.path); }
export function writeBatch() {
  const steps = [];
  const batch = { set: (...a) => (steps.push(() => setDoc(...a)), batch), update: (...a) => (steps.push(() => updateDoc(...a)), batch), delete: (...a) => (steps.push(() => deleteDoc(...a)), batch), commit: async () => { for (const s of steps) await s(); } };
  return batch;
}
export async function runTransaction(_, run) {
  const batch = writeBatch();
  const answered = await run({ get: getDoc, set: batch.set, update: batch.update, delete: batch.delete });
  await batch.commit();
  return answered;
}

const nothing = () => ({});
export const setLogLevel = () => {};
export const connectFirestoreEmulator = () => {};
export const enableIndexedDbPersistence = async () => {};
export const enableMultiTabIndexedDbPersistence = async () => {};
export const enableNetwork = async () => {};
export const disableNetwork = async () => {};
export const terminate = async () => {};
export const waitForPendingWrites = async () => {};
export const persistentLocalCache = nothing;
export const persistentMultipleTabManager = nothing;
export const persistentSingleTabManager = nothing;
export const memoryLocalCache = nothing;
export const CACHE_SIZE_UNLIMITED = -1;
export default { getFirestore };
