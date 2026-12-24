// Makes the still pictures in public/ from the live drawing code. Run it with npm run art after the art changes.
// Its only inputs are our own drawing code and two fonts. It never opens a photo, a film or a downloaded picture.
// ART_OUT writes somewhere else, so that a test can compare the results with the files in git.
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createCanvas, GlobalFonts, loadImage, Path2D } from "@napi-rs/canvas";
globalThis.Path2D = Path2D;
process.chdir(fileURLToPath(new URL("..", import.meta.url)));
const { build, LEAD, VIEWS, WARM } = await import("../src/art/world.mjs"), { simulate, rider } = await import("../src/art/sim.mjs"), { aim, drawWater, drawInk, pose } = await import("../src/art/draw.mjs");
const { SCENES, worldOf, lens, settle } = await import("../src/art/scenes.mjs"), { drawWindow } = await import("../src/art/window.mjs"), { PAL, random } = await import("../src/art/ink.mjs"), shape = await import("../src/shapes.mjs");
GlobalFonts.registerFromPath("public/fonts/hammersmith-one.woff2", "Hammersmith One"); GlobalFonts.registerFromPath("public/fonts/cabin.woff2", "Cabin");
const OUT = process.env.ART_OUT ?? "public"; for (const folder of ["assets", "og", "assets/shots"]) { rmSync(`${OUT}/${folder}`, { recursive: true, force: true }); mkdirSync(`${OUT}/${folder}`, { recursive: true }); }
const save = (path, canvas, type, quality) => { const body = canvas.toBuffer(type, quality); writeFileSync(`${OUT}/${path}`, body); console.log(path, Math.round(body.length / 1024) + " KB"); };

// Paper: short gray fibers and a little grain on pure white. Every dot is neutral. It repeats without a seam.
function paper(size = 420) {
  const canvas = createCanvas(size, size), c = canvas.getContext("2d"), rnd = random(12); c.fillStyle = PAL.paper; c.fillRect(0, 0, size, size);
  const everywhere = (draw) => { for (const x of [-size, 0, size]) for (const y of [-size, 0, size]) { c.save(); c.translate(x, y); draw(); c.restore(); } };
  for (let i = 0; i < 1300; i++) { const x = rnd() * size, y = rnd() * size, a = rnd() * 6.28, l = 3 + rnd() * 15, b = (rnd() - 0.5) * 7, w = 0.35 + rnd() * 0.6; everywhere(() => { c.strokeStyle = `rgba(60,60,60,${0.01 + w * 0.032})`; c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + b, y + Math.sin(a) * l * 0.5 - b, x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }); }
  const px = c.getImageData(0, 0, size, size); for (let i = 0; i < px.data.length; i += 4) { const v = Math.min(255, Math.round((px.data[i] + px.data[i + 1] + px.data[i + 2]) / 3 - rnd() * 3)); px.data[i] = px.data[i + 1] = px.data[i + 2] = v; } c.putImageData(px, 0, 0);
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
const world = build(), sim = simulate(world), plan = rider(world.byId.long); for (let i = 0; i < WARM; i++) sim.step();
const lead = sim.lead(LEAD.line, LEAD.stop, LEAD.onward), gate = lead.stops[lead.next];
const at = (cam, w, h, go = plan.from.s, on = 0) => layers(world, sim, cam, w, h, 0, pose(plan, go, on, 0, 0));
const near = { x: gate.x + (gate.px - gate.x) * 0.45, y: gate.y + 12, r: -0.2, fx: 0.5, fy: 0.5 };
// The first moment of the opening, so the live drawing takes over without a jump.
for (const [name, w, h] of [["phone", 848, 1000], ["broad", 1300, 1300]]) { const box = VIEWS[name].near, [canvas, c] = onWhite(w, h); for (const l of at({ ...near, z: Math.max(w / box.w, h / box.h) }, w, h)) c.drawImage(l, 0, 0); save(`assets/platform-${name}.webp`, canvas, "image/webp", 74); }
function small(name, w, h) {
  const def = SCENES[name], own = worldOf(def), s = simulate(own, 5), cam = lens(def, w, h); settle(def, s);
  const stand = def.stands ? { ...rider(own.lines[0], 33, def.stands), solid: true } : null;
  const [water, ink] = layers(own, s, cam, w, h, 160, stand && pose(stand, stand.from.s, def.waits ? 0 : 1, 0, 160), def.after), c = water.getContext("2d");
  if (def.under) { c.save(); c.globalCompositeOperation = "multiply"; aim(c, cam, w, h, 1); def.under(c); c.restore(); }
  return [water, ink];
}
for (const name in SCENES) { const def = SCENES[name], [w, h] = def.wide ? [1400, 300] : ["seat", "count", "signal", "pens"].includes(name) ? [1200, 800] : def.size.map((v) => v * (name === "leaving" ? 4 : 2)), [canvas, c] = onWhite(w, h); for (const l of small(name, w, h)) c.drawImage(l, 0, 0); save(`assets/${name}.webp`, canvas, "image/webp", 76); }
{ const [canvas, c] = onWhite(1040, 720), ink = createCanvas(1040, 720); drawWindow(ink.getContext("2d"), { x: 6, y: 6, w: 1028, h: 708 }, 900, 30); c.drawImage(ink, 0, 0); save("assets/window.webp", canvas, "image/webp", 74); }

const name = await loadImage(Buffer.from(shape.wordmark(3)));
function words(c, lines, x, y, size) { c.globalCompositeOperation = "source-over"; c.fillStyle = PAL.ink; c.font = `${size}px "Hammersmith One"`; lines.forEach((l, i) => c.fillText(l, x, y + i * size * 1.12)); }
const card = (path, lines, size, picture, x = 60, y = 292) => { const [canvas, c] = onPaper(1200, 630); picture(c); c.globalCompositeOperation = "source-over"; c.drawImage(name, 60, 60, 370, 70); words(c, lines, x, y, size); save(path, canvas, "image/jpeg", 86); };
const clear = (c, x) => { const g = c.createLinearGradient(x - 150, 0, x, 0); g.addColorStop(0, "#fff"); g.addColorStop(1, "rgba(255,255,255,0)"); c.globalCompositeOperation = "source-over"; c.fillStyle = "#fff"; c.fillRect(0, 0, x - 150, 630); c.fillStyle = g; c.fillRect(x - 150, 0, 150, 630); };
const crop = (cam, go, on) => (c) => { for (const l of at(cam, 1200, 630, go, on)) c.drawImage(l, 0, 0); clear(c, 610); };
card("og/index.jpg", ["See where you", "are on your", "train journey."], 66, crop({ ...near, z: 2.35, fx: 0.76 }));
card("og/design.jpg", ["One pen,", "one sheet", "of paper"], 76, crop({ x: plan.from.x + 30, y: plan.from.y - 10, z: 2.6, r: -0.12, fx: 0.74, fy: 0.52 }, plan.from.s, 0.45));
card("og/blog.jpg", ["Notes for", "the journey"], 76, (c) => { const ink = createCanvas(1200, 630); drawWindow(ink.getContext("2d"), { x: 540, y: 60, w: 610, h: 510 }, 900, 30); c.drawImage(ink, 0, 0); }, 60, 330);
for (const [art, lines] of [["seat", ["Which side", "has the better", "window?"]], ["count", ["Measure a", "train’s speed", "with a watch"]], ["signal", ["What GPS can", "and can’t do", "on a train"]], ["pens", ["How the", "trains", "are drawn"]]])
  card(`og/${art}.jpg`, lines, 66, (c) => { for (const l of small(art, 700, 630)) c.drawImage(l, 500, 0); clear(c, 650); }, 60, 300);
{ const [canvas, c] = onPaper(180, 180), icon = await loadImage(Buffer.from(shape.mark())); c.globalCompositeOperation = "source-over"; c.drawImage(icon, 26, 26, 128, 128); save("touch-icon.png", canvas, "image/png"); }

// The Shots page. These are small previews. The page draws the file that someone saves, at the size they ask for.
const { POSTERS, CAROUSELS, SHAPES, drawPoster, drawSlide } = await import("../src/art/posters.mjs"), { audit, joins } = await import("./audit-shots.mjs");
const view = { landscape: [960, 540], portrait: [540, 960], square: [640, 640], feed: [540, 675] }, quiet = (path, canvas) => writeFileSync(`${OUT}/${path}`, canvas.toBuffer("image/webp", 72)), make = (w, h) => createCanvas(Math.round(w), Math.round(h));
for (const p of POSTERS) for (const shape of ["landscape", "portrait", "square", "feed"]) {
  const whole = drawPoster(make, p.id, shape, ...view[shape]); audit(`${p.id}, ${shape}`, whole, drawPoster(make, p.id, shape, ...view[shape], { words: false }).canvas);
  if (shape !== "feed") quiet(`assets/shots/${p.id}-${shape}.webp`, whole.canvas); // the 4:5 post is a size of the portrait tab
}
for (const set of CAROUSELS) for (const shape in SHAPES) { const [w, h] = shape === "landscape" ? [800, 450] : shape === "portrait" ? [360, 640] : [480, 480], slides = set.slides.map((_, i) => { const slide = drawSlide(make, set.id, shape, i, w, h); audit(`${set.id} ${i + 1}, ${shape}`, slide, drawSlide(make, set.id, shape, i, w, h, { words: false }).canvas); quiet(`assets/shots/${set.id}-${shape}-${i + 1}.webp`, slide.canvas); return slide.canvas; }); joins(`${set.id}, ${shape}`, slides); }
console.log(`assets/shots ${POSTERS.length} posters and ${CAROUSELS.length} carousels, all checked`);
card("og/shots.jpg", ["Pictures", "from the", "railway"], 76, (c) => { [["map", 560, 40, 300], ["night", 880, 40, 300], ["window", 560, 330, 300], ["no-account", 880, 330, 300]].forEach(([id, x, y, w]) => { const p = drawPoster(make, id, "square", 640, 640).canvas; c.globalCompositeOperation = "source-over"; c.drawImage(p, x, y, w - 20, w - 20); c.strokeStyle = PAL.ink; c.lineWidth = 2; c.strokeRect(x, y, w - 20, w - 20); }); });
