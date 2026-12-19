export function controls(stick, attack) {
  let pointer = null,
    x = 0,
    z = 0;
  const keys = new Set(),
    attacks = new Set();
  function drag(e) {
    if (e.pointerId !== pointer) return;
    const rect = stick.getBoundingClientRect(),
      r = rect.width / 2;
    const dx = e.clientX - rect.left - r,
      dz = e.clientY - rect.top - r;
    const scale = Math.max(r * 0.65, Math.hypot(dx, dz));
    x = dx / scale;
    z = dz / scale;
    stick.firstElementChild.style.transform =
      "translate(" + x * r * 0.65 + "px," + z * r * 0.65 + "px)";
  }
  function release() {
    pointer = null;
    x = z = 0;
    stick.firstElementChild.style.transform = "";
  }
  stick.onpointerdown = (e) => {
    if (pointer !== null) return;
    pointer = e.pointerId;
    stick.setPointerCapture(pointer);
    drag(e);
  };
  stick.onpointermove = drag;
  stick.onlostpointercapture = (e) => {
    if (pointer === e.pointerId) release();
  };
  attack.onpointerdown = (e) => {
    attack.setPointerCapture(e.pointerId);
    attacks.add(e.pointerId);
  };
  attack.onlostpointercapture = (e) => attacks.delete(e.pointerId);
  window.onkeydown = (e) => {
    keys.add(e.code);
    if (e.code === "Space") e.preventDefault();
  };
  window.onkeyup = (e) => keys.delete(e.code);
  const reset = (window.onblur = () => {
    keys.clear();
    attacks.clear();
    release();
  });
  window.oncontextmenu = (e) => e.preventDefault();
  return {
    reset,
    get x() {
      return x + keys.has("KeyD") - keys.has("KeyA");
    },
    get z() {
      return z + keys.has("KeyS") - keys.has("KeyW");
    },
    get attacking() {
      return attacks.size > 0 || keys.has("Space");
    },
  };
}
