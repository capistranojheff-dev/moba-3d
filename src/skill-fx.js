import * as T from "three";
import { group, part, bake } from "./models.js";
import { halfCone, skills } from "./skills.js";

export function skillEffects(scene) {
  const indicators = skills.map((s, i) => {
    const root = group(scene);
    const sector = i === 2 ? halfCone : Math.PI;
    for (const [inner, opacity] of [
      [0, 0.17],
      [s.range - 0.085, 0.88],
    ]) {
      const arc = new T.Mesh(
        new T.RingGeometry(
          inner,
          s.range,
          48,
          1,
          Math.PI / 2 - sector,
          sector * 2,
        ),
        new T.MeshBasicMaterial({
          color: 0x56faff,
          transparent: true,
          opacity,
          side: T.DoubleSide,
          depthWrite: false,
        }),
      );
      arc.rotation.x = Math.PI / 2;
      root.add(arc);
    }
    if (i === 1) {
      part(root, "box", 0x81ffff, 0, 0.02, 2.1, 0.21, 0.03, 4.2);
      part(root, "cone", 0xbaffff, 0, 0.02, 4.4, 1.12, 1.2, 0.11).rotation.x =
        Math.PI / 2;
    }
    root.visible = false;
    return root;
  });
  const wind = group(scene);
  wind.scale.setScalar(skills[0].range / 4);
  for (let i = 0; i < 3; i++) {
    const mesh = new T.Mesh(
      new T.RingGeometry(2.55 + i * 0.57, 2.71 + i * 0.57, 32, 1, i * 2, 4.25),
      new T.MeshBasicMaterial({
        color: i ? 0x73ffff : 0xffffff,
        transparent: true,
        opacity: 0.73 - i * 0.13,
        side: T.DoubleSide,
        depthWrite: false,
      }),
    );
    mesh.rotation.x = Math.PI / 2;
    mesh.position.y = i * 0.36;
    wind.add(mesh);
  }
  wind.visible = false;
  const slam = group(scene),
    cracks = group(slam),
    wave = group(slam);
  for (let i = -2; i <= 2; i++) {
    const a = i * 0.34;
    for (let k = 1; k <= 5; k++) {
      const x = Math.sin(a) * k,
        z = Math.cos(a) * k;
      part(
        cracks,
        "box",
        k % 2 ? 0xffcb50 : 0x94360e,
        x,
        0.02,
        z,
        0.11,
        0.04,
        1.22,
      ).rotation.y = a + (k % 2 ? 0.19 : -0.19);
    }
    part(
      wave,
      "gem",
      0xffc336,
      Math.sin(a) * 5,
      0.36,
      Math.cos(a) * 5,
      0.52,
      1.35,
      1.12,
    ).rotation.y = a;
  }
  part(wave, "gem", 0xffeb85, 0, 0.57, 2.65, 0.28, 1.57, 5.4);
  bake(cracks);
  bake(wave);
  const shock = new T.Mesh(
    new T.RingGeometry(5.32, 5.6, 40, 1, Math.PI / 2 - halfCone, 2 * halfCone),
    new T.MeshBasicMaterial({
      color: 0xffeb9c,
      side: T.DoubleSide,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  shock.rotation.x = Math.PI / 2;
  const ripple = shock.clone();
  ripple.material = shock.material.clone();
  ripple.scale.setScalar(0.8);
  ripple.position.y = 0.07;
  wave.add(shock, ripple);
  slam.scale.setScalar(skills[2].range / 5.6);
  slam.visible = false;
  const dust = new T.OctahedronGeometry(0.11),
    streak = new T.BoxGeometry(0.12, 0.08, 1.4);
  const particles = Array.from({ length: 52 }, () => {
    const mesh = new T.Mesh(dust, new T.MeshBasicMaterial());
    mesh.visible = false;
    scene.add(mesh);
    return { mesh, v: new T.Vector3(), life: 0 };
  });
  let cursor = 0,
    timer = 0;
  function emit(p, color, y, life, speed, angle, trail = false) {
    const a = particles[cursor++ % particles.length];
    a.life = life;
    a.mesh.geometry = trail ? streak : dust;
    a.mesh.material.color.setHex(color);
    a.mesh.visible = true;
    a.mesh.position.copy(p);
    a.mesh.position.y += y;
    a.mesh.rotation.y = angle;
    a.v.set(Math.sin(angle) * speed, speed * 1.7, Math.cos(angle) * speed);
  }
  return {
    bolt(source, target) {
      const a = source.model.position,
        b = target.model.position,
        angle = Math.atan2(b.x - a.x, b.z - a.z);
      emit(a, source.team === 1 ? 0x46efff : 0xff6041, 1, 0.18, 0, angle, true);
      particles[(cursor - 1) % particles.length].v
        .subVectors(b, a)
        .multiplyScalar(6);
    },
    level(p) {
      for (let i = 0; i < 25; i++)
        emit(p, 0xffd631, 0.25, 0.72, 1.6 + (i % 4) * 0.56, i * 2.4);
    },
    draw(dt, p, pose, aim, angle, high) {
      indicators.forEach((m, i) => {
        m.visible = aim?.i === i && !aim.cancel;
        if (m.visible) {
          m.position.set(p.x, 0.26, p.z);
          m.rotation.y = angle;
        }
      });
      wind.visible = !!pose?.cast && pose.index === 0 && pose.active;
      if (wind.visible) {
        wind.position.copy(p);
        wind.position.y += 0.4;
        wind.rotation.y = pose.turn;
      }
      if (pose?.cast && pose.index === 1 && pose.active) {
        emit(p, 0x93faff, 1, 0.16, 0, pose.angle, true);
        if (high) emit(p, 0xdec198, 0.18, 0.27, 1.4, Math.random() * 6.28);
      }
      if (pose?.cast && pose.index === 2 && pose.hit) {
        timer = 1.05;
        slam.position.set(p.x, 0.2, p.z);
        slam.rotation.y = pose.angle;
      }
      slam.visible = (timer -= dt) > 0;
      wave.visible = timer > 0.69;
      shock.material.opacity = T.MathUtils.smoothstep(timer, 0.69, 0.88);
      ripple.material.opacity = 0.65 * shock.material.opacity;
      ripple.scale.setScalar(1.35 - 0.63 * timer);
      wave.scale.setScalar(Math.min(1, (1.08 - timer) * 4));
      for (const a of particles)
        if (a.life > 0) {
          a.mesh.visible = (a.life -= dt) > 0;
          a.mesh.position.addScaledVector(a.v, dt);
          a.mesh.scale.setScalar(Math.max(0, Math.min(1, a.life * 6)));
        }
    },
  };
}
