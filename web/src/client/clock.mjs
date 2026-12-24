// One clock for every drawing. The people and trains change twelve times a second.
// Only a moving camera draws more often. Nothing runs when it is out of sight or paused.
const KEY = "windowseat:drawings", less = matchMedia("(prefers-reduced-motion: reduce)");
let choice = null;
try { choice = localStorage.getItem(KEY); } catch { /* Storage can be turned off. The button still works for this page. */ }

// A saved choice wins. Without one, the reader's system setting decides.
export const still = () => (choice === "still" ? true : choice === "moving" ? false : less.matches);
// Does the device itself ask for less motion?
export const asked = () => less.matches;
export const clock = { rate: 12 };
const parts = new Set(), listeners = new Set();
let running = 0, last = 0, due = 0;

// part: { host, tick(), paint(dt, ticked), rest() }. rest draws one good still picture.
export function join(part) {
  part.near = false;
  parts.add(part);
  new IntersectionObserver(([entry]) => {
    part.near = entry.isIntersecting;
    if (part.near && still()) part.rest();
    wake();
  }, { rootMargin: "80px" }).observe(part.host);
}
export function onStill(call) { listeners.add(call); call(still()); }
export function setStill(value) {
  choice = value ? "still" : "moving";
  try { localStorage.setItem(KEY, choice); } catch { /* As above. */ }
  changed();
}
function changed() {
  listeners.forEach((call) => call(still()));
  if (still()) { cancelAnimationFrame(running); running = 0; parts.forEach((p) => p.near && p.rest()); } else wake();
}
less.addEventListener("change", () => { if (!choice) changed(); });
document.addEventListener("visibilitychange", wake);

function wake() {
  const wanted = !still() && !document.hidden && [...parts].some((p) => p.near);
  if (wanted && !running) { last = performance.now(); running = requestAnimationFrame(loop); }
  if (!wanted && running) { cancelAnimationFrame(running); running = 0; }
}
function loop(now) {
  // After a long gap the story goes on from where it was. It never rushes to catch up.
  const dt = Math.min(0.1, (now - last) / 1000); last = now; due += dt;
  const ticked = due >= 1 / clock.rate;
  if (ticked) due = Math.min(due - 1 / clock.rate, 1 / clock.rate);
  for (const part of parts) if (part.near) { if (ticked) part.tick(); part.paint(dt, ticked); }
  running = requestAnimationFrame(loop);
}
