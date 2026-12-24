// Brings a small drawing to life. The page shows its still picture until this has run.
import { SCENES, worldOf } from "../art/scenes.mjs";
import { simulate, rider } from "../art/sim.mjs";
import { aim, drawWater, drawInk, pose } from "../art/draw.mjs";
import { clamp } from "../art/ink.mjs";
import { join, still } from "./clock.mjs";
import { sheet } from "./sheet.mjs";

export function scene(host) {
  const def = SCENES[host.dataset.scene], world = worldOf(def), sim = simulate(world, 5), [sw, sh] = def.size;
  for (let i = 0; i < 160; i++) sim.step();
  let frame = 160, washed = false;
  const own = def.name === "platform" ? platform(world) : null;
  const it = sheet(host, () => { washed = false; draw(); });
  function draw() {
    const { w, h, dpr } = it, cam = { x: sw / 2, y: sh / 2, z: def.cover ? h / sh : w / sw, r: 0, fx: 0.5, fy: 0.5 };
    if (!washed) { drawWater(it.water, world, cam, w, h, dpr); washed = true; }
    drawInk(it.ink, world, sim, cam, w, h, dpr, frame, own?.pose(frame) ?? null);
    if (def.after) { it.ink.save(); it.ink.globalCompositeOperation = "multiply"; aim(it.ink, cam, w, h, dpr); def.after(it.ink, frame); it.ink.restore(); }
  }
  join({ host, rest: () => { own?.settle(); draw(); }, tick() { frame++; sim.step(); own?.step(); }, paint(_, ticked) { if (ticked) it.timed(draw); } });
  return { say(state) { own.state = state; if (still()) { own.settle(); draw(); } } };
}
// The wishlist train. People board while the form is sending, and it leaves only after the address is saved.
function platform(world) {
  const plan = { ...rider(world.lines[0], 33, ["stand", "stand", "gone"]), solid: true }, start = plan.from.s;
  let on = 0, s = start, v = 0;
  return {
    state: "waiting",
    step() {
      const goal = this.state === "waiting" ? 0 : this.state === "sending" ? 0.7 : 1;
      on = clamp(on + Math.sign(goal - on) * Math.min(Math.abs(goal - on), this.state === "saved" ? 0.05 : 0.022));
      if (this.state === "saved" && on >= 1) { v = Math.min(26, v + 0.55); s = Math.min(plan.to.s, s + v); }
    },
    settle() { on = this.state === "saved" ? 1 : 0; s = start; v = 0; },
    pose: (frame) => pose(plan, s, on, 0, frame),
  };
}
