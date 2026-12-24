// The wishlist. It stores an address, the sentence the person agreed to and the time.
// It never sends mail, never logs an address and never says whether an address was already there.
import consent from "../src/consent.json" with { type: "json" };

const MAX_BYTES = 1024;
const WORDS = {
  method: [405, "Use the form on the site."],
  origin: [403, "Use the form on the site."],
  type: [415, "Use the form on the site."],
  size: [413, "That is too long."],
  request: [400, "Something in the form was not right. Please try again."],
  email: [422, "Check the email address. It should look like name@example.com."],
  consent: [422, "Tick the box so we know you want launch updates."],
  slow: [429, "Too many tries. Wait a minute, then try again."],
  full: [503, "The list is closed for a few hours. Please try again tomorrow."],
  server: [503, "We could not save that. Please try again in a few minutes."],
};
class Refusal extends Error { constructor(code) { super(code); this.code = code; } }
const refuse = (code) => { throw new Refusal(code); };

export const join = (request, env) => handle(request, env, ["email", "consent", "website"], "/joined", async ({ email, consent: agreed }) => {
  const address = cleanEmail(email) ?? refuse("email");
  // A real yes only. The box starts empty, so silence never counts.
  if (agreed !== true && agreed !== "yes") refuse("consent");
  const limit = Number(env.DAILY_LIMIT), day = new Date(Date.now() - 864e5).toISOString().slice(0, 19) + "Z";
  if (!Number.isInteger(limit) || limit < 1) refuse("server");
  const [count] = await env.WISHLIST.batch([
    env.WISHLIST.prepare("SELECT count(*) AS n FROM wishlist WHERE created_at >= ?1").bind(day),
    // The same address twice is not an error, and the first date stays.
    env.WISHLIST.prepare("INSERT INTO wishlist (email, consent) SELECT ?1, ?2 WHERE (SELECT count(*) FROM wishlist WHERE created_at >= ?3) < ?4 ON CONFLICT (email) DO NOTHING").bind(address, consent.current, day, limit),
  ]);
  // Everyone gets this answer while the list is closed, so it gives nobody away.
  if (count.results[0].n >= limit) refuse("full");
});

export const leave = (request, env) => handle(request, env, ["email", "website"], "/left", async ({ email }) => {
  const address = cleanEmail(email) ?? refuse("email");
  await env.WISHLIST.prepare("DELETE FROM wishlist WHERE email = ?1").bind(address).run();
});

async function handle(request, env, fields, thanks, work) {
  // Without JavaScript the browser sends a plain form, and gets a page back.
  const plain = (request.headers.get("Content-Type") ?? "").startsWith("application/x-www-form-urlencoded");
  try {
    if (request.method !== "POST") refuse("method");
    const { origin } = new URL(request.url), site = request.headers.get("Sec-Fetch-Site");
    if (request.headers.get("Origin") !== origin || (site && site !== "same-origin")) refuse("origin");
    const { success } = await env.LIMITER.limit({ key: visitor(request.headers.get("CF-Connecting-IP")) });
    if (!success) refuse("slow");
    const data = await read(request, plain);
    if (Object.keys(data).some((key) => !fields.includes(key))) refuse("request");
    // People never see this field. A script that fills in everything does.
    if (data.website) refuse("request");
    await work(data);
    return plain ? move(request, thanks) : answer({ ok: true }, 200);
  } catch (error) {
    const code = error instanceof Refusal ? error.code : "server";
    if (!(error instanceof Refusal)) console.error("wishlist failed", error?.name ?? "Error");
    const [status, message] = WORDS[code];
    if (plain && request.method === "POST") return move(request, `/try-again#${code}`);
    return answer({ ok: false, error: code, message }, status, code === "slow" ? { "Retry-After": "60" } : code === "method" ? { Allow: "POST" } : {});
  }
}
const HEADERS = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "same-origin", "X-Robots-Tag": "noindex" };
const answer = (body, status, more = {}) => Response.json(body, { status, headers: { ...HEADERS, ...more } });
const move = (request, path) => new Response(null, { status: 303, headers: { ...HEADERS, Location: new URL(path, request.url).href } });

async function read(request, plain) {
  if (!plain && !/^application\/json\s*(;|$)/i.test(request.headers.get("Content-Type") ?? "")) refuse("type");
  if (Number(request.headers.get("Content-Length") ?? 0) > MAX_BYTES) refuse("size");
  const chunks = []; let size = 0;
  // Counted while it arrives, because the length header can be missing or wrong.
  for await (const chunk of request.body ?? []) { size += chunk.byteLength; if (size > MAX_BYTES) refuse("size"); chunks.push(chunk); }
  const bytes = new Uint8Array(size); let at = 0;
  for (const chunk of chunks) { bytes.set(chunk, at); at += chunk.byteLength; }
  const text = new TextDecoder().decode(bytes);
  if (plain) {
    const pairs = [...new URLSearchParams(text)], data = Object.fromEntries(pairs);
    return pairs.length === Object.keys(data).length ? data : refuse("request");
  }
  let data;
  try { data = JSON.parse(text); } catch { refuse("request"); }
  return data && typeof data === "object" && !Array.isArray(data) ? data : refuse("request");
}

// Returns the address in one form, or null. One inbox should give one row.
export function cleanEmail(value) {
  if (typeof value !== "string" || value.length > 320) return null;
  const text = value.trim(), cut = text.lastIndexOf("@"), name = text.slice(0, cut).toLowerCase();
  if (cut < 1 || !/^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*$/.test(name) || name.length > 64) return null;
  let host = text.slice(cut + 1);
  if (/[\s/\\:?#@%[\]]/.test(host)) return null;
  // Turns a name such as bücher.example into the form that mail servers use.
  try { host = new URL("http://" + host).hostname; } catch { return null; }
  if (!/^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+(?=[a-z0-9-]*[a-z])[a-z0-9][a-z0-9-]{0,61}[a-z0-9]$/.test(host)) return null;
  const email = `${name}@${host}`;
  return email.length <= 254 ? email : null;
}
// One home can own many IPv6 addresses, so those count by their first half.
export function visitor(ip) {
  if (!ip) return "unknown";
  if (!ip.includes(":")) return ip;
  const [head, tail = ""] = ip.split("::"), left = head.split(":").filter(Boolean), right = tail.split(":").filter(Boolean);
  const full = ip.includes("::") ? [...left, ...Array(Math.max(0, 8 - left.length - right.length)).fill("0"), ...right] : left;
  return full.slice(0, 4).map((part) => part.padStart(4, "0")).join(":").toLowerCase();
}
