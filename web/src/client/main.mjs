// Starts what a page has, and nothing else.
import { onStill, setStill, still } from "./clock.mjs";

const one = (q, run) => { const el = document.querySelector(q); if (el) run(el); }, all = (q, run) => document.querySelectorAll(q).forEach(run);
document.documentElement.classList.add("has-script");

one(".still", (button) => {
  const word = button.querySelector(".still-word");
  onStill((is) => { word.textContent = is ? "Play drawings" : "Pause drawings"; document.documentElement.classList.toggle("is-still", is); });
  button.hidden = false; button.addEventListener("click", () => setStill(!still()));
});
const arts = new Map();
const scenes = document.querySelectorAll("[data-scene]");
const drawn = scenes.length ? import("./scene.mjs").then(({ scene }) => scenes.forEach((el) => { const drawing = scene(el); arts.set(el.dataset.scene, drawing); if (el.dataset.state) drawing.say(el.dataset.state); })) : Promise.resolve();
one(".ride", (el) => import("./ride.mjs").then((m) => m.ride(el)));
// The form must not wait for a drawing, and must work if the drawing fails.
all("form[data-list]", (el) => import("./form.mjs").then((m) => m.listForm(el, { say: (state) => { drawn.then(() => arts.get("leaving")?.say(state)).catch(() => {}); } })));
one(".journal", (el) => import("./journal.mjs").then((m) => m.list(el)));
one(".rail", (el) => import("./journal.mjs").then((m) => m.rail(el)));
one("[data-seat-side]", (el) => import("./tools.mjs").then((m) => m.seatSide(el)));
one("[data-stopwatch]", (el) => import("./tools.mjs").then((m) => m.stopwatch(el)));
one(".guide", (el) => import("./design.mjs").then((m) => { m.copies(el); one(".bench", m.bench); one(".tempo", m.tempo); one(".boarding", m.boarding); one(".compare", m.compare); }));
one("[data-reason]", (box) => { const known = box.querySelector(`[data-for="${CSS.escape(location.hash.slice(1))}"]`); if (known) { known.hidden = false; box.querySelector("[data-for='']").hidden = true; } });
