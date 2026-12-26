/**
 * The picture a shared link shows for a game that has no telling picture of its own: its name, set
 * large in the colour the gallery draws it in, who made it, and a way to press Play. Drawn in the
 * maker's browser, where every script of the world has its letters.
 */
import { coverSeed } from './creatorCards.js';

const HUES = [4, 24, 42, 78, 140, 168, 190, 210, 232, 262, 292, 330];
const W = 960;
const H = 504;

/** Breaks a name into lines that fit; words longer than a line are cut where they must be. */
export function linesFor(name, wide, measure) {
  const lines = [''];
  const add = (piece, gap) => {
    const last = lines[lines.length - 1];
    if (!last || measure(last + gap + piece) <= wide) lines[lines.length - 1] = last ? last + gap + piece : piece;
    else lines.push(piece);
  };
  for (const word of String(name).trim().split(/\s+/)) {
    if (measure(word) <= wide) add(word, ' ');
    else [...word].forEach((letter, i) => add(letter, i ? '' : ' '));
  }
  return lines;
}

function pattern(g, kind, line) {
  g.strokeStyle = g.fillStyle = line;
  g.lineWidth = 3;
  if (kind === 0) {
    for (let y = 16; y < H; y += 30) for (let x = 16; x < W; x += 30) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); }
  } else if (kind === 1) {
    g.lineWidth = 5;
    for (let x = -H; x < W; x += 36) { g.beginPath(); g.moveTo(x, H); g.lineTo(x + H, 0); g.stroke(); }
  } else if (kind === 2) {
    for (let x = 0; x < W; x += 40) g.fillRect(x, 0, 2, H);
    for (let y = 0; y < H; y += 40) g.fillRect(0, y, W, 2);
  } else {
    for (let r = 26; r < W * 1.2; r += 28) { g.beginPath(); g.arc(W * 0.8, H * 1.2, r, 0, 7); g.stroke(); }
  }
}

/** @returns {Promise<string>} a JPEG data URL, or '' where the browser cannot draw it */
export async function drawnCard({ title, author, madeWith, seed = title }) {
  try {
    const font = getComputedStyle(document.documentElement).getPropertyValue('--font-display').trim() || 'sans-serif';
    await Promise.race([document.fonts?.load(`800 90px ${font}`, title), new Promise((late) => { setTimeout(late, 1500); })]).catch(() => {});
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const g = canvas.getContext('2d');
    const { hue, pattern: kind } = coverSeed(seed);
    const h = HUES[hue];
    g.fillStyle = `hsl(${h}, 70%, 16%)`;
    g.fillRect(0, 0, W, H);
    pattern(g, kind, `hsl(${h}, 45%, 24%)`);
    const lit = g.createRadialGradient(W * 0.2, H * 0.1, 0, W * 0.2, H * 0.1, W * 0.75);
    lit.addColorStop(0, `hsla(${h}, 90%, 60%, 0.45)`);
    lit.addColorStop(1, `hsla(${h}, 90%, 60%, 0)`);
    g.fillStyle = lit;
    g.fillRect(0, 0, W, H);
    const floor = g.createLinearGradient(0, H * 0.45, 0, H);
    floor.addColorStop(0, 'rgba(0, 0, 0, 0)');
    floor.addColorStop(1, 'rgba(0, 0, 0, 0.55)');
    g.fillStyle = floor;
    g.fillRect(0, 0, W, H);

    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const room = W * 0.84;
    let size = 116;
    let lines = [];
    for (; size >= 44; size -= 6) {
      g.font = `800 ${size}px ${font}`;
      lines = linesFor(title, room, (t) => g.measureText(t).width);
      // Smaller letters before a word is cut in two; Japanese has no words to cut
      const whole = size < 60 || /[\u3040-\u9fff]/.test(title) || title.split(/\s+/).every((w) => g.measureText(w).width <= room);
      if (whole && lines.length <= 3 && lines.length * size * 1.12 <= H * 0.6) break;
    }
    g.fillStyle = `hsl(${h}, 90%, 92%)`;
    g.shadowColor = `hsla(${h}, 90%, 50%, 0.6)`;
    g.shadowBlur = 36;
    const middle = H * 0.42;
    lines.slice(0, 4).forEach((line, i) => g.fillText(line, W / 2, middle + (i - (Math.min(lines.length, 4) - 1) / 2) * size * 1.12, room));
    g.shadowBlur = 0;

    // Who made it on the left, Play on the right
    g.font = `700 30px ${font}`;
    g.textAlign = 'left';
    g.fillStyle = 'rgba(255, 255, 255, 0.86)';
    g.fillText([author, madeWith].filter(Boolean).join(' · '), 44, H - 56, W - 380);
    g.fillStyle = '#ffd166';
    g.beginPath();
    (g.roundRect || g.rect).call(g, W - 292, H - 90, 248, 66, 33);
    g.fill();
    g.fillStyle = '#11131a';
    g.beginPath();
    g.moveTo(W - 260, H - 71);
    g.lineTo(W - 260, H - 43);
    g.lineTo(W - 236, H - 57);
    g.fill();
    g.font = `800 25px ${font}`;
    g.fillText('NexoraPlay', W - 222, H - 56, 164);
    return canvas.toDataURL('image/jpeg', 0.84);
  } catch (_) {
    return '';
  }
}
