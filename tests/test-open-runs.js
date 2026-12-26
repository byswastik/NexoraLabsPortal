/** A run cut off by a call or a closed tab goes on where it stood, in every game that takes a while. */
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { HeadlessSandbox, extractScriptsWithSources, stripHtmlComments } from '../scripts/headless-sandbox.js';

const GAMES = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'games', 'active');

/** Boots a game on what an earlier visit saved, and returns a function that runs code beside the game's own. */
function visit(id, saved = new Map()) {
  const dir = path.join(GAMES, id);
  const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8')
    .replace(/\}\)\(\);\s*<\/script>\s*<\/body>/, 'globalThis.__inside = (c) => eval(c);})();</script></body>');
  const sandbox = new HeadlessSandbox({ width: 1280, height: 720, html, baseDir: dir });
  for (const [k, v] of saved) sandbox.localStorageStore.set(k, v);
  const ctx = sandbox.createContext();
  ctx.location.search = '?seed=ZT92&nonce=abc&muted=0'; // as the page around a game opens it
  vm.runInContext('window.focus ??= () => {}; document.createElementNS ??= (n, t) => document.createElement(t);', ctx);
  for (const s of extractScriptsWithSources(stripHtmlComments(html), dir)) vm.runInContext(s.code, ctx, { filename: `${id}/${s.filename}`, timeout: 8000 });
  const run = (code) => (ctx.__inside ? ctx.__inside(code) : vm.runInContext(code, ctx, { timeout: 30000 }));
  return { ask: (code) => JSON.parse(run(`JSON.stringify((() => {${code}})() ?? null)`)), saved: sandbox.localStorageStore };
}

// Chess: twelve moves against the computer, an undo, a pawn that is about to become a queen
{
  const state = 'return [Array.from(board).join(), currentTurn, moveHistory.join(" "), score, castlingRights, enPassantSquare, undoStack.length, capturedByWhite.length, vsAI];';
  const first = visit('neon-chess');
  first.ask(`startGame('ai');
    let n = 7;
    for (let i = 0; i < 12; i++) { const legal = getLegalMovesForPosition(board, currentTurn, castlingRights, enPassantSquare); n = (n * 16807) % 2147483647; applyMove(legal[n % legal.length]); }
    undoMove();`);
  const was = first.ask(state);
  const next = visit('neon-chess', first.saved);
  assert.deepEqual(next.ask("return [document.getElementById('playBtn').textContent, document.getElementById('titleNewBtn').hidden]"), ['Continue', false]);
  next.ask('goOn();');
  assert.deepEqual(next.ask(state), was, 'the same board, score and undo');
  next.ask("startGame('ai'); for (let i = 0; i < 2; i++) applyMove(getLegalMovesForPosition(board, currentTurn, castlingRights, enPassantSquare)[0]);");
  assert.equal(next.ask('return openGame().moves.length'), 4, 'a new game takes the place of the old one');
  next.ask("endGame({ kind: 'draw', reason: 'stalemate' });");
  const last = visit('neon-chess', next.saved);
  assert.deepEqual(last.ask("return [openGame(), document.getElementById('playBtn').textContent]"), [null, 'Play'], 'a finished game is finished');
}

// Hex Phalanx: a wounded spearman with a gift, his spear in the field, on floor 3
{
  const state = 'return [floorNumber, score, turnCount, grid, [player.c, player.r, player.hp, player.maxHp, player.energy, player.leapCooldown], player.spearEquipped, player.thrownSpear, [...player.blessings], enemies.filter((e) => e.hp > 0).map((e) => [e.type, e.c, e.r, e.hp, e.maxHp, e.stunned]), telegraphs, runStartBest];';
  const first = visit('cyber-rogue');
  first.ask(`startGame(); floorNumber = 3; score = 870; generateFloor(3); player.blessings.add('cleave'); player.hp = 4; player.spearEquipped = false; player.thrownSpear = { c: 5, r: 2 }; enemies[0].hp = 1; enemies[0].stunned = true;
    enemies.forEach((e) => { e.actionIntent = null; }); executeTurn();`);
  const was = first.ask(state);
  assert.ok(was[4][2] > 0);
  const next = visit('cyber-rogue', first.saved);
  assert.deepEqual(next.ask("return [document.getElementById('btn-play').textContent, document.getElementById('btn-title-new').hidden]"), ['Continue', false]);
  next.ask('goOn();');
  assert.deepEqual(next.ask(state), was, 'the same floor, spearman and monsters');
  next.ask('completeFloor();');
  const after = visit('cyber-rogue', next.saved);
  after.ask('goOn();');
  assert.deepEqual(after.ask('return [floorNumber, score, gameState]'), [4, 1070, 'PLAY'], 'a cleared floor leads to the next one');
  after.ask("player.hp = 0; triggerGameOver('test');");
  assert.equal(visit('cyber-rogue', after.saved).ask('return openRun()'), null, 'a lost run is lost');
  const broken = new Map(first.saved);
  for (const [k, v] of broken) if (/run/.test(k)) broken.set(k, String(v).replace('"grid":[[', '"grid":[[[9,0],'));
  assert.equal(visit('cyber-rogue', broken).ask('goOn(); return [floorNumber, gameState]').join(), '1,PLAY', 'a damaged save starts a new run');
}

// Master Blocks: a marathon at level 4 with a held piece; the stages keep out of it
{
  const state = "return [grid, currentPiece.type, currentPiece.x, currentPiece.y, nextQueue, bag, holdPiece, canHold, score, lines, level, dropInterval, combo, backToBack, piecesUsed, runStartBest];";
  const first = visit('retro-blocks');
  first.ask("setPlayMode('marathon'); resetGame(); for (let i = 0; i < 9; i++) { movePiece(i % 2 ? 1 : -1); movePiece(i % 3 ? 1 : -1); hardDrop(); } score = 5230; lines = 31; level = 4; dropInterval = Math.max(70, Math.floor(1000 * Math.pow(0.85, 3))); holdCurrentPiece();");
  const was = first.ask(state);
  assert.equal(was[14], 9);
  const next = visit('retro-blocks', first.saved);
  const title = "return [document.getElementById('btn-play').textContent, document.getElementById('btn-title-new').hidden]";
  assert.deepEqual(next.ask(title), ['Continue', false]);
  next.ask("setPlayMode('stages')");
  assert.deepEqual(next.ask(title), ['Play', true], 'the stages have no open run');
  next.ask("setPlayMode('marathon'); beginFromTitle();");
  assert.deepEqual(next.ask(state), was, 'the same well and pieces');
  next.ask('triggerGameOver()');
  assert.equal(visit('retro-blocks', next.saved).ask('return openRun()'), null);
}

// Cipher Blocks: level 3, five moves left; then the same level just cleared
{
  const state = 'return [puzzleLevel, score, targetScore, movesRemaining, wordsFoundCount, bestWordFound, comboStreak, grid.map((row) => row.map((t) => [t.char, t.mult, t.frozen]))];';
  const first = visit('word-block');
  first.ask(`startNewGame(); puzzleLevel = 3; score = 410; targetScore = 560; movesRemaining = 6; wordsFoundCount = 7; bestWordFound = 'STONE';
    grid.forEach((row) => row.forEach((x, c) => { x.char = 'CATSCATS'[c % 8]; })); selectedPath = [0, 1, 2].map((c) => ({ r: 0, c })); submitSelectedWord();`);
  const was = first.ask(state);
  assert.equal(was[4], 8);
  const next = visit('word-block', first.saved);
  assert.deepEqual(next.ask("updateTitle(); return [document.getElementById('startGameBtn').textContent, document.getElementById('newGameBtn').hidden]"), ['Continue', false]);
  next.ask('goOn()');
  assert.deepEqual(next.ask(state), was, 'the same tiles, goal and moves');
  next.ask('score = targetScore; handlePuzzleLevelWon();');
  const after = visit('word-block', next.saved);
  assert.deepEqual(after.ask('goOn(); return [puzzleLevel, gameState, score > 560]'), [4, 'PLAYING', true]);
  after.ask('handlePuzzleGameOver()');
  assert.equal(visit('word-block', after.saved).ask('return openRun()'), null);
}

// Color Fluid Lab: four pours into level 9, one of them taken back
{
  const state = 'return [currentLevel, tubes, hiddenMasks, levelMoves, moveHistory.length, hasUsedExtraTube, score];';
  const first = visit('water-sort');
  first.ask(`maxUnlockedLevel = 9; store.set('max_level', 9); startLevel(9);
    for (let i = 0; i < 4; i++) { const [src, dst] = Object.values(solveTubes(tubes)[0]); const color = tubes[src].at(-1); let count = 0; while (count < tubes[src].length && tubes[src].at(-1 - count) === color && !hiddenMasks[src].at(-1 - count) && tubes[dst].length + count < TUBE_CAPACITY) count++; activePour = { src, dst, count, color }; finishPour(); }
    undoLastMove();`);
  const was = first.ask(state);
  assert.equal(was[3], 3);
  const next = visit('water-sort', first.saved);
  assert.equal(next.ask("updateTitleButton(); return document.getElementById('btn-start').textContent"), 'Continue level 9');
  next.ask('startLevel(9)');
  assert.deepEqual(next.ask(state), was, 'the same tubes and undo');
  next.ask('undoLastMove(); undoLastMove(); undoLastMove();');
  assert.deepEqual(next.ask('return [JSON.stringify(tubes) === JSON.stringify(initialTubes), openLevel(9)]'), [true, null], 'undone to the start, nothing is left open');
}

// Prism Logic: two mirrors on the bench of the first level that has them
{
  const state = 'return [currentLevelIdx, components.map((c) => [c.type, c.x, c.y, c.angle]), inventory, hintsUsed];';
  const first = visit('laser-path');
  const lvl = first.ask('return LEVELS.findIndex((l) => l.inventory.mirror >= 2)');
  first.ask(`startRun(${lvl}, false); placeComponentAt('mirror', null, 300, 200); placeComponentAt('mirror', null, 520, 340); components[0].x = 300; components[0].angle = 0.75; hintsUsed = 1; keepBench();`);
  const was = first.ask(state);
  assert.equal(was[1].length, 2);
  const next = visit('laser-path', first.saved);
  next.ask(`startRun(${lvl + 1}, false)`);
  assert.equal(next.ask('return components.length'), 0, 'another level starts empty');
  next.ask(`startRun(${lvl}, false)`);
  assert.deepEqual(next.ask(state), was, 'the same bench');
  next.ask('restartLevel()');
  assert.equal(next.ask('return components.length'), 0, 'a restart clears it');
}

// Play goes on at the level the player has reached; only a friend's link starts from level 1. The page
// puts a seed into every address, which once passed for such a link. (The press itself: controller-check.js)
for (const id of ['laser-path', 'water-sort']) {
  const game = visit(id);
  assert.equal(game.ask('return hasChallenge()'), false, `${id}: a seed in the address is no dare`);
  assert.equal(game.ask("NexoraSDK.challengeData = { seed: 'ABCD', targetScore: 900 }; return hasChallenge()"), true);
}

// Cipher Blocks deals new letters with every game, and two friends the same ones
{
  const game = visit('word-block');
  const deal = "startNewGame(); return grid.map((row) => row.map((x) => x.char).join('')).join('/');";
  assert.notEqual(game.ask(deal), game.ask(deal));
  game.ask("NexoraSDK.setSeed('ABCD'); NexoraSDK.challengeData = { seed: 'ABCD' };");
  assert.equal(game.ask(deal), game.ask(deal));
}

console.log('open runs: all good');
process.exit(0); // the games' own timers would keep it waiting
