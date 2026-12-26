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
      puzzles: CHESS_PUZZLES.map((z, at) => {
        const b = new Array(64).fill(0);
        z.pieces.forEach(([s, p]) => { b[s] = p; });
        const mated = (after) => isKingInCheck(after, BLACK) && getLegalMovesForPosition(after, BLACK, none, null).length === 0;
        const all = getLegalMovesForPosition(b, WHITE, none, null), mates = all.filter((m) => mated(executeMove(b, m)));
        const key = all.find((m) => m.from === z.from && m.to === z.to && (!z.promo || m.promo === z.promo));
        let solves = !!key && (z.inTwo ? mates.length === 0 : mates.includes(key));
        if (solves && z.inTwo) {
          loadChessPuzzle(at);
          applyMove(key, true);
          solves = !!bestDefence();
        }
        return ['number ' + (at + 1), solves, isKingInCheck(b, BLACK), z.inTwo];
      }),
      rush: [1, 2, 3].map(() => { dealRush(); return [rushOrder.length, new Set(rushOrder).size, rushOrder.slice(0, 6).every((n) => !CHESS_PUZZLES[n].inTwo), rushOrder.join()]; })
    };`);
  for (const [fen, got, want] of out.counts) assert.strictEqual(got, want, `chess: ${fen} has ${want} lines, the game finds ${got}`);
  for (const [name, mate, already] of out.puzzles) {
    assert.ok(mate, `chess puzzle ${name}: its answer does not solve it`);
    assert.ok(!already, `chess puzzle ${name}: Black is already in check on White's move`);
  }
  assert.ok(out.puzzles.length === 200 && out.puzzles.filter((z) => z[3]).length === 100, 'a hundred mates in one and a hundred in two');
  for (const [n, unlike, easy] of out.rush) assert.ok(n > 80 && n === unlike && easy, 'a rush never repeats a puzzle and starts with mates in one');
  assert.strictEqual(new Set(out.rush.map((x) => x[3])).size, 3, 'no two rushes are the same');
  console.log(`✔ [PASS] Chess: ${out.counts.length} positions counted to the move, ${out.puzzles.length} puzzles all end in mate`);
}

// 1b. Chess by link: the address alone brings back the whole game, and nothing else gets in
{
  const run = boot('neon-chess');
  const out = ask(run, `
    const same = [], kinds = { promo: 0, castle: 0, passant: 0 };
    let longest = 0, dice = 7;
    const roll = (n) => (dice = (dice * 48271) % 2147483647) % n;
    const now = () => JSON.stringify([board, currentTurn, castlingRights, enPassantSquare, halfMoveClock, moveHistory]);
    for (let g = 0; g < 12; g++) {
      startGame('link');
      let link = '';
      for (let i = 0; i < 260; i++) {
        const all = getLegalMovesForPosition(board, currentTurn, castlingRights, enPassantSquare);
        if (!all.length) break;
        const rare = all.filter((m) => m.promo || m.isCastle || m.isEnPassant);
        const m = rare.length && roll(2) ? rare[roll(rare.length)] : all[roll(all.length)];
        kinds.promo += m.promo ? 1 : 0; kinds.castle += m.isCastle ? 1 : 0; kinds.passant += m.isEnPassant ? 1 : 0;
        link += linkCode(m); applyMove(m, true);
      }
      const before = now();
      longest = Math.max(longest, link.length);
      startGame('link');
      same.push(loadLink(link, 0) && now() === before && linkMoves === link && currentTurn === mySide);
    }
    const LINKS = { knight: '_t', wrong: 'AA', half: '0', junk: '..', far: '0k0k' };
    const refused = Object.values(LINKS).map((l) => { startGame('link'); return loadLink(l, 0); });
    // The shortest mate there is, played by two people who only pass links
    const at = (s) => (8 - +s[1]) * 8 + s.charCodeAt(0) - 97;
    let link = '';
    const seats = [];
    for (const [from, to] of [['f2', 'f3'], ['e7', 'e5'], ['g2', 'g4'], ['d8', 'h4']]) {
      startGame('link');
      if (link) { loadLink(link, 0, true); openLinkSheet('arrived'); $('linkGoBtn').click(); }
      seats.push([mySide === WHITE ? 'white' : 'black', linkSheet]);
      onSquareInteracted(at(from)); onSquareInteracted(at(to));
      onSquareInteracted(at('a2')); // the friend's turn: nothing more moves here
      link = linkMoves;
    }
    const mated = [gameState, gameResult.kind, gameResult.loser === WHITE, moveHistory.join(' ')];
    startGame('link'); loadLink(link, 0, true); openLinkSheet('arrived'); $('linkGoBtn').click();
    return { same, kinds, longest, refused, seats, mated, seen: [gameState, gameResult.loser === mySide], points: score };`);
  assert.ok(out.same.every(Boolean), `a chess link does not bring the game back: ${out.same}`);
  assert.ok(out.kinds.promo && out.kinds.castle && out.kinds.passant, `no special moves in the test games: ${JSON.stringify(out.kinds)}`);
  assert.ok(out.longest < 1700, `a long chess game does not fit into its link: ${out.longest}`);
  assert.deepStrictEqual(out.refused, [false, false, false, false, false], 'a made-up chess link was taken');
  assert.deepStrictEqual(out.seats, [['white', ''], ['black', ''], ['white', ''], ['black', '']]);
  assert.deepStrictEqual(out.mated, ['GAMEOVER', 'mate', true, 'f3 e5 g4 Qh4#']);
  assert.deepStrictEqual([out.seen, out.points], [['GAMEOVER', true], 0]);
  console.log(`✔ [PASS] Chess by link: ${out.same.length} games came back move for move, with ${out.kinds.promo} promotions, ${out.kinds.castle} castlings and ${out.kinds.passant} en passant`);
}

// 1b. The eight masters: each thinks in a worker of its own, where only what the game packs is there,
//     and each answers with a legal move. A level saved before the masters came still finds its master.
{
  const run = boot('neon-chess');

  run(`globalThis.__src = ''; globalThis.Blob = function (parts) { globalThis.__src = parts.join(''); };
    globalThis.URL = { createObjectURL: () => 'blob:x', revokeObjectURL() {} };
    globalThis.Worker = function () { this.postMessage = () => {}; this.terminate = () => {}; }; aiWorker = null; getOrCreateAIWorker();`);
  const source = run('globalThis.__src');
  assert(source.length > 4000, 'the thinking worker was not packed');
  const masters = ask(run, 'return MASTERS.map((m) => ({ id: m.id, play: m.play }))');
  const start = ask(run, `
    let b = createInitialBoard(), r = { white: { k: true, q: true }, black: { k: true, q: true } };
    b = executeMove(b, getLegalMovesForPosition(b, WHITE, r, null).find((m) => m.from === 52 && m.to === 36));
    const c = b.slice(); c[1] = 0; c[42] = BLACK | KNIGHT; // out of every book: the search itself has to answer
    return { b: c, r, moves: getLegalMovesForPosition(c, BLACK, r, null).map((m) => m.from + '-' + m.to) };`);
  assert.equal(masters.length, 8);
  for (const { id, play } of masters) {
    const said = [];
    const ctx = vm.createContext({ self: { postMessage: (d) => said.push(d) } });
    vm.runInContext(source, ctx);
    ctx.self.onmessage({ data: { epoch: 1, board: start.b, cRights: start.r, epSq: null, how: play, thinkMs: 60, seen: {} } });
    const m = said[0] && said[0].move;
    assert(m && start.moves.includes(`${m.from}-${m.to}`), `${id} did not answer with a legal move`);
  }
  assert.deepEqual(ask(run, `return ['Novice', 'Intermediate', 'Master', 'kiko', 'nobody'].map(knownMaster)`), ['pip', 'pepper', 'tama', 'kiko', '']);
  console.log('✔ [PASS] Chess: eight masters think in their worker and answer with legal moves');
}

// 2. Prism Logic: each puzzle's own answer lights every crystal, and an empty bench never does
{
  const run = boot('laser-path');
  const out = ask(run, `
    const shine = () => {
      isLaserActive = true;
      for (let i = 0; i < 160; i++) { beamReveal = 1e9; traceOptics(1 / 30); stepFittings(1 / 30); }
      return targets.every((t) => t.charge >= t.required) && !owlsAwake;
    };
    const answer = () => {
      targets.forEach((t) => { t.charge = 0; });
      components = components.filter((c) => c.fixed);
      for (const p of levelSolution) if (p[0] === 'x') { const w = solutionPiece(p); components.find((c) => c.fixed === w.fixed).angle = w.angle; }
      components = levelSolution.filter((p) => p[0] !== 'x').map((p) => {
        const w = solutionPiece(p);
        return { type: w.type, filterColor: w.filterColor, x: w.x, y: w.y, angle: w.angle || 0, dispAngle: w.angle || 0, pop: 0, lift: 0, size: 56, portalId: 1 };
      }).concat(components);
      return shine();
    };
    const bad = [];
    let asleep = 0;
    startRun(0, false);
    for (let l = 0; l < LEVELS.length; l++) {
      loadLevel(l, false);
      if (shine()) bad.push('level ' + (l + 1) + ' is solved before you start');
      if (!answer()) bad.push('level ' + (l + 1));
      if (placed() > LEVELS[l].par) bad.push('level ' + (l + 1) + ' cannot be done in par');
      if (doors.some((d) => !d.open)) bad.push('level ' + (l + 1) + ' leaves a door shut');
      // Light on an owl keeps a level open, however bright the crystals are
      if (owls.length) {
        emitters.push({ x: owls[0].x, y: owls[0].y - 40, angle: Math.PI / 2, color: 'red' });
        if (shine()) bad.push('level ' + (l + 1) + ' ends with an owl awake');
      }
    }
    // Whoever solved the old last level finds the next two open
    levelStars.fill(0); levelStars[23] = 2; unlockedLevels = 24; openAhead();
    if (unlockedLevels !== 26) bad.push('level 25 stays shut');
    for (let s = 1; s <= 3; s++) for (let r = 1; r <= 55; r++) {
      endlessSave.seed = s * 7919;
      loadLevel(r - 1, true);
      asleep += owls.length;
      if (LEVELS.some((l) => l.solution === levelSolution)) bad.push('endless ' + s + '/' + r + ' repeats a level');
      if (shine()) bad.push('endless ' + s + '/' + r + ' is solved before you start');
      if (!answer()) bad.push('endless ' + s + '/' + r);
    }
    if (asleep < 15) bad.push('only ' + asleep + ' owls in Endless');
    return { bad, levels: LEVELS.length, asleep };`);
  assert.deepStrictEqual(out.bad, [], 'Prism Logic puzzles that do not work');
  console.log(`✔ [PASS] Prism Logic: ${out.levels} levels and 165 Endless puzzles solved with their own answers, ${out.asleep} of them past an owl`);
}

// 2b. Trick Dungeon: every room can be walked. The ways were found by a bot and are pressed again here,
// key for key: [left or right, jump held, frames]
{
  const run = boot('glitch-dungeon');
  const ways = JSON.parse(fs.readFileSync(path.join(GAMES, '..', '..', 'tests', 'trick-dungeon-ways.json'), 'utf8'));
  const out = ask(run, `
    let through = false;
    completeRoom = () => { through = true; player.alive = false; };
    die = () => { player.alive = false; };
    startGame();
    const stuck = [], ways = ${JSON.stringify(ways)};
    for (let n = 0; n < TOTAL_ROOMS; n++) {
      through = false;
      loadRoom(n);
      jumpBufferTimer = coyoteTimer = 0;
      for (const [way, jump, frames] of ways[n] || []) {
        keys.ArrowLeft = way < 0; keys.ArrowRight = way > 0; keys[' '] = !!jump;
        if (jump) jumpBufferTimer = 0.15;
        for (let i = 0; i < frames && player.alive; i++) update(1 / 60);
      }
      if (!through) stuck.push((n + 1) + ' ' + ROOM_NAMES[n]);
    }
    return { stuck, rooms: TOTAL_ROOMS, names: ROOM_NAMES.length };`);
  assert.deepStrictEqual(out.stuck, [], 'Trick Dungeon rooms whose known way no longer works');
  assert.strictEqual(out.names, out.rooms, 'every room has a name');
  console.log(`✔ [PASS] Trick Dungeon: all ${out.rooms} rooms walked from door to door`);
}

// 2c. Hex Phalanx: the foes of the deeper floors warn a turn ahead and always leave one good step
{
  const run = boot('cyber-rogue');
  const out = ask(run, `
    startGame();
    let plans = 0;
    const kinds = {}, bad = [];
    for (let i = 0; i < 600; i++) {
      floorNumber = 8 + (i % 33);
      generateFloor(floorNumber);
      player.c = 2 + (i % 6); player.r = i % ROWS;
      grid[player.r][player.c].type = 0;
      enemies = enemies.filter((e) => e.c !== player.c || e.r !== player.r);
      // what the older foes threaten is theirs; here only the wide attacks are asked about
      enemies = enemies.filter((e) => ['guard', 'bomber', 'healer', 'boar', 'cyclops', 'gorgon'].includes(e.type));
      telegraphs = [];
      updateTelegraphs();
      const wide = enemies.filter((e) => e.actionIntent && e.actionIntent.type === 'area');
      wide.forEach((e) => { kinds[e.actionIntent.kind] = 1; });
      if (!wide.length) continue;
      plans++;
      const red = (c, r) => telegraphs.some((q) => q.targetC === c && q.targetR === r);
      const out = hexNeighbors(player.c, player.r).some((p) => {
        if (grid[p.r][p.c].type === 1 || enemies.some((e) => e.c === p.c && e.r === p.r)) return false;
        const q = slideFrom(player.c, player.r, p.c, p.r, player); // ice carries a step on
        return grid[q.r][q.c].type !== 2 && !red(q.c, q.r);
      });
      if (!out) bad.push(floorNumber);
    }
    return { plans, kinds: Object.keys(kinds).sort(), bad, rulers: [10, 20, 30, 40].map((n) => { floorNumber = n; generateFloor(n); return enemies[0].type; }) };`);
  assert.deepStrictEqual([...out.bad], [], 'floors where a wide attack left no way out');
  assert.deepStrictEqual([...out.kinds], ['bomb', 'charge', 'rock', 'stare'], 'every wide attack was seen');
  assert.deepStrictEqual([...out.rulers], ['boss', 'cyclops', 'gorgon', 'boss'], 'the bosses take turns');
  console.log(`✔ [PASS] Hex Phalanx: ${out.plans} wide attacks, each with a way out; three bosses take turns`);
  const ground = ask(boot('cyber-rogue'), `
    startGame();
    const shut = [], seen = {};
    for (let i = 0; i < 400; i++) {
      floorNumber = 1 + (i % 40);
      generateFloor(floorNumber);
      if (!stairsStillOpen(-1, -1)) shut.push(floorNumber);
      for (const row of grid) for (const t of row) if (t.type >= 6) (seen[t.type] ||= new Set()).add(floorNumber);
    }
    // an empty hall with a strip of ice: a step carries to its far end, a shove throws a foe down it and into the wall
    const clear = () => { generateFloor(1); for (const row of grid) for (const t of row) { t.type = 0; t.lavaTimer = 0; } enemies = []; telegraphs = []; gameState = 'PLAY'; player.hp = player.maxHp = 5; player.energy = 3; player.shieldBashCooldown = 0; player.blessings.clear(); player.c = 1; player.r = 2; turnCount = 0; };
    clear(); for (const c of [2, 3, 4]) grid[2][c].type = 6;
    tryMoveOrThrust(1, 0);
    const slid = [player.c, player.r];
    clear(); for (const c of [3, 4]) grid[2][c].type = 6; grid[2][5].type = 1;
    enemies = [createEnemy('brute', 2, 2, 1)]; const full = enemies[0].hp;
    executeShieldBash(enemies[0]);
    const slam = [enemies[0].c, full - enemies[0].hp];
    clear(); grid[2][3].type = 6; grid[2][4].type = 2; enemies = [createEnemy('brute', 2, 2, 1)];
    executeShieldBash(enemies[0]);
    const burned = enemies[0].hp;
    // spikes: quiet for two turns, and the third is shown before it strikes
    clear(); grid[2][1].type = 7; const hearts = []; const warned = [];
    for (let i = 0; i < 6; i++) { warned.push(telegraphs.some((q) => q.type === 'spikes') ? 1 : 0); playerWaitTurn(); hearts.push(player.hp); }
    return { shut, spikes: Math.min(...seen[7]), ice: Math.min(...seen[6]), slid, slam, burned, hearts, warned };`);
  assert.deepStrictEqual([...ground.shut], [], 'floors whose stairs cannot be reached');
  assert.deepStrictEqual([ground.spikes, ground.ice], [4, 7], 'spikes come on floor 4, ice on floor 7');
  assert.deepStrictEqual([...ground.slid], [5, 2], 'a step onto ice ends behind it');
  assert.deepStrictEqual([...ground.slam], [4, 2], 'a foe shoved over ice is slammed into the pillar');
  assert.ok(ground.burned <= 0, 'a foe shoved over ice into the lava is gone');
  assert.deepStrictEqual([...ground.hearts], [5, 5, 4, 4, 4, 3], 'spikes strike every third turn');
  assert.deepStrictEqual([...ground.warned], [0, 0, 1, 0, 0, 1], 'and only after a warning');
  console.log('✔ [PASS] Hex Phalanx: ice carries on, spikes strike on the third turn, and every stairs can be reached');
}

// 2d. Cipher Blocks: each job is laid out as promised, a joker finds its letter, and a kept game comes back whole
{
  const run = boot('word-block');
  const out = ask(run, `
    gameMode = 'PUZZLE';
    startNewGame();
    const wrong = [], seen = new Set();
    for (let level = 1; level <= 40; level++) {
      puzzleLevel = level; gameState = 'PLAYING'; mission = missionFor(level); initializeGrid();
      seen.add(mission.kind);
      const n = { ice: countTiles('frozen'), stars: countTiles('star'), stones: countTiles('stone') }[mission.kind];
      if (n !== undefined && n !== mission.need) wrong.push(level + ': ' + n + ' of ' + mission.need);
      if (goalMet()) wrong.push(level + ' is won at once');
    }
    const put = (word) => { for (let c = 0; c < word.length; c++) { const x = grid[0][c]; x.stone = x.frozen = x.star = x.joker = false; x.mult = null; x.fuse = 0; x.char = word[c]; if (word[c] === '*') x.joker = true; } return [...word].map((_, c) => ({ r: 0, c })); };
    const joker = calculateWordScore(put('QU*EN')).word, none = calculateWordScore(put('ZX*QJ')).word;
    puzzleLevel = 7; mission = missionFor(7); initializeGrid(); mission.done = 2; score = 700; movesRemaining = 6; wordsFoundCount = 5;
    grid.flat().find((x) => !x.stone).fuse = 3; put('A*C');
    keepRun();
    const before = JSON.stringify([mission, grid.map((row) => row.map((x) => [x.char, !!x.stone, !!x.joker, x.fuse || 0]))]);
    goOn();
    const after = JSON.stringify([mission, grid.map((row) => row.map((x) => [x.char, !!x.stone, !!x.joker, x.fuse || 0]))]);
    // the library: a word is bound once, the longer one is the thicker book, and no two books or bookcases share a place
    score = 0; mission = { kind: 'points', need: 0, done: 0 }; targetScore = 1e9; movesRemaining = 50; gameState = 'PLAYING'; const had = library.length;
    for (const w of ['CAT', 'QUEEN', 'CAT']) { selectedPath = put(w); submitSelectedWord(); }
    const books = [library.length - had, library.slice(-2).join(), (store.get('word_block_library', []) || []).slice(-2).join()];
    library = [...dictionary()].slice(0, 900); libOpen = true; width = 1280; height = 720;
    const { spots, pages } = shelveBooks(shelfPlan());
    const apart = spots.length === 900 && spots.every((b, i) => !i || b.page > spots[i - 1].page || b.y > spots[i - 1].y || b.x >= spots[i - 1].x + spots[i - 1].bw) && pages > 3;
    return { wrong, seen: [...seen].sort(), joker, none, same: before === after, books, apart };`);
  assert.deepStrictEqual([...out.books], [2, 'CAT,QUEEN', 'CAT,QUEEN'], 'each new word becomes one book, and is kept');
  assert.ok(out.apart, 'every book has a place of its own');
  assert.deepStrictEqual([...out.wrong], [], 'levels whose job does not match the board');
  assert.deepStrictEqual([...out.seen], ['ice', 'long', 'points', 'stars', 'stones'], 'every job turns up');
  assert.strictEqual(out.joker, 'QUEEN', 'a joker becomes the letter that makes a word');
  assert.strictEqual(out.none, 'ZX?QJ', 'and stays open where no word is possible');
  assert.ok(out.same, 'a kept game comes back with its job, stones, fire and jokers');
  console.log('✔ [PASS] Cipher Blocks: 40 levels with five kinds of jobs, jokers and a kept game');
}

// ── Sunset Micro-Drift: two people race on one screen, each with their own car, laps and nitro ──
{
  const out = ask(boot('cyber-drifter-2099'), `
    const N = () => TRACK_WAYPOINTS.length;
    const steer = (i, top) => {
      const c = i ? duel.other.car : car, to = duelInput(i), at = i ? duel.other.currentWaypointIdx : currentWaypointIdx, p = TRACK_WAYPOINTS[(at + 3) % N()];
      let d = Math.atan2(p.y - c.y, p.x - c.x) - c.angle; d = Math.atan2(Math.sin(d), Math.cos(d));
      to.left = d < -0.06; to.right = d > 0.06; to.drift = Math.abs(d) > 0.5; to.nitro = top && Math.abs(d) < 0.15;
    };
    const race = (quick) => {
      startGame({ duel: true });
      const start = Math.hypot(car.x - duel.other.car.x, car.y - duel.other.car.y), level = [currentWaypointIdx, duel.other.currentWaypointIdx, rivals.length];
      let ticks = 0, sat = true, ranks = true;
      while (gameState === 'PLAYING' && ticks++ < 120 * 90) {
        steer(quick, true); if (ticks % 3) steer(1 - quick, false); else { const o = duelInput(1 - quick); o.left = o.right = false; o.brake = true; }
        if (ticks % 3) duelInput(1 - quick).brake = false;
        fixedStepPhysics(1 / 120);
        if (seat !== 0) sat = false;
        if (duel && playerPosRank === duel.other.playerPosRank && ticks > 240 && raceClock % 1 > 0.5) ranks = ranks && Math.abs(otherProgress() - raceProgress(currentLap, crossedStart, currentWaypointIdx)) < 3;
      }
      return { start: Math.round(start), level, sat, ranks, over: gameState, clean: duel === null && seat === 0, wins: duelWins.join('-') };
    };
    const a = race(0), b = race(1);
    const kept = [loadBest('lap'), loadBest('score'), loadBest(TIME_KEY), bestPlace('canyon')].join();
    goToTitle(); startGame({ duel: false });
    return { a, b, kept, solo: [TOTAL_LAPS, rivals.length, duel === null, myCar().name].join() };`);
  for (const r of [out.a, out.b]) {
    assert.ok(r.start < 70 && r.level[0] === r.level[1], 'both cars start side by side');
    assert.strictEqual(r.level[2], 2, 'two rivals join them');
    assert.ok(r.sat && r.ranks && r.clean, 'each step gives the wheel back, and the places tell them apart');
    assert.strictEqual(r.over, 'FINISHED', 'the race ends');
  }
  assert.strictEqual(out.a.wins, '1-0', 'the quicker driver wins'); assert.strictEqual(out.b.wins, '0-1', 'on either half');
  assert.strictEqual(out.kept, '0,0,0,0', 'a race for two sets no records and opens no tracks');
  assert.strictEqual(out.solo, '5,3,true,Comet', 'and leaves the race for one as it was');
  console.log('✔ [PASS] Sunset Micro-Drift: two people race on one screen');
}

// ── Swarm Survivor: two subs in one dive, one set of upgrades, and a rescue ──
{
  const out = ask(boot('grid-overload'), `
    const kept = () => [Storage.get('highScore', 0), Storage.get('swarm_depth_open', 0)].join();
    const before = kept();
    crewMode = true; startGame();
    const [a, b] = crew, start = [crew.length, a === player, a.seat, b.seat, Math.round(b.x - a.x)].join();
    b.weapons.wand.timer = 0.2; player.weapons.wand.level = 3; player.passives.boots = 2;
    const shared = [b.weapons.wand.level, b.passives.boots, b.weapons.wand.timer === a.weapons.wand.timer].join();
    // each steers their own, and neither leaves the picture
    keys.KeyA = true; keys.ArrowRight = true;
    for (let k = 0; k < 60 * 8; k++) { for (const e of enemyPool) e.active = false; for (const p of crew) p.invulnTimer = 1; hitStopTimer = 0; update(1 / 60); if (gameState === 'LEVELUP') selectUpgrade(currentLevelChoices[0]); }
    keys.KeyA = keys.ArrowRight = false;
    const apart = b.x - a.x, held = apart > 200 && apart <= W - 119 && Math.abs((a.x + b.x) / 2 - camera.x) < 40;
    // a foe goes for whoever is nearest
    const foe = takeEnemy(); foe.init('crawler', b.x + 120, b.y); const goes = Math.abs(foe.heading) > 3 ? 'b' : 'a';
    foe.active = false;
    // one goes down, the other brings them back; both down ends the dive
    b.invulnTimer = 0; b.hp = 4; hurtSub(20, b);
    const down = [b.down, gameState, nearSub(b.x, b.y) === a].join();
    a.x = b.x - 40; a.y = b.y;
    for (let k = 0; k < 60 * 3; k++) { for (const e of enemyPool) e.active = false; a.x = b.x - 40; a.y = b.y; hitStopTimer = 0; update(1 / 60); if (gameState === 'LEVELUP') selectUpgrade(currentLevelChoices[0]); }
    const back = [b.down, b.hp > 0, crewSaves, b.invulnTimer > 0].join();
    const turn = crewTurn; player.xp = player.xpNext; checkLevelUp(); const who = document.getElementById('lvl-sub').textContent; selectUpgrade(currentLevelChoices[0]);
    for (const p of [a, b]) { p.invulnTimer = 0; p.hp = 1; hurtSub(20, p); }
    const end = [gameState, kept() === before, Number(Storage.get('swarm_crew_best', 0)) > 5].join();
    crewMode = false; startGame();
    return { start, shared, held, goes, down, back, turns: who === 'Player ' + (turn + 1) + ' picks for both' && crewTurn !== turn, end, solo: [crew === null, subs().length, gameState].join() };`);
  assert.strictEqual(out.start, '2,true,0,1,96', 'two subs start side by side');
  assert.strictEqual(out.shared, '3,2,false', 'upgrades count for both, each with clocks of their own');
  assert.ok(out.held, 'the two never leave one picture');
  assert.strictEqual(out.goes, 'b', 'the swarm goes for whoever is nearest');
  assert.strictEqual(out.down, 'true,PLAY,true', 'one sub down does not end the dive');
  assert.strictEqual(out.back, 'false,true,1,true', 'staying close brings it back');
  assert.ok(out.turns, 'they take turns to pick');
  assert.strictEqual(out.end, 'GAMEOVER,true,true', 'both down ends it, and the record for one stays as it was');
  assert.strictEqual(out.solo, 'true,1,PLAY', 'the dive for one starts as before');
  console.log('✔ [PASS] Swarm Survivor: two subs, one dive');
}

// ── Grapple Wire: two people race on one screen, over the same course, first to the flag ──
{
  const out = ask(boot('stickman-rope'), `
    const kept = () => [store.get('stickman_rope_hi', 0), store.get('stickman_rope_flips', 0), store.get('stickman_rope_max_stage', 1)].join();
    const swing = (i, quick) => atSeat(i, () => {
      if (downT > 0 || duel.count > 0) return;
      let hold = isPressing;
      if (rope.attached) hold = !(player.x > rope.node.x + (quick ? 40 : -20) && player.vy < (attachTime < 1.2 ? -220 : -150));
      else { const n = findBestNode(); hold = !isPressing && !!n && !grounded && n.x > player.x + 20 && (player.vy > -60 || player.y > VH * 0.5); }
      duelPress(i, hold);
    });
    const before = kept();
    duelMode = true; duelWins = [0, 0]; startRun();
    const start = [Math.abs(player.x - duel.other.player.x), duel.views.length, player === duel.other.player, rope === duel.other.rope].join();
    // three falls: down for a moment, then back on a wire behind the furthest point
    let fell = [];
    for (let k = 0; k < 200; k++) updateGame(1 / 60);
    atSeat(1, () => { const x = player.x; score = Math.floor(x / 10); rope.attached = false; rope.node = null; player.y = VH + 390; openingGraceTimer = 0; });
    updateGame(1 / 60); fell.push(duel.other.downT > 0 && downT === 0 && gameState);
    for (let k = 0; k < 60; k++) updateGame(1 / 60);
    fell.push(duel.other.downT === 0, duel.other.player.y < VH);
    let ticks = 0, sat = true;
    while (gameState === 'PLAY' && ticks++ < 60 * 600) { swing(0, true); if (ticks % 5) swing(1, false); updateGame(1 / 60); if (seat !== 0) sat = false; }
    const end = [gameState, winner >= 0, duel === null, seat, duelWins[0] + duelWins[1], sat].join(), at = player.x >= DUEL_LEN;
    for (let k = 0; k < 240; k++) updateGame(1 / 60);
    const ledge = [player.x < finishLedge.x + finishLedge.w, player.y <= finishLedge.y].join();
    const same = kept() === before;
    gameOverAt = -1000; duelMode = false; startRun();
    return { start, fell: fell.join(), end, at, ledge, same, solo: [duel === null, winner, finishLedge === null, gameState, getActiveSkin().id].join() };`);
  assert.strictEqual(out.start, '36,2,false,false', 'both start side by side, each with a body and a wire of their own');
  assert.strictEqual(out.fell, 'PLAY,true,true', 'a fall costs a moment, not the race');
  assert.strictEqual(out.end, 'GAMEOVER,true,true,0,1,true', 'someone reaches the flag and it is counted');
  assert.ok(out.at, 'past the line');
  assert.strictEqual(out.ledge, 'true,true', 'the winner stays on the ledge');
  assert.ok(out.same, 'a race for two changes no record, flips or outfits');
  assert.strictEqual(out.solo, 'true,-1,true,PLAY,classic', 'and the run for one starts as before');
  console.log('✔ [PASS] Grapple Wire: two people race to the flag');
}

// ── Master Blocks: two wells, the same pieces for both, and rows that travel ──
{
  const out = ask(boot('retro-blocks'), `
    const place = (i) => atSeat(i, () => { if (!currentPiece || clearAnim) return; const b = planDemoMove(); if (!b) return; for (let k = 0; k < 4 && currentPiece.rotation !== b.rot; k++) rotatePiece(1); for (let k = 0; k < 12 && currentPiece.x !== b.x; k++) movePiece(Math.sign(b.x - currentPiece.x)); hardDrop(); });
    const best = store.get('highscore', 0), floors = store.get('city_floors', 0);
    duelMode = true; startDuel(); duel.wait = 0;
    const deals = [[], []]; for (let k = 0; k < 20; k++) for (const i of [0, 1]) deals[i].push(atSeat(i, () => dealPiece()));
    startDuel(); duel.wait = 0;
    const apart = [BOARD_X, atSeat(1, () => BOARD_X), BOARD_W];
    // four rows with one gap, filled by a long piece: four rows go over and come up on the other side
    for (let r = TOTAL_ROWS - 4; r < TOTAL_ROWS; r++) grid[r] = grid[r].map((_, c) => (c === 9 ? 0 : 1));
    currentPiece = createPiece('I'); rotatePiece(1); for (let k = 0; k < 9; k++) movePiece(1); hardDrop();
    const sent = duel.sent.slice();
    for (let k = 0; k < 120; k++) fixedStepUpdate(1 / 120);
    const waiting = duel.pending.slice(), before = atSeat(1, () => stoneRowsLeft());
    atSeat(1, () => hardDrop());
    const after = atSeat(1, () => stoneRowsLeft());
    // the second player owes three and clears four: only one comes back
    duel.pending[1] = 3; atSeat(1, () => { grid = grid.map((row, r) => row.map((_, c) => (r >= TOTAL_ROWS - 4 && c !== 9 ? 1 : 0))); clearAnim = null; currentPiece = createPiece('I'); rotatePiece(1); for (let k = 0; k < 9; k++) movePiece(1); hardDrop(); });
    const paid = [duel.pending[1], duel.sent[1]];
    let ticks = 0;
    while (gameState === 'PLAYING' && ticks++ < 120 * 600) { if (ticks % 14 === 0) place(0); if (ticks % 90 === 0 && gameState === 'PLAYING' && duel.lost < 0) atSeat(1, () => hardDrop()); fixedStepUpdate(1 / 120); }
    const end = [gameState, duel.lost, duelWins.join('-'), seat];
    const kept = [store.get('highscore', 0) === best, store.get('city_floors', 0) === floors, store.get('run', null)];
    goToTitle(); beginFromTitle();
    return { same: deals[0].join() === deals[1].join(), apart, sent, waiting, before, after, paid, end, kept, solo: [duel === null, duelMode, seat, gameState].join() };`);
  assert.ok(out.same, 'both players get the same pieces');
  assert.ok(out.apart[1] - out.apart[0] > out.apart[2], 'the wells stand side by side');
  assert.deepStrictEqual([...out.sent], [4, 0], 'four rows at once send four');
  assert.deepStrictEqual([...out.waiting], [0, 4], 'they wait under the other well');
  assert.deepStrictEqual([out.before, out.after], [0, 4], 'and come up when a piece lands without a clear');
  assert.deepStrictEqual([...out.paid], [0, 1], 'what is on its way is paid off first');
  assert.deepStrictEqual([...out.end], ['GAMEOVER', 1, '1-0', 0], 'the one whose stack tops out has lost');
  assert.deepStrictEqual([...out.kept], [true, true, null], 'a battle leaves score, city and the kept run alone');
  assert.strictEqual(out.solo, 'true,false,0,PLAYING', 'and the game for one starts as before');
  console.log('✔ [PASS] Master Blocks: two players, two wells');
}

// 2e. Master Blocks: iron cracks first, fire goes down, the floor comes up, and a kept stage comes back whole
{
  const run = boot('retro-blocks');
  const out = ask(run, `
    const row = (id, gap) => Array.from({ length: COLS }, (_, c) => (c === gap ? 0 : id));
    const clear = (rows) => { gameState = 'PLAYING'; clearLines({ isTSpin: false }); const n = clearAnim.rows.length; finishClear(); return n; };
    const seen = {};
    playMode = 'stages'; stageOpen = 35; stageIdx = 12; resetGame();
    seen.kinds = STAGES.map((st, i) => { stageIdx = i; resetGame(); const cells = grid.flat(); return [cells.filter((id) => id === IRON).length > 0 === Boolean(st.iron), cells.filter((id) => id === JEWEL).length === (st.jewels || 0), cells.filter((id) => id === EMBER).length === (st.embers || 0), goalLeft() > 0].every(Boolean); }).every(Boolean);
    stageIdx = 12; resetGame();
    grid = grid.map(() => Array(COLS).fill(0)); grid[TOTAL_ROWS - 1] = row(IRON, 4); grid[TOTAL_ROWS - 1][4] = 1; clear();
    seen.cracked = grid[TOTAL_ROWS - 1].join('');
    stageIdx = 24; resetGame();
    grid = grid.map(() => Array(COLS).fill(0)); grid[TOTAL_ROWS - 1] = row(8, 2); grid[TOTAL_ROWS - 2] = row(8, 3); grid[TOTAL_ROWS - 3] = row(8, 5); grid[TOTAL_ROWS - 4] = row(8, 7);
    grid[TOTAL_ROWS - 4][7] = 1; grid[TOTAL_ROWS - 4][0] = EMBER; grid[TOTAL_ROWS - 3][0] = EMBER; seen.burned = clear(); seen.left = goalLeft();
    stageIdx = 25; resetGame(); piecesUsed = STAGES[25].rise; const before = stoneRowsLeft(); spawnPiece(); spawnPiece(); seen.raised = stoneRowsLeft() - before;
    stageIdx = 30; resetGame(); piecesUsed = 1; keepRun(); const was = grid.map((r) => r.join()).join('|'); resetGame(); goOn(); seen.same = grid.map((r) => r.join()).join('|') === was;
    // every cleared row is one floor of the city, a cracked iron row is none, and no floor belongs to two houses
    const built = cityFloors; stageIdx = 0; playMode = 'marathon'; resetGame(); grid = grid.map(() => Array(COLS).fill(0)); grid[TOTAL_ROWS - 1] = row(1, -1); grid[TOTAL_ROWS - 2] = row(2, -1); clear();
    seen.floors = [built, cityFloors - built, store.get('city_floors', 0) === cityFloors];
    seen.street = Array.from({ length: 60 }, (_, i) => building(i)).every((b, i, all) => !i || (b.from === all[i - 1].from + all[i - 1].n && b.x > all[i - 1].x + all[i - 1].w)) && siteNow(building(7).from).id === 7 && siteNow(building(7).from - 1).id === 6;
    return seen;`);
  assert.deepStrictEqual(out, { kinds: true, cracked: '8888088888', burned: 3, left: 1, raised: 1, same: true, floors: [3, 2, true], street: true });
  console.log('✔ [PASS] Master Blocks: 36 stages, iron cracks, embers burn downward, the floor rises, a kept stage comes back');
}

// 3. Color Fluid Lab: every rack can be sorted
{
  const run = boot('water-sort');
  const bad = ask(run, `
    const bad = [];
    for (let l = 1; l <= LEVEL_COUNT; l++) {
      tubes = createSolvableLevel(l); rules = rulesFor(l, tubes.length); hiddenMasks = tubes.map((t) => t.map(() => false));
      // poured by the game's own rules: ribbons, wax and small flasks included
      for (const { src, dst } of solveTubes(tubes, 40000, 1.6, rules) || []) {
        if (!canPour(src, dst)) break;
        const a = tubes[src], d = tubes[dst], c = a[a.length - 1];
        while (a.length && a[a.length - 1] === c && d.length < capOf(dst)) d.push(a.pop());
      }
      if (!checkLevelWin()) bad.push(l);
    }
    return bad.concat(LEVEL_TABLE.filter((q) => q[2]).length === 37 ? [] : 'special');`);
  assert.deepStrictEqual(bad, [], 'Color Fluid Lab racks with no answer');
  console.log('✔ [PASS] Color Fluid Lab: every rack can be sorted, 37 with special flasks');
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

// 5b. With all cookies blocked the page gets a storage that lasts as long as it is open
{
  const { openStorage } = await import('../portal/utils/savedState.js');
  const blocked = {};
  for (const name of ['localStorage', 'sessionStorage', 'indexedDB']) Object.defineProperty(blocked, name, { configurable: true, get() { throw new Error('Access is denied for this document.'); } });
  assert.deepStrictEqual(openStorage(blocked), ['localStorage', 'sessionStorage', 'indexedDB']);
  blocked.localStorage.setItem('a', 1);
  assert.deepStrictEqual([blocked.localStorage.getItem('a'), blocked.localStorage.getItem('b'), blocked.localStorage.length, blocked.localStorage.key(0), blocked.sessionStorage.length, typeof blocked.indexedDB], ['1', null, 1, 'a', 0, 'undefined']);
  blocked.localStorage.clear();
  assert.strictEqual(blocked.localStorage.length, 0);
  const own = { localStorage: { mine: true }, sessionStorage: {}, indexedDB: {} };
  assert.deepStrictEqual(openStorage(own), []);
  assert.strictEqual(own.localStorage.mine, true);
  console.log('✔ [PASS] A browser that refuses storage still opens every page');
}

// Tennis for two: each has an own half with their own end of the court near, left is left on both, and the loser's side says who won
{
  const out = ask(boot('synthwave-tennis'), `let said = null; const over = NexoraSDK.gameOver.bind(NexoraSDK); NexoraSDK.gameOver = (o) => { said = o; over(o); };
    const kept = () => JSON.stringify([highScore, tourStep, tourTitles]), before = kept();
    setMode('tour'); startMatch(); const one = [split === null, width].join(); showTitle();
    setMode('2p'); startMatch(); const two = [Boolean(split), width, height, split.stack].join();
    const step = (n) => { for (let k = 0; k < n; k++) { gameClock += 1 / 60; updateEffects(1 / 60); updatePhysics(1 / 60); render(); } };
    const seen = (i) => { let x; seeFrom(i, () => { const pl = i ? player2 : player1; x = project(pl.x, 0, pl.z).x; }); return x; };
    const at = [seen(0), seen(1)]; keys.KeyA = keys.ArrowLeft = true; step(20); keys.KeyA = keys.ArrowLeft = false;
    const left = [seen(0) < at[0] - 20, seen(1) < at[1] - 20].join();
    const world = JSON.stringify([ball.x, player1.x, player2.x, player1.z]); seeFrom(1, () => {}); const same = world === JSON.stringify([ball.x, player1.x, player2.x, player1.z]);
    inputMode = 'touch'; player1.goalX = player2.goalX = null;
    const finger = [onHalf(200, 500).side, onHalf(1000, 500).side].join(); applyCourtTouchPos('p2', 1200, 500); const goal = player2.goalX < -100 && player1.goalX === null; player2.goalX = null;
    p1Score = 3; p2Score = 7; triggerMatchOver(false); const end = [said.winner, said.score, kept() === before].join();
    showTitle(); return { one, two, left, same, finger, goal, end, back: [split === null, width].join() };`);
  assert.strictEqual(out.one, 'true,1280', 'one player has the whole screen');
  assert.strictEqual(out.two, 'true,638,720,false', 'two have half of it each');
  assert.strictEqual(out.left, 'true,true', 'left is left on both halves');
  assert.ok(out.same, 'looking from the other end changes nothing on the court');
  assert.ok(out.finger === 'p1,p2' && out.goal, 'a finger moves the player of its own half');
  assert.strictEqual(out.end, '1,0,true', 'the end names the winner and touches no record');
  assert.strictEqual(out.back, 'true,1280', 'and the title has the whole screen again');
  console.log('✔ [PASS] Tennis for two shows each their own end of the court');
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
// Every key the game page lists is a key the game reads (N once stood there for the pinball table and did nothing)
{
  const { GAMES_DATABASE } = await import('../portal/metadata/games-db.js');
  const CODES = { Space: 'Space', Shift: 'Shift', Left: 'ArrowLeft', Right: 'ArrowRight', Up: 'ArrowUp', Down: 'ArrowDown', Enter: 'Enter', Esc: 'Escape', Tab: 'Tab' };
  let read = 0;
  for (const game of GAMES_DATABASE) {
    const file = path.join(GAMES, game.id, 'index.html');
    if (!fs.existsSync(file)) continue;
    const source = fs.readFileSync(file, 'utf8');
    for (const key of (game.controls?.keybindings || []).flatMap((row) => row.keys)) {
      const letter = /^[A-Z]$/.test(key);
      if (!letter && !CODES[key]) continue; // the mouse, or a range such as 1-9
      const words = letter ? [`Key${key}`, `'${key.toLowerCase()}'`] : [CODES[key], `'${CODES[key].toLowerCase()}'`, ...(key === 'Space' ? ["' '"] : [])];
      assert.ok(words.some((w) => source.includes(w)), `${game.id} lists the key ${key} but never reads it`);
      read += 1;
    }
  }
  assert.ok(read > 60, `only ${read} listed keys were looked at`);
  console.log(`✔ [PASS] The games read all ${read} keys their pages list.`);
}

// Draw & Smash: the count its saves, stars and unlocking go by is the number of machines there are
{
  const source = fs.readFileSync(path.join(GAMES, 'draw-to-smash', 'index.html'), 'utf8');
  const defs = source.slice(source.indexOf('const LEVEL_DEFS = ['), source.indexOf('// Entity Spawners'));
  const count = Number(source.match(/const LEVEL_COUNT = (\d+)/)[1]);
  assert.strictEqual((defs.match(/^    name: "/gm) || []).length, count, 'LEVEL_COUNT must be the number of levels');
  for (const part of ['tip: "', 'how: (w, h) =>', 'budget: ', 'setup: (w, h) =>']) assert.strictEqual(defs.split(`\n    ${part}`).length - 1, count, `every level needs ${part}`);
  assert.ok(source.includes(`>/${count * 3}</span>`), 'the star badge counts three stars a level');
  console.log(`✔ [PASS] Draw & Smash saves and counts all ${count} levels`);
}

// Prism Logic: the puzzles in the players' gallery open on their bench, are solved by their maker's pieces and by
// nothing less than one, and the maker writes down what stands on the bench without losing anything
{
  const plans = [...fs.readFileSync(path.join(GAMES, '..', '..', 'migrations', '0018_builds.sql'), 'utf8').matchAll(/'laser-path', '([^']+)'/g)].map((m) => m[1]);
  assert.ok(plans.length >= 8, `${plans.length} puzzles`);
  const run = boot('laser-path');
  for (const plan of plans) {
    run(`playMade({ plan: '${plan}', by: 'Ana', who: 'Ben', best: 2 })`);
    assert.deepStrictEqual([run('gameState'), run('made.by'), run('currentLevelPar')], ['playing', 'Ana', 2]);
    const lit = (pieces) => run(`(() => {
      components = readPlan('${plan}').filter((c) => ${pieces} && !isFixture(c));
      isLaserActive = true; beamReveal = 1e6;
      traceOptics(0);
      return targets.every(isCrystalFed);
    })()`);
    assert.strictEqual(lit(true), true, `the maker's pieces do not solve ${plan}`);
    assert.strictEqual(lit(false), false, `${plan} is solved before anybody does anything`);
    assert.strictEqual(run(`making = true; components = readPlan('${plan}'); layFixtures(); packBench()`), plan);
    run('leaveMade()');
  }
  for (const bad of ['', '<b>', '0,90,300,0,0', '9,1,1,1,1;9,2,2,2,2']) run(`playMade({ plan: '${bad}', by: '', best: 1 })`);
  assert.strictEqual(run('made'), null, 'a damaged address opens no puzzle');
  console.log(`✔ [PASS] Prism Logic: ${plans.length} players' puzzles open and can be solved`);
}

// Trick Dungeon: every starter room opens, the hero stands safely at its start, and the door is where the plan says
{
  const plans = [...fs.readFileSync(path.join(GAMES, '..', '..', 'migrations', '0018_builds.sql'), 'utf8').matchAll(/'glitch-dungeon', '([^']+)'/g)].map((m) => m[1]);
  assert.ok(plans.length >= 9, `${plans.length} rooms`);
  const run = boot('glitch-dungeon');
  for (const plan of plans) {
    run(`playRoom({ plan: '${plan}', by: 'Ana', best: 400 }); hitStop = 0; for (let i = 0; i < 90; i++) update(1 / 60)`);
    const [, column, row] = plan.split(';')[0].split(',').map(Number);
    assert.deepStrictEqual([run('state'), run('player.alive'), run('door.x'), run('door.y')], ['play', true, column * 20 + 7, (row + 1) * 20 - 44], plan);
    assert.strictEqual(run(`planOf(rowsOf('${plan}'))`), plan);
  }
  run("openMaker(); parts = [[PART.door, 28, 18, 2]]; tool = PART.spikes; for (let i = 0; i < 20; i++) if (countOf(tool) < PARTS[tool].most) parts.push(fit([tool, i * 9, 40, 99])); rebuild()");
  assert.ok(run('parts.every((t) => t[1] >= 1 && t[1] + t[3] <= 31 && t[2] <= 18)'), 'the maker lets a part leave the room');
  run("made = null; for (const bad of ['', '<b>', '1,1,1,1', '99,1,1,1;0,1']) rowsOf(bad)");
  console.log(`✔ [PASS] Trick Dungeon: ${plans.length} players' rooms open`);
}

// Cipher Blocks: every hidden word can be spelled in one way only, on the same board each time, and only by letters that touch
{
  const plans = [...fs.readFileSync(path.join(GAMES, '..', '..', 'migrations', '0018_builds.sql'), 'utf8').matchAll(/'word-block', '([^']+)'/g)].map((m) => m[1]);
  assert.ok(plans.length >= 8, `${plans.length} words`);
  const run = boot('word-block');
  const riddles = run('RIDDLES').split(',').map((r) => r.split(' '));
  assert.ok(riddles.length >= 366, `${riddles.length} words of the day`);
  assert.ok(fs.readFileSync(path.join(GAMES, '..', '..', 'shared', 'daily-words.js'), 'utf8').includes(`'${run('RIDDLES')}'`), 'the page /word has other words than the game');
  assert.strictEqual(new Set(riddles.map((r) => r[0])).size, riddles.length, 'a word of the day comes twice');
  const out = JSON.parse(run(`JSON.stringify((() => {
    const bad = [], known = commonWords(), full = dictionary();
    const try1 = (word, clues, seed) => {
      if (![word, ...clues].every((w) => known.has(w)) || !full.has(word) || word.length < 4 || word.length > 8) { bad.push(word + ' is not a word to hide'); return; }
      if (clues.some((c) => word.includes(c) || c.includes(word))) bad.push(word + ' is in its own clue');
      const a = hideLetters(word, seed), b = hideLetters(word, seed);
      if (a.chars.join('') !== b.chars.join('') || a.chars.length !== 36 || a.chars.some((c) => !/^[A-Z]$/.test(c))) bad.push(word + ': another board the second time');
      if (a.path.map((i) => a.chars[i]).join('') !== word) bad.push(word + ' is not on its board');
      if (a.path.some((i, k) => k && (Math.abs(i % 6 - a.path[k - 1] % 6) > 1 || Math.abs(Math.floor(i / 6) - Math.floor(a.path[k - 1] / 6)) > 1))) bad.push(word + ' jumps');
      let ways = 0;
      const go = (i, k, on) => {
        if (a.chars[i] !== word[k]) return;
        if (k === word.length - 1) { ways++; return; }
        for (let j = 0; j < 36; j++) if (!on.includes(j) && Math.abs(i % 6 - j % 6) < 2 && Math.abs(Math.floor(i / 6) - Math.floor(j / 6)) < 2) go(j, k + 1, [...on, j]);
      };
      for (let i = 0; i < 36; i++) go(i, 0, [i]);
      if (ways !== 1) bad.push(word + ' can be spelled ' + ways + ' ways');
    };
    RIDDLES.split(',').forEach((r, day) => { const [word, ...clues] = r.split(' '); try1(word, clues, day % 100); });
    ${JSON.stringify(plans)}.forEach((p) => { const h = readHidden(p); try1(h.word, h.clues, h.seed); if (packHidden(h) !== p) bad.push(p); });
    return bad;
  })())`));
  assert.deepStrictEqual(out, []);
  // Tested letters, a hint that counts as two, the same word twice, and the way there
  run("startSecret({ word: 'TREASURE', clues: ['GOLD', 'MAP'], seed: 4, by: 'Ana', best: 21 }); for (const row of grid) for (const t of row) t.currentY = t.targetY;");
  run("const spell = (cells) => { selectedPath = cells.map((i) => ({ r: Math.floor(i / 6), c: i % 6 })); }; globalThis.word1 = findWordPath(3, 3); selectedPath = word1.slice(); submitSelectedWord();");
  assert.strictEqual(run('triesNow()'), 1);
  run('selectedPath = word1.slice(); submitSelectedWord();');
  assert.strictEqual(run('triesNow()'), 1, 'the same word counts twice');
  assert.ok(run('grid.flat().every((t, i) => !t.mark || (t.mark === 1) === secret.path.includes(i))'), 'a letter is marked wrongly');
  run('giveHint()');
  assert.deepStrictEqual([run('triesNow()'), run('tileAt(secret.path[0]).place')], [3, 1]);
  run('spell(secret.path); submitSelectedWord();');
  assert.deepStrictEqual([run('gameState'), run('secret.done'), run('triesNow()')], ['GAMEOVER', true, 4]);
  run('startNewGame()');
  assert.deepStrictEqual([run('secret'), run('document.body.classList.contains("hidden-word")'), run('gameState')], [null, false, 'PLAYING'], 'a usual game after a hidden word');
  // A day found is a day in the row; the day after goes on, a missed one starts again
  const day = (n) => run(`Date.now = () => ${n} * 864e5 + 5000; startDay(); if (!secret.done) { spell(secret.path); submitSelectedWord(); } dayState().streak`);
  assert.deepStrictEqual([day(21000), day(21000), day(21001), day(21003)], [1, 1, 2, 1], 'days in a row');
  for (const bad of ['', '<b>', 'ABC;1;DOG', 'QWERTY;1;<b>']) assert.strictEqual(run(`readHidden('${bad}')`), null, bad);
  console.log(`✔ [PASS] Cipher Blocks: ${riddles.length} words of the day and ${plans.length} players' words can be found`);
}

// Phones that darken every site leave a page alone that names its colours
for (const id of fs.readdirSync(GAMES)) assert.match(fs.readFileSync(path.join(GAMES, id, 'index.html'), 'utf8').slice(0, 1500), /<meta name="color-scheme" content="only light">/, `${id} may be repainted by a phone's dark mode`);
console.log('✔ [PASS] Every game names its colour scheme');

// Safari drops the caller of a function that ends in `return other.postMessage()`: the message then seems to
// come from the window it goes to, and the game leaves it unread
{
  const root = path.join(GAMES, '..', '..'), ends = /(?:=>|\breturn)\s*[\w.?()$]*postMessage\(/;
  const look = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? look(path.join(dir, e.name)) : /\.(?:js|html)$/.test(e.name) ? [path.join(dir, e.name)] : []);
  for (const file of ['portal', 'games/shared', 'games/active', 'shared'].flatMap((d) => look(path.join(root, d)))) {
    const at = fs.readFileSync(file, 'utf8').match(ends);
    assert.ok(!at, `${path.relative(root, file)}: put braces around "${at?.[0]}"`);
  }
  console.log('✔ [PASS] No message is sent in the way Safari loses');
}

console.log('\n--- GAME RULES CHECKS PASSED ---');
process.exit(0);
