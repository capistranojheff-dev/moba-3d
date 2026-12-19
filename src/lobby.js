import * as T from "three";
import { knightRig, loadKnight, loadWorld } from "./assets.js";
import { group, part, bake } from "./models.js";
import { skills } from "./skills.js";
import { loading } from "./boot.js";
import { sound } from "./combat.js";
const $ = (id) => document.getElementById(id);
const audio = sound();
const profile = { name: "Wayfarer", matches: 0, wins: 0 };
try {
  Object.assign(profile, JSON.parse(localStorage.getItem("dawnspire.profile")));
} catch {}
function save() {
  try {
    localStorage.setItem("dawnspire.profile", JSON.stringify(profile));
  } catch {}
  $("username").textContent =
    profile.name + " · Lv " + (1 + Math.floor(profile.matches / 3));
}
let renderer,
  stage,
  rig,
  frame,
  mode = 1;
const catalog = [
  {
    name: "Aurel",
    role: "Fighter",
    portrait: "./aurel.svg",
    desc: "A sword guardian who breaks enemy lines and shields the Crossing.",
    factory: knightRig,
  },
];
const hero = catalog[0];
export async function prepare() {
  await loadKnight();
  renderer = new T.WebGLRenderer({
    canvas: $("game"),
    alpha: true,
    antialias: false,
    powerPreference: "high-performance",
  });
  renderer.setClearColor(0, 0);
  stage = new T.Scene();
  const camera = new T.OrthographicCamera(-4, 4, 2, -2, 0.1, 60);
  rig = hero.factory(stage);
  rig.root.rotation.y = -0.33;
  const scene = group(stage);
  for (let i = 0; i < 5; i++)
    part(
      scene,
      "drum",
      [0x102539, 0xe1ac52, 0x123155, 0x45cad4, 0x27415c][i],
      0,
      -0.47 + i * 0.1,
      0,
      5.6 - i * 0.3,
      0.11,
    );
  for (const side of [-1, 1])
    for (let i = 0; i < 6; i++) {
      const x = side * (2.9 + i * 1.26),
        z = -2 - (i % 3) * 1.7;
      part(scene, "taper", 0x1e4160, x, -1.3, z, 0.74, 6);
      part(scene, "drum", 0xdeb763, x, 1.48, z, 0.88, 0.2);
      part(scene, "gem", 0x7df8ff, x, 2.1, z, 0.68, 1.16);
      part(scene, "cone", 0x123254, x, -0.7, -9, 3, 6 + (i % 4));
    }
  bake(scene);
  for (const r of [1.8, 1.91, 2.33]) {
    const halo = new T.Mesh(
      new T.TorusGeometry(r, 0.012, 5, 80),
      new T.MeshBasicMaterial({ color: 0xffda87 }),
    );
    halo.position.set(0, 1.17, -2.3);
    stage.add(halo);
  }
  const sun = new T.DirectionalLight(0xffe1b6, 2.6);
  sun.position.set(-4, 6, 4);
  stage.add(sun, new T.HemisphereLight(0xceffff, 0xa49cde, 1.65));
  function resize() {
    const aspect = innerWidth / innerHeight;
    camera.top = 2.04;
    camera.bottom = -2.04;
    camera.left = -2.04 * aspect;
    camera.right = -camera.left;
    camera.position.set(0, 4, 13);
    camera.lookAt(0, 1.14, 0);
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(1.6, devicePixelRatio));
    renderer.setSize(innerWidth, innerHeight, false);
  }
  window.onresize = resize;
  resize();
  let last = 0;
  function draw(t) {
    frame = requestAnimationFrame(draw);
    if (t - last < 32 || innerWidth <= innerHeight) return;
    last = t;
    rig.animate(t / 1000, 0.033, 0);
    rig.root.rotation.y = -0.27 + 0.16 * Math.sin(t * 0.001);
    renderer.render(stage, camera);
  }
  draw(performance.now());
}
const modes = [
  ["Practice", "Choose targets and train at your pace.", "◎"],
  ["VS AI", "Push three lanes and destroy the rival core.", "⚔"],
  ["Custom", "Set the AI roster and core durability.", "♜"],
  ["Classic", "Coming Soon", "✧"],
  ["Ranked", "Coming Soon", "♛"],
];
function select(i) {
  mode = i;
  Array.from($("choices").children).forEach((el, n) =>
    el.classList.toggle("chosen", n === i),
  );
  $("config").innerHTML = [
    'Targets <select id="practice"><option>Stationary</option><option>Moving</option><option>Durable</option></select>',
    "Solo · 3 AI heroes · The Verdant Crossing",
    'AI heroes <select id="bots"><option>3</option><option>2</option><option>1</option><option>0</option></select> Core HP <select id="core"><option>950</option><option>400</option><option>1500</option></select>',
  ][i];
}
function page(id) {
  $("settings").hidden = id !== "menu";
  for (const key of ["menu", "modes", "roster"]) $(key).hidden = key !== id;
}
function filter(role) {
  for (const el of $("filters").children)
    el.classList.toggle("chosen", el.textContent === role);
  const visible = role === "All" || role === hero.role;
  $("cards").innerHTML = visible
    ? '<img alt="Aurel" src="./aurel.svg"><br>Aurel'
    : "No " + role + " heroes yet";
  $("bio").hidden = !visible;
  $("confirm").hidden = !visible;
}
function info(title, body) {
  $("infoTitle").textContent = title;
  $("infoBody").innerHTML = body;
  $("info").hidden = false;
}
export function show() {
  save();
  page("menu");
  $("settings").hidden = false;
  $("settings").onclick = () => ($("options").hidden = false);
  $("resume").onclick = () => ($("options").hidden = true);
  $("profile").onclick = () => {
    info(
      "Local profile",
      '<label>Name <input id="name" maxlength="16"></label>Account level increases every 3 matches.',
    );
    $("name").value = profile.name;
  };
  $("closeInfo").onclick = () => {
    if ($("name")) {
      profile.name = $("name").value.trim() || "Wayfarer";
      save();
    }
    $("info").hidden = true;
  };
  $("prep").onclick = () =>
    info(
      "Preparation",
      "<h3>Battle spells</h3>Recall · Channel for 3s to return home.<br>Regen · Heal over 5s.<br>Blink · Drag to jump a short distance.",
    );
  $("collection").onclick = () =>
    info(
      "Collection",
      "Aurel · Sunwarden armor<br>" +
        profile.wins +
        " victories in " +
        profile.matches +
        " matches<br>Additional skins · Coming Soon",
    );
  $("inventory").onclick = () =>
    info(
      "Inventory",
      "Buy equipment with match gold during battle.<br>Persistent items · Coming Soon",
    );
  modes.forEach(([title, desc, icon], i) => {
    const el = document.createElement("button");
    el.innerHTML =
      "<i>" + icon + "</i>" + title + "<small>" + desc + "</small>";
    el.disabled = i >= 3;
    el.onclick = () => select(i);
    $("choices").append(el);
  });
  select(mode);
  $("play").onclick = () => {
    landscape();
    page("modes");
  };
  $("modes").querySelector(".back").onclick = () => page("menu");
  function roster(back) {
    page("roster");
    filter("All");
    $("roster").querySelector(".back").onclick = () => page(back);
  }
  $("heroes").onclick = () => roster("menu");
  $("pick").onclick = () => roster("modes");
  for (const role of [
    "All",
    "Tank",
    "Fighter",
    "Assassin",
    "Mage",
    "Marksman",
    "Support",
  ]) {
    const el = document.createElement("button");
    el.textContent = role;
    el.onclick = () => filter(role);
    $("filters").append(el);
  }
  $("bio").innerHTML =
    "<h2>" +
    hero.name +
    " · " +
    hero.role +
    "</h2>" +
    hero.desc +
    "<h3>520 HP　260 MP　40 ATK</h3>" +
    skills.map((s) => "<b>" + s.name + "</b> · " + s.description).join("<br>");
  $("confirm").onclick = launch;
}
function landscape() {
  const root = document.documentElement;
  if (document.fullscreenElement || document.webkitFullscreenElement) return;
  try {
    Promise.resolve(
      (root.requestFullscreen || root.webkitRequestFullscreen)?.call(root),
    )
      .then(() => screen.orientation?.lock?.("landscape"))
      .catch(() => {});
  } catch {}
}
async function launch() {
  $("confirm").disabled = true;
  audio.unlock();
  landscape();
  const config = {
    hero,
    mode,
    profile,
    bots: mode === 0 ? 0 : Number($("bots")?.value ?? 3),
    core: Number($("core")?.value ?? 950),
    practice: $("practice")?.value,
  };
  $("art").hidden = true;
  $("settings").hidden = true;
  page("");
  function card(name, red) {
    const el = document.createElement("div");
    el.innerHTML =
      '<img alt="" src="./' + (red ? "rival" : "aurel") + '.svg"><br>';
    el.append(name);
    $("versus").append(el);
  }
  card(profile.name, false);
  $("versus").append(" vs ");
  const names = ["Vesper", "Ember", "Rook"];
  for (let i = 0; i < config.bots; i++) card(names[i] + " · AI", true);
  if (!config.bots)
    $("versus").append(mode ? "Red legion" : "Training targets");
  $("versus").insertAdjacentHTML(
    "afterend",
    "<p>Recall　·　Regen　·　Blink</p>",
  );
  let match, begin;
  try {
    await loading(
      [
        () =>
          Promise.all(
            [...$("versus").querySelectorAll("img")].map((el) => el.decode()),
          ),
        async () => {
          [match] = await Promise.all([import("./main.js"), loadWorld()]);
        },
        () => {
          cancelAnimationFrame(frame);
          window.onresize = null;
          stage.traverse((o) => {
            o.geometry?.dispose();
          });
          begin = match.prepareMatch(renderer, config, audio, finish);
        },
        () => renderer.compileAsync(begin.scene, begin.camera),
      ],
      1200,
    );
    begin.start();
  } catch (e) {
    console.error(e);
    window.fail("Match loading failed. Reload to recover.");
  }
}
function finish(h, time) {
  if (h.outcome !== "Practice complete") {
    profile.matches++;
    if (h.outcome === "Victory") profile.wins++;
    save();
  }
  $("results").hidden = false;
  $("outcome").textContent = h.outcome;
  const s = h.score;
  $("summary").innerHTML =
    "<h2>" +
    s.blue +
    "　–　" +
    s.red +
    "</h2>Kills " +
    s.kills +
    "　Deaths " +
    s.deaths +
    "　Assists " +
    s.assists +
    "<br>Gold earned " +
    (h.gold + h.spent) +
    "　Damage " +
    h.damage +
    "　Time " +
    time;
  $("home").onclick = () => location.reload();
}
