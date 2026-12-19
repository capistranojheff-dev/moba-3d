import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { fortTarget } from "../src/forts.js";
import { army, simulate, hurt, recover } from "../src/units.js";
import { channel, blink } from "../src/spells.js";
import { warrior, matchScale } from "../src/models.js";
import { player } from "../src/skills.js";
import { battlefield } from "../src/world.js";
import { distanceToTarget } from "../src/combat.js";

test("standing hero including sword fits Normal camera at four headings", () => {
  const hero = warrior(new T.Scene()),
    cam = new T.OrthographicCamera(-10, 10, 4.8, -4.8, 0.1, 100);
  cam.position.set(0, 14, 12);
  cam.lookAt(0, 0, 0);
  cam.updateMatrixWorld();
  hero.root.scale.multiplyScalar(matchScale);
  for (let i = 0; i < 4; i++) {
    hero.root.rotation.y = (i * Math.PI) / 2;
    hero.animate(0, 0, 0);
    hero.root.updateMatrixWorld();
    const v = new T.Vector3();
    let max = -1,
      min = 1;
    hero.root.traverse((m) => {
      if (!m.isMesh) return;
      const attr = m.geometry.attributes.position;
      for (let j = 0; j < attr.count; j++) {
        v.fromBufferAttribute(attr, j).applyMatrix4(m.matrixWorld).project(cam);
        min = Math.min(min, v.y);
        max = Math.max(max, v.y);
      }
    });
    const height = Math.round(50 * (max - min));
    assert.ok(height >= 15 && height <= 20);
  }
});
const scene = new T.Scene();
const { forts, enemies, constrain } = battlefield(scene);
test("towers prioritize minions, retarget aggressors, and delay damage until impact", () => {
  const tower = forts[1],
    p = tower.model.position;
  const minion = {
    team: -1,
    model: new T.Group(),
    minion: true,
    hp: 100,
    defense: 0,
  };
  minion.model.position.copy(p);
  minion.model.position.z += 3;
  const enemy = {
    ...minion,
    kind: "hero",
    minion: false,
    model: new T.Group(),
  };
  enemy.model.position.copy(p);
  enemy.model.position.z += 2;
  const h = player(new T.Group());
  assert.equal(fortTarget(tower, [minion, enemy], h), minion);
  enemy.aggression = 1;
  assert.equal(fortTarget(tower, [minion, enemy], h), enemy);
  simulate([tower, minion, enemy], h, 0.1, constrain, () => {});
  assert.equal(enemy.hp, 100);
  simulate([tower, minion, enemy], h, 0.33, constrain, () => {});
  assert.equal(enemy.hp, 43);
});
test("recall cancels on movement or damage, channels to base, blink respects walls and bounds", () => {
  const h = player(new T.Group()),
    p = h.model.position;
  h.channel = 3;
  channel(h, 1, true);
  assert.equal(h.channel, 0);
  h.channel = 3;
  hurt(h, h, 1, {});
  assert.equal(h.channel, 0);
  h.channel = 3;
  assert.ok(channel(h, 3, false));
  assert.equal(p.x, -24);
  p.set(-6, 0, 1);
  blink(p, 0, constrain);
  assert.ok(p.z < 3.1);
  p.set(0, 0, 20);
  blink(p, 0, constrain);
  assert.equal(p.z, 21);
});
test("structure reach, removal of collision after destruction and both core outcomes", () => {
  const h = player(new T.Group());
  h.model.position.set(25.5, 0, 0);
  assert.ok(distanceToTarget(forts[4], h.model.position) < 2);
  const p = forts[5].model.position.clone();
  p.x += 0.5;
  hurt(h, forts[5], 5000, h);
  constrain(p);
  assert.equal(p.x, 17.5);
  hurt(h, forts[4], 5000, h);
  assert.equal(h.outcome, "Victory");
  hurt(h, forts[0], 5000, {});
  assert.equal(h.outcome, "Defeat");
});
test("unopposed AI can push lanes and destroy the allied core", () => {
  const scene = new T.Scene(),
    { forts, enemies, constrain } = battlefield(scene);
  const h = player(new T.Group());
  h.model.position.x = -24;
  const all = [
    ...army(scene, enemies).filter((e) => e.kind !== "dummy"),
    ...forts,
  ];
  for (let i = 0; i < 9000 && !h.outcome; i++) {
    recover(h, 0.05);
    simulate(all, h, 0.05, constrain, () => {});
  }
  assert.equal(h.outcome, "Defeat");
});
