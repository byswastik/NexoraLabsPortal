/**
 * "What you've built" on the home page: five of our games keep what the player makes in them, and
 * this row shows it. A city with a floor for every row cleared, a shelf with a book for every new
 * word, a night sky with a star for every solved puzzle, a bottle for every sorted level, and the
 * chess masters already beaten.
 * Everything is read from this browser; nothing is counted that the player did not do.
 */
import { escapeHtml, escapeAttribute } from '../utils/escapeHtml.js';
import { i18n } from '../utils/i18n.js';
import { showToast } from './Toast.js';

const W = 480, H = 270;

function kept(game, key) {
  try { return JSON.parse(localStorage.getItem(`nexora_store_${game}_${key}`)); } catch (_) { return null; }
}
const starsLit = (list, most) => (Array.isArray(list) ? list.slice(0, most).map((n) => Number(n) > 0) : []);
const count = (list) => list.filter(Boolean).length;
const MASTERS = ['pip', 'momo', 'gus', 'pepper', 'kiko', 'bodo', 'sora', 'tama'];

/** Everything the five games remember, as plain numbers and lists. */
export function readBuilt() {
  const words = kept('word-block', 'word_block_library'), beaten = kept('neon-chess', 'neon_chess_beaten') || {};
  return {
    floors: Math.max(0, Math.floor(Number(kept('retro-blocks', 'city_floors')) || 0)),
    words: Array.isArray(words) ? words.filter((w) => typeof w === 'string' && /^[A-Z]{3,12}$/.test(w)) : [],
    stars: starsLit(kept('laser-path', 'laser_path_stars'), 48),
    bottles: starsLit(kept('water-sort', 'level_stars'), 120),
    masters: MASTERS.map((id) => Number(beaten[id]) > 0)
  };
}

const dice = (n) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
function shade(hex, k) {
  const v = parseInt(hex.slice(1), 16), f = (c) => Math.max(0, Math.min(255, Math.round(k > 0 ? c + (255 - c) * k : c * (1 + k))));
  return `rgb(${f(v >> 16)}, ${f((v >> 8) & 255)}, ${f(v & 255)})`;
}
function backdrop(c, colours) {
  const g = c.createLinearGradient(0, 0, 0, H);
  colours.forEach((tone, i) => g.addColorStop(i / (colours.length - 1), tone));
  c.fillStyle = g; c.fillRect(0, 0, W, H);
}

// The same houses in the same order as in Master Blocks: the first are low, later ones have five to thirteen floors
const HOUSE = ['#e98a6d', '#f0bf5c', '#8fbf83', '#5fb3b0', '#7aa7dd', '#a993d9', '#efe0c2', '#df8fa3'];
function drawCity(c, { floors }) {
  backdrop(c, ['#37276e', '#c14a78', '#ffab58']);
  c.fillStyle = 'rgba(255, 231, 168, 0.95)'; c.beginPath(); c.arc(92, 176, 34, 0, 7); c.fill();
  c.fillStyle = '#653463'; c.beginPath(); c.moveTo(0, 214); for (let x = 0; x <= W; x += 40) c.lineTo(x, 196 - 26 * dice(x + 3)); c.lineTo(W, H); c.lineTo(0, H); c.fill();
  c.fillStyle = '#33233f'; c.fillRect(0, 236, W, 34);
  const houses = []; let left = floors, x = 0;
  for (let k = 0; ; k++) {
    const w = 2 + Math.floor(dice(k * 3 + 1) * 3), n = k < 3 ? 3 + k : 5 + Math.floor(dice(k * 3 + 2) * 9);
    houses.push({ x, w, n, up: Math.min(left, n), tone: HOUSE[(k * 5 + Math.floor(dice(k + 9) * 3)) % 8], k });
    x += w + 0.7 + dice(k + 40) * 0.8; left -= Math.min(left, n);
    if (left <= 0 && houses[k].up < n) break;
  }
  const u = 19, fh = 15.5, last = houses[houses.length - 1], shift = Math.min(26, W - 70 - (last.x + last.w) * u);
  for (const b of houses) {
    const bx = b.x * u + shift, bw = b.w * u; if (bx + bw < 0) continue;
    for (let f = 0; f < b.up; f++) {
      const y = 236 - (f + 1) * fh;
      c.fillStyle = shade(b.tone, -0.22); c.fillRect(bx, y, bw, fh); c.fillStyle = shade(b.tone, -0.4); c.fillRect(bx + bw * 0.86, y, bw * 0.14, fh);
      const windows = b.w * 2 - 1, gap = (bw * 0.86) / (windows + 0.6);
      for (let i = 0; i < windows; i++) { c.fillStyle = dice(b.k * 31 + f * 7 + i) > 0.42 ? '#ffd98a' : '#3f2850'; c.fillRect(bx + gap * (i + 0.45), y + 4, gap * 0.62, fh - 7); }
    }
    if (b.up >= b.n) { c.fillStyle = shade(b.tone, -0.52); c.fillRect(bx - 2, 236 - b.up * fh - 4, bw + 4, 5); }
    else if (b === last) {
      // The site where the next floor goes, with its crane
      const top = 236 - (b.up + 3.2) * fh, cx = bx + bw + 9;
      c.strokeStyle = '#ffcf5e'; c.lineWidth = 3; c.beginPath(); c.moveTo(cx, 236); c.lineTo(cx, top); c.moveTo(cx + 18, top); c.lineTo(bx - 10, top); c.stroke();
      c.lineWidth = 1.4; c.beginPath(); c.moveTo(bx + bw / 2, top); c.lineTo(bx + bw / 2, top + fh); c.stroke();
      c.fillStyle = shade(b.tone, -0.1); c.fillRect(bx + bw * 0.2, top + fh, bw * 0.6, fh * 0.75);
    }
  }
}

const BINDING = { 3: '#8d6b49', 4: '#3f6f9c', 5: '#3f8060', 6: '#b1432f', 7: '#7a4590', 8: '#d9a432' };
function drawShelf(c, { words }) {
  backdrop(c, ['#c45d34', '#97381d', '#561b0d']);
  const rows = 3, sh = 80, newest = words.slice(-60), lines = [[]]; let x = 26;
  for (const w of newest) {
    const n = Math.min(8, w.length), bw = 14 + n * 1.7;
    if (x + bw > W - 26) { lines.push([]); x = 26; }
    lines[lines.length - 1].push({ w, n, x, bw, bh: 50 + dice(w.charCodeAt(0) * 9 + w.charCodeAt(1) * 5 + w.charCodeAt(2)) * 14 }); x += bw + 1.5;
  }
  const shown = lines.slice(-rows);
  for (let r = 0; r < rows; r++) {
    const y = 88 + r * sh;
    c.fillStyle = 'rgba(30, 11, 3, 0.55)'; c.fillRect(14, y - sh + 8, W - 28, sh - 8);
    for (const b of shown[r] || []) {
      const tone = BINDING[b.n], g = c.createLinearGradient(b.x, 0, b.x + b.bw, 0);
      g.addColorStop(0, shade(tone, -0.3)); g.addColorStop(0.3, shade(tone, 0.18)); g.addColorStop(1, shade(tone, -0.36));
      c.fillStyle = g; c.fillRect(b.x, y - b.bh, b.bw, b.bh);
      c.fillStyle = b.n === 8 ? '#7a4a10' : '#f7d37a'; c.fillRect(b.x + 1, y - b.bh + 5, b.bw - 2, 1.5); c.fillRect(b.x + 1, y - 6, b.bw - 2, 1.5);
      const fs = Math.min(b.bw * 0.62, (b.bh - 14) / (b.w.length * 0.7));
      c.save(); c.translate(b.x + b.bw / 2, y - b.bh / 2); c.rotate(-Math.PI / 2); c.font = `800 ${fs}px "Plus Jakarta Sans", system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = b.n === 8 ? '#4a2404' : '#fbefd6'; c.fillText(b.w, 0, 0.6); c.restore();
    }
    c.fillStyle = '#7a4522'; c.fillRect(8, y, W - 16, 7); c.fillStyle = 'rgba(255, 214, 160, 0.4)'; c.fillRect(8, y, W - 16, 1.5);
  }
}

// The eight pictures in the sky over Prism Logic, six stars each: kite, key, fish, crown, owl, lantern, boat, swan
const FIGURES = [
  [[0.5, 0.02, 0.86, 0.32, 0.5, 0.68, 0.14, 0.32, 0.38, 0.86, 0.56, 1], [0, 1, 1, 2, 2, 3, 3, 0, 2, 4, 4, 5]], [[0, 0.5, 0.2, 0.24, 0.4, 0.5, 0.2, 0.76, 0.98, 0.5, 0.8, 0.82], [0, 1, 1, 2, 2, 3, 3, 0, 2, 4, 4, 5]],
  [[0, 0.5, 0.34, 0.2, 0.7, 0.5, 0.34, 0.8, 1, 0.18, 1, 0.82], [0, 1, 1, 2, 2, 3, 3, 0, 2, 4, 2, 5, 4, 5]], [[0, 0.24, 0.18, 0.86, 0.34, 0.42, 0.5, 0.1, 0.82, 0.86, 1, 0.24], [0, 1, 0, 2, 2, 3, 3, 5, 5, 4, 4, 1]],
  [[0.08, 0.1, 0.92, 0.1, 0.5, 0.3, 0.16, 0.6, 0.84, 0.6, 0.5, 1], [0, 2, 2, 1, 0, 3, 1, 4, 3, 5, 4, 5]], [[0.5, 0, 0.16, 0.34, 0.84, 0.34, 0.24, 0.96, 0.76, 0.96, 0.5, 0.62], [0, 1, 0, 2, 1, 3, 2, 4, 3, 4, 1, 5, 5, 2]],
  [[0, 0.62, 1, 0.62, 0.74, 0.96, 0.26, 0.96, 0.5, 0, 0.5, 0.62], [0, 5, 5, 1, 1, 2, 2, 3, 3, 0, 5, 4, 4, 1]], [[0.5, 0, 0.5, 0.36, 0, 0.26, 1, 0.26, 0.5, 0.7, 0.5, 1], [0, 1, 2, 1, 1, 3, 1, 4, 4, 5]]
];
function drawSky(c, { stars }) {
  backdrop(c, ['#060e30', '#1b2a66', '#7a5a96']);
  for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(220, 230, 255, ${0.15 + dice(i) * 0.4})`; c.fillRect(dice(i + 200) * W, dice(i + 400) * 220, 1.5, 1.5); }
  FIGURES.forEach(([at, line], f) => {
    const x = 34 + (f % 4) * 112, y = 26 + Math.floor(f / 4) * 104 + (f % 2) * 10, p = (i) => [x + at[i * 2] * 70, y + at[i * 2 + 1] * 62], on = (i) => stars[f * 6 + i];
    for (let k = 0; k < line.length; k += 2) {
      const lit = on(line[k]) && on(line[k + 1]); c.strokeStyle = lit ? 'rgba(255, 226, 160, 0.7)' : 'rgba(210, 220, 255, 0.14)'; c.lineWidth = lit ? 1.8 : 1;
      c.beginPath(); c.moveTo(...p(line[k])); c.lineTo(...p(line[k + 1])); c.stroke();
    }
    for (let i = 0; i < 6; i++) {
      const [px, py] = p(i);
      if (on(i)) { const g = c.createRadialGradient(px, py, 0, px, py, 13); g.addColorStop(0, 'rgba(255, 222, 150, 0.75)'); g.addColorStop(1, 'rgba(255, 222, 150, 0)'); c.fillStyle = g; c.fillRect(px - 13, py - 13, 26, 26); }
      c.fillStyle = on(i) ? '#fff3cf' : 'rgba(210, 220, 255, 0.4)'; c.beginPath(); c.arc(px, py, on(i) ? 3.4 : 1.4, 0, 7); c.fill();
    }
  });
  c.fillStyle = '#120e26'; c.beginPath(); c.moveTo(0, 256); for (let x = 0; x <= W; x += 12) c.lineTo(x, 246 - 14 * dice(x)); c.lineTo(W, H); c.lineTo(0, H); c.fill();
}

const LIQUID = ['#e5484d', '#3e63dd', '#12a594', '#f5a524', '#8e4ec6', '#e93d82', '#05a2c2', '#7cb518', '#f76b15', '#5b5bd6'];
/** Round flask, conical flask, bottle or beaker, as on the shelf in Color Fluid Lab. */
function glass(c, x, by, w, h, kind) {
  const r = w / 2, n = w * (kind === 1 ? 0.16 : 0.22);
  c.beginPath();
  if (kind === 0) { c.moveTo(x - n, by - h); c.lineTo(x - n, by - r * 1.7); c.arc(x, by - r, r, Math.PI * 1.32, Math.PI * 1.68, true); c.lineTo(x + n, by - h); }
  else if (kind === 1) { c.moveTo(x - n, by - h); c.lineTo(x - n, by - h * 0.62); c.lineTo(x - r, by - 2); c.lineTo(x + r, by - 2); c.lineTo(x + n, by - h * 0.62); c.lineTo(x + n, by - h); }
  else if (kind === 2) { c.moveTo(x - n, by - h); c.lineTo(x - n, by - h * 0.78); c.lineTo(x - r, by - h * 0.64); c.lineTo(x - r, by); c.lineTo(x + r, by); c.lineTo(x + r, by - h * 0.64); c.lineTo(x + n, by - h * 0.78); c.lineTo(x + n, by - h); }
  else { c.moveTo(x - r, by - h * 0.76); c.lineTo(x - r + 2, by); c.lineTo(x + r - 2, by); c.lineTo(x + r, by - h * 0.76); }
  c.closePath();
}
function drawBottles(c, { bottles }) {
  backdrop(c, ['#dcebdc', '#c8dfca', '#a3c2a8']);
  c.fillStyle = 'rgba(255, 249, 228, 0.5)'; c.beginPath(); c.moveTo(20, 0); c.lineTo(210, 0); c.lineTo(400, H); c.lineTo(170, H); c.fill();
  const done = bottles.reduce((all, on, i) => (on ? all.concat(i + 1) : all), []).slice(-33);
  for (let r = 0; r < 3; r++) {
    const by = 82 + r * 82;
    c.fillStyle = 'rgba(90, 58, 30, 0.22)'; c.fillRect(0, by + 7, W, 5); c.fillStyle = '#b48a5f'; c.fillRect(0, by, W, 7);
    for (let i = 0; i < 11; i++) {
      const lvl = done[r * 11 + i], k = r * 11 + i, kind = (lvl || k) % 4, w = kind === 1 ? 34 : 24 + ((k * 17) % 9), h = 44 + ((k * 29) % 17), x = 34 + i * 41.4;
      c.save(); glass(c, x, by, w, h, kind); c.clip(); c.fillStyle = 'rgba(255, 255, 255, 0.42)'; c.fillRect(x - w, by - h, w * 2, h);
      if (lvl) {
        const n = Math.min(4, 2 + Math.floor(lvl / 12)), full = h * (kind === 3 ? 0.62 : 0.7);
        for (let q = 0; q < n; q++) { c.fillStyle = LIQUID[(lvl * 3 + q * (lvl % 2 ? 3 : 7)) % 10]; c.fillRect(x - w, by - full * (q + 1) / n, w * 2, full / n + 1); }
        const g = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0); g.addColorStop(0, 'rgba(255, 255, 255, 0.36)'); g.addColorStop(0.4, 'rgba(255, 255, 255, 0)'); g.addColorStop(1, 'rgba(40, 16, 8, 0.34)'); c.fillStyle = g; c.fillRect(x - w, by - h, w * 2, h);
      }
      c.restore();
      glass(c, x, by, w, h, kind); c.strokeStyle = lvl ? 'rgba(84, 58, 36, 0.6)' : 'rgba(96, 70, 46, 0.4)'; c.lineWidth = 1.4; c.lineJoin = 'round'; c.stroke();
      if (kind !== 3) { c.fillStyle = lvl ? '#a8713c' : 'rgba(168, 113, 60, 0.45)'; c.fillRect(x - w * 0.25, by - h - 6, w * 0.5, 7); }
    }
  }
}

function drawMasters(c, { masters }, faces) {
  backdrop(c, ['#5a3d28', '#3a2618', '#1c120b']);
  const s = 38; for (let r = 0; r < 8; r++) for (let k = 0; k < 13; k++) if ((r + k) % 2) { c.fillStyle = 'rgba(241, 223, 189, 0.07)'; c.fillRect(k * s - 6, r * s - 14, s, s); }
  const next = masters.indexOf(false);
  masters.forEach((won, i) => {
    const x = 74 + (i % 4) * 111, y = 82 + Math.floor(i / 4) * 112, r = 43;
    c.fillStyle = 'rgba(0, 0, 0, 0.35)'; c.beginPath(); c.arc(x + 2, y + 5, r + 4, 0, 7); c.fill();
    c.fillStyle = won ? '#ecc679' : i === next ? '#8b6a43' : '#4a3626'; c.beginPath(); c.arc(x, y, r + 4, 0, 7); c.fill();
    if (faces) c.drawImage(faces, i * 112, 0, 112, 112, x - r, y - r, r * 2, r * 2);
    if (!won) { c.fillStyle = `rgba(24, 15, 9, ${i === next ? 0.42 : 0.72})`; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
    else { c.fillStyle = '#2f9e63'; c.beginPath(); c.arc(x + 31, y + 31, 12, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 3; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x + 25.5, y + 31.5); c.lineTo(x + 29.5, y + 35.5); c.lineTo(x + 36.5, y + 27); c.stroke(); }
  });
}

const CARDS = [
  { id: 'retro-blocks', key: 'city', draw: drawCity, n: (b) => b.floors },
  { id: 'word-block', key: 'library', draw: drawShelf, n: (b) => b.words.length },
  { id: 'laser-path', key: 'sky', draw: drawSky, n: (b) => count(b.stars), of: 48 },
  { id: 'water-sort', key: 'bottles', draw: drawBottles, n: (b) => count(b.bottles), of: 120 },
  { id: 'neon-chess', key: 'masters', draw: drawMasters, n: (b) => count(b.masters), of: 8 }
];

const SHARE = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V4"/><path d="m7.5 8.5 4.5-4.5 4.5 4.5"/><path d="M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/></svg>';

/** The picture of one place with its name under it, ready to send to a friend. */
function shareBuilt(card, el) {
  const picture = document.createElement('canvas'), c = picture.getContext('2d'), link = `${location.origin}/game/${card.id}`;
  const name = el.querySelector('.built-name').textContent, line = el.querySelector('.built-count').textContent, rtl = i18n.isRTL();
  picture.width = 1200; picture.height = 860;
  c.fillStyle = '#0d0a1c'; c.fillRect(0, 0, 1200, 860);
  c.drawImage(el.querySelector('canvas'), 0, 0, 1200, 675);
  c.textBaseline = 'alphabetic'; c.direction = rtl ? 'rtl' : 'ltr'; c.textAlign = 'start';
  c.fillStyle = '#ffffff'; c.font = '800 54px "Plus Jakarta Sans", system-ui, sans-serif'; c.fillText(name, rtl ? 1152 : 48, 755, 700);
  c.fillStyle = '#ffcf5e'; c.font = '700 34px "Plus Jakarta Sans", system-ui, sans-serif'; c.fillText(line, rtl ? 1152 : 48, 808, 700);
  c.textAlign = 'end'; c.fillStyle = '#c9c2e6'; c.font = '700 30px "Plus Jakarta Sans", system-ui, sans-serif'; c.fillText('NexoraPlay', rtl ? 48 : 1152, 755, 380);
  c.direction = 'ltr'; c.textAlign = rtl ? 'left' : 'right'; c.font = '600 26px "Plus Jakarta Sans", system-ui, sans-serif'; c.fillText(location.host, rtl ? 48 : 1152, 806, 380);
  picture.toBlob(async (blob) => {
    picture.width = picture.height = 0;
    if (!blob) return;
    const file = typeof File === 'function' ? new File([blob], `NexoraPlay-${card.key}.png`, { type: 'image/png' }) : null;
    try {
      if (file && navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: name, text: `${name}: ${line} ${link}` }); return; }
    } catch (err) { if (err?.name === 'AbortError') return; }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `NexoraPlay-${card.key}.png`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    showToast(i18n.t('built.saved'));
  }, 'image/png');
}

/** Fills the row, the player's furthest work first. A game not started yet shows its bare place and how to begin. */
export function showBuiltRow(section) {
  const built = readBuilt(), t = (key, vars) => i18n.t(`built.${key}`, vars);
  const cards = CARDS.filter((card) => card.n(built) > 0).concat(CARDS.filter((card) => !card.n(built)));
  if (!cards[0].n(built)) return;
  section.querySelector('.built-row').innerHTML = cards.map((card) => {
    const n = card.n(built), line = n ? t(`${card.key}_count`, { count: i18n.formatNumber(n) }) : t(`${card.key}_start`);
    return `
      <div class="built-cell"><a class="built-card${n ? '' : ' is-bare'}" href="/game/${escapeAttribute(card.id)}" data-link data-built="${escapeAttribute(card.id)}">
        <canvas class="built-picture" width="${W * 2}" height="${H * 2}" aria-hidden="true"></canvas>
        <span class="built-copy"><span class="built-name">${escapeHtml(t(card.key))}</span><span class="built-count">${escapeHtml(line)}</span></span>
      </a>${n ? `<button type="button" class="built-share" data-share-built="${escapeAttribute(card.id)}" aria-label="${escapeAttribute(t('share', { name: t(card.key) }))}" title="${escapeAttribute(t('share', { name: t(card.key) }))}">${SHARE}</button>` : ''}</div>`;
  }).join('');
  section.classList.remove('hidden');
  const paint = (card, faces) => {
    const c = section.querySelector(`[data-built="${card.id}"] canvas`)?.getContext('2d');
    if (c) { c.setTransform(2, 0, 0, 2, 0, 0); card.draw(c, built, faces); }
  };
  for (const card of CARDS) paint(card);
  section.addEventListener('click', (e) => {
    const card = CARDS.find((c) => c.id === e.target.closest?.('[data-share-built]')?.dataset.shareBuilt);
    if (card) shareBuilt(card, section.querySelector(`[data-built="${card.id}"]`));
  });
  const faces = new Image();
  faces.onload = () => paint(CARDS[CARDS.length - 1], faces);
  faces.src = '/worlds/masters.webp';
}
