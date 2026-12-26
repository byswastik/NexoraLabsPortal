/**
 * A link as a QR code, drawn here so that no other site ever hears which game somebody plays.
 * Bytes, error correction M, versions 1 to 10: enough for every address of this site (213 bytes).
 */
const TOTAL = [26, 44, 70, 100, 134, 172, 196, 242, 292, 346];
const EC_PER_BLOCK = [10, 16, 26, 18, 24, 16, 18, 22, 22, 26];
const BLOCKS = [1, 1, 1, 2, 2, 4, 4, 4, 5, 5];
const ALIGN = [[], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];

// Arithmetic in the field of 256 numbers that the error correction uses
const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);
for (let i = 0, x = 1; i < 255; i++) {
  EXP[i] = EXP[i + 255] = x;
  LOG[x] = i;
  x = (x << 1) ^ (x & 128 ? 0x11d : 0);
}
const times = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);

function correction(data, count) {
  let poly = [1];
  for (let i = 0; i < count; i++) {
    poly = [...poly, 0].map((v, k) => v ^ (k ? times(poly[k - 1], EXP[i]) : 0));
  }
  const rest = new Uint8Array(data.length + count);
  rest.set(data);
  for (let i = 0; i < data.length; i++) {
    const lead = rest[i];
    if (lead) poly.forEach((p, k) => { rest[i + k] ^= times(p, lead); });
  }
  return rest.slice(data.length);
}

function codewords(bytes, v) {
  const room = TOTAL[v] - EC_PER_BLOCK[v] * BLOCKS[v];
  const bits = [];
  const put = (value, n) => { for (let i = n - 1; i >= 0; i--) bits.push((value >> i) & 1); };
  put(4, 4);
  put(bytes.length, v < 9 ? 8 : 16);
  bytes.forEach((b) => put(b, 8));
  put(0, Math.min(4, room * 8 - bits.length));
  while (bits.length % 8) bits.push(0);
  const data = [];
  for (let i = 0; i < bits.length; i += 8) data.push(bits.slice(i, i + 8).reduce((n, b) => n * 2 + b, 0));
  for (let pad = 0xec; data.length < room; pad ^= 0xec ^ 0x11) data.push(pad);

  // Blocks of nearly equal length, the longer ones last, are woven together byte by byte
  const short = Math.floor(room / BLOCKS[v]);
  const long = room % BLOCKS[v];
  const blocks = [];
  for (let b = 0, at = 0; b < BLOCKS[v]; b++) {
    const size = short + (b >= BLOCKS[v] - long ? 1 : 0);
    blocks.push(data.slice(at, at += size));
  }
  const checks = blocks.map((b) => correction(b, EC_PER_BLOCK[v]));
  const out = [];
  for (let i = 0; i <= short; i++) blocks.forEach((b) => { if (i < b.length) out.push(b[i]); });
  for (let i = 0; i < EC_PER_BLOCK[v]; i++) checks.forEach((c) => out.push(c[i]));
  return out;
}

const MASKS = [
  (x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, (x) => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
  (x, y) => ((x / 3 | 0) + (y / 2 | 0)) % 2 === 0, (x, y) => (x * y) % 2 + (x * y) % 3 === 0,
  (x, y) => ((x * y) % 2 + (x * y) % 3) % 2 === 0, (x, y) => ((x + y) % 2 + (x * y) % 3) % 2 === 0
];

/** How hard a pattern is to read: long runs, blocks of one color, too much of one color. */
function badness(m) {
  const n = m.length;
  let score = 0;
  let dark = 0;
  for (let y = 0; y < n; y++) {
    for (const at of [(i) => m[y][i], (i) => m[i][y]]) {
      let run = 1;
      for (let i = 1; i <= n; i++) {
        if (i < n && at(i) === at(i - 1)) run++;
        else { if (run >= 5) score += run - 2; run = 1; }
      }
    }
    for (let x = 0; x < n; x++) {
      dark += m[y][x];
      if (x && y && m[y][x] === m[y - 1][x] && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x - 1]) score += 3;
    }
  }
  return score + Math.floor(Math.abs(dark * 20 - n * n * 10) / (n * n)) * 10;
}

/** The code as rows of 0 and 1, or null for a text that is too long. */
export function qrMatrix(text) {
  const bytes = [...new TextEncoder().encode(String(text))];
  const v = TOTAL.findIndex((t, i) => bytes.length + (i < 9 ? 2 : 3) <= t - EC_PER_BLOCK[i] * BLOCKS[i]);
  if (v < 0) return null;
  const n = 21 + v * 4;
  const cells = Array.from({ length: n }, () => new Array(n).fill(0));
  const fixed = Array.from({ length: n }, () => new Array(n).fill(false));
  const set = (x, y, on) => { cells[y][x] = on ? 1 : 0; fixed[y][x] = true; };
  const square = (cx, cy, reach, rings) => {
    for (let dy = -reach; dy <= reach; dy++) {
      for (let dx = -reach; dx <= reach; dx++) {
        const x = cx + dx;
        const y = cy + dy;
        if (x >= 0 && y >= 0 && x < n && y < n) set(x, y, rings.includes(Math.max(Math.abs(dx), Math.abs(dy))));
      }
    }
  };
  for (let i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  square(3, 3, 4, [0, 1, 3]);
  square(n - 4, 3, 4, [0, 1, 3]);
  square(3, n - 4, 4, [0, 1, 3]);
  const spots = ALIGN[v];
  spots.forEach((x, i) => spots.forEach((y, k) => {
    const corner = (i === 0 && k === 0) || (i === 0 && k === spots.length - 1) || (k === 0 && i === spots.length - 1);
    if (!corner) square(x, y, 2, [0, 2]);
  }));
  const format = (mask) => {
    let rest = mask; // level M is 00
    for (let i = 0; i < 10; i++) rest = (rest << 1) ^ ((rest >> 9) * 0x537);
    const bits = ((mask << 10) | rest) ^ 0x5412;
    const bit = (i) => (bits >> i) & 1;
    for (let i = 0; i < 6; i++) set(8, i, bit(i));
    set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
    for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) set(n - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) set(8, n - 15 + i, bit(i));
    set(8, n - 8, 1);
  };
  format(0);
  if (v >= 6) {
    let rest = v + 1;
    for (let i = 0; i < 12; i++) rest = (rest << 1) ^ ((rest >> 11) * 0x1f25);
    const bits = ((v + 1) << 12) | rest;
    for (let i = 0; i < 18; i++) {
      const a = n - 11 + (i % 3);
      const b = Math.floor(i / 3);
      set(a, b, (bits >> i) & 1);
      set(b, a, (bits >> i) & 1);
    }
  }
  const stream = codewords(bytes, v);
  let at = 0;
  for (let right = n - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let step = 0; step < n; step++) {
      for (let j = 0; j < 2; j++) {
        const x = right - j;
        const y = ((right + 1) & 2) === 0 ? n - 1 - step : step;
        if (fixed[y][x]) continue;
        cells[y][x] = at < stream.length * 8 ? (stream[at >> 3] >> (7 - (at & 7))) & 1 : 0;
        at++;
      }
    }
  }
  const flip = (mask) => cells.forEach((row, y) => row.forEach((_, x) => { if (!fixed[y][x] && MASKS[mask](x, y)) row[x] ^= 1; }));
  let best = 0;
  let least = Infinity;
  for (let mask = 0; mask < 8; mask++) {
    flip(mask); format(mask);
    const bad = badness(cells);
    if (bad < least) { least = bad; best = mask; }
    flip(mask);
  }
  flip(best); format(best);
  return cells;
}

/** The code as one SVG path on a white card with the quiet edge a camera needs. */
export function qrSvg(text) {
  const m = qrMatrix(text);
  if (!m) return '';
  const n = m.length;
  let d = '';
  m.forEach((row, y) => {
    for (let x = 0; x < n; x++) {
      if (!row[x]) continue;
      let w = 1;
      while (row[x + w]) w++;
      d += `M${x + 4} ${y + 4}h${w}v1h-${w}z`;
      x += w;
    }
  });
  return `<svg viewBox="0 0 ${n + 8} ${n + 8}" shape-rendering="crispEdges" aria-hidden="true"><path fill="#fff" d="M0 0h${n + 8}v${n + 8}H0z"/><path fill="#11131a" d="${d}"/></svg>`;
}
