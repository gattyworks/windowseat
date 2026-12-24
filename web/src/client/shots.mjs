// The Shots page: tabs for each shape, a list of sizes, and the drawing of the file that someone saves.
// The page holds only small previews. A saved picture is drawn here, now, at its full size, so it is always sharp.
import { SHAPES } from "../art/posters.mjs";
import { popup } from "./popup.mjs";

const canvas = (w, h) => Object.assign(document.createElement("canvas"), { width: Math.round(w), height: Math.round(h) });
const file = (made) => new Promise((done, fail) => made.toBlob((b) => (b ? done(b) : fail(new Error("empty"))), "image/jpeg", 0.94)).finally(() => { made.width = made.height = 0; });
// job: { id, shape, slide } with slide left out for a poster, or "all" for a whole carousel.
export async function draw({ id, shape, slide }, w, h, own) {
  const { CAROUSELS, drawPoster, drawSlide } = await import("../art/posters.mjs"), kind = own ?? shape;
  await Promise.all(['400 40px "Hammersmith One"', '600 40px "Cabin"'].map((font) => document.fonts.load(font)));
  if (slide === undefined) return [[`windowseat-${id}-${w}x${h}.jpg`, await file(drawPoster(canvas, id, kind, w, h).canvas)]];
  const set = CAROUSELS.find((c) => c.id === id), all = slide === "all" ? set.slides.map((_, i) => i) : [slide], out = [];
  for (const i of all) out.push([`windowseat-${id}-${i + 1}-${w}x${h}.jpg`, await file(drawSlide(canvas, id, kind, i, w, h).canvas)]);
  return out;
}

export function shots(root) {
  const tabs = [...root.querySelectorAll('[role="tab"]')], panels = tabs.map((t) => document.getElementById(t.getAttribute("aria-controls")));
  const pick = (n, focus = false) => { tabs.forEach((t, i) => { t.setAttribute("aria-selected", String(i === n)); t.tabIndex = i === n ? 0 : -1; panels[i].hidden = i !== n; }); if (focus) { tabs[n].focus(); } history.replaceState(history.state, "", `#${panels[n].id}`); };
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => pick(i));
    t.addEventListener("keydown", (e) => { const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key]; if (to === undefined) return; e.preventDefault(); pick((to + tabs.length) % tabs.length, true); });
  });
  const wanted = panels.findIndex((p) => `#${p.id}` === location.hash); tabs.forEach((t, i) => { const on = i === Math.max(0, wanted); t.setAttribute("aria-selected", String(on)); t.tabIndex = on ? 0 : -1; panels[i].hidden = !on; }); root.querySelector(".shape-tabs").hidden = false;

  const box = document.getElementById("sizes"), panel = popup(box), title = box.querySelector("h2"), list = box.querySelector(".size-list"), said = box.querySelector(".size-said"), share = box.querySelector("[data-share]"); let job = null, busy = false;
  const work = async (button, run) => {
    if (busy) return;
    busy = true; button.setAttribute("aria-busy", "true"); said.textContent = "Drawing your picture.";
    try { said.textContent = await run(); } catch (e) { said.textContent = e?.name === "AbortError" ? "Not shared." : "That didn’t work. Try a smaller size."; } finally { busy = false; button.removeAttribute("aria-busy"); }
  };
  const save = async (w, h, own) => {
    const made = await draw(job, w, h, own); let [name, blob] = made[0];
    if (made.length > 1) { const { zip } = await import("./zip.mjs"); blob = zip(await Promise.all(made.map(async ([n, b]) => [n, new Uint8Array(await b.arrayBuffer())]))); name = `windowseat-${job.id}-${w}x${h}.zip`; }
    const link = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: name }); document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    return made.length > 1 ? `Saved ${made.length} slides in one file.` : "Saved.";
  };
  root.addEventListener("click", (e) => {
    const b = e.target.closest("[data-shot]"); if (!b) return;
    job = JSON.parse(b.dataset.shot); title.textContent = b.dataset.title; said.textContent = "";
    const sizes = SHAPES[job.shape].sizes.filter(([, , , own]) => !own || job.slide === undefined);
    list.replaceChildren(...sizes.map(([label, w, h, own]) => {
      const row = Object.assign(document.createElement("button"), { type: "button" }), frame = document.createElement("i"), words = document.createElement("span"), k = 40 / Math.max(w, h); frame.style.width = `${w * k}px`; frame.style.height = `${h * k}px`;
      words.append(Object.assign(document.createElement("b"), { textContent: label }), `${w} by ${h} pixels`); row.append(frame, words); row.addEventListener("click", () => work(row, () => save(w, h, own))); return row;
    }));
    // Sharing is offered only where the device can share a picture.
    const probe = typeof File === "function" ? new File([new Uint8Array(1)], "a.jpg", { type: "image/jpeg" }) : null; share.hidden = !(probe && navigator.canShare?.({ files: [probe] }));
    panel.show();
  });
  share.addEventListener("click", () => work(share, async () => { const [, w, h] = SHAPES[job.shape].sizes[0], made = await draw(job, w, h); await navigator.share({ files: made.map(([n, b]) => new File([b], n, { type: "image/jpeg" })) }); return "Shared."; }));
}
