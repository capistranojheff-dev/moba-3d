import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  parent.add(g);
  g.position.set(x, y, z);
  return g;
}

const shapes = {
  box: new T.BoxGeometry(),
  rock: new T.DodecahedronGeometry(0.5),
  gem: new T.OctahedronGeometry(0.5),
  cone: new T.ConeGeometry(0.5, 1, 7),
  drum: new T.CylinderGeometry(0.5, 0.5, 1, 10),
  taper: new T.CylinderGeometry(0.5, 0.35, 1, 8),
};
const materials = new Map();
export function part(parent, type, color, x, y, z, w, h, d = w) {
  if (!materials.has(color))
    materials.set(
      color,
      new T.MeshLambertMaterial({ color, flatShading: true }),
    );
  const mesh = new T.Mesh(shapes[type], materials.get(color));
  parent.add(mesh);
  mesh.position.set(x, y, z);
  mesh.scale.set(w, h, d);
  return mesh;
}

// Bake rigid pieces into a single vertex-colored mesh in their parent's space.
const paint = new T.MeshLambertMaterial({
  vertexColors: true,
  flatShading: true,
});
export function bake(g) {
  const pieces = g.children.filter((m) => m.isMesh);
  const geos = pieces.map((m) => {
    m.updateMatrix();
    const geo = m.geometry.index
      ? m.geometry.toNonIndexed()
      : m.geometry.clone();
    geo.applyMatrix4(m.matrix);
    geo.deleteAttribute("uv");
    const colors = new T.BufferAttribute(
      new Float32Array(geo.attributes.position.count * 3),
      3,
    );
    const { r, g, b } = m.material.color;
    for (let i = 0; i < colors.count; i++) colors.setXYZ(i, r, g, b);
    geo.setAttribute("color", colors);
    return geo;
  });
  g.remove(...pieces);
  const mesh = new T.Mesh(mergeGeometries(geos), paint);
  g.add(mesh);
  return mesh;
}

export const matchScale = 0.7;
export function warrior(scene) {
  const root = group(scene),
    body = group(root, 0, 0.84);
  const gold = 0xffbc48,
    steel = 0xd6ecff,
    dark = 0x19233f,
    blue = 0x2454ce;
  const piece = (...args) => part(body, ...args);
  piece("taper", blue, 0, 0.09, 0, 0.87, 0.64, 0.57);
  piece("taper", steel, 0, 0.32, 0, 0.93, 0.35, 0.62);
  piece("gem", gold, 0, 0.28, 0.31, 0.41, 0.44, 0.14);
  piece("gem", 0x00ffff, 0, 0.28, 0.38, 0.19, 0.24, 0.09);
  piece("drum", dark, 0, -0.05, 0, 0.79, 0.14, 0.58);
  piece("box", gold, 0, -0.05, 0.31, 0.2, 0.15, 0.06);
  piece("taper", blue, 0, 0.12, -0.42, 0.97, 1.23, 0.13).rotation.x = 0.34;
  piece("drum", gold, 0, 0.54, 0, 0.69, 0.15, 0.65);
  piece("rock", steel, 0, 0.88, 0, 0.88, 0.91, 0.84);
  piece("box", dark, 0, 0.84, 0.32, 0.6, 0.26, 0.14);
  piece("box", gold, 0, 0.83, 0.41, 0.09, 0.39, 0.07);
  piece("rock", blue, 0, 1.34, -0.17, 0.24, 0.37, 0.88).rotation.x = 0.33;
  piece("cone", blue, 0, 1.15, -0.56, 0.26, 0.62).rotation.x = 0.55;
  let sword;
  const knees = [],
    feet = [];
  const legs = [],
    arms = [];
  for (const s of [-1, 1]) {
    piece("box", 0x56ffff, s * 0.15, 0.85, 0.4, 0.17, 0.05, 0.02).rotation.z =
      s * 0.16;
    piece("cone", gold, s * 0.36, 1, 0.02, 0.19, 0.55).rotation.z = -s * 0.46;
    const leg = group(root, s * 0.205, 0.76);
    part(leg, "drum", dark, 0, -0.24, 0, 0.32, 0.49);
    const knee = group(leg, 0, -0.39);
    knees.push(knee);
    const foot = group(knee, 0, -0.26);
    feet.push(foot);
    part(knee, "taper", steel, 0, -0.12, 0, 0.38, 0.32);
    part(foot, "box", dark, 0, 0, 0.055, 0.35, 0.21, 0.47);
    part(leg, "drum", gold, 0, -0.39, 0, 0.4, 0.07);
    bake(knee);
    bake(foot);
    legs.push(leg);
    const arm = group(body, s * 0.51, 0.37, 0);
    part(arm, "drum", dark, 0, -0.31, 0, 0.29, 0.59);
    part(arm, "rock", gold, 0, -0.02, 0, 0.63, 0.51, 0.66);
    part(arm, "rock", blue, 0, 0.06, 0, 0.59, 0.49, 0.62);
    part(arm, "taper", steel, 0, -0.46, 0.04, 0.38, 0.31);
    part(arm, "rock", dark, 0, -0.65, 0.1, 0.35, 0.35);
    arm.rotation.z = s * 0.16;
    arms.push(arm);
    if (s === -1) {
      sword = group(arm, 0, -0.64, 0.12);
      sword.rotation.x = 0.92;
      sword.rotation.z = 0.46;
      part(sword, "drum", gold, 0, 0.05, 0, 0.1, 0.66);
      part(sword, "gem", gold, 0, 0.34, 0, 0.75, 0.23, 0.22);
      part(sword, "box", steel, 0, 0.92, 0, 0.26, 1.06, 0.1);
      part(sword, "cone", steel, 0, 1.61, 0, 0.29, 0.38, 0.12);
      part(sword, "box", 0x24ceff, 0, 0.91, 0.055, 0.07, 0.96, 0.02);
      part(sword, "gem", 0x67ffff, 0, 0.35, 0.13, 0.21, 0.26, 0.09);
      sword.scale.y = 1.12;
      bake(sword);
    }
    bake(leg);
    bake(arm);
  }
  piece("gem", gold, 0, 0.2, -0.46, 0.39, 0.5, 0.11);
  bake(body);
  root.scale.y = 1.08;
  let phase = 0,
    stride = 0;
  return {
    root,
    sword,
    animate(t, dt, speed, pose = {}) {
      stride = T.MathUtils.damp(stride, speed, 19, dt);
      phase += dt * (6 + stride * 9) * Math.min(1, stride * 5);
      const { weight = 0, sweep = 0, index = 0, cast = false } = pose;
      const overhead = index === 2;
      const swing = Math.sin(phase) * stride;
      const twist = overhead
        ? -0.06 - sweep * 0.32
        : sweep * (index === 1 ? -1 : 1);
      const drive = weight * (1 - Math.abs(sweep) * 0.6);
      body.position.set(
        0.035 * swing,
        0.84 + 0.024 * Math.sin(t * 3) + 0.045 * Math.abs(swing) - 0.07 * drive,
        0.16 * drive,
      );
      body.rotation.set(
        0.17 * stride + drive * (overhead ? 0.21 : 0.1),
        0.17 * swing * (1 - weight) + weight * (twist + 0.51),
        -0.055 * swing - 0.11 * weight * twist,
      );
      if (cast) {
        if (index === 0) {
          body.rotation.y = weight * 0.48;
          body.rotation.z = 0.17 * weight;
        }
        if (index === 1) {
          body.rotation.x += weight * 0.4;
          body.rotation.y = 0.46 * weight;
          body.position.z += weight * 0.27;
        }
        if (index === 2) {
          body.rotation.x += weight * (sweep * 0.28 + 0.09);
          body.position.y -= weight * 0.12;
        }
      }
      for (let i = 0; i < 2; i++) {
        const s = i ? 1 : -1,
          lift = Math.max(0, s * Math.cos(phase)) * stride;
        const bend = 0.98 * lift + 0.26 * drive;
        const thigh =
          s * swing * 0.72 -
          bend * 0.5 +
          s * 0.34 * drive * (1 - stride) +
          (cast && index === 1 ? s * 0.6 * weight : 0);
        legs[i].rotation.x = thigh;
        legs[i].position.y =
          0.76 -
          0.39 * (1 - Math.cos(thigh)) -
          0.26 * (1 - Math.cos(thigh + bend)) +
          0.21 * lift;
        knees[i].rotation.x = bend;
        feet[i].rotation.x = -thigh - bend + 0.33 * lift;
        const pitch =
          cast && !overhead
            ? i
              ? 0.82
              : index === 0
                ? -1.37
                : -1.63
            : i
              ? 0.48
              : overhead
                ? -1.55 + sweep * 1.1
                : -1.48 + sweep * (index === 1 ? -0.53 : 0.28);
        arms[i].rotation.set(
          T.MathUtils.lerp(-s * swing * 0.64 - 0.12, pitch, weight),
          0,
          s * (0.16 + 0.21 * weight),
        );
      }
      sword.rotation.x = T.MathUtils.lerp(0.92 + 0.26 * swing, 3.07, weight);
      sword.rotation.z = 0.46 * (1 - weight);
    },
  };
}
