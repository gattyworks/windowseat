// The menu, and the Motion setting inside it. Without this file the menu button leads to the links in the footer.
import { asked, onStill, setStill } from "./clock.mjs";
import { popup } from "./popup.mjs";

export function menu(box) {
  const open = document.querySelector(".menu-open"), motion = box.querySelector("[data-motion]"), note = box.querySelector(".motion-note"), state = (is) => open.setAttribute("aria-expanded", String(is));
  const panel = popup(box, { opened: () => state(true), closed: () => state(false) });
  open.setAttribute("role", "button"); open.setAttribute("aria-haspopup", "dialog"); open.setAttribute("aria-controls", box.id); state(false);
  const show = (e) => { e.preventDefault(); panel.show(); };
  open.addEventListener("click", show); open.addEventListener("keydown", (e) => { if (e.key === " ") show(e); });
  // A link can lead to a place on this same page, so the menu goes first.
  box.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => panel.hide(true)));

  motion.addEventListener("change", () => setStill(!motion.checked));
  onStill((is) => {
    motion.checked = !is; document.documentElement.classList.toggle("is-still", is);
    note.textContent = is ? (asked() ? "The drawings are still, as your device asks." : "The drawings are still.") : "The drawings move.";
  });
}
