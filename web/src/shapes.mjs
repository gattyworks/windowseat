// Still shapes for pages, made at build time with the same pen as the moving art.
import { PAL, DEEP, block, nose, screen, noise, route, stroke, strokes, toSvg, seat, random, CAR } from "./art/ink.mjs";
import { shore } from "./art/world.mjs";
import { wordmark as letters } from "./art/scenes.mjs";

const svg = (box, body, more = "") => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.join(" ")}"${more}>${body}</svg>`;
const path = (poly, fill, more = "") => `<path fill="${fill}"${more} d="${toSvg(poly)}"/>`;
const press = (x, y, r, seed) => { const next = random(seed); return Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * 6.283, k = r * (0.88 + next() * 0.24); return [x + Math.cos(a) * k, y + Math.sin(a) * k]; }); };
const move = (poly, x, y) => poly.map(([a, b]) => [a + x, b + y]);

export function wordmark(gap = 6, color = PAL.ink) {
  const { inks, head, box } = letters(gap);
  return svg(box, inks.map((poly) => path(poly, color, ' fill-opacity=".92"')).join("") + path(press(head[0], head[1], 11, 4), color), ' width="1026" height="194"');
}
export const mark = () => svg([0, 0, 64, 64], path(move(block(60, 60, 15, 8, 0.5, 4), 32, 32), DEEP.red) + path(move(block(40, 40, 9, 9, 0.4, 4), 32, 32), PAL.paper) +
  path([[12, 40], [22, 34], [36, 37], [52, 31], [52, 45], [45, 52], [19, 52], [12, 45]], PAL.leaf, ' fill-opacity=".75"') + path(press(26, 46, 9, 3), PAL.ink), ' width="64" height="64"');
// The same window for very small places, such as a browser tab. It keeps the frame, the head and the green hills.
// Two things change: the hills become one calm slope, and the head moves off the frame, so that at 16 pixels
// there is a whole pixel of green on every side of it. The edges land on whole pixels too.
export const markSmall = () => {
  const wavy = (w, h, c, seed) => move(block(w, h, c, seed, 0.42, 3.4), 32, 32), hill = Array.from({ length: 15 }, (_, i) => { const x = 11 + i * 3; return [x, 30.4 - 6.4 * (0.5 - 0.5 * Math.cos((Math.PI * (x - 11)) / 42)) + Math.sin(i * 1.9) * 0.3]; });
  return svg([0, 0, 64, 64], path(wavy(44, 44, 9, 9), PAL.paper) + path([...hill, [54, 45], [54, 54], [10, 54], [10, 45]], PAL.leaf, ' fill-opacity=".75"') + path(press(24, 40, 8.5, 3), PAL.ink) + `<path fill="${DEEP.red}" fill-rule="evenodd" d="${toSvg(wavy(63, 63, 16, 8))}${toSvg(wavy(40.4, 40.4, 8.5, 9))}"/>`, ' width="64" height="64"');
};
export function carriage(color, { gap = 3, seed = 4, cab = 1, upright = false } = {}) {
  const w = CAR.long + 6, h = CAR.wide + 3, dots = Array.from({ length: 8 }, (_, i) => seat(i)).filter((_, i) => i !== 5);
  const body = path(cab ? nose(seed) : block(CAR.long, CAR.wide, 3.6, seed, 0.42, gap), DEEP[color]) + (cab ? path(screen(seed), PAL.paper) : "") + dots.map(([x, y], i) => path(press(x, y, 1.95, i + 2), PAL.ink)).join("");
  return upright ? body : svg([-w / 2, -h / 2, w, h], body, ' aria-hidden="true"');
}
// Two carriages standing on end, for the line of headings beside a note.
export const railTrain = (color = "red") => svg([-11, -40, 22, 80], `<g transform="translate(0 -19.5) rotate(90)">${carriage(color, { cab: 0, upright: true, seed: 6 })}</g><g transform="translate(0 20.5) rotate(90)">${carriage(color, { upright: true, seed: 9 })}</g>`, ' aria-hidden="true"');
const line = (color, width, points, box, seed, more) => { const p = route(points, { radius: 40, wobble: 1.2, seed }); return svg(box, strokes(p, width, seed, 2.6).map((k) => path(k.poly, color, ' fill-opacity=".92"')).join(""), more); };
export const rule = () => line(PAL.ink, 2.4, [[4, 6], [320, 5], [700, 7], [1196, 6]], [0, 0, 1200, 12], 5, ' preserveAspectRatio="none"');
export const track = () => line("#000", 9, [[7, 4], [7, 596]], [0, 0, 14, 600], 11, ' preserveAspectRatio="none"');
export const dab = (color, seed) => { const pale = parseInt(color.slice(1, 3), 16) > 225; const p = route([[8, 24], [90, 21], [180, 27], [292, 23]], { wobble: 1.4, seed }); return svg([0, 0, 300, 48], (pale ? path(stroke(p, 0, p.length, 38, seed, 1, 4), PAL.ink) : "") + path(stroke(p, 0, p.length, 34, seed, 1, 4), color), ' preserveAspectRatio="none" aria-hidden="true"'); };
export const bar = (width) => { const p = route([[8, 8], [8 + width, 8]], { wobble: 0.4, seed: 3 }); return svg([0, 0, width + 16, 16], path(stroke(p, 0, p.length, 11, width, 1, 3), PAL.blue), ` width="${width + 16}" height="16" aria-hidden="true"`); };

// A stop on a line, open or shut, and one dash of a siding.
const loop = (x, y, r, seed) => route(Array.from({ length: 11 }, (_, i) => [x + Math.cos(i * 0.66) * r, y + Math.sin(i * 0.66) * r]), { radius: r * 0.6, step: 1, wobble: 0.25, seed });
const ringed = (color, dot) => { const p = loop(14, 14, 9.6, 5); return svg([0, 0, 28, 28], path(press(14, 14, 10.5, 6), "#fff") + path(stroke(p, 0, p.length, 4, 6, 1, 1.4), color) + (dot ? path(press(14, 14, 3.4, 8), color) : "")); };
export const stopRing = () => ringed(PAL.ink, false);
export const stopShut = () => svg([0, 0, 28, 28], path(press(14, 14, 11.5, 6), "#fff") + [[[7, 7], [21, 21]], [[21, 7], [7, 21]]].map((pts, i) => { const p = route(pts, { radius: 1, wobble: 0.3, step: 1, seed: i }); return path(stroke(p, 0, p.length, 4.4, i + 2, 1, 1.4), PAL.slate); }).join(""));
export const siding = () => svg([0, 0, 9, 26], path(move(block(7.4, 14, 3, 4, 0.5, 2), 4.5, 10), "#000"));
export const dash = () => { const p = route([[8, 10], [60, 8], [112, 12]], { wobble: 1, seed: 6 }); return svg([0, 0, 120, 20], path(stroke(p, 0, p.length, 12, 6, 1, 2.4), "#000"), ' preserveAspectRatio="none"'); };
// One soft box for every control and slip. The fill is the exact path that the pen follows, so the two can't
// drift apart. The pen presses harder in some places and each side bows a little, but it is slow and calm:
// long waves and no jitter. border-image cuts it into nine pieces so that it fits any size, and the pen is
// lifted inside a corner, because corners are never stretched.
export function outline({ fill = "#fff", ink = PAL.ink, width = 6.4, corner = 34, seed = 12, bow = 1.6 } = {}) {
  const n = noise(seed), p = noise(seed + 40), e = 7, f = 200 - e, c = corner, pts = [];
  const side = (ax, ay, bx, by, k) => { for (let i = 0; i <= 12; i++) { const t = i / 12, off = bow * n(k * 9 + t * 2.2) * Math.sin(Math.PI * t), l = Math.hypot(bx - ax, by - ay); pts.push([ax + (bx - ax) * t + ((by - ay) / l) * off, ay + (by - ay) * t - ((bx - ax) / l) * off]); } };
  const turn = (cx, cy, from, k) => { const r = c * (1 + 0.07 * n(k * 5 + 60)); for (let i = 1; i < 9; i++) { const a = from + (i / 9) * (Math.PI / 2), s = Math.sign(Math.cos(from + Math.PI / 4)), q = Math.sign(Math.sin(from + Math.PI / 4)); pts.push([cx + s * (c - r) + Math.cos(a) * r, cy + q * (c - r) + Math.sin(a) * r]); } };
  side(e + c, e, f - c, e, 1); turn(f - c, e + c, -Math.PI / 2, 1); side(f, e + c, f, f - c, 2); turn(f - c, f - c, 0, 2);
  side(f - c, f, e + c, f, 3); turn(e + c, f - c, Math.PI / 2, 3); side(e, f - c, e, e + c, 4); turn(e + c, e + c, Math.PI, 4);
  const m = pts.length, half = (i) => (width / 2) * (1 + 0.24 * p((i / m) * 9)), edge = (way) => pts.map(([x, y], i) => { const [ax, ay] = pts[(i + m - 1) % m], [bx, by] = pts[(i + 1) % m], l = Math.hypot(bx - ax, by - ay) || 1, h = half(i) * way; return [x + ((by - ay) / l) * h, y - ((bx - ax) / l) * h]; });
  return svg([0, 0, 200, 200], path(pts, fill) + `<path fill="${ink}" fill-rule="evenodd" d="${toSvg(edge(1))}${toSvg(edge(-1))}"/>`, ' width="200" height="200"');
}
export const frame = () => outline({ width: 5.2, corner: 26 });
// Main, quiet and small controls, each at rest and under the pointer, and one that can't be used now.
export const CONTROLS = {
  main: { fill: "#1f558f", ink: "#143f6e", seed: 21 }, "main-on": { fill: "#143f6e", ink: "#0c2b4e", seed: 21 },
  quiet: { fill: "#ffffff", ink: "#1f558f", seed: 34 }, "quiet-on": { fill: "#e6eef6", ink: "#143f6e", seed: 34 },
  tool: { fill: "#ffffff", ink: PAL.ink, seed: 47 }, "tool-on": { fill: "#e6eef6", ink: "#143f6e", seed: 47 },
  off: { fill: "#eef1f3", ink: "#8a8f97", seed: 34, width: 4.6 },
};
export const buffer = () => { const v = (pts, w, seed) => { const p = route(pts, { radius: 2, wobble: 0.5, step: 2, seed }); return path(stroke(p, 0, p.length, w, seed, 1, 2), PAL.ink); }; return svg([0, 0, 58, 40], v([[6, 8], [52, 7]], 8, 3) + v([[17, 10], [17, 30]], 6, 4) + v([[41, 10], [41, 30]], 6, 5), ' class="buffer" aria-hidden="true"'); };
// A question mark drawn as a railway line. The point is a passenger who is still waiting.
export const ask = () => { const p = route([[24, 74], [22, 22, 46], [140, 14, 56], [150, 104, 50], [82, 116, 34], [84, 176]], { radius: 44, seed: 4 }); return svg([0, 0, 176, 236], strokes(p, 17, 5, 2.6).map((k) => path(k.poly, PAL.orange, ' fill-opacity=".93"')).join("") + path(press(85, 212, 11, 3), PAL.ink), ' class="ask" aria-hidden="true"'); };

// Small signs. A tick, a cross and the two pause shapes are pen strokes too.
const sign = (color, name, ...lines) => svg([0, 0, 24, 24], lines.map((points, i) => { const p = route(points, { radius: 1, wobble: 0.3, step: 1, seed: i + 3 }); return path(stroke(p, 0, p.length, 3.6, i + 5, 1, 1.4), color); }).join(""), ` class="${name}" aria-hidden="true"`);
export const tick = sign(PAL.green, "sign", [[4, 13], [9.5, 19]], [[9.5, 19], [20, 5]]);
export const cross = sign(PAL.slate, "sign", [[5, 5], [19, 19]], [[19, 5], [5, 19]]);
export const plus = sign("currentColor", "sign", [[4, 12], [20, 12]], [[12, 4], [12, 20]]);
export const minus = sign("currentColor", "sign", [[4, 12], [20, 12]]);
export const again = (() => { const p = route([[17.5, 6], [12, 3.6, 5], [4, 6, 6], [4, 18, 7], [12, 20.6, 6], [20, 18, 7], [20.4, 11]], { radius: 6, wobble: 0.3, step: 1, seed: 3 }), q = route([[12.5, 9.4], [18.4, 7], [18, 1]], { radius: 0.5, wobble: 0.2, step: 1, seed: 5 }); return svg([0, 0, 24, 24], [p, q].map((r, i) => path(stroke(r, 0, r.length, 3.2, i + 4, 1, 1.4), "currentColor")).join(""), ' class="sign" aria-hidden="true"'); })();
export const pause = sign("currentColor", "pause", [[7.5, 4], [7.5, 20]], [[16.5, 4], [16.5, 20]]);
export const play = svg([0, 0, 24, 24], '<path fill="currentColor" d="M6.2 3.4 13 7.6l7.2 4.2-6.8 4.4-7 4.3.3-8.6z"/>', ' class="play" aria-hidden="true"');

export function parts() {
  const cross = route([[12, 78], [70, 60], [150, 40], [208, 34]], { seed: 6 }), other = route([[60, 8], [96, 60], [120, 112]], { seed: 8 });
  const box = [0, 0, 220, 120], ink = (p, w, color, seed) => strokes(p, w, seed, 2.2).map((k) => path(k.poly, color, ' fill-opacity=".92" style="mix-blend-mode:multiply"')).join("").replaceAll(' style="mix-blend-mode:multiply"', "");
  const single = route([[14, 74], [80, 70], [130, 44], [206, 46]], { seed: 3 }), crowd = [[60, 44], [82, 60], [104, 40], [120, 70], [144, 52], [98, 82], [160, 78]];
  return [
    ["Line", svg(box, ink(single, 13, PAL.red, 3))], ["Crossing", svg(box, ink(cross, 13, PAL.teal, 5) + ink(other, 13, PAL.orange, 9))],
    ["Carriage", svg([-26, -14.2, 52, 28.4], path(nose(4), DEEP.green) + path(screen(4), PAL.paper))],
    ["Passenger", svg(box, crowd.map(([x, y], i) => path(press(x, y, 6.4, i + 3), PAL.ink)).join(""))],
    ["Water", svg(box, `<g fill-opacity=".56" stroke="${PAL.water}" stroke-opacity=".6" stroke-width="2.4">${path(shore(110, 60, 88, 44, 12), PAL.water)}</g>`)],
    ["Slip", svg(box, path(move(block(190, 92, 5, 5, 0.9, 4), 112, 64), PAL.ink) + path(move(block(183, 85, 3, 6, 0.8, 4), 112, 64), "#fff"))],
    ["Window", svg(box, path(move(block(170, 108, 20, 3, 0.8, 4), 110, 60), DEEP.red) + path(move(block(136, 76, 13, 4, 0.7, 4), 110, 60), PAL.paper) + path(press(72, 92, 13, 4), PAL.ink))],
  ];
}
