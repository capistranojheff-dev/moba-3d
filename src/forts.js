import { scenery } from "./assets.js";
import * as T from "three";
import { group, part, bake } from "./models.js";

export function fort(scene, x, z, core) {
  const model = group(scene, x, 0, z),
    team = x < 0 ? 1 : -1;
  const blue = team === 1,
    color = blue ? 0x34daff : 0xff495a,
    stone = blue ? 0x405477 : 0x51283e,
    gold = 0xffcc71;
  const k = core ? 1.42 : 1;
  const source = scenery(
    "building_" + (core ? "castle_" : "tower_A_") + (blue ? "blue" : "red"),
  );
  let flashMaterial;
  if (source) {
    const mount = group(model);
    mount.scale.set(core ? 1.34 : 1.62, core ? 0.85 : 1.11, core ? 1.34 : 1.62);
    const castle = source.clone();
    castle.traverse((m) => {
      if (m.isMesh) {
        flashMaterial ??= m.material.clone();
        m.material = flashMaterial;
      }
    });
    mount.add(castle);
  } else {
    for (const [i, w] of [2.15, 1.98, 1.64, 1.4, 1.28, 1.64, 1.8].entries()) {
      part(
        model,
        "drum",
        [stone, gold, stone, stone, color, stone, gold][i],
        0,
        0.21 + i * 0.31,
        0,
        w * k,
        0.34,
      );
    }
    const n = blue ? 6 : 5;
    for (let i = 0; i < n; i++) {
      const a = (i * 2 * Math.PI) / n,
        dx = Math.sin(a) * k,
        dz = Math.cos(a) * k;
      part(model, "taper", stone, dx * 0.79, 1.34, dz * 0.79, 0.44, 1.82);
      part(model, "gem", gold, dx * 0.9, 1.51, dz * 0.9, 0.28, 1.32);
      part(
        model,
        "cone",
        blue ? 0xffdb86 : 0xc23c51,
        dx * 0.85,
        2.29,
        dz * 0.85,
        0.44,
        blue ? 1.03 : 1.7,
      );
      if (core)
        part(model, "gem", color, dx * 1.36, 1.1, dz * 1.36, 0.39, 1.54);
    }
    const body = bake(model);
    body.material = body.material.clone();
    flashMaterial = body.material;
  }
  const jewel = part(
    model,
    "gem",
    color,
    0,
    core ? 3.67 : 3,
    0,
    k * 0.63,
    core ? 1.65 : 1.12,
  );
  jewel.material = jewel.material.clone();
  jewel.material.emissive.setHex(color).multiplyScalar(0.42);
  const halo = new T.Mesh(
    new T.TorusGeometry(0.69 * k, 0.038, 4, 30),
    new T.MeshBasicMaterial({ color: gold }),
  );
  halo.position.y = jewel.position.y;
  halo.rotation.x = 1.08;
  model.add(halo);
  const radius = core ? 5 : 5.7;
  const zone = new T.Mesh(
    new T.RingGeometry(radius - 0.055, radius, 64),
    new T.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.58,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  );
  zone.position.set(x, 0.2, z);
  zone.rotation.x = -Math.PI / 2;
  scene.add(zone);
  const orb = new T.Mesh(
    new T.OctahedronGeometry(0.2),
    new T.MeshBasicMaterial({ color }),
  );
  orb.visible = false;
  scene.add(orb);
  const max = core ? 950 : 540;
  return {
    model,
    flashMaterial,
    team,
    core,
    kind: core ? "core" : "tower",
    structure: true,
    hp: max,
    max,
    attack: core ? 43 : 57,
    reach: radius,
    defense: 15,
    wait: 0,
    flash: 0,
    fall: 0,
    stun: 0,
    credit: 0,
    animate(t, p) {
      orb.visible = !!this.shot;
      if (this.shot) {
        const u = 1 - this.flight / 0.32;
        orb.position.copy(model.position).lerp(this.shot.model.position, u);
        orb.position.y += 3 - 2.35 * u;
      }
      zone.visible = !!this.hp && p.distanceTo(model.position) < radius + 3;
      jewel.rotation.y = t;
      halo.rotation.z = t * 0.8;
      halo.rotation.y = Math.sin(t) * 0.6;
      jewel.position.y = (core ? 3.67 : 3) + 0.12 * Math.sin(t * 2);
      model.scale.y = this.hp ? 1 : Math.max(0.01, this.fall / 0.52);
    },
  };
}

export function fortTarget(t, all, h) {
  let best = Infinity,
    chosen = null;
  for (const e of all) {
    if (
      !e.hp ||
      e.team === t.team ||
      !(e.minion || e.kind === "hero" || e === h)
    )
      continue;
    const d = t.model.position.distanceToSquared(e.model.position);
    if (d > t.reach * t.reach) continue;
    const score = d + (e.aggression > 0 ? 0 : e.minion ? 100 : 200);
    if (score < best) {
      best = score;
      chosen = e;
    }
  }
  return chosen;
}
