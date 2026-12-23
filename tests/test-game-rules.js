/**
 * The rules inside the games, checked without a browser:
 * chess counts exactly the legal moves it should, every chess puzzle has its mate,
 * every light puzzle and every fluid rack can be solved, Endless never repeats a
 * campaign level, and neither a game nor the portal is stopped by a damaged save.
 */
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { HeadlessSandbox, extractScriptsWithSources, stripHtmlComments } from '../scripts/headless-sandbox.js';

const GAMES = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'games', 'active');

/** Boots a game and returns a function that runs code beside the game's own. */
function boot(id, brokenValue, { dpr = 0 } = {}) {
  const file = path.join(GAMES, id, 'index.html');
  const dir = path.dirname(file);
  const html = fs.readFileSync(file, 'utf8')
    .replace(/\}\)\(\);\s*<\/script>\s*<\/body>/, 'globalThis.__inside = (c) => eval(c);})();</script></body>');
  const sandbox = new HeadlessSandbox({ width: 1280, height: 720, html, baseDir: dir });
  if (brokenValue !== undefined) {
    const saved = sandbox.localStorageStore;
    const get = saved.get.bind(saved);
    saved.has = () => true;
    saved.get = (k) => { const v = get(k); return v === undefined ? brokenValue : v; };
  }
  const ctx = sandbox.createContext();
  vm.runInContext('window.focus ??= () => {}; document.createElementNS ??= (n, t) => document.createElement(t);', ctx);
  if (dpr) vm.runInContext(`window.devicePixelRatio = globalThis.devicePixelRatio = ${dpr};`, ctx);
  for (const s of extractScriptsWithSources(stripHtmlComments(html), dir)) {
    vm.runInContext(s.code, ctx, { filename: `${id}/${s.filename}`, timeout: 8000 });
  }
  const run = (code) => (ctx.__inside ? ctx.__inside(code) : vm.runInContext(code, ctx, { timeout: 60000 }));
  return Object.assign(run, { sandbox, sdk: () => ctx.window.NexoraSDK });
}
const ask = (run, code) => JSON.parse(run(`JSON.stringify((() => {${code}})())`));

// 1. Chess: positions whose number of legal move sequences is known
{
  const run = boot('neon-chess');
  const out = ask(run, `
    const TYPE = { p: PAWN, n: KNIGHT, b: BISHOP, r: ROOK, q: QUEEN, k: KING };
    const read = (fen) => {
      const [men, turn, rights, ep] = fen.split(' ');
      const b = new Array(64).fill(0); let i = 0;
      for (const ch of men) {
        if (ch === '/') continue;
        if (+ch) { i += +ch; continue; }
        b[i++] = (ch === ch.toLowerCase() ? BLACK : WHITE) | TYPE[ch.toLowerCase()];
      }
      const has = (l) => rights.includes(l);
      return [b, turn === 'w' ? WHITE : BLACK, { white: { k: has('K'), q: has('Q') }, black: { k: has('k'), q: has('q') } }, ep === '-' ? null : _sq(ep)];
    };
    const count = (b, turn, rights, ep, depth) => {
      const moves = getLegalMovesForPosition(b, turn, rights, ep);
      if (depth === 1) return moves.length;
      let n = 0;
      for (const m of moves) {
        const next = updateState(rights, m, b[m.from]);
        n += count(executeMove(b, m), turn === WHITE ? BLACK : WHITE, next.castling, next.enPassant, depth - 1);
      }
      return n;
    };
    const positions = [
      ['rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -', 3, 8902],
      ['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq -', 2, 2039],
      ['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - -', 4, 43238],
      ['r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq -', 3, 9467],
      ['rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ -', 2, 1486]
    ];
    const none = { white: { k: false, q: false }, black: { k: false, q: false } };
    return {
      counts: positions.map(([fen, depth, want]) => [fen, count(...read(fen), depth), want]),
      puzzles: CHESS_PUZZLES.map((z) => {
        const b = new Array(64).fill(0);
        z.pieces.forEach(([s, p]) => { b[s] = p; });
        const mates = getLegalMovesForPosition(b, WHITE, none, null).filter((m) => {
          const after = executeMove(b, m);
          return isKingInCheck(after, BLACK) && getLegalMovesForPosition(after, BLACK, none, null).length === 0;
        });
        return [z.name, mates.some((m) => m.from === z.from && m.to === z.to), isKingInCheck(b, BLACK)];
      })
    };`);
  for (const [fen, got, want] of out.counts) assert.strictEqual(got, want, `chess: ${fen} has ${want} lines, the game finds ${got}`);
  for (const [name, mate, already] of out.puzzles) {
    assert.ok(mate, `chess puzzle "${name}": its answer is not mate`);
    assert.ok(!already, `chess puzzle "${name}": Black is already in check on White's move`);
  }
  console.log(`✔ [PASS] Chess: ${out.counts.length} positions counted to the move, ${out.puzzles.length} puzzles all end in mate`);
}

// 2. Prism Logic: each puzzle's own answer lights every crystal, and an empty bench never does
{
  const run = boot('laser-path');
  const out = ask(run, `
    const shine = () => {
      isLaserActive = true;
      for (let i = 0; i < 90; i++) { beamReveal = 1e9; traceOptics(1 / 30); }
      return targets.every((t) => t.charge >= t.required);
    };
    const answer = () => {
      targets.forEach((t) => { t.charge = 0; });
      components = levelSolution.map((p) => {
        const w = solutionPiece(p);
        return { type: w.type, filterColor: w.filterColor, x: w.x, y: w.y, angle: w.angle || 0, dispAngle: w.angle || 0, pop: 0, lift: 0, size: 56, portalId: 1 };
      });
      return shine();
    };
    const bad = [];
    startRun(0, false);
    for (let l = 0; l < LEVELS.length; l++) { loadLevel(l, false); if (!answer()) bad.push('level ' + (l + 1)); }
    for (let s = 1; s <= 3; s++) for (let r = 1; r <= 55; r++) {
      endlessSave.seed = s * 7919;
      loadLevel(r - 1, true);
      if (LEVELS.some((l) => l.solution === levelSolution)) bad.push('endless ' + s + '/' + r + ' repeats a level');
      if (shine()) bad.push('endless ' + s + '/' + r + ' is solved before you start');
      if (!answer()) bad.push('endless ' + s + '/' + r);
    }
    return { bad, levels: LEVELS.length };`);
  assert.deepStrictEqual(out.bad, [], 'Prism Logic puzzles that do not work');
  console.log(`✔ [PASS] Prism Logic: ${out.levels} levels and 165 Endless puzzles solved with their own answers`);
}

// 3. Color Fluid Lab: every rack can be sorted
{
  const run = boot('water-sort');
  const bad = ask(run, `
    const bad = [];
    for (let l = 1; l <= LEVEL_COUNT; l++) { const way = solveTubes(createSolvableLevel(l)); if (!way || !way.length) bad.push(l); }
    return bad;`);
  assert.deepStrictEqual(bad, [], 'Color Fluid Lab racks with no answer');
  console.log('✔ [PASS] Color Fluid Lab: every rack can be sorted');
}

// 4. A damaged save costs you the save, never the game
{
  const values = ['{"a":', '"x"', '{}', '[null,"a",-5,{"b":1}]', '-1'];
  for (const id of fs.readdirSync(GAMES)) {
    if (!fs.existsSync(path.join(GAMES, id, 'index.html'))) continue;
    for (const v of values) {
      try { boot(id, v); } catch (e) { assert.fail(`${id} does not start when its save reads ${v}: ${e.message}`); }
    }
  }
  console.log('✔ [PASS] Every game starts with a damaged save');
}

// 5. The portal's own lists and profile
{
  const { tidySavedState } = await import('../portal/utils/savedState.js');
  const kept = new Map([
    ['nexora_favorites', '["neon-chess",null,4]'], ['nexora_recent_games', '{"a":1}'], ['nexora_badges', '["first"]'],
    ['nexora_user_profile', '{"username":"Sam"'], ['nexora_category_affinity', '[]'], ['nexora_daily_quests', '{"date":"2999-01-01"}'], ['nexora_other', 'left alone']
  ]);
  const dropped = tidySavedState({ getItem: (k) => (kept.has(k) ? kept.get(k) : null), setItem: (k, v) => kept.set(k, v), removeItem: (k) => kept.delete(k) });
  assert.deepStrictEqual([...kept], [['nexora_favorites', '["neon-chess"]'], ['nexora_badges', '["first"]'], ['nexora_other', 'left alone']]);
  assert.strictEqual(dropped.length, 5);
  console.log('✔ [PASS] The portal drops a damaged list or profile and keeps the rest');
}

// 6. A weak phone gets a lighter picture, and a phone that is only locked to 30 frames keeps its own
{
  const watch = (cost) => {
    const run = boot('grid-overload', undefined, { dpr: 2 });
    const sdk = run.sdk();
    const sharp = () => { let d = 0; sdk.canvases.forEach((c) => { d = Math.max(d, c.__nexoraDpr || 0); }); return d; };
    run.sandbox.stepFrames(3, 16.7);
    const seen = [sharp()];
    run.sandbox.stepFrames(1000, () => {
      if (sharp() !== seen[seen.length - 1]) seen.push(sharp());
      return cost(sharp());
    });
    return seen;
  };
  assert.deepStrictEqual(watch((d) => 6 + d * d * 12), [2, 1.5, 1.25, 1], 'slow painting: fewer pixels, step by step');
  assert.deepStrictEqual(watch((d) => (d >= 2 ? 32 : 17)), [2, 1.5], 'one step was enough');
  assert.deepStrictEqual(watch(() => 33.4), [2, 1.5, 2], 'fewer pixels did not help: back to sharp, and it stays');
  assert.deepStrictEqual(watch(() => 16.7), [2], 'a fast phone is left alone');
  console.log('✔ [PASS] The picture gets lighter only on a phone that needs it');
}
console.log('\n--- GAME RULES CHECKS PASSED ---');
process.exit(0);
