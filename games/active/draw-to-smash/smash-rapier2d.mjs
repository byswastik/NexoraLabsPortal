const RAPIER_URL = '/vendor/rapier2d-compat.mjs';

const PX_PER_METRE = 55;
const MATERIAL_PROPS = {
  egg: { density: 1.1, friction: 0.72, restitution: 0.22, destructible: true, breakSpeed: 120 },
  boulder: { density: 4.8, friction: 0.45, restitution: 0.25, destructible: false, breakSpeed: Infinity },
  drawn: { density: 3.4, friction: 0.55, restitution: 0.18, destructible: false, breakSpeed: Infinity },
  glass: { density: 1.4, friction: 0.35, restitution: 0.12, destructible: true, breakSpeed: 145 },
  wood: { density: 1.8, friction: 0.6, restitution: 0.2, destructible: true, breakSpeed: 280 },
  slat: { density: 1.5, friction: 0.6, restitution: 0.2, destructible: true, breakSpeed: 260 },
  domino: { density: 2.0, friction: 0.62, restitution: 0.18, destructible: false, breakSpeed: Infinity },
  plank: { density: 2.0, friction: 0.6, restitution: 0.18, destructible: false, breakSpeed: Infinity },
  stone: { density: 3.8, friction: 0.85, restitution: 0.1, destructible: true, breakSpeed: 520 },
  tnt_barrel: { density: 2.2, friction: 0.55, restitution: 0.2, destructible: true, breakSpeed: 165 },
  trampoline: { density: 2.0, friction: 0.4, restitution: 0.98, destructible: false, breakSpeed: Infinity },
  spike: { density: 3.0, friction: 0.7, restitution: 0.1, destructible: false, breakSpeed: Infinity },
  hazard: { density: 3.0, friction: 0.7, restitution: 0.1, destructible: false, breakSpeed: Infinity },
  boundary: { density: 1.0, friction: 0.8, restitution: 0.15, destructible: false, breakSpeed: Infinity }
};

export async function initSmashRapier2D() {
  if (typeof window === 'undefined' || window.__NEXORA_DISABLE_RAPIER) {
    return null;
  }
  if (window.__smashRapier2D && window.__smashRapier2D.ready && window.__smashRapier2D.worldActive) {
    return window.__smashRapier2D;
  }

  let RAPIER;
  try {
    const resolvedUrl = new URL(RAPIER_URL, import.meta.url).href;
    const mod = await import(/* @vite-ignore */ resolvedUrl);
    RAPIER = mod.default || mod;
    if (typeof RAPIER.init === 'function') {
      await RAPIER.init();
    }
  } catch (_) {
    return null;
  }

  let world = new RAPIER.World({ x: 0, y: 9.81 * 55 });
  // The sheet is measured in pixels, 55 to the engine's metre. Without this nothing could fall
  // faster than 400 px a second, and small overlaps were taken for big ones.
  world.lengthUnit = PX_PER_METRE;
  let eventQueue = new RAPIER.EventQueue(true);

  const bodiesById = new Map();       // id -> { rb, colliders, material, isStatic, destructible, hp, maxHp }
  const colliderToId = new Map();     // collider.handle -> id
  const jointsByTarget = new Map();   // targetId -> [{ joint, anchorRb }]
  let destroyed = false;

  function freeCurrentWorld() {
    for (const attached of jointsByTarget.values()) {
      for (const jEntry of attached) {
        try { if (jEntry.joint && world && typeof world.removeImpulseJoint === 'function') world.removeImpulseJoint(jEntry.joint, true); } catch (_) {}
        try { if (jEntry.anchorRb && world && typeof world.removeRigidBody === 'function') world.removeRigidBody(jEntry.anchorRb); } catch (_) {}
      }
    }
    jointsByTarget.clear();
    bodiesById.clear();
    colliderToId.clear();
    if (eventQueue) {
      try { eventQueue.free(); } catch (_) {}
      eventQueue = null;
    }
    if (world) {
      try { world.free(); } catch (_) {}
      world = null;
    }
  }

  function registerEntry(id, rb, colliders, meta) {
    const entry = {
      id,
      rb,
      colliders,
      material: meta.material || 'stone',
      isStatic: !!meta.isStatic,
      destructible: !!meta.destructible,
      hp: meta.hp ?? (meta.material === 'glass' ? 1 : (meta.material === 'wood' ? 2 : 3)),
      breakSpeed: meta.breakSpeed ?? (MATERIAL_PROPS[meta.material]?.breakSpeed ?? 300)
    };
    bodiesById.set(id, entry);
    for (const col of colliders) {
      colliderToId.set(col.handle, id);
    }
    return entry;
  }

  // Speed of one body against the other where they meet, spin included, so the far end of a
  // tipping plank counts for as much as it should. The egg's place stands in for the contact.
  function meetingSpeed(a, b) {
    const pa = a.pre || a.rb.translation(), pb = b.pre || b.rb.translation();
    const at = a.material === 'egg' ? pa : (b.material === 'egg' ? pb : { x: (pa.x + pb.x) / 2, y: (pa.y + pb.y) / 2 });
    const vel = (e, p) => {
      if (!e.pre) return { x: 0, y: 0 };
      return { x: e.pre.vx - e.pre.w * (at.y - p.y), y: e.pre.vy + e.pre.w * (at.x - p.x) };
    };
    const va = vel(a, pa), vb = vel(b, pb);
    return Math.hypot(va.x - vb.x, va.y - vb.y);
  }

  const api = {
    ready: true,
    worldActive: true,
    gravityY: 9.81 * 55,

    resetWorld(W, H) {
      if (destroyed) return;
      freeCurrentWorld();
      world = new RAPIER.World({ x: 0, y: 9.81 * 55 });
      world.lengthUnit = PX_PER_METRE;
      eventQueue = new RAPIER.EventQueue(true);
      api.worldActive = true;

      const wallThick = 80;
      const w = Math.max(320, W || 1280);
      const h = Math.max(240, H || 720);
      api.addStaticBox('__bound_ground', w / 2, h + wallThick / 2 - 10, w * 1.5, wallThick, 0, 'boundary');
      api.addStaticBox('__bound_left', -wallThick / 2 + 10, h / 2, wallThick, h * 2, 0, 'boundary');
      api.addStaticBox('__bound_right', w + wallThick / 2 - 10, h / 2, wallThick, h * 2, 0, 'boundary');
    },

    addStaticBox(id, x, y, w, h, angle = 0, material = 'stone', opts = {}) {
      if (destroyed || !world) return null;
      const props = MATERIAL_PROPS[material] || MATERIAL_PROPS.stone;
      const rbDesc = RAPIER.RigidBodyDesc.fixed()
        .setTranslation(x, y)
        .setRotation(angle || 0);
      const rb = world.createRigidBody(rbDesc);
      const colDesc = RAPIER.ColliderDesc.cuboid(Math.max(2, w / 2), Math.max(2, h / 2))
        .setFriction(opts.friction ?? props.friction)
        .setRestitution(opts.restitution ?? props.restitution)
        .setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS);
      const col = world.createCollider(colDesc, rb);
      return registerEntry(id, rb, [col], {
        material,
        isStatic: true,
        destructible: !!opts.destructible,
        hp: opts.hp ?? 2,
        breakSpeed: opts.breakSpeed ?? props.breakSpeed
      });
    },

    addStaticPolygon(id, x, y, radius, sides = 3, angle = 0, material = 'stone') {
      if (destroyed || !world) return null;
      const props = MATERIAL_PROPS[material] || MATERIAL_PROPS.stone;
      const rbDesc = RAPIER.RigidBodyDesc.fixed()
        .setTranslation(x, y)
        .setRotation(angle || 0);
      const rb = world.createRigidBody(rbDesc);
      const pts = new Float32Array(sides * 2);
      for (let i = 0; i < sides; i++) {
        const a = (i / sides) * Math.PI * 2;
        pts[i * 2] = Math.cos(a) * radius;
        pts[i * 2 + 1] = Math.sin(a) * radius;
      }
      const colDesc = (RAPIER.ColliderDesc.convexHull(pts) || RAPIER.ColliderDesc.ball(radius * 0.8))
        .setFriction(props.friction)
        .setRestitution(props.restitution)
        .setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS);
      const col = world.createCollider(colDesc, rb);
      return registerEntry(id, rb, [col], { material, isStatic: true, destructible: false });
    },

    addDynamicBox(id, x, y, w, h, angle = 0, material = 'wood', opts = {}) {
      if (destroyed || !world) return null;
      const props = MATERIAL_PROPS[material] || MATERIAL_PROPS.wood;
      const rbDesc = RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(x, y)
        .setRotation(angle || 0)
        .setLinearDamping(opts.linearDamping ?? 0.15)
        .setAngularDamping(opts.angularDamping ?? 0.25)
        .setCcdEnabled(true);
      const rb = world.createRigidBody(rbDesc);
      const colDesc = RAPIER.ColliderDesc.cuboid(Math.max(2, w / 2), Math.max(2, h / 2))
        .setDensity(opts.density ?? props.density)
        .setFriction(opts.friction ?? props.friction)
        .setRestitution(opts.restitution ?? props.restitution)
        .setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS);
      const col = world.createCollider(colDesc, rb);
      return registerEntry(id, rb, [col], {
        material,
        isStatic: false,
        destructible: opts.destructible !== undefined ? opts.destructible : props.destructible,
        hp: opts.hp ?? (material === 'glass' ? 1 : (material === 'wood' ? 2 : 3)),
        breakSpeed: opts.breakSpeed ?? props.breakSpeed
      });
    },

    addEgg(id, x, y, radius = 25, opts = {}) {
      if (destroyed || !world) return null;
      const props = MATERIAL_PROPS.egg;
      const rbDesc = RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(x, y)
        .setLinearDamping(0.22)
        .setAngularDamping(0.35)
        .setCcdEnabled(true);
      const rb = world.createRigidBody(rbDesc);
      const colDesc = RAPIER.ColliderDesc.ball(Math.max(8, radius))
        .setDensity(props.density)
        .setFriction(props.friction)
        .setRestitution(props.restitution)
        .setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS);
      const col = world.createCollider(colDesc, rb);
      return registerEntry(id, rb, [col], {
        material: 'egg',
        isStatic: false,
        destructible: true,
        hp: opts.hp || 1,
        breakSpeed: props.breakSpeed
      });
    },

    addBoulder(id, x, y, radius = 30) {
      if (destroyed || !world) return null;
      const props = MATERIAL_PROPS.boulder;
      const rbDesc = RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(x, y)
        .setLinearDamping(0.08)
        .setAngularDamping(0.1)
        .setCcdEnabled(true);
      const rb = world.createRigidBody(rbDesc);
      const colDesc = RAPIER.ColliderDesc.ball(Math.max(10, radius))
        .setDensity(props.density)
        .setFriction(props.friction)
        .setRestitution(props.restitution)
        .setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS);
      const col = world.createCollider(colDesc, rb);
      return registerEntry(id, rb, [col], { material: 'boulder', isStatic: false, destructible: false });
    },

    addPinJoint(anchorX, anchorY, targetId) {
      if (destroyed || !world) return null;
      const target = bodiesById.get(targetId);
      if (!target) return null;
      let anchorRb = null;
      try {
        anchorRb = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(anchorX, anchorY));
        const tPos = target.rb.translation();
        const params = RAPIER.JointData.revolute(
          { x: 0, y: 0 },
          { x: anchorX - tPos.x, y: anchorY - tPos.y }
        );
        const joint = world.createImpulseJoint(params, anchorRb, target.rb, true);
        if (!jointsByTarget.has(targetId)) jointsByTarget.set(targetId, []);
        jointsByTarget.get(targetId).push({ joint, anchorRb });
        return joint;
      } catch (_) {
        if (anchorRb && typeof world.removeRigidBody === 'function') {
          try { world.removeRigidBody(anchorRb); } catch (__) {}
        }
        return null;
      }
    },

    addRopeJoint(anchorX, anchorY, targetId, maxLen) {
      if (destroyed || !world) return null;
      const target = bodiesById.get(targetId);
      if (!target) return null;
      let anchorRb = null;
      try {
        anchorRb = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(anchorX, anchorY));
        const tPos = target.rb.translation();
        const dist = maxLen || Math.hypot(tPos.x - anchorX, tPos.y - anchorY);
        const params = RAPIER.JointData.rope(dist, { x: 0, y: 0 }, { x: 0, y: 0 });
        const joint = world.createImpulseJoint(params, anchorRb, target.rb, true);
        if (!jointsByTarget.has(targetId)) jointsByTarget.set(targetId, []);
        jointsByTarget.get(targetId).push({ joint, anchorRb });
        return joint;
      } catch (_) {
        if (anchorRb && typeof world.removeRigidBody === 'function') {
          try { world.removeRigidBody(anchorRb); } catch (__) {}
        }
        return null;
      }
    },

    addDrawnCompound(id, segments, centerX, centerY) {
      if (destroyed || !world || !Array.isArray(segments) || segments.length === 0) return null;
      const props = MATERIAL_PROPS.drawn;
      const rbDesc = RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(centerX, centerY)
        .setLinearDamping(0.1)
        .setAngularDamping(0.2)
        .setCcdEnabled(true);
      const rb = world.createRigidBody(rbDesc);

      const colliders = [];
      for (const seg of segments) {
        const hw = Math.max(4, seg.w / 2);
        const hh = Math.max(4, seg.h / 2);
        const colDesc = RAPIER.ColliderDesc.cuboid(hw, hh)
          .setTranslation(seg.cx - centerX, seg.cy - centerY)
          .setRotation(seg.angle || 0)
          .setDensity(props.density)
          .setFriction(props.friction)
          .setRestitution(props.restitution)
          .setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS);
        colliders.push(world.createCollider(colDesc, rb));
      }

      return registerEntry(id, rb, colliders, {
        material: 'drawn',
        isStatic: false,
        destructible: false
      });
    },

    // The string is cut, the body stays
    cutRopes(id) {
      if (destroyed || !world) return;
      for (const jEntry of jointsByTarget.get(id) || []) {
        try { world.removeImpulseJoint(jEntry.joint, true); } catch (_) {}
        try { world.removeRigidBody(jEntry.anchorRb); } catch (_) {}
      }
      jointsByTarget.delete(id);
    },

    removeBody(id) {
      if (destroyed || !world) return;
      const attached = jointsByTarget.get(id);
      if (attached) {
        for (const jEntry of attached) {
          try { if (jEntry.joint && typeof world.removeImpulseJoint === 'function') world.removeImpulseJoint(jEntry.joint, true); } catch (_) {}
          try { if (jEntry.anchorRb && typeof world.removeRigidBody === 'function') world.removeRigidBody(jEntry.anchorRb); } catch (_) {}
        }
        jointsByTarget.delete(id);
      }
      const entry = bodiesById.get(id);
      if (!entry) return;
      for (const col of entry.colliders) {
        colliderToId.delete(col.handle);
      }
      bodiesById.delete(id);
      try {
        world.removeRigidBody(entry.rb);
      } catch (_) {}
    },

    setPosition(id, x, y) {
      if (destroyed || !world) return;
      const entry = bodiesById.get(id);
      if (!entry) return;
      try {
        entry.rb.setTranslation({ x, y }, true);
      } catch (_) {}
    },

    setVelocity(id, vx, vy) {
      if (destroyed || !world) return;
      const entry = bodiesById.get(id);
      if (!entry) return;
      try {
        entry.rb.setLinvel({ x: vx, y: vy }, true);
      } catch (_) {}
    },

    applyRadialBlast(bx, by, radius = 260, strength = 680) {
      if (destroyed || !world) return [];
      const affected = [];
      for (const [id, entry] of bodiesById.entries()) {
        if (entry.isStatic) continue;
        const pos = entry.rb.translation();
        const dx = pos.x - bx;
        const dy = pos.y - by;
        const dist = Math.hypot(dx, dy);
        if (dist < radius && dist > 1) {
          const falloff = 1 - dist / radius;
          const mass = Math.max(1, entry.rb.mass());
          const imp = falloff * strength * mass;
          entry.rb.applyImpulse(
            { x: (dx / dist) * imp, y: (dy / dist) * imp - 0.35 * strength * mass },
            true
          );
          affected.push({ id, material: entry.material, dist });
        }
      }
      return affected;
    },

    step(dt) {
      if (destroyed || !world || !eventQueue) return { collisions: [], transforms: {} };
      const stepDt = Math.min(1 / 30, Math.max(1 / 240, dt || 1 / 60));
      world.timestep = stepDt;
      // How hard two bodies meet has to be read before the step: afterwards the engine has
      // already stopped them against each other, and a full drop looked like a gentle touch.
      for (const entry of bodiesById.values()) {
        if (entry.isStatic) continue;
        const v = entry.rb.linvel(), t = entry.rb.translation();
        const pre = entry.pre || (entry.pre = { vx: 0, vy: 0, w: 0, x: 0, y: 0 });
        pre.vx = v.x; pre.vy = v.y; pre.w = entry.rb.angvel(); pre.x = t.x; pre.y = t.y;
      }
      world.step(eventQueue);

      const collisions = [];
      eventQueue.drainCollisionEvents((h1, h2, started) => {
        if (!started) return;
        const idA = colliderToId.get(h1);
        const idB = colliderToId.get(h2);
        if (!idA || !idB || idA === idB) return;
        const eA = bodiesById.get(idA);
        const eB = bodiesById.get(idB);
        if (!eA || !eB) return;

        const impactSpeed = meetingSpeed(eA, eB);
        collisions.push({
          idA,
          idB,
          matA: eA.material,
          matB: eB.material,
          impactSpeed
        });
      });

      const transforms = {};
      for (const [id, entry] of bodiesById.entries()) {
        if (entry.isStatic) continue;
        const t = entry.rb.translation();
        const v = entry.rb.linvel();
        transforms[id] = {
          x: t.x,
          y: t.y,
          angle: entry.rb.rotation(),
          vx: v.x,
          vy: v.y
        };
      }

      return { collisions, transforms };
    },

    getBodyCount() {
      return bodiesById.size;
    },

    destroy() {
      if (destroyed) return;
      destroyed = true;
      api.ready = false;
      api.worldActive = false;
      freeCurrentWorld();
    }
  };

  window.__smashRapier2D = api;
  return api;
}

export default initSmashRapier2D;
