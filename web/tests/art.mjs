// The drawings and the code that moves them.
import assert from "node:assert/strict";
import { test } from "node:test";
import { Path2D } from "@napi-rs/canvas";
import { LEAD, LINES, build } from "../src/art/world.mjs";
import { simulate, rider } from "../src/art/sim.mjs";
import { pose } from "../src/art/draw.mjs";
import { cars, CAR, TRAIN } from "../src/art/ink.mjs";
import { SCENES, settle, worldOf } from "../src/art/scenes.mjs";
import { open } from "./stage.mjs";
globalThis.Path2D = Path2D;

const HOME = 'import { ride } from "./ride.mjs"; import { setStill } from "./clock.mjs"; window.start = () => { window.map = ride(document.querySelector(".ride")); }; window.setStill = setStill;';
const LEG = 1.28;
// The same sizes that home.css gives these parts.
export const rects = (el, { width: w, height: h, scroll }) => {
  const c = el.classList, wide = w >= 860;
  if (c.contains("ride")) return { left: 0, top: -scroll, width: w, height: h * (2 + LEG * 3) };
  if (c.contains("hero-map")) return wide ? { left: w * 0.4, top: h * 0.08 - scroll, width: w * 0.6, height: h * 0.92 } : { left: 0, top: h * 0.38 - scroll, width: w, height: h * 0.62 };
  if (c.contains("leg")) { const i = [...el.parentElement.querySelectorAll(".leg")].indexOf(el); return { left: 0, top: h + h * LEG * i - scroll, width: w, height: i === 3 ? h : h * LEG }; }
  return null;
};
const middle = (i, h) => h + h * LEG * i + ((i === 3 ? 1 : LEG) - 1) * h / 2;
const begin = async (options) => { const s = await open("dist/index.html", HOME, { rects, ...options }); s.window.start(); await new Promise((r) => setTimeout(r, 5)); return s; };
const different = (a, b) => Buffer.compare(a.data(), b.data()) !== 0;

test("nobody is created or lost, and no seat holds two people", () => {
  const sim = simulate(build()), total = sim.people.length; let rode = 0;
  for (let i = 0; i < 12 * 180; i++) {
    sim.step();
    if (i % 60) continue;
    const seated = sim.trains.flatMap((t) => t.seats.filter(Boolean)); rode = Math.max(rode, seated.length);
    assert.equal(new Set(seated).size, seated.length);
    for (const p of sim.people) { assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y)); assert.ok(Boolean(p.train) !== Boolean(p.stop && !p.train), "each person is at a stop or on a train"); if (p.train) assert.equal(p.train.seats[p.seat], p); }
  }
  assert.equal(sim.people.length, total); assert.ok(rode > 40);
});
test("every train stays on its line and visits every stop", () => {
  const sim = simulate(build()), seen = new Map(sim.trains.map((t) => [t, new Set()]));
  for (let i = 0; i < 12 * 240; i++) { sim.step(); for (const t of sim.trains) { assert.ok(t.s >= TRAIN / 2 && t.s <= t.line.path.length - TRAIN / 2); if (t.dwell) seen.get(t).add(t.stops[t.next].id); } }
  for (const [t, stops] of seen) assert.equal(stops.size, t.stops.length, t.line.name);
});
test("carriages never touch, even on the tightest curve", () => {
  for (const line of build().lines) for (let s = TRAIN; s < line.path.length - TRAIN; s += 9) { const all = cars(line.path, s); for (let i = 1; i < all.length; i++) assert.ok(Math.hypot(all[i].x - all[i - 1].x, all[i].y - all[i - 1].y) > CAR.long * 0.9, `${line.name} at ${s}`); }
});
test("the reader's train depends only on the place in the story", () => {
  const plan = rider(build().byId.long), a = pose(plan, 1500, 1, 0, 9), b = pose(plan, 1500, 1, 0, 9);
  assert.deepEqual(a.full, b.full); assert.equal(a.full.filter(Boolean).length, plan.crowd.length);
  assert.equal(pose(plan, plan.to.s, 1, 1).walkers.length, plan.crowd.length);
  assert.equal(new Set(LINES.map((l) => l.id)).size, LINES.length);
});
test("the home story draws, moves and runs from the map to the sea on a phone and a desktop", async () => {
  for (const [width, height] of [[390, 844], [1440, 900]]) {
    const s = await begin({ width, height }), stage = s.document.querySelector(".ride-stage"), shots = [];
    s.run(0.5); const first = s.picture(stage); s.run(1); assert.ok(different(first, s.picture(stage)), "trains move by themselves");
    for (let i = 0; i < 4; i++) { s.scroll(middle(i, height)); s.run(3); shots.push(s.picture(stage)); }
    for (let i = 1; i < 4; i++) assert.ok(different(shots[i - 1], shots[i]));
    assert.ok(stage.classList.contains("is-live")); assert.deepEqual(s.errors, []);
  }
});
test("the opening boards a train, stays with its last carriage around the bend and then draws back", async () => {
  for (const [width, height] of [[390, 844], [1440, 900]]) {
    const s = await begin({ width, height }), { map } = s.window, lead = map.lead(), seated = () => lead.seats.filter((p) => p && !p.going).length, first = map.eye(), early = seated();
    assert.equal(lead.line.id, LEAD.line); assert.ok(lead.dwell > 0, "it starts with the doors open"); const car = CAR.long * first.z; assert.ok(car > width * (width < 860 ? 0.14 : 0.04), `a carriage is ${car} pixels long`);
    let t = 0; while (lead.dwell && t < 9) { s.run(0.25); t += 0.25; } assert.ok(t > 2.5 && t < 7, `it leaves after ${t} seconds`); assert.ok(seated() > early + 8, "people got on");
    s.run(4.5); const tail = lead.line.path.at(lead.s - (TRAIN - CAR.long) / 2), mid = map.eye(); assert.ok(Math.hypot(mid.x - tail[0], mid.y - tail[1]) < 60, "the camera is with the last carriage"); assert.ok(Math.abs(mid.z / first.z - 1) < 0.12, "and still close");
    s.run(8); assert.equal(map.mode(), "rest"); assert.ok(map.eye().z < first.z * 0.62, "then it shows more of the network"); const rested = map.eye(); s.run(5); assert.deepEqual(map.eye(), rested, "and stands still"); assert.equal(s.document.querySelector("[data-again]").hidden, false); assert.deepEqual(s.errors, []);
  }
});
test("once the reader takes the map, nothing else moves it", async () => {
  const s = await begin({ width: 390, height: 844 }), { window, document } = s, el = document.querySelector(".hero-map"), point = (type, x, y, id = 1) => { const e = new window.MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0 }); Object.defineProperties(e, { pointerId: { value: id }, pointerType: { value: "touch" } }); el.dispatchEvent(e); };
  s.run(1); const before = window.map.eye(); point("pointerdown", 200, 500); point("pointermove", 203, 500); assert.equal(window.map.mode(), "story", "a small tremble is not a drag");
  point("pointermove", 205, 470); assert.equal(window.map.mode(), "story", "a scroll that starts on the map is not a drag"); point("pointercancel", 205, 470);
  point("pointerdown", 200, 500); point("pointermove", 140, 500); assert.equal(window.map.mode(), "yours"); point("pointermove", 120, 500); s.run(2); const held = window.map.eye(); assert.ok(Math.abs(held.x - before.x) > 20); s.run(4); assert.deepEqual(window.map.eye(), held, "not while a finger is down");
  point("pointerup", 120, 500); s.run(12); assert.deepEqual(window.map.eye(), held, "and not after it lifts");
  point("pointerdown", 100, 500, 1); point("pointerdown", 200, 500, 2); point("pointermove", 60, 500, 1); point("pointermove", 260, 500, 2); point("pointerup", 60, 500, 1); point("pointerup", 260, 500, 2); assert.ok(window.map.eye().z > held.z * 1.4, "two fingers zoom");
  const z = window.map.eye().z; document.querySelector('[data-zoom="-0.5"]').click(); s.run(1); assert.ok(window.map.eye().z < z * 0.7); const x = window.map.eye().x; el.dispatchEvent(new window.KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true })); assert.ok(window.map.eye().x > x);
  const wider = document.querySelector('[data-zoom="-0.5"]'); for (let i = 0; i < 12; i++) { wider.click(); s.run(0.4); } assert.equal(wider.getAttribute("aria-disabled"), "true", "it says when it can't go wider"); const far = window.map.eye().z; wider.click(); s.run(1); assert.equal(window.map.eye().z, far); assert.equal(wider.disabled, false, "and keeps its place in the Tab order");
  document.querySelector("[data-again]").click(); assert.equal(window.map.mode(), "story", "the opening plays again only when asked"); assert.deepEqual(s.errors, []);
});
test("scrolling away in the middle of the opening goes straight to the journey", async () => {
  const s = await begin({}); s.run(3); s.scroll(middle(0, 800)); s.run(3); assert.equal(s.window.map.mode(), "rest"); s.scroll(0); s.run(4); const eye = s.window.map.eye(); s.run(6); assert.deepEqual(s.window.map.eye(), eye); assert.deepEqual(s.errors, []);
});
test("the footer station has a whole visit: a train slows, people change places, it leaves and the platform is quiet", () => {
  const def = SCENES.station, world = worldOf(def), sim = simulate(world, 5), t = sim.trains[1], stop = t.stops.find((q) => !q.dwell), seen = []; settle(def, sim);
  for (let i = 0; i < 12 * 90; i++) { const here = t.stops[t.next] === stop, on = t.seats.filter(Boolean).length; seen.push({ here, v: t.v, dwell: t.dwell, on, walking: sim.people.filter((p) => p.stop === stop && p.going).length }); sim.step(); }
  const arrive = seen.findIndex((q, i) => i > 20 && q.here && q.dwell > 0 && !seen[i - 1].dwell); assert.ok(arrive > 0); assert.ok(seen[arrive - 12].v < seen[arrive - 40].v, "it slows"); assert.ok(seen.slice(arrive, arrive + 80).some((q) => q.walking > 2), "people get off");
  const away = seen.findIndex((q, i) => i > arrive && !q.dwell); assert.ok(away - arrive > 40 && away - arrive < 180, `it stays ${(away - arrive) / 12} seconds`); assert.ok(seen.slice(away + 60, away + 100).some((q) => q.walking === 0), "then the platform settles");
});
test("following a train works from its button and ends with Escape", async () => {
  const s = await begin({}), { document, window } = s, chip = document.querySelector('[data-follow="kite"]'), bar = document.querySelector(".follow");
  s.run(0.3); chip.focus(); chip.click(); s.run(2);
  assert.equal(bar.hidden, false); assert.match(document.querySelector(".follow-text").textContent, /^Kite line\. (At|Next stop,) (String Common|Tail End)\.$/); assert.ok(document.activeElement.hasAttribute("data-stop"));
  assert.equal(document.querySelector(".map-tools").hidden, true);
  document.querySelector("[data-next]").click(); assert.match(document.querySelector(".follow-text").textContent, /^Fen line/); assert.equal(document.activeElement.hasAttribute("data-stop"), true);
  document.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Escape" }));
  assert.equal(bar.hidden, true); assert.equal(document.querySelector(".map-tools").hidden, false); assert.equal(document.activeElement, chip); assert.deepEqual(s.errors, []);
});
test("less motion means still pictures, and the button brings movement back", async () => {
  const s = await begin({ reduced: true }), stage = s.document.querySelector(".ride-stage");
  assert.equal(s.moving(), false); const map = s.picture(stage); s.run(1); assert.ok(!different(map, s.picture(stage)));
  s.scroll(middle(2, 800)); assert.equal(s.moving(), false); assert.ok(different(map, s.picture(stage)), "each part still has its own picture");
  s.window.setStill(false); assert.equal(s.moving(), true); assert.equal(s.window.localStorage.getItem("windowseat:drawings"), "moving");
  s.window.setStill(true); assert.equal(s.moving(), false);
});
test("every small scene draws on a phone and a desktop, and rests with a train in view", async () => {
  for (const [file, width, height] of [["privacy", 200, 330], ["terms", 340, 240], ["security", 500, 360], ["accessibility", 500, 360], ["leave", 340, 240], ["404", 500, 360], ["joined", 700, 350], ["blog", 500, 340]]) {
    const s = await open(`dist/${file}.html`, 'import { scene } from "./scene.mjs"; document.querySelectorAll("[data-scene]").forEach(scene);', { width, height }); await new Promise((r) => setTimeout(r, 5)); const host = s.document.querySelector("[data-scene]"), a = s.picture(host); s.run(3); assert.ok(different(a, s.picture(host)), file); assert.deepEqual(s.errors, [], file);
  }
});
test("small drawings and the design tools start without errors", async () => {
  const note = await open("dist/blog/how-the-trains-are-drawn.html", 'import { scene } from "./scene.mjs"; import { rail } from "./journal.mjs"; document.querySelectorAll("[data-scene]").forEach(scene); rail(document.querySelector(".rail"));', { width: 1200, height: 480 });
  await new Promise((r) => setTimeout(r, 5)); note.run(1); assert.equal(note.document.querySelectorAll("canvas").length, 4); assert.ok(note.document.querySelector(".rail a[aria-current]")); assert.deepEqual(note.errors, []);
  const guide = await open("dist/design.html", 'import * as d from "./design.mjs"; const $ = (q) => document.querySelector(q); d.copies($(".guide")); d.bench($(".bench")); d.tempo($(".tempo")); d.boarding($(".boarding")); d.compare($(".compare"));', { width: 700, height: 300 });
  await new Promise((r) => setTimeout(r, 5)); guide.run(1); assert.equal(guide.document.querySelector(".compare output").textContent, "17.04 to 1. Fine for any text."); assert.deepEqual(guide.errors, []);
});

const FORM = 'import { listForm } from "./form.mjs"; window.said = []; listForm(document.querySelector("form[data-list]"), { say: (s) => window.said.push(s) });';
async function form(reply) {
  const calls = [], s = await open("dist/index.html", FORM, { fetch: async (url, options) => { calls.push([url, options]); return reply(); } }), $ = (q) => s.document.querySelector(q);
  return { ...s, $, calls, send: async () => { $("form[data-list]").dispatchEvent(new s.window.Event("submit", { cancelable: true, bubbles: true })); await new Promise((r) => setTimeout(r, 20)); } };
}
test("the form asks for an address and a clear yes before it sends", async () => {
  const f = await form(() => Response.json({ ok: true }));
  assert.equal(f.$("#consent").checked, false, "the box starts empty");
  await f.send(); assert.match(f.$("#email-problem").textContent, /email address/); assert.equal(f.document.activeElement.id, "email");
  f.$("#email").value = "a@example.com"; await f.send(); assert.match(f.$("#consent-problem").textContent, /Tick this box/); assert.equal(f.calls.length, 0);
  f.$("#consent").checked = true; await f.send(); assert.deepEqual(JSON.parse(f.calls[0][1].body), { email: "a@example.com", website: "", consent: true });
  assert.equal(f.$(".form-done").hidden, false); assert.equal(f.$("form[data-list]").hidden, true); assert.deepEqual([...f.window.said], ["sending", "saved"]);
});
test("the form never says thank you when nothing was saved, and never sends twice", async () => {
  for (const [reply, words] of [[() => Response.json({ ok: false, error: "slow", message: "Wait a minute." }, { status: 429 }), /Wait a minute/], [() => { throw new Error("offline"); }, /could not reach/], [() => new Response("<html>", { status: 200 }), /could not save/]]) {
    const f = await form(reply); f.$("#email").value = "a@example.com"; f.$("#consent").checked = true; await f.send();
    assert.equal(f.$(".form-done").hidden, true); assert.match(f.$(".form-problem").textContent, words); assert.equal(f.$("#email").value, "a@example.com"); assert.equal([...f.window.said].at(-1), "waiting");
  }
  let finish; const f = await form(() => new Promise((r) => { finish = () => r(Response.json({ ok: true })); })); f.$("#email").value = "a@example.com"; f.$("#consent").checked = true;
  await f.send(); await f.send(); assert.equal(f.calls.length, 1); finish(); await new Promise((r) => setTimeout(r, 20)); assert.equal(f.$(".form-done").hidden, false);
});
test("the seat tool knows where the sun is", async () => {
  const s = await open("dist/blog/which-side-of-the-train.html", 'import { seatSide } from "./tools.mjs"; seatSide(document.querySelector("[data-seat-side]"));'), f = s.document.querySelector("[data-seat-side]"), out = () => f.querySelector("output").textContent;
  const set = (heading, time, half = "north") => { f.elements.heading.value = heading; f.elements.time.value = time; f.elements.half.value = half; f.dispatchEvent(new s.window.Event("change")); return out(); };
  assert.match(set("225", "morning"), /^Sun on the left, shade on the right/); assert.match(set("0", "morning"), /^Sun on the right/); assert.match(set("0", "evening"), /^Sun on the left/);
  assert.match(set("90", "midday"), /^Sun on the right/); assert.match(set("90", "midday", "south"), /^Sun on the left/); assert.match(set("90", "morning"), /straight ahead/); assert.match(set("180", "midday"), /^At midday the sun is close to straight ahead/);
});

const MENU = 'import { menu } from "./menu.mjs"; import { join } from "./clock.mjs"; window.part = { host: document.body, tick() {}, paint() {}, rest() { window.rested = true; } }; join(window.part); menu(document.getElementById("menu"));';
test("the menu opens, closes in every way and gives focus back", async () => {
  const s = await open("dist/blog.html", MENU), { document, window } = s, button = document.querySelector(".menu-open"), box = document.getElementById("menu"), soon = () => new Promise((r) => setTimeout(r, 210));
  assert.equal(button.getAttribute("role"), "button"); assert.equal(button.getAttribute("aria-expanded"), "false");
  button.focus(); button.click(); assert.ok(box.open && box.classList.contains("is-open")); assert.equal(button.getAttribute("aria-expanded"), "true"); assert.equal(document.activeElement.getAttribute("aria-label"), "Close menu");
  box.querySelector("[data-close]").click(); assert.equal(button.getAttribute("aria-expanded"), "false"); await soon(); assert.equal(box.open, false); assert.equal(document.activeElement, button);
  button.dispatchEvent(new window.KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true })); assert.ok(box.open, "Space opens it"); box.dispatchEvent(new window.Event("cancel", { cancelable: true })); await soon(); assert.equal(box.open, false, "Escape closes it");
  button.click(); box.querySelector("[data-close]").click(); button.click(); await soon(); assert.ok(box.open, "it can turn around on the way out"); box.dispatchEvent(new window.MouseEvent("click")); await soon(); assert.equal(box.open, false, "a press outside closes it");
  button.click(); box.querySelector('a[href="/#wishlist"]').dispatchEvent(new window.MouseEvent("click", { bubbles: true, cancelable: true })); assert.equal(box.open, false, "a link closes it at once"); assert.deepEqual(s.errors, []);
});
test("Motion in the menu is the one place that stops and starts the drawings", async () => {
  const s = await open("dist/privacy.html", MENU), { document, window } = s, motion = document.querySelector("[data-motion]"), note = () => document.querySelector(".motion-note").textContent;
  await new Promise((r) => setTimeout(r, 5)); assert.equal(motion.checked, true); assert.equal(motion.getAttribute("role"), "switch"); assert.equal(note(), "The drawings move."); assert.equal(s.moving(), true);
  motion.checked = false; motion.dispatchEvent(new window.Event("change")); assert.equal(s.moving(), false); assert.equal(window.rested, true); assert.equal(note(), "The drawings are still."); assert.equal(window.localStorage.getItem("windowseat:drawings"), "still"); assert.ok(document.documentElement.classList.contains("is-still"));
  motion.checked = true; motion.dispatchEvent(new window.Event("change")); assert.equal(s.moving(), true);
  const calm = await open("dist/privacy.html", MENU, { reduced: true }); assert.equal(calm.document.querySelector("[data-motion]").checked, false, "the device's own setting comes first"); assert.equal(calm.document.querySelector(".motion-note").textContent, "The drawings are still, as your device asks."); assert.equal(calm.moving(), false);
});
test("the Shots page switches shapes, draws each file at its real size and packs a carousel", async () => {
  const s = await open("dist/shots.html", 'import { shots } from "./shots.mjs"; shots(document.querySelector("[data-shots]"));', { path: "/shots" }), { document, window } = s, $ = (q) => document.querySelector(q), tabs = [...document.querySelectorAll('[role="tab"]')], shown = () => [...document.querySelectorAll(".shot-panel")].filter((p) => !p.hidden).map((p) => p.id), key = (el, k) => el.dispatchEvent(new window.KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true })), until = async (words) => { for (let i = 0; i < 400 && !words.test($(".size-said").textContent); i++) await new Promise((r) => setTimeout(r, 20)); assert.match($(".size-said").textContent, words); };
  assert.deepEqual(shown(), ["landscape"]); tabs[2].click(); assert.deepEqual(shown(), ["square"]); assert.equal(window.location.hash, "#square"); key(tabs[2], "ArrowRight"); assert.deepEqual(shown(), ["carousel"]); assert.equal(document.activeElement, tabs[3]); key(tabs[3], "Home"); assert.deepEqual(shown(), ["landscape"]); assert.equal(tabs.filter((t) => t.tabIndex === 0).length, 1);
  const pick = (q, label) => { $(q).click(); assert.ok($("#sizes").open); [...document.querySelectorAll(".size-list button")].find((b) => b.textContent.startsWith(label)).click(); };
  pick("#landscape [data-shot]", "Small"); await until(/^Saved\.$/); assert.deepEqual(s.names, ["windowseat-where-1280x720.jpg"]); assert.deepEqual(s.saved[0].size0, [1280, 720]);
  $(".size-said").textContent = ""; pick("#portrait [data-shot]", "Feed post"); await until(/^Saved\.$/); assert.deepEqual(s.saved[1].size0, [1080, 1350], "the feed post has its own drawing");
  assert.equal(document.querySelectorAll(".size-list button").length, 5); $('#carousel [data-shot*="all"]').click(); assert.match($("#sizes h2").textContent, /all five slides/);
  $(".size-said").textContent = ""; [...document.querySelectorAll(".size-list button")].find((b) => b.textContent.startsWith("Link preview")).click(); await until(/^Saved 5 slides/); assert.equal(s.names.at(-1), "windowseat-ride-1200x630.zip"); const bytes = Buffer.from(await s.saved.at(-1).arrayBuffer()); assert.equal(bytes.readUInt32LE(0), 0x04034b50); assert.equal(bytes.readUInt16LE(bytes.length - 12), 5); assert.equal($("[data-share]").hidden, true, "sharing is hidden where the device can't do it"); assert.deepEqual(s.errors, []); window.close();
});
