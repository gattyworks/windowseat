// Puts the world on a canvas for one camera. Two sheets: the washes underneath,
// the ink on top. A passing train lifts the ink around it, so its line and any line
// it crosses stop short of the paint, as they would if someone drew the train first.
import { INK, cars, carriage, couplings, seat, dot, stroke, trace, wash, noise, clamp, mix, CAR, TRAIN } from "./ink.mjs";
import { WIDTH } from "./world.mjs";
import { board } from "./sim.mjs";

const sees = (b, v, m = 12) => b[0] < v[2] + m && b[2] > v[0] - m && b[1] < v[3] + m && b[3] > v[1] - m;
// The part of the world inside the frame. A turned camera sees a slightly larger box.
export function view(cam, w, h) {
  const c = Math.abs(Math.cos(cam.r)), s = Math.abs(Math.sin(cam.r)), fx = cam.fx * w, fy = cam.fy * h;
  const hw = Math.max(fx, w - fx) / cam.z, hh = Math.max(fy, h - fy) / cam.z, x = hw * c + hh * s, y = hw * s + hh * c;
  return [cam.x - x, cam.y - y, cam.x + x, cam.y + y];
}
export function aim(ctx, cam, w, h, dpr) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.translate(cam.fx * w, cam.fy * h); ctx.rotate(cam.r); ctx.scale(cam.z, cam.z); ctx.translate(-cam.x, -cam.y);
  // floor keeps the country south of the network off the sheet, so it never runs under the words there.
  if (cam.floor) { ctx.beginPath(); ctx.rect(-1e4, -1e4, 2e4, 1e4 + cam.floor); ctx.clip(); }
}
const fill = (ctx, item) => { if (globalThis.Path2D) { item.path ??= pathOf(item.poly); ctx.fill(item.path); } else { trace(ctx, item.poly); ctx.fill(); } };
function pathOf(poly) { const p = new Path2D(); poly.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return p; }

export function drawWater(ctx, world, cam, w, h, dpr) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, w * dpr, h * dpr);
  ctx.save(); aim(ctx, cam, w, h, dpr);
  const v = view(cam, w, h);
  for (const pool of world.water) if (sees(pool.box, v)) wash(ctx, pool.poly, INK[pool.color ?? "water"], { seed: pool.seed, ...pool.look });
  ctx.restore();
}

// people and trains come from the simulation. ride is the reader's own train, or null.
export function drawInk(ctx, world, sim, cam, w, h, dpr, frame, ride = null) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = "source-over"; ctx.clearRect(0, 0, w * dpr, h * dpr);
  ctx.save(); aim(ctx, cam, w, h, dpr);
  const v = view(cam, w, h);

  ctx.globalCompositeOperation = "multiply"; ctx.globalAlpha = 0.93;
  for (const line of world.lines) {
    ctx.fillStyle = INK[line.color];
    if (ride && !ride.solid && line === ride.line) { ahead(ctx, ride, v); continue; }
    for (const ink of line.inks) if (sees(ink.box, v)) fill(ctx, ink);
  }

  const moving = sim.trains.map((t) => ({ t, cars: cars(t.line.path, t.s, t.k, t.count), line: t.line, s: t.s, k: t.k, long: t.long })).filter(({ cars: c }) => c.some((q) => q.x > v[0] - 40 && q.x < v[2] + 40 && q.y > v[1] - 40 && q.y < v[3] + 40));
  if (ride) moving.push({ ride, cars: cars(ride.line.path, ride.s), line: ride.line, s: ride.s, k: 1, long: TRAIN });
  // Lift the ink, then close each cut end of the train's own line with a round nib.
  ctx.globalCompositeOperation = "destination-out"; ctx.globalAlpha = 1;
  for (const m of moving) { const half = m.long / 2 - 4 * m.k; trace(ctx, stroke(m.line.path, Math.max(0, m.s - half), Math.min(m.line.path.length, m.s + half), (CAR.wide + 9) * m.k, 5, 0.5)); ctx.fill(); }
  ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 0.93;
  for (const m of moving) {
    const half = m.long / 2 + 10 * m.k, wide = m.line.wide ?? WIDTH, { path } = m.line; ctx.fillStyle = INK[m.line.color];
    if (m.s - half > 14) { trace(ctx, stroke(path, m.s - half - 11, m.s - half, wide, 3)); ctx.fill(); }
    if ((!m.ride || m.ride.solid) && m.s + half < path.length - 14) { trace(ctx, stroke(path, m.s + half, m.s + half + 11, wide, 4)); ctx.fill(); }
  }
  for (const m of moving) carriages(ctx, m, frame, cam.z * dpr * m.k > 1.3);

  // Everyone who is on foot.
  ctx.fillStyle = INK.ink; ctx.globalAlpha = 1; ctx.beginPath();
  for (const p of sim.people) {
    if (p.train && !p.going) continue;
    if (p.x < v[0] - 5 || p.x > v[2] + 5 || p.y < v[1] - 5 || p.y > v[3] + 5) continue;
    dot(ctx, p.x, p.y, 2.05, p.seed + (Math.floor((frame + p.seed) / 3) % 3) * 101);
  }
  if (ride) for (const [x, y, s] of ride.walkers) dot(ctx, x, y, 2.05, s + (Math.floor((frame + s) / 3) % 3) * 101);
  ctx.fill(); ctx.restore();
}
function carriages(ctx, m, frame, fine) {
  couplings(ctx, m.cars, m.k);
  const boil = Math.floor(frame / 2) % 3;
  m.cars.forEach((car, i) => {
    const dir = m.t ? m.t.dir : 1, last = m.cars.length - 1, cab = (dir > 0 ? i === last : i === 0) ? dir : 0;
    const full = m.t ? m.t.seats.slice(i * CAR.seats, (i + 1) * CAR.seats).map((p) => p && !p.going) : m.ride.full.slice(i * CAR.seats, (i + 1) * CAR.seats);
    carriage(ctx, car, m.line.color, m.line.path.length + i * 17 + boil * 5, { cab, full, k: m.k, fine });
  });
}
// The reader's line: solid ink where the train has been, a light row of dashes where it is going.
// The network part, above the first stop, is always solid.
function ahead(ctx, ride, v) {
  const { path, inks } = ride.line, cut = Math.max(ride.s, ride.from.s), half = TRAIN / 2;
  ctx.save();
  for (const ink of inks) {
    if (!sees(ink.box, v)) continue;
    if (ink.end <= cut) fill(ctx, ink);
    else if (ink.start < cut) { trace(ctx, stroke(path, ink.start, cut, WIDTH, ink.seed)); ctx.fill(); }
  }
  ctx.globalAlpha = 0.5;
  for (let s = Math.ceil((cut + half + 14) / 22) * 22; s < path.length - 6; s += 22) {
    const [x, y] = path.at(s);
    if (x < v[0] || x > v[2] || y < v[1] || y > v[3]) continue;
    trace(ctx, stroke(path, s, s + 8, 3.4, Math.round(s), 0.8)); ctx.fill();
  }
  ctx.restore();
}

// Works out the reader's train for one moment. go is its distance, boarding and leaving run from 0 to 1.
export function pose(plan, go, boarding, leaving, frame = 0) {
  const full = Array(CAR.cars * CAR.seats).fill(false), walkers = [], where = cars(plan.line.path, go);
  const spot = (i) => { const c = where[Math.floor(i / 8)], [sx, sy] = seat(i % 8); return [c.x + sx * Math.cos(c.a) - sy * Math.sin(c.a), c.y + sx * Math.sin(c.a) + sy * Math.cos(c.a)]; };
  for (const p of plan.crowd) {
    const on = board(p, boarding), off = clamp((leaving - p.off) / 0.4), sway = noise(p.seed);
    const shift = [sway(frame / 40) * 5, sway(frame / 40 + 50) * 5];
    if (off > 0) { const a = spot(p.seat); walkers.push([mix(a[0], p.b[0] + shift[0], off), mix(a[1], p.b[1] + shift[1], off), p.seed]); }
    else if (on >= 1) full[p.seat] = true;
    else { const b = spot(p.seat); walkers.push([mix(p.a[0] + shift[0], b[0], on), mix(p.a[1] + shift[1], b[1], on), p.seed]); }
  }
  return { ...plan, s: go, full, walkers };
}
