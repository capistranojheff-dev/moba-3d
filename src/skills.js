import { MathUtils, Vector3 } from "three";
export const skills = [
  {
    name: "Whirlwind Slash",
    levels: [1, 3, 5, 7, 9, 11],
    cost: 40,
    cd: 6,
    range: 3.2,
    base: 58,
    gain: 22,
    wind: 0.15,
    duration: 0.7,
    description: "Spin through nearby enemies while moving.",
  },
  {
    name: "Blade Rush",
    levels: [2, 3, 5, 7, 9, 11],
    cost: 50,
    cd: 9,
    range: 5,
    base: 52,
    gain: 20,
    wind: 0.1,
    duration: 0.39,
    description: "Dash and strike enemies along your path.",
  },
  {
    name: "Titan Cleave",
    levels: [4, 8, 12],
    cost: 100,
    cd: 35,
    range: 4.5,
    base: 166,
    gain: 80,
    wind: 0.46,
    duration: 0.62,
    description: "Slam a forward sector and stun for 1.4 seconds.",
  },
];
export function player(model) {
  return {
    model,
    team: 1,
    level: 1,
    xp: 0,
    next: 100,
    points: 1,
    ranks: [0, 0, 0],
    ready: [0, 0, 0],
    gold: 0,
    hp: 520,
    max: 520,
    mana: 260,
    capacity: 260,
    attack: 40,
    defense: 15,
    timer: 0,
    flash: 0,
  };
}
export function gain(h, xp, gold) {
  const previous = h.level;
  h.gold += gold;
  h.xp += xp;
  while (h.level < 15 && h.xp >= h.next) {
    h.xp -= h.next;
    h.next += 24;
    h.level++;
    h.points++;
    h.max += 64;
    h.hp += 64;
    h.capacity += 18;
    h.mana += 18;
    h.attack += 5;
    h.defense += 3;
  }
  if (h.level === 15) h.xp = h.next;
  return h.level > previous;
}
export function eligible(h, i) {
  return h.points > 0 && h.level >= skills[i]?.levels[h.ranks[i]];
}
export function upgrade(h, i) {
  if (!eligible(h, i)) return false;
  h.ranks[i]++;
  h.points--;
  return true;
}
export function reason(h, i, now) {
  const skill = skills[i];
  if (!h.hp) return "Respawning";
  if (!h.ranks[i])
    return h.level < skill.levels[0]
      ? "Requires level " + skill.levels[0]
      : "Tap + to learn";
  if (now < h.ready[i]) return "On cooldown";
  if (h.mana < skill.cost) return "Insufficient mana";
  return "";
}
export const halfCone = Math.PI * 0.29;
export function cast(h, i, now, angle) {
  if (reason(h, i, now)) return null;
  const skill = skills[i];
  h.mana -= skill.cost;
  h.ready[i] = now + skill.cd;
  const dir = new Vector3(Math.sin(angle), 0, Math.cos(angle)),
    touched = new Set();
  let time = 0,
    progress = 0,
    blocked = false;
  return {
    cast: true,
    index: i,
    angle,
    weight: 0,
    sweep: -1,
    turn: 0,
    done: false,
    step(dt, p, constrain, enemies, hit) {
      const old = time;
      time += dt;
      this.clock = time;
      this.impact = skill.wind;
      const { wind, duration, range } = skill;
      const u = MathUtils.smoothstep(time, wind, duration);
      this.weight =
        MathUtils.smoothstep(time, 0, wind) *
        (1 - MathUtils.smoothstep(time, duration, duration + 0.2));
      this.sweep = 2 * MathUtils.smoothstep(time, wind - 0.13, wind + 0.13) - 1;
      this.turn = i === 0 ? u * 2 * Math.PI : 0;
      this.hit = old < wind && time >= wind;
      this.active = time >= wind && old < duration;
      this.done = time >= duration + 0.2;
      if (!this.active) return;
      const strike = () => {
        for (const e of enemies) {
          if (!e.hp || touched.has(e)) continue;
          const dx = e.model.position.x - p.x,
            dz = e.model.position.z - p.z,
            d = Math.hypot(dx, dz);
          if (d > (i === 1 ? 1.05 : range)) continue;
          if (i === 2 && dx * dir.x + dz * dir.z < d * Math.cos(halfCone))
            continue;
          touched.add(e);
          if (i === 2 && !e.structure) e.stun = 1.4;
          hit(e, skill.base + (h.ranks[i] - 1) * skill.gain + h.attack);
        }
      };
      if (i === 1 && !blocked) {
        // Substep both collision and damage, even on a long mobile frame.
        let remaining = (u - progress) * range;
        strike();
        while (remaining > 0) {
          const step = Math.min(0.12, remaining),
            x = p.x,
            z = p.z;
          p.addScaledVector(dir, step);
          constrain(p);
          if (
            Math.hypot(p.x - x - dir.x * step, p.z - z - dir.z * step) > 0.001
          ) {
            blocked = true;
            break;
          }
          remaining -= step;
          strike();
        }
        progress = u;
      } else if (i === 0 || this.hit) strike();
    },
  };
}
