import { bounds, lanes, camps } from "./world.js";
const $ = (id) => document.getElementById(id);
export function display(resize, reset) {
  const doc = document.documentElement;
  const active = () =>
    document.fullscreenElement || document.webkitFullscreenElement;
  async function enter() {
    try {
      if (!active())
        await (doc.requestFullscreen || doc.webkitRequestFullscreen)?.call(doc);
    } catch {}
    try {
      await screen.orientation?.lock?.("landscape");
    } catch {}
  }
  $("full").hidden = !(
    document.fullscreenEnabled || document.webkitFullscreenEnabled
  );
  $("full").onclick = async () => {
    if (!active()) return enter();
    try {
      await (document.exitFullscreen || document.webkitExitFullscreen).call(
        document,
      );
    } catch {}
  };
  $("settings").onclick = () => {
    reset();
    $("options").hidden = false;
  };
  $("resume").onclick = () => {
    $("options").hidden = true;
    reset();
  };
  $("distance").onchange = resize;
  function changed() {
    reset();
    requestAnimationFrame(resize);
  }
  window.addEventListener("resize", changed);
  window.visualViewport?.addEventListener("resize", changed);
  screen.orientation?.addEventListener?.("change", changed);
  document.addEventListener("visibilitychange", changed);
  document.addEventListener("fullscreenchange", changed);
  document.addEventListener("gesturestart", (e) => e.preventDefault(), {
    passive: false,
  });
  return {
    enter,
    get paused() {
      return (
        document.hidden ||
        !$("info").hidden ||
        innerHeight >= innerWidth ||
        !$("options").hidden
      );
    },
  };
}
export function minimap() {
  const c = $("atlas").getContext("2d");
  c.scale(5, 5);
  c.translate(bounds.x, bounds.z);
  function rect(x, z, w, h, color) {
    c.fillStyle = color;
    c.fillRect(x - w / 2, z - h / 2, w, h);
  }
  rect(0, 0, 64, 42, "#163e37");
  for (const side of [-1, 1]) {
    rect(side * 12, 0, 1, 32, "#698456");
    rect(side * 24, 0, 2, 32, "#d3b579");
    for (const z of [-8, 8]) rect(side * 12, z, 24, 1, "#698456");
    rect(side * 28, 0, 4, 4, side < 0 ? "#439cff" : "#fe5454");
  }
  rect(0, 0, 5, 42, "#2676a1");
  for (const z of lanes) {
    rect(0, z, 52, 2, "#d3b579");
  }
  for (const [x, z] of camps) rect(x, z, 2, 2, "#dd93fd");
  const dot = $("map").firstElementChild;
  const terrain = c.getImageData(0, 0, 320, 210);
  let last = -1;
  return (p, units) => {
    if (performance.now() - last > 150) {
      last = performance.now();
      c.putImageData(terrain, 0, 0);
      for (const e of units)
        if (e.hp && (e.kind === "tower" || e.kind === "hero" || e.minion)) {
          const w = e.minion ? 0.95 : e.structure ? 2.6 : 2.1;
          rect(
            e.model.position.x,
            e.model.position.z,
            w,
            w,
            e.team === 1 ? "#52cfff" : "#ff5b58",
          );
        }
    }
    dot.style.left = 50 + (50 * p.x) / bounds.x + "%";
    dot.style.top = 50 + (50 * p.z) / bounds.z + "%";
    $("lane").textContent =
      Math.abs(p.x) > 26
        ? "Base"
        : Math.abs(p.z) < 2.5
          ? "Mid"
          : Math.abs(p.z) > 13.5
            ? p.z < 0
              ? "EXP"
              : "Gold"
            : "Jungle";
  };
}
