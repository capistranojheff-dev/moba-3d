import * as T from "three";
const $ = (id) => document.getElementById(id);
export function blink(p, angle, constrain) {
  const x = Math.sin(angle) * 0.1,
    z = Math.cos(angle) * 0.1;
  for (let i = 0; i < 32; i++) {
    const tx = p.x + x,
      tz = p.z + z;
    p.x = tx;
    p.z = tz;
    constrain(p);
    if (Math.hypot(tx - p.x, tz - p.z) > 0.001) break;
  }
}
export function channel(h, dt, interrupt) {
  if (interrupt || !h.hp) h.channel = 0;
  if (h.channel > 0 && (h.channel -= dt) <= 0) {
    h.model.position.set(-24, 0.13, 0);
    h.channel = 0;
    return true;
  }
  return false;
}
export function spells(scene, h, constrain, active, now, message) {
  const p = h.model.position;
  let aim = null,
    heal = 0,
    regenReady = 0,
    blinkReady = 0,
    flash = 0;
  function ring(color, r) {
    const m = new T.Mesh(
      new T.RingGeometry(r - 0.072, r, 48),
      new T.MeshBasicMaterial({
        color,
        side: T.DoubleSide,
        transparent: true,
        opacity: 0.86,
      }),
    );
    scene.add(m);
    m.rotation.x = Math.PI / 2;
    m.visible = false;
    return m;
  }
  const recall = ring(0x82ecff, 1.24),
    inner = ring(0xffffad, 0.9),
    regen = ring(0x69ff85, 0.69),
    ghost = ring(0xc5adff, 0.84);
  const arrow = new T.ArrowHelper(
    new T.Vector3(0, 0, 1),
    p,
    3.2,
    0xd7caff,
    0.75,
    0.6,
  );
  arrow.visible = false;
  scene.add(arrow);
  const dir = new T.Vector3();
  h.channel = 0;
  $("recall").onclick = () => {
    if (active() && h.hp) h.channel = 3;
  };
  $("regen").onclick = () => {
    if (active() && h.hp && now() >= regenReady) {
      heal = 5;
      regenReady = now() + 28;
    }
  };
  const button = $("blink");
  function reset() {
    if (aim) $("cancel").hidden = true;
    aim = null;
    arrow.visible = false;
  }
  function drag(e) {
    if (aim?.id !== e.pointerId) return;
    const dx = e.clientX - aim.x,
      dz = (e.clientY - aim.y) * 1.32,
      b = $("cancel").getBoundingClientRect();
    aim.cancel =
      e.clientX >= b.left &&
      e.clientX <= b.right &&
      e.clientY >= b.top &&
      e.clientY <= b.bottom;
    $("cancel").classList.toggle("over", aim.cancel);
    if (Math.hypot(dx, dz) > 8) aim.angle = Math.atan2(dx, dz);
  }
  button.onpointerdown = (e) => {
    if (!active() || !h.hp || aim || now() < blinkReady) return;
    aim = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      angle: h.model.rotation.y,
    };
    $("cancel").hidden = false;
    button.setPointerCapture(e.pointerId);
    drag(e);
  };
  button.onpointermove = drag;
  button.onpointerup = (e) => {
    if (aim?.id !== e.pointerId) return;
    drag(e);
    if (!aim.cancel && active() && h.hp) {
      h.channel = 0;
      ghost.position.copy(p);
      ghost.position.y = 0.25;
      flash = 0.36;
      blink(p, aim.angle, constrain);
      blinkReady = now() + 18;
    }
    reset();
  };
  button.onlostpointercapture = button.onpointercancel = (e) => {
    if (aim?.id === e.pointerId) reset();
  };
  window.addEventListener("blur", reset);
  function countdown(id, time, icon) {
    const el = $(id).firstElementChild,
      value = time > 0 ? String(Math.ceil(time)) : icon;
    if (el.textContent !== value) el.textContent = value;
  }
  return {
    reset,
    get aiming() {
      return !!aim;
    },
    update(dt, busy) {
      if (!h.hp) {
        reset();
        heal = 0;
      }
      if (channel(h, dt, busy)) message("Returned to base");
      recall.visible = inner.visible = h.channel > 0;
      recall.position.set(p.x, 0.24, p.z);
      inner.position.set(p.x, 0.25 + 3 - h.channel, p.z);
      recall.scale.setScalar(1 + 0.12 * Math.sin(now() * 9));
      regen.visible = heal > 0;
      if (heal > 0) {
        h.hp = Math.min(h.max, h.hp + Math.min(dt, heal) * 0.07 * h.max);
        heal -= dt;
        regen.position.set(p.x, 0.24 + ((now() * 2) % 1.45), p.z);
      }
      ghost.visible = (flash -= dt) > 0;
      ghost.scale.setScalar(1.7 - flash * 3);
      arrow.visible = !!aim && !aim.cancel;
      if (aim) {
        arrow.position.set(p.x, 0.3, p.z);
        arrow.setDirection(
          dir.set(Math.sin(aim.angle), 0, Math.cos(aim.angle)),
        );
      }
      countdown("recall", h.channel, "◎");
      countdown("regen", regenReady - now(), "✚");
      countdown("blink", blinkReady - now(), "➤");
    },
  };
}

export function shop(h, reset) {
  const items = [
    ["Sunsteel", 120, "+12 attack", () => (h.attack += 12)],
    ["Bastion", 100, "+15 defense", () => (h.defense += 15)],
    [
      "Heartstone",
      90,
      "+120 HP",
      () => {
        h.hp += 120;
        h.max += 120;
      },
    ],
  ];
  $("shop").onclick = () => {
    reset();
    $("info").hidden = false;
    $("infoTitle").textContent = "Armory · " + h.gold + " gold";
    $("infoBody").replaceChildren();
    for (const item of items) {
      const button = document.createElement("button");
      button.textContent =
        item[0] +
        " · " +
        item[2] +
        " · " +
        (item[4] ? "Owned" : item[1] + " gold");
      button.disabled = !!item[4] || !h.hp || h.gold < item[1];
      button.onclick = () => {
        item[4] = true;
        h.gold -= item[1];
        h.spent += item[1];
        item[3]();
        $("shop").click();
      };
      $("infoBody").append(button, document.createElement("br"));
    }
  };
}
