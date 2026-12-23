import React from 'react';
import { Zap } from 'lucide-react';

interface TileProps { lit: boolean; onTap: () => void }
export const Tile: React.FC<TileProps> = ({ lit, onTap }) => (
  <button onClick={onTap} data-lit={lit} aria-label={lit ? 'Lit tile' : 'Dark tile'} className={`h-28 w-28 rounded-2xl flex items-center justify-center transition-colors ${lit ? 'bg-amber-400 text-slate-900' : 'bg-slate-800 text-slate-600'}`}>
    <Zap size={36} />
  </button>
);
