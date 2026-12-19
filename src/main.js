import { march } from "./assets.js";
import { bladeEffects } from "./blade.js";
import { terrainFinish, softShadow } from "./surfaces.js";
import { spells, shop } from "./spells.js";
import { player, cast, reason, skills } from "./skills.js";
import { army, simulate, hurt, recover } from "./units.js";
import { skillUI } from "./skill-ui.js";
import { skillEffects } from "./skill-fx.js";
import { display, minimap } from "./display.js";
import { action, nearest, distanceToTarget, range, effects } from "./combat.js";
import * as T from "three";
import { matchScale } from "./models.js";
import { battlefield, bounds } from "./world.js";
import { controls } from "./input.js";

const $ = (id) => document.getElementById(id);
export function prepareMatch(renderer, config, audio, finish) {
  const practice = config.mode === 0;
  const canvas = $("game");
  canvas.addEventListener("webglcontextlost", () =>
    window.fail("Graphics interrupted. Please reload."),
  );
  const scene = new T.Scene();
  scene.background = new T.Color(0x86c5ca);
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  const sun = new T.DirectionalLight(0xffedce, 2.1);
  sun.position.set(-6, 10, 5);
  scene.add(sun, new T.HemisphereLight(0xe2f5ff, 0xacc0bb, 1.78));
  const hero = config.hero.factory(scene),
    p = hero.root.position;
  hero.root.scale.multiplyScalar(matchScale);
  const { land, forts, enemies, constrain, water, trees, detail } =
    battlefield(scene);
  p.set(-5, 0.1, 0);
  hero.root.rotation.y = -0.36;
  const shade = softShadow(),
    drawTerrain = terrainFinish(land, scene);
  for (const f of forts) shade(f.model, f.core ? 2 : 1.28);
  shade(hero.root, 0.76);
  const trail = bladeEffects(scene, hero.sword);
  const h = player(hero.root);
  Object.assign(h, {
    score: { kills: 0, deaths: 0, assists: 0, blue: 0, red: 0 },
    spent: 0,
    damage: 0,
  });
  const baseArmy = army(scene, enemies);
  let bots = 0;
  const units = baseArmy.filter((e) => {
    const enabled =
      e.kind === "camp" ||
      (practice
        ? e.kind === "dummy"
        : e.minion || (e.kind === "hero" && bots++ < config.bots));
    if (!enabled) e.model.visible = false;
    if (e.kind === "hero" && enabled)
      e.name = ["Vesper", "Ember", "Rook"][bots - 1];
    if (e.kind === "dummy" && config.practice === "Durable")
      e.hp = e.max = 1500;
    return enabled;
  });
  if (!practice) units.push(...forts);
  for (const t of forts) {
    if (t.core) t.hp = t.max = config.core;
    if (practice) t.attack = 0;
  }
  const foes = units.filter((e) => e.team === -1);
  $("tag").textContent = config.profile.name;
  $("newGame").textContent = practice ? "End practice" : "Leave match";
  $("newGame").onclick = () => {
    $("options").hidden = true;
    if (practice) h.outcome = "Practice complete";
    else location.reload();
  };
  const special = skillEffects(scene);
  for (const e of units) {
    if (e.kind === "hero") {
      scene.remove(e.model);
      e.rig = config.hero.factory(scene, true);
      e.flashMaterial = e.rig.armor;
      e.model = e.rig.root;
      e.model.position.copy(e.home);
      e.model.scale.setScalar(matchScale);
      e.previous = e.home.clone();
    }
    if (!e.structure) shade(e.model, 0.65);
    e.bar = $("enemy").cloneNode(true);
    e.bar.removeAttribute("id");
    e.bar.className = e.team === 1 ? "enemy ally" : "enemy";
    if (e.minion) e.bar.classList.add("creep");
    if (e.name) {
      e.bar.classList.add("champion");
      e.bar.dataset.name = e.name + " · 1";
    }
    $("hud").append(e.bar);
  }
  trees.visible = false;
  const input = controls($("stick"), $("attack")),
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
    magic.reset();
    queued = false;
  });
  const ui = skillUI(
    h,
    () => playing && !screenState.paused && !magic.aiming,
    () => elapsed,
    start,
  );
  const magic = spells(
    scene,
    h,
    constrain,
    () => playing && !screenState.paused && !ui.aim,
    () => elapsed,
    ui.message,
  );
  shop(h, () => {
    input.reset();
    ui.reset();
    magic.reset();
    queued = false;
  });
  $("quality").onchange = resize;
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
        Math.sqrt(
          { High: 1250000, Medium: 850000, Low: 520000 }[$("quality").value] /
            (innerWidth * innerHeight),
        ),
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
  function startMatch() {
    document.body.classList.add("match");
    $("settings").hidden = $("newGame").hidden = false;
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
  }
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
    if (!playing || screenState.paused || !h.hp || h.outcome) return;
    h.channel = 0;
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
    if (!e?.hp || (!pose.cast && distanceToTarget(e, p) > range)) return;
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
    detail.visible = $("quality").value !== "Low" && quality > 0.68;
    drawTerrain(elapsed, $("quality").value === "Low");
    const oldLevel = h.level;
    if (recover(h, dt)) {
      follow.copy(p);
      hero.root.rotation.y = Math.PI / 2;
    }
    simulate(units, h, dt, constrain, (victim, damage, source) => {
      if (
        victim === h ||
        (source.structure && p.distanceTo(victim.model.position) < 10)
      )
        fx.impact(h, damage, false);
      if (source.kind === "ranged") special.bolt(source, victim);
    });
    if (practice && config.practice === "Moving")
      for (const e of enemies.slice(0, 4))
        e.model.position.z = e.home.z + 1.6 * Math.sin(elapsed * 1.6);
    for (const f of forts) f.animate(elapsed, p);
    if (!h.hp) {
      pose = null;
      queued = false;
      ui.reset();
      input.reset();
      velocity.setScalar(0);
    }
    h.flash = Math.max(0, h.flash - dt);
    hero.root.rotation.x = h.hp ? h.flash * 0.78 : 0;
    hero.root.visible = h.hp > 0 || h.timer > 5.1;
    direction.set(input.x, 0, input.z).clampLength(0, 1);
    magic.update(dt, !!pose || input.attacking || direction.lengthSq() > 0);
    velocity.lerp(direction, 1 - Math.exp(-36 * dt));
    if (!direction.lengthSq()) velocity.setScalar(0);
    if (!pose && (queued || input.attacking)) {
      const next = queued;
      queued = false;
      start(next ? next.i : -1, next ? next.angle : null);
    }
    const move = pose?.cast ? [0.45, 0, 0.12][pose.index] : 1;
    p.addScaledVector(velocity, dt * 5.35 * move);
    constrain(p);
    if (pose?.cast) {
      pose.step(dt, p, constrain, foes, hit);
      const diff = pose.angle - pose.from;
      pose.facing = Math.max(pose.facing || 0, pose.weight);
      hero.root.rotation.y =
        pose.from + Math.atan2(Math.sin(diff), Math.cos(diff)) * pose.facing;
      if (pose.hit && pose.index === 0) fx.pulse(p);
      if (pose.hit && pose.index === 2) {
        shake = 0.23;
        if ($("audio").checked) audio.play(true, 3);
      }
    } else {
      const target = pose?.target;
      const aim = target?.hp > 0 && pose.sweep <= 0;
      const facing = aim
        ? Math.atan2(
            target.model.position.x - p.x,
            target.model.position.z - p.z,
          )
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
    hero.animate(elapsed, dt, velocity.length() * move, pose ?? undefined, h);
    hero.armor.emissive.setRGB(h.flash * 3, h.flash * 0.8, 0);
    trail(dt, pose, high);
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
    label($("bars"), p, 2.12);
    $("blue").textContent = h.score.blue;
    $("red").textContent = h.score.red;
    $("kda").textContent = [
      h.score.kills,
      h.score.deaths,
      h.score.assists,
    ].join(" / ");

    $("bars").hidden = !h.hp;
    for (const e of units) {
      e.flash = Math.max(0, e.flash - dt);
      e.model.visible = e.hp > 0 || e.fall > 0;
      if (!e.model.visible) {
        e.bar.hidden = true;
        continue;
      }
      if (e.minion) march(e, elapsed);
      if (e.rig) {
        const near = p.distanceToSquared(e.model.position) < 260;
        e.model.visible = near;
        if (near) {
          const speed = e.previous.distanceTo(e.model.position) > 0.001 ? 1 : 0;
          const strike =
            e.wait > 0.45
              ? { clock: 0.95 - e.wait, index: 0, impact: 0.14 }
              : null;
          e.rig.animate(
            elapsed,
            dt,
            speed,
            strike,
            e.hp ? null : { hp: 0, timer: 6 - (0.52 - e.fall) },
          );
        }
        e.previous.copy(e.model.position);
      }
      e.model.rotation.x =
        e.structure || e.rig
          ? 0
          : e.hp
            ? e.flash * 1.4 - (e.wait > 0.73 ? 0.24 : 0)
            : 1.5 * T.MathUtils.smoothstep(0.52 - e.fall, 0, 0.52);
      e.bar.classList.toggle("stunned", e.stun > 0);
      (e.flashMaterial ?? e.model.children[0].material).emissive.setRGB(
        e.flash * 6,
        e.flash * 3,
        e.flash,
      );
      e.bar.hidden = !e.hp || p.distanceToSquared(e.model.position) > 144;
      if (!e.bar.hidden) {
        e.bar.firstElementChild.style.width = (100 * e.hp) / e.max + "%";
        label(
          e.bar,
          e.model.position,
          e.structure
            ? e.core
              ? 5
              : 3.8
            : e.minion
              ? 1.12
              : e.name
                ? 1.99
                : 2.47,
        );
      }
    }
    fx.update(dt, pose, label);
    map(p, units);
    $("time").textContent = [Math.floor(elapsed / 60), Math.floor(elapsed % 60)]
      .map((n) => String(n).padStart(2, "0"))
      .join(":");
  }

  let last = performance.now(),
    sample = last,
    frames = 0;
  let ending = 0;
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
    if (h.outcome) {
      ending += dt;
      for (const f of forts)
        if (!f.hp) {
          f.fall -= dt;
          f.animate(elapsed, p);
          f.model.visible = f.fall > 0;
        }
    } else if (playing) update(dt);
    else hero.animate(now / 1000, dt, 0);
    if (h.outcome && ending > 0.54) {
      playing = false;
      for (const id of ["hud", "full", "settings"]) $(id).hidden = true;
      finish(h, $("time").textContent);
      return;
    }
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
  return {
    scene,
    camera,
    start() {
      startMatch();
      last = sample = performance.now();
      frame(last);
    },
  };
}
