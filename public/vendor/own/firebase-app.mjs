/**
 * NexoraPlay's own stand-in for Firebase's app, sign-in and small parts. A made game has no way out to
 * a database, so what it saves stays on the player's device (see firebase-firestore.mjs), and the
 * player it asks to sign in is simply the one sitting there. No password is kept or looked at.
 */
globalThis.__firebase_config ??= '{"apiKey":"none","projectId":"this-device","appId":"this-device"}';
globalThis.__app_id ??= 'this-game';

const apps = [];
export const initializeApp = (options = {}, name = '[DEFAULT]') => {
  const app = { name: typeof name === 'string' ? name : name?.name || '[DEFAULT]', options };
  apps.push(app);
  return app;
};
export const getApps = () => apps;
export const getApp = () => apps[0] || initializeApp();
export const deleteApp = async () => {};
export const setLogLevel = () => {};
export const SDK_VERSION = '11.0.0';

const KEY = '__nexora_player';
function player() {
  let uid;
  try { uid = localStorage.getItem(KEY); } catch (_) { /* a frame without storage */ }
  if (!uid) {
    uid = Array.from(crypto.getRandomValues(new Uint8Array(14)), (b) => (b % 36).toString(36)).join('');
    try { localStorage.setItem(KEY, uid); } catch (_) { /* then only for this visit */ }
  }
  return { uid, isAnonymous: true, displayName: null, email: null, photoURL: null, emailVerified: false, providerData: [], metadata: {}, getIdToken: async () => '', reload: async () => {} };
}
const watchers = new Set();
const auth = { currentUser: null, languageCode: null, onAuthStateChanged: (...a) => onAuthStateChanged(auth, ...a), signOut: () => signOut(), authStateReady: async () => {} };
const tell = () => { for (const w of [...watchers]) w(auth.currentUser); };
const enter = async (more) => {
  auth.currentUser = Object.assign(auth.currentUser || player(), more);
  queueMicrotask(tell);
  return { user: auth.currentUser, providerId: null, operationType: 'signIn' };
};
export const getAuth = () => auth;
export const initializeAuth = getAuth;
export function onAuthStateChanged(_, next) {
  const call = typeof next === 'function' ? next : (u) => next?.next?.(u);
  watchers.add(call);
  Promise.resolve().then(() => { if (watchers.has(call)) call(auth.currentUser); });
  return () => watchers.delete(call);
}
export const onIdTokenChanged = onAuthStateChanged;
export const signInAnonymously = () => enter();
export const signInWithCustomToken = () => enter();
export const signInWithPopup = () => enter();
export const signInWithRedirect = () => enter();
export const signInWithCredential = () => enter();
export const signInWithEmailAndPassword = () => enter();
export const createUserWithEmailAndPassword = () => enter();
export const linkWithPopup = () => enter();
export const getRedirectResult = async () => null;
export const updateProfile = async (user, more) => { Object.assign(user, more); };
export const signOut = async () => { auth.currentUser = null; tell(); };
export const setPersistence = async () => {};
export const sendPasswordResetEmail = async () => {};
export const connectAuthEmulator = () => {};
export const browserLocalPersistence = {};
export const browserSessionPersistence = {};
export const inMemoryPersistence = {};
export const indexedDBLocalPersistence = {};
class Provider { addScope() { return this; } setCustomParameters() { return this; } static credential() { return {}; } static credentialFromResult() { return null; } }
export class GoogleAuthProvider extends Provider {}
export class GithubAuthProvider extends Provider {}
export class FacebookAuthProvider extends Provider {}
export class TwitterAuthProvider extends Provider {}
export class OAuthProvider extends Provider {}
export class EmailAuthProvider extends Provider {}

const no = async () => { throw new Error('This game has no online storage here'); };
export const getAnalytics = () => ({});
export const isSupported = async () => false;
export const logEvent = () => {};
export const setUserId = () => {};
export const setUserProperties = () => {};
export const getStorage = () => ({});
export const ref = (_, path = '') => ({ fullPath: path, name: path.split('/').pop() });
export const uploadBytes = no;
export const uploadString = no;
export const uploadBytesResumable = () => ({ on: (e, next, bad) => bad?.(new Error('This game has no online storage here')), then: (ok, bad) => no().then(ok, bad) });
export const getDownloadURL = no;
export const deleteObject = no;
export const listAll = async () => ({ items: [], prefixes: [] });
export const getFunctions = () => ({});
export const httpsCallable = () => no;
export const getPerformance = () => ({});
export const getRemoteConfig = () => ({ settings: {}, defaultConfig: {} });
export const fetchAndActivate = async () => false;
export const getMessaging = () => ({});
export default { initializeApp, getApps, getApp };
