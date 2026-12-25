/**
 * What players build and show to everybody: roads for Touge Legends, traps for Draw & Smash.
 *
 * A plan is plain numbers, so there is nothing in it to read or to run:
 *   a road   one digit for each piece, "0146578 9" without the space
 *   a trap   one row for each thing, "type,x,y,width,height,degrees" with ";" between them, in thousandths of the sheet
 */

export const BUILD_KINDS = {
  'neon-drift-3d': { kind: 'road', less: true, low: 300, high: 90000 },   // the time in hundredths of a second
  'draw-to-smash': { kind: 'trap', less: false, low: 0, high: 99 }        // the ink left over, in percent
};
export const BUILD_ID_RE = /^[A-Za-z0-9_-]{8}$/;
export const TRAP_THINGS = ['egg', 'wood', 'glass', 'stone', 'hazard', 'rock', 'spring', 'balloon', 'fan', 'belt', 'cannon'];
const MAX_THINGS = 40;

/** The plan as it is kept, or '' when it is none. */
export function cleanPlan(game, raw) {
  const plan = String(raw || '');
  if (game === 'neon-drift-3d') {
    // At least four pieces, and more to it than a straight line
    return /^[0-9]{4,16}$/.test(plan) && /[1-7]/.test(plan) ? plan : '';
  }
  if (game !== 'draw-to-smash' || plan.length > 1200) return '';
  const rows = plan.split(';');
  if (rows.length < 2 || rows.length > MAX_THINGS) return '';
  const out = [];
  let eggs = 0;
  for (const row of rows) {
    if (!/^\d{1,2}(,-?\d{1,4}){5}$/.test(row)) return '';
    const [type, x, y, w, h, turn] = row.split(',').map(Number);
    if (type >= TRAP_THINGS.length || x < 0 || x > 1000 || y < 0 || y > 1000 || w < 10 || w > 500 || h < 10 || h > 500 || Math.abs(turn) >= 360) return '';
    if (type === 0 || type === 7) eggs += 1;
    out.push([type, x, y, w, h, turn].join(','));
  }
  return eggs ? out.join(';') : '';
}

export function trapThings(plan) {
  return plan.split(';').map((row) => {
    const [type, x, y, w, h, turn] = row.split(',').map(Number);
    return { type: TRAP_THINGS[type], x, y, w, h, turn };
  });
}

/** A result that can be true, or null. Nobody drives a piece of road in less than 1.2 seconds. */
export function cleanResult(game, plan, raw) {
  const rule = BUILD_KINDS[game];
  const n = Math.round(Number(raw));
  if (!rule || !Number.isFinite(n) || n > rule.high) return null;
  return n >= (rule.less ? Math.max(rule.low, plan.length * 120) : rule.low) ? n : null;
}

export const beats = (game, a, b) => (b === null || b === undefined ? true : BUILD_KINDS[game].less ? a < b : a > b);

/** A ghost car as the game packs it for a link. */
export const cleanGhost = (raw) => (typeof raw === 'string' && /^[dr]\.[A-Za-z0-9_-]{8,1800}$/.test(raw) ? raw : '');

/** What a road holds, for the line under its picture. */
export function roadFacts(plan) {
  const count = (re) => (plan.match(re) || []).length;
  return { pieces: plan.length, hairpins: count(/[34]/g), tunnels: count(/6/g), drops: count(/7/g) };
}

export function trapFacts(plan) {
  const things = trapThings(plan);
  return { pieces: things.length, eggs: things.filter((t) => t.type === 'egg' || t.type === 'balloon').length };
}
