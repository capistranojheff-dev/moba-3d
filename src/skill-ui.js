import { skills, eligible, upgrade, reason } from "./skills.js";
const $ = (id) => document.getElementById(id);
const buttons = [...document.querySelectorAll(".skill")];
function content(el, value) {
  const text = String(value);
  if (el.textContent !== text) el.textContent = text;
}
export function skillUI(h, active, now, request) {
  let aim = null,
    messageUntil = 0;
  const cancel = $("cancel"),
    hint = $("hint");
  function message(text) {
    hint.textContent = text;
    hint.hidden = false;
    messageUntil = now() + 1.5;
  }
  function reset() {
    aim = null;
    cancel.hidden = true;
    hint.hidden = true;
  }
  function move(e) {
    if (e.pointerId !== aim?.pointer) return;
    const b = cancel.getBoundingClientRect();
    aim.cancel =
      e.clientX >= b.left &&
      e.clientX <= b.right &&
      e.clientY >= b.top &&
      e.clientY <= b.bottom;
    cancel.classList.toggle("over", aim.cancel);
    const dx = e.clientX - aim.x,
      dz = (e.clientY - aim.y) * 1.32;
    aim.angle = Math.hypot(dx, dz) > 10 ? Math.atan2(dx, dz) : null;
  }
  buttons.forEach((slot, i) => {
    const skill = skills[i],
      button = slot.querySelector(".spell"),
      plus = slot.querySelector(".plus");
    plus.onclick = () => {
      if (active() && upgrade(h, i))
        message(skill.name + " · Rank " + h.ranks[i]);
    };
    button.onpointerdown = (e) => {
      if (aim || !active() || e.button !== 0) return;
      const error = reason(h, i, now());
      if (error) {
        message(skill.name + " · " + error);
        return;
      }
      button.setPointerCapture(e.pointerId);
      aim = {
        i,
        pointer: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        angle: null,
        cancel: false,
      };
      cancel.classList.remove("over");
      cancel.hidden = false;
      message(skill.name + " · " + skill.cost + " MP · " + skill.description);
    };
    button.onpointermove = move;
    button.onpointerup = (e) => {
      if (e.pointerId !== aim?.pointer) return;
      move(e);
      const saved = aim;
      reset();
      if (active() && !saved.cancel) request(i, saved.angle);
    };
    button.onpointercancel = button.onlostpointercapture = (e) => {
      if (e.pointerId === aim?.pointer) reset();
    };
  });
  window.addEventListener("blur", reset);
  return {
    reset,
    message,
    get aim() {
      return aim;
    },
    update() {
      if (now() > messageUntil && !aim) hint.hidden = true;
      $("points").hidden = !h.points;
      content($("points"), h.points + " SP");
      content($("level"), h.level);
      $("health").style.width = (100 * h.hp) / h.max + "%";
      $("mana").style.width = (100 * h.mana) / h.capacity + "%";
      $("exp").style.width = (100 * h.xp) / h.next + "%";
      content($("gold"), h.gold);
      $("dead").hidden = !!h.hp;
      if (!h.hp) $("dead").textContent = "Respawning in " + Math.ceil(h.timer);
      buttons.forEach((slot, i) => {
        const rank = h.ranks[i],
          s = skills[i],
          left = Math.max(0, h.ready[i] - now());
        slot.querySelector(".plus").hidden = !h.hp || !eligible(h, i);
        content(
          slot.querySelector(".rank"),
          rank ? "◆ " + rank : "Lv " + s.levels[0],
        );
        slot.classList.toggle("locked", !rank);
        slot.classList.toggle("dry", h.mana < s.cost);
        slot.style.setProperty("--cd", (360 * left) / s.cd + "deg");
        content(slot.querySelector(".seconds"), left ? Math.ceil(left) : "");
      });
    },
  };
}
