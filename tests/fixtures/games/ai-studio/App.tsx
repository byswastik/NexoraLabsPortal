import React, { useCallback, useEffect, useState } from 'react';
import { GameStatus, type Entry } from './types';
import { Tile } from './components/Tile';
import { closingLine } from './services/geminiService';
import { saveScore, watchTop } from './services/scores';

const ROUNDS = 5;
const App: React.FC = () => {
  const [status, setStatus] = useState<GameStatus>(GameStatus.Idle);
  const [lit, setLit] = useState(4);
  const [score, setScore] = useState(0);
  const [line, setLine] = useState('');
  const [top, setTop] = useState<Entry[]>([]);

  useEffect(() => watchTop(setTop), []);

  const tap = useCallback((i: number) => {
    if (status !== GameStatus.Playing || i !== lit) return;
    const next = score + 1;
    setScore(next);
    setLit((lit * 5 + 2) % 9 === lit ? (lit + 1) % 9 : (lit * 5 + 2) % 9);
    if (next === ROUNDS) {
      setStatus(GameStatus.Over);
      saveScore(next);
      closingLine(next).then(setLine);
    }
  }, [status, lit, score]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-5 text-white">
      <h1 className="text-4xl font-black tracking-tight">Echo Taps</h1>
      {status === GameStatus.Playing ? (
        <div className="grid grid-cols-3 gap-3">{Array.from({ length: 9 }, (_, i) => <Tile key={i} lit={i === lit} onTap={() => tap(i)} />)}</div>
      ) : (
        <>
          {line && <p id="line" className="text-amber-300">{line}</p>}
          <button onClick={() => { setScore(0); setLine(''); setStatus(GameStatus.Playing); }} className="rounded-full bg-amber-400 px-8 py-3 font-bold text-slate-900">{status === GameStatus.Over ? 'Again' : 'Start'}</button>
        </>
      )}
      <ol id="top" className="text-slate-300">{top.map((e) => <li key={e.id}>{e.name}: {e.score}</li>)}</ol>
    </div>
  );
};

export default App;
