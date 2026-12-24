// The two list forms. They work without this file. With it, the answer appears in place.
const WORDS = { offline: "We could not reach the site. Check your connection and try again. Your address is still here." };

export function listForm(form, art) {
  const email = form.elements.email, consent = form.elements.consent, button = form.querySelector("button[type=submit]"), label = button.querySelector("span"), done = form.parentElement.querySelector(".form-done"), idle = label.textContent;
  const problem = (field, text) => {
    const note = form.querySelector(`#${field.id}-problem`);
    note.textContent = text; field.setAttribute("aria-invalid", "true"); field.focus();
  };
  const clear = (field) => { if (!field) return; form.querySelector(`#${field.id}-problem`).textContent = ""; field.removeAttribute("aria-invalid"); };
  const general = form.querySelector(".form-problem");
  form.noValidate = true;
  email.addEventListener("input", () => clear(email));
  consent?.addEventListener("change", () => clear(consent));
  let busy = false;
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (busy) return;
    clear(email); clear(consent); general.textContent = "";
    if (!email.value.trim() || !email.validity.valid) return problem(email, "Write an email address, such as name@example.com.");
    if (consent && !consent.checked) return problem(consent, "Tick this box so we know you want launch updates.");
    busy = true; button.setAttribute("aria-disabled", "true"); form.setAttribute("aria-busy", "true"); label.textContent = button.dataset.busy; art?.say("sending");
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 12000);
    let reply = null;
    try {
      const answer = await fetch(form.getAttribute("action"), {
        method: "POST", signal: stop.signal, headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.value, website: form.elements.website.value, ...(consent ? { consent: consent.checked } : {}) }),
      });
      reply = await answer.json().catch(() => ({}));
      reply.ok = answer.ok && reply.ok === true;
    } catch { reply = { ok: false, message: WORDS.offline }; }
    clearTimeout(timer); busy = false; button.removeAttribute("aria-disabled"); form.removeAttribute("aria-busy"); label.textContent = idle;
    if (reply.ok) { // Thanks come only after the server says that it saved the address.
      art?.say("saved"); form.hidden = true; done.hidden = false; done.focus({ preventScroll: true });
      return;
    }
    art?.say("waiting");
    const message = reply.message ?? "We could not save that. Please try again in a few minutes.";
    if (reply.error === "email") problem(email, message); else if (reply.error === "consent" && consent) problem(consent, message); else { general.textContent = message; button.focus(); }
  });
}
