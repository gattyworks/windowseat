// The drawings and the code that moves them.
import assert from "node:assert/strict";
import { test } from "node:test";
import { Path2D } from "@napi-rs/canvas";
import { LINES, build } from "../src/art/world.mjs";
import { simulate, rider } from "../src/art/sim.mjs";
import { pose } from "../src/art/draw.mjs";
import { cars, CAR, TRAIN } from "../src/art/ink.mjs";
import { open } from "./stage.mjs";
globalThis.Path2D = Path2D;

const HOME = 'import { ride } from "./ride.mjs"; import { setStill } from "./clock.mjs"; window.start = () => ride(document.querySelector(".ride")); window.setStill = setStill;';
const LEG = 1.28;
// The same sizes that home.css gives these parts.
export const rects = (el, { width: w, height: h, scroll }) => {
  const c = el.classList, wide = w >= 860;
  if (c.contains("ride")) return { left: 0, top: -scroll, width: w, height: h * (2 + LEG * 3) };
  if (c.contains("hero-map")) return wide ? { left: w * 0.44, top: h * 0.08 - scroll, width: w * 0.54, height: h * 0.86 } : { left: 12, top: h * 0.45 - scroll, width: w - 24, height: h * 0.38 };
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
test("following a train works from its button and ends with Escape", async () => {
  const s = await begin({}), { document, window } = s, chip = document.querySelector('[data-follow="kite"]'), bar = document.querySelector(".follow");
  s.run(0.3); chip.focus(); chip.click(); s.run(2);
  assert.equal(bar.hidden, false); assert.match(document.querySelector(".follow-text").textContent, /^Kite line\. (At|Next stop,) (String Common|Tail End)\.$/); assert.ok(document.activeElement.hasAttribute("data-stop"));
  assert.equal(document.querySelector(".hero-copy").inert, true);
  document.querySelector("[data-next]").click(); assert.match(document.querySelector(".follow-text").textContent, /^Fen line/);
  document.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Escape" }));
  assert.equal(bar.hidden, true); assert.equal(document.querySelector(".hero-copy").inert, false); assert.equal(document.activeElement, chip); assert.deepEqual(s.errors, []);
});
test("less motion means still pictures, and the button brings movement back", async () => {
  const s = await begin({ reduced: true }), stage = s.document.querySelector(".ride-stage");
  assert.equal(s.moving(), false); const map = s.picture(stage); s.run(1); assert.ok(!different(map, s.picture(stage)));
  s.scroll(middle(2, 800)); assert.equal(s.moving(), false); assert.ok(different(map, s.picture(stage)), "each part still has its own picture");
  s.window.setStill(false); assert.equal(s.moving(), true); assert.equal(s.window.localStorage.getItem("windowseat:drawings"), "moving");
  s.window.setStill(true); assert.equal(s.moving(), false);
});
test("small drawings and the design tools start without errors", async () => {
  const note = await open("dist/blog/how-the-trains-are-drawn.html", 'import { scene } from "./scene.mjs"; import { rail } from "./journal.mjs"; document.querySelectorAll("[data-scene]").forEach(scene); rail(document.querySelector(".rail"));', { width: 1200, height: 480 });
  await new Promise((r) => setTimeout(r, 5)); note.run(1); assert.equal(note.document.querySelectorAll("canvas").length, 4); assert.ok(note.document.querySelector(".rail a[aria-current]")); assert.deepEqual(note.errors, []);
  const guide = await open("dist/design.html", 'import * as d from "./design.mjs"; const $ = (q) => document.querySelector(q); d.copies($(".guide")); d.bench($(".bench")); d.tempo($(".tempo")); d.boarding($(".boarding")); d.compare($(".compare"));', { width: 700, height: 300 });
  await new Promise((r) => setTimeout(r, 5)); guide.run(1); assert.equal(guide.document.querySelector(".compare output").textContent, "12.82 to 1. Fine for any text."); assert.deepEqual(guide.errors, []);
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
