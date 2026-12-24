// A pretend screen for the client code: jsdom for the page and a Node canvas for the drawings.
// It has no layout, so tests give each part a size. It does not replace looking at a real browser.
import { readFileSync } from "node:fs";
import { createCanvas, GlobalFonts, Path2D } from "@napi-rs/canvas";
import { JSDOM } from "jsdom";
import * as esbuild from "esbuild";

GlobalFonts.registerFromPath("public/fonts/hammersmith-one.woff2", "Hammersmith One"); GlobalFonts.registerFromPath("public/fonts/cabin.woff2", "Cabin");
const bundled = {};
const code = async (entry) => (bundled[entry] ??= (await esbuild.build({ stdin: { contents: entry, resolveDir: "src/client" }, bundle: true, format: "iife", write: false })).outputFiles[0].text);

export async function open(file, entry, { width = 1280, height = 800, reduced = false, rects = () => null, path = "/", fetch } = {}) {
  const dom = new JSDOM(readFileSync(file, "utf8"), { url: "https://trains.abhiigatty.com" + path, runScripts: "outside-only", pretendToBeVisual: true }), { window } = dom, { document } = window;
  const errors = [], saved = [], names = [], frames = [], canvases = new Map(); let now = 0;
  window.addEventListener("error", (e) => errors.push(e.error ?? e.message));
  const wide = (q) => { const w = q.match(/min-width: ([\d.]+)rem/), t = q.match(/max-height: ([\d.]+)rem/); return q.split(",").some((one) => { const a = one.match(/min-width: ([\d.]+)rem/), b = one.match(/max-height: ([\d.]+)rem/), c = one.match(/min-width: ([\d.]+)px/); return (!a || width >= a[1] * 16) && (!b || height <= b[1] * 16) && (!c || width >= +c[1]); }) && Boolean(w || t || /px/.test(q)); };
  Object.assign(window, {
    Path2D, innerWidth: width, innerHeight: height, devicePixelRatio: 1, fetch, AbortController, ResizeObserver: class { constructor(call) { this.call = call; } observe() { queueMicrotask(() => this.call([])); } },
    IntersectionObserver: class { constructor(call) { this.call = call; } observe(target) { this.call([{ target, isIntersecting: true, boundingClientRect: { top: 0 } }]); } },
    matchMedia: (q) => ({ matches: /reduced-motion/.test(q) ? reduced : wide(q), addEventListener() {} }),
    requestAnimationFrame: (call) => frames.push(call), cancelAnimationFrame: () => { frames.length = 0; },
    scrollTo: (to) => { window.scrollY = to.top ?? 0; window.dispatchEvent(new window.Event("scroll")); },
  });
  Object.defineProperty(window, "performance", { value: { now: () => now } }); Object.defineProperty(window, "scrollY", { value: 0, writable: true }); Object.defineProperty(document, "fonts", { value: { ready: Promise.resolve() } });
  window.HTMLElement.prototype.scrollIntoView = function () { this.dataset.shown = "yes"; };
  const size = (el) => rects(el, { width, height, scroll: window.scrollY }) ?? { left: 0, top: 0, width, height };
  window.Element.prototype.getBoundingClientRect = function () { const r = size(this); return { ...r, right: r.left + r.width, bottom: r.top + r.height }; };
  for (const [name, key] of [["clientWidth", "width"], ["clientHeight", "height"]]) Object.defineProperty(window.HTMLElement.prototype, name, { get() { return size(this)[key]; } });
  window.HTMLCanvasElement.prototype.getContext = function () {
    const had = canvases.get(this); if (had) return had.getContext("2d");
    const c = createCanvas(this.width || 300, this.height || 150), pen = c.getContext("2d"), put = pen.drawImage.bind(pen); canvases.set(this, c); pen.drawImage = (image, ...rest) => put(canvases.get(image) ?? image, ...rest);
    for (const key of ["width", "height"]) Object.defineProperty(this, key, { configurable: true, get: () => c[key], set: (v) => { if (v) c[key] = v; } });
    return pen;
  };
  // jsdom has no dialogs, font loading or picture files, so these stand in for them.
  Object.assign(window.HTMLDialogElement.prototype, { showModal() { this.before = document.activeElement; this.setAttribute("open", ""); this.querySelector("[autofocus]")?.focus(); }, close() { if (!this.hasAttribute("open")) return; this.removeAttribute("open"); this.before?.focus?.(); } });
  document.fonts.load = async () => []; window.HTMLCanvasElement.prototype.toBlob = function (call, type) { const bytes = canvases.get(this).toBuffer(type ?? "image/png", 80); call(Object.assign(new Blob([bytes], { type }), { size0: [canvases.get(this).width, canvases.get(this).height] })); };
  Object.assign(window, { Blob, File, TextEncoder, URL: Object.assign(window.URL, { createObjectURL: (b) => { saved.push(b); return "blob:saved"; }, revokeObjectURL() {} }) });
  window.HTMLAnchorElement.prototype.click = function () { if (this.download) names.push(this.download); else this.dispatchEvent(new window.MouseEvent("click", { bubbles: true, cancelable: true })); };
  window.eval(await code(entry));
  const run = (seconds, rate = 30) => { for (let i = 0; i < seconds * rate; i++) { now += 1000 / rate; const call = frames.pop(); frames.length = 0; call?.(now); } };
  const scroll = (y) => { window.scrollY = y; window.dispatchEvent(new window.Event("scroll")); };
  const picture = (host, paper = "#eadfca") => { const [water, ink] = [...host.querySelectorAll("canvas")].map((c) => canvases.get(c)), out = createCanvas(water.width, water.height), c = out.getContext("2d"); c.fillStyle = paper; c.fillRect(0, 0, out.width, out.height); c.globalCompositeOperation = "multiply"; c.drawImage(water, 0, 0); c.drawImage(ink, 0, 0); return out; };
  return { window, document, errors, saved, names, run, scroll, picture, moving: () => frames.length > 0 };
}
