/**
 * The older way to talk to Firebase, `firebase.firestore().collection('scores').add(…)`, on top of
 * NexoraPlay's own stand-ins in public/vendor/own/. Packed into one script by scripts/vendor-bundles.js.
 */
import * as app from '../../public/vendor/own/firebase-app.mjs';
import * as store from '../../public/vendor/own/firebase-firestore.mjs';
import * as tree from '../../public/vendor/own/firebase-database.mjs';

const raw = (x) => (x && x.__is) || x;
const shot = (s) => {
  if (s.docs) return { ...s, docs: s.docs.map(shot), forEach: (f) => s.docs.map(shot).forEach(f), docChanges: () => s.docChanges().map((c) => ({ ...c, doc: shot(c.doc) })) };
  return { ...s, exists: s.exists(), data: s.data, get: s.get, ref: docOf(s.ref) };
};
const watch = (ref) => (...a) => store.onSnapshot(ref, ...a.map((x) => (typeof x === 'function' ? (s) => x(shot(s)) : x?.next ? { ...x, next: (s) => x.next(shot(s)) } : x)));
const docOf = (ref) => ({
  __is: ref, id: ref.id, path: ref.path, get parent() { return listOf(ref.parent); },
  get: async () => shot(await store.getDoc(ref)), set: (d, how) => store.setDoc(ref, d, how), update: (...a) => store.updateDoc(ref, ...a), delete: () => store.deleteDoc(ref),
  collection: (name) => listOf(store.collection(ref, name)), onSnapshot: watch(ref)
});
const listOf = (q) => {
  const more = (kind) => (...a) => listOf(store.query(q, store[kind](...a.map(raw))));
  return {
    __is: q, id: q.id, path: q.path,
    doc: (id) => docOf(id === undefined ? store.doc(q) : store.doc(q, id)), add: async (d) => docOf(await store.addDoc(q, d)),
    ...Object.fromEntries(['where', 'orderBy', 'limit', 'limitToLast', 'startAt', 'startAfter', 'endAt', 'endBefore'].map((k) => [k, more(k)])),
    get: async () => shot(await store.getDocs(q)), onSnapshot: watch(q)
  };
};
const db = {
  collection: (path) => listOf(store.collection(null, path)), doc: (path) => docOf(store.doc(null, path)), collectionGroup: (id) => listOf(store.collectionGroup(null, id)),
  batch: () => { const b = store.writeBatch(); const w = { set: (r, ...a) => (b.set(raw(r), ...a), w), update: (r, ...a) => (b.update(raw(r), ...a), w), delete: (r) => (b.delete(raw(r)), w), commit: b.commit }; return w; },
  runTransaction: (run) => store.runTransaction(null, (t) => run({ get: async (r) => shot(await t.get(raw(r))), set: (r, ...a) => t.set(raw(r), ...a), update: (r, ...a) => t.update(raw(r), ...a), delete: (r) => t.delete(raw(r)) })),
  settings() {}, enablePersistence: async () => {}, enableNetwork: async () => {}, disableNetwork: async () => {}, useEmulator() {}
};

const EVENTS = { value: tree.onValue, child_added: tree.onChildAdded, child_changed: tree.onChildChanged, child_removed: tree.onChildRemoved };
const place = (r) => {
  const more = (kind) => (...a) => place(tree.query(r, tree[kind](...a)));
  const stops = [];
  const me = {
    __is: r, key: r.key, toString: r.toString, get parent() { return r.parent && place(r.parent); }, get root() { return place(r.root); }, get ref() { return place(r.ref); },
    child: (p) => place(tree.child(r, p)), set: (v) => tree.set(r, v), update: (v) => tree.update(r, v), remove: () => tree.remove(r), get: () => tree.get(r),
    push: (v) => { const made = tree.push(r, v); const p = place(tree.child(r, made.key)); p.then = (ok, bad) => Promise.resolve().then(() => { delete p.then; return p; }).then(ok, bad); return p; },
    on: (kind, f) => { stops.push(EVENTS[kind](r, f)); return f; }, off: () => { stops.splice(0).forEach((s) => s()); tree.off(r); },
    once: (kind, f) => (kind === 'value' ? tree.get(r).then((s) => { f?.(s); return s; }) : new Promise((ok) => { const stop = EVENTS[kind](r, (s) => { stop(); f?.(s); ok(s); }); })),
    transaction: (run, done) => tree.runTransaction(r, run).then((x) => { done?.(null, x.committed, x.snapshot); return x; }), onDisconnect: () => tree.onDisconnect(r),
    ...Object.fromEntries(['orderByChild', 'orderByKey', 'orderByValue', 'limitToFirst', 'limitToLast', 'equalTo', 'startAt', 'endAt'].map((k) => [k, more(k)]))
  };
  return me;
};

const auth = app.getAuth();
const enter = Object.fromEntries(['signInAnonymously', 'signInWithPopup', 'signInWithRedirect', 'signInWithCustomToken', 'signInWithEmailAndPassword', 'createUserWithEmailAndPassword', 'setPersistence', 'getRedirectResult', 'sendPasswordResetEmail'].map((k) => [k, (...a) => app[k](auth, ...a)]));
Object.assign(auth, enter, { useDeviceLanguage() {}, useEmulator() {} });

const service = (value, more) => Object.assign(() => value, more);
const none = () => ({});
const firebase = {
  apps: app.getApps(), SDK_VERSION: app.SDK_VERSION,
  initializeApp: (options, name) => ({ ...app.initializeApp(options, name), ...services }),
  app: () => ({ ...app.getApp(), ...services }),
  auth: service(auth, { GoogleAuthProvider: app.GoogleAuthProvider, GithubAuthProvider: app.GithubAuthProvider, FacebookAuthProvider: app.FacebookAuthProvider, TwitterAuthProvider: app.TwitterAuthProvider, EmailAuthProvider: app.EmailAuthProvider, Auth: { Persistence: { LOCAL: 'local', SESSION: 'session', NONE: 'none' } } }),
  firestore: service(db, { Timestamp: store.Timestamp, GeoPoint: store.GeoPoint, setLogLevel() {}, FieldPath: { documentId: store.documentId },
    FieldValue: { serverTimestamp: store.serverTimestamp, increment: store.increment, arrayUnion: store.arrayUnion, arrayRemove: store.arrayRemove, delete: store.deleteField } }),
  database: service({ ref: (path) => place(tree.ref(null, path)), goOnline() {}, goOffline() {}, useEmulator() {} }, { ServerValue: { get TIMESTAMP() { return tree.serverTimestamp(); }, increment: tree.increment } }),
  analytics: service({ logEvent() {}, setUserId() {}, setUserProperties() {} }), storage: service({ ref: none }), functions: service({ httpsCallable: app.httpsCallable }), performance: service({})
};
const services = { auth: firebase.auth, firestore: firebase.firestore, database: firebase.database, analytics: firebase.analytics, storage: firebase.storage, functions: firebase.functions, delete: async () => {} };
globalThis.firebase = firebase;
