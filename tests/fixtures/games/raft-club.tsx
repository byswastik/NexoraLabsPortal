import { useEffect, useState } from 'react';
import { ClerkProvider, SignedIn, SignedOut, SignInButton, useUser } from '@clerk/clerk-react';
import { init, id } from '@instantdb/react';
import { sdk } from '@farcaster/miniapp-sdk';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { Preferences } from '@capacitor/preferences';

const db = init({ appId: 'raft-club' });

function Raft() {
  const { user } = useUser();
  const [at, setAt] = useState(0);
  const [best, setBest] = useState('none');
  const { isLoading, data } = db.useQuery({ runs: { $: { order: { far: 'desc' }, limit: 3 } } });
  useEffect(() => {
    sdk.actions.ready();
    Preferences.get({ key: 'best' }).then(({ value }) => setBest(value ?? 'none'));
  }, []);
  const paddle = () => { setAt((x) => Math.min(100, x + 10)); Haptics.impact({ style: ImpactStyle.Light }); };
  const land = async () => {
    await db.transact(db.tx.runs[id()].update({ name: user!.username, far: at }));
    if (best === 'none' || at > Number(best)) { await Preferences.set({ key: 'best', value: String(at) }); setBest(String(at)); }
    setAt(0);
  };
  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-300 to-cyan-700 flex flex-col items-center justify-center gap-6 text-white">
      <h1 className="text-4xl font-black drop-shadow">Raft Club</h1>
      <p id="who">Captain {user?.fullName}, best {best}</p>
      <div className="relative w-80 h-24 rounded-2xl bg-cyan-800/70 overflow-hidden">
        <div className="absolute bottom-0 w-full h-8 bg-cyan-500/60" />
        <div className="absolute bottom-5 w-16 h-5 rounded bg-amber-700 border-b-4 border-amber-900 transition-all" style={{ left: `${at * 0.8}%` }} />
      </div>
      <div className="flex gap-3">
        <button id="paddle" onClick={paddle} className="px-6 py-3 rounded-xl bg-amber-400 text-amber-950 font-bold">Paddle</button>
        <button id="land" onClick={land} className="px-6 py-3 rounded-xl bg-white/20 font-bold">Land</button>
      </div>
      <ol id="runs" className="text-sm">{isLoading ? 'Loading' : data.runs.map((r: { id: string; name: string; far: number }) => <li key={r.id}>{r.name} {r.far} m</li>)}</ol>
    </div>
  );
}

export default function App() {
  return (
    <ClerkProvider publishableKey="pk_test_raft">
      <SignedOut><SignInButton /></SignedOut>
      <SignedIn><Raft /></SignedIn>
    </ClerkProvider>
  );
}
