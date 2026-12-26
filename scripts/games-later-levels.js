/**
 * Later levels review: the other review plays the first minute of every game, so this one jumps
 * straight to the places a player reaches after a while (stage four, a boss wave, room twenty,
 * the last tour match) and takes a picture there, on a computer and on a phone.
 *
 *   node scripts/games-later-levels.js                        (pictures in later-levels-results/)
 *   GAMES=neon-knight node scripts/games-later-levels.js      (only some games)
 *   NEXORA_AUDIT_INLINE=1 node scripts/games-later-levels.js  (also prints them into the log for CI)
 *
 * It needs no build: the games are served from their source files, and games wrapped in a function
 * get a small hook at the top of it (only in the copy this script serves) so a scene can set state.
 * It fails when a jump throws or a game reports an error there.
 */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(rootDir, 'later-levels-results');
const INLINE = process.env.NEXORA_AUDIT_INLINE === '1';
const ONLY = (process.env.GAMES || '').split(',').map((s) => s.trim()).filter(Boolean);
const PORT = Number(process.env.LATER_LEVELS_PORT || 8813);
export const ORIGIN = `http://127.0.0.1:${PORT}`;
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.glb': 'model/gltf-binary', '.css': 'text/css', '.json': 'application/json',
  '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2'
};
const log = (line) => process.stdout.write(`${line}\n`);

const wait = (ms) => `await new Promise((r) => setTimeout(r, ${ms}));`;
const range = (list, make) => list.map(make);

// Chess moves already made, as from-square and to-square, so the board is seen in the middle of a game
const played = (moves) => `clearTimeout(aiTimeoutId); for (const m of '${moves}'.split(' ')) { const sq = (t) => (8 - t[1]) * 8 + 'abcdefgh'.indexOf(t[0]); applyMove(getLegalMovesForPosition(board, currentTurn, castlingRights, enPassantSquare).find((x) => x.from === sq(m.slice(0, 2)) && x.to === sq(m.slice(2))), true); } updateHistoryHud(); updateScoreHud(); updateTurnHud();`;

// Somebody at the wheel, so a race is seen on the road and among its rivals
// Words for the library of Cipher Blocks
const shelf = (n) => `library = 'GARDEN RIVER LANTERN STORM APPLE VIOLET HARBOR MOON TIGER CANDLE BRAVE WINTER MAPLE THUNDER PEARL FOREST COMET SUGAR DRAGON ISLAND QUILT ROCKET LEMON SHADOW OCEAN MARBLE HONEY FALCON BREEZE TREASURE KITE PUZZLE SPARK MEADOW CRYSTAL FROST PLANET WHISPER CORAL TEAPOT MAGIC ORBIT COTTAGE SWAN GINGER ECHO MOUNTAIN VELVET RAIN SADDLE FLUTE NOBLE CACTUS DAWN BASKET PIRATE STAR WILLOW COOKIE ANCHOR JUNGLE TULIP CASTLE FOX SILVER ORCHARD BELL MIRROR PANDA CLOUD FEATHER TOAST ROBIN BUTTON GLACIER HAT PEPPER SUNRISE OTTER WAGON MELODY DESERT INK CIRCUS LILY NUTMEG PARADE SAIL EMBER POLAR TURTLE BLOSSOM TREE COMPASS HAZEL PICNIC RIDDLE SNOW ZEBRA CHERRY LAGOON OAK STARDUST MITTEN PRAIRIE GOLD KETTLE RAVEN SEASHELL'.split(' ').slice(0, ${n}); libraryHas = new Set(library);`;
// Two people at the wheel, each following the road
const STEER_TWO = `setInterval(() => {
  if (!crew || gameState !== 'PLAY') return;
  for (const p of crew) { const to = p.autoPilot(), o = crew[1 - p.seat]; let x = to.x + (p.seat ? 0.5 : -0.5), y = to.y; if (o.down) { x = (o.x - p.x) / 60; y = (o.y - p.y) / 60; } crewPads[p.seat].x = x; crewPads[p.seat].y = y; }
}, 16);`;
// A dive in full swing: a quarter of a minute goes by at once, with arms, a crowd and a boss about
const HORDE = `const horde = (sec, from, arms) => {
  const subs = crew || [player];
  for (const p of subs) p.maxHp = p.hp = 900;
  hint.on = false;
  player.survivalTime = from;
  for (const [k, n] of Object.entries(arms)) player.weapons[k].level = n;
  renderWeaponsTray();
  for (let t = 0; t < sec * 60; t++) {
    if (gameState === 'LEVELUP') { levelUpShownAt = -1e4; selectUpgrade(currentLevelChoices[0]); continue; }
    if (gameState !== 'PLAY') break;
    const a = t / 75, x = Math.cos(a), y = Math.sin(a);
    if (crew) for (const p of crew) { crewPads[p.seat].x = p.seat ? -y : x; crewPads[p.seat].y = p.seat ? x : y; }
    else { keys.KeyD = x > 0.35; keys.KeyA = x < -0.35; keys.KeyS = y > 0.35; keys.KeyW = y < -0.35; }
    hitStopTimer = 0; for (const p of subs) p.hp = 900;
    update(1 / 60);
  }
  for (const k in keys) keys[k] = false;
  for (const p of subs) p.hp = 760;
};`;
const SWING_TWO = `duel.count = 0.6; setInterval(() => {
  if (!duel || gameState !== 'PLAY' || duel.count > 0) return;
  for (const i of [0, 1]) atSeat(i, () => {
    if (downT > 0) return;
    let hold = isPressing;
    if (rope.attached) hold = !(player.x > rope.node.x + 40 && player.vy < (attachTime < 1.2 ? -230 + i * 60 : -150));
    else { const n = findBestNode(); hold = !isPressing && !!n && !grounded && n.x > player.x + 20 && (player.vy > -60 || player.y > VH * 0.5); }
    duelPress(i, hold);
  });
}, 16);`;
// two people in a rally, each at their own end
const RALLY_TWO = `setInterval(() => { if (gameState !== 'PLAYING') return; const near = ball.vz < 0, pl = near ? player1 : player2; pl.goalX = Math.max(-280, Math.min(280, ball.x + ball.vx * Math.abs(pl.z - ball.z) / Math.max(1, Math.abs(ball.vz)) + Math.sin(gameClock * 3) * 40)); }, 60);`;
const DRIVE_TWO = `setInterval(() => {
  if (!duel) return;
  for (const i of [0, 1]) {
    const c = i ? duel.other.car : car, to = duelInput(i), at = i ? duel.other.currentWaypointIdx : currentWaypointIdx;
    const p = TRACK_WAYPOINTS[(at + 3) % TRACK_WAYPOINTS.length], d0 = Math.atan2(p.y - c.y, p.x - c.x) - c.angle, d = Math.atan2(Math.sin(d0), Math.cos(d0));
    to.left = d < -0.06; to.right = d > 0.06; to.drift = Math.abs(d) > 0.5; to.nitro = i === 0 && raceClock > 1.5;
  }
}, 30);`;
const DRIVE = `hints.done = true; setInterval(() => {
  if (gameState !== 'PLAYING' || isPaused) return;
  const n = TRACK_WAYPOINTS.length; let j = TRACK_WAYPOINTS.indexOf(findNearestTrackWaypoint(car.x, car.y).wp);
  for (let far = 0; far < 150 + car.speed * 0.12; j++) { const a = TRACK_WAYPOINTS[j % n], b = TRACK_WAYPOINTS[(j + 1) % n]; far += Math.hypot(b.x - a.x, b.y - a.y); }
  const to = TRACK_WAYPOINTS[j % n]; let turn = Math.atan2(to.y - car.y, to.x - car.x) - car.angle; turn = Math.atan2(Math.sin(turn), Math.cos(turn));
  input.accel = true; input.left = turn < -0.06; input.right = turn > 0.06; input.nitro = Math.abs(turn) < 0.12;
}, 16);`;

// name, the code that gets there, milliseconds to let it run, keys to hold meanwhile (computer only)
export const SCENES = {
  'neon-drift-3d': [
    ['stage-1', 'window.startGame();', 2200],
    ...range([1, 2, 3, 4], (s) => [`stage-${s + 1}`, `window.startGame(); ${wait(500)} stagesCleared = ${s}; position = (${s} * STAGE_SEGMENTS + 260) * SEGMENT_LENGTH; speed = 280;`, 1400]),
    ['finish', `window.startGame(); ${wait(500)} stagesCleared = STAGES - 1; distanceTraveled = 48200; position = (NUM_SEGMENTS - 90) * SEGMENT_LENGTH; speed = 340;`, 6500],
    // the driver to beat on a stage, a little way ahead under the gold arrow
    ['rival', `window.startGame(); ${wait(500)} trafficCars.length = 0; stagesCleared = 2; position = (2 * STAGE_SEGMENTS + 90) * SEGMENT_LENGTH; speed = 240; setInterval(() => { if (!duelCar) return; duelCar.offset = duelCar.targetOffset = 0.5; duelCar.z = (position + 1900) % (NUM_SEGMENTS * SEGMENT_LENGTH); duelCar.speed = speed; }, 8);`, 2400],
    ['garage', `driftCredits = 640; window.openShop();`, 900],
    // A race against a friend's ghost, won by two seconds
    ['duel', `rivalGhostFrames = Array.from({ length: 301 }, (_, i) => ({ t: i / 10, zProgress: i * 1700, xOffset: 0, yawAngle: 0, driftFlag: false, end: i === 300 })); rivalIsFriend = true; ghostTrackKey = trackKey(); document.getElementById('btn-start').click(); setTimeout(() => { rivalIsFriend = true; raceElapsedSec = 28; position = 510000; triggerFinishLap(); }, 700);`, 2600],
    ['builder', `document.getElementById('track-builder-btn').click(); ${wait(500)} document.querySelectorAll('.tb-seq-pill')[3]?.click();`, 900],
    // a track from the builder with a steep drop and no finish piece: it still needs a gate and a road beyond it
    ...[['tunnel-mouth', 0, 596], ['tunnel', 0, 690], ['tunnel-end', 4, 779], ['bridge', 3, 1126]].map(([name, s, at]) => [name, `window.startGame(); ${wait(500)} stagesCleared = ${s}; trafficCars.length = 0; speed = 240; setInterval(() => { position = (${s} * STAGE_SEGMENTS + ${s % 2 ? 'STAGE_SEGMENTS - ' : ''}${at}) * SEGMENT_LENGTH; playerX = 0.1; }, 6);`, 1000]),
    ['own-track', `builderPieces = [1, 4, 7, 5, 8, 3]; window.raceCustomTrack(); ${wait(500)} position = 660 * SEGMENT_LENGTH; speed = 240;`, 1400],
    ['own-finish', `builderPieces = [1, 4, 7, 5, 8, 3]; window.raceCustomTrack(); ${wait(3400)} position = (NUM_SEGMENTS - RUN_OUT - 70) * SEGMENT_LENGTH; speed = 200;`, 900]
  ],
  'neon-knight': [
    ...range([1, 2, 3, 4], (k) => [`rampart-${k + 1}`, `rampartPick = ${k}; startQuest();`, 2600, ['ArrowRight']]),
    ...range([0, 2, 4], (k) => [`boss-${k + 1}`, `rampartPick = ${k}; startQuest(); wave = ${k * 5 + 5}; enemies = []; spawnWaveEnemies();`, 3600]),
    // the three foes of the later ramparts side by side, what two masters do, and the choice of a relic
    ['new-foes', `rampartOpen = 4; rampartPick = 3; startQuest(); enemies = []; for (const o of [{ type: 'hound', x: cw * 0.52, y: groundY - 52, width: 74, height: 52, vx: -190, hp: 45, maxHp: 45 }, { type: 'ram', x: cw * 0.66, y: groundY - 84, width: 138, height: 84, vx: -58, hp: 150, maxHp: 190 }, { type: 'mage', x: cw * 0.84, y: groundY - 168, baseY: groundY - 168, width: 50, height: 88, vx: 0, hp: 60, maxHp: 60, aimTimer: 0.2, shootCooldown: 0.2 }]) enemies.push({ id: ++entityId, staggerTimer: 0, vy: 0, ...o }); gameState = 'RELIC';`, 3400],
    ['thorns', `rampartOpen = 4; rampartPick = 2; startQuest(); wave = 15; enemies = []; spawnWaveEnemies(); activeBoss.x = cw * 0.62; activeBoss.slams = 1; bossTrick(activeBoss); hazards.forEach((h, i) => { h.t = i ? 1.5 : 0.7; }); gameState = 'RELIC';`, 3400],
    ['relics', `rampartPick = 0; startQuest(); wave = 2; enemies = []; openRelics();`, 1200]
  ],
  'draw-to-smash': [
    ...range([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39], (i) => [`level-${i + 1}`, `document.querySelector('.btn-play').click(); ${wait(600)} createLevel(${i});`, 1400]),
    ['cannon', `document.querySelector('.btn-play').click(); ${wait(600)} createLevel(29); { const st = LEVEL_DEFS[29].how(W, H)[0]; currentPath = st.map((p) => ({ x: p[0], y: p[1] })); currentStrokeLen = 140; inkRemaining -= 140; finalizeStroke(); }`, 1500],
    ['levels', `unlockedLevels = 34; openLevelSelect();`, 900],
    // A friend's level solved with less ink than they used
    ['duel', `document.querySelector('.btn-play').click(); ${wait(600)} loadCustomPuzzle({ name: "A friend's puzzle", budget: 1300, toBeat: 72, items: [{ type: 'egg', nx: 0.4, ny: 1 }, { type: 'wood', nx: 0.4, ny: 0.5, nw: 0.2, nh: 0.04, angle: 0 }] }, false); setTimeout(() => { inkRemaining = maxInkBudget * 0.8; handleVictory(); }, 500);`, 3200],
    ['hint', `document.querySelector('.btn-play').click(); ${wait(600)} createLevel(3); hint.misses = 2; showHint();`, 2600],
    // the level builder with its sample on the table and a slanted plank picked, then that level being played
    ['builder', `document.getElementById('btn-open-builder').click(); pbReplace(PB_SAMPLE); pbPicked = 2; pbRotate();`, 900],
    ['own-level', `document.getElementById('btn-open-builder').click(); pbReplace(PB_SAMPLE); document.getElementById('pb-test-btn').click();`, 1500],
    // fans, a balloon, a spring and a rock on the builder's table, then the same level in play
    ...[['builder-parts', `pbPicked = 4; renderPuzzleBuilderCanvas(); syncPuzzleBuilder();`], ['own-machine', `document.getElementById('pb-test-btn').click();`]].map(([name, then]) => [name, `document.getElementById('btn-open-builder').click(); pbReplace([{ type: 'fan', nx: 0.05, ny: 0.3 }, { type: 'balloon', nx: 0.62, ny: 0.34 }, { type: 'spring', nx: 0.28, ny: 0.97, nw: 0.17 }, { type: 'rock', nx: 0.85, ny: 0.95 }, { type: 'fan', nx: 0.45, ny: 0.93, angle: -Math.PI / 2 }, { type: 'stone', nx: 0.62, ny: 0.95, nw: 0.055, nh: 0.12 }].map((it) => ({ nw: 0.06, nh: 0.1, angle: 0, ...it }))); ${then}`, 1300]),
    ['hint-button', `document.querySelector('.btn-play').click(); ${wait(600)} createLevel(6); countMiss(); countMiss();`, 1400],
    // the long chain, started by its own hint: wind, balloon, boulder, button, gate, barrel
    // a belt that feeds a cannon, built by a player: on the table, then played
    ...[['builder-cannon', `pbPicked = 1; renderPuzzleBuilderCanvas(); syncPuzzleBuilder();`], ['own-cannon', `document.getElementById('pb-test-btn').click(); ${wait(900)} { const a = customArea(), x = a.x + a.w * 0.12, y = a.y + a.h * 0.12; currentPath = [[x - 14, y - 14], [x + 14, y - 14], [x + 14, y + 14], [x - 14, y + 14], [x - 14, y - 14]].map((p) => ({ x: p[0], y: p[1] })); currentStrokeLen = 112; inkRemaining -= 112; finalizeStroke(); }`]].map(([name, then]) => [name, `document.getElementById('btn-open-builder').click(); pbReplace([{ type: 'belt', nx: 0.17, ny: 0.34, nw: 0.24, angle: 0 }, { type: 'cannon', nx: 0.43, ny: 0.66, angle: -Math.PI / 4 }, { type: 'stone', nx: 0.86, ny: 0.89, nw: 0.055, nh: 0.22 }, { type: 'glass', nx: 0.76, ny: 0.89, nw: 0.055, nh: 0.22 }, { type: 'egg', nx: 0.86, ny: 0.74 }, { type: 'egg', nx: 0.94, ny: 0.957 }, { type: 'belt', nx: 0.62, ny: 0.5, nw: 0.15, angle: Math.PI }]); ${wait(200)} ${then}`, 1700]),
    ['machine', `document.querySelector('.btn-play').click(); ${wait(600)} createLevel(23); ${wait(700)} for (const s of LEVEL_DEFS[23].how(W, H)) { currentPath = s.map(([x, y]) => ({ x, y })); currentStrokeLen = 160; finalizeStroke(); }`, 1500],
    // the built-in solution of the blast level, drawn for real: both eggs should be gone
    ['solved', `document.querySelector('.btn-play').click(); ${wait(600)} createLevel(8); ${wait(700)} for (const s of LEVEL_DEFS[8].how(W, H)) { currentPath = s.map(([x, y]) => ({ x, y })); currentStrokeLen = 160; finalizeStroke(); }`, 3200]
  ],
  'pixel-gridiron': range([1, 3, 5], (w) => [`week-${w + 1}`, `startGame(); seasonWeek = ${w}; restartGame(); ballYardline = 62; setupPlay();`, 1600, ['Space']]).concat([['season-card', `seasonWeek = 3; refreshSeason();`, 700], ['coach', `startGame(); ${wait(400)} perks = ['feet']; perkDue = true; seasonWeek = 2; restartGame();`, 900], ['run-play', `startGame(); selectPlay('run');`, 900], ['running', `startGame(); selectPlay('run'); snapBall();`, 700], ['extra-point', `startGame(); score = 6; totalTouchdowns = 1; tryForPoint();`, 800], ['drill', `gameMode = 'drill'; startGame(); totalTouchdowns = 2; drillT = 9; setupPlay();`, 900], ['drill-end', `gameMode = 'drill'; startGame(); score = 35; totalTouchdowns = 5; totalPassYards = 320; endDrill();`, 2600], ['champion', `startGame(); seasonWeek = SEASON.length - 1; restartGame(); ${wait(500)} score = foe().target + 7; totalTouchdowns = 6; totalPassYards = 412; endGame();`, 3600]]),
  'neon-chess': [
    ['puzzle', `startGame('puzzle'); ${wait(300)} loadChessPuzzle(4);`, 1200],
    // a mate in two after its first move and Black's answer, and one where two misses brought the hint
    ['mate-in-two', `startGame('puzzle'); ${wait(300)} loadChessPuzzle(150); ${wait(500)} { const z = CHESS_PUZZLES[150]; executePlayerMove(getLegalMovesForPosition(board, WHITE, castlingRights, null).find((m) => m.from === z.from && m.to === z.to)); }`, 2400],
    ['puzzle-help', `startGame('puzzle'); ${wait(300)} loadChessPuzzle(160); puzzleMisses = 2; helpWithPuzzle();`, 1200],
    ['rush', `startGame('rush');`, 1400],
    ['rush-menu', `startGame('rush'); ${wait(500)} openMenu(false);`, 900],
    ['promotion', `startGame('2p'); ${wait(700)} board = new Array(64).fill(0); board[60] = WHITE | KING; board[4] = BLACK | KING; board[8] = WHITE | PAWN; castlingRights = { white: { k: false, q: false }, black: { k: false, q: false } }; onSquareInteracted(8); ${wait(250)} onSquareInteracted(0);`, 900],
    ['masters', `store.set('neon_chess_beaten', { pip: 3, momo: 2, gus: 1 }); openMasters();`, 900],
    ['against-kiko', `sitDownWith('kiko');`, 1300],
    ['kiko-attacks', `sitDownWith('kiko'); ${played('e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 c2c3 g8f6 d2d4 e5d4 c3d4 c5b4 b1c3 f6e4 e1g1 b4c3 d4d5 c3f6 f1e1 c6e7 e1e4 d7d6')}`, 1600],
    ['beaten', `sitDownWith('gus'); ${wait(500)} undosUsed = 1; endGame({ kind: 'mate', loser: BLACK });`, 4200],
    ['marble', `startGame('ai'); ${wait(500)} openMenu(false); document.querySelector('[data-board="marble"]').click(); closeMenu(); ${played('d2d4 d7d5 c2c4 e7e6 b1c3 g8f6 c1g5 f8e7 e2e3 e8g8 g1f3 h7h6 g5h4 b7b6 c4d5 f6d5 h4e7 d8e7 c3d5 e6d5 a1c1 c8e6')}`, 1600],
    ['menu', `startGame('ai'); ${wait(500)} openMenu(false);`, 900],
    ['mate', `startGame('2p'); ${wait(700)} for (const [a, b] of [[53, 45], [12, 28], [54, 38], [3, 39]]) { onSquareInteracted(a); ${wait(250)} onSquareInteracted(b); ${wait(900)} }`, 3200]
  ],
  'retro-blocks': [
    ...[['battle', ''], ['battle-end', "setTimeout(() => { duel.lost = 1; finishDuel(); }, 2600);"]].map(([name, then]) => [name, `inputMode = matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys'; duelMode = true; startDuel(); duel.wait = 0.01; duel.time = 9; setInterval(() => {
      if (!duel || gameState !== 'PLAYING') return;
      for (const i of [0, 1]) atSeat(i, () => { if (!currentPiece || clearAnim) return; const b = planDemoMove(); if (!b) return; for (let k = 0; k < 4 && currentPiece.rotation !== b.rot; k++) rotatePiece(1); for (let k = 0; k < 12 && currentPiece.x !== b.x; k++) movePiece(Math.sign(b.x - currentPiece.x)); hardDrop(); });
    }, 260); setTimeout(() => { if (duel) duel.pending[1] = 3; }, 2000); ${then}`, 5200]),
    // the city: as a newcomer finds it, after some evenings, and with a floor on the hook
    ['city', `cityFloors = cityShown = 214; openCity();`, 1200],
    ['city-new', `openCity();`, 1000],
    ['title-city', `cityFloors = cityShown = 64; cityCam = null;`, 1000],
    ['level-1', `cityFloors = cityShown = 62; resetGame(); cityCam = null; for (let r = TOTAL_ROWS - 6; r < TOTAL_ROWS; r++) for (let c = 0; c < COLS; c++) grid[r][c] = c === (r * 3) % COLS ? 0 : 1 + ((r * 7 + c * 3) % 7); cityFloors += 9;`, 1300],
    ['end', `cityFloors = cityShown = 118; resetGame(); cityFloors = cityShown = 137; lines = 31; level = 4; score = 18240; triggerGameOver();`, 3600],
    ['level-9', `cityFloors = cityShown = 118; resetGame(); level = 9; lines = 84; score = 48210; for (let r = TOTAL_ROWS - 11; r < TOTAL_ROWS; r++) for (let c = 0; c < COLS; c++) grid[r][c] = (c === (r * 3) % COLS || (r < TOTAL_ROWS - 7 && c > 2 && c < 7)) ? 0 : 1 + ((r * 7 + c * 3) % 7);`, 1500],
    ...range([5, 11, 14], (n) => [`level-${n}`, `cityFloors = cityShown = ${n * 17}; cityCam = null; resetGame(); level = ${n}; for (let r = TOTAL_ROWS - 5; r < TOTAL_ROWS; r++) for (let c = 0; c < COLS; c++) grid[r][c] = c === (r * 3) % COLS ? 0 : 1 + ((r * 7 + c * 3) % 7);`, 1500]),
    ['stage', `setPlayMode('stages'); resetGame();`, 1600],
    ['stages-title', `stageOpen = 35; stageIdx = 18; stageStars = [3, 3, 2, 3, 1, 2, 3, 3, 2, 1, 1, 2, 3, 2, 3, 1, 2, 2]; setPlayMode('stages'); turnChapter(0); chapterShown = 1; refreshStageUi();`, 900],
    ...range([19, 26, 31], (n) => [`stage-${n}`, `setPlayMode('stages'); stageOpen = 35; stageIdx = ${n - 1}; resetGame(); piecesUsed = ${n === 26 ? 4 : 0};`, 2600]),
    ['forty', `setPlayMode('sprint'); resetGame(); lines = 23; runTime = 71; for (let r = TOTAL_ROWS - 6; r < TOTAL_ROWS; r++) for (let c = 0; c < COLS; c++) grid[r][c] = c === (r * 3) % COLS ? 0 : 1 + ((r * 7 + c * 3) % 7);`, 1500],
    ['forty-done', `setPlayMode('sprint'); resetGame(); lines = 40; runTime = 97.4; piecesUsed = 104; winStage();`, 3400]
  ],
  'laser-path': [
    // with the stars of all the puzzles solved before
    ...range([5, 11, 17, 23], (i) => [`level-${i + 1}`, `for (let k = 0; k < ${i}; k++) levelStars[k] = 3; startRun(${i}, false);`, 1300]),
    ...range([25, 30, 35, 38, 44, 47], (i) => [`level-${i + 1}`, `for (let k = 0; k < ${i}; k++) levelStars[k] = 2; startRun(${i}, false);`, 1300]),
    // an owl in the light, and the last bench solved piece by piece
    ['owl-awake', `startRun(24, false); toggleLaser();`, 1600],
    ['last-bench', `for (let k = 0; k < 47; k++) levelStars[k] = 3; startRun(47, false); for (const p of levelSolution) { const w = solutionPiece(p); if (w.fixed) components.find((c) => c.fixed === w.fixed).angle = w.angle; else components.push({ ...w, angle: w.angle || 0, dispAngle: w.angle || 0, pop: 1, lift: 0, size: 56, portalId: 1 }); } toggleLaser();`, 2600],
    // the puzzle maker with a lamp picked, and a player's puzzle on its bench
    ['builder', `startMaking('0,90,110,0,1;0,90,490,0,2;1,500,300,0,3;2,330,300,900,2;3,760,110,1620,0;3,760,490,180,0'); selectedComponent = components[0]; showActionMenu(selectedComponent);`, 1500],
    ['made', `playMade({ plan: '0,90,323,0,0;1,484,91,0,0;1,764,459,0,2;1,834,89,0,1;2,411,125,900,2;2,593,362,0,1;2,598,221,0,1;2,766,142,900,2;2,857,371,0,2;3,473,261,2198,0;3,791,323,2302,0;4,246,323,0,0', by: 'Ana', who: 'Ben', best: 3 }); toggleLaser();`, 1500],
    ['endless', `startRun(0, true);`, 1300],
    ['levels', `document.getElementById('levelsBtn').click();`, 900]
  ],
  'cyber-rogue': [
    ...range([3, 6, 10], (n) => [`floor-${n}`, `window.startGame(); floorNumber = ${n}; score = ${n * 640}; generateFloor(${n}); updateHUD();`, 1800]),
    // the deeper floors: guards, a bomb thrower, a healer and a boar at once, then the Cyclops and the Gorgon
    ['floor-17', `window.startGame(); floorNumber = 17; player.maxHp = player.hp = 7; generateFloor(17); enemies = [['guard', 5, 3], ['guard', 6, 5], ['bomber', 6, 2], ['healer', 7, 4], ['boar', 4, 1]].map(([k, c, r]) => { grid[r][c].type = 0; return createEnemy(k, c, r, 17); }); enemies[1].open = 3; enemies[0].hp = 2; telegraphs = []; updateTelegraphs(); updateHUD();`, 1800],
    ...range([20, 30], (n) => [`floor-${n}`, `window.startGame(); floorNumber = ${n}; score = 21000; player.maxHp = player.hp = 8; generateFloor(${n}); player.c = 4; grid[player.r][4].type = 0; telegraphs = []; updateTelegraphs(); updateHUD();`, 4600]),
    ['spikes', `window.startGame(); floorNumber = 5; score = 1900; generateFloor(5); turnCount = 2; updateTelegraphs(); updateHUD();`, 1500],
    ['ice', `window.startGame(); floorNumber = 8; score = 4100; generateFloor(8); player.c = 3; grid[player.r][3].type = 0; enemies = enemies.filter((e) => e.c > 6); for (const [c, r] of [[4, player.r], [5, player.r], [6, player.r], [4, player.r - 1], [4, player.r + 1]]) grid[r][c].type = 6; hintsSeen.move = true; targetsDirty = true; updateTelegraphs(); updateHUD();`, 4600],
    ['shrine', `window.startGame(); ${wait(500)} openAltar();`, 1000],
    ['cleared', `window.startGame(); ${wait(500)} score = 1840; completeFloor();`, 3400]
  ],
  'glitch-dungeon': [
    // the room maker with a lift picked, and a player's room
    ['builder', `openMaker(); parts = rowsOf('0,28,5,2;1,3,17,4;1,4,13,3;1,9,13,3;1,25,6,6;2,21,8,3;3,9,15,3;5,14,10,6;7,14,18,16;11,9,12,2;15,20,17,4;19,4,0,1'); picked = 10; rebuild();`, 1200],
    ['made', `playRoom({ plan: '0,3,8,2;1,2,9,5;1,8,11,5;1,13,17,5;1,14,13,5;1,20,15,5;13,25,18,2;14,23,14,2;14,28,18,2;19,3,0,1', by: 'Ana', who: 'Marco', best: 705, out: true, run: unpackRun('1.5fu.1.oCgV1B7UEGIQLVEDIAFAHJINAMBKCIAGBKCNAHRAFAGJQdJKQCDQAIAIBICIALBHCAAnBBGCKAIBICIAIBIzZ6D0Z_DCKAJBJCAAABACAAABACAAJBdCKAGBKCIAIBICIADBNCAAJBdCKAYBOCJddGBRIDGBKAIMIkBIAKvB3BABCIBGAKCIBIAICKBXMAMAAAAAAAAAFJPdBKAGCKBIAICIBIADCNBA') });`, 1300],
    ...range([4, 7, 12, 16, 20, 24, 25, 27, 29, 30, 32, 33], (n) => [`room-${n + 1}`, `startGame(); ${wait(300)} currentRoom = ${n}; loadRoom(${n});`, 1500, ['ArrowRight']]), ['stuck', `startGame(); ${wait(300)} currentRoom = 12; loadRoom(12); roomDeaths = 8; showSkip();`, 1500]],
  'grid-overload': [
    ['two-players-title', ``, 1200],
    // two subs in one dive: the start, a rescue, whose turn it is to pick, and the end
    ['two-players', `document.getElementById('duoBtn').click(); ${STEER_TWO}`, 3600],
    ['two-players-rescue', `depthOpen = 4; depthPick = 1; document.getElementById('duoBtn').click(); while (gameState === 'LEVELUP') selectUpgrade(currentLevelChoices[0]); player.weapons.orbital.level = 3; player.weapons.pilot.level = 4; player.survivalTime = 58; ${STEER_TWO} ${wait(1800)} crew[1].hp = 1; crew[1].invulnTimer = 0; crew[1].x = player.x + 70; hurtSub(20, crew[1]);`, 1300],
    ['two-players-pick', `document.getElementById('duoBtn').click(); ${wait(500)} player.xp = 60; checkLevelUp();`, 1300],
    ['two-players-end', `document.getElementById('duoBtn').click(); ${wait(500)} player.survivalTime = 143; player.level = 9; runKills = 412; crewSaves = 3; sinkSub(crew[0]); crew[1].hp = 1; crew[1].invulnTimer = 0; hurtSub(20, crew[1]);`, 2600],
    ['levelup', `startGame(); while (gameState === 'LEVELUP') selectUpgrade(currentLevelChoices[0]); ${wait(600)} player.level = 7; player.weapons.wand.level = 5; player.passives.magnet = 1; player.weapons.lightning.level = 2; showLevelUpScreen();`, 1200],
    ...range([1, 2, 3, 4], (d) => [`dive-${d + 1}`, `depthOpen = 4; depthPick = ${d}; startGame(); while (gameState === 'LEVELUP') selectUpgrade(currentLevelChoices[0]); player.maxHp = player.hp = 900;`, 4200, ['ArrowRight']]),
    ...[[1, 16, 52, '{ wand: 3, orbital: 2 }'], [2, 16, 70, '{ wand: 3, boomerang: 3 }'], [3, 14, 80, '{ wand: 3, lightning: 2, mine: 2 }'], [4, 14, 80, '{ wand: 3, pilot: 4, orbital: 2 }']].map(([d, sec, from, arms]) => [`horde-${d + 1}`, `${HORDE} depthOpen = 4; depthPick = ${d}; startGame(); while (gameState === 'LEVELUP') selectUpgrade(currentLevelChoices[0]); horde(${sec}, ${from}, ${arms});`, 250]),
    ['two-players-horde', `${HORDE} depthOpen = 4; depthPick = 0; document.getElementById('duoBtn').click(); ${wait(300)} while (gameState === 'LEVELUP') selectUpgrade(currentLevelChoices[0]); horde(18, 40, { wand: 3, orbital: 2, pilot: 2 });`, 250],
    // the four that come with the depth, with dolphins, charges and a swelling pufferfish
    ['deep-foes', `depthOpen = 4; depthPick = 4; startGame(); while (gameState === 'LEVELUP') selectUpgrade(currentLevelChoices[0]); player.maxHp = player.hp = 900; Object.assign(player.weapons.pilot, { level: 5, evolved: true }); player.weapons.mine.level = 4; renderWeaponsTray(); ${wait(1200)} ['needle', 'puffer', 'squid', 'mother'].forEach((k, i) => { for (const y of [-170, 170]) takeEnemy().init(k, player.x - 260 + i * 170, player.y + y, 60); }); setBlast(player.x + 230, player.y - 40, 92, 1, 1.3, true, false);`, 900],
    ['closing-in', `depthOpen = 4; depthPick = 1; startGame(); while (gameState === 'LEVELUP') selectUpgrade(currentLevelChoices[0]); player.maxHp = player.hp = 900; ${wait(900)} rushTurn = 1; rush();`, 2300],
    // each sea's own boss, brought near just as it shows what it is about to do
    ...range([1, 2, 3, 4], (d) => [`boss-${d + 1}`, `depthOpen = 4; depthPick = ${d}; startGame(); while (gameState === 'LEVELUP') selectUpgrade(currentLevelChoices[0]); player.maxHp = player.hp = 900; ${wait(700)} spawnMiniBossEvent(30); const big = enemyPool.find((e) => e.active && e.type === 'leviathan'); big.x = player.x + 210; big.y = player.y - 90; big.mt = 0.5;`, 850]),
    ['boss', `depthOpen = 4; depthPick = 0; startGame(); player.maxHp = player.hp = 900; player.survivalTime = 95; ${wait(900)} spawnMiniBossEvent(95);`, 3600]
  ],
  'synthwave-tennis': range([1, 3, 5], (k) => [`tour-${k + 1}`, `setMode('tour'); tourStep = ${k}; startMatch();`, 2600]).concat([['targets', `setMode('drill'); startMatch(); drill.t = 34; drill.score = 3200; drill.streak = 3; drill.rings.length = 0; newRing('gold'); newRing('big'); newRing('small');`, 1500], ['targets-done', `setMode('drill'); startMatch(); Object.assign(drill, { score: 9400, hits: 17, balls: 23, top: 6, t: 0.2 });`, 2800], ['net-rusher', `setMode('tour'); tourStep = 2; startMatch(); hint.moveOn = false; rallyCount = 5; serveBall(false);`, 1500], ['champion', `setMode('tour'); tourStep = TOUR.length - 1; startMatch(); ${wait(900)} p1Score = 7; p2Score = 5; triggerMatchOver(true);`, 3800], ['two-players', `inputMode = matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys'; setMode('2p'); startMatch(); ${RALLY_TWO}`, 5200], ['two-players-end', `setMode('2p'); startMatch(); ${RALLY_TWO} ${wait(1500)} p1Score = 5; p2Score = 7; triggerMatchOver(false);`, 3600]]),
  'cyber-drifter-2099': range(['alpine', 'harbor', 'vineyard', 'salt', 'docks'], (id) => [id, `selectCircuit('${id}'); startGame({ countdown: true }); ${DRIVE}`, 6200, ['ArrowUp']]).concat(range(['canyon2', 'alpine2', 'harbor2', 'vineyard2', 'salt2', 'docks2'], (id) => [id, `store.set('cyber_drifter_car', 1); CUP_ORDER.slice(0, 11).forEach((q) => store.set(placeKey(q), 2)); carPick = 1; selectCircuit('${id}'); startGame({ countdown: false }); ${DRIVE} gust.t = 2.6;`, 3600, ['ArrowUp']])).concat([['storm-title', `CUP_ORDER.slice(0, 11).forEach((q) => store.set(placeKey(q), 2)); selectCircuit('harbor2'); refreshCup();`, 1500], ['finish', `selectCircuit('alpine'); startGame({ countdown: false }); ${wait(900)} lapTimes = [21.4, 20.9, 20.2]; driftScore = 1840; playerPosRank = 1; finishRace();`, 4200], ['two-players', `inputMode = matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys'; startGame({ countdown: false, duel: true }); ${DRIVE_TWO}`, 5200], ['two-players-title', `goToTitle();`, 900], ['two-players-end', `startGame({ countdown: false, duel: true }); ${DRIVE_TWO} setTimeout(() => { lapTimes = [21.4, 20.9, 20.2]; finishDuel(0); }, 2500);`, 5600]]),
  'quantum-pinball': [...[[0, 'midnight', 'SPIN.v = 30;'], [4, 'carnival', 'DUCK.up[1] = false;'], [8, 'jungle', 'TEMPLE.gems = 2;'], [12, 'royal', 'CASTLE.hits = 2;']].map(([m, name, part]) => [`table-${name}`, `missionIdx = ${m}; startGame(); ${part}`, 1800]), ['castle-open', `missionIdx = 13; startGame(); ${wait(3000)} CASTLE.hits = 3;`, 900], ['table-choice', `missionIdx = 9; refreshMenus(); chooseTable(1);`, 900], ['multiball', `startGame(); ${wait(3800)} score = 184300; spawnMultiball();`, 900]],
  'stickman-rope': [['two-players-title', ``, 1200], ['two-players', `document.getElementById('btn-duo').click(); ${SWING_TWO}`, 9000], ['two-players-late', `document.getElementById('btn-duo').click(); ${SWING_TWO} duel.count = 0.01; streamWorldAhead(12000); streamWorldAhead(15000); for (const i of [0, 1]) atSeat(i, () => { player.x = 9300 - i * 900; score = player.x / 10; stage = 4; backOnWire(); aimCamera(1); });`, 5200], ['two-players-end', `document.getElementById('btn-duo').click(); duel.count = 0.01; ${wait(400)} for (let k = 1; k < 5; k++) streamWorldAhead(k * 4000); atSeat(1, () => { player.x = 14800; player.y = 520; player.vx = 520; player.vy = 0; score = 1480; stage = 6; aimCamera(1); });`, 4200], ['outfits', `document.getElementById('btn-wardrobe').click();`, 900], ...range([2, 4, 6, 8], (n) => [`stage-${n}`, `startRun(); ${wait(300)} stage = ${n}; const at = player.x; for (let x = at; x < ${(n - 1) * 2500 + 700}; x += 1200) streamWorldAhead(x + 3500); player.x = ${(n - 1) * 2500 + 700}; player.y = 260; player.vx = 420; player.vy = -160;`, 420])].concat([
    // the one big thing of each land, caught in use
    ...[['wheel', 2, `const w = wheels[0]; player.x = w.x - 60; player.y = 460;`, 34], ['parrot', 4, `const b = nodes.find((n) => n.bird); player.x = b.x - 60; player.y = 460;`, 66], ['ice-slide', 6, `player.x = slides[0].x + 60; player.y = 380;`, 46]].map(([name, st, at, n]) => [name, `startRun(); ${wait(300)} stage = ${st}; nodes = []; wheels = []; slides = []; trampolines = []; updrafts = []; saws = []; boostRings = []; streamExtX = ${st * 2500 - 2100}; addPiece(${st}); ${at} player.vx = 200; player.vy = -40; camX = player.x - 300; stepLand(2); stepLand(2); autoTetherAvailable = false; ${name === 'ice-slide' ? '' : 'attachGrapple(); isPressing = true;'} for (let i = 0; i < ${n}; i++) updateGame(1 / 60); isPaused = true; drawGame();`, 200]),
    ['lava', `startRun(); ${wait(300)} stage = 8; nodes = []; trampolines = []; updrafts = []; saws = []; boostRings = []; streamExtX = 17600; nextPieceX = 1e9; streamWorldAhead(18700); saws = []; trampolines = []; updrafts = []; lavaJets = [{ x: nodes[1].x + 95, t: 2.6, top: VH * 0.5, w: 26 }, { x: nodes[2].x + 95, t: 1.7, top: VH * 0.5, w: 26 }]; player.x = nodes[0].x + 40; player.y = 300; camX = player.x - 300; stepLand(2); stepLand(2); attachGrapple(); isPressing = true; for (let i = 0; i < 6; i++) updateGame(1 / 60); isPaused = true; drawGame();`, 200]
  ]),
  'water-sort': [['levels', `maxUnlockedLevel = 23; openLevelSelect();`, 900], ...range([14, 17, 69, 111, 120], (n) => [`level-${n}`, `for (let k = 0; k < ${n - 1}; k++) levelStars[k] = 1 + (k * 7) % 3; startLevel(${n}); setBodyState(false); document.querySelectorAll('.title-screen, #startScreen').forEach((e) => e.classList.remove('active'));`, 1700])],
  'word-block': [
    // the library: a shelf with a few books beside the board, and all of them on the full wall
    ['books', `${shelf(34)} startNewGame();`, 1800],
    ['library', `${shelf(110)} enterTitle(); openLibrary(); libPick = shelveBooks(shelfPlan()).spots.filter((b) => b.page === libPage)[4];`, 1300],
    ['title-books', `${shelf(34)} enterTitle();`, 1300],
    ['level-8', `startNewGame(); ${wait(500)} score = 5200; puzzleLevel = 7; gameState = 'LEVEL_CLEAR'; nextLevel();`, 1800],
    // the four jobs, one of them with a burning letter and a joker on the board, and a job not finished
    ...[['ice', 3], ['stars', 5], ['stones', 7], ['long-words', 9]].map(([name, n]) => [name, `startNewGame(); ${wait(500)} score = 1400; puzzleLevel = ${n - 1}; gameState = 'LEVEL_CLEAR'; nextLevel(); ${name === 'long-words' ? "grid[2][2].fuse = 2; grid[2][2].mult = null; grid[4][4].fuse = 5; grid[4][4].mult = null; grid[3][1].joker = true; grid[3][1].char = '*'; grid[3][1].mult = null;" : ''}`, 1500]),
    // the hidden word: some letters tested, found, and the card for hiding one
    ['word-day', `startSecret({ word: 'TREASURE', clues: ['GOLD', 'MAP'], seed: 4, day: 20813 }); ${wait(1500)} for (const k of [0, 1, 4]) tileAt(secret.path[k]).mark = 1; for (let i = 1; i < 36; i += 7) if (!secret.path.includes(i)) tileAt(i).mark = 2; secret.tried = ['TEAR', 'SET', 'RAIN']; giveHint();`, 700],
    ['word-found', `startSecret({ word: 'TREASURE', clues: ['GOLD', 'MAP'], seed: 4, by: 'Mira', best: 6 }); ${wait(1500)} secret.tried = ['TEAR', 'SET', 'RAIN']; selectedPath = secret.path.map((i) => ({ r: Math.floor(i / 6), c: i % 6 })); submitSelectedWord();`, 3200],
    ['word-hide', `enterTitle(); openHide(); surprise();`, 900],
    ['job-failed', `startNewGame(); ${wait(500)} score = 1400; puzzleLevel = 6; gameState = 'LEVEL_CLEAR'; nextLevel(); mission.done = 4; ${shelf(30)} libraryStart = 21; wordsFoundCount = 9; bestWordFound = 'PLANET'; movesRemaining = 0; handlePuzzleGameOver();`, 2600]
  ]
};

export function startServer() {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, ORIGIN);
    const name = decodeURIComponent(url.pathname);
    const base = name.startsWith('/games/') ? rootDir : path.join(rootDir, 'public');
    const file = path.join(base, name);
    if (!file.startsWith(base) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    let body = fs.readFileSync(file);
    if (/\/games\/active\/[^/]+\/index\.html$/.test(name)) {
      const hook = 'window.__at = (code) => eval(`(async () => { ${code} })()`);';
      const html = body.toString('utf8');
      // The game's own wrapper is the first line that is only "(() => {"
      const wrapped = /^\(\(\) ?=> ?\{$/m.test(html);
      body = Buffer.from(wrapped ? html.replace(/^\(\(\) ?=> ?\{$/m, (m) => `${m} ${hook}`) : html.replace('</body>', `<script>${hook}</script></body>`));
    }
    res.end(body);
  });
  return new Promise((resolve) => server.listen(PORT, '127.0.0.1', () => resolve(server)));
}

let shotIndex = 0;
async function shot(page, name) {
  shotIndex += 1;
  const file = `${String(shotIndex).padStart(3, '0')}-${name}`;
  const buf = await page.screenshot({ type: 'jpeg', quality: 45 });
  fs.writeFileSync(path.join(outDir, `${file}.jpg`), buf);
  if (INLINE) {
    log(`=====INLINE-JPEG ${file} BEGIN=====`);
    log(buf.toString('base64'));
    log(`=====INLINE-JPEG ${file} END=====`);
  }
}

const VIEWS = [
  ['desk', { viewport: { width: 1280, height: 720 } }],
  ['phone', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true }]
];
// Busy screens are also seen on a phone held sideways, where height is scarce
const VIEW_SIDE = ['side', { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true }];
const SIDEWAYS = new Set(['builder', 'garage', 'duel', 'outfits', 'levels', 'promotion', 'levelup', 'champion', 'finish', 'shrine', 'menu', 'mate', 'cleared']);
// Touge has a second, 3D renderer that machines without a graphics card skip: film it once per stage, small
const VIEW_3D = ['desk-3d', { viewport: { width: 640, height: 360 } }];

async function visit(browser, id, [name, code, ms, keys], [view, options]) {
  const problems = [];
  const context = await browser.newContext(options);
  // This machine paints slowly; the pictures should show what a phone shows
  await context.addInitScript(() => { window.__NEXORA_FIXED_SHARPNESS = true; });
  const page = await context.newPage();
  page.on('pageerror', (e) => problems.push(String(e.message || e).slice(0, 200)));
  page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text().slice(0, 200)); });
  if (view === 'desk-3d') await page.addInitScript(() => { window.__NEXORA_FORCE_WEBGL = true; });
  try {
    await page.goto(`${ORIGIN}/games/active/${id}/index.html`, { waitUntil: 'load' });
    await page.waitForTimeout(900);
    if (view === 'desk-3d') await page.waitForFunction(() => window.__tougeWebGL && window.__tougeWebGL.ready, null, { timeout: 90000 });
    await page.mouse.move(5, 5);
    await page.evaluate((c) => window.__at(c), code);
    if (view === 'desk') for (const k of keys || []) await page.keyboard.down(k);
    await page.waitForTimeout(view === 'desk-3d' ? ms * 3 : ms);
    await shot(page, `${id}-${name}-${view}`);
  } catch (err) {
    problems.push(String(err.message || err).split('\n')[0].slice(0, 200));
  }
  await context.close();
  return problems;
}

// A phone turned in the middle of a run, and turned back: one busy scene of every game
const TURN = { 'neon-drift-3d': 'stage-2', 'neon-knight': 'boss-1', 'draw-to-smash': 'level-6', 'pixel-gridiron': 'week-2', 'neon-chess': 'puzzle', 'laser-path': 'level-12', 'cyber-rogue': 'floor-3', 'glitch-dungeon': 'room-13', 'grid-overload': 'dive-2', 'synthwave-tennis': 'tour-2', 'cyber-drifter-2099': 'alpine', 'stickman-rope': 'stage-4', 'water-sort': 'level-69' };

async function turn(browser, id) {
  const problems = [];
  const context = await browser.newContext(VIEWS[1][1]);
  await context.addInitScript(() => { window.__NEXORA_FIXED_SHARPNESS = true; });
  const page = await context.newPage();
  page.on('pageerror', (e) => problems.push(String(e.message || e).slice(0, 200)));
  const [, code, ms] = SCENES[id].find((x) => x[0] === TURN[id]) || SCENES[id][0];
  const fits = async (how) => {
    const wrong = await page.evaluate(() => {
      const W = window.innerWidth, H = window.innerHeight;
      const main = [...document.querySelectorAll('canvas')].map((c) => c.getBoundingClientRect()).sort((p, q) => q.width * q.height - p.width * p.height)[0];
      if (!main) return 'no canvas';
      if (main.right > W + 2 || main.bottom > H + 2 || main.left < -2 || main.top < -2) return `the canvas is ${Math.round(main.width)} x ${Math.round(main.height)} in a window of ${W} x ${H}`;
      if (document.documentElement.scrollWidth > W + 2) return 'the page scrolls sideways';
      return '';
    });
    if (wrong) problems.push(`${how}: ${wrong}`);
  };
  try {
    await page.goto(`${ORIGIN}/games/active/${id}/index.html`, { waitUntil: 'load' });
    await page.waitForTimeout(900);
    await page.evaluate((c) => window.__at(c), code);
    await page.waitForTimeout(Math.min(ms, 1800));
    await page.setViewportSize({ width: 844, height: 390 });
    await page.waitForTimeout(700);
    await fits('turned');
    await shot(page, `${id}-turned`);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(700);
    await fits('turned back');
    await shot(page, `${id}-turned-back`);
    // The same on a computer: full screen in the middle of a run
    await page.setViewportSize({ width: 1600, height: 900 });
    await page.waitForTimeout(700);
    await fits('full screen');
    await shot(page, `${id}-full-screen`);
    // A very wide monitor, and a phone that shows two apps at once
    for (const [name, width, height] of [['ultra-wide', 2560, 1080], ['two-apps', 390, 400]]) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(700);
      await fits(name);
      await shot(page, `${id}-${name}`);
    }
  } catch (err) {
    problems.push(String(err.message || err).split('\n')[0].slice(0, 200));
  }
  await context.close();
  return problems;
}

async function main() {
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });
  const server = await startServer();
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  let bad = 0;
  for (const [id, scenes] of Object.entries(SCENES)) {
    if (ONLY.length && !ONLY.includes(id)) continue;
    for (const scene of scenes) {
      const views = SIDEWAYS.has(scene[0]) ? [...VIEWS, VIEW_SIDE] : id === 'neon-drift-3d' ? [...VIEWS, VIEW_3D] : VIEWS;
      for (const view of views) {
        const problems = await visit(browser, id, scene, view);
        if (problems.length) bad += 1;
        log(`${problems.length ? 'BAD ' : 'OK  '} ${id}  ${scene[0]}  ${view[0]}${problems.length ? `  ${problems.slice(0, 3).join(' | ')}` : ''}`);
      }
    }
    const problems = await turn(browser, id);
    if (problems.length) bad += 1;
    log(`${problems.length ? 'BAD ' : 'OK  '} ${id}  phone turned in play${problems.length ? `  ${problems.slice(0, 3).join(' | ')}` : ''}`);
  }
  await browser.close();
  server.close();
  log(`\n${bad ? `${bad} scenes had problems.` : 'Every later level opened cleanly.'}`);
  process.exit(bad ? 1 : 0);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => { console.error(err); process.exit(1); });
}
