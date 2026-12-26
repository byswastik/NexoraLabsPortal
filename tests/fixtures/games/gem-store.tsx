import { createContext, use, useEffect, useRef, type ComponentProps } from 'react';
import { configureStore, createSlice } from '@reduxjs/toolkit';
import { Provider, useDispatch, useSelector } from 'react-redux';
import { TrophyIcon } from '@heroicons/react/24/solid';
import { IconVolume } from '@tabler/icons-react';
import { animate } from 'animejs';

const gems = createSlice({
  name: 'gems',
  initialState: { count: 0, power: 1 },
  reducers: {
    dig: (s) => { s.count += s.power; },
    buy: (s) => { s.count -= 5; s.power += 1; }
  }
});
const store = configureStore({ reducer: { gems: gems.reducer } });
type Root = ReturnType<typeof store.getState>;

const Skin = createContext('');

// React 19: the ref is an ordinary prop, and a context is its own provider
function Gem({ ref, ...rest }: ComponentProps<'button'>) {
  return <button ref={ref} {...rest} className={`w-40 h-40 rounded-3xl bg-gradient-to-br shadow-xl text-xl font-bold ${use(Skin)}`} />;
}

function Mine() {
  const { count, power } = useSelector((s: Root) => s.gems);
  const dispatch = useDispatch();
  const gem = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (count) animate(gem.current!, { scale: [0.85, 1], duration: 220, ease: 'outBack' }); }, [count]);
  return (
    <main className="min-h-screen bg-slate-900 text-white flex flex-col items-center justify-center gap-6">
      <h1 className="text-3xl font-bold flex items-center gap-3"><TrophyIcon className="w-8 h-8 text-yellow-400" /> Gem Store <IconVolume /></h1>
      <p id="count" className="text-2xl">{count} gems, power {power}</p>
      <Gem id="gem" ref={gem} onClick={() => dispatch(gems.actions.dig())}>Dig</Gem>
      <button id="buy" disabled={count < 5} onClick={() => dispatch(gems.actions.buy())} className="px-6 py-3 rounded-xl bg-yellow-500 text-slate-900 font-bold disabled:opacity-40">Stronger pick, 5 gems</button>
    </main>
  );
}

export default function App() {
  return <Provider store={store}><Skin value="from-cyan-400 to-blue-600"><Mine /></Skin></Provider>;
}
