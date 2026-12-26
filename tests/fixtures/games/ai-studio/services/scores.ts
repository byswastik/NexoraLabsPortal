import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, collection, addDoc, onSnapshot, query, orderBy, limit, serverTimestamp } from 'firebase/firestore';
import type { Entry } from '../types';

const app = initializeApp({ apiKey: 'demo', projectId: 'echo-taps' });
const auth = getAuth(app);
const scores = collection(getFirestore(app), 'scores');

export function watchTop(show: (list: Entry[]) => void): () => void {
  let stop = () => {};
  const leave = onAuthStateChanged(auth, (user) => {
    if (!user) { signInAnonymously(auth); return; }
    stop = onSnapshot(query(scores, orderBy('score', 'desc'), limit(3)), (snap) => show(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Entry, 'id'>) }))));
  });
  return () => { leave(); stop(); };
}
export const saveScore = (score: number) => addDoc(scores, { name: `Player ${auth.currentUser?.uid.slice(0, 3)}`, score, at: serverTimestamp() });
