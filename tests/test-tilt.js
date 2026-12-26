/** Games steered by tilting the phone: only they hear the sensors, and an iPhone is asked first. */

import assert from 'node:assert/strict';
import { listenToTilt, readTilt, usesTilt } from '../portal/cartridge/tilt.js';

assert.ok(usesTilt("window.addEventListener('deviceorientation', (e) => {})"));
assert.ok(usesTilt('window.ondevicemotion = 1; DeviceMotionEvent') && usesTilt('DeviceOrientationEvent.requestPermission()'));
assert.ok(!usesTilt('<p>Keep your device in good order</p>') && !usesTilt(null));

const turn = (beta, gamma) => Object.assign(new Event('deviceorientation'), { alpha: 0, beta, gamma, absolute: false });
assert.equal(readTilt(turn(null, null)), null, 'a computer sends one empty event');
assert.deepEqual(readTilt(turn(10, -5)), { type: 'deviceorientation', alpha: 0, beta: 10, gamma: -5, absolute: false });
const shake = Object.assign(new Event('devicemotion'), { acceleration: null, accelerationIncludingGravity: { x: 1, y: 2, z: 9.8 }, rotationRate: { alpha: 1, beta: 2, gamma: 3 }, interval: 16 });
assert.equal(readTilt(shake).accelerationIncludingGravity.y, 2);
assert.equal(readTilt(new Event('devicemotion')), null);

const world = (extra = {}) => {
  const frames = [];
  const win = Object.assign(new EventTarget(), { requestAnimationFrame: (fn) => frames.push(fn), cancelAnimationFrame() {} }, extra);
  return { win, draw: () => frames.splice(0).forEach((fn) => fn()) };
};
const heard = [];
const phone = world();
const android = listenToTilt({ send: (x) => heard.push(x.gamma), win: phone.win });
assert.equal(android.needsYes, false);
for (const g of [1, 2, 3]) phone.win.dispatchEvent(turn(0, g));
phone.draw();
assert.deepEqual(heard, [3], 'one word for each picture, the last one');
android.stop();
phone.win.dispatchEvent(turn(0, 9)); phone.draw();
assert.deepEqual(heard, [3], 'silent once the page is left');

for (const said of ['granted', 'denied']) {
  const got = [];
  const apple = world({ DeviceOrientationEvent: { requestPermission: async () => said }, DeviceMotionEvent: { requestPermission: async () => said } });
  const tilt = listenToTilt({ send: (x) => got.push(x.gamma), win: apple.win });
  assert.equal(tilt.needsYes, true);
  apple.win.dispatchEvent(turn(0, 4)); apple.draw();
  assert.deepEqual(got, [], 'nothing before the yes');
  assert.equal(await tilt.ask(), said === 'granted');
  apple.win.dispatchEvent(turn(0, 5)); apple.draw();
  assert.deepEqual(got, said === 'granted' ? [5] : []);
}
console.log('tilt: all good');
