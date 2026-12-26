"use client";

import React, { useEffect, useState } from 'react';
import { RotateCcw, Trophy } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

type Grid = boolean[];
const SIZE = 5;

const fresh = (): Grid => {
  let g: Grid = Array(SIZE * SIZE).fill(false);
  for (const i of [2, 7, 11, 18, 22]) g = press(g, i);
  return g;
};

function press(g: Grid, i: number): Grid {
  const x = i % SIZE;
  return g.map((on, j) => (j === i || j === i - SIZE || j === i + SIZE || (j === i - 1 && x > 0) || (j === i + 1 && x < SIZE - 1) ? !on : on));
}

export default function LightsOutGame() {
  const [grid, setGrid] = useState<Grid>(fresh);
  const [moves, setMoves] = useState<number>(0);
  const [best, setBest] = useState<number>(() => Number(localStorage.getItem('lights-best') || 0));
  const lit = grid.filter(Boolean).length;

  useEffect(() => {
    if (lit === 0 && moves > 0 && (best === 0 || moves < best)) {
      setBest(moves);
      localStorage.setItem('lights-best', String(moves));
    }
  }, [lit, moves, best]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-6 bg-gradient-to-b from-indigo-950 via-slate-900 to-black p-6 text-white">
      <h1 className="text-4xl font-black tracking-tight">Lights Out Tower</h1>
      <Card className="border-white/10 bg-white/5 text-white">
        <CardContent className="p-5">
          <div className="grid grid-cols-5 gap-2">
            {grid.map((on, i) => (
              <button
                key={i}
                aria-label={`Lamp ${i + 1}`}
                onClick={() => { setGrid(press(grid, i)); setMoves(moves + 1); }}
                className={`h-14 w-14 rounded-xl transition-all duration-200 ${on ? 'bg-amber-300 shadow-[0_0_24px_rgba(252,211,77,0.8)]' : 'bg-slate-700 hover:bg-slate-600'}`}
              />
            ))}
          </div>
        </CardContent>
      </Card>
      <div className="flex items-center gap-4 text-slate-300">
        <span id="moves">{moves} moves</span>
        <span id="best" className="flex items-center gap-1"><Trophy size={18} className="text-amber-300" /> {best || 'none yet'}</span>
        <Button variant="secondary" size="sm" onClick={() => { setGrid(fresh()); setMoves(0); }}><RotateCcw size={16} className="mr-2" /> Again</Button>
      </div>
    </div>
  );
}
