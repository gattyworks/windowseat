// Stops the drawing of the Shots when a picture has a fault that a person would see:
// words at the edge, words on top of the art, words on each other, words that are too faint, or slides that don't meet.
const light = ([r, g, b]) => { const f = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const ratio = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); }, rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)), stop = (name, why) => { throw new Error(`${name}: ${why}`); };

export function audit(name, { canvas, boxes }, bare) {
  const { width: W, height: H } = canvas, pen = bare.getContext("2d"), edge = Math.min(W, H) * 0.045;
  for (const [i, b] of boxes.entries()) {
    if (b.x < edge || b.y < edge || b.x + b.w > W - edge || b.y + b.h > H - edge) stop(name, `${b.kind} words are at the edge`);
    for (const o of boxes.slice(i + 1)) if (b.kind !== o.kind && b.x < o.x + o.w && o.x < b.x + b.w && b.y + 1 < o.y + o.h && o.y + 1 < b.y + b.h) stop(name, `${b.kind} touches ${o.kind}`);
    // The picture without its words shows what lies behind them. Every dot has to leave the words readable.
    const { data } = pen.getImageData(Math.floor(b.x), Math.floor(b.y), Math.max(1, Math.ceil(b.w)), Math.max(1, Math.ceil(b.h))), color = rgb(b.color), need = b.kind === "small" ? 4.5 : 3; let faint = 0, all = 0;
    for (let k = 0; k < data.length; k += 12) { all++; if (ratio(color, [data[k], data[k + 1], data[k + 2]]) < need) faint++; }
    if (faint / all > 0.004) stop(name, `${b.kind} words lie on the art or are too faint (${((100 * faint) / all).toFixed(1)}%)`);
  }
}
// The last column of one slide and the first of the next must look like neighbors.
export function joins(name, slides) {
  for (let i = 1; i < slides.length; i++) {
    const { width: w, height: h } = slides[i], a = slides[i - 1].getContext("2d").getImageData(w - 1, 0, 1, h).data, b = slides[i].getContext("2d").getImageData(0, 0, 1, h).data; let far = 0;
    for (let y = 0; y < h; y++) { let near = 999; for (const d of [-3, -2, -1, 0, 1, 2, 3]) { const k = Math.min(h - 1, Math.max(0, y + d)) * 4; near = Math.min(near, Math.abs(a[y * 4] - b[k]) + Math.abs(a[y * 4 + 1] - b[k + 1]) + Math.abs(a[y * 4 + 2] - b[k + 2])); } if (near > 70) far++; }
    if (far > h * 0.012) stop(name, `slides ${i} and ${i + 1} don't meet (${far} of ${h} dots)`);
  }
}
