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
const { target, constrain, water, trees } = battlefield(scene);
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
shade(target, 0.62);
const arc = new T.Mesh(
  new T.RingGeometry(1.28, 1.46, 24, 1, 0.2, 2.74),
  new T.MeshBasicMaterial({
    color: 0xffef97,
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
  }),
);
arc.rotation.x = Math.PI / 2;
arc.position.y = 1;
arc.visible = false;
hero.root.add(arc);

trees.visible = false;
const input = controls($("stick"), $("attack"));
let playing = false,
  elapsed = 0,
  cooldown = 0,
  health = 3,
  respawn = 0,
  coins = 0;
const follow = new T.Vector3(),
  velocity = new T.Vector3(),
  direction = new T.Vector3();
let quality = 1;
function resize() {
  const aspect = innerWidth / innerHeight;
  const height = playing
    ? Math.max(14, 11 / aspect)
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
window.addEventListener("resize", resize);
resize();
$("play").onclick = () => {
  playing = true;
  trees.visible = true;
  $("menu").hidden = true;
  $("hud").hidden = false;
  follow.copy(p);
  camera.position.copy(follow).add(new T.Vector3(0, 16, 12));
  camera.lookAt(follow);
  resize();
};
const doc = document.documentElement;
if (document.fullscreenEnabled || document.webkitFullscreenEnabled) {
  $("full").hidden = false;
  $("full").onclick = async () => {
    try {
      if (document.fullscreenElement || document.webkitFullscreenElement)
        await (document.exitFullscreen || document.webkitExitFullscreen).call(
          document,
        );
      else
        await (doc.requestFullscreen || doc.webkitRequestFullscreen).call(doc);
    } catch {
      $("full").hidden = true;
    }
  };
}
function strike() {
  if (!playing || cooldown > 0) return;
  cooldown = 0.56;
  if (!target.visible || p.distanceTo(target.position) > 2.6) return;
  hero.root.rotation.y = Math.atan2(
    target.position.x - p.x,
    target.position.z - p.z,
  );
  health--;
  $("enemy").firstElementChild.style.width = (health / 3) * 100 + "%";
  if (!health) {
    target.visible = false;
    respawn = 3;
    $("gold").textContent = coins += 25;
  }
}
$("attack").addEventListener("pointerdown", strike);
window.addEventListener("keydown", (e) => {
  if (e.code === "Space") strike();
});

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
  direction.set(input.x, 0, input.z).clampLength(0, 1);
  velocity.lerp(direction, 1 - Math.exp(-18 * dt));
  p.addScaledVector(velocity, dt * 5.8);
  constrain(p);
  const angle = Math.atan2(velocity.x, velocity.z) - hero.root.rotation.y;
  if (velocity.lengthSq() > 0.001 && cooldown < 0.25)
    hero.root.rotation.y +=
      Math.atan2(Math.sin(angle), Math.cos(angle)) * (1 - Math.exp(-16 * dt));
  cooldown = Math.max(0, cooldown - dt);
  if (input.attacking) strike();
  const swing = Math.sin(Math.PI * Math.max(0, (cooldown - 0.17) / 0.39));
  hero.animate(elapsed, dt, velocity.length(), swing);
  arc.visible = swing > 0.04;
  arc.material.opacity = swing * 0.85;
  $("attack").classList.toggle("busy", cooldown > 0);
  if (!target.visible && (respawn -= dt) <= 0) {
    health = 3;
    target.visible = true;
    $("enemy").firstElementChild.style.width = "100%";
  }
  follow.lerp(p, 1 - Math.exp(-8 * dt));
  camera.position.set(follow.x, 16, follow.z + 12);
  camera.updateMatrixWorld();
  label($("bars"), p, 2.8);
  $("enemy").hidden = !target.visible;
  label($("enemy"), target.position, 2.5);
  const dot = $("map").firstElementChild;
  dot.style.left = 50 + (p.x / bounds.x) * 47 + "%";
  dot.style.top = 50 + (p.z / bounds.z) * 44 + "%";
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
  if (playing) update(dt);
  else hero.animate(now / 1000, dt, 0, 0);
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
