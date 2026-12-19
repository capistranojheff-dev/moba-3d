import * as T from "three";
import { group, part, bake } from "./models.js";

export const lanes = [-16, 0, 16],
  camps = [
    [-18, -8],
    [-18, 8],
    [18, -8],
    [18, 8],
  ];
function tile(parent) {
  const cells = new Map();
  for (const m of [...parent.children]) {
    const { x, z } = m.position;
    const key = Math.floor(x / 14) + "," + Math.floor(z / 14);
    if (!cells.has(key)) cells.set(key, group(parent));
    cells.get(key).add(m);
  }
  for (const cell of cells.values()) bake(cell);
}
const onRoad = (z) => lanes.some((l) => Math.abs(l - z) < 2.5);
export const bounds = { x: 32, z: 21 };
export function battlefield(scene) {
  let seed = 17;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const choose = (a) => a[Math.floor(rand() * a.length)];
  const land = group(scene),
    water = group(scene),
    trees = group(scene);
  const put = (...a) => part(land, ...a);
  const blocks = [];
  const clusters = new Map();
  const shadow = (x, z, w, d = w) =>
    put("drum", 0x39744e, x, 0.012, z, w, 0.014, d);
  for (const s of [-1, 1]) {
    put("box", 0x72af50, s * 31.25, -0.51, 0, 57.5, 1, 72);
    const x = s * 28,
      c = s > 0 ? 0xff454e : 0x329dff;
    for (let i = 0; i < 3; i++)
      put(
        "drum",
        [0x536677, c, 0xd2c498][i],
        x,
        0.064 + i * 0.035,
        0,
        8 - i * 0.65,
        0.06,
      );
    put("drum", 0x334256, x, 0.35, 0, 2.7, 0.55);
    put("taper", 0xf1be59, x, 0.72, 0, 2.1, 0.23);
    put("gem", c, x, 2.4, 0, 2, 3.4);
    blocks.push([x, 0, 1.7]);
    for (const z of lanes) {
      const tx = s * 17,
        tz = z + (z < 0 ? -2.7 : 2.7);
      blocks.push([tx, tz, 1.13]);
      shadow(tx, tz, 2.6);
      for (let i = 0; i < 4; i++)
        put(
          "drum",
          [0x344561, 0xdac29a, c, 0x465271][i],
          tx,
          0.26 + i * 0.51,
          tz,
          2 - i * 0.22,
          0.54,
        );
      for (const side of [-1, 1])
        put("cone", 0xf9cd76, tx + 0.61 * side, 2.39, tz, 0.44, 1.55);
      put("gem", c, tx, 2.74, tz, 1, 1.65);
      put("box", c, tx, 1.47, tz + 0.78, 0.68, 0.88, 0.09);
      put("gem", 0xffec96, tx, 1.48, tz + 0.87, 0.46, 0.55, 0.11);
    }
    for (const sign of [-1, 1]) {
      for (const a of [12, 24])
        put("box", 0xbdaa79, s * a, 0.005, 0, a === 24 ? 4 : 2.5, 0.022, 32);
      put("box", 0xc3ad78, s * 13, 0.008, sign * 8, 22, 0.022, 2.5);
      const cx = s * 18,
        cz = sign * 8;
      put("drum", 0x675772, cx, 0.03, cz, 5, 0.02);
      put("drum", 0xbaa887, cx, 0.05, cz, 4.54, 0.02);
      for (const a of [6, 19])
        for (const b of [4, 12]) {
          const x = a * s,
            z = b * sign;
          for (let i = -1; i <= 1; i++) {
            put("box", 0x53665e, x + i, 0.48, z, 0.99, 0.96, 1.22);
            put("box", 0x8eac55, x + i, 1, z, 1.06, 0.19, 1.36);
            blocks.push([x + i, z, 1.03]);
          }
          pine(x, z, 0.85);
          pine(x + 1, z, 0.62);
        }
    }
    for (let i = -32; i <= 32; i++) {
      if (onRoad(i)) continue;
      put("rock", 0x709384, s * 2.56, -0.24, i, 1.2, 0.62, 1.25);
      put("cone", 0xc3d853, s * 2.28, 0.24, i, 0.21, 0.84);
    }
  }
  put("box", 0x239ea9, 0, -0.55, 0, 5.1, 1, 72);
  for (let i = 0; i < 240; i++) {
    const z = rand() * 54 - 27;
    if (!onRoad(z))
      part(
        water,
        "drum",
        0x74dfd5,
        rand() * 4 - 2,
        -0.035,
        z,
        0.07,
        0.01,
        0.25 + rand(),
      );
  }
  bake(water);
  for (const z of lanes) {
    put("box", 0x876d57, 0, 0.037, z, 52, 0.045, 4.9);
    for (let i = -20; i <= 20; i++)
      for (let j = -2; j <= 2; j++) {
        const bridge = Math.abs(i) <= 2;
        const color = bridge
          ? choose([0xa86543, 0xc38c5b])
          : choose([0xcabfa7, 0xbcb39e, 0xd2c8b4, 0xd6c2a6]);
        put("box", color, i * 1.25, 0.067, z + j * 0.98, 1.216, 0.036, 0.95);
        if (!bridge && rand() < 0.45)
          put(
            "rock",
            0xb4ac96,
            i * 1.25 + rand() - 0.5,
            0.084,
            z + j * 0.98,
            0.32,
            0.012,
            0.15,
          );
      }
    for (const s of [-1, 1]) {
      put("box", 0x704734, 0, 0.14, z + s * 2.4, 6.4, 0.25, 0.23);
      for (const x of [-3, 3]) {
        put("drum", 0x644129, x, 0.44, z + s * 2.4, 0.44, 0.88);
        put("gem", 0xffd481, x, 0.95, z + s * 2.4, 0.45, 0.5);
      }
    }
  }
  // Batch repeated scenery per spatial cell so off-camera vegetation is culled.
  function pine(x, z, size) {
    shadow(x, z, 2.4 * size);
    const key = Math.floor(x / 10) + "," + Math.floor(z / 10);
    if (!clusters.has(key)) clusters.set(key, []);
    clusters.get(key).push([x, z, size]);
  }
  const tree = group(trees);
  part(tree, "drum", 0x744937, 0, 0.65, 0, 0.46, 1.3);
  for (let i = 0; i < 3; i++)
    part(
      tree,
      "cone",
      [0x175a4b, 0x268258, 0x67ad47][i],
      0,
      1.18 + i * 0.63,
      0,
      2.15 - i * 0.4,
      1.72,
    );
  const template = bake(tree);
  trees.remove(tree);
  for (let i = -40; i <= 40; i += 1.5)
    for (const s of [-1, 1]) {
      pine(i, s * (23 + rand() * 2), 1 + rand() * 0.55);
      pine(s * (34 + rand() * 2), i, 1.2);
    }
  for (const cluster of clusters.values()) {
    const batch = new T.InstancedMesh(
      template.geometry,
      template.material,
      cluster.length,
    );
    cluster.forEach(([x, z, k], i) =>
      batch.setMatrixAt(
        i,
        new T.Matrix4().makeScale(k, k, k).setPosition(x, 0, z),
      ),
    );
    trees.add(batch);
  }
  const detail = group(scene);
  for (let i = 0; i < 1400; i++) {
    const x = rand() * 66 - 33,
      z = rand() * 44 - 22;
    if (
      onRoad(z) ||
      Math.abs(x) < 3 ||
      Math.abs(Math.abs(x) - 24) < 2 ||
      Math.abs(Math.abs(x) - 12) < 1.4
    )
      continue;
    put(
      "drum",
      choose([0x85b547, 0x5ea34c, 0x9cbd5e]),
      x,
      0,
      z,
      0.4 + rand() * 1.4,
      0.009,
      0.72,
    );
    if (Math.abs(Math.abs(z) - 8) < 1.6) continue;
    if (rand() < 0.17) {
      for (let j = 0; j < 3; j++)
        put(
          "rock",
          choose([0x33804a, 0x579b33, 0x8cbd43]),
          x + 0.39 * j,
          0.26,
          z,
          0.92,
          0.55 + rand() * 0.51,
        );
    } else
      for (let j = 0; j < 3; j++)
        part(
          detail,
          "cone",
          j ? 0x569137 : 0xffca68,
          x + 0.13 * j,
          0.14,
          z,
          0.09,
          0.32 + rand() * 0.24,
        );
  }
  tile(detail);
  // Merge solid terrain separately from small detail for the low setting.
  tile(land);
  const target = group(scene, 2, 0.1, 0);
  part(target, "drum", 0x693829, 0, 0.85, 0, 0.32, 1.7);
  part(target, "box", 0x814e30, 0, 1, 0, 1.65, 0.18, 0.18);
  part(target, "rock", 0xffc466, 0, 1.78, 0, 0.78, 0.74);
  for (let i = 0; i < 3; i++)
    part(
      target,
      "drum",
      i === 1 ? 0xffeda6 : 0xe13d34,
      0,
      1.1,
      0.18 + i * 0.09,
      1.14 - i * 0.37,
      0.16,
    ).rotation.x = 1.12;
  bake(target);
  const enemies = [[-18, 0], ...lanes.map((z) => [1, z]), ...camps].map(
    ([x, z], i) => {
      const model = i ? target.clone() : target;
      if (i >= 4) {
        const beast = group(scene);
        part(beast, "rock", 0x674697, 0, 0.78, 0, 1.9, 1.63);
        for (const s of [-1, 1]) {
          part(beast, "cone", 0xffbe62, s * 0.53, 1.44, 0, 0.43, 0.85);
          part(beast, "gem", 0xff6864, s * 0.26, 0.98, 0.68, 0.32, 0.26);
          part(beast, "rock", 0x473868, s * 0.72, 0.42, 0.22, 0.64, 0.86);
        }
        bake(beast);
        model.children[0].geometry = beast.children[0].geometry;
        scene.remove(beast);
      }
      scene.add(model);
      model.position.set(x, 0.1, z);
      model.children[0].material = model.children[0].material.clone();
      return { model, hp: 100, timer: 0, flash: 0 };
    },
  );
  return {
    trees,
    detail,
    enemies,
    water,
    constrain(p) {
      for (const [x, z, r] of blocks) {
        const dx = p.x - x,
          dz = p.z - z,
          d = Math.hypot(dx, dz);
        if (d < r && d) {
          p.x = x + (dx * r) / d;
          p.z = z + (dz * r) / d;
        }
      }
      for (const axis of ["x", "z"])
        p[axis] = T.MathUtils.clamp(p[axis], -bounds[axis], bounds[axis]);
      p.y =
        Math.hypot(Math.abs(p.x) - 28, p.z) < 4
          ? 0.17
          : onRoad(p.z)
            ? 0.1
            : Math.abs(p.x) < 2.5
              ? -0.1
              : 0.025;
    },
  };
}
