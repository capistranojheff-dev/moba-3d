import { footman } from "./assets.js";
import { group, part, bake } from "./models.js";
import { lanes } from "./world.js";
import { fortTarget } from "./forts.js";
import { gain } from "./skills.js";

function soldier(scene, team, kind) {
  const model = kind === "hero" ? null : footman(team, kind === "ranged");
  if (model) {
    model.scale.setScalar(0.6);
    scene.add(model);
    return model;
  }
  const m = group(scene),
    c = team === 1 ? 0x297aff : 0xe44350;
  const champion = kind === "hero",
    bow = kind === "ranged";
  part(m, "taper", c, 0, 0.61, 0, 0.82, 0.72, 0.68);
  part(m, "rock", champion ? 0x623456 : 0xf8d196, 0, 1.14, 0, 0.86, 0.86);
  part(m, "drum", c, 0, 1.36, 0, 0.82, 0.25);
  part(m, "box", 0x152747, 0, 1.13, 0.34, 0.59, 0.15, 0.09);
  for (const s of [-1, 1]) {
    part(m, "rock", 0x303552, s * 0.2, 0.19, 0, 0.39, 0.42, 0.48);
    part(m, "rock", champion ? 0xffbf44 : c, s * 0.41, 0.82, 0, 0.44, 0.44);
    if (champion)
      part(m, "cone", 0xffbf44, s * 0.33, 1.61, 0, 0.25, 0.65).rotation.z =
        -s * 0.48;
  }
  part(m, "drum", 0x804326, -0.5, 0.77, 0.33, 0.1, 1.22);
  part(
    m,
    bow ? "gem" : "cone",
    bow ? 0x68eeff : 0xe9edff,
    -0.5,
    1.46,
    0.33,
    0.33,
    bow ? 0.4 : 0.85,
  );
  bake(m);
  m.scale.setScalar(champion ? 0.94 : 0.6);
  return m;
}
export function army(scene, targets) {
  const all = targets.map((e, i) =>
    Object.assign(e, { kind: i < 4 ? "dummy" : "camp", team: -1 }),
  );
  const templates = new Map();
  function spawn(team, kind, z, offset = 0) {
    const key = team + kind;
    if (!templates.has(key)) templates.set(key, soldier(scene, team, kind));
    const model = templates.get(key).clone();
    model.children[0].material = model.children[0].material.clone();
    scene.add(model);
    model.position.set(
      -team * (23 + (kind === "ranged" ? 1.5 : 0)),
      0.1,
      z + offset,
    );
    all.push({ team, kind, model, lane: z });
  }
  for (const z of lanes) {
    spawn(-1, "hero", z);
    for (const team of [1, -1])
      for (const delay of [0, 14]) {
        spawn(team, "melee", z, -0.65);
        spawn(team, "melee", z, 0.65);
        spawn(team, "ranged", z);
        for (const e of all.slice(-3)) e.delay = delay;
      }
  }
  for (const m of templates.values()) scene.remove(m);
  for (const e of all) {
    const [max, defense, attack, reach] = {
      dummy: [100, 0, 0, 0],
      camp: [190, 10, 29, 1.7],
      hero: [330, 16, 39, 2],
      melee: [122, 6, 16, 1.35],
      ranged: [86, 2, 13, 4.3],
    }[e.kind];
    Object.assign(e, {
      max,
      defense,
      attack,
      reach,
      hp: e.delay ? 0 : max,
      timer: e.delay || 0,
      stun: 0,
      flash: 0,
      credit: 0,
      wait: 0,
      fall: 0,
      home: e.model.position.clone(),
      minion: ["melee", "ranged"].includes(e.kind),
    });
    e.wave = e.delay || 28;
    e.model.visible = !!e.hp;
  }
  return all;
}
export function hurt(h, e, raw, source) {
  if (!e.hp) return 0;
  const damage = Math.max(1, Math.round((raw * 100) / (100 + e.defense)));
  if (source === h) {
    h.damage = (h.damage || 0) + Math.min(e.hp, damage);
    if (e.kind === "hero") h.aggression = 2.5;
  }
  if (e === h) {
    h.channel = 0;
    if (source?.kind === "hero") source.aggression = 2.5;
  }
  e.hp = Math.max(0, e.hp - damage);
  e.flash = 0.12;
  if (source === h) e.credit = 6;
  if (e.hp) return damage;
  if (h.score) {
    if (e === h) {
      h.score.deaths++;
      h.score.red++;
    }
    if (e.kind === "hero") {
      h.score.blue++;
      if (source === h) h.score.kills++;
      else if (e.credit > 0) h.score.assists++;
    }
  }
  e.fall = 0.52;
  if (e.structure) {
    if (e.core) h.outcome = e.team === 1 ? "Defeat" : "Victory";
    else if (e.team === -1) gain(h, 70, 100);
    return damage;
  }
  e.timer =
    e === h
      ? 6
      : e.kind === "dummy"
        ? 3
        : e.kind === "camp"
          ? 10
          : e.minion
            ? Infinity
            : 12;
  if (e.team === -1 && h.hp) {
    const kill = source === h,
      near = h.model.position.distanceToSquared(e.model.position) < 100;
    if (e.minion && (near || kill))
      gain(h, e.lane === lanes[0] ? 54 : 36, kill ? 22 : 7);
    if (e.kind === "hero" && (kill || e.credit > 0))
      gain(h, kill ? 165 : 92, kill ? 125 : 58);
    if (e.kind === "camp" && kill) gain(h, 108, 65);
    if (e.kind === "dummy" && kill) gain(h, 25, 25);
  }
  return damage;
}
export function recover(h, dt) {
  if (h.hp) {
    h.mana = Math.min(h.capacity, h.mana + dt * 9);
    if (h.model.position.distanceToSquared(base) < 20)
      h.hp = Math.min(h.max, h.hp + dt * h.max * 0.16);
  } else if ((h.timer -= dt) <= 0) {
    h.hp = h.max;
    h.mana = h.capacity;
    h.model.position.copy(base);
    return true;
  }
  return false;
}
const base = { x: -24, y: 0.13, z: 0 };
export function simulate(all, h, dt, constrain, onHit) {
  h.aggression = Math.max(0, (h.aggression || 0) - dt);
  for (const e of all) {
    if (h.outcome) return;
    e.aggression = Math.max(0, (e.aggression || 0) - dt);
    e.credit -= dt;
    e.wait -= dt;
    e.stun -= dt;
    e.fall -= dt;
    if (e.structure) {
      if (e.shot) {
        e.flight -= dt;
        if (e.flight <= 0) {
          const victim = e.shot;
          e.shot = null;
          if (victim.hp) onHit(victim, hurt(h, victim, e.attack, e), e);
        }
      }
      if (e.hp && e.wait <= 0 && e.attack) {
        e.shot = fortTarget(e, [h, ...all], h);
        if (e.shot) {
          e.wait = 1.05;
          e.flight = 0.32;
        }
      }
      continue;
    }
    // Alternate two pools per lane. A survivor keeps fighting until killed.
    if (e.minion) {
      e.wave -= dt;
      if (e.wave <= 0) e.wave += 28;
      else if (!e.hp) continue;
    }
    if (!e.hp) {
      if (!e.minion && (e.timer -= dt) > 0) continue;
      e.hp = e.max;
      e.model.position.copy(e.home);
      e.stun = 0;
      e.credit = 0;
      e.wait = 0.5;
    }
    e.moving = false;
    if (!e.attack || e.stun > 0) continue;
    const p = e.model.position,
      camp = e.kind === "camp";
    let target = null,
      best = camp ? 25 : e.minion ? 28 : 42;
    function consider(t) {
      if (!t.hp || t.team === e.team) return;
      const d = p.distanceToSquared(t.model.position);
      // Keep defenders in the healing zone from permanently drawing the siege.
      const priority = t.core ? d * 0.12 : d;
      if (d < (camp ? 25 : e.minion ? 28 : 42) && priority < best) {
        target = t;
        best = priority;
      }
    }
    consider(h);
    if (!camp)
      for (const other of all)
        if (other.minion || other.kind === "hero" || other.structure)
          consider(other);
    if (camp && p.distanceToSquared(e.home) > 30) target = null;
    const dest = target?.model.position;
    const gate = Math.abs(p.x - 24 * e.team) < 1 || p.x * e.team > 23;
    const dx =
        (dest?.x ??
          (camp ? e.home.x : (gate && Math.abs(p.z) < 1 ? 28 : 24) * e.team)) -
        p.x,
      dz = (dest?.z ?? (gate && !camp ? 0 : e.home.z)) - p.z;
    const distance = Math.hypot(dx, dz);
    e.model.rotation.y = Math.atan2(dx, dz);
    if (target && distance <= e.reach + (target.structure ? 1 : 0)) {
      if (e.wait <= 0) {
        e.wait = e.kind === "ranged" ? 1.2 : 0.95;
        onHit(target, hurt(h, target, e.attack, e), e);
      }
    } else if (distance > 0.1) {
      const step = Math.min(
        1,
        (dt * (e.minion ? 2.05 : camp ? 2.4 : 2.75)) / distance,
      );
      e.moving = true;
      p.x += dx * step;
      p.z += dz * step;
      constrain(p);
    }
    if (
      e.minion &&
      !target &&
      e.team * p.x > 23.7 &&
      !all.some((u) => u.core)
    ) {
      e.hp = 0;
      e.fall = 0.52;
    }
  }
}
