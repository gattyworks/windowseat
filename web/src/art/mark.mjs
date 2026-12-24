// The Windowseat mark: a red window, green hills and one passenger. It is drawn in a box of 64 by 64.
import { DEEP, PAL, block, move, press } from "./ink.mjs";

// The large drawing keeps every corner that the pen made. The small one is for a browser tab and the header:
// the hills become one calm slope, and the head moves off the frame, so that at 16 pixels there is a whole
// pixel of green on every side of it. Its edges land on whole pixels too.
export function markParts(small = false) {
  if (!small) return [
    { polys: [move(block(60, 60, 15, 8, 0.5, 4), 32, 32)], fill: DEEP.red }, { polys: [move(block(40, 40, 9, 9, 0.4, 4), 32, 32)], fill: PAL.paper },
    { polys: [[[12, 40], [22, 34], [36, 37], [52, 31], [52, 45], [45, 52], [19, 52], [12, 45]]], fill: PAL.leaf, alpha: 0.75 }, { polys: [press(26, 46, 9, 3)], fill: PAL.ink },
  ];
  const wavy = (w, h, c, seed) => move(block(w, h, c, seed, 0.42, 3.4), 32, 32), hill = Array.from({ length: 15 }, (_, i) => { const x = 11 + i * 3; return [x, 30.4 - 6.4 * (0.5 - 0.5 * Math.cos((Math.PI * (x - 11)) / 42)) + Math.sin(i * 1.9) * 0.3]; });
  return [
    { polys: [wavy(44, 44, 9, 9)], fill: PAL.paper }, { polys: [[...hill, [54, 45], [54, 54], [10, 54], [10, 45]]], fill: PAL.leaf, alpha: 0.75 },
    { polys: [press(24, 40, 8.5, 3)], fill: PAL.ink }, { polys: [wavy(63, 63, 16, 8), wavy(40.4, 40.4, 8.5, 9)], fill: DEEP.red },
  ];
}
