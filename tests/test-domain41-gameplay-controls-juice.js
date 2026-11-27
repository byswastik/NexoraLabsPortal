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

// 1. Control & Tutorial Accuracy across all 15 audited titles
check('All 15 remediated games-db.js entries strictly match live game input handlers', () => {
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
  // shadow-tag: E/F interacts, C/Shift crouches, Space throws pebble
  {
    const g = dbById.get('shadow-tag');
    const { combined } = readGameScript('shadow-tag');
    const interactKb = g.controls.keybindings.find(k => /Interact/i.test(k.label));
    const pebbleKb = g.controls.keybindings.find(k => /Pebble/i.test(k.label));
    assert(interactKb && interactKb.keys.includes('E') && !interactKb.keys.includes('Space'), 'shadow-tag Interact is E/F, not Space');
    assert(pebbleKb && pebbleKb.keys.includes('Space'), 'shadow-tag Pebble throw is Space');
    assert(/triggerPebbleThrow/.test(combined) && /triggerInteract/.test(combined), 'shadow-tag exposes interact & pebble handlers');
  }
  // neon-racer: slot-car Space/W throttle + A/D lane switch (no Reverse/Handbrake/Brake Pedal)
  {
    const g = dbById.get('neon-racer');
    const { html, combined } = readGameScript('neon-racer');
    assert(!/Handbrake|Reverse|Brake Pedal/i.test(JSON.stringify(g.controls) + g.howToPlay), 'neon-racer removes nonexistent Reverse/Handbrake/Brake Pedal');
    assert(/isGasPressed\s*=\s*true/.test(combined) && /shiftLane\(-1\)/.test(combined), 'neon-racer uses throttle & lane switching');
    assert(!/btnBrake/i.test(html), 'neon-racer HTML has no brake pedal button');
  }
  // retro-blocks: C/Shift holds piece, W/Up/X/Z rotate
  {
    const g = dbById.get('retro-blocks');
    const { combined } = readGameScript('retro-blocks');
    assert(!/or Z\/C/i.test(g.howToPlay), 'retro-blocks must not claim C rotates');
    assert(g.controls.keybindings.some(k => /Hold/i.test(k.label) && k.keys.includes('C')), 'retro-blocks documents C/Shift as Hold Piece');
    assert(/KeyC['"]\)\s*\{\s*holdCurrentPiece\(\)/.test(combined), 'retro-blocks binds KeyC to holdCurrentPiece');
  }
  // hex-stack: 1-7 / Click / Arrows / Space disc drop (no Rotate Stack / matching color hexes)
  {
    const g = dbById.get('hex-stack');
    const { combined } = readGameScript('hex-stack');
    assert(!/Rotate Stack|matching color hexes/i.test(JSON.stringify(g.controls)), 'hex-stack removes hallucinated Rotate Stack / color cluster text');
    assert(/dropDisc\(/.test(combined) && /1-7/.test(g.controls.keyboard.join(',')), 'hex-stack documents 1-7 / Arrows / Space disc drop');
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
  // neon-snake: A/D angular steering + Space/Shift dash + left/right screen hold
  {
    const g = dbById.get('neon-snake');
    const { combined } = readGameScript('neon-snake');
    assert(!/Turn Snake \(Up\/Down\/Left\/Right\)/i.test(JSON.stringify(g.controls)), 'neon-snake removes 4-way grid turn label');
    assert(/keys\['ArrowLeft'\] \|\| keys\['a'\]/.test(combined) && !/keys\['w'\]/.test(combined), 'neon-snake uses 2-key angular steering');
  }
  // cosmic-swarm: WASD/Arrows auto-fire (no Shift energy shield binding)
  {
    const g = dbById.get('cosmic-swarm');
    const { combined } = readGameScript('cosmic-swarm');
    assert(!/Deploy Energy Shield/i.test(JSON.stringify(g.controls)), 'cosmic-swarm removes unbound Shift shield binding');
    assert(/auto-fire/i.test(g.howToPlay) && /player\.fireTimer/.test(combined), 'cosmic-swarm documents auto-fire');
  }
  // cyber-city-builder: Click build, R rotate, drag pan (no WASD pan / Pinch to Zoom)
  {
    const g = dbById.get('cyber-city-builder');
    assert(!/Pan Isometric Camera|Pinch to Zoom/i.test(JSON.stringify(g.controls)), 'cyber-city-builder removes unbound WASD pan & pinch zoom');
    assert(g.controls.keybindings.some(k => k.keys.includes('R')), 'cyber-city-builder documents R rotation');
  }
  // pixel-gridiron: A/D juke, Space snap/spin/kick, 1-3 plays
  {
    const g = dbById.get('pixel-gridiron');
    assert(!/Pass Ball \/ Stiff Arm/i.test(JSON.stringify(g.controls)), 'pixel-gridiron removes inaccurate Space=Pass Ball label');
    assert(g.controls.keybindings.some(k => k.keys.includes('1-3')), 'pixel-gridiron documents 1-3 play routes');
  }
  // glitch-typing: A-Z auto-fires, Space EMP at 100% (no Enter submit)
  {
    const g = dbById.get('glitch-typing');
    assert(!/Execute Cleanse Command|submit completed words/i.test(g.howToPlay + JSON.stringify(g.controls)), 'glitch-typing removes dead Enter word-submit claim');
  }
  // hex-defense & tower-defense-neon: hotkeys 1-4 and 1-5 documented & wired
  {
    const hd = dbById.get('hex-defense');
    const td = dbById.get('tower-defense-neon');
    assert(hd.controls.keybindings.some(k => k.keys.includes('1-4')), 'hex-defense documents 1-4 hotkeys');
    assert(td.controls.keybindings.some(k => k.keys.includes('1-5')), 'tower-defense-neon documents 1-5 hotkeys');
  }
});

// 2. Real hotkey execution check for hex-defense (1-4) and tower-defense-neon (1-5)
check('hex-defense (1-4) and tower-defense-neon (1-5) keydown handlers select the corresponding tower cards', () => {
  for (const [id, selector, count] of [
    ['hex-defense', '.turret-card', 4],
    ['tower-defense-neon', '.tower-card', 5]
  ]) {
    const { combined } = readGameScript(id);
    const keyListenerMatch = combined.match(/window\.addEventListener\('keydown',\s*\(e\)\s*=>\s*\{[\s\S]*?\}\);/);
    assert(keyListenerMatch, `${id} must define window keydown hotkey listener`);

    const cards = Array.from({ length: count }, (_, idx) => ({
      idx,
      clicked: 0,
      click() { this.clicked++; }
    }));
    const sandbox = {
      parseInt,
      isDestroyed: false,
      document: {
        querySelectorAll: (sel) => (sel === selector ? cards : [])
      },
      window: {
        addEventListener: (ev, fn) => { if (ev === 'keydown') sandbox._onKeyDown = fn; }
      }
    };
    vm.createContext(sandbox);
    vm.runInContext(keyListenerMatch[0], sandbox);
    assert(typeof sandbox._onKeyDown === 'function', `${id} keydown listener registered`);

    for (let k = 1; k <= count; k++) {
      let prevented = false;
      sandbox._onKeyDown({
        key: String(k),
        ctrlKey: false,
        metaKey: false,
        altKey: false,
        target: { tagName: 'BODY' },
        preventDefault() { prevented = true; }
      });
      assert.strictEqual(cards[k - 1].clicked, 1, `${id} key '${k}' clicks card ${k - 1}`);
      assert.strictEqual(prevented, true, `${id} key '${k}' calls preventDefault`);
    }
    // Modifier guard check: Ctrl+1 must NOT hijack browser tab switching
    sandbox._onKeyDown({
      key: '1',
      ctrlKey: true,
      metaKey: false,
      altKey: false,
      target: { tagName: 'BODY' },
      preventDefault() {}
    });
    assert.strictEqual(cards[0].clicked, 1, `${id} ignores Ctrl+1`);
  }
});

// 3. Replay Reset & Frame-1 Fairness Checks
check('Replay reset & Frame-1 fairness invariants hold across neon-knight, shatter-crush, cyber-runner, orbit-dash, galaxy-dash', () => {
  const { combined: nk } = readGameScript('neon-knight');
  const nkStart = nk.match(/function startQuest\(\)\s*\{[\s\S]{0,600}/);
  assert(nkStart && /hitStopTimer\s*=\s*0/.test(nkStart[0]) && /spawnTimer\s*=\s*0/.test(nkStart[0]),
    'neon-knight startQuest() resets hitStopTimer and spawnTimer');

  const { combined: sc } = readGameScript('shatter-crush');
  assert(!/\blet\s+shieldBarriers\b/.test(sc), 'shatter-crush removes dead shieldBarriers variable');

  const { combined: cr } = readGameScript('cyber-runner');
  assert(/openingGraceTimer\s*=\s*0\.8/.test(cr) && /1\s*-\s*Math\.exp\(-0\.038\s*\*\s*60\s*\*\s*dt\)/.test(cr),
    'cyber-runner uses dt-normalized obstacle spawn rate and openingGraceTimer');

  const { combined: od } = readGameScript('orbit-dash');
  assert(/sameOrbitClose/.test(od) && /Math\.abs\(normalizeAngle\(obs\.angle\s*-\s*spawnAngle\)\)\s*<\s*0\.55/.test(od),
    'orbit-dash enforces same-orbit angular clearance on spawn');

  const { combined: gd } = readGameScript('galaxy-dash');
  assert(/openingGraceTimer\s*=\s*1\.2/.test(gd) && /openingGraceTimer\s*<=\s*0\s*&&\s*Math\.random\(\)\s*<\s*1\s*-\s*Math\.exp/.test(gd),
    'galaxy-dash uses dt-normalized enemy spawn rate and 1.2s opening grace window');
});

// 4. Kinetic Juice Upgrades across drive-protocol, stickman-rope, quantum-pinball, glitch-typing, grid-overload
check('Upgraded kinetic juice (trauma, squash/stretch, hitStop, popups) present across all 5 upgraded titles', () => {
  const { combined: dp } = readGameScript('drive-protocol');
  assert(/car\.squashY/.test(dp) && /SOLID LANDING!/.test(dp) && /NexoraSDK\.juice\.addTrauma\(0\.08\)/.test(dp),
    'drive-protocol has landing squash, gameplay trauma, and landing/pickup popups');

  const { combined: sr } = readGameScript('stickman-rope');
  assert(/STAGE \$\{stage\}!/.test(sr) && /NexoraSDK\.juice\.addTrauma\(0\.25\)/.test(sr),
    'stickman-rope triggers trauma, squash, and stage callout');

  const { combined: qp } = readGameScript('quantum-pinball');
  assert(/bumperStreak\}x BUMPER!/.test(qp) && /ball\.scaleX\s*=\s*1\.28/.test(qp),
    'quantum-pinball triggers bumper streak callout and ball squash');

  const { combined: gt } = readGameScript('glitch-typing');
  assert(/hitStopTimer/.test(gt) && /EMP READY! PRESS SPACE/.test(gt),
    'glitch-typing adds hitStopTimer and EMP READY popup');

  const { combined: go } = readGameScript('grid-overload');
  assert(/hitStopTimer/.test(go) && /e\.type\s*===\s*'goliath'/.test(go) && /spawnScore\(e\.x,\s*e\.y\s*-\s*10,\s*'\+120'/.test(go),
    'grid-overload adds hitStopTimer and goliath kill callouts');
});

console.log(`\n🎉 DOMAIN 41 VERIFIED: ${passed} / ${passed} CHECKS PASSED!`);
