/**
 * Draws what a player built from its plan alone (shared/builds.js), so no picture has to be kept or sent:
 * a road as a map with its bends, tunnels and drops, a trap as it stands on the sheet.
 */
import { trapThings } from '../../shared/builds.js';

const W = 320, H = 190;
const n1 = (v) => Math.round(v * 10) / 10;
const pathOf = (points) => points.map(([x, y], i) => `${i ? 'L' : 'M'}${n1(x)} ${n1(y)}`).join('');

// How far each piece turns, in degrees over its length: the same order as the pieces in the game
const TURNS = [0, -58, 58, -150, 150, 'S', 20, -24, 0, 0];
const STEPS = 14;
// Five evenings, as on the way down the mountain
const SKIES = [['#3a1b46', '#7c2f4c'], ['#13233f', '#2b4a63'], ['#1c2b4c', '#51638c'], ['#3b2350', '#9a5168'], ['#14373b', '#3f7d6f']];

function hash(text) {
  let h = 7;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) >>> 0;
  return h;
}

export function roadPicture(plan) {
  let x = 0, y = 0, dir = -Math.PI / 2;
  const legs = [];
  for (const digit of plan) {
    const id = Number(digit), turn = TURNS[id], points = [[x, y]];
    for (let i = 0; i < STEPS; i++) {
      const bend = turn === 'S' ? (i < STEPS / 2 ? 9 : -9) : turn / STEPS;
      dir += (bend * Math.PI) / 180;
      // Hairpins are tight, straights are long
      const step = Math.abs(turn) === 150 ? 3.4 : turn === 0 ? 5 : 4.6;
      x += Math.cos(dir) * step;
      y += Math.sin(dir) * step;
      points.push([x, y]);
    }
    legs.push({ id, points });
  }
  const all = legs.flatMap((l) => l.points);
  const xs = all.map((p) => p[0]), ys = all.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  // A long thin road lies down, so it fills its card
  const flat = y1 - y0 > (x1 - x0) * 1.15;
  const [w, h] = flat ? [y1 - y0, x1 - x0] : [x1 - x0, y1 - y0];
  const k = Math.min((W - 64) / Math.max(1, w), (H - 58) / Math.max(1, h), 1.7);
  const put = ([px, py]) => (flat ? [W / 2 + (py - (y0 + y1) / 2) * -k, H / 2 + (px - (x0 + x1) / 2) * k] : [W / 2 + (px - (x0 + x1) / 2) * k, H / 2 + (py - (y0 + y1) / 2) * k]);
  legs.forEach((l) => { l.points = l.points.map(put); });
  const road = pathOf(legs.flatMap((l, i) => (i ? l.points.slice(1) : l.points)));
  const wide = Math.max(6, Math.min(11, 7.4 * k));
  const seed = hash(plan), [top, low] = SKIES[seed % SKIES.length];
  const over = (l, color, width, dash = '') => `<path d="${pathOf(l.points)}" fill="none" stroke="${color}" stroke-width="${n1(width)}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
  const marks = legs.map((l) => {
    if (l.id === 6) return over(l, '#0c0a14', wide * 1.75) + over(l, '#a59fd6', wide * 0.5, '3 5');
    if (l.id === 8) return over(l, '#e0503c', wide * 1.75) + over(l, '#4a4456', wide) + over(l, '#ffd27a', wide * 0.4, '2 6');
    if (l.id === 7) return over(l, '#ff8a4d', wide * 0.55, '1.5 5');
    if (l.id === 3 || l.id === 4) return over(l, '#ffffff', wide * 1.42, '3 3') + over(l, '#ff5a4d', wide * 1.42, '0 3 3 0') + over(l, '#4a4456', wide) + over(l, '#fff3dc', wide * 0.12, '4 5');
    return '';
  }).join('');
  const [sx, sy] = legs[0].points[0], end = legs[legs.length - 1].points, [ex, ey] = end[end.length - 1];
  // Trees and hills where the road is not
  const crowded = (tx, ty) => legs.some((l) => l.points.some(([px, py]) => Math.hypot(px - tx, py - ty) < wide * 1.7 + 6));
  let trees = '';
  for (let i = 0, r = seed; i < 46; i++) {
    r = (Math.imul(r, 1103515245) + 12345) >>> 0;
    const tx = 8 + ((r >>> 8) % (W - 16)), ty = 12 + ((r >>> 17) % (H - 20)), s = 4 + (r % 4);
    if (!crowded(tx, ty)) trees += `<path d="M${tx} ${ty - s * 1.6}l${s} ${s * 1.9}h${-2 * s}z"/>`;
  }
  return `<svg class="build-picture" viewBox="0 0 ${W} ${H}" aria-hidden="true" focusable="false"><defs><linearGradient id="r${seed}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${top}"/><stop offset="1" stop-color="${low}"/></linearGradient></defs>
<rect width="${W}" height="${H}" fill="url(#r${seed})"/><g fill="#0d1a1c" opacity="0.42">${trees}</g>
<g stroke-linejoin="round" stroke-linecap="butt"><path d="${road}" fill="none" stroke="#120d1c" stroke-opacity="0.55" stroke-width="${n1(wide * 1.9)}"/><path d="${road}" fill="none" stroke="#efe6d6" stroke-width="${n1(wide * 1.32)}"/><path d="${road}" fill="none" stroke="#4a4456" stroke-width="${n1(wide)}"/><path d="${road}" fill="none" stroke="#fff3dc" stroke-width="${n1(wide * 0.12)}" stroke-dasharray="4 5"/>${marks}</g>
<circle cx="${n1(sx)}" cy="${n1(sy)}" r="${n1(wide * 0.72)}" fill="#7ee0c3" stroke="#120d1c" stroke-width="2"/>
<g transform="translate(${n1(ex)} ${n1(ey)})"><path d="M0 3V-19" stroke="#120d1c" stroke-width="3.4" stroke-linecap="round"/><path d="M1-19h16v11H1z" fill="#ffffff" stroke="#120d1c" stroke-width="1.6"/><path d="M1-19h4v3.7H1zM9-19h4v3.7H9zM5-15.3h4v3.7H5zM13-15.3h4v3.7h-4zM1-11.6h4v3.6H1zM9-11.6h4v3.6H9z" fill="#120d1c"/></g></svg>`;
}

const egg = (x, y, r) => `<g transform="translate(${n1(x)} ${n1(y)})"><path d="M0${n1(-r * 1.3)}C${n1(r * 0.75)}${n1(-r * 1.3)} ${n1(r)}${n1(-r * 0.2)} ${n1(r)} ${n1(r * 0.2)}A${n1(r)} ${n1(r)} 0 0 1 ${n1(-r)} ${n1(r * 0.2)}C${n1(-r)}${n1(-r * 0.2)} ${n1(-r * 0.75)}${n1(-r * 1.3)} 0${n1(-r * 1.3)}Z" fill="#fff6e3" stroke="#3a2f2a" stroke-width="1.7"/><path d="M${n1(-r * 0.6)}${n1(-r * 0.34)}l${n1(r * 0.42)} ${n1(r * 0.26)}M${n1(r * 0.6)}${n1(-r * 0.34)}l${n1(-r * 0.42)} ${n1(r * 0.26)}M${n1(-r * 0.36)} ${n1(r * 0.62)}q${n1(r * 0.36)}${n1(-r * 0.3)} ${n1(r * 0.72)} 0" fill="none" stroke="#3a2f2a" stroke-width="1.5" stroke-linecap="round"/><circle cx="${n1(-r * 0.34)}" cy="${n1(r * 0.12)}" r="1.3" fill="#3a2f2a"/><circle cx="${n1(r * 0.34)}" cy="${n1(r * 0.12)}" r="1.3" fill="#3a2f2a"/></g>`;

const INK = 'stroke="#3a2f2a" stroke-width="1.6" stroke-linejoin="round"';
const R = 9.5;
const THINGS = {
  wood: (w, h) => `<rect x="${n1(-w / 2)}" y="${n1(-h / 2)}" width="${n1(w)}" height="${n1(h)}" rx="1.5" fill="#c98f4e" ${INK}/><path d="M${n1(-w / 2 + 3)} 0H${n1(w / 2 - 3)}" stroke="#8a5a2b" stroke-width="1" fill="none"/>`,
  glass: (w, h) => `<rect x="${n1(-w / 2)}" y="${n1(-h / 2)}" width="${n1(w)}" height="${n1(h)}" rx="1.5" fill="#bfe7f5" fill-opacity="0.85" stroke="#4b8aa6" stroke-width="1.6"/><path d="M${n1(-w / 2 + 3)} ${n1(h / 2 - 2)}L${n1(-w / 2 + h)} ${n1(-h / 2 + 2)}" stroke="#ffffff" stroke-width="1.6" fill="none"/>`,
  stone: (w, h) => `<rect x="${n1(-w / 2)}" y="${n1(-h / 2)}" width="${n1(w)}" height="${n1(h)}" rx="2.5" fill="#9aa1a8" ${INK}/><path d="M${n1(-w / 2 + 3)} ${n1(-h / 6)}h${n1(w * 0.4)}M${n1(-w * 0.05)} ${n1(h / 5)}h${n1(w * 0.36)}" stroke="#6d747c" stroke-width="1.2" fill="none"/>`,
  spring: (w, h) => `<rect x="${n1(-w / 2)}" y="${n1(-h / 2)}" width="${n1(w)}" height="${n1(Math.max(4, h * 0.6))}" rx="2.5" fill="#f2a93b" ${INK}/><path d="M${n1(-w / 2 + 4)} ${n1(h / 2)}l4-4 4 4 4-4 4 4M${n1(w / 2 - 20)} ${n1(h / 2)}l4-4 4 4 4-4 4 4" fill="none" stroke="#3a2f2a" stroke-width="1.3"/>`,
  belt: (w) => `<rect x="${n1(-w / 2)}" y="-4.5" width="${n1(w)}" height="9" rx="4.5" fill="#5b6470" ${INK}/><path d="M${n1(-w / 2 + 9)}-2l3 2-3 2M-1.5-2l3 2-3 2M${n1(w / 2 - 12)}-2l3 2-3 2" fill="none" stroke="#ffd27a" stroke-width="1.4"/>`,
  hazard: () => `<rect x="-8" y="-10" width="16" height="20" rx="3" fill="#d8402f" ${INK}/><path d="M-8-4h16M-8 5h16" stroke="#3a2f2a" stroke-width="1.2"/><path d="M0-10c0-4 3-3 4-6" fill="none" stroke="#3a2f2a" stroke-width="1.4"/><circle cx="4.5" cy="-17" r="2" fill="#ffb547"/>`,
  rock: () => `<circle r="${R}" fill="#8b8f94" ${INK}/><path d="M-4-4l4 2 3-3M1 4l4-1" fill="none" stroke="#5f656b" stroke-width="1.3"/>`,
  fan: () => `<circle r="10" fill="#e8eef2" ${INK}/><path d="M0 0c-1-6 5-8 6-4S2 1 0 0c6-1 8 5 4 6S-1 2 0 0c1 6-5 8-6 4S-2-1 0 0c-6 1-8-5-4-6s5 4 4 6z" fill="#4aa3c7"/><path d="M13-5h7M13 0h10M13 5h7" stroke="#4aa3c7" stroke-width="1.6" stroke-linecap="round"/>`,
  cannon: () => `<rect x="-6" y="-5.5" width="22" height="11" rx="3" fill="#4b4f57" ${INK}/><rect x="13" y="-7" width="5" height="14" rx="1.5" fill="#33363c" ${INK}/><circle cx="-4" cy="0" r="7.5" fill="#4b4f57" ${INK}/>`
};

export function trapPicture(plan) {
  const seed = hash(plan), sx = (v) => 16 + (v / 1000) * (W - 32), sy = (v) => 10 + (v / 1000) * (H - 32);
  const parts = trapThings(plan).map((t) => {
    const x = sx(t.x), y = sy(t.y);
    if (t.type === 'egg') return egg(x, y - 1, R * 0.92);
    if (t.type === 'balloon') return `<path d="M${n1(x)} ${n1(y + 12)}v12" stroke="#3a2f2a" stroke-width="1.2"/><ellipse cx="${n1(x)}" cy="${n1(y)}" rx="10.5" ry="12" fill="#e4576b" ${INK}/><path d="M${n1(x - 5)} ${n1(y - 5)}q2-3 5-3" stroke="#ffffff" stroke-width="1.6" fill="none" stroke-linecap="round"/>${egg(x, y + 34, R * 0.9)}`;
    return `<g transform="translate(${n1(x)} ${n1(y)}) rotate(${t.turn})">${THINGS[t.type]((t.w / 1000) * (W - 32), Math.max(4, (t.h / 1000) * (H - 32)))}</g>`;
  }).join('');
  const lines = Array.from({ length: 9 }, (_, i) => `M0 ${18 + i * 20}H${W}`).join('');
  return `<svg class="build-picture" viewBox="0 0 ${W} ${H}" aria-hidden="true" focusable="false"><rect width="${W}" height="${H}" fill="${['#fdf6e6', '#f6f3ea', '#fbf1ea'][seed % 3]}"/><path d="${lines}" stroke="#c9dbe6" stroke-width="1"/><path d="M0 ${H - 21}H${W}V${H}H0z" fill="#d9b98a"/><path d="M0 ${H - 21}H${W}" stroke="#3a2f2a" stroke-width="2"/>${parts}</svg>`;
}

export const buildPicture = (game, plan) => (game === 'neon-drift-3d' ? roadPicture(plan) : trapPicture(plan));
