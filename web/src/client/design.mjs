// The working parts of the design page.
import { INK, route, stroke, strokes, trace, carriage, cars, couplings, seat, wash, dot, CAR, TRAIN } from "../art/ink.mjs";
import { shore } from "../art/world.mjs";
import { clock, join, still } from "./clock.mjs";
import { sheet } from "./sheet.mjs";

// The bench: change the pen and see the same pen on a line, a crossing and a train.
export function bench(root) {
  const host = root.querySelector(".bench-art"), form = root.querySelector("form"), value = (name) => Number(form.elements[name].value);
  let frame = 0, s = 330, dir = 1;
  const it = sheet(host, () => draw());
  function draw() {
    const { w, h, dpr, ink: c } = it, z = Math.max(w / 900, 0.62), wide = value("pressure"), rough = value("rough"), bend = value("bend"), color = form.elements.color.value;
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = "source-over"; c.globalAlpha = 1; c.clearRect(0, 0, w * dpr, h * dpr); it.water.setTransform(1, 0, 0, 1, 0, 0); it.water.clearRect(0, 0, w * dpr, h * dpr);
    for (const x of [c, it.water]) { x.setTransform(dpr * z, 0, 0, dpr * z, (dpr * w) / 2 - dpr * z * 450, (dpr * h) / 2 - dpr * z * 150); }
    wash(it.water, shore(640, 214, 110, 54, 4), INK.water);
    const main = route([[-420, 190], [160, 200], [330, 96], [560, 84], [700, 190], [1340, 160]], { radius: 90, wobble: bend, seed: 4 }), cross = route([[420, -140], [440, 60], [500, 180], [480, 460]], { radius: 80, wobble: bend, seed: 9 });
    const pen = (path, name, seed) => { c.fillStyle = INK[name]; for (const k of strokes(path, wide, seed)) { trace(c, stroke(path, k.start, k.end, wide, k.seed, rough)); c.fill(); } };
    c.globalCompositeOperation = "multiply"; c.globalAlpha = 0.93; pen(cross, color === "teal" ? "orange" : "teal", 7); pen(main, color, 3);
    const at = s + 420, half = TRAIN / 2 + 5;
    c.globalCompositeOperation = "destination-out"; c.globalAlpha = 1; trace(c, stroke(main, at - half, at + half, CAR.wide + 10, 5, 0.5)); c.fill(); c.globalCompositeOperation = "source-over";
    couplings(c, cars(main, at)); cars(main, at).forEach((car, i) => carriage(c, car, color, i * 17 + (Math.floor(frame / 2) % 3) * 5, { cab: (dir > 0 ? i === 3 : i === 0) ? dir : 0, full: Array.from({ length: 8 }, (_, n) => (n * 7 + i * 3) % 5 > 1) }));
  }
  form.addEventListener("input", () => { form.querySelectorAll("output").forEach((o) => { o.textContent = form.elements[o.htmlFor[0].replace("bench-", "")].value; }); draw(); });
  form.addEventListener("reset", () => setTimeout(() => form.dispatchEvent(new Event("input"))));
  form.addEventListener("submit", (e) => e.preventDefault());
  join({ host, rest: draw, tick() { frame++; s += dir * 3.4; if (s > 760) dir = -1; if (s < 120) dir = 1; }, paint(_, ticked) { if (ticked) draw(); } });
}
// How many drawings a second. It changes the clock for the whole page while you are here.
export function tempo(root) {
  const input = root.querySelector("input"), out = root.querySelector("output"), host = root.querySelector(".tempo-art"); let frame = 0, x = 40, dir = 1;
  const it = sheet(host, () => draw());
  function draw() {
    const { w, h, dpr, ink: c } = it; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.globalCompositeOperation = "source-over"; c.globalAlpha = 1; c.clearRect(0, 0, w, h);
    const line = route([[-20, h * 0.5], [w * 0.4, h * 0.44], [w + 20, h * 0.54]], { wobble: 1.6, seed: 3 }); c.globalAlpha = 0.93; c.fillStyle = INK.plum;
    for (const k of strokes(line, 8, 4)) { trace(c, k.poly); c.fill(); }
    c.globalCompositeOperation = "destination-out"; c.globalAlpha = 1; trace(c, stroke(line, x, x + TRAIN + 10, CAR.wide + 8, 5, 0.5)); c.fill(); c.globalCompositeOperation = "source-over";
    couplings(c, cars(line, x + TRAIN / 2 + 5)); cars(line, x + TRAIN / 2 + 5).forEach((car, i) => carriage(c, car, "plum", i * 17 + (frame % 3) * 5, { cab: (dir > 0 ? i === 3 : i === 0) ? dir : 0, full: Array(8).fill(true) }));
  }
  input.addEventListener("input", () => { clock.rate = Number(input.value); out.textContent = input.value; });
  addEventListener("pagehide", () => { clock.rate = 12; });
  join({ host, rest: draw, tick() { frame++; x += (dir * 62) / clock.rate; if (x > it.w - TRAIN - 40) dir = -1; if (x < 30) dir = 1; }, paint(_, ticked) { if (ticked) draw(); } });
}
// Boarding, on its own, with a button to see it again.
export function boarding(root) {
  const host = root.querySelector(".board-art"), button = root.querySelector("button"); let t = 0, frame = 0;
  const people = Array.from({ length: 8 }, (_, i) => ({ x: -70 + ((i * 53) % 140), y: 62 + ((i * 29) % 34), seat: seat(i, 3), late: ((i * 5) % 8) * 0.075, seed: i + 3 }));
  const it = sheet(host, () => draw());
  function draw() {
    const { w, h, dpr, ink: c } = it; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h); c.translate(w / 2, h / 2 - 34);
    carriage(c, { x: 0, y: 0, a: -0.04 }, "green", 4 + (Math.floor(frame / 2) % 3) * 5, { k: 3, cab: 1 });
    c.fillStyle = INK.ink; c.beginPath();
    for (const p of people) { const a = Math.min(1, Math.max(0, (t - p.late) / 0.45)); dot(c, p.x + (p.seat[0] - p.x) * a, p.y + (p.seat[1] - p.y) * a, 5.6, p.seed + (Math.floor((frame + p.seed) / 3) % 3) * 9); }
    c.fill();
  }
  button.addEventListener("click", () => { if (still()) { t = t ? 0 : 1; draw(); } else t = 0; });
  join({ host, rest: () => { t = 1; draw(); }, tick() { frame++; t = Math.min(1.1, t + 0.022); }, paint(_, ticked) { if (ticked) draw(); } });
}
export function copies(root) {
  const said = root.querySelector(".copy-said");
  root.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-copy]"); if (!b) return;
    const word = b.querySelector(".copy-word");
    try { await navigator.clipboard.writeText(b.dataset.copy); said.textContent = `Copied ${b.dataset.copy.length < 40 ? b.dataset.copy : b.dataset.name}.`; } catch { said.textContent = `Your browser blocked copying. The value is ${b.dataset.copy.slice(0, 40)}.`; return; }
    if (word) { const was = b.dataset.was ??= word.textContent; word.textContent = "Copied"; clearTimeout(b.timer); b.timer = setTimeout(() => { word.textContent = was; }, 2000); }
  });
}
// Two colors side by side, with the number that says whether text can be read.
export function compare(form) {
  const show = form.querySelector(".compare-show"), out = form.querySelector("output");
  const light = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const work = () => { const a = form.elements.front.value, b = form.elements.back.value, [x, y] = [light(a), light(b)].sort((p, q) => q - p), n = (x + 0.05) / (y + 0.05); show.style.color = a; show.style.background = b; out.textContent = `${n.toFixed(2)} to 1. ${n >= 4.5 ? "Fine for any text." : n >= 3 ? "Large text and shapes only." : "Not for text."}`; };
  form.addEventListener("change", work); form.addEventListener("submit", (e) => e.preventDefault()); work();
}
