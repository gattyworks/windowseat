// The pictures on the Shots page. Each one is drawn here, by the same pen as the site, at whatever size is asked for.
// The build uses this to make small previews, and the page uses it to draw the file that a visitor saves.
// make(w, h) must return a canvas, so this runs in the browser and in Node.
import { INK, PAL, CAR, TRAIN, block, carriage, cars, couplings, dot, move, noise, press, random, route, stroke, strokes, trace } from "./ink.mjs";
import { LEAD, WARM, build, field, shore } from "./world.mjs";
import { rider, simulate } from "./sim.mjs";
import { aim, drawInk, drawWater, pose } from "./draw.mjs";
import { SCENES, lens, settle, wordmark, worldOf } from "./scenes.mjs";
import { drawWindow } from "./window.mjs";
import { markParts } from "./mark.mjs";

export const SHAPES = {
  landscape: { ratio: [16, 9], sizes: [["Full HD", 1920, 1080], ["4K", 3840, 2160], ["2K", 2560, 1440], ["Slides", 1600, 900], ["Small", 1280, 720], ["Link preview", 1200, 630]] },
  portrait: { ratio: [9, 16], sizes: [["Story", 1080, 1920], ["Large story", 2160, 3840], ["Small story", 720, 1280], ["Feed post", 1080, 1350, "feed"], ["Large feed post", 2160, 2700, "feed"]] },
  square: { ratio: [1, 1], sizes: [["Post", 1080, 1080], ["Large", 2160, 2160], ["Medium", 1600, 1600], ["Small", 640, 640]] },
};
const ABOUT = "Windowseat shows where you are on your train journey. Coming soon to Android.", SITE = "trains.abhiigatty.com";
const NAVY = "#12233d", PLUM = "#4c2f63", BROWN = "#8a3f08", LEAF = "#2f5a14", BLUE = "#1f558f";

// look: bleed fills one side of the picture. panel puts it on a white sheet over a color. The rest have their own drawing.
export const POSTERS = [
  { id: "where", name: "Where you are", words: "See where you are on your train journey.", look: "bleed", art: "depart" },
  { id: "how-far", name: "How far is left", words: "How far is left on this train?", sub: "Windowseat shows the distance left on your journey. Coming soon to Android.", look: "bleed", art: "left" },
  { id: "map", name: "The map", words: "A map for your train journey.", look: "bleed", art: "map" },
  { id: "no-account", name: "No account", words: "Follow your train journey. No account.", look: "bleed", art: "blocks" },
  { id: "speed", name: "Your speed", words: "How fast is this train going?", sub: "Windowseat shows your speed from your phone’s GPS. Coming soon to Android.", look: "panel", color: BLUE, art: "count" },
  { id: "window", name: "The window", words: "Look out of the train window.", sub: "Windowseat shows where you are when you look back. Coming soon to Android.", look: "window" },
  { id: "sun", name: "Sun or shade", words: "Which side of the train gets the sun?", sub: "There is a small tool for that in the Windowseat blog.", look: "bleed", art: "seat" },
  { id: "night", name: "Night train", words: "On a night train? See where you are.", look: "night", color: NAVY },
  { id: "watch", name: "By the watch", words: "Time your train with a watch.", sub: "One kilometer in 45 seconds is 80 kilometers an hour. More in the Windowseat blog.", look: "bleed", art: "watch" },
  { id: "private", name: "Private", words: "A train map that doesn’t send us your location.", sub: "Windowseat has no server for it. Coming soon to Android.", look: "panel", color: PLUM, art: "loop" },
  { id: "home", name: "Going home", words: "Going home by train? Watch it get closer.", look: "bleed", art: "home" },
  { id: "two-places", name: "Two places", words: "Two places. One train journey.", sub: "Pick them in Windowseat and follow the line between. Coming soon to Android.", look: "bleed", art: "rings" },
  { id: "tunnel", name: "The tunnel", words: "Train in a tunnel? That’s why the dot stops.", sub: "What GPS can and can’t do on a train, in the Windowseat blog.", look: "bleed", art: "signal" },
  { id: "carriage", name: "The carriage", words: "Every passenger on this train is a dot of ink.", look: "panel", color: BROWN, art: "carriage" },
  { id: "board", name: "All aboard", words: "Board the train. Then look up.", look: "bleed", art: "board" },
  { id: "estimate", name: "How long", words: "How long until my train gets there?", sub: "Windowseat gives you an estimate, not a timetable. Coming soon to Android.", look: "bleed", art: "station" },
  { id: "drawn", name: "Pens and lines", words: "A railway drawn for people who like trains.", look: "panel", color: LEAF, art: "pens" },
  { id: "slow", name: "The best part", words: "The best part of a train is the window.", look: "big" },
];
export const CAROUSELS = [
  { id: "ride", name: "One train ride", about: "One line runs through all five slides.", slides: ["Where am I on this train journey?", "The line fills in behind your train.", "See how far is left.", "Then look out of the window.", "Windowseat. Coming soon to Android."] },
  { id: "side", name: "The better window", about: "Which side to sit on, in five slides.", slides: ["Which side of the train is better?", "In the morning, the sun is in the east.", "Going north in the morning? Shade is on the left.", "A lake by the railway? Sit on that side.", "Try the train seat tool in our blog."] },
];

// Where things go in each shape. Portrait keeps its words clear of the buttons that apps put on a story.
function plan(shape, W, H) {
  if (shape === "landscape") { const m = H * 0.09; return { m, brand: { x: m, y: H - m - H * 0.08, h: H * 0.08 }, text: { x: m, y: m, w: W * 0.41, h: H * 0.44 }, max: H * 0.135, sub: H * 0.037, art: { x: W * 0.47, y: 0, w: W * 0.53, h: H }, fade: ["left", W * 0.1] }; }
  const tall = shape === "portrait", feed = shape === "feed", m = W * 0.08, top = tall ? H * 0.142 : m, bh = W * (tall ? 0.085 : 0.075);
  const y = top + bh + W * (tall ? 0.06 : 0.05), h = tall ? H * 0.175 : feed ? H * 0.2 : H * 0.215, from = tall ? H * 0.5 : feed ? H * 0.5 : H * 0.57;
  return { m, brand: { x: m, y: top, h: bh }, text: { x: m, y, w: W - m * 2, h }, max: W * (tall ? 0.125 : 0.1), sub: W * (tall ? 0.043 : 0.035), art: { x: 0, y: from, w: W, h: H - from }, fade: ["top", H * 0.045] };
}
function wrap(ctx, words, w) { const out = [""]; for (const word of words.split(" ")) { const next = out.at(-1) ? out.at(-1) + " " + word : word; if (ctx.measureText(next).width <= w || !out.at(-1)) out[out.length - 1] = next; else out.push(word); } return out; }
// The largest size that fits, with lines of about the same length.
function fit(ctx, words, box, max, font, lead = 1.05) {
  for (let size = max; size > 6; size *= 0.97) {
    ctx.font = font(size); let lines = wrap(ctx, words, box.w);
    if (lines.some((l) => ctx.measureText(l).width > box.w) || lines.length * size * lead > box.h) continue;
    for (let w = box.w; w > box.w * 0.45; w *= 0.96) { const tighter = wrap(ctx, words, w); if (tighter.length > lines.length || tighter.some((l) => ctx.measureText(l).width > w)) break; lines = tighter; }
    return { size, lines, lead };
  }
  throw new Error(`"${words}" does not fit`);
}
const TITLE = (s) => `400 ${s}px "Hammersmith One"`, READ = (s) => `600 ${s}px "Cabin"`;
function write(ctx, { size, lines, lead }, x, y, color, font, boxes, kind) {
  ctx.save(); ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1; ctx.font = font(size); ctx.fillStyle = color; ctx.textBaseline = "alphabetic"; ctx.textAlign = "left";
  lines.forEach((l, i) => { const base = y + size * 0.8 + i * size * lead; ctx.fillText(l, x, base); boxes.push({ kind, color, x, y: base - size * 0.76, w: ctx.measureText(l).width, h: size * 0.98 }); }); ctx.restore();
  return y + lines.length * size * lead;
}
function brand(ctx, box, ink, boxes) {
  const { inks, head, box: b } = wordmark(4), k = (box.h * 0.66) / 194, x = box.x + box.h * 1.22, y = box.y;
  ctx.save(); ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1; ctx.translate(box.x, box.y); ctx.scale(box.h / 64, box.h / 64);
  for (const { polys, fill, alpha } of markParts(true)) { ctx.globalAlpha = alpha ?? 1; ctx.fillStyle = fill; ctx.beginPath(); for (const p of polys) { p.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.closePath(); } ctx.fill("evenodd"); }
  ctx.restore(); ctx.save(); ctx.globalCompositeOperation = "source-over"; ctx.translate(x - b[0] * k, y - b[1] * k); ctx.scale(k, k); ctx.fillStyle = ink; for (const p of inks) { trace(ctx, p); ctx.fill(); } trace(ctx, press(head[0], head[1], 11, 4)); ctx.fill(); ctx.restore();
  const size = box.h * 0.3; ctx.save(); ctx.globalCompositeOperation = "source-over"; ctx.font = READ(size); ctx.fillStyle = ink; ctx.fillText(SITE, x, box.y + box.h * 1.0); boxes.push({ kind: "small", color: ink, x, y: box.y + box.h * 0.76, w: ctx.measureText(SITE).width, h: size }, { kind: "logo", color: ink, x: box.x, y: box.y, w: box.h * 1.22 + b[2] * k, h: box.h * 0.66 }); ctx.restore();
}

// Draws one small world into a part of the picture, and lets it run out before it reaches the words.
function put(kit, world, sim, cam, r, { ride = null, frame = 160, under, after, fade } = {}) {
  const { ctx, W, H } = kit, water = kit.make(W, H), ink = kit.make(W, H), wc = water.getContext("2d"), ic = ink.getContext("2d"), c = { r: 0, ...cam, fx: (r.x + r.w / 2) / W, fy: (r.y + r.h / 2) / H };
  drawWater(wc, world, c, W, H, 1); if (under) { wc.save(); aim(wc, c, W, H, 1); wc.globalCompositeOperation = "multiply"; under(wc); wc.restore(); }
  drawInk(ic, world, sim, c, W, H, 1, frame, ride); if (after) { ic.save(); aim(ic, c, W, H, 1); ic.globalAlpha = 1; ic.globalCompositeOperation = "multiply"; after(ic, frame); ic.restore(); }
  for (const g of [wc, ic]) clear(g, W, H, r, fade);
  ctx.save(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "multiply"; ctx.drawImage(water, 0, 0); ctx.drawImage(ink, 0, 0); ctx.restore();
}
function clear(g, W, H, r, fade) {
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "destination-out"; g.fillStyle = "#000";
  const x = Math.round(r.x), y = Math.round(r.y); if (x > 0) g.fillRect(0, 0, x, H); if (y > 0) g.fillRect(0, 0, W, y); if (r.x + r.w < W - 1) g.fillRect(Math.round(r.x + r.w), 0, W, H); if (r.y + r.h < H - 1) g.fillRect(0, Math.round(r.y + r.h), W, H);
  if (fade) { const [side, d] = fade, grade = side === "left" ? g.createLinearGradient(x, 0, x + d, 0) : g.createLinearGradient(0, y, 0, y + d); grade.addColorStop(0, "#000"); grade.addColorStop(0.45, "rgba(0,0,0,.5)"); grade.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = grade; if (side === "left") g.fillRect(x, 0, d, H); else g.fillRect(0, y, W, d); }
  g.restore();
}
const flat = (r) => r.w > r.h * 1.3; // a wide, low space: fit the height, and let the lines run on
const inside = (r, w, h) => Math.min(r.w / w, r.h / h);
const cover = (r, w, h) => Math.max(r.w / w, r.h / h), nobody = { trains: [], people: [] };
// A train that stands anywhere on a line, for pictures that need one in an exact place.
const parked = (line, s, dir = 1, seed = 4) => { const next = random(seed), k = line.k ?? 1, count = line.cars ?? CAR.cars; return { line, s, dir, k, count, long: (count * CAR.long + (count - 1) * CAR.gap) * k, seats: Array.from({ length: count * CAR.seats }, () => (next() < 0.72 ? {} : null)) }; };
const crowd = (x, y, w, h, n, seed) => { const next = random(seed); return Array.from({ length: n }, (_, i) => ({ x: x + (next() - 0.5) * w, y: y + (next() - 0.5) * h, seed: seed * 50 + i, train: null, going: 0 })); };
const pen = (ctx, points, width, color, seed = 3, more = {}) => { const p = route(points, { radius: 30, seed, wobble: 0.8, step: 3, ...more }); ctx.fillStyle = INK[color] ?? color; ctx.globalAlpha = 0.95; trace(ctx, stroke(p, 0, p.length, width, seed)); ctx.fill(); ctx.globalAlpha = 1; };
const shape = (ctx, poly, color, alpha = 1) => { ctx.globalAlpha = alpha; ctx.fillStyle = INK[color] ?? color; trace(ctx, poly); ctx.fill(); ctx.globalAlpha = 1; };
const circle = (x, y, r) => Array.from({ length: 14 }, (_, i) => [x + Math.cos(i * 0.5) * r, y + Math.sin(i * 0.5) * r]);
const ringed = (ctx, x, y, r, w, color, seed) => { shape(ctx, move(block(r * 2, r * 2, r * 0.97, seed, 0.5, 4), x, y), "#fff"); pen(ctx, circle(x, y, r), w, color, seed, { radius: r * 0.5 }); };
const house = (ctx, x, y, k, wall, roof) => { shape(ctx, move(block(74 * k, 62 * k, 4, 5, 0.6, 3), x, y), wall); shape(ctx, [[x - 50 * k, y - 28 * k], [x - 2 * k, y - 70 * k], [x + 51 * k, y - 27 * k]], roof); shape(ctx, move(block(17 * k, 19 * k, 3, 7, 0.4, 2), x - 14 * k, y - 4 * k), "#fff"); shape(ctx, move(block(16 * k, 34 * k, 3, 8, 0.4, 2), x + 17 * k, y + 14 * k), "ink"); };
let country = null;
const town = () => { if (!country) { const world = build(), sim = simulate(world); for (let i = 0; i < WARM; i++) sim.step(); const lead = sim.lead(LEAD.line, LEAD.stop, LEAD.onward); for (let i = 0; i < 18; i++) sim.step(); country = { world, sim, lead, plan: rider(world.byId.long) }; } return country; };
const line = (id, color, points, more = {}) => ({ id, name: id, color, points, stops: [], ...more });
const small = {}, tiny = (id, lines, water = []) => (small[id] ??= build(lines, water));

const ART = {
  depart(kit, r, o) { const { world, sim, lead, plan: p } = town(), stop = lead.stops[1]; put(kit, world, sim, { x: stop.x + 8, y: stop.y + 14, z: flat(r) ? r.h / 196 : cover(r, 270, 262), r: -0.2 }, r, { ...o, ride: pose(p, p.from.s, 0, 0) }); },
  board(kit, r, o) { const { world, sim, plan: p } = town(); put(kit, world, sim, { x: p.from.x + (p.from.px - p.from.x) * 0.5, y: p.from.y + 4, z: flat(r) ? r.h / 196 : cover(r, 250, 236), r: -0.24 }, r, { ...o, ride: pose(p, p.from.s, 0.52, 0) }); },
  map(kit, r, o) { const { world, sim, plan: p } = town(); put(kit, world, sim, { x: 880, y: 560, z: cover(r, 860, 760), r: -0.04 }, r, { ...o, ride: pose(p, p.from.s, 0, 0) }); },
  left(kit, r, o) { const { world, plan: p } = town(), go = p.from.s + 890; put(kit, world, nobody, { x: 850, y: 1800, z: cover(r, 560, 620) }, r, { ...o, ride: pose(p, go, 1, 0) }); },
  scene(kit, r, o, name, zoom = 1, dx = 0, dy = 0) { const def = SCENES[name], world = worldOf(def), sim = simulate(world, 5), cam = lens(def, r.w, r.h); settle(def, sim); const p = def.stands ? { ...rider(world.lines[0], 33, def.stands), solid: true } : null; put(kit, world, sim, { ...cam, x: cam.x + dx, y: cam.y + dy, z: (flat(r) ? r.h / def.size[1] : cover(r, ...def.size)) * zoom }, r, { ...o, under: def.under, after: def.after, ride: p && pose(p, p.from.s, 0.4, 0, 160) }); },
  count(kit, r, o) { ART.scene(kit, r, o, "count", 1, -34); }, seat(kit, r, o) { ART.scene(kit, r, o, "seat"); }, signal(kit, r, o) { ART.scene(kit, r, o, "signal", r.w < r.h * 1.05 ? 0.74 : 1); }, pens(kit, r, o) { ART.scene(kit, r, o, "pens"); }, carriage(kit, r, o) { ART.scene(kit, r, o, "leaving", 1, 0, -4); },
  station(kit, r, o) { ART.scene(kit, r, o, "station", 0.9); },
  loop(kit, r, o) { const w = tiny("loop", [line("lp", "plum", [[150, 250], [60, 240], [44, 140], [80, 50], [200, 34], [320, 60], [350, 150], [310, 240], [156, 252]], { radius: 70 })], [{ poly: shore(200, 146, 78, 46, 9) }]), l = w.lines[0]; put(kit, w, { trains: [parked(l, l.path.length * 0.55)], people: crowd(200, 280, 120, 14, 6, 3) }, { x: 198, y: 148, z: Math.min(r.w / 380, r.h / 290) }, r, o); },
  watch(kit, r, o) {
    const w = tiny("watch", [line("wt", "blue", [[-900, 396], [100, 390], [420, 402], [1500, 388]])]), l = w.lines[0];
    put(kit, w, { trains: [parked(l, l.path.near(330, 396))], people: [] }, { x: 250, y: 236, z: flat(r) ? r.h / 412 : cover(r, 470, 420) }, r, { ...o, after(ctx) { ctx.globalCompositeOperation = "source-over"; shape(ctx, move(block(38, 30, 6, 4, 0.6), 250, 52), "ink"); ringed(ctx, 250, 206, 132, 13, "ink", 6); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; pen(ctx, [[250 + Math.cos(a) * 112, 206 + Math.sin(a) * 112], [250 + Math.cos(a) * (i % 3 ? 100 : 90), 206 + Math.sin(a) * (i % 3 ? 100 : 90)]], i % 3 ? 5 : 8, "ink", i + 2); } shape(ctx, [[250, 206], ...Array.from({ length: 13 }, (_, i) => { const a = -Math.PI / 2 + (i / 12) * Math.PI * 1.5; return [250 + Math.cos(a) * 82, 206 + Math.sin(a) * 82]; })], "blue", 0.2); pen(ctx, [[250, 206], [164, 207]], 8, "red", 5); shape(ctx, press(250, 206, 11, 4), "ink"); } });
  },
  rings(kit, r, o) { const w = tiny("rings", [line("rg", "red", [[80, 330], [150, 210], [300, 250], [380, 130], [470, 70]], { radius: 80, wide: 13 })], [{ poly: shore(400, 300, 92, 58, 4) }, field([[40, 40], [190, 30], [200, 130], [60, 140]], "leaf", 6)]), l = w.lines[0]; put(kit, w, { trains: [parked(l, l.path.length * 0.5)], people: [...crowd(120, 390, 90, 20, 6, 4), ...crowd(520, 122, 60, 20, 5, 5)] }, { x: 278, y: 205, z: inside(r, 540, 430) }, r, { ...o, after(ctx) { ctx.globalCompositeOperation = "source-over"; ringed(ctx, 80, 330, 27, 12, "ink", 3); ringed(ctx, 470, 70, 27, 12, "ink", 7); } }); },
  home(kit, r, o) {
    const w = tiny("home", [line("hm", "green", [[-500, 330], [60, 300], [190, 210], [330, 236], [430, 160]], { radius: 90, wide: 9 })], [field([[-700, 360], [60, 336], [240, 262], [400, 276], [540, 230], [1300, 210], [1300, 900], [-700, 900]], "leaf", 5), { poly: shore(150, 70, 44, 42, 6), color: "orange", look: { alpha: 0.6 } }]), h = w.lines[0];
    put(kit, w, { trains: [parked(h, h.path.near(210, 215))], people: crowd(436, 206, 44, 16, 5, 8) }, { x: 300, y: 190, z: Math.max(inside(r, 500, 400), r.h / 560) }, r, { ...o, after(ctx) { ctx.globalCompositeOperation = "source-over"; house(ctx, 408, 108, 0.62, "blue", "plum"); house(ctx, 478, 150, 1, "ochre", "red"); for (const [x, y, s] of [[340, 306, 20], [372, 318, 14], [548, 196, 18]]) shape(ctx, move(block(s * 2, s * 1.6, s * 0.7, x, 0.8, 4), x, y), "green"); } });
  },
  // Twelve squares of color, each with one thing from the railway.
  blocks(kit, r) {
    const { ctx } = kit, wide = r.w > r.h * 1.4, nx = wide ? 4 : 3, ny = wide ? 2 : r.h > r.w * 1.2 ? 4 : 3, gap = Math.min(r.w, r.h) * 0.025, pad = gap * 2, s = Math.min((r.w - pad * 2 - gap * (nx - 1)) / nx, (r.h - pad * 2 - gap * (ny - 1)) / ny), ox = r.x + (r.w - nx * s - (nx - 1) * gap) / 2, oy = r.y + (r.h - ny * s - (ny - 1) * gap) / 2, colors = ["red", "paper", "teal", "ochre", "blue", "leaf", "paper", "plum", "orange", "green", "berry", "paper"];
    for (let i = 0; i < nx * ny; i++) {
      const c = colors[i % 12], x = ox + (i % nx) * (s + gap) + s / 2, y = oy + Math.floor(i / nx) * (s + gap) + s / 2, on = c === "paper" ? "ink" : "#fff"; ctx.save(); ctx.translate(x, y); ctx.scale(s / 100, s / 100); shape(ctx, block(100, 100, 9, i + 3, 0.7, 5), c === "paper" ? "#eef1f3" : c);
      if (i % 6 === 0) carriage(ctx, { x: 0, y: 0, a: -0.5 }, on === "#fff" ? "#ffffff" : "red", i + 4, { k: 1.9, cab: 1, full: Array(8).fill(true) }); else if (i % 6 === 1) { shape(ctx, move(block(46, 46, 22, 4, 0.7, 4), 0, 0), c === "paper" ? "orange" : on); } else if (i % 6 === 2) pen(ctx, [[-50, 24], [-14, 18], [8, -20], [50, -26]], 11, on, i, { radius: 24 }); else if (i % 6 === 3) { ctx.fillStyle = INK.ink; ctx.beginPath(); [[-20, -8], [-4, 12], [10, -16], [22, 8], [-10, -26], [4, 30]].forEach(([a, b], k) => dot(ctx, a, b, 6.4, k + i)); ctx.fill(); } else if (i % 6 === 4) pen(ctx, circle(0, 0, 24), 11, on, i, { radius: 14 }); else shape(ctx, [[-50, 50], [-50, 12], [-22, -4], [6, 8], [50, -22], [50, 50]], c === "paper" ? "leaf" : on, 0.9); ctx.restore();
    }
  },
};
function night(kit, r) { // the hills run the whole width, so the dark has no seam
  const { ctx, W } = kit, k = Math.max(r.w / 520, r.h / 420), track = route([[-900, 372], [-300, 336], [80, 300], [240, 210], [420, 226], [900, 120]], { radius: 100, seed: 8 }), next = random(5);
  ctx.save(); ctx.beginPath(); ctx.rect(0, r.y, W, r.h); ctx.clip(); ctx.translate(r.x + r.w / 2, r.y + r.h / 2); ctx.scale(k, k); ctx.translate(-270, -205);
  ctx.fillStyle = "#c7d6ea"; ctx.beginPath(); for (let i = 0; i < 26; i++) { const x = 20 + next() * 500, y = 10 + next() * 150; if (Math.hypot(x - 400, y - (flat(r) ? 142 : 70)) > 60) dot(ctx, x, y, 1 + next() * 1.4, i + 2); } ctx.fill(); shape(ctx, move(block(68, 68, 33, 6, 0.8, 5), 400, flat(r) ? 142 : 70), "#f3f6fa");
  for (const [base, high, c, s] of [[215, 60, "#1d3659", 4], [285, 46, "#16304f", 9]]) { const n = noise(s), p = [[-900, 900]]; for (let x = -900; x <= 900; x += 9) p.push([x, base - high * (0.5 + 0.5 * n(x / 90))]); p.push([900, 900]); shape(ctx, p, c); }
  for (const ink of strokes(track, 8, 5)) shape(ctx, ink.poly, "#7fa8d8", 0.95); const s = track.near(250, 210), all = cars(track, s); shape(ctx, stroke(track, s - TRAIN / 2 - 7, s + TRAIN / 2 + 8, CAR.wide + 9, 5, 0.5), "#16304f");
  couplings(ctx, all); all.forEach((car, i) => carriage(ctx, car, "#fff6dc", i * 17 + 5, { cab: i === 3 ? 1 : 0, full: Array.from({ length: 8 }, (_, q) => (q * 5 + i) % 4 > 0) })); ctx.restore();
}
function panel(kit, r, color, art) { // a white sheet over the color, with the drawing cut to its edge
  const { ctx, W, H } = kit, m = Math.min(W, H) * 0.055, box = { x: r.x + m * 0.6, y: r.y + m * 0.6, w: r.w - m * 1.6, h: r.h - m * 1.6 }, unit = Math.min(W, H) / 640, sheet = move(block(box.w, box.h, 24 * unit, 12, 1.1 * unit, 7 * unit), box.x + box.w / 2, box.y + box.h / 2);
  shape(ctx, sheet, "#fff"); const own = kit.make(W, H), o = own.getContext("2d"); o.fillStyle = "#fff"; o.fillRect(0, 0, W, H); art({ ...kit, ctx: o }, box, {}); ctx.save(); trace(ctx, sheet); ctx.clip(); ctx.drawImage(own, 0, 0); ctx.restore();
}

export function drawPoster(make, id, kind, W, H, { words = true, art = true } = {}) {
  const poster = POSTERS.find((p) => p.id === id), canvas = make(W, H), ctx = canvas.getContext("2d"), kit = { ctx, make, W, H }, p = plan(kind, W, H), boxes = [], dark = Boolean(poster.color), ink = dark ? "#ffffff" : PAL.ink;
  ctx.fillStyle = poster.color ?? "#ffffff"; ctx.fillRect(0, 0, W, H);
  if (art) {
    if (poster.look === "bleed") ART[poster.art](kit, p.art, { fade: poster.art === "blocks" ? null : p.fade });
    if (poster.look === "panel") panel(kit, p.art, poster.color, ART[poster.art]);
    if (poster.look === "night") night(kit, p.art);
    if (poster.look === "window") { const m = Math.min(W, H) * 0.05, r = p.art, l = kind === "landscape"; drawWindow(ctx, { x: r.x + m * (l ? 1.1 : 0.8), y: r.y + m * (l ? 1.4 : 0.2), w: r.w - m * (l ? 2.4 : 1.6), h: r.h - m * (l ? 2.8 : 1.4) }, 2140, 30); }
    if (poster.look === "big") { const l = kind === "landscape", w = tiny("big", [line("bg", "red", [[-900, 60], [200, 50], [500, 66], [1600, 48]])]), t = w.lines[0], r = l ? { x: W * 0.5, y: H * 0.56, w: W * 0.5, h: H * 0.44 } : p.art; put(kit, w, { trains: [parked(t, t.path.near(360, 60))], people: crowd(300, 100, 240, 26, 12, 4) }, { x: 330, y: 66, z: r.w / 420 }, r, { fade: l ? ["left", W * 0.1] : null }); }
  }
  if (words) {
    const l = kind === "landscape", big = poster.look === "big" && l, box = big ? { ...p.text, w: W - p.m * 2, h: H * 0.42 } : p.text, title = fit(ctx, poster.words, box, big ? H * 0.19 : p.max, TITLE);
    const end = write(ctx, title, box.x, box.y, ink, TITLE, boxes, "title"), sub = fit(ctx, poster.sub ?? ABOUT, { w: big ? W * 0.42 : l ? p.text.w * 0.92 : p.text.w, h: H }, p.sub, READ, 1.38); write(ctx, sub, box.x, end + p.sub * 1.05, ink, READ, boxes, "small"); brand(ctx, p.brand, ink, boxes);
  }
  return { canvas, boxes, art: p.art, back: poster.color ?? "#ffffff" };
}

// One long drawing for each carousel and shape. A slide is a window on it, so a line leaves one slide and enters
// the next at the same place, and a train can stand across the join.
function strip(id, w, h) {
  const S = w > h ? (600 * w) / h : 600, V = (S * h) / w, low = V * (w > h ? 0.74 : w === h ? 0.72 : 0.62), key = `${id}${Math.round(S)}x${Math.round(V)}`, k = 2.3, wide = 17;
  if (id === "ride") {
    const main = line("ride", "red", [[-300, low + 30], [S * 0.5, low - 26], [S * 1.02, low + 40], [S * 1.6, low - 10], [S * 2.2, low + 16], [S * 2.8, low + 4], [S * 3.5, low + 30], [S * 4.1, low - 20], [S * 4.6, low + 14]], { radius: 120, wide, k }), own = tiny(key + "path", [main]).lines[0], s = own.path.near(S * 2, low), half = parked(own, s).long / 2 + 10 * k;
    const world = tiny(key, [line("cross", "teal", [[S * 0.5, V + 300], [S * 0.66, low + 90], [S * 0.8, low - 36], [S * 0.92, low - 74]], { radius: 80, wide: 13 })], [{ poly: shore(S * 1.96, low + V * 0.17, S * 0.26, V * 0.075, 14) }, field([[S * 0.08, low + 74], [S * 0.44, low + 52], [S * 0.46, low + V * 0.21], [S * 0.12, low + V * 0.23]], "leaf", 7), field([[S * 4.1, low + 74], [S * 4.9, low + 62], [S * 4.94, low + V * 0.2], [S * 4.14, low + V * 0.22]], "ochre", 8)]), tall = Math.min(V * 0.4, S * 0.62);
    return { S, V, world, sim: { trains: [parked(own, s, 1, 6)], people: [...crowd(S * 0.27, low + 62, S * 0.3, 34, 12, 5), ...crowd(S * 4.5, low + 74, S * 0.36, 26, 10, 6)] }, box: { w: Math.min(S * 0.84, tall * 1.5), h: tall, x: S * 3.5 - Math.min(S * 0.84, tall * 1.5) / 2, y: low - tall * 0.5 },
      under(ctx) { for (const q of strokes(own.path, wide, 9)) { if (q.start < s - half) shape(ctx, stroke(own.path, q.start, Math.min(q.end, s - half), wide, q.seed), "red", 0.93); } for (let d = s + half + 20; d < own.path.length - 40; d += 46) shape(ctx, stroke(own.path, d, d + 17, 7, Math.round(d)), "red", 0.55); },
      after(ctx) { ctx.globalCompositeOperation = "source-over"; for (const x of [2.44, 2.62, 2.8]) pen(ctx, [[S * x, low + 34], [S * x + 1, low + 66]], 8, "ink", Math.round(x * 50)); house(ctx, S * 4.83, low - 34, 1.25, "ochre", "red"); ringed(ctx, S * 4.6, low + 14, 23, 11, "ink", 5); } };
  }
  const world = tiny(key, [line("side", "blue", [[-300, low + 20], [S * 0.6, low - 8], [S * 1.4, low + 34], [S * 2.5, low - 14], [S * 3.4, low + 20], [S * 4.2, low - 8], [S * 5.4, low + 20]], { radius: 140, wide, k })],
    [{ poly: shore(S, low - 84, 74, 70, 5), color: "orange", look: { alpha: 0.78 } }, field([[-300, low + 80], [S * 0.6, low + 58], [S * 1.4, low + 100], [S * 2.5, low + 52], [S * 2.84, low + 74], [S * 2.89, V + 400], [-300, V + 400]], "leaf", 6), { poly: [[S * 3.1, V + 300], [S * 3.17, low + 86], [S * 3.5, low + 84], [S * 4.0, low + 60], [S * 4.5, low + 66], [S * 5.4, low + 84], [S * 5.4, V + 300]] }]), l = world.lines[0];
  return { S, V, world, sim: { trains: [parked(l, l.path.near(S * 0.42, low), 1, 3), parked(l, l.path.near(S * 2.5, low), 1, 7), parked(l, l.path.near(S * 4, low), 1, 9)], people: crowd(S * 4.68, low - 40, S * 0.3, 22, 9, 6) }, box: null };
}
export function drawSlide(make, id, kind, index, W, H, { words = true, art = true } = {}) {
  const set = CAROUSELS.find((c) => c.id === id), canvas = make(W, H), ctx = canvas.getContext("2d"), kit = { ctx, make, W, H }, boxes = [], m = Math.min(W, H) * 0.08, tall = kind === "portrait"; ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, W, H);
  if (art) {
    const { S, V, world, sim, box, under, after } = strip(id, W, H), z = W / S, cam = { x: S * (index + 0.5), y: V / 2, z };
    put(kit, world, sim, cam, { x: 0, y: 0, w: W, h: H }, { under, after }); if (box) { ctx.save(); ctx.setTransform(1, 0, 0, 1, (S * -index) * z, 0); drawWindow(ctx, { x: box.x * z, y: box.y * z, w: box.w * z, h: box.h * z }, 2140, 30); ctx.restore(); }
  }
  if (words) {
    // One size for all five, so nothing jumps from slide to slide.
    const top = tall ? H * 0.142 : m, bh = Math.min(W, H) * 0.08, y = top + bh * 1.75, area = { x: m, y, w: W > H ? W * 0.62 : W - m * 2, h: tall ? H * 0.17 : H * 0.27 }, size = Math.min(...set.slides.map((t) => fit(ctx, t, area, W > H ? H * 0.13 : W * 0.12, TITLE).size));
    write(ctx, fit(ctx, set.slides[index], area, size, TITLE), m, y, PAL.ink, TITLE, boxes, "title"); brand(ctx, { x: m, y: top, h: bh }, PAL.ink, boxes);
  }
  return { canvas, boxes, back: "#ffffff" };
}

