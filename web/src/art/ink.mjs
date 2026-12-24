// The drawing tools: a marker, a carriage, a passenger and a wash.
// Every shape is made here from numbers. Nothing is traced and there are no picture files.
// It runs in the browser and in Node, so the live art and the still pictures match.

// Ink on white paper. Nothing warms the page except the drawing itself.
export const PAL = {
  ink: "#1b1c1f", red: "#cb3339", blue: "#2a62a6", green: "#0e8a5b", teal: "#128f9e",
  plum: "#7c5296", orange: "#db7419", ochre: "#b18a2c", leaf: "#5f9834", berry: "#b02068",
  slate: "#7c8087", water: "#8dbcb4", paper: "#ffffff",
};
// Carriages are the same pen pressed twice, so they are one step deeper than their line.
export const DEEP = {
  red: "#b0242c", blue: "#1f4d8a", green: "#0a7049", teal: "#0c7584", plum: "#65407f",
  orange: "#c0600c", ochre: "#937019", leaf: "#4a7e23", berry: "#921354", slate: "#62666d",
};
// The page multiplies each drawing onto its paper. White paper leaves every color as it is.
export const INK = PAL, PRESSED = DEEP;

export function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// Smooth one dimensional noise between -1 and 1. The same seed and x always agree.
export function noise(seed) {
  const at = (i) => {
    let h = Math.imul(i ^ (seed * 374761393), 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 2147483648 - 1;
  };
  return (x) => {
    const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
    return at(i) + (at(i + 1) - at(i)) * u;
  };
}
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };

// Turns corner points into a hand drawn route. Corners are round but never quite the same.
export function route(points, { radius = 70, step = 4, wobble = 2.2, seed = 1 } = {}) {
  const raw = [];
  const push = (x, y) => raw.push([x, y]);
  push(...points[0]);
  for (let i = 1; i < points.length - 1; i++) {
    const [ax, ay] = points[i - 1], [bx, by] = points[i], [cx, cy] = points[i + 1];
    const la = Math.hypot(ax - bx, ay - by), lc = Math.hypot(cx - bx, cy - by);
    const r = Math.min(points[i][2] ?? radius, la * 0.5, lc * 0.5);
    const sx = bx + ((ax - bx) / la) * r, sy = by + ((ay - by) / la) * r;
    const ex = bx + ((cx - bx) / lc) * r, ey = by + ((cy - by) / lc) * r;
    const n = Math.max(4, Math.ceil(r / 4));
    for (let k = 0; k <= n; k++) {
      const t = k / n, u = 1 - t;
      push(u * u * sx + 2 * u * t * bx + t * t * ex, u * u * sy + 2 * u * t * by + t * t * ey);
    }
  }
  push(...points.at(-1).slice(0, 2));
  const even = resample(raw, step), n1 = noise(seed), n2 = noise(seed + 77);
  const bent = even.map(([x, y], i) => {
    const [px, py] = even[Math.max(0, i - 1)], [qx, qy] = even[Math.min(even.length - 1, i + 1)];
    const l = Math.hypot(qx - px, qy - py) || 1, d = i * step;
    const off = wobble * (n1(d / 95) + 0.45 * n2(d / 34));
    return [x - ((qy - py) / l) * off, y + ((qx - px) / l) * off];
  });
  return measure(resample(bent, step), step);
}
function resample(pts, step) {
  const out = [pts[0]];
  let [x, y] = pts[0], left = step;
  for (let i = 1; i < pts.length; i++) {
    const [tx, ty] = pts[i];
    let d = Math.hypot(tx - x, ty - y);
    while (d >= left) {
      x += ((tx - x) / d) * left; y += ((ty - y) / d) * left;
      out.push([x, y]);
      d = Math.hypot(tx - x, ty - y); left = step;
    }
    left -= d; x = tx; y = ty;
  }
  return out;
}
function measure(pts, step) {
  const length = (pts.length - 1) * step;
  const at = (s) => {
    const f = clamp(s / step, 0, pts.length - 1.0001), i = Math.floor(f), t = f - i;
    const a = pts[i], b = pts[i + 1];
    return [mix(a[0], b[0], t), mix(a[1], b[1], t)];
  };
  const angle = (s, reach = 6) => { const a = at(s - reach), b = at(s + reach); return Math.atan2(b[1] - a[1], b[0] - a[0]); };
  // The distance along the route that is closest to a point.
  const near = (x, y) => { let best = 0, far = Infinity; pts.forEach((p, i) => { const d = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (d < far) { far = d; best = i; } }); return best * step; };
  return { pts, step, length, at, angle, near };
}

// One pen stroke along a route: both edges wander on their own, pressure swells and fades,
// and the ends are blunt and round. Returns the outline.
export function stroke(path, from, to, width, seed, rough = 1, gap = Math.max(1.25, width * 0.17)) {
  const left = [], right = [], press = noise(seed + 5), l = noise(seed + 11), r = noise(seed + 23);
  const lf = noise(seed + 31), rf = noise(seed + 43);
  const n = Math.max(2, Math.ceil((to - from) / gap));
  for (let i = 0; i <= n; i++) {
    const s = mix(from, to, i / n), [x, y] = path.at(s), a = path.angle(s, width * 0.5);
    const half = (width / 2) * (1 + 0.1 * press(s / 60));
    const jl = rough * width * (0.05 * l(s / (width * 0.9)) + 0.034 * lf(s / gap)), jr = rough * width * (0.05 * r(s / (width * 0.9)) + 0.034 * rf(s / gap));
    const nx = -Math.sin(a), ny = Math.cos(a);
    left.push([x + nx * (half + jl), y + ny * (half + jl)]);
    right.push([x - nx * (half + jr), y - ny * (half + jr)]);
  }
  const cap = (s, turn) => {
    const [x, y] = path.at(s), a = path.angle(s, width * 0.5) + turn, out = [], c = noise(seed + 61);
    for (let k = 1; k < 6; k++) { const t = a - (k / 6) * Math.PI, h = (width / 2) * (1 + 0.1 * c(k + s)); out.push([x + Math.cos(t) * h, y + Math.sin(t) * h]); }
    return out;
  };
  return [...left, ...cap(to, Math.PI / 2), ...right.reverse(), ...cap(from, -Math.PI / 2)];
}
// A whole line is several strokes. Each new stroke starts on top of the last one,
// which leaves the small dark knots you see where a marker was lifted.
export function strokes(path, width, seed, gap) {
  const next = random(seed), out = [], to = path.length;
  for (let s = 0; s < to;) {
    let e = s + 130 + next() * 230;
    if (to - e < 90) e = to;
    const end = Math.min(to, e + width * 0.15), own = seed + out.length * 7;
    out.push({ poly: stroke(path, s, end, width, own, 1, gap), start: s, end, seed: own });
    s = e;
  }
  return out;
}
export function box(poly) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of poly) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return [x0, y0, x1, y1];
}
export function trace(ctx, poly) {
  ctx.beginPath();
  poly.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
}
export const toSvg = (poly) => "M" + poly.map(([x, y]) => `${+x.toFixed(1)} ${+y.toFixed(1)}`).join("L") + "Z";

// A passenger: one press of a black pen, never a perfect circle.
export function dot(ctx, x, y, r, seed) {
  const next = random(seed * 7919 + 3), n = 7, turn = next() * 6.28;
  ctx.moveTo(x + Math.cos(turn) * r, y + Math.sin(turn) * r);
  for (let i = 1; i < n; i++) {
    const a = turn + (i / n) * 6.283, k = r * (0.84 + next() * 0.32);
    ctx.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k);
  }
  ctx.closePath();
}
// A rounded block with a shaky outline, centered on 0,0.
export function block(w, h, corner, seed, shake = 0.42, gap = 1.5) {
  const out = [], x = w / 2, y = h / 2, j = random(seed), c = corner;
  const slow = [0, 1].map(() => (j() - 0.5) * 1.1); // each side leans a little
  const push = (px, py) => out.push([px + (j() - 0.5) * 2 * shake + slow[0] * (py / h), py + (j() - 0.5) * 2 * shake + slow[1] * (px / w)]);
  const side = (ax, ay, bx, by) => { const n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / gap)); for (let i = 0; i < n; i++) push(mix(ax, bx, i / n), mix(ay, by, i / n)); };
  const n = Math.max(3, Math.round((c * 1.6) / gap)), turn = (cx, cy, a) => { for (let i = 0; i < n; i++) { const t = a + (i / n) * (Math.PI / 2); push(cx + Math.cos(t) * c, cy + Math.sin(t) * c); } };
  side(-x + c, -y, x - c, -y); turn(x - c, -y + c, -Math.PI / 2);
  side(x, -y + c, x, y - c); turn(x - c, y - c, 0);
  side(x - c, y, -x + c, y); turn(-x + c, y - c, Math.PI / 2);
  side(-x, y - c, -x, -y + c); turn(-x + c, -y + c, Math.PI);
  return out;
}

export const CAR = { long: 35, wide: 18.5, gap: 5.5, cars: 4, seats: 8 };
export const TRAIN = CAR.cars * CAR.long + (CAR.cars - 1) * CAR.gap;
// Every seat is a window seat: pairs that face each other, close to the glass, with an aisle between.
export const seat = (i, k = 1) => [[-12, -6.4, 3, 8.6][i % 4] * k, (i < 4 ? -1 : 1) * 5.3 * k];
// Where each carriage sits. Both ends rest on the line, so a train bends around a curve one carriage at a time.
export function cars(path, s, k = 1, count = CAR.cars) {
  const pitch = (CAR.long + CAR.gap) * k, half = CAR.long * k * 0.42;
  return Array.from({ length: count }, (_, i) => {
    const c = s + (i - (count - 1) / 2) * pitch, a = path.at(c - half), b = path.at(c + half);
    return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, a: Math.atan2(b[1] - a[1], b[0] - a[0]) };
  });
}
// The leading carriage has a rounded nose with a curved windscreen, so you can see which way a train is going.
export const nose = (seed, way = 1) => block(CAR.long, CAR.wide, 3.6, seed).map(([x, y]) => { const f = clamp((x * way - 6) / (CAR.long / 2 - 6)); return [x + way * 2.6 * f * (1 - (2 * y / CAR.wide) ** 2), y * (1 - 0.34 * f * f)]; });
export const screen = (seed, way = 1) => { const j = random(seed + 9), at = (t, w) => [way * (13.6 + w - 3.4 * t * t) + (j() - 0.5) * 0.4, t * 5.2 + (j() - 0.5) * 0.4], t = [-1, -0.6, -0.2, 0.2, 0.6, 1]; return [...t.map((v) => at(v, 1.1)), ...t.reverse().map((v) => at(v, -1.1))]; };
// A round press of the pen as an outline, and a way to put any outline somewhere else.
export const press = (x, y, r, seed) => { const next = random(seed); return Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * 6.283, k = r * (0.88 + next() * 0.24); return [x + Math.cos(a) * k, y + Math.sin(a) * k]; }); };
export const move = (poly, x, y) => poly.map(([a, b]) => [a + x, b + y]);
export function carriage(ctx, { x, y, a }, color, seed, { k = 1, cab = 0, full = null, fine = false } = {}) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(a); ctx.scale(k, k);
  ctx.fillStyle = PRESSED[color] ?? color;
  trace(ctx, cab ? nose(seed, cab) : block(CAR.long, CAR.wide, 3.6, seed)); ctx.fill();
  if (fine) {
    // Up close a marker leaves streaks along the car, and now and then a slit where the paper was missed.
    const next = random(seed * 31 + 5);
    ctx.fillStyle = "#000"; ctx.globalAlpha *= 0.07;
    for (let i = 0; i < 3; i++) { const l = 9 + next() * 16, sx = (next() - 0.5) * 14, sy = (next() - 0.5) * 13; trace(ctx, block(l, 0.9 + next(), 0.4, seed + i * 7, 0.22).map(([px, py]) => [px + sx, py + sy])); ctx.fill(); }
    ctx.globalAlpha /= 0.07; ctx.fillStyle = "#fff";
    for (let i = 0; i < 2; i++) { const show = next() < 0.42, sx = (next() - 0.5) * 20, sy = (next() - 0.5) * 9, l = 2.2 + next() * 4; if (show) { trace(ctx, block(l, 0.7, 0.25, seed + i * 11, 0.24, 0.9).map(([px, py]) => [px + sx, py + sy])); ctx.fill(); } }
  }
  if (cab) { // The driver's window is bare paper.
    ctx.fillStyle = "#fff";
    trace(ctx, screen(seed, cab)); ctx.fill();
  }
  if (full) {
    ctx.fillStyle = PAL.ink; ctx.beginPath();
    for (let i = 0; i < 8; i++) if (full[i]) { const [sx, sy] = seat(i); const j = random(seed * 3 + i * 17); dot(ctx, sx * (cab || 1) + (j() - 0.5) * 0.5, sy + (j() - 0.5) * 0.5, 1.95, seed + i * 13); }
    ctx.fill();
  }
  ctx.restore();
}

// A short coupling joins each pair of carriages and turns with them.
export function couplings(ctx, all, k = 1) {
  ctx.fillStyle = INK.ink;
  for (let i = 1; i < all.length; i++) {
    const a = all[i - 1], b = all[i], half = (CAR.long / 2 - 1) * k, p = [a.x + Math.cos(a.a) * half, a.y + Math.sin(a.a) * half], q = [b.x - Math.cos(b.a) * half, b.y - Math.sin(b.a) * half], t = Math.atan2(q[1] - p[1], q[0] - p[0]) + Math.PI / 2, dx = Math.cos(t) * 1.5 * k, dy = Math.sin(t) * 1.5 * k;
    trace(ctx, [[p[0] + dx, p[1] + dy], [q[0] + dx, q[1] + dy], [q[0] - dx, q[1] - dy], [p[0] - dx, p[1] - dy]]); ctx.fill();
  }
}

// Watercolor: a pale fill, a darker rim where the pigment dried, and a few pools.
export function wash(ctx, poly, color = INK.water, { alpha = 0.56, rim = 0.3, width = 2.4, seed = 1, pools = 9 } = {}) {
  ctx.save();
  trace(ctx, poly);
  ctx.fillStyle = color; ctx.globalAlpha = alpha; ctx.fill();
  ctx.clip();
  const [x0, y0, x1, y1] = box(poly), next = random(seed), size = Math.min(220, Math.max(x1 - x0, y1 - y0) * 0.3);
  ctx.globalAlpha = 0.07;
  for (let i = 0; i < pools; i++) {
    const cx = mix(x0, x1, next()), cy = mix(y0, y1, next()), r = size * (0.25 + next() * 0.5);
    ctx.fillStyle = i % 3 ? color : "#fff";
    trace(ctx, Array.from({ length: 26 }, (_, k) => { const a = (k / 26) * 6.283, q = r * (0.9 + next() * 0.16); return [cx + Math.cos(a) * q, cy + Math.sin(a) * q]; }));
    ctx.fill();
  }
  ctx.globalAlpha = rim; ctx.strokeStyle = color; ctx.lineJoin = "round";
  trace(ctx, poly); ctx.lineWidth = width * 2; ctx.stroke();
  ctx.restore();
}
// A river or a quay: a broad flat brush, so it keeps its corners.
export function band(points, widths, seed, radius = 10) {
  const path = route(points, { radius, wobble: 1.6, seed, step: 5 });
  const wide = (s) => { const f = clamp(s / path.length) * (widths.length - 1), i = Math.min(widths.length - 2, Math.floor(f)); return mix(widths[i], widths[i + 1], f - i); };
  const l = [], r = [], n1 = noise(seed), n2 = noise(seed + 9);
  for (let s = 0; s <= path.length; s += 7) {
    const [x, y] = path.at(s), a = path.angle(s, 8), w = wide(s) / 2, nx = -Math.sin(a), ny = Math.cos(a);
    const jl = w + 1.6 * n1(s / 16), jr = w + 1.6 * n2(s / 16);
    l.push([x + nx * jl, y + ny * jl]); r.push([x - nx * jr, y - ny * jr]);
  }
  return [...l, ...r.reverse()];
}
