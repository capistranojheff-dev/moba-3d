import test from "node:test";
import assert from "node:assert/strict";
import { Group, Scene, Vector3 } from "three";
import {
  player,
  eligible,
  upgrade,
  skills,
  reason,
  gain,
  cast,
} from "../src/skills.js";
import { army, hurt, recover, simulate } from "../src/units.js";
import { battlefield } from "../src/world.js";
import { warrior } from "../src/models.js";

const scene = new Scene(),
  { constrain, enemies } = battlefield(scene);
const fresh = () => player(new Group());
test("saved points, unlocks and all ranks through level 15", () => {
  const h = fresh();
  assert.equal(h.points, 1);
  assert.equal(upgrade(h, 1), false);
  assert.equal(upgrade(h, 2), false);
  assert.equal(upgrade(h, 0), true);
  assert.equal(upgrade(h, 0), false);
  gain(h, h.next, 0);
  assert.ok(upgrade(h, 1));
  gain(h, h.next, 0);
  assert.ok(eligible(h, 0) && eligible(h, 1));
  assert.equal(upgrade(h, 2), false);
  for (let level = 4; level <= 15; level++) {
    gain(h, h.next, 0);
    assert.equal(h.level, level);
    assert.equal(upgrade(h, 2), [4, 8, 12].includes(level));
  }
  assert.equal(h.points, 10);
  for (const i of [0, 1]) for (let j = 0; j < 5; j++) assert.ok(upgrade(h, i));
  gain(h, 5000, 17);
  assert.deepEqual(h.ranks, [6, 6, 3]);
  assert.equal(h.points, 0);
  assert.equal(h.level, 15);
  assert.equal(h.gold, 17);
  for (const stat of ["max", "capacity", "attack", "defense"])
    assert.ok(h[stat] > fresh()[stat]);
  assert.deepEqual(fresh().ranks, [0, 0, 0]);
});
function target(x, z) {
  const model = new Group();
  model.position.set(x, 0, z);
  return { model, hp: 100, team: -1, defense: 0, kind: "dummy" };
}
for (const [i, s] of skills.entries())
  test(s.name + " animation, mana, cooldown, impacts and direction", () => {
    const rig = warrior(scene),
      h = player(rig.root);
    gain(h, 500, 0);
    assert.ok(upgrade(h, i));
    const mana = h.mana;
    const a = cast(h, i, 10, Math.PI / 2);
    assert.equal(h.mana, mana - s.cost);
    assert.equal(h.ready[i], 10 + s.cd);
    assert.equal(cast(h, i, 11, 0), null);
    assert.equal(h.mana, mana - s.cost);
    const units = [target(3, 0), target(-3, 0), target(0, 8)];
    const hits = [];
    for (let frame = 1; frame <= 70; frame++) {
      a.step(
        1 / 60,
        rig.root.position,
        () => {},
        units,
        (e, d) => {
          assert.ok(frame / 60 >= s.wind);
          assert.equal(d, h.attack + s.base);
          hits.push(e);
        },
      );
      rig.animate(frame / 60, 1 / 60, 0.5, a);
      assert.ok(Number.isFinite(rig.sword.localToWorld(new Vector3()).x));
    }
    assert.ok(a.done);
    assert.deepEqual(hits, i === 0 ? units.slice(0, 2) : [units[0]]);
    if (i === 0) assert.equal(a.turn, 2 * Math.PI);
    if (i === 1) assert.ok(Math.abs(rig.root.position.x - s.range) < 0.001);
    if (i === 2) assert.equal(units[0].stun, 1.4);
    h.mana = 0;
    assert.equal(reason(h, i, 50), "Insufficient mana");
    assert.equal(cast(h, i, 50, 0), null);
    recover(h, 1);
    assert.equal(h.mana, 9);
  });
test("dash stops at walls and world edge under long frames", () => {
  for (const [x, z, limit] of [
    [-6, 1, 3],
    [0, 19, 21],
  ]) {
    const h = fresh();
    gain(h, 100, 0);
    upgrade(h, 1);
    const p = h.model.position;
    p.set(x, 0, z);
    const a = cast(h, 1, 0, 0);
    for (let i = 0; i < 10; i++) a.step(0.08, p, constrain, [], () => {});
    assert.ok(p.z <= limit + 0.08 && p.z > z);
  }
});
test("EXP lane bonus, last hits, assist credit, jungle and no double reward", () => {
  const h = fresh();
  for (const lane of [0, -16]) {
    const t = { ...target(2, 0), lane, minion: true, kind: "melee" };
    hurt(h, t, 120, {});
    assert.equal(hurt(h, t, 120, h), 0);
  }
  assert.equal(h.xp, 90);
  assert.equal(h.gold, 14);
  hurt(h, { ...target(11, 0), minion: true, kind: "ranged" }, 120, {});
  assert.equal(h.xp, 90);
  const hero = { ...target(2, 0), kind: "hero" };
  hurt(h, hero, 20, h);
  hurt(h, hero, 100, {});
  assert.equal(h.xp, 82);
  assert.equal(h.gold, 72);
  hurt(h, { ...target(2, 0), kind: "camp" }, 300, h);
  assert.equal(h.level, 3);
  assert.equal(h.gold, 137);
  hurt(h, { ...target(2, 0), kind: "hero" }, 500, h);
  assert.equal(h.gold, 262);
});
test("player death, delayed respawn at base and retained upgrades", () => {
  const h = fresh();
  upgrade(h, 0);
  hurt(h, h, 9999, {});
  assert.equal(h.hp, 0);
  recover(h, 5);
  assert.equal(h.hp, 0);
  assert.ok(recover(h, 1));
  assert.equal(h.hp, h.max);
  assert.equal(h.model.position.x, -24);
  assert.equal(h.ranks[0], 1);
});
test("all lanes have two teams, ranged fire, recurring waves and AI combat", () => {
  const units = army(scene, enemies),
    h = fresh();
  h.model.position.set(-24, 0, 0);
  let shots = 0,
    deaths = 0;
  const counts = () => units.filter((e) => e.minion && e.hp > 0).length;
  assert.equal(counts(), 18);
  for (let frame = 0; frame < 900; frame++) {
    simulate(units, h, 1 / 30, constrain, (t, d, e) => {
      if (e.kind === "ranged") shots++;
      if (!t.hp) deaths++;
    });
    if (frame === 430) assert.ok(counts() > 18);
  }
  assert.ok(shots > 0 && deaths > 0);
  assert.ok(
    units.some((e) => e.minion && e.hp && Math.abs(e.model.position.x) > 16),
  );
});
test("camp pursues, stun interrupts attacks, defense reduces damage", () => {
  const t = target(0, 0);
  const camp = {
    ...t,
    kind: "camp",
    attack: 40,
    home: new Vector3(),
    stun: 1.4,
    reach: 1.7,
    credit: 0,
    wait: 0,
    fall: 0,
  };
  const h = fresh();
  h.model.position.x = 3;
  const step = () =>
    simulate(
      [camp],
      h,
      0.05,
      () => {},
      () => {},
    );
  for (let i = 0; i < 27; i++) step();
  assert.equal(camp.model.position.x, 0);
  for (let i = 0; i < 20; i++) step();
  assert.ok(camp.model.position.x > 1);
  assert.equal(h.max - h.hp, 35);
});
test("a second cast can hit again and rank raises damage", () => {
  const h = fresh();
  gain(h, 300, 0);
  upgrade(h, 0);
  const e = target(1, 0),
    hits = [];
  for (const time of [0, 6]) {
    const a = cast(h, 0, time, 0);
    for (let j = 0; j < 50; j++)
      a.step(
        0.03,
        h.model.position,
        () => {},
        [e],
        (_, d) => hits.push(d),
      );
    if (time === 0) upgrade(h, 0);
  }
  assert.equal(hits.length, 2);
  assert.equal(hits[1] - hits[0], skills[0].gain);
});
