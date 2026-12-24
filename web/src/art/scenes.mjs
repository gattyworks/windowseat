// Small worlds for the other pages, built from the same parts as the big one.
import { INK, route, stroke, strokes, trace, dot } from "./ink.mjs";
import { build, at, shore, field } from "./world.mjs";

const line = (id, color, points, stops, more = {}) => ({ id, name: id, color, points, stops, ...more });
const pen = (ctx, points, width, color, alpha = 0.9, seed = 3, radius = 30) => { const p = route(points, { radius, seed, wobble: 0.8, step: 4 }); ctx.fillStyle = INK[color]; ctx.globalAlpha = alpha; trace(ctx, stroke(p, 0, p.length, width, seed)); ctx.fill(); ctx.globalAlpha = 1; };
const dashes = (ctx, points, width, color, alpha, seed = 5, gap = 20) => { const p = route(points, { radius: 200, seed, wobble: 1, step: 4 }); ctx.fillStyle = INK[color]; ctx.globalAlpha = alpha; for (let s = 4; s < p.length - 8; s += gap) { trace(ctx, stroke(p, s, s + gap * 0.42, width, Math.round(s) + seed)); ctx.fill(); } ctx.globalAlpha = 1; };
const ring = (x, y, r, from, to) => Array.from({ length: 13 }, (_, i) => { const a = from + ((to - from) * i) / 12; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; });

// The name, written as one railway. The dot on the i is a passenger.
// Corners are [x, y, radius]. The base of the letters is 100, their top is 0.
export const LETTERS = {
  // Each letter is its own pen line, except the i, which runs on into the n.
  w: [[0, 0], [30, 100, 18], [58, 10, 12], [86, 100, 18], [116, 0]],
  i: [[150, 0], [150, 100]],
  n: [[188, 0], [188, 100]],
  n2: [[188, 46], [188, 0, 44], [256, 0, 44], [256, 100]],
  d: [[362, -62], [362, 100]],
  d2: [[362, 50], [362, 0, 44], [294, 0, 44], [294, 100, 44], [362, 100, 44], [362, 50]],
  o: [[430, 0], [398, 0, 44], [398, 100, 44], [470, 100, 44], [470, 0, 44], [428, 0]],
  w2: [[502, 0], [532, 100, 18], [560, 10, 12], [588, 100, 18], [618, 0]],
  s: [[704, 12], [690, -2, 14], [648, -2, 26], [648, 50, 26], [708, 50, 26], [708, 102, 26], [660, 102, 14], [644, 88]],
  e: [[742, 50], [812, 50, 4], [812, 0, 40], [740, 0, 44], [740, 100, 44], [796, 100, 24], [812, 84]],
  a: [[910, 0], [910, 100]],
  a2: [[910, 50], [910, 0, 44], [842, 0, 44], [842, 100, 44], [910, 100, 44], [910, 50]],
  t: [[958, -44], [958, 100, 34], [1000, 100]],
  t2: [[934, 0], [996, 0]],
};
export function wordmark(gap, width = 15, seed = 60) {
  const inks = Object.values(LETTERS).flatMap((points, i) => { const p = route(points, { radius: 30, step: 2, wobble: 1.1, seed: seed + i * 7 }); return strokes(p, width, seed + i * 13, gap).map((k) => k.poly); });
  return { inks, head: [150, -36], box: [-14, -80, 1026, 194] };
}
export function drawWordmark(ctx, color = "ink") {
  const { inks, head } = wordmark();
  ctx.globalCompositeOperation = "multiply"; ctx.globalAlpha = 0.93; ctx.fillStyle = INK[color];
  for (const poly of inks) { trace(ctx, poly); ctx.fill(); }
  ctx.globalAlpha = 1; ctx.fillStyle = INK.ink; ctx.beginPath(); dot(ctx, head[0], head[1], 11, 4); ctx.fill();
}

// size is the drawing's own size. before draws under the lines, after draws over everything.
export const SCENES = {
  seat: {
    size: [1200, 480], alt: "A red train runs under a large orange sun. One side of the line is in light and the other in shade.",
    lines: [line("s1", "red", [[-60, 350], [240, 330], [470, 230], [760, 250], [960, 330], [1260, 300]], [at("a", "", 330, 300, -1), at("b", "", 850, 290, 1)], { off: true })],
    water: [{ poly: shore(900, 118, 86, 82, 5), color: "orange", look: { alpha: 0.62, rim: 0.3 } }, field([[-20, 392], [250, 372], [482, 272], [752, 292], [950, 372], [1230, 342], [1230, 500], [-20, 500]], "blue", 4)],
    after: (ctx) => { for (let i = 0; i < 9; i++) { const a = 1.0 + i * 0.27; dashes(ctx, [[900 + Math.cos(a) * 112, 118 + Math.sin(a) * 108], [900 + Math.cos(a) * (158 + (i % 2) * 24), 118 + Math.sin(a) * (150 + (i % 2) * 24)]], 4, "orange", 0.8, i + 2, 60); } },
  },
  count: {
    size: [1200, 480], alt: "A blue train passes a row of evenly spaced black posts.",
    lines: [line("c1", "blue", [[-60, 262], [330, 250], [800, 270], [1260, 252]], [at("a", "", 210, 254, 1), at("b", "", 960, 264, 1)], { off: true })],
    water: [field([[-20, 330], [420, 318], [820, 336], [1230, 320], [1230, 500], [-20, 500]], "leaf", 3)],
    after: (ctx) => {
      for (let i = -1; i < 7; i++) {
        const x = 110 + i * 170;
        for (const d of [0, 22]) pen(ctx, [[x, 74 + d], [x + 42, 90 + d], [x + 85, 96 + d], [x + 128, 90 + d], [x + 170, 74 + d]], 2.2, "ink", 0.8, i + d + 9, 60);
        pen(ctx, [[x, 60], [x + 2, 222]], 9, "ink", 0.95, i + 5);
      }
    },
  },
  signal: {
    size: [1200, 480], alt: "Three black dots high above a green train send dashed arcs down to it. Part of the line runs under a hill.",
    lines: [line("g1", "green", [[-60, 360], [320, 350], [620, 300], [900, 330], [1260, 350]], [at("a", "", 470, 325, 1), at("b", "", 760, 314, 1)], { off: true })],
    water: [{ poly: shore(1046, 330, 120, 84, 8), color: "slate", look: { alpha: 0.42, rim: 0.4 } }],
    after: (ctx, frame) => {
      [[240, 80, "blue"], [610, 50, "plum"], [930, 96, "berry"]].forEach(([x, y, c], i) => {
        for (let k = 0; k < 3; k++) { const mid = Math.atan2(310 - y, 600 - x), r = 44 + ((k * 46 + frame * 0.9 + i * 13) % 138); dashes(ctx, ring(x, y, r, mid - 0.55, mid + 0.55), 4.4, c, 0.75 * (1 - Math.abs(r - 110) / 110), k + 3, 17); }
        ctx.fillStyle = INK.ink; ctx.beginPath(); dot(ctx, x, y, 9, i + 2); ctx.fill();
      });
    },
  },
  pens: {
    size: [1200, 480], alt: "Eight marker lines in different colors cross two upright lines. A plum train runs along one of them.",
    lines: [...["red", "orange", "ochre", "leaf", "green", "teal", "blue"].map((c, i) => line("p" + i, c, [[90 + (i % 3) * 26, 52 + i * 54], [420, 46 + i * 54], [800, 58 + i * 54], [1110 - (i % 2) * 40, 50 + i * 54]], [], { wide: 7 + (i % 4) * 2.4 })), line("p8", "plum", [[560, 20], [548, 200], [690, 330], [680, 470]], [at("a", "", 560, 90, 1), at("b", "", 684, 400, 1)])],
    water: [],
  },
  // The strip that runs across the top of the quieter pages.
  strip: {
    size: [1400, 150], cover: true, alt: "",
    lines: [line("t1", "blue", [[-900, 70], [-300, 84], [120, 66], [520, 92], [900, 62], [1300, 84], [2300, 70]], [at("a", "", 90, 70, 1), at("b", "", 1120, 74, 1)], { off: true })], water: [],
  },
  // The wishlist platform. It has its own train, moved by the form.
  platform: {
    size: [1400, 230], cover: true, alt: "",
    lines: [line("w1", "blue", [[-1200, 90], [-300, 104], [200, 86], [700, 100], [1200, 84], [2700, 96]], [at("stand", "", 760, 98, 1), at("gone", "", 2600, 96, 1)], { off: true, quiet: true })],
    water: [field([[-1200, 150], [300, 138], [900, 152], [2700, 140], [2700, 300], [-1200, 300]], "ochre", 6)],
  },
};
for (const name in SCENES) SCENES[name].name = name;
const made = {};
export const worldOf = (scene) => (made[scene.name] ??= build(scene.lines, scene.water));
