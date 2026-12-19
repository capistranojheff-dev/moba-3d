import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import * as T from "three";
import { loadKnight, knightRig } from "../src/assets.js";
import { matchScale } from "../src/models.js";
import { cast, player, upgrade, gain } from "../src/skills.js";
import { action } from "../src/combat.js";

// Exercise GLTFLoader, Meshopt and the actual skinned clips in Node. Pixel
// decoding is checked separately in Chromium; Node has no ImageBitmap.
globalThis.self = globalThis;
globalThis.createImageBitmap = async () => ({ width: 512, height: 512 });
const data = await readFile(
  new URL("../public/models/aurel.glb", import.meta.url),
);
await loadKnight(
  data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength),
);
test("real assets are self-contained, textured and below the mobile transfer budget", async () => {
  let bytes = 0;
  for (const name of ["aurel", "minion", "crossing"]) {
    const file = await readFile(
      new URL("../public/models/" + name + ".glb", import.meta.url),
    );
    bytes += file.length;
    const gltf = JSON.parse(file.subarray(20, 20 + file.readUInt32LE(12)));
    assert.ok(gltf.images.length);
    for (const image of gltf.images)
      assert.ok(image.bufferView != null && !image.uri);
    for (const buffer of gltf.buffers) assert.ok(!buffer.uri);
    assert.ok(gltf.extensionsRequired.includes("EXT_meshopt_compression"));
  }
  assert.ok(bytes < 1024 * 1024);
});
test("standing GLB including sword occupies 15–20% at Normal zoom", () => {
  const rig = knightRig(new T.Scene()),
    cam = new T.OrthographicCamera(-10, 10, 4.8, -4.8, 0.1, 100);
  cam.position.set(0, 14, 12);
  cam.lookAt(0, 0, 0);
  cam.updateMatrixWorld();
  rig.root.scale.multiplyScalar(matchScale);
  for (let i = 0; i < 4; i++) {
    rig.root.rotation.y = (i * Math.PI) / 2;
    rig.root.updateMatrixWorld(true);
    const v = new T.Vector3();
    let max = -1,
      min = 1;
    rig.root.traverse((m) => {
      if (!m.isMesh) return;
      for (let j = 0; j < m.geometry.attributes.position.count; j++) {
        m.getVertexPosition(j, v).applyMatrix4(m.matrixWorld).project(cam);
        min = Math.min(min, v.y);
        max = Math.max(max, v.y);
      }
    });
    const height = Math.round(50 * (max - min));
    assert.ok(height >= 15 && height <= 20, String(height));
  }
});
test("independent mixers traverse all attacks, skills, death, respawn and recall", () => {
  const scene = new T.Scene(),
    rig = knightRig(scene),
    other = knightRig(scene, true),
    h = player(rig.root);
  const position = (r) => r.sword.getWorldPosition(new T.Vector3());
  const start = position(other);
  gain(h, 800, 0);
  function play(pose, speed = 0) {
    const samples = [];
    for (let i = 0; i < 45; i++) {
      pose?.step(
        1 / 30,
        h.model.position,
        () => {},
        [],
        () => {},
      );
      rig.animate(i / 30, 1 / 30, speed, pose, h);
      const v = position(rig);
      assert.ok(Number.isFinite(v.length()));
      samples.push(v);
      if (pose?.done) break;
    }
    assert.ok(samples.some((p) => p.distanceTo(samples[0]) > 0.02));
  }
  play(null, 1);
  for (let i = 0; i < 3; i++) {
    play(action(i));
    upgrade(h, i);
    const pose = cast(h, i, 0, 0);
    assert.ok(pose);
    play(pose);
  }
  h.hp = 0;
  for (let i = 0; i < 25; i++) {
    h.timer = 6 - i / 30;
    rig.animate(0, 1 / 30, 0, null, h);
  }
  assert.ok(position(rig).distanceTo(start) > 0.5);
  h.hp = h.max;
  for (let i = 0; i < 30; i++) rig.animate(0, 1 / 30, 0, null, h);
  h.channel = 2;
  for (let i = 0; i < 15; i++) rig.animate(0, 1 / 30, 0, null, h);
  assert.ok(position(rig).distanceTo(start) > 0.2);
  assert.ok(start.equals(position(other)));
});
