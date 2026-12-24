// Two small tools that live inside notes. Both work on the page alone and send nothing.
export function seatSide(form) {
  const out = form.querySelector("output"), names = { morning: "morning", midday: "midday", evening: "evening" };
  const work = () => {
    const heading = Number(form.elements.heading.value), time = form.elements.time.value, south = form.elements.half.value === "south";
    const sun = time === "morning" ? 90 : time === "evening" ? 270 : south ? 0 : 180, side = Math.sin(((sun - heading) * Math.PI) / 180);
    out.textContent = Math.abs(side) < 0.2
      ? `In the ${names[time]} the sun is close to straight ${Math.cos(((sun - heading) * Math.PI) / 180) > 0 ? "ahead" : "behind"}. Both sides are about the same.`.replace("In the midday", "At midday")
      : `Sun on the ${side > 0 ? "right" : "left"}, shade on the ${side > 0 ? "left" : "right"}, when you face the way the train is going.`;
  };
  form.addEventListener("change", work); form.addEventListener("submit", (e) => e.preventDefault()); form.hidden = false; work();
}
export function stopwatch(box) {
  const button = box.querySelector("button"), out = box.querySelector("output"), label = button.querySelector("span"); let from = 0;
  box.hidden = false;
  button.addEventListener("click", (e) => {
    if (!from) { from = e.timeStamp; label.textContent = "Press at the next post"; out.textContent = "Counting."; return; }
    const seconds = (e.timeStamp - from) / 1000; from = 0; label.textContent = "Start again at a post";
    out.textContent = seconds < 8 ? "That was very quick. Check that the posts are a whole kilometer or mile apart." : `${seconds.toFixed(1)} seconds. About ${Math.round(3600 / seconds)} kilometers an hour, or miles an hour if the posts count miles.`;
  });
}
