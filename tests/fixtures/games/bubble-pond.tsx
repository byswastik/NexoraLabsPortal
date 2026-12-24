import React, { useCallback, useState } from 'react';
import { Stage, Container, Graphics, Text, useTick } from '@pixi/react';
import { TextStyle } from 'pixi.js';

const W = 360, H = 480;
type Bubble = { id: number; x: number; y: number; r: number; speed: number; hue: number };
const COLORS = [0x6ee7ff, 0xffd166, 0xff8fab, 0xb8f2a0, 0xc4a1ff];
let next = 0;
const fresh = (y = H + 40): Bubble => { next += 1; return { id: next, x: 40 + ((next * 97) % (W - 80)), y, r: 20 + ((next * 13) % 18), speed: 0.7 + ((next * 7) % 10) / 12, hue: next % COLORS.length }; };

const label = new TextStyle({ fontFamily: 'Trebuchet MS, sans-serif', fontSize: 26, fontWeight: 'bold', fill: '#ffffff', stroke: { color: '#0b2447', width: 5 } });

function Water() {
  const draw = useCallback((g: any) => {
    g.clear();
    for (let i = 0; i < 12; i += 1) { g.beginFill(0x0b2447 + i * 0x02060b); g.drawRect(0, (i * H) / 12, W, H / 12 + 1); g.endFill(); }
    for (let i = 0; i < 7; i += 1) { g.lineStyle(5, 0x2fa66a, 0.8); g.moveTo(26 + i * 52, H); g.quadraticCurveTo(6 + i * 52, H - 50, 30 + i * 52, H - 60 - (i % 3) * 22); }
  }, []);
  return <Graphics draw={draw} />;
}

function BubbleView({ bubble, onPop }: { bubble: Bubble; onPop: (id: number) => void }) {
  const draw = useCallback((g: any) => {
    g.clear();
    g.beginFill(COLORS[bubble.hue], 0.45); g.drawCircle(0, 0, bubble.r); g.endFill();
    g.beginFill(0xffffff, 0.8); g.drawCircle(-bubble.r * 0.35, -bubble.r * 0.4, bubble.r * 0.18); g.endFill();
  }, [bubble.r, bubble.hue]);
  return <Container position={[bubble.x, bubble.y]} interactive={true} cursor="pointer" pointerdown={() => onPop(bubble.id)}><Graphics draw={draw} /></Container>;
}

function Pond() {
  const [bubbles, setBubbles] = useState<Bubble[]>(() => [420, 330, 250, 170, 100].map((y) => fresh(y)));
  const [popped, setPopped] = useState(0);
  const [lost, setLost] = useState(0);
  useTick((delta) => {
    setBubbles((all) => all.map((b) => ({ ...b, y: b.y - b.speed * delta })).map((b) => { if (b.y > -40) return b; setLost((n) => n + 1); return fresh(); }));
  });
  const pop = (id: number) => { setPopped((n) => n + 1); setBubbles((all) => all.map((b) => (b.id === id ? fresh() : b))); };
  document.body.dataset.popped = String(popped);
  document.body.dataset.first = JSON.stringify(bubbles.map((b) => [Math.round(b.x), Math.round(b.y)]));
  return (
    <Container>
      <Water />
      {bubbles.map((b) => <BubbleView key={b.id} bubble={b} onPop={pop} />)}
      <Text text={`Popped ${popped}`} x={14} y={12} style={label} />
      <Text text={`Got away ${lost}`} anchor={[1, 0]} x={W - 14} y={12} style={label} />
    </Container>
  );
}

export default function BubblePond() {
  return <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: '#071a35' }}><Stage width={W} height={H} options={{ backgroundColor: 0x0b2447 }}><Pond /></Stage></div>;
}
