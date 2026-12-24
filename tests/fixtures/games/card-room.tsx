import React, { useMemo, useState } from 'react';
import { Button, Card, ConfigProvider, Modal, Space, Statistic, Tag, theme } from 'antd';
import { PlayCircleOutlined, TrophyFilled } from '@ant-design/icons';
import { Hand } from 'pokersolver';

const SUITS: Record<string, string> = { s: '♠', h: '♥', d: '♦', c: '♣' };
const deck = 'A K Q J T 9 8 7 6 5 4 3 2'.split(' ').flatMap((v) => Object.keys(SUITS).map((s) => v + s));
const dealt = (round: number) => { const d = [...deck]; let n = round * 7919 + 13; for (let i = d.length - 1; i > 0; i -= 1) { n = (n * 1103515245 + 12345) % 2147483648; const j = n % (i + 1); [d[i], d[j]] = [d[j], d[i]]; } return d; };

const Face = ({ card, hidden }: { card: string; hidden?: boolean }) => (
  <span style={{ display: 'inline-grid', placeItems: 'center', width: 46, height: 64, borderRadius: 8, fontSize: 20, fontWeight: 700, background: hidden ? '#1d4ed8' : '#fff', color: /[hd]$/.test(card) ? '#dc2626' : '#111827' }}>{hidden ? '★' : `${card[0] === 'T' ? '10' : card[0]}${SUITS[card[1]]}`}</span>
);

export default function CardRoom() {
  const [round, setRound] = useState(1);
  const [chips, setChips] = useState(100);
  const [end, setEnd] = useState<{ won: boolean; text: string } | null>(null);
  const cards = useMemo(() => dealt(round), [round]);
  const mine = cards.slice(0, 2), theirs = cards.slice(2, 4), table = cards.slice(4, 9);
  const show = () => {
    const a = Hand.solve([...mine, ...table]), b = Hand.solve([...theirs, ...table]);
    const best = Hand.winners([a, b]);
    const won = best.includes(a);
    setChips((n) => n + (won ? 10 : -10));
    setEnd({ won, text: `${a.name} against ${b.name}` });
  };
  return (
    <ConfigProvider theme={{ algorithm: theme.darkAlgorithm, token: { colorPrimary: '#f59e0b' } }}>
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: 'radial-gradient(#166534, #052e16)' }}>
        <Card title="Card Room" extra={<Tag color="gold">Round {round}</Tag>}>
          <Space direction="vertical" size="large">
            <Statistic title="Chips" value={chips} prefix={<TrophyFilled />} />
            <Space>{theirs.map((c) => <Face key={c} card={c} hidden={!end} />)}</Space>
            <Space>{table.map((c) => <Face key={c} card={c} />)}</Space>
            <Space>{mine.map((c) => <Face key={c} card={c} />)}</Space>
            <Button id="show" type="primary" size="large" icon={<PlayCircleOutlined />} onClick={show}>Show the cards</Button>
          </Space>
        </Card>
        <Modal open={Boolean(end)} title={end?.won ? 'You win' : 'They win'} okText="Next round" cancelButtonProps={{ style: { display: 'none' } }} onOk={() => { setEnd(null); setRound((n) => n + 1); }} onCancel={() => setEnd(null)}>{end?.text}</Modal>
      </div>
    </ConfigProvider>
  );
}
