// The blog list: search and two layouts. The address keeps both, so Back returns to the same view.
import { still } from "./clock.mjs";

export function list(root) {
  const tools = root.querySelector(".finder"), field = tools.querySelector("input"), count = root.querySelector(".finder-count"), stories = [...root.querySelectorAll(".story")], shelf = root.querySelector(".stories"), layouts = [...tools.querySelectorAll("[data-layout]")];
  const plain = (text) => text.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
  const words = stories.map((s) => plain(s.textContent));
  const find = () => {
    const q = plain(field.value.trim()), n = stories.filter((s, i) => { const yes = q.split(/\s+/).every((w) => words[i].includes(w)); s.hidden = !yes; return yes; }).length;
    count.textContent = !q ? "" : n ? `${n} ${n === 1 ? "note matches" : "notes match"}` : `No notes match "${field.value.trim()}". Try a shorter word.`;
  };
  const show = (layout) => { shelf.dataset.view = layout; layouts.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.layout === layout))); };
  const keep = () => {
    const url = new URL(location.href), q = field.value.trim();
    if (q) url.searchParams.set("q", q); else url.searchParams.delete("q");
    if (shelf.dataset.view === "blocks") url.searchParams.set("view", "blocks"); else url.searchParams.delete("view");
    history.replaceState(history.state, "", url);
  };
  const from = new URLSearchParams(location.search);
  field.value = from.get("q") ?? ""; show(from.get("view") === "blocks" ? "blocks" : "list"); find(); tools.hidden = false;
  field.addEventListener("input", () => { find(); keep(); });
  tools.addEventListener("submit", (e) => e.preventDefault());
  layouts.forEach((b) => b.addEventListener("click", () => {
    const change = () => { show(b.dataset.layout); keep(); };
    if (document.startViewTransition && !still()) document.startViewTransition(change).ready.catch(() => {}); else change();
  }));
}
// A small train rides down the list of headings beside a note.
export function rail(nav) {
  const links = [...nav.querySelectorAll("a[href^='#']")], heads = links.map((a) => document.getElementById(a.hash.slice(1))), train = nav.querySelector(".rail-train"), folded = nav.closest("details");
  if (folded) { const wide = matchMedia("(min-width: 1100px)"), set = () => { folded.open = wide.matches; }; set(); wide.addEventListener("change", set); }
  let now = -1;
  const go = (i) => {
    if (i === now) return; now = i;
    links.forEach((a, n) => (n === i ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
    place();
  };
  const place = () => { if (now >= 0 && train) train.style.transform = `translateY(${links[now].offsetTop + links[now].offsetHeight / 2}px)`; };
  const above = new Set();
  const watch = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting || e.boundingClientRect.top < 0) above.add(e.target); else above.delete(e.target);
    go(Math.max(0, heads.findLastIndex((h) => above.has(h))));
  }, { rootMargin: "0px 0px -62% 0px" });
  heads.forEach((h) => watch.observe(h));
  new ResizeObserver(place).observe(nav);
  folded?.addEventListener("toggle", place);
}
