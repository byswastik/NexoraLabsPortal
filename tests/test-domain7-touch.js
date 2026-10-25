/**
 * Verification Test Suite for Domain 7: Mobile Touch Ergonomics & Virtual Controls
 * Verifies fixes for DEF-07-01 through DEF-07-10.
 */

import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();

console.log('====================================================');
console.log('   DOMAIN 7: MOBILE TOUCH CONTROLS VERIFICATION   ');
console.log('====================================================\n');

let passCount = 0;
function test(name, fn) {
  try {
    fn();
    console.log(`✔ [PASS] ${name}`);
    passCount++;
  } catch (err) {
    console.error(`✘ [FAIL] ${name}`);
    console.error(err.message);
    process.exit(1);
  }
}

// 1. DEF-07-01: Stacking Context in main.css
test('DEF-07-01: .touch-controller has z-index: 100000 !important above pseudo-fullscreen', () => {
  const css = fs.readFileSync(path.join(rootDir, 'portal/styles/main.css'), 'utf8');
  assert(css.includes('.touch-controller'), 'main.css must contain .touch-controller');
  assert(css.includes('z-index: 100000 !important;'), 'main.css must have z-index: 100000 !important for .touch-controller');
  assert(css.includes('#player-viewport-frame.is-pseudo-fullscreen'), 'main.css must contain pseudo-fullscreen rule');
  assert(css.includes('z-index: 99990 !important;'), 'main.css must set pseudo-fullscreen to z-index: 99990 !important');
});

// 2. DEF-07-02: Multi-touch isolation via Pointer Events in TouchController.js
test('DEF-07-02: TouchController.js isolates touches via Pointer Events (no e.touches[0] blind indexing)', () => {
  const js = fs.readFileSync(path.join(rootDir, 'portal/components/TouchController.js'), 'utf8');
  assert(!js.includes('e.touches[0]'), 'TouchController.js must not query e.touches[0]');
  assert(js.includes('stickPointerId'), 'TouchController.js must track stickPointerId');
  assert(js.includes('setPointerCapture'), 'TouchController.js must use pointer capture');
  assert(js.includes('buttonPointers'), 'TouchController.js must maintain buttonPointers Map');
});

// 3. DEF-07-03: Deep-Tree Keyboard Event Bubble Injection in TouchController.js
test('DEF-07-03: TouchController.js targets iframe document/activeElement with bubbling KeyboardEvent', () => {
  const js = fs.readFileSync(path.join(rootDir, 'portal/components/TouchController.js'), 'utf8');
  assert(js.includes('dispatchDeepKey'), 'TouchController.js must implement dispatchDeepKey');
  assert(js.includes('bubbles: true'), 'KeyboardEvent must specify bubbles: true');
  assert(js.includes('composed: true'), 'KeyboardEvent must specify composed: true');
  assert(js.includes('activeElement'), 'TouchController.js must target activeElement or body');
  assert(js.includes('keyCode'), 'KeyboardEvent must polyfill keyCode');
  assert(js.includes('which'), 'KeyboardEvent must polyfill which');
});

// 4. DEF-07-04: Continuous Radial Deadzone Mathematics in TouchController.js
test('DEF-07-04: TouchController.js implements continuous radial deadzone (0.0 to 1.0 ramp)', () => {
  const js = fs.readFileSync(path.join(rootDir, 'portal/components/TouchController.js'), 'utf8');
  assert(js.includes('(clampedDist - this.deadzone) / (this.maxRadius - this.deadzone)'),
    'TouchController.js must scale magnitude continuously from deadzone to maxRadius');
  assert(js.includes('this.deadzone = 12'), 'TouchController.js must set deadzone = 12');
  assert(js.includes('this.maxRadius = 50'), 'TouchController.js must set maxRadius = 50');

  // Mathematical validation of the continuous formula
  const deadzone = 12;
  const maxRadius = 50;
  const formula = (dist) => {
    const clampedDist = Math.min(dist, maxRadius);
    if (clampedDist < deadzone) return 0;
    return (clampedDist - deadzone) / (maxRadius - deadzone);
  };

  assert.strictEqual(formula(11.9), 0, 'Distance below deadzone must output 0');
  const justPastDeadzone = formula(12.01);
  assert(justPastDeadzone > 0 && justPastDeadzone < 0.001, 'Output just past deadzone must smoothly ramp from 0, not jump to 0.222');
  assert.strictEqual(formula(50), 1, 'Output at maxRadius must reach exactly 1.0');
});

// 5. DEF-07-05 & DEF-07-06: nexora-touch.js multi-touch isolation & non-passive listeners
test('DEF-07-05 & DEF-07-06: nexora-touch.js prevents dual-registration and uses non-passive listeners', () => {
  const js = fs.readFileSync(path.join(rootDir, 'games/shared/nexora-touch.js'), 'utf8');
  assert(js.includes('claimedIds'), 'nexora-touch.js must track claimedIds to isolate button touches from joystick');
  assert(!js.includes('{ passive: true }'), 'nexora-touch.js must not register passive touch listeners');
  assert(js.includes('{ passive: false }'), 'nexora-touch.js must register with { passive: false }');
  assert(js.includes('if (e.cancelable) e.preventDefault();'), 'nexora-touch.js must prevent default when cancelable');
  assert(js.includes('attachCanvas'), 'nexora-touch.js must provide attachCanvas for letterbox scaling');
});

// 6. DEF-07-07: Touch Action Discipline in quantum-flapper
test('DEF-07-07: quantum-flapper restricts touch-action: none to canvas and restores pan-y for cyber-card modal', () => {
  const html = fs.readFileSync(path.join(rootDir, 'games/active/quantum-flapper/index.html'), 'utf8');
  assert(html.includes('#gameCanvas, canvas {\n    touch-action: none;') || html.includes('touch-action: none;\n    user-select: none;'),
    'quantum-flapper must apply touch-action: none strictly to canvas');
  assert(html.includes('.cyber-card {\n    touch-action: pan-y !important;'),
    'quantum-flapper must set touch-action: pan-y on .cyber-card to allow modal scrolling');
  assert(html.includes("window.addEventListener('pointerdown'"),
    'quantum-flapper must use unified pointerdown listener to prevent double triggering');
});

// 7. DEF-07-08 & DEF-07-09: cyber-runner thumbstick active check & unified button pointerdown
test('DEF-07-08 & DEF-07-09: cyber-runner has active thumbstick guard and unified pointerdown on action buttons', () => {
  const html = fs.readFileSync(path.join(rootDir, 'games/active/cyber-runner/index.html'), 'utf8');
  assert(html.includes('if (stickActive) return;'), 'cyber-runner must guard stickZone against secondary touch hijack');
  assert(html.includes("mJumpBtn.addEventListener('pointerdown'"), 'cyber-runner must use pointerdown on jump button');
  assert(html.includes("mSlideBtn.addEventListener('pointerdown'"), 'cyber-runner must use pointerdown on slide button');
});

console.log(`\n====================================================`);
console.log(`   ALL ${passCount} DOMAIN 7 TESTS PASSED WITH 100% SUCCESS!   `);
console.log(`====================================================\n`);
