// Still shapes for pages, made at build time with the same pen as the moving art.
import { PAL, DEEP, block, route, stroke, strokes, toSvg, seat, random, CAR } from "./art/ink.mjs";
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
export function carriage(color, { gap = 3, seed = 4, cab = 1, upright = false } = {}) {
  const w = CAR.long + 3, h = CAR.wide + 3, dots = Array.from({ length: 8 }, (_, i) => seat(i)).filter((_, i) => i !== 5);
  const body = path(block(CAR.long, CAR.wide, 3.6, seed, 0.42, gap), DEEP[color]) + (cab ? path(move(block(2.1, 10.5, 0.6, 3, 0.25, 3), CAR.long / 2 - 4, 0), PAL.paper) : "") + dots.map(([x, y], i) => path(press(x - 1.2, y, 1.95, i + 2), PAL.ink)).join("");
  return upright ? body : svg([-w / 2, -h / 2, w, h], body, ' aria-hidden="true"');
}
// Two carriages standing on end, for the line of headings beside a note.
export const railTrain = () => svg([-11, -40, 22, 80], `<g transform="translate(0 -19.5) rotate(90)">${carriage("red", { cab: 0, upright: true, seed: 6 })}</g><g transform="translate(0 20.5) rotate(90)">${carriage("red", { upright: true, seed: 9 })}</g>`, ' aria-hidden="true"');
const line = (color, width, points, box, seed, more) => { const p = route(points, { radius: 40, wobble: 1.2, seed }); return svg(box, strokes(p, width, seed, 2.6).map((k) => path(k.poly, color, ' fill-opacity=".92"')).join(""), more); };
export const rule = () => line(PAL.ink, 2.4, [[4, 6], [320, 5], [700, 7], [1196, 6]], [0, 0, 1200, 12], 5, ' preserveAspectRatio="none"');
export const track = () => line(PAL.red, 9, [[7, 4], [7, 596]], [0, 0, 14, 600], 11, ' preserveAspectRatio="none"');
export const dab = (color, seed) => { const p = route([[8, 24], [90, 21], [180, 27], [292, 23]], { wobble: 1.4, seed }); return svg([0, 0, 300, 48], path(stroke(p, 0, p.length, 34, seed, 1, 4), color), ' preserveAspectRatio="none" aria-hidden="true"'); };
export const bar = (width) => { const p = route([[8, 8], [8 + width, 8]], { wobble: 0.4, seed: 3 }); return svg([0, 0, width + 16, 16], path(stroke(p, 0, p.length, 11, width, 1, 3), PAL.blue), ` width="${width + 16}" height="16" aria-hidden="true"`); };

// Small signs. A tick, a cross and the two pause shapes are pen strokes too.
const sign = (color, name, ...lines) => svg([0, 0, 24, 24], lines.map((points, i) => { const p = route(points, { radius: 1, wobble: 0.3, step: 1, seed: i + 3 }); return path(stroke(p, 0, p.length, 3.6, i + 5, 1, 1.4), color); }).join(""), ` class="${name}" aria-hidden="true"`);
export const tick = sign(PAL.green, "sign", [[4, 13], [9.5, 19]], [[9.5, 19], [20, 5]]);
export const cross = sign(PAL.slate, "sign", [[5, 5], [19, 19]], [[19, 5], [5, 19]]);
export const pause = sign("currentColor", "pause", [[7.5, 4], [7.5, 20]], [[16.5, 4], [16.5, 20]]);
export const play = svg([0, 0, 24, 24], '<path fill="currentColor" d="M6.2 3.4 13 7.6l7.2 4.2-6.8 4.4-7 4.3.3-8.6z"/>', ' class="play" aria-hidden="true"');

export function parts() {
  const cross = route([[12, 78], [70, 60], [150, 40], [208, 34]], { seed: 6 }), other = route([[60, 8], [96, 60], [120, 112]], { seed: 8 });
  const box = [0, 0, 220, 120], ink = (p, w, color, seed) => strokes(p, w, seed, 2.2).map((k) => path(k.poly, color, ' fill-opacity=".92" style="mix-blend-mode:multiply"')).join("").replaceAll(' style="mix-blend-mode:multiply"', "");
  const single = route([[14, 74], [80, 70], [130, 44], [206, 46]], { seed: 3 }), crowd = [[60, 44], [82, 60], [104, 40], [120, 70], [144, 52], [98, 82], [160, 78]];
  return [
    ["Line", svg(box, ink(single, 13, PAL.red, 3))], ["Crossing", svg(box, ink(cross, 13, PAL.teal, 5) + ink(other, 13, PAL.orange, 9))],
    ["Carriage", svg([-26, -14.2, 52, 28.4], path(block(CAR.long, CAR.wide, 3.6, 4), DEEP.green) + path(move(block(2.1, 10.5, 0.6, 3, 0.25), CAR.long / 2 - 4, 0), PAL.paper))],
    ["Passenger", svg(box, crowd.map(([x, y], i) => path(press(x, y, 6.4, i + 3), PAL.ink)).join(""))],
    ["Water", svg(box, `<g fill-opacity=".56" stroke="${PAL.water}" stroke-opacity=".6" stroke-width="2.4">${path(shore(110, 60, 88, 44, 12), PAL.water)}</g>`)],
    ["Slip", svg(box, path(move(block(190, 92, 3, 5, 0.9, 4), 112, 64), "#cdbda2") + path(move(block(190, 92, 3, 5, 0.9, 4), 110, 60), "#f5eee0"))],
    ["Window", svg(box, path(move(block(170, 108, 20, 3, 0.8, 4), 110, 60), DEEP.red) + path(move(block(136, 76, 13, 4, 0.7, 4), 110, 60), PAL.paper) + path(press(72, 92, 13, 4), PAL.ink))],
  ];
}
// A rough outline that keeps its roughness at any size: positions in percent, shake in pixels.
export function cut(seed, across, down, shake, corner) {
  const next = random(seed), j = () => +((next() - 0.5) * 2 * shake + shake).toFixed(1), out = [];
  const pct = (i, n) => `calc(${+((i / n) * 100).toFixed(1)}% + ${+((1 - (2 * i) / n) * corner).toFixed(1)}px)`, end = (v) => `calc(100% - ${v}px)`;
  for (let i = 0; i <= across; i++) out.push(`${pct(i, across)} ${j()}px`);
  for (let i = 0; i <= down; i++) out.push(`${end(j())} ${pct(i, down)}`);
  for (let i = across; i >= 0; i--) out.push(`${pct(i, across)} ${end(j())}`);
  for (let i = down; i >= 0; i--) out.push(`${j()}px ${pct(i, down)}`);
  return `polygon(${out.join(",")})`;
}
