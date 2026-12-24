// Two canvases on top of each other: washes below, ink above.
export function sheet(host, resized) {
  const make = (name) => { const c = document.createElement("canvas"); c.className = `sheet sheet-${name}`; c.setAttribute("aria-hidden", "true"); host.append(c); return c; };
  const water = make("water"), ink = make("ink"), it = { w: 0, h: 0, dpr: 1, water: water.getContext("2d"), ink: ink.getContext("2d"), quality: 1, slow: 0, ready: false };
  const fit = () => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    it.w = w; it.h = h;
    // Never more than about three million dots, whatever the screen says.
    it.dpr = Math.max(0.75, Math.min(devicePixelRatio || 1, 2, Math.sqrt(3.2e6 / (w * h))) * it.quality);
    for (const c of [water, ink]) { c.width = Math.round(w * it.dpr); c.height = Math.round(h * it.dpr); }
    resized();
    if (!it.ready) { it.ready = true; host.classList.add("is-live"); }
  };
  // A device that keeps missing its time gets a slightly softer picture and stays smooth.
  it.timed = (draw) => {
    const from = performance.now(); draw();
    it.slow = performance.now() - from > 11 ? it.slow + 1 : Math.max(0, it.slow - 0.5);
    if (it.slow > 14 && it.quality > 0.5) { it.quality *= 0.75; it.slow = 0; fit(); }
  };
  new ResizeObserver(fit).observe(host);
  return it;
}
