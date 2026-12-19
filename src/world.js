import * as T from "three";
import { group, part, bake } from "./models.js";

export const bounds = { x: 27, z: 10 };
export function battlefield(scene) {
  let seed = 17;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const choose = (a) => a[Math.floor(rand() * a.length)];
  const land = group(scene),
    water = group(scene),
    trees = group(scene);
  const put = (...a) => part(land, ...a);
  const blocks = [];
  const shadow = (x, z, w, d = w) =>
    put("drum", 0x39744e, x, 0.012, z, w, 0.014, d);
  for (const s of [-1, 1]) {
    put("box", 0x72af50, s * 27.5, -0.51, 0, 50, 1, 56);
    const x = s * 25,
      c = s > 0 ? 0xff454e : 0x329dff;
    for (let i = 0; i < 3; i++)
      put(
        "drum",
        [0x536677, c, 0xd2c498][i],
        x,
        0.02 + i * 0.035,
        0,
        8 - i * 0.65,
        0.06,
      );
    put("drum", 0x334256, x, 0.35, 0, 2.7, 0.55);
    put("taper", 0xf1be59, x, 0.72, 0, 2.1, 0.23);
    put("gem", c, x, 2.4, 0, 2, 3.4);
    blocks.push([x, 0, 1.7]);
    for (const sign of [-1, 1]) {
      for (const a of [20, 8]) {
        const px = a * s,
          z = sign * 3.7;
        shadow(px, z, 1.45);
        put("drum", 0x556175, px, 0.34, z, 1, 0.68);
        put("drum", 0x75482c, px, 1.8, z, 0.13, 3.6);
        put("gem", 0xffce59, px, 3.65, z, 0.34, 0.57);
        put("box", c, px + s * 0.56, 2.63, z, 1.1, 1.36, 0.09);
        put("gem", 0xffe197, px + s * 0.56, 2.63, z, 0.61, 0.84, 0.14);
        blocks.push([px, z, 0.85]);
      }
    }
    for (let i = 0; i < 53; i++) {
      const z = i * 0.8 - 20;
      if (Math.abs(z) < 2.9) continue;
      put(
        "rock",
        choose([0x617e77, 0x829482, 0x99aa91]),
        s * 2.55,
        -0.13,
        z,
        1 + rand(),
        0.45 + rand(),
        1.5,
      );
      if (rand() < 0.5) put("cone", 0xadd343, s * 2.21, 0.22, z, 0.23, 0.91);
    }
  }
  put("box", 0x239ea9, 0, -0.55, 0, 5.1, 1, 56);
  for (let i = 0; i < 135; i++) {
    const z = rand() * 30 - 15;
    if (Math.abs(z) > 2.8)
      part(
        water,
        "drum",
        choose([0x69ded3, 0x38bcb9]),
        rand() * 4 - 2,
        -0.035,
        z,
        0.06 + rand() * 0.12,
        0.01,
        0.3 + rand(),
      );
  }
  bake(water);
  put("box", 0x796854, 0, -0.025, 0, 43, 0.1, 5.2);
  for (let i = -14; i <= 14; i++)
    for (let j = -2; j <= 2; j++) {
      const x = i * 1.46 + (Math.abs(i) > 3 ? (j % 2) * 0.48 : 0);
      const bridge = Math.abs(i) <= 2;
      const tint = bridge
        ? choose([0x966040, 0xb57c4d, 0xc38c5b])
        : choose([0xc7ba98, 0xcfc4a7, 0xb1ad92, 0xddd0ad]);
      put(
        "box",
        tint,
        x,
        0.044 + rand() * 0.012,
        j * 1.02,
        1.42,
        0.065,
        0.98,
      ).rotation.y = bridge ? 0 : (rand() - 0.5) * 0.055;
    }
  for (const s of [-1, 1]) {
    put("box", 0x69412e, 0, 0.13, s * 2.5, 7.5, 0.21, 0.22);
    for (const x of [-3.5, 3.5]) {
      put("drum", 0x573628, x, 0.39, s * 2.5, 0.43, 0.85);
      put("drum", 0xeeba69, x, 0.75, s * 2.5, 0.46, 0.12);
    }
    for (let i = 0; i < 95; i++) {
      const x = rand() * 42 - 21;
      if (Math.abs(x) < 3.8) continue;
      put(
        "rock",
        choose([0x9fa488, 0x859264, 0xadc455]),
        x,
        0.02,
        s * (2.55 + rand() * 0.27),
        0.28 + rand() * 0.6,
        0.23,
        0.61,
      );
    }
  }
  for (let i = 0; i < 650; i++) {
    const x = rand() * 68 - 34,
      z = rand() * 32 - 16;
    if (Math.abs(z) < 3 || Math.abs(x) < 3.3) continue;
    const r = rand();
    put(
      "drum",
      choose([0x80b74b, 0x66a849, 0x92bf56]),
      x,
      0.002,
      z,
      0.45 + r * 1.6,
      0.01,
      0.6 + r,
    );
    if (Math.abs(z) > 11 || Math.abs(x) > 28 || (z < -5 && r > 0.66)) {
      const size =
        (z > 10 && z < 14) || (z < 0 && z > -11)
          ? 0.76 + rand() * 0.25
          : 1 + rand();
      shadow(x - 0.3, z - 0.45, size * 2.1, size * 2.4);
      part(trees, "drum", 0x714032, x, 0.64, z, 0.42 * size, 1.4);
      for (let k = 0; k < 3; k++)
        part(
          trees,
          "cone",
          [0x155945, 0x258154, 0x56a944][k],
          x,
          (1.23 + k * 0.64) * size,
          z,
          (2 - k * 0.37) * size,
          1.68 * size,
        );
      if (Math.abs(z) < 11 && Math.abs(x) < 28) blocks.push([x, z, 0.75]);
    } else if (r < 0.27) {
      shadow(x, z, 1.7);
      for (let k = 0; k < 3; k++)
        put(
          "rock",
          choose([0x358446, 0x519c36, 0x87bd3b]),
          x + k * 0.46 - 0.46,
          0.3,
          z,
          0.95,
          0.68 + rand() * 0.62,
        );
    } else if (r < 0.39) {
      shadow(x - 0.12, z - 0.12, 1.62, 1.23);
      put("rock", 0x7a8981, x, 0.2, z, 1.5, 0.97, 1.1);
    } else if (r < 0.63) {
      for (let k = 0; k < 4; k++)
        put(
          "gem",
          choose([0xffde59, 0xfff4cf, 0xf69870]),
          x + rand() * 0.65,
          0.18,
          z + rand() * 0.47,
          0.14,
          0.32,
        );
    }
  }
  bake(trees);
  bake(land);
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
  return {
    trees,
    target,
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
        Math.abs(p.z) < 2.6 || (Math.abs(p.x) > 21 && Math.abs(p.z) < 4)
          ? 0.1
          : Math.abs(p.x) < 2.5
            ? -0.12
            : 0.02;
    },
  };
}
