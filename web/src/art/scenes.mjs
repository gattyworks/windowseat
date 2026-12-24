// Small worlds for the other pages, built from the same parts as the big one.
import { INK, block, route, stroke, strokes, trace, dot } from "./ink.mjs";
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

// Each scene explains the page it is on. size is the part that must stay in view. The drawing
// covers its box, so a narrow screen sees less of the line and the same large cars.
// under goes below the lines, after goes over everything. first is how many ticks have already passed.
const slab = (x, y, w, h, seed, color = "slate", alpha = 0.13) => ({ poly: block(w, h, 5, seed, 1.1, 7).map(([a, b]) => [a + x, b + y]), color, look: { alpha, rim: 0.3, width: 1.6, pools: 0 } });
const print = (ctx, poly, color, alpha = 1) => { ctx.globalAlpha = alpha; ctx.fillStyle = INK[color]; trace(ctx, poly); ctx.fill(); ctx.globalAlpha = 1; };
const brick = (ctx, x, y, w, h, color, seed, alpha = 0.92, turn = 0) => print(ctx, block(w, h, Math.min(w, h) * 0.22, seed, 0.5, 2.4).map(([a, b]) => [x + a * Math.cos(turn) - b * Math.sin(turn), y + a * Math.sin(turn) + b * Math.cos(turn)]), color, alpha);
const outline = (ctx, x, y, w, h, corner, width, color, seed) => { // a box drawn with one pen line
  const c = corner, p = [[x - w / 2 + c, y - h / 2], [x + w / 2, y - h / 2, c], [x + w / 2, y + h / 2, c], [x - w / 2, y + h / 2, c], [x - w / 2, y - h / 2, c], [x - w / 2 + c * 1.5, y - h / 2 + 1]];
  pen(ctx, p, width, color, 0.93, seed, c);
};
const spots = (ctx, list, r, color = "ink") => { ctx.fillStyle = INK[color]; ctx.beginPath(); list.forEach(([x, y], i) => dot(ctx, x, y, r, i * 7 + 3)); ctx.fill(); };
const far = (id, x, y, side = 1) => ({ ...at(id, "", x, y, side), crowd: 8, dwell: 10 });

export const SCENES = {
  seat: {
    size: [620, 420], alt: "A red train curves under a large orange sun. The land on one side of the line is in shade.",
    lines: [line("s1", "red", [[-560, 320], [40, 284], [220, 206], [420, 226], [560, 290], [1300, 280]], [{ ...at("a", "", 290, 210, 1), crowd: 9 }, far("b", 1080, 285)], { off: true })],
    water: [{ poly: shore(470, 116, 56, 52, 5), color: "orange", look: { alpha: 0.72, rim: 0.4 } }, field([[-700, 352], [30, 322], [226, 248], [414, 268], [548, 332], [1400, 318], [1400, 640], [-700, 640]], "blue", 4)],
    after: (ctx) => { for (let i = 0; i < 9; i++) { const a = 1.0 + i * 0.27; pen(ctx, [[470 + Math.cos(a) * 73, 116 + Math.sin(a) * 69], [470 + Math.cos(a) * (91 + (i % 2) * 14), 116 + Math.sin(a) * (87 + (i % 2) * 14)]], 4, "orange", 0.9, i + 2); } },
  },
  count: {
    size: [620, 420], alt: "A blue train passes a row of evenly spaced black posts joined by wire.",
    lines: [line("c1", "blue", [[-700, 292], [60, 284], [420, 296], [1400, 280]], [far("a", -520, 290), far("b", 1180, 284)], { off: true, start: 0.42, top: 60 })],
    water: [field([[-700, 340], [120, 328], [420, 344], [1400, 330], [1400, 640], [-700, 640]], "leaf", 3)],
    after: (ctx) => {
      for (let i = -3; i < 7; i++) {
        const x = 34 + i * 138;
        for (const d of [0, 24]) pen(ctx, [[x, 66 + d], [x + 34, 82 + d], [x + 69, 88 + d], [x + 104, 82 + d], [x + 138, 66 + d]], 2, "ink", 0.85, i + d + 9, 60);
        pen(ctx, [[x, 50], [x + 2, 246]], 9, "ink", 0.95, i + 15);
      }
    },
  },
  signal: {
    size: [620, 420], alt: "Three black dots high above a green train send dashed arcs down to it. Part of the line runs under a hill.",
    lines: [line("g1", "green", [[-640, 330], [60, 318], [300, 276], [480, 296], [1300, 310]], [{ ...at("a", "", 270, 280, 1), crowd: 8 }, far("b", 1080, 306)], { off: true })],
    water: [{ poly: shore(560, 296, 96, 78, 8), color: "slate", look: { alpha: 0.4, rim: 0.5 } }],
    after: (ctx, frame) => {
      [[70, 92, "blue"], [310, 72, "plum"], [520, 100, "berry"]].forEach(([x, y, c], i) => {
        for (let k = 0; k < 3; k++) { const mid = Math.atan2(270 - y, 280 - x), r = 34 + ((k * 42 + frame * 0.9 + i * 13) % 126); dashes(ctx, ring(x, y, r, mid - 0.55, mid + 0.55), 4, c, 0.85 * (1 - Math.abs(r - 96) / 98), k + 3, 15); }
        spots(ctx, [[x, y]], 8);
      });
    },
  },
  pens: {
    size: [620, 420], alt: "Marker lines in different colors cross one upright plum line. A plum train runs down it.",
    lines: [...["red", "orange", "ochre", "leaf", "green", "teal", "blue"].map((c, i) => line("p" + i, c, [[-300 + (i % 3) * 26, 42 + i * 56], [180, 36 + i * 56], [420, 48 + i * 56], [900 - (i % 2) * 40, 40 + i * 56]], [], { wide: 6 + (i % 4) * 2.6 })), line("p8", "plum", [[250, -420], [262, 60], [300, 170], [380, 290], [372, 420], [380, 900]], [{ ...at("a", "", 266, 90, 1), crowd: 8 }, far("b", 380, 700)], { off: true })],
    water: [],
  },

  // Home, privacy: the train goes around and never leaves the phone.
  phone: {
    size: [300, 500], alt: "A hand drawn phone. A small plum train runs around a loop inside its screen.",
    lines: [line("ph", "plum", [[146, 420], [84, 414], [70, 340], [88, 250], [66, 160], [96, 96], [160, 90], [226, 104], [228, 190], [208, 270], [232, 350], [214, 416], [154, 422]], [{ ...at("in", "", 82, 262, -1), crowd: 6, wide: 60, deep: 30 }, { ...at("out", "", 214, 262, 1), crowd: 6, wide: 60, deep: 30 }], { k: 0.86, cars: 3, top: 62, radius: 52, wide: 7.6 })],
    water: [{ poly: shore(147, 256, 32, 74, 9) }],
    after: (ctx) => { outline(ctx, 150, 250, 256, 484, 46, 10, "ink", 5); pen(ctx, [[124, 34], [176, 34]], 5, "ink", 0.9, 9); },
  },
  // Terms: a paper ticket with one hole punched.
  ticket: {
    size: [420, 300], alt: "An orange train passes behind a drawn paper ticket with a hole punched in it.",
    lines: [line("t", "orange", [[-700, 214], [90, 206], [300, 226], [1100, 210]], [far("a", -500, 212), far("b", 900, 214)], { off: true, start: 0.44 })], water: [],
    after: (ctx) => { outline(ctx, 210, 92, 236, 112, 12, 6, "ink", 6); dashes(ctx, [[262, 42], [264, 142]], 4, "ink", 0.8, 4, 13); pen(ctx, [[118, 74], [226, 72]], 8, "orange", 0.9, 3); pen(ctx, [[118, 100], [196, 102]], 4, "ink", 0.6, 4); pen(ctx, [[118, 118], [176, 117]], 4, "ink", 0.6, 7); spots(ctx, [[296, 92]], 9); },
  },
  // Security: a gate across the line, and a train that waits for it.
  gate: {
    size: [420, 300], alt: "A red train waits at a stop. A striped gate is closed across the line in front of it.",
    lines: [line("gt", "red", [[-600, 176], [80, 168], [210, 172], [1000, 164]], [{ ...at("a", "", 116, 170, 1), crowd: 9 }, far("b", -420, 172)], { off: true })], water: [],
    after: (ctx) => { ctx.globalCompositeOperation = "source-over"; brick(ctx, 301, 168, 24, 206, "paper", 2, 1); for (let i = 0; i < 6; i++) brick(ctx, 301, 82 + i * 35, 15, 21, i % 2 ? "ink" : "red", i + 3, 1); for (const y of [58, 278]) brick(ctx, 301, y, 38, 13, "ink", y, 1); },
  },
  // Accessibility: the raised dots that mark a platform edge underfoot.
  paving: {
    size: [420, 300], alt: "A green train beside a platform. Rows of raised dots mark the platform edge.",
    lines: [line("pv", "green", [[-700, 86], [100, 80], [320, 88], [1100, 80]], [{ ...at("a", "", 200, 84, 1), crowd: 0 }, { ...far("b", -500, 86), crowd: 12 }], { off: true })],
    water: [{ ...slab(210, 206, 700, 178, 6, "ochre", 0.3) }],
    after: (ctx) => { const list = []; for (let y = 0; y < 3; y++) for (let x = 0; x < 34; x++) list.push([-160 + x * 21, 138 + y * 19]); spots(ctx, list, 4.6, "ochre"); spots(ctx, [[120, 232], [148, 240], [132, 258], [286, 226], [300, 250]], 5); },
  },
  // Leaving the list: one person gets off and walks away along a dashed path.
  off: {
    size: [420, 300], alt: "One passenger walks away from a blue train along a dashed path.",
    lines: [line("of", "blue", [[-700, 92], [90, 86], [300, 98], [1100, 88]], [{ ...at("a", "", 200, 92, 1), crowd: 0 }, { ...far("b", -500, 90), crowd: 9 }], { off: true, quiet: true })], water: [], stands: ["a", "a", "b"],
    after: (ctx, frame) => { const p = route([[212, 112], [214, 158], [268, 206], [256, 262], [330, 282]], { radius: 40, step: 3, seed: 4 }), s = (frame * 0.9) % (p.length + 60); for (let q = 10; q < p.length - 8; q += 16) { ctx.fillStyle = INK.blue; ctx.globalAlpha = q < s ? 0.85 : 0.3; trace(ctx, stroke(p, q, q + 7, 3, q)); ctx.fill(); } ctx.globalAlpha = 1; spots(ctx, [p.at(Math.min(s, p.length - 2))], 5.4); },
  },
  // A page that isn't there: the line stops at the buffers.
  buffer: {
    size: [420, 300], alt: "A plum line ends at a pair of buffers. Its train has stopped just before them.",
    lines: [line("bf", "plum", [[-700, 120], [60, 128], [170, 168], [300, 172]], [{ ...at("a", "", 214, 170, 1), crowd: 7 }, far("b", -480, 122)])], water: [],
    after: (ctx) => { pen(ctx, [[318, 128], [320, 216]], 13, "ink", 0.95, 3); brick(ctx, 334, 148, 24, 11, "ink", 4); brick(ctx, 335, 196, 24, 11, "ink", 5); dashes(ctx, [[356, 172], [520, 168]], 4, "plum", 0.4, 6, 18); },
  },

  // The wishlist: a train close up. People board while the form sends, and it leaves after the address is saved.
  leaving: {
    size: [250, 128], alt: "People wait beside a large blue train at a platform.",
    lines: [line("w1", "blue", [[-1200, 50], [-200, 56], [120, 48], [300, 54], [1500, 48]], [at("stand", "", 125, 50, 1), at("gone", "", 1300, 50, 1)], { off: true, quiet: true })], stands: ["stand", "stand", "gone"], waits: true,
    water: [slab(125, 104, 1400, 52, 6, "blue", 0.1)],
  },
  // The foot of every page: two tracks, one platform between them.
  station: {
    size: [430, 236], wide: true, alt: "",
    lines: [
      line("up", "teal", [[-1100, 52], [-200, 46], [220, 54], [640, 46], [1540, 54]], [far("uw", -760, 48), { ...at("u", "", 215, 53, 1), crowd: 9, wide: 190, deep: 54 }, far("ue", 1190, 50)], { off: true, top: 150, pull: 34, start: 0.35 }),
      line("down", "red", [[-1100, 188], [-200, 194], [240, 184], [640, 194], [1540, 186]], [far("dw", -760, 192), { ...at("d", "", 215, 185, -1), crowd: 9, wide: 190, deep: 54 }, far("de", 1190, 188)], { off: true, top: 150, pull: 34, start: 0.02 }),
    ],
    water: [slab(215, 119, 640, 74, 4)],
    under: (ctx) => {
      // The platform: two edge lines, a roof seen from above, benches, planters and steps down.
      for (const y of [85, 154]) pen(ctx, [[-96, y], [215, y + 1], [526, y - 1]], 2.6, "ink", 0.8, y);
      brick(ctx, 215, 120, 92, 26, "ochre", 3, 0.42); for (let i = -1; i < 2; i++) pen(ctx, [[215 + i * 26, 109], [215 + i * 26, 131]], 2, "ochre", 0.9, i + 7);
      for (const x of [88, 342]) { brick(ctx, x, 120, 30, 6, "plum", x); brick(ctx, x + (x < 200 ? -34 : 34), 120, 11, 11, "leaf", x + 3, 0.8); }
      for (const [x, d] of [[-58, 1], [488, -1]]) for (let i = 0; i < 5; i++) pen(ctx, [[x + i * 7 * d, 108], [x + i * 7 * d, 132]], 2.8, "slate", 0.85, i + 4);
    },
  },
};
for (const name in SCENES) SCENES[name].name = name;
const made = {};
export const worldOf = (scene) => (made[scene.name] ??= build(scene.lines, scene.water));
// Moves a small world on to a moment worth looking at: a train at the stop, people on their way.
export function settle(scene, sim) {
  const [w, h] = scene.size, wide = scene.wide ? 1.2 : 0.5;
  for (let i = 0; i < 160; i++) sim.step();
  if (!sim.trains.length) return;
  for (let i = 0; i < 900; i++) {
    const t = sim.trains[0], [x, y] = t.line.path.at(t.s);
    if (Math.abs(x - w / 2) < w * wide * 0.5 && Math.abs(y - h / 2) < h / 2 && (t.stops[t.next].dwell || (t.dwell > 30 && t.dwell < 46))) return;
    if (scene.name === "count" && Math.abs(x - w * 0.5) < 6) return;
    sim.step();
  }
}
// Where the camera stands so that the scene covers a box of w by h.
export const lens = (scene, w, h) => ({ x: scene.size[0] / 2, y: scene.size[1] / 2, z: scene.wide ? h / scene.size[1] : Math.max(w / scene.size[0], h / scene.size[1]), r: 0, fx: 0.5, fy: 0.5 });
