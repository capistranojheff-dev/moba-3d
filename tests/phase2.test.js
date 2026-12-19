import test from "node:test";
import assert from "node:assert/strict";
import { Scene, Vector3 } from "three";
import { battlefield, lanes, bounds } from "../src/world.js";
import { action, nearest } from "../src/combat.js";
import { warrior } from "../src/models.js";
const scene = new Scene();
const { constrain, enemies } = battlefield(scene);
function travel(p, x, z) {
  const dest = new Vector3(x, 0, z);
  const v = dest.clone().sub(p).setY(0).normalize();
  for (let i = 0; i < 400 && Math.hypot(p.x - x, p.z - z) > 0.11; i++) {
    p.addScaledVector(v, 6.4 / 30);
    constrain(p);
  }
  assert.ok(Math.hypot(p.x - x, p.z - z) < 0.12, JSON.stringify(p));
}
for (const z of lanes)
  test("blue spawn to red gate via lane " + z, () => {
    const p = new Vector3(-24, 0, 0);
    travel(p, -24, z);
    travel(p, 24, z);
    travel(p, 24, 0);
  });
for (const z of [-8, 8])
  test("both jungle camps and ford " + z, () => {
    const p = new Vector3(-24, 0, 0);
    travel(p, -24, z);
    travel(p, -18, z);
    travel(p, 18, z);
    travel(p, 12, z);
    travel(p, 12, z * 2);
  });
test("walls and map edges", () => {
  const p = new Vector3(-6, 0.1, -3.7);
  constrain(p);
  assert.ok(p.z > -3.1);
  p.set(45, 0, -32);
  constrain(p);
  assert.equal(p.x, bounds.x);
  assert.equal(p.z, -bounds.z);
});
test("nearest live enemy within reach", () => {
  const p = new Vector3(-20, 0, 0);
  assert.equal(nearest(enemies, p), enemies[0]);
  assert.equal(nearest(enemies, p, 1), null);
});
test("blade crosses forward once per attack before recovery", () => {
  const hero = warrior(scene);
  for (const index of [0, 1, 2]) {
    const a = action(index);
    let hits = 0;
    for (let i = 1; i <= 60; i++) {
      a.step(1 / 60, false);
      hero.animate(i / 60, 1 / 60, 0, a);
      if (a.hit) {
        assert.equal(i, index === 2 ? 16 : 11);
        assert.ok(a.trail);
        const tip = hero.sword.localToWorld(new Vector3(0, 1.78, 0));
        assert.ok(tip.z > 2 && Math.abs(tip.x) < 0.8, JSON.stringify(tip));
        hits++;
      }
    }
    assert.equal(hits, 1);
    assert.ok(a.done);
  }
});
