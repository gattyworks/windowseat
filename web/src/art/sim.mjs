// Life on the network. It moves twelve times a second, like drawings on a table.
// People are never created or lost: whoever leaves a train waits at a stop until the next one.
import { random, cars, seat, clamp, CAR } from "./ink.mjs";

export const TICK = 1 / 12;
const WALK = 25;

export function simulate(world, seed = 8) {
  const rnd = random(seed), people = [], trains = [];
  const place = (stop) => {
    // A loose group beside the train, longer than it is deep.
    const along = (rnd() - 0.5) * (stop.wide ?? 104), out = -7 + rnd() * rnd() * (stop.deep ?? 46);
    return [stop.px + Math.cos(stop.a) * along - Math.sin(stop.a) * out * stop.side, stop.py + Math.sin(stop.a) * along + Math.cos(stop.a) * out * stop.side];
  };
  for (const line of world.lines) {
    const stops = line.runs ? line.stops.filter((s) => line.runs.includes(s.id)) : line.stops;
    for (const stop of stops) {
      const crowd = stop.crowd ?? 5 + Math.floor(rnd() * 5);
      for (let i = 0; i < crowd; i++) { const [x, y] = place(stop); people.push({ x, y, tx: x, ty: y, stop, train: null, seat: -1, going: 0, wait: 0, seed: people.length + 1 }); }
    }
    if (line.quiet || stops.length < 2) continue; // a line on its own is only a drawing
    const here = Math.floor(rnd() * stops.length), dir = here === stops.length - 1 ? -1 : 1;
    const k = line.k ?? 1, count = line.cars ?? CAR.cars, long = (count * CAR.long + (count - 1) * CAR.gap) * k;
    const train = { line, stops, k, top: (line.top ?? 50) * k, pull: line.pull ?? 20, count, long, seats: Array(count * CAR.seats).fill(null), dir, next: here, s: stops[here].s, v: 0, dwell: 10 + Math.floor(rnd() * 50) };
    // Most trains begin somewhere between two stops, so the first frame is already busy.
    if (line.start !== undefined) { train.next = here + dir; train.s += (stops[here + dir].s - train.s) * line.start; train.dwell = 0; train.v = train.top; } else if (rnd() < 0.62) { train.next = here + dir; train.s += (stops[here + dir].s - train.s) * (0.2 + rnd() * 0.5); train.dwell = 0; train.v = train.top * 0.8; }
    for (let i = 0; i < train.seats.length; i++) if (rnd() < 0.55) { const p = { x: 0, y: 0, stop: null, train, seat: i, going: 0, wait: 0, seed: people.length + 1 }; people.push(p); train.seats[i] = p; }
    trains.push(train);
  }

  function open(train, soon = false) {
    const stop = train.stops[train.next], end = train.next === 0 || train.next === train.stops.length - 1;
    train.seats.forEach((p, i) => {
      if (!p || p.going || rnd() > (end ? 0.75 : 0.4)) return;
      train.seats[i] = null;
      const at = seatAt(train, i); p.x = at[0]; p.y = at[1];
      p.train = null; p.seat = -1; p.stop = stop; p.going = 1; p.wait = Math.floor(rnd() * 16); [p.tx, p.ty] = place(stop);
    });
    const waiting = people.filter((p) => p.stop === stop && !p.going && !p.train);
    waiting.forEach((p) => {
      if (rnd() > 0.72) return;
      // They choose a free seat in the nearest carriage.
      const free = train.seats.map((q, i) => (q ? null : i)).filter((i) => i !== null);
      if (!free.length) return;
      const near = free.map((i) => { const [x, y] = seatAt(train, i); return [Math.hypot(x - p.x, y - p.y) + rnd() * 14, i]; }).sort((a, b) => a[0] - b[0])[0][1];
      train.seats[near] = p; p.train = train; p.seat = near; p.going = 2; p.wait = soon ? 5 + Math.floor(rnd() * 24) : 14 + Math.floor(rnd() * 26);
    });
    train.dwell = soon ? 52 : stop.dwell ?? 62 + Math.floor(rnd() * 26);
  }
  function seatAt(train, i) {
    const car = cars(train.line.path, train.s, train.k, train.count)[Math.floor(i / CAR.seats)], [sx, sy] = seat(i % CAR.seats, train.k), c = Math.cos(car.a), n = Math.sin(car.a);
    return [car.x + sx * c - sy * n, car.y + sx * n + sy * c];
  }
  function step() {
    for (const t of trains) {
      if (t.dwell > 0) {
        t.dwell--;
        if (t.dwell === 0) {
          if (t.seats.some((p) => p?.going)) { t.dwell = 1; continue; }
          if (t.next === t.stops.length - 1) t.dir = -1; else if (t.next === 0) t.dir = 1;
          t.next += t.dir;
        }
        continue;
      }
      const left = Math.abs(t.stops[t.next].s - t.s);
      t.v = Math.min(t.top, t.v + t.pull * TICK, Math.sqrt(2 * t.pull * left) + 0.8);
      if (left <= t.v * TICK) { t.s = t.stops[t.next].s; t.v = 0; open(t); } else t.s += Math.sign(t.stops[t.next].s - t.s) * t.v * TICK;
    }
    for (const p of people) {
      if (p.wait > 0) { p.wait--; continue; }
      if (p.train) {
        if (!p.going) continue;
        [p.tx, p.ty] = seatAt(p.train, p.seat);
        if (walk(p, WALK * 1.15)) p.going = 0;
      } else if (walk(p, p.going ? WALK : 7)) {
        p.going = 0;
        if (rnd() < 0.012) [p.tx, p.ty] = place(p.stop);
      }
    }
  }
  function walk(p, speed) {
    const dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy), m = speed * TICK;
    if (d <= m) { p.x = p.tx; p.y = p.ty; return true; }
    p.x += (dx / d) * m + (rnd() - 0.5) * 0.5; p.y += (dy / d) * m + (rnd() - 0.5) * 0.5;
    return false;
  }
  // Puts one train at one stop with its doors about to open. The first scene starts here.
  function lead(line, stop, onward) {
    const t = trains.find((q) => q.line.id === line);
    for (const p of people) if (p.going === 2 && p.train === t) { p.going = 0; p.wait = 0; }
    t.next = t.stops.findIndex((q) => q.id === stop); t.s = t.stops[t.next].s; t.v = 0; t.dir = onward;
    // Most seats are free, so there is room to watch people board.
    t.seats.forEach((p, i) => { if (p && i % 3) { t.seats[i] = null; p.train = null; p.seat = -1; p.stop = t.stops[t.next]; p.going = 0; [p.x, p.y] = place(p.stop); p.tx = p.x; p.ty = p.y; } });
    open(t, true); return t;
  }
  return { people, trains, step, seatAt, lead };
}

// The train that the reader takes south. Its place depends only on how far the story is,
// so it can go backward, and it is the same on every visit.
export function rider(line, seed = 21, [first, half, last] = ["tern", "weir", "far"]) {
  const rnd = random(seed), find = (id) => line.stops.find((s) => s.id === id), from = find(first), mid = find(half), to = find(last);
  const spot = (stop, wide = 120, deep = 40) => { const along = (rnd() - 0.5) * wide, out = -5 + rnd() * deep; return [stop.px + Math.cos(stop.a) * along - Math.sin(stop.a) * out * stop.side, stop.py + Math.sin(stop.a) * along + Math.cos(stop.a) * out * stop.side]; };
  const seats = Array.from({ length: CAR.cars * CAR.seats }, (_, i) => i).sort(() => rnd() - 0.5).slice(0, 27);
  const crowd = seats.map((i, n) => ({ seat: i, a: spot(from), b: spot(to, 170, 74), delay: n < 9 ? -1 : rnd() * 0.62, off: rnd() * 0.6, seed: 900 + n }));
  return { line, from, mid, to, crowd };
}
export const board = (person, t) => clamp((t - person.delay) / 0.34);
