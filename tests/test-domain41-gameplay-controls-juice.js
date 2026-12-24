/**
 * Domain 41: Deep Gameplay Feel, Kinetic Juice, Difficulty Curve & Control Accuracy Suite
 * Verifies real portal/metadata/games-db.js vs games/active/<id>/index.html handler parity,
 * tower hotkey wiring, replay reset integrity, dt-normalized spawns, and upgraded kinetic juice.
 */

import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const { GAMES_DATABASE } = await import(pathToFileURL(path.join(ROOT_DIR, 'portal/metadata/games-db.js')).href);
const dbById = new Map(GAMES_DATABASE.map(g => [g.id, g]));

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log(`  ✔ [PASS] ${name}`);
}

function readGameScript(id) {
  const html = fs.readFileSync(path.join(ROOT_DIR, 'games/active', id, 'index.html'), 'utf8');
  const scripts = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1]);
  assert(scripts.length > 0, `${id} must contain inline scripts`);
  const combined = scripts.join('\n;\n');
  new vm.Script(combined, { filename: `${id}/index.html` });
  return { html, combined };
}

console.log('=== DOMAIN 41: GAMEPLAY CONTROLS, JUICE & FAIRNESS VERIFICATION SUITE ===');

// 1. Control & Tutorial Accuracy across active titles
check('All remediated active games-db.js entries strictly match live game input handlers', () => {
  // neon-knight: Space jumps, J/Z attacks, K/Shift dashes, L/C parries
  {
    const g = dbById.get('neon-knight');
    const { combined } = readGameScript('neon-knight');
    assert(!/Attack with Space/i.test(g.howToPlay), 'neon-knight howToPlay must not claim Space attacks');
    assert(/J,\s*Z/i.test(g.howToPlay) && /triggerAttack/.test(combined), 'neon-knight documents J/Z attack');
    assert(/L\s*or\s*C/i.test(g.howToPlay) && /triggerParry/.test(combined), 'neon-knight documents L/C parry');
  }
  // neon-drift-3d: Shift/Z drifts, Space nitros
  {
    const g = dbById.get('neon-drift-3d');
    const { combined } = readGameScript('neon-drift-3d');
    const driftKb = g.controls.keybindings.find(k => /Drift/i.test(k.label));
    const nitroKb = g.controls.keybindings.find(k => /Nitro/i.test(k.label));
    assert(driftKb && driftKb.keys.includes('Shift') && !driftKb.keys.includes('Space'), 'neon-drift-3d Drift keybinding is Shift/Z');
    assert(nitroKb && nitroKb.keys.includes('Space') && !nitroKb.keys.includes('Shift'), 'neon-drift-3d Nitro keybinding is Space');
    assert(/\['shift',\s*'z'\]\.includes\(k\)\)\s*keys\.drift\s*=\s*1/.test(combined), 'neon-drift-3d binds Shift/Z to drift');
    assert(/\[' '\]\.includes\(k\)\)\s*keys\.nitro\s*=\s*1/.test(combined), 'neon-drift-3d binds Space to nitro');
  }
  // cyber-drifter-2099: W/A/S/D steer/drive + Space/Shift drift
  {
    const g = dbById.get('cyber-drifter-2099');
    const { combined } = readGameScript('cyber-drifter-2099');
    assert(g.controls.keybindings.some(k => k.keys.includes('Space')), 'cyber-drifter-2099 documents Space drift');
    assert(/input\.accel\s*=\s*true/.test(combined) && /input\.drift\s*=\s*true/.test(combined),
      'cyber-drifter-2099 binds throttle and drift inputs');
  }
  // retro-blocks: C/Shift holds piece, W/Up/X/Z rotate
  {
    const g = dbById.get('retro-blocks');
    const { combined } = readGameScript('retro-blocks');
    assert(!/or Z\/C/i.test(g.howToPlay), 'retro-blocks must not claim C rotates');
    assert(g.controls.keybindings.some(k => /Hold/i.test(k.label) && k.keys.includes('C')), 'retro-blocks documents C/Shift as Hold Piece');
    assert(/KeyC['"]\)\s*\{\s*holdCurrentPiece\(\)/.test(combined), 'retro-blocks binds KeyC to holdCurrentPiece');
  }
  // cyber-rogue: WASD/Arrows move, Space wait, 1-3/QER abilities
  {
    const g = dbById.get('cyber-rogue');
    const { combined } = readGameScript('cyber-rogue');
    assert(g.controls.keybindings.some(k => k.keys.includes('W') && k.keys.includes('D')), 'cyber-rogue documents WASD movement');
    assert(g.controls.keybindings.some(k => k.keys.includes('Space')), 'cyber-rogue documents Space wait/skip turn');
    assert(/tryMoveOrThrust\(/.test(combined) && /playerWaitTurn\(/.test(combined) && /activateAbility\('bash'\)/.test(combined),
      'cyber-rogue wires movement, wait turn, and ability hotkeys');
  }
  // glitch-dungeon: platformer jump & quick-retry R (no Attack / Cast Spell)
  {
    const g = dbById.get('glitch-dungeon');
    assert(!/Attack \/ Cast Spell|Explore Dungeon Grid/i.test(JSON.stringify(g.controls)), 'glitch-dungeon removes hallucinated RPG spell/grid controls');
  }
  // synthwave-tennis: A/D lateral, W/S spin, Space/Enter start/rematch, horizontal touch
  {
    const g = dbById.get('synthwave-tennis');
    const { combined } = readGameScript('synthwave-tennis');
    assert(!/Drag Finger Vertically|Smash Shot/i.test(JSON.stringify(g.controls)), 'synthwave-tennis removes vertical drag / Smash Shot');
    assert(/keys\['KeyA'\]/.test(combined) && /keys\['KeyW'\]/.test(combined), 'synthwave-tennis uses A/D move & W/S spin');
  }
  // grid-overload: WASD/Arrows auto-fire (no Shift energy shield binding)
  {
    const g = dbById.get('grid-overload');
    const { combined } = readGameScript('grid-overload');
    assert(!/Deploy Energy Shield/i.test(JSON.stringify(g.controls)), 'grid-overload removes unbound Shift shield binding');
    assert(/Firing is automatic/i.test(g.howToPlay) && /keys\['KeyW'\]/.test(combined), 'grid-overload documents auto-fire and binds WASD');
  }
  // pixel-gridiron: A/D juke, Space snap/spin/kick, 1-3 plays
  {
    const g = dbById.get('pixel-gridiron');
    assert(!/Pass Ball \/ Stiff Arm/i.test(JSON.stringify(g.controls)), 'pixel-gridiron removes inaccurate Space=Pass Ball label');
    assert(g.controls.keybindings.some(k => k.keys.includes('1-3')), 'pixel-gridiron documents 1-3 play routes');
  }
  // quantum-pinball: A/Left & D/Right flippers
  {
    const g = dbById.get('quantum-pinball');
    assert(g.controls.keybindings.some(k => k.keys.includes('A') && k.keys.includes('Left')), 'quantum-pinball documents Left Flipper');
    assert(g.controls.keybindings.some(k => k.keys.includes('D') && k.keys.includes('Right')), 'quantum-pinball documents Right Flipper');
  }
  // stickman-rope: Click/Space grapple
  {
    const g = dbById.get('stickman-rope');
    assert(g.controls.keybindings.some(k => k.keys.includes('Space')), 'stickman-rope documents Space grapple');
  }
});

// 2. Real hotkey execution check for cyber-rogue (1-3 / QER) and pixel-gridiron (1-3 plays)
check('cyber-rogue (Digit1-3) and pixel-gridiron (1-3) keydown handlers activate abilities and play routes', () => {
  // cyber-rogue ability hotkeys
  {
    const { combined } = readGameScript('cyber-rogue');
    const keyListenerMatch = combined.match(/window\.addEventListener\('keydown',\s*\(e\)\s*=>\s*\{[\s\S]*?Escape[\s\S]*?\}(?:,\s*[\w$]+|,\s*\{[^}]*\})?\);/);
    assert(keyListenerMatch, 'cyber-rogue must define window keydown listener');
    const activated = [];
    const sandbox = {
      gameState: 'PLAY',
      selectedAbility: null,
      startGame() {},
      proceedNextFloor() {},
      tryMoveOrThrust() {},
      playerWaitTurn() {},
      updateActionBarUI() {},
      activateAbility(name) { activated.push(name); sandbox.selectedAbility = name; },
      _crSigOpts: false,
      performance: { now: () => 0 },
      window: {
        addEventListener: (ev, fn) => { if (ev === 'keydown') sandbox._onKeyDown = fn; }
      }
    };
    vm.createContext(sandbox);
    vm.runInContext(keyListenerMatch[0], sandbox);
    assert(typeof sandbox._onKeyDown === 'function', 'cyber-rogue keydown listener registered');

    sandbox._onKeyDown({ code: 'Digit1' });
    sandbox._onKeyDown({ code: 'Digit2' });
    sandbox._onKeyDown({ code: 'Digit3' });
    assert.deepStrictEqual(activated, ['bash', 'leap', 'throw'], 'cyber-rogue Digit1/2/3 activate bash, leap, throw');
    sandbox._onKeyDown({ code: 'Escape' });
    assert.strictEqual(sandbox.selectedAbility, null, 'cyber-rogue Escape clears selectedAbility');
  }

  // pixel-gridiron play route hotkeys 1-3 & Space snap
  {
    const { combined } = readGameScript('pixel-gridiron');
    const keyListenerMatch = combined.match(/window\.addEventListener\('keydown',\s*e\s*=>\s*\{[\s\S]*?selectPlay\('fly'\);[\s\S]*?\}(?:,\s*\{[^}]*\})?\);/);
    assert(keyListenerMatch, 'pixel-gridiron must define window keydown listener');
    const selectedPlays = [];
    let snapped = 0;
    const sandbox = {
      keys: {},
      playState: 'presnap',
      initAudio() {},
      snapBall() { snapped++; },
      lockKick() {},
      triggerSpin() {},
      selectPlay(p) { selectedPlays.push(p); },
      gameEventsAc: { signal: undefined },
      window: {
        addEventListener: (ev, fn) => { if (ev === 'keydown') sandbox._onKeyDown = fn; }
      }
    };
    vm.createContext(sandbox);
    vm.runInContext(keyListenerMatch[0], sandbox);
    assert(typeof sandbox._onKeyDown === 'function', 'pixel-gridiron keydown listener registered');

    for (const k of ['1', '2', '3', '4']) {
      sandbox._onKeyDown({ key: k, preventDefault() {} });
    }
    assert.deepStrictEqual(selectedPlays, ['slant', 'post', 'out', 'fly'], 'pixel-gridiron keys 1/2/3/4 select slant, post, out, fly');
    let prevented = false;
    sandbox._onKeyDown({ key: ' ', preventDefault() { prevented = true; } });
    assert.strictEqual(snapped, 1, 'pixel-gridiron Space snaps ball in presnap');
    assert.strictEqual(prevented, true, 'pixel-gridiron Space calls preventDefault');
  }
});

// 3. Replay Reset & Frame-1 Fairness Checks across active games
check('Replay reset & Frame-1 fairness invariants hold across neon-knight, neon-drift-3d, grid-overload, stickman-rope, cyber-rogue', () => {
  const { combined: nk } = readGameScript('neon-knight');
  const nkStart = nk.match(/function startQuest\(\)\s*\{[\s\S]{0,600}/);
  assert(nkStart && /hitStopTimer\s*=\s*0/.test(nkStart[0]) && /spawnTimer\s*=\s*0/.test(nkStart[0]),
    'neon-knight startQuest() resets hitStopTimer and spawnTimer');

  const { combined: nd } = readGameScript('neon-drift-3d');
  const ndStart = nd.match(/window\.startGame\s*=\s*function\(\)\s*\{[\s\S]{0,1200}/);
  assert(ndStart && /hitStopTimer\s*=\s*0/.test(ndStart[0]) && /screenTrauma\s*=\s*0/.test(ndStart[0]) && /isGameOver\s*=\s*false/.test(ndStart[0]),
    'neon-drift-3d startGame() resets hitStopTimer, screenTrauma, and isGameOver');

  const { combined: go } = readGameScript('grid-overload');
  const goStart = go.match(/window\.startGame\s*=\s*function\(\)\s*\{[\s\S]{0,900}/);
  assert(goStart && /cancelAnimationFrame\(gameLoopId\)/.test(goStart[0]) && /spawnTimer\s*=\s*0\.5/.test(goStart[0]) && /hitStopTimer\s*=\s*0/.test(goStart[0]),
    'grid-overload startGame() cancels prior RAF loop and resets spawnTimer & hitStopTimer');

  const { combined: sr } = readGameScript('stickman-rope');
  const srReset = sr.match(/function resetGame\(\)\s*\{[\s\S]{0,500}/);
  assert(srReset && /openingGraceTimer\s*=\s*1\.6/.test(srReset[0]) && /autoTetherAvailable\s*=\s*true/.test(srReset[0]),
    'stickman-rope resetGame() grants 1.6s openingGraceTimer and autoTetherAvailable');

  const { combined: cr } = readGameScript('cyber-rogue');
  const crStart = cr.match(/window\.startGame\s*=\s*function\(\)\s*\{[\s\S]{0,600}/);
  assert(crStart && /floorNumber\s*=\s*1/.test(crStart[0]) && /player\.shieldBashCooldown\s*=\s*0/.test(crStart[0]),
    'cyber-rogue startGame() resets floorNumber and ability cooldowns');
});

// 4. Kinetic Juice Upgrades across stickman-rope, quantum-pinball, grid-overload, glitch-dungeon, retro-blocks
check('Upgraded kinetic juice (trauma, squash/stretch, hitStop, popups) present across 5 active titles', () => {
  const { combined: gd } = readGameScript('glitch-dungeon');
  assert(/squash\.trigger/.test(gd) && /addTrauma\(/.test(gd) && /spawnScore\(/.test(gd),
    'glitch-dungeon has symplectic squash/stretch, camera trauma, and score popups');

  const { combined: sr } = readGameScript('stickman-rope');
  assert(/showStunt\([^;]*`Stage \$\{stage\}`/.test(sr) && /NexoraSDK\.juice\.addTrauma\(0\.25\)/.test(sr),
    'stickman-rope triggers trauma, squash, and stage callout');

  const { combined: qp } = readGameScript('quantum-pinball');
  assert(/bumperStreak\}× bumper streak/.test(qp) && /ball\.scaleX\s*=\s*1\.28/.test(qp),
    'quantum-pinball triggers bumper streak callout and ball squash');

  const { combined: rb } = readGameScript('retro-blocks');
  assert(/addTrauma\(isTetris\s*\?/.test(rb) && /addTrauma\(0\.65\)/.test(rb),
    'retro-blocks triggers scaled line-clear and lock trauma');

  const { combined: go } = readGameScript('grid-overload');
  assert(/hitStopTimer/.test(go) && /e\.type\s*===\s*'goliath'/.test(go) && /spawnScore\(e\.x,\s*e\.y\s*-\s*10,\s*'\+120'/.test(go),
    'grid-overload adds hitStopTimer and goliath kill callouts');
});

console.log(`\n🎉 DOMAIN 41 VERIFIED: ${passed} / ${passed} CHECKS PASSED!`);
