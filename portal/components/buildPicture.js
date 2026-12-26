/**
 * Draws what a player built from its plan alone (shared/builds.js), so no picture has to be kept or sent:
 * a road as a map with its bends, tunnels and drops, a trap as it stands on the sheet, a light puzzle as its bench without the maker's
 * pieces, a dungeon room from the side, a hidden word as its clues over blank tiles.
 */
import { puzzleRows, roomRows, trapThings, wordClues } from '../../shared/builds.js';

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

// The six circuits of Sunset Micro-Drift from above, x and y of 44 points each; the Storm Cup drives them the other way
const CIRCUITS = {
  canyon: [141,33,151,32,166,32,176,33,191,35,200,37,215,40,224,45,235,54,241,62,248,75,251,85,252,99,250,109,246,123,241,132,231,143,224,150,211,157,201,158,187,153,178,149,170,144,160,133,152,128,139,128,132,134,119,142,110,147,97,152,88,151,78,141,74,132,70,118,69,108,68,93,69,83,72,68,75,59,84,47,93,43,107,38,117,36,131,34],
  alpine: [150,33,164,33,182,33,196,32,214,33,228,35,243,45,244,58,233,72,219,76,201,77,187,77,168,77,155,78,140,88,137,101,149,115,163,117,181,118,195,117,213,119,227,121,239,127,243,144,234,153,215,156,202,157,183,158,169,158,151,158,137,157,118,157,104,156,88,148,80,136,76,118,75,105,76,86,77,72,80,54,87,42,104,35,117,33,136,32],
  harbor: [246,97,247,111,247,121,243,134,236,146,225,155,216,157,202,156,189,150,180,139,171,135,157,133,144,138,138,145,127,154,113,157,99,157,90,154,79,146,74,133,74,119,74,109,74,95,73,81,73,72,76,58,81,45,92,35,101,33,115,32,128,37,139,46,147,50,161,53,175,51,182,45,193,37,207,33,221,33,230,36,239,47,244,60,246,74,246,83],
  vineyard: [174,157,188,158,202,158,216,156,225,152,236,145,243,133,240,119,234,106,225,95,224,87,231,76,239,65,241,51,235,38,223,34,213,35,200,39,190,49,179,57,165,61,151,59,145,52,136,42,123,35,110,32,96,34,84,42,77,54,78,63,83,76,93,85,101,96,100,108,92,120,85,127,79,138,82,150,94,157,108,158,122,158,132,157,146,158,160,158],
  salt: [154,32,164,32,178,32,187,33,201,33,210,34,219,37,230,45,236,52,241,60,246,73,247,82,246,96,243,105,239,114,232,125,225,132,215,141,207,146,198,150,185,154,176,157,167,158,153,158,143,157,130,152,124,145,120,137,115,124,113,115,106,104,97,100,89,96,78,87,75,79,73,65,75,56,80,48,90,38,98,34,108,33,122,33,131,32,145,32],
  docks: [167,157,181,157,195,158,209,157,227,152,237,143,238,130,233,117,227,105,231,93,239,81,244,68,244,50,236,39,223,33,209,35,198,43,195,56,192,70,187,88,177,98,164,103,150,100,140,91,136,78,133,64,130,45,121,35,108,32,94,33,82,40,76,52,75,66,84,82,87,95,80,107,76,120,75,134,81,147,93,154,107,157,125,158,139,158,153,157]
};
// The land, the darker patches in it, the shoulder of the road and the kerb
const LANDS = {
  canyon: ['#7a3b2b', '#63302a', '#a66a43', '#e11d48'],
  alpine: ['#4b7460', '#3a6252', '#77808f', '#cbd5e1'],
  harbor: ['#7f8a52', '#66774a', '#b9a07a', '#0ea5e9'],
  vineyard: ['#8d8741', '#75713a', '#9a7b56', '#7e22ce'],
  salt: ['#b7a385', '#a89476', '#d7c7a6', '#ea580c'],
  docks: ['#46506a', '#3a445c', '#5b6475', '#facc15'],
  canyon2: ['#8a5a34', '#73492c', '#b98a55', '#c2410c'],
  alpine2: ['#c3d4e2', '#afc3d4', '#a9bac9', '#38bdf8'],
  harbor2: ['#5d6c55', '#4c5d4b', '#b9a07a', '#0d9488'],
  vineyard2: ['#5f624a', '#515440', '#9a7b56', '#a21caf'],
  salt2: ['#7b86a5', '#6c7795', '#98a3c0', '#f97316'],
  docks2: ['#46506a', '#3a445c', '#5b6475', '#ef4444']
};

export function lapPicture(plan) {
  const flat = CIRCUITS[plan.replace(/2$/, '')], [land, patch, shoulder, kerb] = LANDS[plan];
  const pts = [];
  for (let i = 0; i < flat.length; i += 2) pts.push([flat[i], flat[i + 1]]);
  // Through the middle of each pair, so the bends are round
  const mid = (i) => { const a = pts[i % 44], b = pts[(i + 1) % 44]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
  const [sx, sy] = mid(43);
  const line = `M${n1(sx)} ${n1(sy)}${pts.map(([x, y], i) => { const m = mid(i); return `Q${x} ${y} ${n1(m[0])} ${n1(m[1])}`; }).join('')}Z`;
  const turn = Math.atan2(mid(0)[1] - sy, mid(0)[0] - sx) * 180 / Math.PI;
  let r = hash(plan), patches = '';
  for (let i = 0; i < 16; i++) {
    r = (Math.imul(r, 1103515245) + 12345) >>> 0;
    patches += `<ellipse cx="${(r >>> 8) % W}" cy="${(r >>> 17) % H}" rx="${12 + (r % 26)}" ry="${7 + (r % 13)}"/>`;
  }
  return `<svg class="build-picture" viewBox="0 0 ${W} ${H}" aria-hidden="true" focusable="false"><rect width="${W}" height="${H}" fill="${land}"/><g fill="${patch}" opacity="0.75">${patches}</g>
<g fill="none" stroke-linejoin="round"><path d="${line}" stroke="${shoulder}" stroke-width="25"/><path d="${line}" stroke="#f8f1e7" stroke-width="17.6"/><path d="${line}" stroke="${kerb}" stroke-width="17.6" stroke-dasharray="6 6"/><path d="${line}" stroke="#2a2b37" stroke-width="14"/><path d="${line}" stroke="#ffd166" stroke-opacity="0.6" stroke-width="1.2" stroke-dasharray="5 7"/></g>
<g transform="translate(${n1(sx)} ${n1(sy)}) rotate(${n1(turn)})"><path d="M-3-7h3v3.5h-3zM0-3.5h3V0H0zM-3 0h3v3.5h-3zM0 3.5h3V7H0z" fill="#fff"/><g transform="translate(-13 0)"><rect x="-8" y="-4.4" width="16" height="8.8" rx="2.6" fill="#e11d48" stroke="#160d1c" stroke-width="1.2"/><rect x="-2.5" y="-3.3" width="6" height="6.6" rx="1.2" fill="#160d1c" opacity="0.75"/></g></g></svg>`;
}

const LIGHTS = ['#fff7e6', '#ff5a4e', '#6ee77a', '#5ab4ff'];                                        // of the lamps
const GEMS = ['#ff5a4e', '#6ee77a', '#5ab4ff', '#ffd15a', '#ff7ad9', '#6af0ee', '#fff7e6'];
const LONG = [90, 160, 260, 400];

export function puzzlePicture(plan) {
  const seed = hash(plan), k = 0.27, x0 = (W - 1000 * k) / 2, y0 = (H - 600 * k) / 2, rows = puzzleRows(plan);
  const at = (x, y) => [x0 + x * k, y0 + y * k];
  const walls = rows.filter((t) => t[0] === 2).map(([, x, y, turn, extra]) => {
    const a = turn * Math.PI / 1800, dx = Math.cos(a) * LONG[extra] / 2, dy = Math.sin(a) * LONG[extra] / 2;
    return [x - dx, y - dy, x + dx, y + dy];
  });
  // The light goes straight on to the first wall, as before anybody has put a mirror down
  const beam = ([, x, y, turn, extra]) => {
    const dx = Math.cos(turn * Math.PI / 1800), dy = Math.sin(turn * Math.PI / 1800);
    let far = Math.min(dx > 0 ? (1000 - x) / dx : dx < 0 ? -x / dx : 1e4, dy > 0 ? (600 - y) / dy : dy < 0 ? -y / dy : 1e4);
    for (const [ax, ay, bx, by] of walls) {
      const ex = bx - ax, ey = by - ay, cross = dx * ey - dy * ex;
      if (Math.abs(cross) < 1e-6) continue;
      const t = ((ax - x) * ey - (ay - y) * ex) / cross, u = ((ax - x) * dy - (ay - y) * dx) / cross;
      if (t > 0 && u >= 0 && u <= 1) far = Math.min(far, t);
    }
    const [sx, sy] = at(x, y), [tx, ty] = at(x + dx * far, y + dy * far), line = `M${n1(sx)} ${n1(sy)}L${n1(tx)} ${n1(ty)}`, c = LIGHTS[extra];
    return `<path d="${line}" stroke="${c}" stroke-opacity="0.28" stroke-width="7"/><path d="${line}" stroke="${c}" stroke-width="2.4"/><g transform="translate(${n1(sx)} ${n1(sy)}) rotate(${turn / 10})"><rect x="-9" y="-6.5" width="17" height="13" rx="4" fill="#d6ad62" stroke="#3b260f" stroke-width="1.4"/><circle cx="5" r="3.6" fill="${c}"/></g>`;
  };
  const gem = ([, x, y, , extra]) => {
    const [gx, gy] = at(x, y), c = GEMS[extra];
    return `<g transform="translate(${n1(gx)} ${n1(gy)})"><circle r="15" fill="${c}" opacity="0.2"/><circle r="9.6" fill="#1a1d44" stroke="#d6ad62" stroke-width="2.2"/><path d="M-4-5h8l3 4-7 7.5-7-7.5z" fill="${c}"/><path d="M-7-1h14M-2-1l2 7.5 2-7.5" stroke="#ffffff" stroke-opacity="0.65" fill="none"/></g>`;
  };
  let r = seed, stars = '';
  for (let i = 0; i < 30; i++) {
    r = (Math.imul(r, 1103515245) + 12345) >>> 0;
    stars += `<circle cx="${(r >>> 8) % W}" cy="${(r >>> 17) % H}" r="${0.6 + (r % 3) * 0.35}"/>`;
  }
  return `<svg class="build-picture" viewBox="0 0 ${W} ${H}" aria-hidden="true" focusable="false"><rect width="${W}" height="${H}" fill="#10143a"/><g fill="#fff3d0" opacity="0.5">${stars}</g>
<rect x="${n1(x0 - 5)}" y="${n1(y0 - 5)}" width="${n1(1000 * k + 10)}" height="${n1(600 * k + 10)}" rx="8" fill="#232a63" stroke="#c99c50" stroke-width="3"/>
<g stroke-linecap="round" fill="none">${walls.map((w) => { const [ax, ay] = at(w[0], w[1]), [bx, by] = at(w[2], w[3]), d = `M${n1(ax)} ${n1(ay)}L${n1(bx)} ${n1(by)}`; return `<path d="${d}" stroke="#0a0c26" stroke-width="8"/><path d="${d}" stroke="#7d86b4" stroke-width="5"/>`; }).join('')}${rows.filter((t) => t[0] === 0).map(beam).join('')}</g>${rows.filter((t) => t[0] === 1).map(gem).join('')}</svg>`;
}

// The seven floors of the dungeon: wall, stone, light
const DUNGEONS = [['#2a1e16', '#8a6c4e', '#ffb35c'], ['#17263a', '#7d9cc0', '#a8dcff'], ['#251830', '#8a6ba4', '#d9a8ff'], ['#152a24', '#649a84', '#8dffc4'], ['#30150f', '#a3543c', '#ff8a3a'], ['#2b2412', '#a08a50', '#ffd66e'], ['#1f1f2c', '#80809c', '#ffd27a']];

export function roomPicture(plan) {
  const rows = roomRows(plan), look = (rows.find((t) => t[0] === 19) || [])[1] || 0, [wall, stone, light] = DUNGEONS[look], q = 9.5, x0 = 8, glow = `d${hash(plan)}`;
  const at = (c, r) => [x0 + c * q, r * q], gone = new Set();
  for (const [part, c, r, w] of rows) if (r === 19 && part !== 19) for (let i = c; i < c + w; i++) gone.add(i);
  const box = (c, r, w, h, fill, more = '') => { const [x, y] = at(c, r); return `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(w * q)}" height="${n1(h * q)}" fill="${fill}"${more}/>`; };
  const teeth = (c, foot, w, up) => { let d = ''; for (let i = 0; i < w; i++) { const [x, y] = at(c + i, foot); d += `M${n1(x + 0.6)} ${n1(y)}l${n1(q / 2 - 0.6)} ${up ? -8 : 8}l${n1(q / 2 - 0.6)} ${up ? 8 : -8}z`; } return `<path d="${d}" fill="#dfe3ea" stroke="#0c0906" stroke-width="0.7"/>`; };
  const gate = (c, r, off) => { const [x, y] = at(c, r + 1); return `<g transform="translate(${n1(x + q)} ${n1(y)})"><circle cy="-9" r="30" fill="url(#${glow})" opacity="${off ? 0.3 : 0.9}"/><path d="M-6.5 0v-14a6.5 6.5 0 0 1 13 0v14z" fill="${off ? '#5c4632' : '#7a4a22'}" stroke="${off ? '#2c2018' : '#ffd27a'}" stroke-width="1.6"/>${off ? '<path d="M-3-12l6 6M3-12l-6 6" stroke="#e0503c" stroke-width="1.6"/>' : '<circle cx="3" cy="-7" r="1.2" fill="#ffd27a"/>'}</g>`; };
  let floor = '';
  for (let c = 0; c < 32; c++) if (!gone.has(c)) floor += box(c, 19, 1.02, 1, stone);
  const drawn = rows.map(([part, c, r, w]) => {
    const [x, y] = at(c, r);
    const slab = (fill, more) => box(c, r, w, r === 19 ? 1 : 0.7, fill, more);
    return [
      () => gate(c, r), () => slab(stone), () => slab(stone, ' opacity="0.72" stroke="#0c0906" stroke-width="1" stroke-dasharray="3 2.5"'), () => slab('#a06c36'),
      () => slab('#bfe9ff'), () => slab('#59616e') + `<path d="M${n1(x + 6)} ${n1(y + 1.2)}l-3.5 2.3 3.5 2.3" stroke="#ffd27a" fill="none" stroke-width="1.4"/>`,
      () => slab('#59616e') + `<path d="M${n1(x + w * q - 6)} ${n1(y + 1.2)}l3.5 2.3-3.5 2.3" stroke="#ffd27a" fill="none" stroke-width="1.4"/>`,
      () => teeth(c, r + 1, w, true), () => teeth(c, r === 1 ? 0.7 : r, w, false), () => `<path d="M${n1(x - 1.5)} ${n1(r === 1 ? 6.6 : y)}h12l-6 12z" fill="${stone}" stroke="#0c0906" stroke-width="0.8"/>`,
      () => `<path d="M${n1(x)} ${n1(y + q)}h19" stroke="#e0503c" stroke-width="2.6" stroke-dasharray="3 2"/>`,
      () => `<path d="M${n1(x + 2)} ${n1(y + q - 5)}h15M${n1(x + 4)} ${n1(y + q - 4)}l11 2-11 2" stroke="#ffb43a" stroke-width="2" fill="none"/>`,
      () => `<path d="M${c ? n1(x + 2) : 14} ${n1(y + 4)}h${c ? -13 : 13}" stroke="#ff8a5c" stroke-width="2.2" stroke-linecap="round"/>`,
      () => `<rect x="${n1(x + 3)}" y="${n1(y + q - 8)}" width="13" height="8" rx="2" fill="#8a4f22" stroke="#ffd27a" stroke-width="1"/>`,
      () => gate(c, r, true), () => slab('#8c7a5a') + `<path d="M${n1(x + 2 * q)} ${n1(y - 2)}v-12m-3 3l3-3 3 3" stroke="#9ad07a" stroke-width="1.4" fill="none"/>`,
      () => teeth(c, 20, w, true)
    ][part]?.() || '';
  }).join('');
  const torch = [84, 320, 556].map((x) => `<circle cx="${n1(x0 + x * 0.475)}" cy="58" r="52" fill="url(#${glow})" opacity="0.7"/><circle cx="${n1(x0 + x * 0.475)}" cy="58" r="2.6" fill="${light}"/>`).join('');
  return `<svg class="build-picture" viewBox="0 0 ${W} ${H}" aria-hidden="true" focusable="false"><defs><radialGradient id="${glow}"><stop stop-color="${light}" stop-opacity="0.5"/><stop offset="1" stop-color="${light}" stop-opacity="0"/></radialGradient></defs><rect width="${W}" height="${H}" fill="#0e0a07"/><rect x="${x0}" width="${W - 2 * x0}" height="${H}" fill="${wall}"/>${torch}
<path d="M0 0h${W}v${H}h-10V7H10v${H - 7}H0z" fill="${stone}" opacity="0.8"/>${floor}${drawn}
<g transform="translate(30 180.5)"><rect x="-4.5" y="-10" width="9" height="10" rx="2" fill="#e88a2a" stroke="#0c0906" stroke-width="0.8"/><rect x="-4.5" y="-10" width="9" height="4.5" rx="2" fill="#c9d1da"/></g>${rows.some((t) => t[0] === 17) ? `<rect width="${W}" height="${H}" fill="#05040a" opacity="0.42"/>` : ''}</svg>`;
}

// Wood for the letters, paper for the clues, as on the workbench of Cipher Blocks
const BENCHES = [['#a4482a', '#5e2412'], ['#3b5c8c', '#1f2f52'], ['#3f6f56', '#1d3a2c'], ['#6e4a86', '#382348']];

export function wordPicture(plan) {
  const seed = hash(plan), length = plan.indexOf(';'), clues = wordClues(plan), [top, low] = BENCHES[seed % BENCHES.length];
  const s = Math.min(38, (W - 34) / length - 5), x0 = (W - length * (s + 5) + 5) / 2, y = 112;
  const tiles = Array.from({ length }, (_, i) => `<g transform="translate(${n1(x0 + i * (s + 5))} ${n1(y + ((seed >> i) & 1) * 3)})"><rect y="4" width="${n1(s)}" height="${n1(s)}" rx="${n1(s * 0.17)}" fill="#8a5a2c"/><rect width="${n1(s)}" height="${n1(s)}" rx="${n1(s * 0.17)}" fill="#f2d9a8"/><rect x="2" y="1.5" width="${n1(s - 4)}" height="${n1(s * 0.3)}" rx="${n1(s * 0.12)}" fill="#fff6df" opacity="0.75"/><text x="${n1(s / 2)}" y="${n1(s * 0.72)}" text-anchor="middle" font-size="${n1(s * 0.6)}" font-weight="800" fill="#b98a52">?</text></g>`).join('');
  const size = clues.join('').length > 11 ? 19 : 23, wide = clues.map((c) => c.length * size * 0.72 + 26), all = wide.reduce((a, b) => a + b, 12 * (clues.length - 1));
  let x = (W - all) / 2;
  const notes = clues.map((c, i) => {
    const w = wide[i], cx = x + w / 2;
    x += w + 12;
    return `<g transform="rotate(${i ? 2 : -2} ${n1(cx)} 58)"><rect x="${n1(cx - w / 2)}" y="38" width="${n1(w)}" height="40" rx="5" fill="#fbf0da"/><path d="M${n1(cx - 12)} 33h24v10h-24z" fill="#f2b632" opacity="0.85"/><text x="${n1(cx)}" y="${n1(59 + size * 0.36)}" text-anchor="middle" font-size="${size}" font-weight="800" letter-spacing="1" fill="#2a170c">${c}</text></g>`;
  }).join('');
  return `<svg class="build-picture" viewBox="0 0 ${W} ${H}" aria-hidden="true" focusable="false"><defs><linearGradient id="w${seed}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${top}"/><stop offset="1" stop-color="${low}"/></linearGradient></defs>
<rect width="${W}" height="${H}" fill="url(#w${seed})"/><path d="M0 172h${W}v18H0z" fill="#000" opacity="0.18"/><g font-family="'Plus Jakarta Sans', system-ui, sans-serif">${notes}${tiles}</g></svg>`;
}

export const buildPicture = (game, plan) => ({ 'word-block': wordPicture,  'neon-drift-3d': roadPicture, 'glitch-dungeon': roomPicture, 'laser-path': puzzlePicture, 'cyber-drifter-2099': lapPicture }[game] || trapPicture)(plan);
