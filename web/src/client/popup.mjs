// One way for everything that opens over the page: it settles in, leaves faster, turns around halfway,
// closes with Escape, its own button or a press outside, and gives focus back to where it was.
import { asked } from "./clock.mjs";

export function popup(box, { opened, closed } = {}) {
  let leaving = 0;
  const show = () => { clearTimeout(leaving); if (!box.open) box.showModal(); box.getBoundingClientRect(); box.classList.add("is-open"); opened?.(); };
  const hide = (now = false) => { if (!box.open) return; box.classList.remove("is-open"); closed?.(); clearTimeout(leaving); if (now || asked()) box.close(); else leaving = setTimeout(() => box.close(), 180); };
  box.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => hide()));
  box.addEventListener("cancel", (e) => { e.preventDefault(); hide(); });
  box.addEventListener("click", (e) => { if (e.target === box) hide(); });
  addEventListener("pageshow", (e) => { if (e.persisted) hide(true); });
  return { show, hide };
}
