// Makes the still pictures in public/ from the live drawing code. Run it with npm run art after the art changes.
import { mkdirSync, writeFileSync } from "node:fs";
import { createCanvas, GlobalFonts, loadImage, Path2D } from "@napi-rs/canvas";
globalThis.Path2D = Path2D;
process.chdir(new URL("..", import.meta.url).pathname);
const { build, NET } = await import("../src/art/world.mjs"), { simulate, rider } = await import("../src/art/sim.mjs"), { aim, drawWater, drawInk, pose } = await import("../src/art/draw.mjs");
const { SCENES, worldOf } = await import("../src/art/scenes.mjs"), { drawWindow } = await import("../src/art/window.mjs"), { PAL, random } = await import("../src/art/ink.mjs"), shape = await import("../src/shapes.mjs");
GlobalFonts.registerFromPath("public/fonts/hammersmith-one.woff2", "Hammersmith One");
mkdirSync("public/assets", { recursive: true }); mkdirSync("public/og", { recursive: true });
const save = (path, canvas, type, quality) => { const body = canvas.toBuffer(type, quality); writeFileSync("public/" + path, body); console.log(path, Math.round(body.length / 1024) + " KB"); };

// Paper: soft clouds, short fibers and a little grain. It repeats without a seam.
function paper(size = 420) {
  const canvas = createCanvas(size, size), c = canvas.getContext("2d"), rnd = random(12); c.fillStyle = PAL.paper; c.fillRect(0, 0, size, size);
  const everywhere = (draw) => { for (const x of [-size, 0, size]) for (const y of [-size, 0, size]) { c.save(); c.translate(x, y); draw(); c.restore(); } };
  for (let i = 0; i < 70; i++) { const x = rnd() * size, y = rnd() * size, r = 24 + rnd() * 60, light = rnd() > 0.5; everywhere(() => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, light ? "rgba(255,250,236,.07)" : "rgba(150,120,84,.016)"); g.addColorStop(1, "rgba(200,180,150,0)"); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }); }
  for (let i = 0; i < 1500; i++) { const x = rnd() * size, y = rnd() * size, a = rnd() * 6.28, l = 3 + rnd() * 13, b = (rnd() - 0.5) * 7, dark = rnd() > 0.46, w = 0.35 + rnd() * 0.65; everywhere(() => { c.strokeStyle = dark ? `rgba(120,92,60,${0.05 + w * 0.09})` : `rgba(255,252,242,${0.16 + w * 0.2})`; c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + b, y + Math.sin(a) * l * 0.5 - b, x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }); }
  const px = c.getImageData(0, 0, size, size); for (let i = 0; i < px.data.length; i += 4) { const n = (rnd() - 0.5) * 7; for (let k = 0; k < 3; k++) px.data[i + k] += n; } c.putImageData(px, 0, 0);
  return canvas;
}
const sheet = paper(); save("assets/paper.webp", sheet, "image/webp", 88);
const onPaper = (w, h) => { const canvas = createCanvas(w, h), c = canvas.getContext("2d"); c.fillStyle = c.createPattern(sheet, "repeat"); c.fillRect(0, 0, w, h); c.globalCompositeOperation = "multiply"; return [canvas, c]; };
// On white, because the page multiplies these onto its own paper.
const onWhite = (w, h) => { const canvas = createCanvas(w, h), c = canvas.getContext("2d"); c.fillStyle = "#fff"; c.fillRect(0, 0, w, h); c.globalCompositeOperation = "multiply"; return [canvas, c]; };
function layers(world, sim, cam, w, h, frame, ride, after) {
  const water = createCanvas(w, h), ink = createCanvas(w, h), c = ink.getContext("2d"); drawWater(water.getContext("2d"), world, cam, w, h, 1); drawInk(c, world, sim, cam, w, h, 1, frame, ride);
  if (after) { c.globalCompositeOperation = "multiply"; aim(c, cam, w, h, 1); after(c, frame); } return [water, ink];
}
const world = build(), sim = simulate(world), plan = rider(world.byId.long); for (let i = 0; i < 150; i++) sim.step();
const at = (cam, w, h, go = plan.from.s, on = 0) => layers(world, sim, cam, w, h, 0, pose(plan, go, on, 0, 0));
{ const w = NET.w, h = NET.h, [canvas, c] = onWhite(w, h); for (const l of at({ x: NET.x + w / 2, y: NET.y + h / 2, z: 1, r: 0, fx: 0.5, fy: 0.5, floor: h }, w, h)) c.drawImage(l, 0, 0); save("assets/network.webp", canvas, "image/webp", 72); }
const small = (name, z, w, h) => { const def = SCENES[name], own = worldOf(def), s = simulate(own, 5); for (let i = 0; i < 160; i++) s.step(); return layers(own, s, { x: def.size[0] / 2, y: def.size[1] / 2, z, r: 0, fx: 0.5, fy: 0.5 }, w, h, 160, null, def.after); };
for (const name of ["seat", "count", "signal", "pens"]) { const [canvas, c] = onWhite(1200, 480); for (const l of small(name, 1, 1200, 480)) c.drawImage(l, 0, 0); save(`assets/${name}.webp`, canvas, "image/webp", 74); }

const name = await loadImage(Buffer.from(shape.wordmark(3)));
function words(c, lines, x, y, size) { c.globalCompositeOperation = "source-over"; c.fillStyle = PAL.ink; c.font = `${size}px "Hammersmith One"`; lines.forEach((l, i) => c.fillText(l, x, y + i * size * 1.12)); }
{ const [canvas, c] = onPaper(1200, 630); for (const l of at({ x: NET.x + NET.w / 2, y: 520, z: 0.6, r: 0, fx: 0.752, fy: 0.46, floor: NET.h }, 1200, 630)) c.drawImage(l, 0, 0); 
  c.globalCompositeOperation = "source-over"; c.drawImage(name, 60, 66, 370, 70); words(c, ["Look up.", "We’ll keep", "your place."], 60, 292, 76); save("og/index.jpg", canvas, "image/jpeg", 84); }
{ const [canvas, c] = onPaper(1200, 630), ink = createCanvas(1200, 630); drawWindow(ink.getContext("2d"), { x: 560, y: 70, w: 580, h: 490 }, 900, 30); c.drawImage(ink, 0, 0); c.globalCompositeOperation = "source-over"; c.drawImage(name, 60, 66, 370, 70); words(c, ["Notes for", "the journey"], 60, 330, 76); save("og/blog.jpg", canvas, "image/jpeg", 84); }
{ const [canvas, c] = onPaper(1200, 630); for (const l of at({ x: plan.from.x + 30, y: plan.from.y - 10, z: 2.6, r: -0.12, fx: 0.72, fy: 0.52 }, 1200, 630, plan.from.s, 0.45)) c.drawImage(l, 0, 0); c.globalCompositeOperation = "source-over"; c.fillStyle = c.createPattern(sheet, "repeat"); c.fillRect(0, 0, 520, 630); c.drawImage(name, 60, 66, 370, 70); words(c, ["One pen,", "one sheet", "of paper"], 60, 292, 76); save("og/design.jpg", canvas, "image/jpeg", 84); }
for (const [art, lines] of [["seat", ["Which side has the", "better window?"]], ["count", ["Measure a train’s speed", "with a watch"]], ["signal", ["What GPS can and", "can’t do on a train"]], ["pens", ["How the trains", "are drawn"]]]) {
  const [canvas, c] = onPaper(1200, 630); for (const l of small(art, 0.86, 1200, 413)) c.drawImage(l, 0, 217); words(c, lines, 60, 104, 66); c.drawImage(name, 890, 48, 250, 47); save(`og/${art}.jpg`, canvas, "image/jpeg", 84);
}
{ const [canvas, c] = onPaper(180, 180), icon = await loadImage(Buffer.from(shape.mark())); c.globalCompositeOperation = "source-over"; c.drawImage(icon, 26, 26, 128, 128); save("touch-icon.png", canvas, "image/png"); }
