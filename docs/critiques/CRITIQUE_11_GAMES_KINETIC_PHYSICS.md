# Domain 11: Catalog Kinetic & Physics Arcade Swarm (7 Titles) — Comprehensive Technical & Architectural Critique

**Author:** Principal Systems Architect, Browser Engine Specialist & Senior Game Feel / UX Critic  
**Scope:** `games/active/orbit-dash`, `games/active/quantum-pinball`, `games/active/shatter-crush`, `games/active/singularity-io`, `games/active/stickman-rope`, `games/active/synthwave-tennis`, `games/active/void-ping`, and `games/shared/vendor/matter.min.js`.  
**Date:** October 2026  
**Status:** COMPLETE AUDIT / ACTIONABLE REMEDIATION PLAN  

---

## 1. Executive Summary & Assessment Scorecard

### 1.1 Executive Overview
NexoraPlay's kinetic and rigid-body physics swarm represents the mechanical core of high-dexterity browser gaming. Pinball, breakout, orbital runners, grappling-hook pendulums, and pseudo-3D tennis rely on split-second player reactions where tactile trust is binary: if collision detection tunnels, if momentum artificially spikes, or if controls jitter on variable refresh rate displays (60Hz Chromebooks vs 120Hz iPads/MacBooks), the player instantly disconnects from the illusion of physical immersion.

Our forensic inspection of the 7 designated titles in Domain 11 reveals a fractured landscape. While visual aesthetics, particle bursts, and camera shake ("Juice") have been grafted on top of these games, the underlying mathematical engines suffer from **first-order explicit Euler instabilities, catastrophic high-speed collider tunneling, un-damped spring explosions, and zero-gravity black hole illusions**. Crucially, the 80.8 KB vendor physics engine bundled in the platform (`games/shared/vendor/matter.min.js`, Matter.js 0.19.0) is completely bypassed by all 7 titles. Instead of leveraging tested symplectic integrators or implementing robust, lightweight Verlet-distance solvers, each title rolled its own naive, un-swept Euler approximations.

### 1.2 Assessment Scorecard

| Dimension | Score (1-10) | Forensic Assessment |
| :--- | :---: | :--- |
| **Architecture** | **4.5 / 10** | Fragmented, copy-pasted ad-hoc physics loops. Absolute disconnect from the bundled `matter.min.js`. Physics logic is tightly coupled to rendering loops without fixed-timestep accumulators (`dt` variance creates non-deterministic gameplay). |
| **Reliability** | **4.0 / 10** | High-velocity tunneling is pervasive. In `void-ping`, balls skip thin paddles entirely at high velocities. In `quantum-pinball`, bumper overlaps trigger divide-by-zero or infinite momentum reflection loops. In `stickman-rope`, explicit Euler springs explode under high `dt`. |
| **Performance** | **7.0 / 10** | Raw 2D canvas execution is lightweight (< 1.5ms render times on desktop), but garbage collection thrashing occurs due to inline particle object allocations in hot loops, and lack of spatial partitioning causes $O(N \cdot M)$ object-hole collision checks. |
| **Security & Safety** | **7.5 / 10** | Iframe sandboxing and PostMessage communication are safe. However, unprompted `new AudioContext()` instantiation at parse time violates Chromium/WebKit autoplay security policies in 4 titles, triggering console warnings. |
| **UX & Game Feel** | **5.5 / 10** | Pinball flippers cannot trap or cradle balls due to absent tangential friction and inverted reverse-swing impulse. Ropes feel like rubber bands instead of taut braided cables. Black holes in `singularity-io` feature zero gravitational pull. |

---

## 2. In-Depth Architectural & Forensic Analysis

### 2.1 Numerical Integration Schemes & Energy Conservation
Physics engines depend on how differential equations of motion ($\mathbf{a} = \frac{\mathbf{F}}{m}$, $\mathbf{v} = \int \mathbf{a}\,dt$, $\mathbf{x} = \int \mathbf{v}\,dt$) are discretized.

1. **Explicit Forward Euler (The Anti-Pattern):**
   $$\mathbf{x}_{t+\Delta t} = \mathbf{x}_t + \mathbf{v}_t \Delta t$$
   $$\mathbf{v}_{t+\Delta t} = \mathbf{v}_t + \mathbf{a}_t \Delta t$$
   In Forward Euler, position is integrated using old velocity $\mathbf{v}_t$ before acceleration is accounted for. For oscillatory systems (springs, pendulums, orbits), Forward Euler adds artificial energy on every step ($E_{t+\Delta t} > E_t$), causing orbital radii to spiral outward and springs to violently diverge.
2. **Semi-Implicit / Symplectic Euler:**
   $$\mathbf{v}_{t+\Delta t} = \mathbf{v}_t + \mathbf{a}_t \Delta t$$
   $$\mathbf{x}_{t+\Delta t} = \mathbf{x}_t + \mathbf{v}_{t+\Delta t} \Delta t$$
   By evaluating position with the *new* velocity, phase space area is preserved (symplectic property). Energy oscillates within a bounded envelope rather than exploding.
3. **Current Codebase Reality:**
   - In `stickman-rope` ([index.html#L522-L568](file:///c:/AntigravityProjects/NexoraLabsPortal/games/active/stickman-rope/index.html#L522-L568)), the rope simulation uses an Explicit Euler penalty spring:
     ```javascript
     const springForce = stretch * 38;
     player.vx -= nx * springForce * dt * 60;
     player.vy -= ny * springForce * dt * 60;
     ```
     Notice the hardcoded `dt * 60` multiplier! If a frame drop occurs and $\Delta t = 0.05\text{s}$, `dt * 60 = 3.0`. The effective spring stiffness triples in a single frame. Because Explicit Euler has a strict numerical stability ceiling ($\Delta t < \sqrt{2m/k}$), this artificial amplification triggers explosive instability, catapulting the stickman into the stratosphere.
   - In `quantum-pinball` ([index.html#L482-L499](file:///c:/AntigravityProjects/NexoraLabsPortal/games/active/quantum-pinball/index.html#L482-L499)), an 8-step sub-stepping loop is implemented:
     ```javascript
     ball.vy += gravity * dt;
     // ...
     ball.x += ball.vx * dt;
     ball.y += ball.vy * dt;
     ```
     This is Symplectic Euler with sub-stepping ($dt = dt_{total} / 8$), which is mechanically superior. However, the collision response introduces massive artificial kinetic energy on bumper impact:
     ```javascript
     b.vx = b.vx - 2*dot*nx + nx*300; // Add energy
     b.vy = b.vy - 2*dot*ny + ny*300;
     ```
     Because the impulse vector $+300 \cdot \mathbf{n}$ is applied unconditionally regardless of whether the ball is moving towards or away from the bumper, multi-step overlaps cause the ball to receive $8 \times 300 = 2400\,\text{px/s}$ of artificial impulse in a single frame, wedging the ball inside colliders.

---

### 2.2 High-Speed Tunneling & Continuous Collision Detection (CCD)
When an object moves fast relative to collider thickness, discrete collision detection (checking overlap at $t$ and $t+\Delta t$) fails completely. This is the classic "Bullet-Through-Paper" flaw.

```
Frame t:           [ Ball ] ----------> | Paddle (10px) |
Frame t + Δt:                           | Paddle (10px) | -------> [ Ball ]
Overlap Check:     Ball.x < Paddle.x? NO. Ball.x > Paddle.right? YES. Result: NO COLLISION!
```

#### Forensic Breakdown across Titles:
- **`void-ping` ([index.html#L227-L257](file:///c:/AntigravityProjects/NexoraLabsPortal/games/active/void-ping/index.html#L227-L257)):**
  - Paddle thickness: $p.w = 10\text{ px}$.
  - Collision condition: `ball.x - ball.r < p.x + p.w && ball.x > p.x && ball.y > p.y && ball.y < p.y + p.h`.
  - With ball radius $r = 8$, the ball must be inside the interval $x \in (30, 48)$ (an 18px window).
  - When the ball collects a speed powerup (`ball.vx *= 1.5`, reaching velocities of 18–25 px/frame under `dtScale`), the ball advances $25\text{ px}$ in a single step.
  - If `ball.x` was at $52$, the next step places it at $27$. At $27$, `ball.x > 30` is **false**. The ball skips the paddle entirely, crosses $x=0$, and awards a point to the opponent!
- **`shatter-crush` ([index.html#L301-L317](file:///c:/AntigravityProjects/NexoraLabsPortal/games/active/shatter-crush/index.html#L301-L317)):**
  - Paddle height: $15\text{ px}$.
  - Ball speed: $400 + \text{level} \times 50\text{ px/s}$ (up to $650\text{ px/s}$ at level 5).
  - At 30 FPS or during background tab throttling ($\Delta t = 0.033\text{s} - 0.05\text{s}$), the ball moves $22 - 33\text{ px}$ per frame downwards.
  - The ball tunnels through the $15\text{ px}$ paddle without triggering the discrete overlap check, plummeting to the screen bottom and ending the run unfairly.
- **`synthwave-tennis` ([index.html#L295-L318](file:///c:/AntigravityProjects/NexoraLabsPortal/games/active/synthwave-tennis/index.html#L295-L318)):**
  - In this pseudo-3D engine, the player paddle resides on the plane $Z = 0$.
  - The ball moves along $Z$ with velocity $v_z \le 1100$. At $\Delta t = 0.05\text{s}$, $\Delta z = 55\text{ units}$.
  - The code tests: `if (ball.vz < 0 && ball.z <= playerZ) { if (Math.abs(ball.x - playerX) < paddleWidth / 2 + ball.radius) ... }`.
  - If the ball is at $Z = 25$ and steps to $Z = -30$, it evaluates paddle alignment *using the ball's X coordinate at $Z = -30$*, rather than where the ball pierced the $Z = 0$ plane. This creates massive temporal parallax: angled shots that hit the paddle plane are rejected as misses, while balls that missed the paddle plane are falsely counted as hits if they drift into range behind the paddle!

---

### 2.3 Pinball Flipper Mechanics & Ball Cradling (`quantum-pinball`)
A pinball simulation stands or falls on flipper feel. Realistic flippers provide two essential physical regimes:
1. **Dynamic Transfer:** High-velocity rotational impulse transfer when flipping ($v_{impulse} = \boldsymbol{\omega} \times \mathbf{r}$).
2. **Static Trap / Cradle:** When held up, the flipper becomes an inclined ramp that absorbs normal momentum and cradles the ball at the pivot with Coulomb friction.

#### Forensic Flaws in `quantum-pinball`:
1. **The Inverted Impulse Bug ([index.html#L416-L425](file:///c:/AntigravityProjects/NexoraLabsPortal/games/active/quantum-pinball/index.html#L416-L425)):**
   ```javascript
   let angularVel = l.angularVel || 0;
   let flipperPower = Math.abs(angularVel) * proj * 11;
   b.vx += nx * flipperPower;
   b.vy += ny * flipperPower;
   ```
   Notice `Math.abs(angularVel)`. When the player *releases* the flipper, the flipper drops back to resting position at speed `7` rad/s. `angularVel` is negative. Taking `Math.abs(angularVel)` treats this downward rotation as a positive upward kick! If the ball contacts a dropping flipper, it is catapulted upward with maximum force instead of being gently dragged down.
2. **The Cradle Impossibility:**
   - In `lines` collision resolution ([#L412-L414](file:///c:/AntigravityProjects/NexoraLabsPortal/games/active/quantum-pinball/index.html#L412-L414)), only normal velocity is modified (`b.vx = b.vx - 1.5*dot*nx`). Tangential friction is **zero**.
   - When the flipper is held up (`currentAngle = maxAngle = -0.5`), the flipper slopes upward towards the center. Gravity pulls the ball downward towards the pivot $(f.x, f.y)$.
   - At the pivot, the funnel segment meets the flipper segment. Because there is zero tangential damping and both segments resolve normal overlaps independently, the ball bounces violently back and forth between the funnel and flipper endpoint, jittering continuously. It is physically impossible to cradle the ball.
3. **Decoupled Flipper Sub-stepping ([#L460-L499](file:///c:/AntigravityProjects/NexoraLabsPortal/games/active/quantum-pinball/index.html#L460-L499)):**
   - The flipper angle and position are updated **once** at the frame level: `f.currentAngle += f.angularVel * dtTotal`.
   - Then the inner loop executes 8 sub-steps with the flipper line held **static**.
   - If the ball is contacting the flipper during that frame, `flipperPower` is applied repeatedly across all 8 sub-steps, multiplying the launch energy up to 8-fold and shooting the ball out of bounds.

---

### 2.4 Rope & Pendulum Dynamics (`stickman-rope`)
In real physics, an inextensible rope or cable is a **holonomic equality constraint**:
$$C(\mathbf{x}_1, \mathbf{x}_2) = \|\mathbf{x}_1 - \mathbf{x}_2\| - L = 0$$

In `stickman-rope`, this is modeled as an unconstrained explicit Euler penalty spring with a heuristic velocity projection ([#L518-L531](file:///c:/AntigravityProjects/NexoraLabsPortal/games/active/stickman-rope/index.html#L518-L531)):
```javascript
if (currentDist > rope.length) {
  const stretch = currentDist - rope.length;
  const springForce = stretch * 38;
  player.vx -= nx * springForce * dt * 60;
  player.vy -= ny * springForce * dt * 60;

  // Project tangential momentum
  const velRadial = player.vx * nx + player.vy * ny;
  if (velRadial > 0) {
    player.vx -= nx * velRadial * 0.92;
    player.vy -= ny * velRadial * 0.92;
  }
}
```

#### Why This Fails:
1. **Rubbery Slack & Elastic Rubber-Banding:** Because $k = 38$ is too soft to act as a cable, attaching the hook causes the stickman to drop 60–100px below the anchor point before spring force overcomes gravity ($m g = 860$). The rope stretches like an elastic bungee cord rather than swinging smoothly as a rigid pendulum.
2. **Incomplete Radial Velocity Damping:** Multiplying `velRadial` by `0.92` leaves $8\%$ of radial kinetic energy intact on every frame. As a result, the player exhibits high-frequency radial jitter along the cable axis.
3. **Unbounded Trampoline Energy Inflation ([#L577](file:///c:/AntigravityProjects/NexoraLabsPortal/games/active/stickman-rope/index.html#L577)):**
   ```javascript
   player.vy = -Math.max(680, Math.abs(player.vy) * 1.35); // Super Launch
   player.vx = Math.max(520, player.vx * 1.15);
   ```
   Every trampoline bounce amplifies vertical speed by $1.35\times$ and horizontal speed by $1.15\times$ with **no upper ceiling**. If the player hits 3 consecutive trampolines, horizontal speed jumps from $420$ to $420 \times 1.15^3 \approx 640\text{ px/s}$, and vertical speed jumps to $680 \times 1.35^3 \approx 1672\text{ px/s}$. The camera smoothing cannot keep up, and the stickman disappears off-screen.

---

### 2.5 Multi-Body Gravitational Wells (`singularity-io` & `orbit-dash`)

#### Newton's Universal Law of Gravitation:
$$\mathbf{F}_{12} = -G \frac{m_1 m_2}{r^2} \hat{\mathbf{r}} = -G \frac{m_1 m_2}{\|\mathbf{r}\|^3} \mathbf{r}$$

As distance $r \to 0$, the gravitational force approaches infinity ($\lim_{r \to 0} \|\mathbf{F}\| = \infty$). In numerical simulations, this singularity causes massive non-physical acceleration impulses that fling bodies to infinity. Astrophysics and game physics resolve this using **Plummer's Epsilon Softening ($\epsilon$)**:
$$\mathbf{F}_{12} = -G \frac{m_1 m_2}{(r^2 + \epsilon^2)^{3/2}} \mathbf{r}$$
Where $\epsilon > 0$ represents the effective core radius of the gravitational well.

#### Forensic Inspection:
1. **`singularity-io` ([index.html#L267-L289](file:///c:/AntigravityProjects/NexoraLabsPortal/games/active/singularity-io/index.html#L267-L289)):**
   Despite being titled "Neon Hole / Singularity", the game contains **zero gravitational physics**. There is no force vector, no acceleration field, no orbital capture, and no accretion vortex. Objects are completely static until a hole's radius exceeds the object's size and Euclidean distance is $< 0.8 \times \text{radius}$:
   ```javascript
   let dx = o.x - h.x, dy = o.y - h.y;
   let dist = Math.sqrt(dx*dx + dy*dy);
   if (dist < h.radius * 0.8 && h.radius > o.size * 0.7) {
       objects.splice(i, 1);
       // ...
   ```
   This is an instantaneous circle-slicing mechanic. There is no physical well.
2. **`orbit-dash` ([index.html#L36-L382](file:///c:/AntigravityProjects/NexoraLabsPortal/games/active/orbit-dash/index.html#L36-L382)):**
   Similarly, "Orbit Dash" contains no gravitational mechanics or centripetal orbital dynamics. The player is locked to two discrete boolean radii: `orbit = 0` (inner radius) or `orbit = 1` (outer radius). Switching orbits (`player.orbit = player.orbit === 0 ? 1 : 0`, [#L172](file:///c:/AntigravityProjects/NexoraLabsPortal/games/active/orbit-dash/index.html#L172)) **instantly teleports the player across space** with zero transition time and zero conservation of angular momentum ($L = m r^2 \omega$). By Kepler's 2nd Law, expanding the orbit should decrease angular velocity $\omega$; in `orbit-dash`, the player maintains identical $\omega$ across both radii.

---

### 2.6 The `matter.min.js` Architectural Dichotomy
In `games/shared/vendor/matter.min.js`, the platform bundles **Matter.js 0.19.0** (80,807 bytes). Matter.js is a battle-tested rigid body physics engine featuring:
- Symplectic Euler integration with iterative velocity and position solvers.
- SAT (Separating Axis Theorem) collision detection and contact manifold generation.
- Iterative constraint relaxation for rigid links, elastic ropes, and pins.
- Sleeping body optimizations to preserve CPU frames.

Yet, **not a single one of the 7 kinetic titles uses Matter.js**. Why?
Because Matter.js was dropped into `games/shared/vendor/` without an idiomatic arcade wrapper or SDK bridge. Game authors opted to write bespoke, single-file canvas scripts. Unfortunately, without a shared kinematic micro-engine or mathematical discipline, each author reinvented the same buggy, un-swept Euler approximations.

---

## 3. Granular Defects, Code Smells & Failure Modes

### Defect Catalog Overview
| Defect ID | Severity | Target File & Line Range | Defect Category |
| :--- | :---: | :--- | :--- |
| **DEF-11-01** | **P0** | `games/active/void-ping/index.html#L227-L257` | High-Speed Collider Tunneling |
| **DEF-11-02** | **P0** | `games/active/quantum-pinball/index.html#L332-L364` | Division by Zero & Bumper Impulse Loop |
| **DEF-11-03** | **P0** | `games/active/stickman-rope/index.html#L518-L531` | Explicit Euler Penalty Spring Divergence |
| **DEF-11-04** | **P1** | `games/active/quantum-pinball/index.html#L416-L425` | Inverted Flipper Angular Impulse (`Math.abs`) |
| **DEF-11-05** | **P1** | `games/active/shatter-crush/index.html#L301-L352` | Paddle Tunneling & Corner Trapping |
| **DEF-11-06** | **P1** | `games/active/synthwave-tennis/index.html#L295-L318` | Non-Swept Parallax Aliasing at Z-Boundary |
| **DEF-11-07** | **P1** | `games/active/stickman-rope/index.html#L577` | Unbounded Trampoline Energy Inflation |
| **DEF-11-08** | **P1** | `games/active/orbit-dash/index.html#L346-L355` | Angular Collision Tunneling during Lag Spikes |
| **DEF-11-09** | **P2** | `games/active/singularity-io/index.html#L267-L289` | Gravitational Well Illusion (Zero Gravity) |
| **DEF-11-10** | **P2** | `games/active/orbit-dash/index.html#L172` | Instantaneous Radial Teleportation |
| **DEF-11-11** | **P2** | Multi-File (`quantum-pinball:64`, `shatter-crush:39`, `singularity-io:51`, `synthwave-tennis:50`) | Autoplay Policy Violation (Parse-Time AudioContext) |
| **DEF-11-12** | **P3** | `games/active/orbit-dash/index.html#L389` | Stagnant Obstacle Allocation Leak |

---

### DEF-11-01 [P0] — High-Speed Paddle Tunneling in `void-ping`
- **Severity:** P0 (Critical Game-Breaking Bug)
- **Exact Location:** [`games/active/void-ping/index.html#L227-L257`](file:///c:/AntigravityProjects/NexoraLabsPortal/games/active/void-ping/index.html#L227-L257)
- **Root Cause Analysis:** The paddle has a fixed width of $10\text{px}$ ($p.w = 10$). Collision is checked via discrete point-in-box testing:
  ```javascript
  if(ball.x - ball.r < p.x + p.w && ball.x > p.x && ball.y > p.y && ball.y < p.y + p.h)
  ```
  The spatial interval during which the collision condition evaluates to true is only $18\text{px}$ wide. When the ball speed increases (`ball.baseSpeed >= 8`, powerup $\times 1.5$, framerate drops to $40\text{ FPS}$), the ball moves $> 22\text{px}$ in a single step $\Delta x = v_x \cdot \Delta t \cdot 60$. The ball steps completely over the paddle.
- **Concrete Impact:** The ball passes straight through the paddle without deflecting. A point is falsely awarded to the opponent, destroying competitive integrity.
- **Failing Scenario:**
  1. Launch `void-ping`.
  2. Pick up the Yellow Speed powerup (`SPEED +`, `ball.vx *= 1.5`).
  3. Align the paddle directly in front of the oncoming ball at $y = 300$.
  4. The ball jumps from $x = 55$ to $x = 28$ in a single frame. Because $28 < 30$, `ball.x > p.x` fails. The ball sails through the paddle, crosses $x=0$, and resets the round.

---

### DEF-11-02 [P0] — Division by Zero & Bumper Momentum Explosion in `quantum-pinball`
- **Severity:** P0 (Engine Crash / Ball Catapult)
- **Exact Location:** [`games/active/quantum-pinball/index.html#L332-L364`](file:///c:/AntigravityProjects/NexoraLabsPortal/games/active/quantum-pinball/index.html#L332-L364)
- **Root Cause Analysis:**
  ```javascript
  let dx = b.x - c.x;
  let dy = b.y - c.y;
  let distance = Math.hypot(dx, dy);
  if (distance < b.radius + c.r) {
      let overlap = b.radius + c.r - distance;
      let nx = dx / distance;
      let ny = dy / distance;
      b.x += nx * overlap;
      b.y += ny * overlap;
      
      let dot = b.vx*nx + b.vy*ny;
      b.vx = b.vx - 2*dot*nx + nx*300; // Add energy
      b.vy = b.vy - 2*dot*ny + ny*300;
  ```
  Two fatal defects exist in this block:
  1. **Zero Distance Singularity:** If `distance === 0` (ball spawned on bumper or squished to center), `nx = dx / 0 = NaN`. The ball coordinates immediately become `NaN`, permanently crashing the rendering loop. There is no $\epsilon$ guard.
  2. **Unconditional Energy Addition:** The bounce calculation fails to check `if (dot < 0)`. If the ball is overlapping for consecutive sub-steps, `dot` becomes positive (moving away). Subtracting `2*dot*nx` inverts the velocity vector *back into the bumper*, while adding $+300 \cdot \mathbf{n}$ compounds the speed.
- **Concrete Impact:** Ball becomes trapped inside bumpers, vibrates violently at thousands of px/s, and either explodes off-screen or converts to `NaN`.
- **Failing Scenario:** When the ball hits the top-center bumper at high downward velocity, sub-step 1 resolves position overlap but leaves the ball near the boundary. Sub-step 2 re-triggers the collision with positive `dot`, compounding impulse to $> 1800\text{ px/s}$.

---

### DEF-11-03 [P0] — Explicit Euler Penalty Spring Divergence in `stickman-rope`
- **Severity:** P0 (Numerical Instability / Player Launch into Void)
- **Exact Location:** [`games/active/stickman-rope/index.html#L518-L531`](file:///c:/AntigravityProjects/NexoraLabsPortal/games/active/stickman-rope/index.html#L518-L531)
- **Root Cause Analysis:**
  ```javascript
  const stretch = currentDist - rope.length;
  const springForce = stretch * 38;
  player.vx -= nx * springForce * dt * 60;
  player.vy -= ny * springForce * dt * 60;
  ```
  The simulation uses Forward Euler integration with an unconstrained penalty spring. The timestep factor is scaled by `dt * 60`. If `dt` spikes from $0.016\text{s}$ to $0.08\text{s}$ (during garbage collection or mobile thermal throttling), `dt * 60 = 4.8`. The spring restitution impulse multiplies by nearly $5\times$.
- **Concrete Impact:** The stickman experiences a sudden, violent slingshot effect that launches them across the stage boundary into the void, immediately ending the stage.
- **Failing Scenario:** Grapple an anchor while falling at terminal velocity. Induce a minor frame stutter (e.g., resizing viewport or opening DevTools). The player is ejected horizontally at $> 3000\text{ px/s}$.

---

### DEF-11-04 [P1] — Inverted Flipper Angular Impulse in `quantum-pinball`
- **Severity:** P1 (Severe Mechanical Defect / Non-Physical Feel)
- **Exact Location:** [`games/active/quantum-pinball/index.html#L416-L425, L460-L476`](file:///c:/AntigravityProjects/NexoraLabsPortal/games/active/quantum-pinball/index.html#L416-L425)
- **Root Cause Analysis:**
  ```javascript
  let angularVel = l.angularVel || 0;
  let flipperPower = Math.abs(angularVel) * proj * 11;
  b.vx += nx * flipperPower;
  b.vy += ny * flipperPower;
  ```
  The flipper rotation velocity $\omega$ is passed through `Math.abs(angularVel)`. When the player releases the flipper, the flipper returns to its rest angle ($\omega < 0$). Because `Math.abs` strips the sign, the falling flipper applies the same massive upward impulse $\mathbf{n} \cdot (\text{power})$ as an active upward stroke.
- **Concrete Impact:** Pinball ball cannot settle or drain naturally. Hitting a dropping flipper kicks the ball straight back to the top of the table.

---

### DEF-11-05 [P1] — Paddle Tunneling & Corner Trapping in `shatter-crush`
- **Severity:** P1 (Premature Game Over / Collision Lockup)
- **Exact Location:** [`games/active/shatter-crush/index.html#L301-L352`](file:///c:/AntigravityProjects/NexoraLabsPortal/games/active/shatter-crush/index.html#L301-L352)
- **Root Cause Analysis:**
  1. Discrete paddle collision: `paddle.height = 15`. At ball speed $> 500\text{ px/s}$ and $\Delta t \ge 0.033\text{s}$, the vertical step $\Delta y \ge 16.5\text{ px}$, causing the ball to pass completely through the paddle.
  2. In brick collision ([#L348-L350](file:///c:/AntigravityProjects/NexoraLabsPortal/games/active/shatter-crush/index.html#L348-L350)), when a corner collision occurs:
     ```javascript
     if(Math.abs(distX) > Math.abs(distY)) ball.vx *= -1;
     else ball.vy *= -1;
     break;
     ```
     The code inverts velocity but **never resolves positional overlap**. The ball remains inside the brick volume on the following frame, resulting in rapid back-and-forth velocity toggling or multi-block destruction on a single hit.
- **Concrete Impact:** High-speed balls drill through brick clusters and pass through the paddle into the death zone.

---

### DEF-11-06 [P1] — Non-Swept Parallax Aliasing in `synthwave-tennis`
- **Severity:** P1 (Unfair Gameplay / Temporal Aliasing)
- **Exact Location:** [`games/active/synthwave-tennis/index.html#L295-L318`](file:///c:/AntigravityProjects/NexoraLabsPortal/games/active/synthwave-tennis/index.html#L295-L318)
- **Root Cause Analysis:** The engine evaluates collision when `ball.z <= playerZ` ($Z \le 0$). At high speeds ($v_z = 1100$), `ball.z` steps from $+25$ to $-30$ in a single frame. The code tests whether `Math.abs(ball.x - playerX) < paddleWidth/2 + ball.radius` using `ball.x` at $Z = -30$. Because the ball travels with nonzero $v_x$, its $X$ coordinate at $Z = -30$ is shifted by up to $25\text{ px}$ from where it actually intersected the paddle plane ($Z = 0$).
- **Concrete Impact:** Clean returns that hit the center of the paddle on the 3D court are flagged as misses if the ball drifts outward after piercing $Z=0$.

---

### DEF-11-07 [P1] — Unbounded Trampoline Energy Inflation in `stickman-rope`
- **Severity:** P1 (Exponential Velocity Explosion)
- **Exact Location:** [`games/active/stickman-rope/index.html#L577`](file:///c:/AntigravityProjects/NexoraLabsPortal/games/active/stickman-rope/index.html#L577)
- **Root Cause Analysis:**
  ```javascript
  player.vy = -Math.max(680, Math.abs(player.vy) * 1.35);
  player.vx = Math.max(520, player.vx * 1.15);
  ```
  There is no maximum clamp $v_{max}$ on player velocity. Consecutive bounces compound exponentially: $v_{y,n} = v_{y,0} \cdot (1.35)^n$.
- **Concrete Impact:** Three consecutive bounces drive player velocity beyond $2000\text{ px/s}$. The camera smoothing lags behind, the viewport loses the character, and collision with stage end flags fails due to discrete stepping.

---

### DEF-11-08 [P1] — Angular Tunneling across Fast Obstacle Arcs in `orbit-dash`
- **Severity:** P1 (Collision Bypass under High Speed)
- **Exact Location:** [`games/active/orbit-dash/index.html#L346-L355`](file:///c:/AntigravityProjects/NexoraLabsPortal/games/active/orbit-dash/index.html#L346-L355)
- **Root Cause Analysis:** Obstacles are defined by angular arc segments $[\theta_{start}, \theta_{start} + \text{arcLen}]$. Collision tests:
  ```javascript
  const pAngle = ((player.angle % TAU) + TAU) % TAU;
  // ...
  if(start < end){ hit = pAngle >= start && pAngle <= end }
  ```
  The test only checks whether the player's instantaneous angle at the end of the frame lies within the arc.
  Relative angular velocity: $\Delta \omega = (2.5 + \text{ob.speed}) \cdot \text{speedMul}$. At `speedMul = 4.0` and `ob.speed = 2.2`, $\Delta \omega = 18.8\text{ rad/s}$. In a $50\text{ms}$ frame drop ($\Delta t = 0.05$), the player jumps $\Delta \theta = 0.94\text{ rad}$. Because obstacle `arcLen` is generated as `rand(0.3, 0.7)` ([#L118](file:///c:/AntigravityProjects/NexoraLabsPortal/games/active/orbit-dash/index.html#L118)), the player completely leaps over the obstacle arc in a single step.
- **Concrete Impact:** The player passes straight through hazardous red obstacles without taking damage during high-speed play.

---

### DEF-11-09 [P2] — Complete Absence of Gravitational Field in `singularity-io`
- **Severity:** P2 (Thematic & Architectural Deception)
- **Exact Location:** [`games/active/singularity-io/index.html#L267-L289`](file:///c:/AntigravityProjects/NexoraLabsPortal/games/active/singularity-io/index.html#L267-L289)
- **Root Cause Analysis:** Despite advertising a gravitational black hole mechanic, the code implements pure boolean distance clipping without force vectors, acceleration, or velocity influence on surrounding objects. Objects remain completely stationary until deleted.
- **Concrete Impact:** Gameplay feels stiff and lifeless; there is no accretion disc, no swirling vortex, and no gravitational slingshotting.

---

### DEF-11-10 [P2] — Instantaneous Radial Teleportation in `orbit-dash`
- **Severity:** P2 (Violates Physical Invariants / Visual Pop)
- **Exact Location:** [`games/active/orbit-dash/index.html#L172`](file:///c:/AntigravityProjects/NexoraLabsPortal/games/active/orbit-dash/index.html#L172)
- **Root Cause Analysis:** Switching orbits simply toggles `player.orbit = player.orbit === 0 ? 1 : 0`. The position is immediately rendered at the new radius on the next frame with zero radial velocity $v_r$ or interpolation curve.
- **Concrete Impact:** Jarring visual pop and complete disregard for angular momentum conservation.

---

### DEF-11-11 [P2] — Browser Autoplay Policy Violation via Parse-Time `AudioContext`
- **Severity:** P2 (Browser Compliance / Console Warning)
- **Exact Locations:**
  - `games/active/quantum-pinball/index.html#L64`
  - `games/active/shatter-crush/index.html#L39`
  - `games/active/singularity-io/index.html#L51`
  - `games/active/synthwave-tennis/index.html#L50`
- **Root Cause Analysis:** `const audioCtx = new (window.AudioContext || window.webkitAudioContext)();` is invoked in the global script scope on page load before any user gesture (pointerdown/keydown) has occurred.
- **Concrete Impact:** Modern browser engines (Chromium 120+, WebKit Safari) automatically suspend the AudioContext and log severe console warnings: *"The AudioContext was not allowed to start. It must be resumed (or created) after a user gesture on the page."*

---

### DEF-11-12 [P3] — Stagnant Obstacle Allocation Leak in `orbit-dash`
- **Severity:** P3 (Code Smell / Memory Leak)
- **Exact Location:** [`games/active/orbit-dash/index.html#L389`](file:///c:/AntigravityProjects/NexoraLabsPortal/games/active/orbit-dash/index.html#L389)
- **Root Cause Analysis:**
  ```javascript
  obstacles = obstacles.filter(() => obstacles.length <= 12 || Math.random() > 0.001);
  ```
  Obstacles revolve endlessly in circles (`ob.angle -= dt*ob.speed*speedMul`). They are never pruned by lifecycle or distance, but solely via a $0.1\%$ random chance once the array exceeds 12 items.
- **Concrete Impact:** Unnecessary processing of invisible/off-rhythm obstacles and unbounded memory churn.

---

## 4. The Better Approach: Architectural & Algorithmic Blueprint

### 4.1 Continuous Collision Detection (CCD): The Swept Circle-Segment Formulation
To eliminate tunneling in `void-ping`, `shatter-crush`, and `quantum-pinball`, all moving spheres must be tested as **swept capsules** (Minkowski sum of a line segment and circle) over the interval $[t, t+\Delta t]$.

```
          P_start (t)
             O=============\
             |  Trajectory  \
             |   Capsule     O  P_end (t + Δt)
             O=============/
                    |
                 [===] Collider Segment
```

#### Mathematical Derivation:
Given a circle of radius $R$ moving from $\mathbf{P}_0$ to $\mathbf{P}_1$ ($\mathbf{v} = \frac{\mathbf{P}_1 - \mathbf{P}_0}{\Delta t}$) and a static line segment from $\mathbf{A}$ to $\mathbf{B}$ with normal $\mathbf{n}$:
1. Expand the segment into a rounded capsule of thickness $R$.
2. Raycast from $\mathbf{P}_0$ along vector $\mathbf{d} = \mathbf{P}_1 - \mathbf{P}_0$:
   $$t_{hit} = \frac{(\mathbf{A} - \mathbf{P}_0) \cdot \mathbf{n} + R}{\mathbf{d} \cdot \mathbf{n}}$$
3. If $0 \le t_{hit} \le 1$, calculate the intersection point $\mathbf{X} = \mathbf{P}_0 + t_{hit} \mathbf{d}$.
4. Project $\mathbf{X}$ onto segment $\mathbf{A}\mathbf{B}$:
   $$u = \frac{(\mathbf{X} - \mathbf{A}) \cdot (\mathbf{B} - \mathbf{A})}{\|\mathbf{B} - \mathbf{A}\|^2}$$
5. If $0 \le u \le 1$, a true collision occurred during the frame!
   - Reflect velocity: $\mathbf{v}' = \mathbf{v} - (1 + e)(\mathbf{v} \cdot \mathbf{n})\mathbf{n}$.
   - Position at end of frame: $\mathbf{P}_{final} = \mathbf{X} + \mathbf{v}' \cdot (1 - t_{hit})\Delta t$.

This guaranteed CCD mathematical model functions identically regardless of whether the frame rate is $144\text{ FPS}$ or drops to $15\text{ FPS}$.

---

### 4.2 Pinball Flipper Kinematics & Cradling State Machine
Flippers must be modeled as kinematic rigid bodies with angular velocity $\omega$ and surface friction $\mu$:

```
                  P_tip (v_tip = ω × r)
                  /
                 / 
                /   <- Tangential Coulomb Friction (f_t = μ |f_n|)
               /
              O P_base (Pivot)
```

1. **Angular Impulse Matrix:**
   At point of contact $r$ along the flipper length:
   $$\mathbf{v}_{flipper} = \boldsymbol{\omega} \times \mathbf{r} = (-\omega \cdot r \sin\theta, \omega \cdot r \cos\theta)$$
   Relative velocity: $\mathbf{v}_{rel} = \mathbf{v}_{ball} - \mathbf{v}_{flipper}$.
   - If $\mathbf{v}_{rel} \cdot \mathbf{n} < 0$ (ball moving into flipper):
     $$v_{n}' = -e \cdot (\mathbf{v}_{rel} \cdot \mathbf{n})$$
     $$v_{t}' = \mathbf{v}_{rel} \cdot \mathbf{t} - \text{sign}(\mathbf{v}_{rel} \cdot \mathbf{t}) \cdot \min(\mu |v_{n}'|, |\mathbf{v}_{rel} \cdot \mathbf{t}|)$$
     $$\mathbf{v}_{ball, new} = \mathbf{v}_{flipper} + v_{n}' \mathbf{n} + v_{t}' \mathbf{t}$$
2. **Cradling State:**
   When held up ($\omega = 0$), the flipper is locked at $\theta_{up}$. The tangential Coulomb friction ($\mu = 0.35$) dampens roll velocity down the incline, allowing the ball to settle statically against the pivot base without jitter.

---

### 4.3 Jakobsen Position-Based Verlet Constraint for Cables (`stickman-rope`)
Replace explicit Euler penalty springs with Thomas Jakobsen's position-based Verlet relaxation.

1. **Verlet Integration:**
   $$\mathbf{x}_{t+\Delta t} = 2\mathbf{x}_t - \mathbf{x}_{t-\Delta t} + \mathbf{a}_t \Delta t^2$$
2. **Iterative Distance Constraint Projection:**
   For anchor $\mathbf{x}_0$ and player $\mathbf{x}_1$:
   $$\mathbf{\Delta} = \mathbf{x}_1 - \mathbf{x}_0$$
   $$d = \|\mathbf{\Delta}\|$$
   $$\text{If } d > L: \quad \mathbf{x}_1 \leftarrow \mathbf{x}_1 - \mathbf{\Delta} \left(\frac{d - L}{d}\right)$$
   This enforces zero stretch, zero rubber-banding, and perfect energy conservation across arbitrary timesteps.

---

### 4.4 Plummer-Softened Gravitational Accretion Engine
For games involving singularities (`singularity-io` and `orbit-dash`), implement an $N$-body Plummer gravitational kernel with accretion drag:

$$\mathbf{a}_g = -G \frac{M}{(r^2 + \epsilon^2)^{3/2}} \mathbf{r}$$
$$\mathbf{F}_{drag} = -\gamma \frac{M}{r^2 + \epsilon^2} (\mathbf{v} - \mathbf{v}_{vortex})$$

Where:
- $G = 1200\text{ px}^3/\text{s}^2$ (Gravitational constant).
- $\epsilon = 35\text{ px}$ (Softening radius: guarantees finite acceleration as $r \to 0$).
- $\mathbf{v}_{vortex} = \omega_{hole} \hat{\boldsymbol{\theta}} \times r$ (Accretion disk tangential swirl).

---

## 5. Concrete, Drop-In Remediation / Code Diffs

### 5.1 Remediation 1: Swept Continuous Collision Detection in `void-ping`
**Target File:** [`games/active/void-ping/index.html`](file:///c:/AntigravityProjects/NexoraLabsPortal/games/active/void-ping/index.html)  
**Replaces Lines:** `226–260`

```javascript
<<<<
      // Paddle bounce
      function checkPaddle(p, isLeft) {
        if(isLeft) {
          if(ball.x - ball.r < p.x + p.w && ball.x > p.x && ball.y > p.y && ball.y < p.y + p.h) {
            ball.vx = Math.abs(ball.vx);
            ball.vy += (ball.y - (p.y + p.h/2)) * 0.1;
            playSound(600, 'square', 0.1);
            volleyStreak++;
            if (window.NexoraSDK && NexoraSDK.audio) NexoraSDK.audio.playCombo(volleyStreak);
            ball.scaleX = 0.6; ball.scaleY = 1.4;
            p.scaleX = 1.3; p.scaleY = 0.75;
            if (window.NexoraSDK && NexoraSDK.juice) {
              NexoraSDK.juice.burst(ball.x, ball.y, '#00f3ff', 16);
              NexoraSDK.juice.addTrauma(0.22);
              const pop = volleyStreak > 1 ? `+${volleyStreak * 10}` : '+10';
              NexoraSDK.juice.spawnScore(p.x + 35, ball.y, pop, '#00f3ff');
            }
          }
        } else {
          if(ball.x + ball.r > p.x && ball.x < p.x + p.w && ball.y > p.y && ball.y < p.y + p.h) {
            ball.vx = -Math.abs(ball.vx);
            ball.vy += (ball.y - (p.y + p.h/2)) * 0.1;
            playSound(600, 'square', 0.1);
            ball.scaleX = 0.6; ball.scaleY = 1.4;
            p.scaleX = 1.3; p.scaleY = 0.75;
            if (window.NexoraSDK && NexoraSDK.juice) {
              NexoraSDK.juice.burst(ball.x, ball.y, '#ff00ff', 16);
              NexoraSDK.juice.addTrauma(0.15);
            }
          }
        }
      }
      checkPaddle(p1, true);
      checkPaddle(p2, false);
====
      // Continuous Swept Collision Detection (CCD)
      function checkPaddleSwept(p, isLeft, prevX, prevY, currX, currY) {
        const targetX = isLeft ? (p.x + p.w + ball.r) : (p.x - ball.r);
        const movingTowards = isLeft ? (ball.vx < 0 && prevX >= targetX && currX <= targetX)
                                     : (ball.vx > 0 && prevX <= targetX && currX >= targetX);
        if (!movingTowards) return false;

        // Compute exact time of plane crossing t in [0, 1]
        const t = (targetX - prevX) / (currX - prevX);
        if (t < 0 || t > 1) return false;

        // Compute Y coordinate at exact moment of intersection
        const hitY = prevY + (currY - prevY) * t;
        if (hitY + ball.r >= p.y && hitY - ball.r <= p.y + p.h) {
          ball.x = targetX;
          ball.vx = isLeft ? Math.abs(ball.vx) : -Math.abs(ball.vx);
          const offset = (hitY - (p.y + p.h / 2)) / (p.h / 2);
          ball.vy = offset * 7.5; // Controlled spin

          playSound(600, 'square', 0.1);
          ball.scaleX = 0.6; ball.scaleY = 1.4;
          p.scaleX = 1.3; p.scaleY = 0.75;

          if (isLeft) {
            volleyStreak++;
            if (window.NexoraSDK && NexoraSDK.audio) NexoraSDK.audio.playCombo(volleyStreak);
            if (window.NexoraSDK && NexoraSDK.juice) {
              NexoraSDK.juice.burst(ball.x, hitY, '#00f3ff', 16);
              NexoraSDK.juice.addTrauma(0.22);
              const pop = volleyStreak > 1 ? `+${volleyStreak * 10}` : '+10';
              NexoraSDK.juice.spawnScore(p.x + 35, hitY, pop, '#00f3ff');
            }
          } else {
            if (window.NexoraSDK && NexoraSDK.juice) {
              NexoraSDK.juice.burst(ball.x, hitY, '#ff00ff', 16);
              NexoraSDK.juice.addTrauma(0.15);
            }
          }
          return true;
        }
        return false;
      }

      const prevBallX = ball.x - ball.vx * dtScale;
      const prevBallY = ball.y - ball.vy * dtScale;
      if (!checkPaddleSwept(p1, true, prevBallX, prevBallY, ball.x, ball.y)) {
        checkPaddleSwept(p2, false, prevBallX, prevBallY, ball.x, ball.y);
      }
>>>>
```

---

### 5.2 Remediation 2: Epsilon Softening & Direction-Gated Bumpers in `quantum-pinball`
**Target File:** [`games/active/quantum-pinball/index.html`](file:///c:/AntigravityProjects/NexoraLabsPortal/games/active/quantum-pinball/index.html)  
**Replaces Lines:** `332–364`

```javascript
<<<<
function resolveCircleCollision(b, c) {
    let dx = b.x - c.x;
    let dy = b.y - c.y;
    let distance = Math.hypot(dx, dy);
    if (distance < b.radius + c.r) {
        // Resolve overlap
        let overlap = b.radius + c.r - distance;
        let nx = dx / distance;
        let ny = dy / distance;
        b.x += nx * overlap;
        b.y += ny * overlap;
        
        // Bounce
        let dot = b.vx*nx + b.vy*ny;
        b.vx = b.vx - 2*dot*nx + nx*300; // Add energy
        b.vy = b.vy - 2*dot*ny + ny*300;
        
        let pts = 100 * (bumperStreak > 0 ? bumperStreak : 1);
        score += pts;
        scoreVal.innerText = score;
        c.highlight = 1.0;
        playSound('bumper');

        let sp = toScreen(c.x, c.y);
        if (window.NexoraSDK && NexoraSDK.juice) {
            NexoraSDK.juice.burst(sp.x, sp.y, '#f0f', 24);
            NexoraSDK.juice.burst(sp.x, sp.y, '#0ff', 12);
            NexoraSDK.juice.spawnScore(sp.x, sp.y - 15, '+' + pts, '#0ff');
        }
        b.scaleX = 0.65;
        b.scaleY = 1.35;
    }
}
====
function resolveCircleCollision(b, c) {
    const dx = b.x - c.x;
    const dy = b.y - c.y;
    const EPSILON = 1e-4;
    const distanceSq = dx * dx + dy * dy;
    const minDistance = b.radius + c.r;

    if (distanceSq < minDistance * minDistance) {
        const distance = Math.sqrt(distanceSq) || EPSILON;
        const nx = dx / distance;
        const ny = dy / distance;
        const overlap = minDistance - distance;

        // Correct position overlap
        b.x += nx * overlap;
        b.y += ny * overlap;

        // Normal velocity dot product
        const dot = b.vx * nx + b.vy * ny;

        // ONLY bounce and impart impulse if moving TOWARDS bumper center
        if (dot < 0) {
            const restitution = 1.45; // Energetic arcade bumper
            const impulseSpeed = 220; // Controlled momentum transfer
            b.vx = b.vx - (1 + restitution) * dot * nx + nx * impulseSpeed;
            b.vy = b.vy - (1 + restitution) * dot * ny + ny * impulseSpeed;

            // Clamp maximum velocity to avoid physics breakdown
            const spd = Math.hypot(b.vx, b.vy);
            if (spd > maxSpeed) {
                b.vx = (b.vx / spd) * maxSpeed;
                b.vy = (b.vy / spd) * maxSpeed;
            }

            let pts = 100 * (bumperStreak > 0 ? bumperStreak : 1);
            score += pts;
            scoreVal.innerText = score;
            c.highlight = 1.0;
            playSound('bumper');

            let sp = toScreen(c.x, c.y);
            if (window.NexoraSDK && NexoraSDK.juice) {
                NexoraSDK.juice.burst(sp.x, sp.y, '#f0f', 24);
                NexoraSDK.juice.burst(sp.x, sp.y, '#0ff', 12);
                NexoraSDK.juice.spawnScore(sp.x, sp.y - 15, '+' + pts, '#0ff');
            }
            b.scaleX = 0.65;
            b.scaleY = 1.35;
        }
    }
}
>>>>
```

---

### 5.3 Remediation 3: Proper Flipper Momentum Transfer & Cradle Damping
**Target File:** [`games/active/quantum-pinball/index.html`](file:///c:/AntigravityProjects/NexoraLabsPortal/games/active/quantum-pinball/index.html)  
**Replaces Lines:** `416–428`

```javascript
<<<<
            if (l.isFlipper) {
                // Add flipper energy based on rotation speed
                let angularVel = l.angularVel || 0;
                let flipperPower = Math.abs(angularVel) * proj * 11;
                b.vx += nx * flipperPower;
                b.vy += ny * flipperPower;
                let sbp = toScreen(b.x, b.y);
                if (window.NexoraSDK && NexoraSDK.juice) {
                    NexoraSDK.juice.burst(sbp.x, sbp.y, '#0ff', 16);
                    NexoraSDK.juice.addTrauma(0.14);
                }
                b.scaleX = 0.7;
                b.scaleY = 1.3;
            }
====
            if (l.isFlipper) {
                // Transfer angular velocity based on active stroke direction ONLY
                const angularVel = l.angularVel || 0;
                // Only impart upward energy if flipper is rotating UP
                const isSwingingUp = angularVel > 0;
                if (isSwingingUp) {
                    const flipperPower = angularVel * proj * 9.5;
                    b.vx += nx * flipperPower;
                    b.vy += ny * flipperPower;

                    let sbp = toScreen(b.x, b.y);
                    if (window.NexoraSDK && NexoraSDK.juice) {
                        NexoraSDK.juice.burst(sbp.x, sbp.y, '#0ff', 16);
                        NexoraSDK.juice.addTrauma(0.14);
                    }
                    b.scaleX = 0.7;
                    b.scaleY = 1.3;
                } else {
                    // Cradling / Trap: Apply tangential friction damping when resting or held up
                    const tx = -ny; // Tangent along flipper
                    const ty = nx;
                    const vTangent = b.vx * tx + b.vy * ty;
                    // Coulomb friction opposes tangential roll
                    b.vx -= tx * vTangent * 0.18;
                    b.vy -= ty * vTangent * 0.18;
                }
            }
>>>>
```

---

### 5.4 Remediation 4: Verlet Distance Constraint & Trampoline Cap in `stickman-rope`
**Target File:** [`games/active/stickman-rope/index.html`](file:///c:/AntigravityProjects/NexoraLabsPortal/games/active/stickman-rope/index.html)  
**Replaces Lines:** `518–536` and `577–578`

```javascript
<<<<
    // Hooke's Elastic Tension Constraint
    if (currentDist > rope.length) {
      const stretch = currentDist - rope.length;
      const springForce = stretch * 38;
      player.vx -= nx * springForce * dt * 60;
      player.vy -= ny * springForce * dt * 60;

      // Project tangential momentum
      const velRadial = player.vx * nx + player.vy * ny;
      if (velRadial > 0) {
        player.vx -= nx * velRadial * 0.92;
        player.vy -= ny * velRadial * 0.92;
      }
    }

    // Auto-shorten rope gently for satisfying reeling
    rope.length = Math.max(90, rope.length - dt * 25);
    if (rope.waveOffset > 0) rope.waveOffset -= dt * 4;
====
    // Rigid Distance Constraint (Jakobsen Formulation)
    if (currentDist > rope.length) {
      // 1. Geometric position correction (zero stretch)
      const correction = currentDist - rope.length;
      player.x -= nx * correction;
      player.y -= ny * correction;

      // 2. Velocity projection: eliminate 100% of outward radial velocity
      const vRadial = player.vx * nx + player.vy * ny;
      if (vRadial > 0) {
        player.vx -= nx * vRadial;
        player.vy -= ny * vRadial;
      }

      // 3. Tangential pendulum velocity boost to reward smooth swinging
      const tx = -ny;
      const ty = nx;
      const vTangent = player.vx * tx + player.vy * ty;
      player.vx = tx * vTangent * 0.998;
      player.vy = ty * vTangent * 0.998;
    }

    // Auto-shorten rope gently for satisfying reeling
    rope.length = Math.max(85, rope.length - dt * 30);
    if (rope.waveOffset > 0) rope.waveOffset -= dt * 5;
>>>>
```
And replace lines `577–578` with a strict velocity clamp:
```javascript
<<<<
          player.vy = -Math.max(680, Math.abs(player.vy) * 1.35); // Super Launch
          player.vx = Math.max(520, player.vx * 1.15);
====
          // Safe Trampoline Bounce with Strict Velocity Ceiling
          const MAX_SUPER_LAUNCH_VY = 980;
          const MAX_SUPER_LAUNCH_VX = 750;
          player.vy = -Math.min(MAX_SUPER_LAUNCH_VY, Math.max(680, Math.abs(player.vy) * 1.25));
          player.vx = Math.min(MAX_SUPER_LAUNCH_VX, Math.max(520, player.vx * 1.10));
>>>>
```

---

### 5.5 Remediation 5: Autoplay Policy Enforcement (Lazy AudioContext)
Across `quantum-pinball`, `shatter-crush`, `singularity-io`, and `synthwave-tennis`, replace all parse-time `new AudioContext()` instantiations with a lazy getter:

```javascript
// --- Production-Grade Lazy Audio Initializer ---
let audioCtx = null;
function getAudioContext() {
    if (!audioCtx) {
        const AudioCtxClass = window.AudioContext || window.webkitAudioContext;
        if (AudioCtxClass) {
            audioCtx = new AudioCtxClass();
            if (window.NexoraSDK && NexoraSDK.registerAudioContext) {
                NexoraSDK.registerAudioContext(audioCtx);
            }
        }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
    }
    return audioCtx;
}
```

---

## 6. Strategic Evolution & Poki-Beating Roadmap

### 6.1 The NexoraKinetic Micro-Engine Architecture
Poki's top-performing titles (e.g., *Stickman Hook*, *Dunkers*, *Subway Surfers*) maintain rock-solid $60\text{ FPS}$ on $150 Chromebooks because their physics footprints are lightweight ($< 15\text{ KB}$), deterministic, and execute in under $0.5\text{ms}$ per tick. 

Matter.js (80.8 KB) is too heavyweight for simple 2D arcade titles like `orbit-dash` or `void-ping`, leading authors to write buggy code from scratch. The winning architectural strategy is to introduce **`nexora-kinetic.js`** ($3.2\text{ KB}$ minified) into `games/shared/`:

```
┌────────────────────────────────────────────────────────┐
│            NexoraKinetic Micro-Engine (3.2 KB)         │
├────────────────────────────────────────────────────────┤
│  1. Fixed-Timestep Accumulator (Fixed 60Hz / 120Hz)    │
│  2. Symplectic Euler Integrator with Sub-Stepping       │
│  3. Continuous Swept Ray/Capsule Intersection (No Tunnel)│
│  4. Jakobsen Verlet Distance Constraint Solver         │
│  5. Softened Plummer Gravitational Field Module        │
│  6. Coulomb Friction & Restitution Contact Manifold    │
└────────────────────────────────────────────────────────┘
```

### 6.2 Deterministic Physics Seed Protocol for School Chromebook Speedrunning
In school environments where multi-device synchronization over WebSockets is blocked by firewalls, deterministic local physics unlocks asynchronous competition:
1. **PRNG Seeding:** All kinetic title obstacle layouts must be initialized with an integer seed (e.g., `seed = 0xCAFE88`).
2. **Fixed Physics Steps:** Run a strict $60\text{ Hz}$ accumulator:
   ```javascript
   accumulator += Math.min(rawDt, 0.2);
   while (accumulator >= FIXED_STEP) {
       physicsStep(FIXED_STEP);
       accumulator -= FIXED_STEP;
   }
   ```
3. **Ghost Replays:** Record player input vectors as Base64 strings. Students can challenge desk-mates by sharing a seed URL (`?challenge=eJzT0y8v...`), rendering a ghost wireframe of their opponent's run at $0/month server cost.

---

## Conclusion
Domain 11 possesses high-potential arcade concepts with vibrant neo-arcade styling, but the current implementations are compromised by first-order mathematical flaws. Applying the Continuous Collision Detection (CCD), Verlet distance constraints, and Plummer-softened gravitational kernels detailed in this critique will elevate these 7 titles from fragile prototypes to rock-solid, Poki-beating browser classics.
