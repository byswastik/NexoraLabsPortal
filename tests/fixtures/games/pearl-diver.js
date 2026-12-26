title = "PEARL DIVER";

description = `
[Hold] Dive
`;

characters = [
  `
  ll
 llll
llllll
 llll
l l l
`,
  `
 pppp
pppppp
pppppp
p p p
 p p p
`,
];

options = {
  viewSize: { x: 120, y: 90 },
  theme: "pixel",
  isPlayingBgm: true,
  isReplayEnabled: true,
  seed: 7,
};

let diver;
let pearls;
let jellies;
let nextPearl;
let nextJelly;

function update() {
  if (!ticks) {
    diver = { pos: vec(24, 30), vy: 0 };
    pearls = [];
    jellies = [];
    nextPearl = 0;
    nextJelly = 120;
  }
  color("light_blue");
  rect(0, 12, 120, 1);
  if (input.isJustPressed) play("jump");
  diver.vy += (input.isPressed ? 0.07 : -0.06) * difficulty;
  diver.vy *= 0.96;
  diver.pos.y += diver.vy;
  diver.pos.clamp(0, 120, 15, 84);
  nextPearl -= 1;
  if (nextPearl < 0) {
    pearls.push({ pos: vec(124, rnd(22, 80)) });
    nextPearl = rnd(30, 50);
  }
  nextJelly -= difficulty;
  if (nextJelly < 0) {
    jellies.push({ pos: vec(125, rnd(24, 78)), sway: rnd(6) });
    nextJelly = rnd(70, 110);
  }
  color("green");
  char("a", diver.pos);
  if (input.isPressed) particle(diver.pos.x - 3, diver.pos.y, 0.3, 0.5, -PI / 2, 0.4);
  remove(pearls, (p) => {
    p.pos.x -= 0.7 * difficulty;
    color("yellow");
    if (box(p.pos, 4).isColliding.char.a) {
      play("coin");
      addScore(10, p.pos);
      return true;
    }
    return p.pos.x < -4;
  });
  remove(jellies, (j) => {
    j.pos.x -= 0.5 * difficulty;
    j.pos.y += sin(ticks * 0.05 + j.sway) * 0.2;
    color("black");
    if (char("b", j.pos).isColliding.char.a) {
      play("explosion");
      end();
    }
    return j.pos.x < -6;
  });
  document.body.dataset.score = String(score);
  const next = pearls.find((p) => p.pos.x > diver.pos.x - 2);
  document.body.dataset.deeper = next && next.pos.y > diver.pos.y + diver.vy * 14 ? "yes" : "no";
}
