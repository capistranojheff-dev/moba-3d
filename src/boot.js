const $ = (id) => document.getElementById(id);
const tips = [
  "Push with your minions to draw tower fire.",
  "Drag Blink to choose a landing spot.",
  "Retreat to your blue base to heal.",
  "Earn bonus EXP on the northern lane.",
];
let tip = 0;
function rotate() {
  $("tip").textContent = tips[tip++ % tips.length];
}
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
export async function loading(tasks, hold = 230) {
  const interval = setInterval(rotate, 1800);
  rotate();
  $("status").hidden = false;
  function progress(n) {
    const percent = Math.round((100 * n) / tasks.length);
    $("percent").textContent = percent + "%";
    $("fill").style.width = percent + "%";
  }
  progress(0);
  try {
    for (const [i, task] of tasks.entries()) {
      await task();
      progress(i + 1);
      await new Promise(requestAnimationFrame);
    }
    await delay(hold);
    $("status").hidden = true;
  } finally {
    clearInterval(interval);
  }
}
async function boot() {
  await delay(810);
  $("splash").hidden = true;
  let lobby;
  await loading([
    () => Promise.all([...document.images].map((image) => image.decode())),
    async () => {
      lobby = await import("./lobby.js");
    },
    () => lobby.prepare(),
  ]);
  lobby.show();
}
boot().catch(() =>
  window.fail(
    "Could not prepare Dawnspire. Check WebGL 2 and your connection.",
  ),
);
