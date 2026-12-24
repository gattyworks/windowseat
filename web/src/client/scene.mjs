// Brings a small drawing to life. The page shows its still picture until this has run.
import { SCENES, worldOf, lens, settle } from "../art/scenes.mjs";
import { simulate, rider } from "../art/sim.mjs";
import { aim, drawWater, drawInk, pose } from "../art/draw.mjs";
import { drawWindow } from "../art/window.mjs";
import { clamp } from "../art/ink.mjs";
import { join, still } from "./clock.mjs";
import { sheet } from "./sheet.mjs";

export function scene(host) {
  if (host.dataset.scene === "window") return view(host);
  const def = SCENES[host.dataset.scene], world = worldOf(def), sim = simulate(world, 5);
  settle(def, sim);
  let frame = 160, washed = false;
  const own = def.stands ? standing(def, world) : null;
  const it = sheet(host, () => { washed = false; draw(); });
  const over = (ctx, cam, work) => { ctx.save(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "multiply"; aim(ctx, cam, it.w, it.h, it.dpr); work(ctx, frame); ctx.restore(); };
  function draw() {
    const { w, h, dpr } = it, cam = lens(def, w, h);
    if (!washed) { drawWater(it.water, world, cam, w, h, dpr); if (def.under) over(it.water, cam, def.under); washed = true; }
    drawInk(it.ink, world, sim, cam, w, h, dpr, frame, own?.pose(frame) ?? null);
    if (def.after) over(it.ink, cam, def.after);
  }
  join({ host, rest: () => { own?.settle(); draw(); }, tick() { frame++; sim.step(); own?.step(); }, paint(_, ticked) { if (ticked) it.timed(draw); } });
  return { say(state) { if (!own) return; own.state = state; if (still()) { own.settle(); draw(); } } };
}
// The view from the carriage, on its own. The blog opens with it.
function view(host) {
  let frame = 30, gone = 900;
  const it = sheet(host, () => draw());
  function draw() {
    const { w, h, dpr, ink } = it; ink.setTransform(1, 0, 0, 1, 0, 0); ink.globalAlpha = 1; ink.globalCompositeOperation = "source-over"; ink.clearRect(0, 0, w * dpr, h * dpr);
    ink.setTransform(dpr, 0, 0, dpr, 0, 0); drawWindow(ink, { x: 3, y: 3, w: w - 6, h: h - 6 }, gone, frame, host.dataset.color ?? "red", 1);
  }
  join({ host, rest: draw, tick() { frame++; gone += 6.5; }, paint(_, ticked) { if (ticked) it.timed(draw); } });
  return { say() {} };
}
// A train that stands at a stop. On the wishlist the form moves it: people board while it is sending,
// and the train leaves only after the address is saved.
function standing(def, world) {
  const plan = { ...rider(world.lines[0], 33, def.stands), solid: true }, start = plan.from.s, waits = Boolean(def.waits);
  let on = waits ? 0 : 1, s = start, v = 0;
  return {
    state: "waiting",
    step() {
      if (!waits) return;
      const goal = this.state === "sending" ? 0.72 : this.state === "saved" ? 1 : 0;
      on = clamp(on + Math.sign(goal - on) * Math.min(Math.abs(goal - on), this.state === "saved" ? 0.05 : 0.02));
      if (this.state === "saved" && on >= 1) { v = Math.min(15, v + 0.32); s = Math.min(plan.to.s, s + v); }
      if (this.state !== "saved" && v) { v = 0; s = start; }
    },
    settle() { if (waits) { on = this.state === "saved" ? 1 : 0; s = start; v = 0; } },
    pose: (frame) => pose(plan, s, on, 0, frame),
  };
}
