/**
 * The driver of Sunset Micro-Drift in every recording: steers along the racing line, drifts in
 * bends, boosts on straights and counts wall hits. Runs inside the game's page, so it must not
 * use anything from this file. Used by drift-tracks.js, feel-clips.js and capture-previews.js.
 */
export function pilot() {
  /* global car, input, TRACK_WAYPOINTS, nitroCharge */
  clearInterval(window.__nxPilot);
  window.__nxWalls = 0;
  if (!window.__nxWallWrapped) {
    const orig = window.sfxWallHit;
    window.sfxWallHit = (p) => { window.__nxWalls++; return orig(p); };
    window.__nxWallWrapped = true;
  }
  let idx = 0;
  window.__nxPilot = setInterval(() => {
    const n = TRACK_WAYPOINTS.length;
    if (!n) return;
    let best = Infinity;
    for (let k = -6; k <= 12; k++) {
      const j = (idx + k + n) % n;
      const w = TRACK_WAYPOINTS[j];
      const d = (w.x - car.x) ** 2 + (w.y - car.y) ** 2;
      if (d < best) { best = d; idx = j; }
    }
    const look = Math.min(9, 4 + Math.round(car.speed / 120));
    const t = TRACK_WAYPOINTS[(idx + look) % n];
    const far = TRACK_WAYPOINTS[(idx + look + 8) % n];
    let diff = Math.atan2(t.y - car.y, t.x - car.x) - car.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    let bend = Math.atan2(far.y - t.y, far.x - t.x) - Math.atan2(t.y - car.y, t.x - car.x);
    while (bend > Math.PI) bend -= Math.PI * 2;
    while (bend < -Math.PI) bend += Math.PI * 2;
    input.accel = true;
    input.left = diff < -0.06;
    input.right = diff > 0.06;
    input.drift = Math.abs(bend) > 0.55 && car.speed > 200;
    input.brake = Math.abs(diff) > 1.1 && car.speed > 260;
    input.nitro = Math.abs(bend) < 0.15 && Math.abs(diff) < 0.12 && nitroCharge > 40;
  }, 16);
}
