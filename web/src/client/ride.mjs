// The home page story. One canvas stays in place while the page scrolls over it.
// It starts as the whole network. Then the camera finds one train, and the reader's
// scrolling takes that train down the Long line to the sea.
import { build, NET } from "../art/world.mjs";
import { simulate, rider } from "../art/sim.mjs";
import { drawWater, drawInk, pose } from "../art/draw.mjs";
import { drawWindow } from "../art/window.mjs";
import { block, trace, cars, clamp, mix, ease, CAR } from "../art/ink.mjs";
import { join, onStill, still } from "./clock.mjs";
import { sheet } from "./sheet.mjs";

export function ride(root) {
  const $ = (q) => root.querySelector(q), stage = $(".ride-stage"), slot = $(".hero-map"), hero = $(".hero"), legs = [...root.querySelectorAll(".leg")];
  const bar = $(".follow"), barText = $(".follow-text"), said = $(".follow-said"), quiet = [$(".hero-copy"), $(".picker")];
  // The same question as in home.css.
  const broad = matchMedia("(min-width: 53.75rem), (min-width: 36rem) and (max-height: 32rem)");
  const world = build(), sim = simulate(world), plan = rider(world.byId.long);
  for (let i = 0; i < 150; i++) sim.step();
  const midway = mix(plan.mid.s, plan.to.s, 0.46), STOPS = [plan.from.s, plan.from.s, plan.mid.s, midway, plan.to.s];
  let frame = 0, gone = 0, marks = [0, 1, 2, 3, 4], top = 0, fit = null, k = 0, kk = 0, go = plan.from.s, left = 0;
  let follow = null, f = 0, spot = { x: 0, y: 0 }, chip = null, dirty = true, seen = "", opened = false;

  const it = sheet(stage, () => { measure(); dirty = true; if (!it.ready || still()) rest(); });
  function measure() {
    const r = root.getBoundingClientRect(), s = slot.getBoundingClientRect(), h = it.h;
    top = r.top + scrollY;
    marks = [0, ...legs.map((leg) => { const b = leg.getBoundingClientRect(); return Math.max(1, b.top - r.top + (b.height - h) / 2); })];
    // On a very short screen the space for the map can reach below the sheet. Use the part that shows.
    const y = s.top - r.top, tall = Math.max(150, Math.min(s.height, h - y - 10)), z = Math.min(s.width / NET.w, tall / NET.h);
    fit = { x: NET.x + NET.w / 2, y: NET.y + NET.h / 2, z, r: 0, fx: (s.left - r.left + s.width / 2) / it.w, fy: (y + tall / 2) / h };
  }
  const read = () => {
    const at = clamp(scrollY - top, 0, marks.at(-1));
    let i = 0; while (i < marks.length - 2 && at > marks[i + 1]) i++;
    k = i + clamp((at - marks[i]) / (marks[i + 1] - marks[i]));
  };
  // Each part of the story holds still for a moment while its words are in the middle.
  const hold = (t) => ease(clamp((t - 0.14) / 0.72));

  function base() {
    const wide = broad.matches, unit = clamp(Math.min(it.w * (wide ? 1 : 1.5), it.h * 1.25) / 1000, 0.6, 1.9);
    const keys = [fit, { z: 2.5, r: -0.12 }, { z: 1.3, r: 0.06 }, { z: 1.9, r: 0 }, { z: 1.45, r: -0.04 }].map((c, i) => (i ? { z: c.z * unit, r: c.r, fx: wide ? 0.68 : 0.5, fy: wide ? 0.5 : i === 4 ? 0.27 : 0.34 } : c));
    const i = Math.min(3, Math.floor(kk)), t = hold(kk - i), a = keys[i], b = keys[i + 1];
    const [tx, ty] = plan.line.path.at(go), here = { x: tx, y: ty };
    return blend({ ...a, ...(i ? here : {}) }, { ...b, ...here }, t);
  }
  // Moves between two cameras so that the target grows from where it is, with no sideways swing.
  function blend(a, b, t) {
    if (t <= 0) return { ...a }; if (t >= 1) return { ...b };
    const z = Math.exp(mix(Math.log(a.z), Math.log(b.z), t)), q = Math.abs(a.z - b.z) < 1e-4 ? 1 - t : (1 / z - 1 / b.z) / (1 / a.z - 1 / b.z);
    return { z, x: mix(b.x, a.x, q), y: mix(b.y, a.y, q), r: mix(a.r, b.r, t), fx: mix(a.fx, b.fx, t), fy: mix(a.fy, b.fy, t) };
  }
  function camera() {
    const cam = base();
    if (f < 0.001) return cam;
    return blend(cam, { x: spot.x, y: spot.y, z: Math.max(2.1, fit.z * 2.6), r: -0.07, fx: 0.5, fy: 0.46 }, ease(f));
  }
  const target = () => { const i = Math.min(3, Math.floor(kk)); return mix(STOPS[i], STOPS[i + 1], hold(kk - i)); };
  const opening = () => ease((kk - 2.42) / 0.4) * (1 - ease((kk - 3.3) / 0.4));

  function draw() {
    const { w, h, dpr } = it, cam = camera(), open = opening();
    cam.floor = kk < 0.6 ? NET.h + ease(kk / 0.6) * 900 : 0;
    const at = [cam.x, cam.y, cam.z, cam.r, cam.fx, cam.fy, cam.floor].map((v) => v.toFixed(3)).join() + w + h + dpr;
    if (at !== seen || open || opened) { drawWater(it.water, world, cam, w, h, dpr); seen = at; }
    const boarding = clamp((kk - 0.3) / 0.98);
    drawInk(it.ink, world, sim, cam, w, h, dpr, frame, pose(plan, go, boarding, left, frame));
    if (open > 0.01) {
      // The window grows out of the train it belongs to.
      const wide = broad.matches, end = wide ? { x: w * 0.43, y: h * 0.16, w: w * 0.52, h: h * 0.66 } : { x: 14, y: h * 0.09, w: w - 28, h: h * 0.44 };
      const sw = CAR.long * cam.z, sh = CAR.wide * cam.z, from = { x: cam.fx * w - sw / 2, y: cam.fy * h - sh / 2, w: sw, h: sh }, box = {};
      for (const key of ["x", "y", "w", "h"]) box[key] = mix(from[key], end[key], open);
      it.water.save(); it.water.setTransform(dpr, 0, 0, dpr, 0, 0); it.water.translate(box.x + box.w / 2, box.y + box.h / 2);
      it.water.globalCompositeOperation = "destination-out"; trace(it.water, block(box.w - 3, box.h - 3, Math.min(box.w, box.h) * 0.11, 1, 0, 5)); it.water.fill(); it.water.restore();
      it.ink.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawWindow(it.ink, box, gone + go * 0.7, frame, "red", open);
    }
    opened = open > 0.01;
  }
  // Paused or reduced motion: no travel between places, one finished picture for each part.
  function rest() {
    if (!fit) return;
    read(); kk = k = Math.round(k); go = target(); left = kk === 4 ? 1 : 0; f = follow ? 1 : 0;
    if (follow) [spot.x, spot.y] = follow.line.path.at(follow.s);
    draw(); caption();
  }
  function tick() {
    frame++; gone += 6.5; sim.step(); caption();
    const want = kk > 3.7 && Math.abs(plan.to.s - go) < 60 ? 1 : 0; left = clamp(left + Math.sign(want - left) * 0.03);
  }
  function paint(dt, ticked) {
    if (!fit) return;
    if (dirty) { read(); dirty = false; }
    const near = (rate) => 1 - Math.exp(-dt * rate), was = kk + go + f;
    kk += (k - kk) * near(5.5); if (Math.abs(k - kk) < 0.0008) kk = k;
    const s = target(); go += (s - go) * near(1.7); if (Math.abs(s - go) < 0.15) go = s;
    const f1 = follow ? 1 : 0; f += Math.sign(f1 - f) * Math.min(Math.abs(f1 - f), dt / (follow ? 1.5 : 1.05));
    if (follow) { const [x, y] = follow.line.path.at(follow.s); if (f < 0.02) spot = { x, y }; spot.x += (x - spot.x) * near(4); spot.y += (y - spot.y) * near(4); }
    if (follow && k > 0.35) stop(false);
    if (ticked || Math.abs(was - kk - go - f) > 0.0004) it.timed(draw);
  }

  // Following a train on the network.
  function caption() {
    if (!follow) return;
    const words = `${follow.line.name}. ${follow.dwell > 0 ? "At" : "Next stop,"} ${follow.stops[follow.next].name}.`;
    if (barText.textContent !== words) barText.textContent = words;
  }
  function start(train, from = null) {
    if (follow === null) chip = from;
    follow = train; if (f < 0.02) [spot.x, spot.y] = train.line.path.at(train.s);
    root.classList.add("is-following"); bar.hidden = false; quiet.forEach((q) => { q.inert = true; });
    caption(); said.textContent = `Following the ${train.line.name}. Press Escape to go back to the map.`;
    if (still()) rest();
  }
  function stop(focus = true) {
    if (!follow) return;
    follow = null; root.classList.remove("is-following"); bar.hidden = true; quiet.forEach((q) => { q.inert = false; }); said.textContent = "Back at the map.";
    if (focus) (chip ?? root.querySelector("[data-follow]")).focus({ preventScroll: true });
    if (still()) rest();
  }
  const network = sim.trains.filter((t) => !t.line.far && !t.line.twin && t.line.id !== "long");
  root.querySelectorAll("[data-follow]").forEach((b) => b.addEventListener("click", () => {
    start(network.find((t) => t.line.id === b.dataset.follow), b); $("[data-stop]").focus({ preventScroll: true });
    if (scrollY > top) scrollTo({ top, behavior: still() ? "auto" : "smooth" });
  }));
  $("[data-stop]").addEventListener("click", () => stop());
  $("[data-next]").addEventListener("click", () => start(network[(network.indexOf(follow) + 1) % network.length]));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && follow) stop(); });

  // Pressing a train in the drawing does the same as its button.
  const hit = (e) => {
    if (!fit || kk > 0.2 || e.target.closest("a, button, .hero-copy, .picker, .follow")) return null;
    const box = stage.getBoundingClientRect(), cam = camera(), px = (e.clientX - box.left - cam.fx * it.w) / cam.z, py = (e.clientY - box.top - cam.fy * it.h) / cam.z;
    const c = Math.cos(-cam.r), s = Math.sin(-cam.r), x = cam.x + px * c - py * s, y = cam.y + px * s + py * c, reach = Math.max(18, 24 / cam.z);
    let best = null, far = reach;
    for (const t of [...network, { line: plan.line, s: go, own: true }]) for (const car of cars(t.line.path, t.s)) { const d = Math.hypot(car.x - x, car.y - y); if (d < far) { far = d; best = t; } }
    return best;
  };
  hero.addEventListener("click", (e) => {
    const t = hit(e);
    if (t?.own) document.getElementById("journey").scrollIntoView({ behavior: still() ? "auto" : "smooth" }); else if (t) start(t);
  });
  hero.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") hero.classList.toggle("is-near", Boolean(hit(e))); }, { passive: true });

  addEventListener("scroll", () => {
    dirty = true;
    if (still()) { const before = k; read(); const now = Math.round(k); k = before; if (now !== kk) { if (follow && now) stop(false); rest(); } }
  }, { passive: true });
  // Text can change height after the fonts arrive.
  document.fonts?.ready.then(() => { if (it.w) { measure(); dirty = true; if (still()) rest(); } });
  join({ host: root, tick, paint, rest });
  onStill(() => { dirty = true; });
}
