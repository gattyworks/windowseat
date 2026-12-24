// The home page story. One canvas stays in place while the page scrolls over it.
// It opens close to one platform, follows a train away and draws back to show the network.
// The reader can take the camera at any moment. Scrolling then takes the red train to the sea.
import { build, LEAD, VIEWS, WARM } from "../art/world.mjs";
import { simulate, rider } from "../art/sim.mjs";
import { drawWater, drawInk, pose } from "../art/draw.mjs";
import { drawWindow } from "../art/window.mjs";
import { block, trace, cars, clamp, mix, ease, CAR, TRAIN } from "../art/ink.mjs";
import { join, onStill, still } from "./clock.mjs";
import { sheet } from "./sheet.mjs";

const TILT = -0.2; // the first camera leans, as the last one does

export function ride(root) {
  const $ = (q) => root.querySelector(q), stage = $(".ride-stage"), map = $(".hero-map"), legs = [...root.querySelectorAll(".leg")];
  const bar = $(".follow"), barText = $(".follow-text"), said = $(".follow-said"), tools = $(".map-tools"), again = $("[data-again]");
  // The same question as in home.css.
  const broad = matchMedia("(min-width: 53.75rem), (min-width: 36rem) and (max-height: 32rem)");
  const world = build(), sim = simulate(world), plan = rider(world.byId.long);
  for (let i = 0; i < WARM; i++) sim.step();
  let lead = sim.lead(LEAD.line, LEAD.stop, LEAD.onward);
  const platform = lead.stops[lead.next], turned = lead.line.path.near(...LEAD.bend) + 34;
  const midway = mix(plan.mid.s, plan.to.s, 0.46), STOPS = [plan.from.s, plan.from.s, plan.mid.s, midway, plan.to.s];
  let frame = 0, gone = 0, marks = [0, 1, 2, 3, 4], top = 0, slot = null, k = 0, kk = 0, go = plan.from.s, left = 0;
  let follow = null, f = 0, spot = { x: 0, y: 0 }, chip = null, dirty = true, seen = "", opened = false;
  // eye is the camera on the network. Its mode is "story" while the opening plays, "yours" once the reader
  // takes hold of it, and "rest" when nothing should move it. Only one of them may write to eye at a time.
  let eye = null, mode = "story", scene = "platform", since = 0, ease0 = null, glide = 0;

  const it = sheet(stage, () => { const first = !slot; measure(); if (first) eye = still() ? wide() : close(); else if (mode !== "yours") eye = mode === "rest" || still() ? wide() : { ...eye, z: Math.max(eye.z, wide().z) }; dirty = true; if (!it.ready || still()) rest(); });
  function measure() {
    const r = root.getBoundingClientRect(), s = map.getBoundingClientRect(), h = it.h;
    top = r.top + scrollY;
    marks = [0, ...legs.map((leg) => { const b = leg.getBoundingClientRect(); return Math.max(1, b.top - r.top + (b.height - h) / 2); })];
    slot = { x: s.left - r.left, y: s.top - r.top, w: s.width, h: s.height };
  }
  // The camera covers the map's space with a piece of the country, the same way the still picture does.
  const cover = (box) => Math.max(slot.w / box.w, slot.h / box.h), size = () => (broad.matches ? VIEWS.broad : VIEWS.phone);
  const close = () => ({ x: platform.x + (platform.px - platform.x) * 0.45, y: platform.y + 12, z: cover(size().near), r: TILT });
  const wide = () => { const b = size().far; return { x: b.x, y: b.y, z: cover(b), r: -0.05 }; };

  // The opening: people board, the train leaves, the camera stays with its last carriage around the bend,
  // then draws back until the whole district is in view.
  function story(dt) {
    since += dt;
    const near = (rate) => 1 - Math.exp(-dt * rate);
    if (scene === "platform") {
      eye.z += (close().z * 1.06 - eye.z) * near(0.25);
      if (!lead.dwell) { scene = "bend"; since = 0; }
    } else if (scene === "bend") {
      const tail = lead.s - lead.dir * (TRAIN - CAR.long) / 2, [x, y] = lead.line.path.at(tail), pull = near(Math.min(2.6, since * 1.3));
      eye.x += (x - eye.x) * pull; eye.y += (y - eye.y) * pull; eye.r += (-0.02 - eye.r) * near(0.35);
      if (tail > turned || !lead.line || since > 14) { scene = "back"; since = 0; ease0 = { ...eye }; }
    } else {
      const t = clamp(since / 3.2); eye = blend(ease0, wide(), ease(t));
      if (t >= 1) { mode = "rest"; offer(); }
    }
  }
  function replay() {
    if (follow) stop(false);
    if (still()) { eye = wide(); mode = "rest"; offer(); return rest(); }
    // A cut, as in a film. Nothing slides across the paper to get there.
    lead = sim.lead(LEAD.line, LEAD.stop, LEAD.onward); eye = close(); mode = "story"; scene = "platform"; since = 0; glide = 0; offer();
  }
  function offer() { again.hidden = mode === "story"; }
  // The reader takes the camera, from wherever it is, and nobody takes it back.
  function take() {
    if (follow) { eye = camera(); f = 0; stop(false); }
    if (mode !== "yours") { mode = "yours"; offer(); }
    glide = 0;
  }
  const bounds = (e) => { e.z = clamp(e.z, cover({ w: 1500, h: 1500 }), 4.6); e.x = clamp(e.x, 150, 1480); e.y = clamp(e.y, 30, 1280); return e; };
  // A button that can't do more says so. It stays in the Tab order, so nobody loses their place.
  const steps = [...root.querySelectorAll("[data-zoom]")];
  function limits() { if (!eye) return; const low = eye.z <= cover({ w: 1500, h: 1500 }) * 1.01, high = eye.z >= 4.55; for (const b of steps) { const full = Number(b.dataset.zoom) > 0 ? high : low; if ((b.getAttribute("aria-disabled") === "true") !== full) b.setAttribute("aria-disabled", String(full)); } }
  function move(dx, dy) { const c = Math.cos(-eye.r), s = Math.sin(-eye.r); eye.x -= (dx * c - dy * s) / eye.z; eye.y -= (dx * s + dy * c) / eye.z; bounds(eye); if (still()) draw(); }
  // Zooms around a point on the screen, so whatever is under the finger stays there.
  function zoom(by, px = slot.x + slot.w / 2, py = slot.y + slot.h / 2) {
    const dx = px - slot.x - slot.w / 2, dy = py - slot.y - slot.h / 2; move(-dx, -dy); eye.z *= by; bounds(eye); move(dx, dy);
  }

  const read = () => {
    const at = clamp(scrollY - top, 0, marks.at(-1));
    let i = 0; while (i < marks.length - 2 && at > marks[i + 1]) i++;
    k = i + clamp((at - marks[i]) / (marks[i + 1] - marks[i]));
  };
  // Each part of the story holds still for a moment while its words are in the middle.
  const hold = (t) => ease(clamp((t - 0.14) / 0.72));
  const framed = (cam) => ({ ...cam, fx: (slot.x + slot.w / 2) / it.w, fy: (slot.y + slot.h / 2) / it.h });

  function base() {
    const big = broad.matches, unit = clamp(Math.min(it.w * (big ? 1 : 1.5), it.h * 1.25) / 1000, 0.6, 1.9);
    const keys = [framed(eye), { z: 2.5, r: -0.12 }, { z: 1.3, r: 0.06 }, { z: 1.9, r: 0 }, { z: 1.45, r: -0.04 }].map((c, i) => (i ? { z: c.z * unit, r: c.r, fx: big ? 0.68 : 0.5, fy: big ? 0.5 : i === 4 ? 0.27 : 0.34 } : c));
    const i = Math.min(3, Math.floor(kk)), t = hold(kk - i), a = keys[i], b = keys[i + 1];
    const [tx, ty] = plan.line.path.at(go), here = { x: tx, y: ty };
    return blend({ ...a, ...(i ? here : {}) }, { ...b, ...here }, t);
  }
  // Moves between two cameras so that the target grows from where it is, with no sideways swing.
  function blend(a, b, t) {
    if (t <= 0) return { ...a }; if (t >= 1) return { ...b };
    const z = Math.exp(mix(Math.log(a.z), Math.log(b.z), t)), q = Math.abs(a.z - b.z) < 0.02 * b.z ? 1 - t : (1 / z - 1 / b.z) / (1 / a.z - 1 / b.z);
    return { z, x: mix(b.x, a.x, q), y: mix(b.y, a.y, q), r: mix(a.r, b.r, t), fx: mix(a.fx, b.fx, t), fy: mix(a.fy, b.fy, t) };
  }
  function camera() {
    const cam = base();
    if (f < 0.001) return cam;
    return blend(cam, framed({ x: spot.x, y: spot.y, z: Math.max(1.7, close().z * 0.92), r: -0.07 }), ease(f));
  }
  const target = () => { const i = Math.min(3, Math.floor(kk)); return mix(STOPS[i], STOPS[i + 1], hold(kk - i)); };
  const opening = () => ease((kk - 2.42) / 0.4) * (1 - ease((kk - 3.3) / 0.4));

  // On the first screen the map keeps to its own space, so no line runs behind the words.
  function keep(ctx, amount) {
    if (amount <= 0) return;
    const { w, h, dpr } = it, x = Math.ceil(slot.x), y = Math.ceil(slot.y), soft = broad.matches ? Math.min(150, slot.w * 0.17) : 26;
    ctx.save(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalCompositeOperation = "destination-out"; ctx.globalAlpha = amount; ctx.fillStyle = "#000";
    if (y > 1) { ctx.fillRect(0, 0, w, y + 1); fade(ctx, 0, y, 0, y + (broad.matches ? 60 : soft)); ctx.fillRect(0, y, w, broad.matches ? 60 : soft); ctx.fillStyle = "#000"; }
    if (x > 1) { ctx.fillRect(0, 0, x + 1, h); fade(ctx, x, 0, x + soft, 0); ctx.fillRect(x, y, soft, h); ctx.fillStyle = "#000"; }
    ctx.restore();
  }
  function fade(ctx, x0, y0, x1, y1) { const g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, "#000"); g.addColorStop(0.45, "rgba(0,0,0,.5)"); g.addColorStop(1, "rgba(0,0,0,0)"); ctx.fillStyle = g; }

  function draw() {
    const { w, h, dpr } = it, cam = camera(), open = opening(), edge = 1 - ease(kk / 0.5);
    const at = [cam.x, cam.y, cam.z, cam.r, cam.fx, cam.fy, edge].map((v) => v.toFixed(3)).join() + w + h + dpr;
    if (at !== seen || open || opened) { drawWater(it.water, world, cam, w, h, dpr); keep(it.water, edge); seen = at; }
    const boarding = clamp((kk - 0.3) / 0.98);
    drawInk(it.ink, world, sim, cam, w, h, dpr, frame, pose(plan, go, boarding, left, frame));
    keep(it.ink, edge); limits();
    if (open > 0.01) {
      // The window grows out of the train it belongs to.
      const end = broad.matches ? { x: w * 0.43, y: h * 0.16, w: w * 0.52, h: h * 0.66 } : { x: 14, y: h * 0.09, w: w - 28, h: h * 0.44 };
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
    if (!slot) return;
    if (mode === "story" && still()) { mode = "rest"; eye = wide(); offer(); }
    read(); kk = k = Math.round(k); go = target(); left = kk === 4 ? 1 : 0; f = follow ? 1 : 0;
    if (follow) [spot.x, spot.y] = follow.line.path.at(follow.s);
    draw(); caption();
  }
  function tick() {
    frame++; gone += 6.5; sim.step(); caption();
    const off = kk > 3.7 && Math.abs(plan.to.s - go) < 60 ? 1 : 0; left = clamp(left + Math.sign(off - left) * 0.03);
  }
  function paint(dt, ticked) {
    if (!slot) return;
    if (dirty) { read(); dirty = false; }
    const near = (rate) => 1 - Math.exp(-dt * rate), was = kk + go + f, moved = mode === "story" && scene !== "platform";
    if (mode === "story") story(dt);
    // Someone who has scrolled away finds the wide map when they come back.
    if (mode === "story" && kk >= 1) { mode = "rest"; eye = wide(); offer(); }
    if (glide) { const step = Math.min(Math.abs(glide), dt * 2.4) * Math.sign(glide); zoom(Math.exp(step)); glide -= step; if (Math.abs(glide) < 0.002) glide = 0; }
    kk += (k - kk) * near(5.5); if (Math.abs(k - kk) < 0.0008) kk = k;
    const s = target(); go += (s - go) * near(1.7); if (Math.abs(s - go) < 0.15) go = s;
    const f1 = follow ? 1 : 0; f += Math.sign(f1 - f) * Math.min(Math.abs(f1 - f), dt / (follow ? 1.5 : 1.05));
    if (follow) { const [x, y] = follow.line.path.at(follow.s); if (f < 0.02) spot = { x, y }; spot.x += (x - spot.x) * near(4); spot.y += (y - spot.y) * near(4); }
    if (follow && k > 0.35) stop(false);
    if (ticked || moved || held || glide || Math.abs(was - kk - go - f) > 0.0004) it.timed(draw);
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
    if (mode === "story") { mode = "yours"; offer(); }
    bar.hidden = false; tools.hidden = true;
    caption(); said.textContent = `Following the ${train.line.name}. Press Escape to go back to the map.`;
    if (still()) rest();
  }
  function stop(focus = true) {
    if (!follow) return;
    follow = null; bar.hidden = true; tools.hidden = false; said.textContent = "Back at the map.";
    if (focus) (chip ?? $("[data-any]")).focus({ preventScroll: true });
    if (still()) rest();
  }
  const network = sim.trains.filter((t) => !t.line.far && !t.line.twin && t.line.id !== "long");
  const ride = (train, b) => { start(train, b); $("[data-stop]").focus({ preventScroll: true }); if (scrollY > top) scrollTo({ top, behavior: still() ? "auto" : "smooth" }); };
  root.querySelectorAll("[data-follow]").forEach((b) => b.addEventListener("click", () => ride(network.find((t) => t.line.id === b.dataset.follow), b)));
  // Follows whichever train is closest to the middle of what you are looking at.
  $("[data-any]").addEventListener("click", (e) => { const far = (t) => { const [x, y] = t.line.path.at(t.s); return Math.hypot(x - eye.x, y - eye.y); }; ride([...network].sort((a, b) => far(a) - far(b))[0], e.currentTarget); });
  steps.forEach((b) => b.addEventListener("click", () => { if (b.getAttribute("aria-disabled") === "true") return; take(); const by = Number(b.dataset.zoom); if (still()) zoom(Math.exp(by)); else glide += by; }));
  again.addEventListener("click", () => { replay(); $("[data-any]").focus({ preventScroll: true }); });
  $("[data-stop]").addEventListener("click", () => stop());
  $("[data-next]").addEventListener("click", () => start(network[(network.indexOf(follow) + 1) % network.length]));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && follow) stop(); });

  // Pressing a train in the drawing does the same as its button.
  const hit = (e) => {
    const box = stage.getBoundingClientRect(), cam = camera(), px = (e.clientX - box.left - cam.fx * it.w) / cam.z, py = (e.clientY - box.top - cam.fy * it.h) / cam.z;
    const c = Math.cos(-cam.r), s = Math.sin(-cam.r), x = cam.x + px * c - py * s, y = cam.y + px * s + py * c, reach = Math.max(18, 24 / cam.z);
    let best = null, far = reach;
    for (const t of [...network, { line: plan.line, s: go, own: true }]) for (const car of cars(t.line.path, t.s)) { const d = Math.hypot(car.x - x, car.y - y); if (d < far) { far = d; best = t; } }
    return best;
  };
  const press = (e) => { const t = hit(e); if (t?.own) document.getElementById("journey").scrollIntoView({ behavior: still() ? "auto" : "smooth" }); else if (t) start(t); };
  // One finger or a mouse drags the map. Two fingers, or a trackpad pinch, zoom it. A finger that moves
  // up or down still scrolls the page, because home.css leaves that direction to the browser.
  const fingers = new Map(); let held = false, travel = 0, from = null;
  const here = (e) => { const b = stage.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
  const spread = () => { const [a, b] = [...fingers.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
  map.addEventListener("pointerdown", (e) => { if (e.button || kk > 0.2 || !slot) return; fingers.set(e.pointerId, here(e)); if (fingers.size === 1) { travel = 0; from = here(e); } try { map.setPointerCapture(e.pointerId); } catch { /* The finger has already gone. */ } });
  map.addEventListener("pointermove", (e) => {
    const last = fingers.get(e.pointerId), now = here(e);
    if (!last) { if (e.pointerType === "mouse" && slot && kk < 0.2) map.classList.toggle("is-near", Boolean(hit(e))); return; }
    const before = fingers.size === 2 ? spread() : null; fingers.set(e.pointerId, now); travel += Math.hypot(now.x - last.x, now.y - last.y);
    if (travel < 6) return;
    // A finger on its way up or down is scrolling the page. That is not a wish to move the map.
    if (!held && !before && e.pointerType === "touch" && Math.abs(now.y - from.y) >= Math.abs(now.x - from.x)) return;
    if (!held) { take(); held = true; map.classList.add("is-held"); }
    if (before) { const after = spread(); zoom(after.d / Math.max(20, before.d), after.x, after.y); move(after.x - before.x, after.y - before.y); } else if (fingers.size === 1) move(now.x - last.x, now.y - last.y);
  });
  const drop = (e) => { if (!fingers.delete(e.pointerId) || fingers.size) return; if (e.type === "pointerup" && travel < 6) press(e); held = false; map.classList.remove("is-held"); };
  map.addEventListener("pointerup", drop); map.addEventListener("pointercancel", drop);
  map.addEventListener("wheel", (e) => { if (!e.ctrlKey || kk > 0.2) return; e.preventDefault(); take(); const p = here(e); zoom(Math.exp(-e.deltaY / 160), p.x, p.y); it.timed(draw); }, { passive: false });
  map.addEventListener("keydown", (e) => {
    const way = { ArrowLeft: [70, 0], ArrowRight: [-70, 0], ArrowUp: [0, 70], ArrowDown: [0, -70] }[e.key], by = { "+": 0.35, "=": 0.35, "-": -0.35 }[e.key];
    if (e.target !== map || e.metaKey || e.ctrlKey || e.altKey || (!way && !by)) return;
    e.preventDefault(); take(); if (way) move(...way); else if (still()) zoom(Math.exp(by)); else glide += by;
  });

  addEventListener("scroll", () => {
    dirty = true;
    if (still()) { const before = k; read(); const now = Math.round(k); k = before; if (now !== kk) { if (follow && now) stop(false); rest(); } }
  }, { passive: true });
  // Text can change height after the fonts arrive.
  document.fonts?.ready.then(() => { if (it.w) { measure(); if (mode === "rest") eye = wide(); dirty = true; if (still()) rest(); } });
  join({ host: root, tick, paint, rest });
  onStill(() => { dirty = true; });
  return { mode: () => mode, eye: () => ({ ...eye }), lead: () => lead }; // for the tests
}
