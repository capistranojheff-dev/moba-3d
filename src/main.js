import { player, cast, reason, skills } from "./skills.js";
import { army, simulate, hurt, recover } from "./units.js";
import { skillUI } from "./skill-ui.js";
import { skillEffects } from "./skill-fx.js";
import { display, minimap } from "./display.js";
import { action, nearest, sound, effects } from "./combat.js";
import * as T from "three";
import { warrior } from "./models.js";
import { battlefield, bounds } from "./world.js";
import { controls } from "./input.js";

const $ = (id) => document.getElementById(id);
const canvas = $("game");
const renderer = new T.WebGLRenderer({
  canvas,
  alpha: false,
  antialias: false,
  powerPreference: "high-performance",
});
canvas.addEventListener("webglcontextlost", () =>
  window.fail("Graphics paused. Reload to restart."),
);
const scene = new T.Scene();
scene.background = new T.Color(0x86c5ca);
const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
const sun = new T.DirectionalLight(0xffedce, 2.1);
sun.position.set(-6, 10, 5);
scene.add(sun, new T.HemisphereLight(0xe2f5ff, 0xacc0bb, 1.78));
const hero = warrior(scene),
  p = hero.root.position;
const { enemies, constrain, water, trees, detail } = battlefield(scene);
p.set(-5, 0.1, 0);
hero.root.rotation.y = -0.36;
// Contact shadows keep the mobile renderer to one pass.
function shade(parent, r) {
  const mesh = new T.Mesh(
    new T.CircleGeometry(r, 20),
    new T.MeshBasicMaterial({
      color: 0x071125,
      opacity: 0.32,
      transparent: true,
      depthWrite: false,
    }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.02;
  parent.add(mesh);
}
shade(hero.root, 0.76);
const h = player(hero.root),
  units = army(scene, enemies),
  foes = units.filter((e) => e.team === -1);
const special = skillEffects(scene);
for (const e of units) {
  shade(e.model, 0.7);
  e.bar = $("enemy").cloneNode(true);
  e.bar.removeAttribute("id");
  e.bar.className = e.team === 1 ? "enemy ally" : "enemy";
  $("hud").append(e.bar);
}
trees.visible = false;
const input = controls($("stick"), $("attack")),
  audio = sound(),
  fx = effects(scene, hero.root, $("hud")),
  map = minimap();
let playing = false,
  elapsed = 0,
  combo = 0,
  expires = 0,
  pose = null,
  freeze = 0,
  shake = 0,
  queued = false;
const follow = new T.Vector3(),
  velocity = new T.Vector3(),
  direction = new T.Vector3();
let quality = 1;
const screenState = display(resize, () => {
  input.reset();
  ui.reset();
  queued = false;
});
const ui = skillUI(
  h,
  () => playing && !screenState.paused,
  () => elapsed,
  start,
);
function resize() {
  const aspect = innerWidth / innerHeight;
  const height = playing
    ? Number($("distance").value)
    : Math.max(4.6, 7 / aspect);
  camera.top = height / 2;
  camera.bottom = -camera.top;
  camera.right = camera.top * aspect;
  camera.left = -camera.right;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(
    Math.min(
      devicePixelRatio,
      1.75,
      Math.sqrt(1250000 / (innerWidth * innerHeight)),
    ) * quality,
  );
  renderer.setSize(innerWidth, innerHeight, false);
  if (!playing) {
    const portrait = aspect < 1;
    follow.set(p.x - (portrait ? 0 : 0.235 * height * aspect), 1.05, 0);
    camera.position.copy(follow).add(new T.Vector3(0, 6, 17));
    camera.lookAt(follow);
  }
}
resize();
$("play").onclick = () => {
  screenState.enter();
  audio.unlock();
  playing = true;
  trees.visible = true;
  $("menu").hidden = true;
  $("hud").hidden = false;
  p.set(-24, 0.13, 0);
  hero.root.rotation.y = Math.PI / 2;
  follow.copy(p);
  camera.position.copy(follow).add(new T.Vector3(0, 14, 12));
  camera.lookAt(follow);
  resize();
};
function heading(i, angle) {
  if (angle !== null) return angle;
  const target = nearest(foes, p, skills[i].range);
  if (target)
    return Math.atan2(
      target.model.position.x - p.x,
      target.model.position.z - p.z,
    );
  return velocity.lengthSq() > 0.02
    ? Math.atan2(velocity.x, velocity.z)
    : hero.root.rotation.y;
}
function start(i = -1, angle = null) {
  if (!playing || screenState.paused || !h.hp) return;
  if (i >= 0) {
    const error = reason(h, i, elapsed);
    if (error) {
      ui.message(error);
      return;
    }
  }
  if (pose) {
    if (i >= 0 || (pose.sweep >= 0 && !queued)) queued = { i, angle };
    return;
  }
  if (i >= 0) {
    pose = cast(h, i, elapsed, heading(i, angle));
    pose.from = hero.root.rotation.y;
  } else {
    if (elapsed > expires) combo = 0;
    pose = action(combo);
    pose.target = nearest(foes, p);
    combo = (combo + 1) % 3;
    expires = elapsed + 1.32;
  }
}
$("attack").addEventListener("pointerdown", () => start());
window.addEventListener("keydown", (e) => {
  if (e.repeat) return;
  const i = ["KeyQ", "KeyE", "KeyR"].indexOf(e.code);
  if (e.code === "Space") start();
  if (i >= 0) start(i);
});
function hit(e, raw) {
  if (!e?.hp || (!pose.cast && p.distanceTo(e.model.position) > 2.55)) return;
  const damage = hurt(h, e, raw, h);
  fx.impact(e, damage, $("quality").value === "High");
  if (!pose.impacted) {
    pose.impacted = true;
    if ($("audio").checked && !(pose.cast && pose.index === 2))
      audio.play(true, pose.index);
    shake = Math.max(shake, 0.1);
    if ($("stop").checked) freeze = 0.036;
  }
}
const anchor = new T.Vector3();
function label(el, pos, height) {
  anchor.copy(pos);
  anchor.y += height;
  anchor.project(camera);
  el.style.transform =
    "translate(" +
    ((anchor.x + 1) * innerWidth) / 2 +
    "px," +
    ((1 - anchor.y) * innerHeight) / 2 +
    "px) translate(-50%,-100%)";
}
function update(dt) {
  elapsed += dt;
  const high = $("quality").value === "High";
  detail.visible = high && quality > 0.68;
  const oldLevel = h.level;
  if (recover(h, dt)) {
    follow.copy(p);
    hero.root.rotation.y = Math.PI / 2;
  }
  simulate(units, h, dt, constrain, (victim, damage, source) => {
    if (victim === h) fx.impact(h, damage, false);
    if (source.kind === "ranged") special.bolt(source, victim);
  });
  if (!h.hp) {
    pose = null;
    queued = false;
    ui.reset();
    input.reset();
    velocity.setScalar(0);
  }
  h.flash = Math.max(0, h.flash - dt);
  hero.root.rotation.x = h.hp
    ? h.flash * 0.78
    : -1.48 * T.MathUtils.smoothstep(6 - h.timer, 0, 0.56);
  hero.root.visible = h.hp > 0 || h.timer > 5.1;
  direction.set(input.x, 0, input.z).clampLength(0, 1);
  velocity.lerp(direction, 1 - Math.exp(-36 * dt));
  if (!direction.lengthSq()) velocity.setScalar(0);
  if (!pose && (queued || input.attacking)) {
    const next = queued;
    queued = false;
    start(next ? next.i : -1, next ? next.angle : null);
  }
  const move = pose?.cast ? [0.45, 0, 0.12][pose.index] : 1;
  p.addScaledVector(velocity, dt * 6.4 * move);
  constrain(p);
  if (pose?.cast) {
    pose.step(dt, p, constrain, foes, hit);
    const diff = pose.angle - pose.from;
    pose.facing = Math.max(pose.facing || 0, pose.weight);
    hero.root.rotation.y =
      pose.from +
      Math.atan2(Math.sin(diff), Math.cos(diff)) * pose.facing +
      pose.turn;
    if (pose.hit && pose.index === 0) fx.pulse(p);
    if (pose.hit && pose.index === 2) {
      shake = 0.23;
      if ($("audio").checked) audio.play(true, 3);
    }
  } else {
    const target = pose?.target;
    const aim = target?.hp > 0 && pose.sweep <= 0;
    const facing = aim
      ? Math.atan2(target.model.position.x - p.x, target.model.position.z - p.z)
      : Math.atan2(velocity.x, velocity.z);
    if (aim || (velocity.lengthSq() > 0.001 && (!pose || pose.sweep >= 1))) {
      const diff = facing - hero.root.rotation.y;
      hero.root.rotation.y +=
        Math.atan2(Math.sin(diff), Math.cos(diff)) *
        (1 - Math.exp(-(aim ? 31 : 21) * dt));
    }
    if (pose) {
      pose.step(dt, velocity.lengthSq() > 0.01);
      if (pose.hit) hit(target, h.attack * [0.7, 0.8, 1][pose.index]);
    }
  }
  if (pose && !pose.sounded && pose.weight > 0.55) {
    pose.sounded = true;
    if ($("audio").checked) audio.play(false, pose.index);
  }
  if (pose?.done) pose = null;
  hero.animate(elapsed, dt, velocity.length() * move, pose ?? undefined);
  $("attack").classList.toggle("busy", !!pose && !pose.cast);
  if (h.level !== oldLevel) {
    special.level(p);
    ui.message("Level " + h.level + " · +1 skill point");
    if ($("audio").checked) audio.level();
    $("level").classList.add("up");
    $("level").onanimationend = () => $("level").classList.remove("up");
  }
  ui.update();
  const aim = ui.aim;
  special.draw(dt, p, pose, aim, aim ? heading(aim.i, aim.angle) : 0, high);
  follow.lerp(p, 1 - Math.exp(-15 * dt));
  const j = high ? shake * 0.65 : 0;
  shake = Math.max(0, shake - dt);
  camera.position.set(
    T.MathUtils.clamp(follow.x, -bounds.x, bounds.x) +
      j * Math.sin(elapsed * 134),
    14,
    T.MathUtils.clamp(follow.z, -bounds.z, bounds.z) +
      12 +
      j * Math.cos(elapsed * 127),
  );
  camera.updateMatrixWorld();
  label($("bars"), p, 2.98);
  $("bars").hidden = !h.hp;
  for (const e of units) {
    e.flash = Math.max(0, e.flash - dt);
    e.model.visible = e.hp > 0 || e.fall > 0;
    if (!e.model.visible) {
      e.bar.hidden = true;
      continue;
    }
    e.model.rotation.x = e.hp
      ? e.flash * 1.4 - (e.wait > 0.73 ? 0.24 : 0)
      : 1.5 * T.MathUtils.smoothstep(0.52 - e.fall, 0, 0.52);
    e.bar.classList.toggle("stunned", e.stun > 0);
    e.model.children[0].material.emissive.setRGB(
      e.flash * 6,
      e.flash * 3,
      e.flash,
    );
    e.bar.hidden = !e.hp || p.distanceToSquared(e.model.position) > 144;
    if (!e.bar.hidden) {
      e.bar.firstElementChild.style.width = (100 * e.hp) / e.max + "%";
      label(e.bar, e.model.position, e.minion ? 1.85 : 2.47);
    }
  }
  fx.update(dt, pose, label);
  map(p);
  $("time").textContent = [Math.floor(elapsed / 60), Math.floor(elapsed % 60)]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}

let last = performance.now(),
  sample = last,
  frames = 0;
function frame(now) {
  const dt = Math.min(0.08, (now - last) / 1000);
  last = now;
  if (screenState.paused) {
    requestAnimationFrame(frame);
    sample = now;
    frames = 0;
    return;
  }
  if (freeze > 0) {
    freeze -= dt;
    requestAnimationFrame(frame);
    return;
  }
  if (playing) update(dt);
  else hero.animate(now / 1000, dt, 0);
  water.position.z = 0.42 * Math.sin(now * 0.001);
  renderer.render(scene, camera);
  frames++;
  if (now - sample >= 1000) {
    const fps = Math.round((frames * 1000) / (now - sample));
    $("fps").textContent = fps + " FPS";
    if (fps < 27 && quality > 0.65 && !document.hidden) {
      quality *= 0.8;
      resize();
    }
    sample = now;
    frames = 0;
  }
  requestAnimationFrame(frame);
}
frame(last);
$("status").hidden = true;
$("menu").hidden = false;
