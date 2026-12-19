import * as T from "three";

export const range = 2.04;
export const distanceToTarget = (e, p) =>
  Math.max(
    0,
    p.distanceTo(e.model.position) - (e.structure ? (e.core ? 1.1 : 0.65) : 0),
  );
export function nearest(enemies, p, r = range) {
  let target = null;
  for (const e of enemies) {
    const d = distanceToTarget(e, p);
    if (e.hp > 0 && d <= r) {
      target = e;
      r = d;
    }
  }
  return target;
}

// The blade crosses center at impact. Moving shortens only the recovery.
export function action(index, cast = false) {
  const impact = cast ? 0.29 : index === 2 ? 0.26 : 0.18;
  let time = 0;
  return {
    index,
    cast,
    weight: 0,
    sweep: -1,
    hit: false,
    done: false,
    step(dt, moving) {
      const before = time;
      time += dt;
      const end = impact + 0.14;
      this.hit = before < impact && time >= impact;
      this.weight =
        T.MathUtils.smoothstep(time, 0, impact - 0.06) *
        (1 - T.MathUtils.smoothstep(time, end, end + (moving ? 0.105 : 0.24)));
      this.sweep =
        2 * T.MathUtils.smoothstep(time, impact - 0.12, impact + 0.12) - 1;
      if (this.hit) this.sweep = 0;
      this.trail = Math.abs(time - impact) < 0.125 && !cast;
      this.done = time >= end && this.weight === 0;
    },
  };
}

export function sound() {
  let ctx, noise;
  return {
    unlock() {
      try {
        ctx ??= new (window.AudioContext || window.webkitAudioContext)();
        ctx.resume().catch(() => {});
      } catch {}
    },
    level() {
      if (!ctx || ctx.state !== "running") return;
      for (const [i, f] of [523, 659, 784, 1046].entries()) {
        const o = ctx.createOscillator(),
          g = ctx.createGain(),
          t = ctx.currentTime + i * 0.085;
        o.frequency.value = f;
        g.gain.setValueAtTime(0.12, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
        o.connect(g).connect(ctx.destination);
        o.start(t);
        o.stop(t + 0.37);
      }
    },
    play(hit, index) {
      if (!ctx || ctx.state !== "running") return;
      const src = ctx.createOscillator(),
        gain = ctx.createGain(),
        t = ctx.currentTime;
      // A short filtered breath of noise gives each sweep a different edge.
      if (!noise) {
        noise = ctx.createBuffer(
          1,
          Math.ceil(ctx.sampleRate * 0.18),
          ctx.sampleRate,
        );
        const data = noise.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      }
      const rush = ctx.createBufferSource(),
        filter = ctx.createBiquadFilter();
      rush.buffer = noise;
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(hit ? 5500 : 900 + index * 350, t);
      filter.frequency.exponentialRampToValueAtTime(hit ? 1500 : 4800, t + 0.1);
      rush.connect(filter).connect(gain);
      rush.start();
      src.type = hit ? "triangle" : "sine";
      src.frequency.setValueAtTime(
        hit ? (index === 3 ? 170 : 530 - index * 55) : 320 - index * 55,
        t,
      );
      src.frequency.exponentialRampToValueAtTime(hit ? 54 : 83, t + 0.12);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.exponentialRampToValueAtTime(
        hit ? (index === 3 ? 0.48 : 0.24) : 0.085,
        t + 0.012,
      );
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      src.connect(gain).connect(ctx.destination);
      src.start();
      src.stop(t + 0.17);
    },
  };
}

export function effects(scene, root, hud) {
  function ring(inner, outer, angle) {
    const mesh = new T.Mesh(
      new T.RingGeometry(inner, outer, 32, 1, -angle / 2, angle),
      new T.MeshBasicMaterial({
        color: 0xffea96,
        transparent: true,
        side: T.DoubleSide,
        depthWrite: false,
      }),
    );
    mesh.visible = false;
    return mesh;
  }
  const arc = ring(1.94, 2.08, 1.96),
    pulse = ring(0.95, 1, Math.PI * 2);
  const edge = ring(2.09, 2.14, 1.75);
  edge.material.color.setHex(0x91ffff);
  root.add(arc, edge);
  scene.add(pulse);
  pulse.rotation.x = -Math.PI / 2;
  pulse.material.color.setHex(0x69ffff);
  let pulseTime = 0,
    cursor = 0,
    count = 0;
  const sparks = Array.from({ length: 24 }, () => {
    const mesh = new T.Mesh(
      new T.OctahedronGeometry(0.085),
      new T.MeshBasicMaterial({ color: 0xffdc64 }),
    );
    mesh.visible = false;
    scene.add(mesh);
    return { mesh, v: new T.Vector3(), life: 0 };
  });
  const numbers = Array.from({ length: 10 }, () => {
    const el = document.createElement("b");
    el.className = "damage";
    el.hidden = true;
    hud.append(el);
    return { el, pos: new T.Vector3(), life: 0 };
  });
  return {
    pulse(pos) {
      pulse.position.copy(pos);
      pulse.position.y = 0.23;
      pulseTime = 0.32;
    },
    impact(e, damage, high) {
      e.flash = 0.115;
      const n = numbers[count++ % numbers.length];
      n.life = 0.65;
      n.el.hidden = false;
      n.el.textContent = "−" + damage;
      n.pos.copy(e.model.position);
      for (let i = 0; i < (high ? 9 : 3); i++) {
        const a = i * 2.4,
          s = sparks[cursor++ % sparks.length];
        s.life = 0.24;
        s.mesh.visible = true;
        s.mesh.position.copy(e.model.position);
        s.mesh.position.y += 1.3;
        s.v.set(5 * Math.cos(a), Math.random() * 6, 5 * Math.sin(a));
      }
    },
    update(dt, pose, label) {
      arc.visible = !!pose?.trail;
      edge.visible = arc.visible;
      if (arc.visible) {
        const reverse = pose.index === 1 ? -1 : 1;
        arc.rotation.order = "YXZ";
        arc.rotation.set(
          Math.PI / 2,
          pose.sweep * reverse - 0.36 * reverse,
          Math.PI / 2,
        );
        arc.position.y = 1.23 - 0.38 * pose.sweep * reverse;
        if (pose.index === 2) {
          arc.rotation.set(0, Math.PI / 2, Math.PI - pose.sweep);
          arc.position.y = 1.19;
        }
        edge.position.copy(arc.position);
        edge.quaternion.copy(arc.quaternion);
        edge.material.opacity = 0.65 * (1 - Math.abs(pose.sweep));
        arc.material.opacity = 0.86 * (1 - 0.65 * Math.abs(pose.sweep));
      }
      pulse.visible = (pulseTime -= dt) > 0;
      if (pulse.visible) {
        pulse.scale.setScalar(3.2 - 0.2 * pulseTime);
        pulse.material.opacity = pulseTime * 3;
      }
      for (const s of sparks)
        if (s.life > 0) {
          s.mesh.visible = (s.life -= dt) > 0;
          s.v.y -= dt * 24;
          s.mesh.position.addScaledVector(s.v, dt);
          s.mesh.scale.setScalar(Math.max(0, s.life * 5));
        }
      for (const n of numbers)
        if (n.life > 0) {
          n.el.hidden = (n.life -= dt) <= 0;
          n.el.style.opacity = Math.min(1, n.life * 5);
          label(n.el, n.pos, 3.1 + (0.65 - n.life) * 1.8);
        }
    },
  };
}
