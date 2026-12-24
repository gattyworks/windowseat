// The side of the carriage, with one window and the country going past it.
import { INK, PRESSED, block, dot, trace, wash, noise, random, stroke, route, mix } from "./ink.mjs";

const far = noise(301), low = noise(302), near = noise(303), shrub = noise(304);
// box is the outside of the frame on screen. gone is how far the train has run, in the same units.
export function drawWindow(ctx, box, gone, frame, color = "red", open = 1) {
  const { x, y, w, h } = box, u = h / 420, edge = Math.max(4, 34 * u) * mix(0.5, 1, open), iw = w - edge * 2, ih = h - edge * 2;
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  const boil = Math.floor(frame / 3) % 3, corner = Math.min(w, h) * 0.11;
  // White is bare paper here, because the whole sheet is multiplied onto the page.
  ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1; ctx.fillStyle = PRESSED[color];
  trace(ctx, block(w, h, corner, 41 + boil, 1.1, 5)); ctx.fill();
  const pane = block(iw, ih, corner * 0.72, 57 + boil, 0.9, 5);
  ctx.fillStyle = "#fff"; trace(ctx, pane); ctx.fill();
  ctx.save(); trace(ctx, pane); ctx.clip();
  ctx.translate(-iw / 2, -ih / 2);
  ctx.globalCompositeOperation = "multiply"; ctx.globalAlpha = open;
  country(ctx, iw, ih, u, gone, frame);
  ctx.restore();
  // Two heads against the light: people who found a seat on the right side.
  // They sway with the carriage, and now and then one leans over to point something out.
  if (open > 0.6) {
    ctx.globalAlpha = (open - 0.6) / 0.4; ctx.fillStyle = INK.ink;
    const sway = noise(71), lean = Math.max(0, Math.sin(frame / 46)) ** 6, bump = sway(frame / 5) * 0.9 * u;
    for (const [hx, hy, r, s] of [[-iw * 0.3 + (lean * 13 + sway(frame / 17) * 2) * u, ih / 2 - (14 - lean * 3) * u + bump, 27 * u, 5], [-iw * 0.3 + (84 + sway(frame / 21 + 9) * 2) * u, ih / 2 - 2 * u - bump, 23 * u, 9]]) { trace(ctx, block(r * 2, r * 2, r * 0.96, s + boil, 0.8, 4).map(([a, b]) => [a + hx, b + hy])); ctx.fill(); }
  }
  ctx.restore();
}

export function country(ctx, w, h, u, gone, frame) {
  const step = Math.max(6, 9 * u);
  const ground = (base, high, wide, slip, n, look, color, seed) => {
    const poly = [[-20, h + 20]];
    // Points stay fixed to the land, so a hill slides past without changing shape.
    const off = gone * slip, first = Math.floor((off - 20) / step);
    for (let i = first; i * step - off < w + 20 + step; i++) poly.push([i * step - off, h * base - high * u * (0.5 + 0.5 * n((i * step) / (wide * u))) - 1.2 * n(i * 1.3) * u]);
    poly.push([w + 20, h + 20]);
    // Bare paper first, so each hill keeps its own clean color.
    if (look.cover) { ctx.globalCompositeOperation = "source-over"; ctx.fillStyle = "#fff"; ctx.globalAlpha = look.cover; trace(ctx, poly); ctx.fill(); ctx.globalCompositeOperation = "multiply"; }
    wash(ctx, poly, color, { seed, ...look });
  };
  const top = (base, high, wide, n, at) => h * base - high * u * (0.5 + 0.5 * n(at / (wide * u)));
  wash(ctx, [[-9, -9], [w + 9, -9], [w + 9, h * 0.3], [w * 0.6, h * 0.35], [-9, h * 0.29]], INK.water, { alpha: 0.22, rim: 0, seed: 3 });
  // The sun keeps its place. Everything nearer moves faster.
  wash(ctx, block(74 * u, 74 * u, 34 * u, 5, 1, 7).map(([a, b]) => [a + w * 0.74, b + h * 0.27]), INK.orange, { alpha: 0.55, rim: 0.3, seed: 4 });
  ctx.fillStyle = INK.ink; ctx.beginPath();
  for (let i = 0; i < 5; i++) dot(ctx, ((w * (0.2 + i * 0.05) + frame * 0.5 * u + i * i * 7 * u) % (w * 1.1)) - 5, h * (0.16 + 0.028 * ((i * 2) % 5)) + Math.sin(frame / 5 + i) * 1.5 * u, 2.3 * u, i + 3 + (Math.floor(frame / 3) % 3));
  ctx.fill();
  ground(0.6, 118, 330, 0.05, far, { alpha: 0.5, rim: 0.3 }, INK.water, 11);
  ground(0.68, 74, 210, 0.13, low, { alpha: 0.5, rim: 0.34, cover: 0.85 }, INK.leaf, 12);
  // Villages, a few blocks of paint each.
  const row = 540 * u, shift = gone * 0.13;
  for (let i = Math.floor(shift / row) - 1; i * row - shift < w + 60; i++) {
    const next = random(i * 91 + 7), n = 1 + Math.floor(next() * 3);
    for (let k = 0; k < n; k++) { const at = i * row + next() * 260 * u + k * 25 * u, hx = at - shift, hy = top(0.68, 74, 210, low, at) + 2 * u; ctx.fillStyle = INK[["red", "plum", "ochre", "blue"][Math.floor(next() * 4)]]; ctx.globalAlpha = 0.88; trace(ctx, block(17 * u, (14 + next() * 14) * u, 2 * u, i * 13 + k, 0.7 * u, 4 * u).map(([a, b]) => [a + hx, b + hy])); ctx.fill(); }
  }
  ground(0.79, 40, 260, 0.34, shrub, { alpha: 0.52, rim: 0.32, cover: 0.92 }, INK.ochre, 13);
  // Hedges.
  const gap = 64 * u, hs = gone * 0.34; ctx.fillStyle = INK.green;
  for (let i = Math.floor(hs / gap) - 1; i * gap - hs < w + 40; i++) {
    const next = random(i * 37 + 3); if (next() < 0.3) continue;
    const at = i * gap + next() * 26 * u, r = (9 + next() * 13) * u; ctx.globalAlpha = 0.8;
    trace(ctx, block(r * 2.2, r * 1.6, r * 0.7, i * 5 + 1, 0.9 * u, 4 * u).map(([a, b]) => [a + at - hs, b + top(0.79, 40, 260, shrub, at) - r * 0.4])); ctx.fill();
  }
  ground(0.99, 48, 190, 0.8, near, { alpha: 0.78, rim: 0.36, cover: 0.95 }, INK.leaf, 14);
  // Wires dip and rise between the poles, the way they do from a real seat.
  const pole = 430 * u, ps = gone * 1.35; ctx.globalAlpha = 0.95; ctx.fillStyle = INK.ink;
  for (let i = Math.floor(ps / pole) - 1; i * pole - ps < w + 60; i++) {
    const px = i * pole - ps, tall = h * 0.1;
    for (const drop of [22, 44]) {
      const wire = route([[px, tall + drop * u], [px + pole * 0.25, tall + (drop + 26) * u], [px + pole * 0.5, tall + (drop + 35) * u], [px + pole * 0.75, tall + (drop + 26) * u], [px + pole + 18 * u, tall + (drop - 2) * u]], { radius: 90 * u, step: 9 * u, wobble: 0.6 * u, seed: i + drop });
      trace(ctx, stroke(wire, 0, wire.length, 1.7 * u, i * 3 + drop, 0.6)); ctx.fill();
    }
    const post = route([[px, tall], [px + 2 * u, h + 10]], { step: 6 * u, wobble: 1 * u, seed: i });
    trace(ctx, stroke(post, 0, post.length, 8.5 * u, i)); ctx.fill();
  }
}
