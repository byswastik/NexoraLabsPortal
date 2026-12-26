/**
 * The same tiny game, written for fourteen engines the way their own guides teach it: a box that the
 * arrows push, Space that makes it jump, and a press on the board that counts. What each one hears is in
 * the title of its page: `x jumps presses`. scripts/playthrough-audit.js plays all of them, with a
 * keyboard and a mouse on a computer, and with a thumb on a phone.
 */
const page = (name, libraries, code, body = '') => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${name}</title>
${libraries.map((src) => `<script src="${src}"></script>`).join('\n')}
<style>body { margin: 0; background: #14213d; }</style>
</head>
<body>
${body}<script>
let x = 100, jumps = 0, presses = 0;
const say = () => { document.title = Math.round(x) + ' ' + jumps + ' ' + presses; };
${code}
say();
</script>
</body>
</html>`;

export const NEEDS_3D = ['Babylon.js', 'PlayCanvas', 'PixiJS 7', 'PixiJS 8', 'three.js', 'KAPLAY', 'Kaboom'];

export const ENGINE_GAMES = {
  'Phaser 3': page('Phaser 3', ['https://cdn.jsdelivr.net/npm/phaser@3.80.1/dist/phaser.min.js'], `
class Main extends Phaser.Scene {
  create() {
    this.box = this.add.rectangle(x, 300, 40, 40, 0xfca311);
    this.cursors = this.input.keyboard.createCursorKeys();
    this.space = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this.input.on('pointerdown', () => { presses++; say(); });
  }
  update(time, delta) {
    if (this.cursors.left.isDown) x -= 0.2 * delta;
    if (this.cursors.right.isDown) x += 0.2 * delta;
    if (Phaser.Input.Keyboard.JustDown(this.space)) jumps++;
    this.box.x = x; say();
  }
}
new Phaser.Game({ type: Phaser.AUTO, width: 640, height: 480, backgroundColor: '#14213d', scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH }, scene: Main });`),

  'Phaser 4': page('Phaser 4', ['https://cdn.jsdelivr.net/npm/phaser@4.0.0/dist/phaser.min.js'], `
let box, keys;
new Phaser.Game({ type: Phaser.AUTO, width: 640, height: 480, backgroundColor: '#14213d', scale: { mode: Phaser.Scale.FIT }, scene: {
  create() {
    box = this.add.rectangle(x, 300, 40, 40, 0xfca311);
    keys = this.input.keyboard.addKeys('LEFT,RIGHT');
    this.input.keyboard.on('keydown-SPACE', () => { jumps++; });
    this.input.on('pointerdown', () => { presses++; });
  },
  update(t, dt) { if (keys.LEFT.isDown) x -= 0.2 * dt; if (keys.RIGHT.isDown) x += 0.2 * dt; box.x = x; say(); }
} });`),

  'p5.js': page('p5.js', ['https://cdnjs.cloudflare.com/ajax/libs/p5.js/1.9.4/p5.min.js'], `
function setup() { createCanvas(640, 480); }
function draw() {
  background(20, 33, 61); fill(252, 163, 17);
  if (keyIsDown(LEFT_ARROW)) x -= 3;
  if (keyIsDown(RIGHT_ARROW)) x += 3;
  rect(x, 300, 40, 40); say();
}
function keyPressed() { if (key === ' ') jumps++; }
function mousePressed() { presses++; }`),

  KAPLAY: page('KAPLAY', ['https://unpkg.com/kaplay@3001/dist/kaplay.js'], `
kaplay({ width: 640, height: 480, letterbox: true, background: [20, 33, 61] });
const box = add([rect(40, 40), pos(100, 300), color(252, 163, 17), area()]);
onKeyDown('left', () => box.move(-200, 0));
onKeyDown('right', () => box.move(200, 0));
onKeyPress('space', () => { jumps++; });
onMousePress(() => { presses++; });
onUpdate(() => { x = box.pos.x; say(); });`),

  Kaboom: page('Kaboom', ['https://unpkg.com/kaboom@3000.1.17/dist/kaboom.js'], `
kaboom({ width: 640, height: 480, background: [20, 33, 61] });
const box = add([rect(40, 40), pos(100, 300), color(252, 163, 17)]);
onKeyDown('left', () => box.move(-200, 0));
onKeyDown('right', () => box.move(200, 0));
onKeyPress('space', () => { jumps++; });
onClick(() => { presses++; });
onUpdate(() => { x = box.pos.x; say(); });`),

  'PixiJS 7': page('PixiJS 7', ['https://cdn.jsdelivr.net/npm/pixi.js@7.4.2/dist/pixi.min.js'], `
const app = new PIXI.Application({ width: 640, height: 480, backgroundColor: 0x14213d });
document.body.appendChild(app.view);
const box = new PIXI.Graphics().beginFill(0xfca311).drawRect(0, 0, 40, 40).endFill();
box.position.set(100, 300); app.stage.addChild(box);
app.stage.eventMode = 'static'; app.stage.hitArea = app.screen;
app.stage.on('pointerdown', () => { presses++; });
const keys = {};
window.addEventListener('keydown', (e) => { if (e.code === 'Space' && !keys.Space) jumps++; keys[e.code] = true; });
window.addEventListener('keyup', (e) => { keys[e.code] = false; });
app.ticker.add((delta) => { if (keys.ArrowLeft) x -= 3 * delta; if (keys.ArrowRight) x += 3 * delta; box.x = x; say(); });`),

  'PixiJS 8': page('PixiJS 8', ['https://cdn.jsdelivr.net/npm/pixi.js@8.6.6/dist/pixi.min.js'], `
(async () => {
  const app = new PIXI.Application();
  await app.init({ width: 640, height: 480, background: '#14213d' });
  document.body.appendChild(app.canvas);
  const box = new PIXI.Graphics().rect(0, 0, 40, 40).fill(0xfca311);
  box.position.set(100, 300); app.stage.addChild(box);
  app.stage.eventMode = 'static'; app.stage.hitArea = app.screen;
  app.stage.on('pointerdown', () => { presses++; });
  const keys = {};
  addEventListener('keydown', (e) => { if (e.key === ' ' && !e.repeat) jumps++; keys[e.key] = true; });
  addEventListener('keyup', (e) => { keys[e.key] = false; });
  app.ticker.add((time) => { if (keys.ArrowLeft) x -= 3 * time.deltaTime; if (keys.ArrowRight) x += 3 * time.deltaTime; box.x = x; say(); });
})();`),

  LittleJS: page('LittleJS', ['https://unpkg.com/littlejsengine@1.9.0/dist/littlejs.min.js'], `
function gameInit() { setCanvasFixedSize(vec2(640, 480)); }
function gameUpdate() {
  if (keyIsDown('ArrowLeft')) x -= 3;
  if (keyIsDown('ArrowRight')) x += 3;
  if (keyWasPressed('Space')) jumps++;
  if (mouseWasPressed(0)) presses++;
  say();
}
function gameRender() { drawRect(vec2(x / 40 - 8, 0), vec2(1), new Color(1, 0.64, 0.07)); }
engineInit(gameInit, gameUpdate, () => {}, gameRender, () => {});`),

  Kontra: page('Kontra', ['https://unpkg.com/kontra@9.0.0/kontra.min.js'], `
const { init, initKeys, initPointer, onPointer, onKey, keyPressed, GameLoop, Sprite } = kontra;
init(); initKeys(); initPointer();
const box = Sprite({ x: 100, y: 300, width: 40, height: 40, color: '#fca311' });
onKey('space', () => { jumps++; });
onPointer('down', () => { presses++; });
GameLoop({
  update() { if (keyPressed('arrowleft')) x -= 3; if (keyPressed('arrowright')) x += 3; box.x = x; say(); },
  render() { box.render(); }
}).start();`, '<canvas width="640" height="480"></canvas>\n'),

  Konva: page('Konva', ['https://unpkg.com/konva@9.3.14/konva.min.js'], `
const stage = new Konva.Stage({ container: 'board', width: 640, height: 480 });
const layer = new Konva.Layer(); stage.add(layer);
layer.add(new Konva.Rect({ width: 640, height: 480, fill: '#14213d' }));
const box = new Konva.Rect({ x: 100, y: 300, width: 40, height: 40, fill: '#fca311' });
layer.add(box);
stage.on('mousedown touchstart', () => { presses++; say(); });
const held = {};
document.addEventListener('keydown', (e) => { if (e.code === 'Space' && !e.repeat) jumps++; held[e.key] = true; });
document.addEventListener('keyup', (e) => { delete held[e.key]; });
new Konva.Animation((frame) => { const d = frame.timeDiff * 0.2; if (held['ArrowLeft']) x -= d; if (held['ArrowRight']) x += d; box.x(x); say(); }, layer).start();`, '<div id="board"></div>\n'),

  Excalibur: page('Excalibur', ['https://unpkg.com/excalibur@0.30.3/build/dist/excalibur.min.js'], `
const game = new ex.Engine({ width: 640, height: 480, backgroundColor: ex.Color.fromHex('#14213d'), suppressPlayButton: true });
const box = new ex.Actor({ x: 100, y: 300, width: 40, height: 40, color: ex.Color.Orange });
game.add(box);
box.on('preupdate', () => {
  box.vel.x = 0;
  if (game.input.keyboard.isHeld(ex.Keys.Left)) box.vel.x = -200;
  if (game.input.keyboard.isHeld(ex.Keys.Right)) box.vel.x = 200;
  if (game.input.keyboard.wasPressed(ex.Keys.Space)) jumps++;
  x = box.pos.x; say();
});
game.input.pointers.primary.on('down', () => { presses++; });
game.start();`),

  'three.js': page('three.js', ['https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'], `
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x14213d);
const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 100); camera.position.z = 8;
const renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.setSize(innerWidth, innerHeight);
document.body.appendChild(renderer.domElement);
const box = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial({ color: 0xfca311 })); scene.add(box);
const keys = {}, clock = new THREE.Clock();
document.addEventListener('keydown', (e) => { if (e.code === 'Space' && !keys.Space) jumps++; keys[e.code] = true; });
document.addEventListener('keyup', (e) => { keys[e.code] = false; });
renderer.domElement.addEventListener('mousedown', () => { presses++; });
(function animate() {
  requestAnimationFrame(animate);
  const d = clock.getDelta() * 200;
  if (keys.ArrowLeft) x -= d;
  if (keys.ArrowRight) x += d;
  box.position.x = x / 100 - 2; say(); renderer.render(scene, camera);
})();`),

  'Babylon.js': page('Babylon.js', ['https://cdn.babylonjs.com/babylon.js'], `
const canvas = document.getElementById('renderCanvas');
const engine = new BABYLON.Engine(canvas, true);
const scene = new BABYLON.Scene(engine);
new BABYLON.FreeCamera('camera', new BABYLON.Vector3(0, 0, -8), scene);
new BABYLON.HemisphericLight('light', new BABYLON.Vector3(0, 1, 0), scene);
const box = BABYLON.MeshBuilder.CreateBox('box', { size: 1 }, scene);
const input = {};
scene.actionManager = new BABYLON.ActionManager(scene);
scene.actionManager.registerAction(new BABYLON.ExecuteCodeAction(BABYLON.ActionManager.OnKeyDownTrigger, (e) => { if (e.sourceEvent.key === ' ' && !input[' ']) jumps++; input[e.sourceEvent.key] = true; }));
scene.actionManager.registerAction(new BABYLON.ExecuteCodeAction(BABYLON.ActionManager.OnKeyUpTrigger, (e) => { input[e.sourceEvent.key] = false; }));
scene.onPointerDown = () => { presses++; };
scene.onBeforeRenderObservable.add(() => {
  const d = engine.getDeltaTime() * 0.2;
  if (input['ArrowLeft']) x -= d;
  if (input['ArrowRight']) x += d;
  box.position.x = x / 100 - 2; say();
});
engine.runRenderLoop(() => scene.render());`, '<canvas id="renderCanvas" style="width: 100%; height: 100vh; display: block"></canvas>\n'),

  PlayCanvas: page('PlayCanvas', ['https://cdn.jsdelivr.net/npm/playcanvas@1.73.2/build/playcanvas.min.js'], `
const canvas = document.getElementById('application');
const app = new pc.Application(canvas, { keyboard: new pc.Keyboard(window), mouse: new pc.Mouse(canvas), touch: 'ontouchstart' in window ? new pc.TouchDevice(canvas) : undefined });
app.setCanvasFillMode(pc.FILLMODE_FILL_WINDOW); app.setCanvasResolution(pc.RESOLUTION_AUTO);
const box = new pc.Entity(); box.addComponent('render', { type: 'box' }); app.root.addChild(box);
const camera = new pc.Entity(); camera.addComponent('camera', { clearColor: new pc.Color(0.08, 0.13, 0.24) }); camera.setPosition(0, 0, 8); app.root.addChild(camera);
if (app.touch) app.touch.on(pc.EVENT_TOUCHSTART, () => { presses++; });
else app.mouse.on(pc.EVENT_MOUSEDOWN, () => { presses++; });
app.on('update', (dt) => {
  if (app.keyboard.isPressed(pc.KEY_LEFT)) x -= 200 * dt;
  if (app.keyboard.isPressed(pc.KEY_RIGHT)) x += 200 * dt;
  if (app.keyboard.wasPressed(pc.KEY_SPACE)) jumps++;
  box.setPosition(x / 100 - 2, 0, 0); say();
});
app.start();`, '<canvas id="application"></canvas>\n')
};
