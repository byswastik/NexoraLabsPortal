/**
 * The small games (public/starters/*.txt), played without a browser: each one is opened in every language and
 * pressed, dragged and typed at. Nothing may break, no number may turn into NaN, and no score may
 * pass what the board of the day takes. After that the rules of the ones that can be proven.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const file = (name) => fs.readFileSync(new URL(`../public/starters/${name}`, import.meta.url), 'utf8');
const { STARTERS, inWords } = await import('../portal/creator/starters.js');
const { SMALL_SCORES } = await import('../shared/small-scores.js');
const LOCALES = ['en', 'es', 'pt-br', 'de', 'fr', 'tr', 'ar', 'ja', 'hi'];
const TEXTS = Object.fromEntries(LOCALES.map((l) => [l, JSON.parse(file(`words-${l}.json`)).texts]));

/** A canvas that takes every stroke and draws nothing, but tells of a NaN */
function paper(where) {
  const kept = { canvas: null };
  return new Proxy(kept, {
    get(_, key) {
      if (key in kept) return kept[key];
      if (key === 'measureText') return (t) => ({ width: String(t).length * 9, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2 });
      if (/^create|^getTransform/.test(String(key))) return (...n) => { sound(n, key); return { addColorStop() {}, a: 1, d: 1, data: new Uint8ClampedArray(4) }; };
      return (...n) => sound(n, key);
    },
    set(_, key, value) { if (typeof value === 'number') sound([value], key); kept[key] = value; return true; }
  });
  function sound(numbers, key) {
    for (const n of numbers) assert.ok(typeof n !== 'number' || !Number.isNaN(n), `${where}: ${String(key)}(${numbers.join(', ')})`);
  }
}

function open(id, { locale = 'en', w = 390, h = 640, seed = 7 } = {}) {
  const html = inWords(file(`${id}.txt`), TEXTS[locale], locale), name = `${id} in ${locale}`;
  const code = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join('\n');
  const all = [], best = { score: 0 };
  let now = 0, raf = null, timers = [], ids = 0;
  const listen = (o) => {
    const on = {};
    o.addEventListener = (type, f) => (on[type] ||= []).push(f);
    o.removeEventListener = () => {};
    o.tell = (type, e = {}) => {
      const event = { type, target: o, preventDefault() {}, stopPropagation() {}, pointerId: 1, button: 0, buttons: 1, key: '', code: '', ...e };
      for (const f of on[type] || []) f(event);
      if (typeof o[`on${type}`] === 'function') o[`on${type}`](event);
    };
    return o;
  };
  const element = (tag = 'div', own = '') => {
    const classes = new Set(), e = listen({ tag, id: own, style: { setProperty() {}, removeProperty() {} }, dataset: {}, children: [], textContent: '', hidden: false, className: '', disabled: false });
    Object.assign(e, {
      classList: { add: (...c) => c.forEach((x) => classes.add(x)), remove: (...c) => c.forEach((x) => classes.delete(x)), contains: (c) => classes.has(c), toggle: (c, on = !classes.has(c)) => (on ? classes.add(c) : classes.delete(c), on) },
      append: (...c) => { e.children.push(...c); }, appendChild: (c) => { e.children.push(c); return c; }, replaceChildren: (...c) => { e.children = c; }, remove() {}, focus() {}, blur() {}, setPointerCapture() {}, releasePointerCapture() {},
      setAttribute(k, v) { e[k] = v; }, getAttribute: (k) => e[k] ?? null, removeAttribute() {}, closest: () => null, querySelector: () => element(), querySelectorAll: () => e.children, contains: () => false,
      getBoundingClientRect: () => ({ left: 0, top: 0, right: w, bottom: h, width: w, height: h, x: 0, y: 0 }), clientWidth: w, clientHeight: h, offsetWidth: w, offsetHeight: h, click() { e.tell('click'); }
    });
    if (tag === 'canvas') { e.width = 300; e.height = 150; const g = paper(name); g.canvas = e; e.getContext = () => g; }
    Object.defineProperty(e, 'innerHTML', { get: () => '', set: (text) => { e.children = [...String(text).matchAll(/<(\w+)/g)].map((m) => element(m[1])); } });
    all.push(e);
    return e;
  };
  const byId = Object.fromEntries([...html.matchAll(/<(\w+)[^>]*\bid="([\w-]+)"/g)].map(([, tag, own]) => [own, element(tag, own)]));
  const body = element('body'), kept = new Map();
  const world = listen({
    innerWidth: w, innerHeight: h, devicePixelRatio: 2, console, Intl, URLSearchParams, location: { href: 'https://play.example/', search: '', hash: '' }, navigator: { vibrate() {}, language: locale }, matchMedia: () => listen({ matches: false }),
    document: listen({ body, documentElement: element('html'), activeElement: body, title: '', hidden: false, getElementById: (i) => byId[i] || null, createElement: (t) => element(t), createTextNode: () => element('text'), querySelector: (q) => byId[q.replace('#', '')] || all.find((e) => e.tag === q) || element(), querySelectorAll: (q) => all.filter((e) => e.tag === q.split(' ').pop()) }),
    localStorage: { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => { kept.set(k, String(v)); }, removeItem: (k) => { kept.delete(k); } },
    performance: { now: () => now }, requestAnimationFrame: (f) => { raf = f; return 1; }, cancelAnimationFrame: () => { raf = null; },
    setTimeout: (f, ms = 0, ...a) => { timers.push({ id: ids += 1, at: now + ms, f: () => f(...a) }); return ids; }, clearTimeout: (own) => { timers = timers.filter((t) => t.id !== own); }, setInterval: () => 0, clearInterval() {},
    Path2D: class { constructor() { return paper(name); } }, Image: class {}, ResizeObserver: class { observe() {} disconnect() {} },
    AudioContext: class { constructor() { return new Proxy({ currentTime: 0, sampleRate: 44100, state: 'running', destination: {} }, { get: (o, k) => (k in o ? o[k] : (...n) => { n.forEach((v) => assert.ok(!Number.isNaN(v), `${name}: sound ${String(k)}`)); return sound(); }) }); } },
    NexoraCartridge: { reportScore(n) { assert.ok(Number.isFinite(n) && n >= 0, `${name}: score ${n}`); best.score = Math.max(best.score, n); } }
  });
  function sound() {
    return new Proxy(function node() {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'length' ? 1 : sound()), set: () => true, apply: () => sound() });
  }
  world.window = world.self = world.globalThis = world;
  world.Math = Object.create(Math, { random: { value: () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; } } });
  vm.createContext(world);
  vm.runInContext(`${code}\n;globalThis.run = (s) => eval(s);`, world, { filename: name });
  return {
    run: (s) => world.run(s), world, byId, all, best, name, luck: world.Math.random,
    tick(n = 1) {
      for (let i = 0; i < n; i += 1) {
        now += 1000 / 60;
        const due = timers.filter((t) => t.at <= now);
        timers = timers.filter((t) => t.at > now);
        for (const t of due) t.f();
        const f = raf;
        raf = null;
        f?.(now);
      }
    }
  };
}

// ---------- Every game, every language, the way a small child plays ----------
const KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'Enter', 'KeyN', 'KeyU', 'KeyX', 'Digit5'];
for (const [n, { id }] of STARTERS.entries()) {
  if (id === 'paper-plane') continue; // draws with three.js: the browser checks fly it
  for (const [k, locale] of LOCALES.entries()) {
    const wide = (n + k) % 2, w = wide ? 960 : 390, h = wide ? 540 : 700;
    const game = open(id, { locale, w, h, seed: 11 + n * 31 + k });
    const { world, luck } = game, surface = game.byId.game || world.document.body;
    game.tick(3);
    const steps = k === n % LOCALES.length ? 200 : 30; // one language at length, the others long enough to break
    for (let i = 0; i < steps; i += 1) {
      const what = luck(), at = { clientX: luck() * w, clientY: luck() * h, offsetX: luck() * w, offsetY: luck() * h };
      const both = (type, e) => { surface.tell(type, e); world.tell(type, { ...e, target: surface }); };
      if (what < 0.45) { both('pointerdown', at); if (luck() < 0.4) both('pointermove', { ...at, clientX: luck() * w, clientY: luck() * h }); game.tick(1 + Math.floor(luck() * 6)); both('pointerup', at); }
      else if (what < 0.8) { const code = KEYS[Math.floor(luck() * KEYS.length)]; world.tell('keydown', { code, key: code, target: world.document.body }); game.tick(1 + Math.floor(luck() * 8)); world.tell('keyup', { code, key: code }); }
      else { const buttons = game.all.filter((e) => e.tag === 'button' && !e.hidden && !e.disabled); buttons[Math.floor(luck() * buttons.length)]?.click(); }
      if (i === steps >> 1) { world.innerWidth = h; world.innerHeight = w; world.tell('resize'); }
      game.tick(3);
    }
    assert.ok(game.best.score <= SMALL_SCORES.get(`starter-${id}`), `${game.name}: ${game.best.score} points are more than the board takes`);
  }
}
console.log(`✔ ${STARTERS.length - 1} small games in ${LOCALES.length} languages take hundreds of random presses`);

{
  // The list of small games for two devices (home page, page for two) names those that can do it, and no other
  const { LIVE_SMALL, speaksLive } = await import('../portal/components/liveGames.js');
  assert.deepEqual([...LIVE_SMALL].sort(), STARTERS.map((s) => s.id).filter((id) => speaksLive(file(`${id}.txt`))).sort());
}

// ---------- Rules that can be proven ----------
{
  // Reversi: the known numbers of ways to play the first moves, and two screens that stay each other's mirror
  const { run } = open('reversi');
  assert.deepEqual(run('[1, 2, 3, 4, 5].map((d) => { const n = (b, s, k) => (k ? movesOf(b, s).reduce((a, m) => a + n(after(b, m, s), -s, k - 1), 0) : 1); return n(START(), 1, d); })').join(), '4,12,56,244,1396');
  const [a, b] = [0, 1].map((seat) => { const g = open('reversi', { seed: seat + 3 }); g.run(`against = 'friend'; names = ['A', 'B']; seat = ${seat}; coming = []; begin(${seat ? -1 : 1})`); return g; });
  for (let moved = true, n = 0; moved; n += 1) {
    moved = false;
    for (const [me, other] of [[a, b], [b, a]]) {
      const at = me.run("mode === 'play' && !endFor && turn === 1 && options.length ? options[options.length >> 1].at : -1");
      if (at < 0) continue;
      me.run(`play(options.find((m) => m.at === ${at}))`);
      other.run(`coming.push(${at} ^ 7)`);
      other.tick(2);
      moved = true;
    }
    assert.equal(a.run('board.join()'), b.run('board.map((v, i) => -board[i ^ 7] || 0).join()'), `after ${n} moves the two boards differ`);
  }
}
{
  // Spider: whatever is moved, the 104 cards stay 104, and a finished game is worth no more than the board takes
  const { run, tick, luck } = open('spider');
  for (const level of [0, 1, 2]) {
    run(`level = ${level}; newDeal(true)`);
    for (let i = 0; i < 250; i += 1) {
      const p = Math.floor(luck() * 10);
      run(luck() < 0.04 ? 'turnStock()' : luck() < 0.08 ? 'undo()' : `if (piles[${p}].length) send(${p}, ${Math.floor(luck() * 60)} % piles[${p}].length)`);
      if (i % 10 === 0) tick();
      assert.equal(run('new Set(piles.flat()).size'), 104);
    }
  }
}
{
  // Word Search: in every language and on every level each word of the list can be found
  for (const locale of LOCALES) {
    const { run } = open('word-search', { locale });
    for (const level of [0, 1, 2]) for (let turn = 0; turn < 8; turn += 1) {
      assert.ok(run(`level = ${level}; turns[level] = ${turn}; newPuzzle(); words.length`) >= 6, `${locale}: too few words`);
      assert.ok(run('words.slice().forEach((w) => choose(line(w.cells[0], w.cells[w.cells.length - 1]))); done'), `${locale}, level ${level}, board ${turn} cannot be finished`);
    }
  }
}
{
  // Nonogram: every picture follows from its numbers alone, line by line, without a guess
  const { run } = open('nonogram');
  const ways = (n, runs) => {
    if (!runs.length) return ['0'.repeat(n)];
    const [first, ...rest] = runs, need = rest.reduce((a, r) => a + r + 1, 0), all = [];
    for (let at = 0; at + first + need <= n; at += 1) for (const tail of ways(n - at - first - (rest.length ? 1 : 0), rest)) all.push('0'.repeat(at) + '1'.repeat(first) + (rest.length ? '0' : '') + tail);
    return all;
  };
  let pictures = 0;
  for (const level of [0, 1, 2]) for (let i = 0; i < run(`PICTURES[${level}].length`); i += 1) {
    const [N, clues, picture] = JSON.parse(run(`level = ${level}; turns[level] = ${i}; newPuzzle(); JSON.stringify([N, clues, picture])`));
    const known = Array(N * N).fill('?'), cell = (k, j) => (k < N ? k * N + j : j * N + k - N);
    const left = clues.map((c) => ways(N, c.filter(Boolean)));
    for (let moved = true; moved;) {
      moved = false;
      left.forEach((lines, k) => {
        left[k] = lines.filter((l) => [...l].every((v, j) => known[cell(k, j)] === '?' || known[cell(k, j)] === v));
        for (let j = 0; j < N; j += 1) if (known[cell(k, j)] === '?' && left[k].every((l) => l[j] === left[k][0][j])) { known[cell(k, j)] = left[k][0][j]; moved = true; }
      });
    }
    assert.equal(known.join(''), picture.join(''), `picture ${i} of level ${level} needs a guess`);
    pictures += 1;
  }
  console.log(`✔ Reversi, Spider and Word Search keep their rules; ${pictures} pictures follow from their numbers`);
}
{
  // Live games on two devices: each sees the other's shots and marks, and both end the match the same way
  const pair = (id, begin) => {
    const games = [0, 1].map((seat) => { const g = open(id, { seed: seat + 5 }); g.run(`against = 'friend'; names = ['A', 'B']; seat = ${seat}; coming = []; ${begin}(${seat ? -1 : 1})`); return g; });
    return games;
  };
  for (let match = 0; match < 6; match += 1) {
    const sea = pair('sea-battle', 'begin');
    for (let n = 0; n < 400 && sea.every((g) => g.run("mode === 'play' && !endFor")); n += 1) {
      const me = sea[sea[0].run('turn') > 0 ? 0 : 1], other = sea[sea[0].run('turn') > 0 ? 1 : 0];
      const at = Number(me.run('their.map((v, i) => i).filter((i) => !their[i])[Math.floor(Math.random() * their.filter((v) => !v).length)]'));
      me.run(`fire(${other.run(`JSON.stringify(suffer(${at}))`)})`);
      assert.equal(me.run('their.join()'), other.run('my.join()'), `after ${n} shots the two seas differ`);
    }
    assert.ok(sea.every((g) => g.run('endFor > 0')), 'the battle ends for one side only');
    const cross = pair('tic-tac-toe', 'begin');
    for (let n = 0; n < 60 && cross.every((g) => g.run("mode === 'play' && !endFor")); n += 1) {
      const first = cross[0].run('turn') === 1, me = cross[first ? 0 : 1], other = cross[first ? 1 : 0];
      const at = me.run('open(marks)[Math.floor(Math.random() * open(marks).length)]');
      me.run(`play(${at})`);
      other.run(`play(${at})`);
      const board = (g, k) => g.run(`marks.map((m) => [m.at, m.side * ${k}]).join()`);
      assert.equal(board(cross[0], 1), board(cross[1], -1), `after ${n} marks the two boards differ`);
      assert.ok(cross[0].run('marks.length') <= 6, 'more than three marks each');
    }
  }
}
{
  // FreeCell: the 52 cards stay 52
  const { run, tick, luck } = open('freecell');
  for (let deal = 0; deal < 4; deal += 1) {
    run('newDeal(true)');
    for (let i = 0; i < 200; i += 1) {
      const p = Math.floor(luck() * 12);
      run(luck() < 0.08 ? 'undo()' : `if (piles[${p}].length) send(${p}, ${Math.floor(luck() * 60)} % piles[${p}].length)`);
      if (i % 10 === 0) tick();
      assert.equal(run('new Set(piles.flat()).size'), 52);
    }
  }
}
{
  // Hedge Maze: every berry can be reached, and no way ends
  for (const [w, h] of [[390, 640], [960, 560]]) {
    const { run } = open('hedge-maze', { w, h });
    for (let i = 0; i < 80; i += 1) {
      run('newMaze()');
      assert.ok(run('open.every((v, i) => !v || WAYS.filter(([a, b]) => free(i % N + a, Math.floor(i / N) + b)).length > 1)'), 'a way ends');
      assert.ok(run('(() => { const seen = new Set([open.indexOf(true)]); for (const i of seen) for (const [a, b] of WAYS) if (free(i % N + a, Math.floor(i / N) + b)) seen.add(i + a + b * N); return seen.size === open.filter(Boolean).length; })()'), 'a part of the maze is shut');
    }
  }
}
{
  // Mini Golf: every hole can be done in par, and no ball ever leaves the grass
  const { run, luck } = open('mini-golf');
  const holes = run('HOLES.length');
  for (let nr = 0; nr < holes; nr += 1) {
    run(`state = 'play'; nr = ${nr}; tee()`);
    const par = run('course().par'), goal = JSON.parse(run('JSON.stringify(course().hole)'));
    let lies = [JSON.parse(run('JSON.stringify([ball.x, ball.y])'))], done = false;
    for (let stroke = 1; stroke <= par && !done; stroke += 1) {
      const next = [];
      for (const [x, y] of lies) for (let i = 0; i < 260 && !done; i += 1) {
        const [bx, by, sunk, off] = JSON.parse(run(`(() => { tee(); ball.x = ${x}; ball.y = ${y}; clock = ${luck() * 4}; angle = ${i % 4 ? luck() * 6.283 : Math.round(luck() * 8) * 0.7854}; hit(${0.1 + luck() * 0.9});
          let off = 0; for (let t = 0; t < 4000 && rolls() && !sunk; t += 1) { clock += 0.005; roll(0.005); if (!onGrass(ball.x, ball.y)) off += 1; } return JSON.stringify([ball.x, ball.y, sunk, off]); })()`));
        assert.equal(off, 0, `the ball leaves hole ${nr + 1}`);
        if (sunk) done = true;
        next.push([bx, by]);
      }
      // go on from a few places far apart, the nearest to the hole first
      const far = (b) => Math.hypot(b[0] - goal[0], b[1] - goal[1]);
      lies = next.sort((a, b) => far(a) - far(b)).filter((b, i, all) => !all.slice(0, i).some((c) => Math.hypot(b[0] - c[0], b[1] - c[1]) < 14)).slice(0, 24);
    }
    assert.ok(done, `nobody gets hole ${nr + 1} done in par`);
  }
}
{
  // Balloon Words: in every language each word can be spelled with the letters on the screen
  for (const locale of LOCALES) {
    const { run } = open('balloon-words', { locale });
    for (let i = 0; i < 60; i += 1) {
      run('newWord()');
      assert.ok(run('word.length > 1 && word.every((c) => keys[c])'), `${locale}: "${run('word.join("")')}" cannot be spelled`);
      run('word.forEach(press)');
      assert.equal(run('state'), 'won', `${locale}: "${run('word.join("")')}" was spelled and did not count`);
    }
  }
  console.log('✔ Sea Battle and Tic Tac Toe agree on two devices; mazes, golf holes and words can all be finished');
}
{
  // Five Dice: what a turn is worth, by the rules everybody knows
  const { run } = open('five-dice');
  for (const [row, dice, points] of [[0, [1, 1, 3, 4, 1], 3], [5, [6, 6, 2, 6, 6], 24], [6, [4, 4, 4, 1, 2], 15], [6, [4, 4, 3, 1, 2], 0], [7, [2, 2, 2, 2, 6], 14], [7, [2, 2, 2, 5, 6], 0], [8, [3, 3, 5, 5, 5], 25], [8, [3, 3, 5, 5, 6], 0], [8, [2, 2, 2, 2, 2], 25],
    [9, [1, 2, 3, 4, 6], 30], [9, [3, 4, 4, 5, 6], 30], [9, [1, 2, 4, 5, 6], 0], [10, [2, 3, 4, 5, 6], 40], [10, [1, 2, 3, 4, 6], 0], [11, [5, 5, 5, 5, 5], 50], [11, [5, 5, 5, 5, 1], 0], [12, [1, 3, 5, 6, 6], 21]]) {
    assert.equal(run(`worth(${row}, ${JSON.stringify(dice)})`), points, `row ${row} with ${dice}`);
  }
}
{
  // Ludo: four pieces each, never past home, nobody caught on a star, and a match that ends
  const { run, tick } = open('ludo');
  run('draw = () => {}');
  run('begin([0, 1, 2, 3], [0])');
  let turns = 0;
  for (; turns < 60000 && run("state === 'play'"); turns += 1) {
    run("if (human() && wait <= 0) { if (phase === 'roll') roll(); else if (phase === 'pick') go(choose()); }");
    tick(3);
    if (turns % 50 === 0) assert.ok(run('pieces.every((list) => list.length === 4 && list.every((p) => p >= -1 && p <= HOME))'), run('JSON.stringify(pieces)'));
  }
  assert.ok(run('pieces.some((list) => list.every((p) => p === HOME))'), 'the match never ends');
}
{
  // Block Fit deals nothing hopeless, Fruit Swap nothing ready made, and Traffic Run always leaves a lane that can be reached
  const fit = open('block-fit');
  for (let i = 0; i < 300; i += 1) assert.ok(fit.run('board = all.map(() => (Math.random() < 0.45 ? "#fff" : null)); deal(); hand.some(room)'));
  const swap = open('fruit-swap');
  for (let i = 0; i < 60; i += 1) assert.ok(swap.run('deal(); !lines().size && Boolean(chance())'));
  const road = open('traffic-run');
  road.run('begin(); speed = 40');
  let last = 1;
  for (let i = 0; i < 400; i += 1) {
    const [gap, sides] = JSON.parse(road.run('cars = []; traffic(); JSON.stringify([gap, cars.map((c) => c.side)])'));
    assert.ok(Math.abs(gap - last) <= 1 && sides.length > 0 && !sides.some((s) => Math.abs(s - ((gap + 0.5) * 2 / 4 - 1)) < 0.01), 'no way through the traffic');
    last = gap;
  }
  console.log('✔ Dice, Ludo, blocks, fruit and traffic keep their rules');
}
