// The wishlist, in Cloudflare's own local runtime with a real D1 database and the real migration.
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { unstable_startWorker as startWorker, getPlatformProxy } from "wrangler";
import { cleanEmail, visitor, join as joinList, leave } from "../worker/wishlist.mjs";
import consent from "../src/consent.json" with { type: "json" };

const folder = mkdtempSync(join(tmpdir(), "windowseat-")), site = "https://trains.abhiigatty.com"; let proxy, db, worker;
const LIMITER = { limit: async () => ({ success: true }) };
before(async () => {
  proxy = await getPlatformProxy({ configPath: "wrangler.jsonc", persist: { path: join(folder, "v3") } }); db = proxy.env.WISHLIST;
  for (const file of readdirSync("migrations").sort()) for (const sql of readFileSync("migrations/" + file, "utf8").replace(/^\s*--.*$/gm, "").split(";").map((s) => s.trim()).filter(Boolean)) await db.prepare(sql).run();
});
after(async () => { await worker?.dispose(); await proxy?.dispose(); rmSync(folder, { recursive: true, force: true }); });
const post = (body, headers = {}) => new Request(site + "/api/wishlist", { method: "POST", headers: { "Content-Type": "application/json", Origin: site, "CF-Connecting-IP": "203.0.113.9", ...headers }, body: typeof body === "string" ? body : JSON.stringify(body) });
const env = (more) => ({ WISHLIST: db, LIMITER, DAILY_LIMIT: "50", ...more });
const rows = async () => (await db.prepare("SELECT * FROM wishlist ORDER BY id").all()).results;
const good = { email: "Rider@Example.com", consent: true, website: "" };

test("it saves one row with the address, the consent version and the time, and nothing else", async () => {
  const answer = await joinList(post(good), env()); assert.equal(answer.status, 200); assert.deepEqual(await answer.json(), { ok: true }); assert.equal(answer.headers.get("Cache-Control"), "no-store");
  const [row, more] = await rows(); assert.equal(more, undefined); assert.deepEqual(Object.keys(row).sort(), ["consent", "created_at", "email", "id"]);
  assert.equal(row.email, "rider@example.com"); assert.equal(row.consent, consent.current); assert.match(row.created_at, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/);
});
test("the same address again gets the same answer and changes nothing", async () => {
  const [before] = await rows(), a = await joinList(post({ ...good, email: " rider@EXAMPLE.com " }), env()), b = await joinList(post({ ...good, email: "new@example.com" }), env());
  assert.equal(a.status, b.status); assert.equal(await a.text(), await b.text()); assert.deepEqual([...a.headers], [...b.headers]); assert.deepEqual((await rows())[0], before); assert.equal((await rows()).length, 2);
  await Promise.all(Array.from({ length: 8 }, () => joinList(post({ ...good, email: "crowd@example.com" }), env()))); assert.equal((await rows()).length, 3);
});
test("it needs a clear yes", async () => { for (const no of [undefined, false, "true", 1, "on", null]) { const r = await joinList(post({ email: "no@example.com", consent: no }), env()); assert.equal(r.status, 422); assert.equal((await r.json()).error, "consent"); } assert.equal((await rows()).length, 3); });
test("it refuses other sites, other types, long bodies, bait and broken input", async () => {
  const cases = [[post(good, { Origin: "https://evil.example" }), 403], [post(good, { "Sec-Fetch-Site": "cross-site" }), 403], [new Request(site + "/api/wishlist", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" }), 403], [post(good, { "Content-Type": "text/plain" }), 415],
    [post({ ...good, website: "http://spam.example" }), 400], [post({ ...good, admin: true }), 400], [post("{"), 400], [post("[]"), 400], [post("null"), 400], [post({ ...good, email: "a".repeat(2000) }), 413], [new Request(site + "/api/wishlist"), 405], [post({ ...good, email: ["x@example.com"] }), 422]];
  for (const [request, status] of cases) assert.equal((await joinList(request, env())).status, status);
  const drip = new Request(site + "/api/wishlist", { method: "POST", duplex: "half", headers: { "Content-Type": "application/json", Origin: site }, body: new ReadableStream({ start(c) { for (let i = 0; i < 5; i++) c.enqueue(new Uint8Array(400)); c.close(); } }) });
  assert.equal((await joinList(drip, env())).status, 413); assert.equal((await rows()).length, 3);
});
test("it slows repeats and stops at the daily limit without giving anyone away", async () => {
  const slow = await joinList(post(good), env({ LIMITER: { limit: async () => ({ success: false }) } })); assert.equal(slow.status, 429); assert.equal(slow.headers.get("Retry-After"), "60");
  const known = await joinList(post(good), env({ DAILY_LIMIT: "3" })), fresh = await joinList(post({ ...good, email: "late@example.com" }), env({ DAILY_LIMIT: "3" })); assert.equal(known.status, 503); assert.equal(fresh.status, 503); assert.equal(await known.text(), await fresh.text()); assert.equal((await rows()).length, 3);
});
test("a failing database is never a thank you, and no address reaches the log", async () => {
  const logged = [], real = console.error; console.error = (...a) => logged.push(a.join(" "));
  try { const r = await joinList(post(good), env({ WISHLIST: { prepare: () => ({ bind: () => ({}) }), batch: async () => { throw new Error("rider@example.com broke"); } } })); assert.equal(r.status, 503); assert.equal((await r.json()).ok, false); assert.equal((await joinList(post(good), env({ DAILY_LIMIT: undefined }))).status, 503); assert.equal((await joinList(post(good), env({ LIMITER: undefined }))).status, 503); } finally { console.error = real; }
  assert.equal(logged.length, 2); assert.ok(!logged.join().includes("@"));
});
test("leaving deletes the address and answers the same for a stranger", async () => {
  const a = await leave(post({ email: "RIDER@example.com" }), env()), b = await leave(post({ email: "nobody@example.com" }), env()); assert.equal(a.status, 200); assert.equal(await a.text(), await b.text()); assert.deepEqual((await rows()).map((r) => r.email), ["new@example.com", "crowd@example.com"]);
});
test("a plain form works without JavaScript", async () => {
  const send = (body) => joinList(post(body, { "Content-Type": "application/x-www-form-urlencoded" }), env()), ok = await send("email=plain%40example.com&consent=yes&website=");
  assert.equal(ok.status, 303); assert.equal(ok.headers.get("Location"), site + "/joined"); assert.equal((await send("email=plain2%40example.com&website=")).headers.get("Location"), site + "/try-again#consent"); assert.equal((await send("email=a%40example.com&email=b%40example.com&consent=yes")).headers.get("Location"), site + "/try-again#request");
});
test("addresses are cleaned the same way every time", () => {
  for (const [from, to] of [["A.B+tag@Example.COM", "a.b+tag@example.com"], ["me@bücher.example", "me@xn--bcher-kva.example"], ["o'neil@mail.example.co.in", "o'neil@mail.example.co.in"]]) assert.equal(cleanEmail(from), to);
  for (const bad of ["", "a", "a@b", "@example.com", "a@example", "a b@example.com", "a@exa mple.com", "a..b@example.com", ".a@example.com", "a.@example.com", "a@-x.com", "a@x-.com", "a@1.2.3.4", "a@example.com\nBcc: b@example.com", "a@example.com/x", "a@user:pw@x.com", "a@[::1]", "<a@example.com>", `${"a".repeat(65)}@example.com`, `a@${"b".repeat(64)}.com`, null, 5, {}]) assert.equal(cleanEmail(bad), null, String(bad));
});
test("one home on IPv6 counts as one visitor", () => { assert.equal(visitor("2001:db8:1:2:aaaa::1"), visitor("2001:DB8:1:2:bbbb:1:2:3")); assert.notEqual(visitor("2001:db8:1:2::1"), visitor("2001:db8:1:3::1")); assert.equal(visitor("2001:db8::1"), "2001:0db8:0000:0000"); assert.equal(visitor("203.0.113.9"), "203.0.113.9"); });
test("the database refuses what the form would refuse", async () => { await assert.rejects(db.prepare("INSERT INTO wishlist (email, consent) VALUES ('a', 'x')").run()); await assert.rejects(db.prepare("INSERT INTO wishlist (email) VALUES ('ok@example.com')").run()); });

test("the whole site runs as one worker", async () => {
  worker = await startWorker({ config: "wrangler.jsonc", dev: { persist: folder, server: { port: 0 }, logLevel: "none", watch: false } }); const at = await worker.url, get = (path, options) => fetch(new URL(path, at), { redirect: "manual", ...options });
  const home = await get("/"); assert.equal(home.status, 200); const rules = home.headers.get("Content-Security-Policy"); assert.match(rules, /default-src 'none'/); assert.ok(!/unsafe|https:/.test(rules)); assert.equal(home.headers.get("X-Content-Type-Options"), "nosniff");
  for (const path of ["/blog", "/design", "/privacy", "/blog/which-side-of-the-train", "/sitemap.xml", "/feed.xml", "/llms.txt", "/robots.txt", "/.well-known/security.txt", "/windowseat-kit.zip"]) assert.equal((await get(path)).status, 200, path);
  for (const path of ["/nothing", "/blog/nothing", "/_headers", "/migrations/0001_wishlist.sql"]) assert.equal((await get(path)).status, 404, path); assert.match(await (await get("/nothing")).text(), /This line doesn’t go there/);
  assert.ok([301, 307, 308].includes((await get("/blog.html")).status));
  const version = await get("/version.json"); assert.equal(version.headers.get("Cache-Control"), "no-store"); assert.match((await version.json()).commit, /^[0-9a-f]{40}$/);
  const css = (await home.text()).match(/\/assets\/base\.\w+\.css/)[0]; assert.match((await get(css)).headers.get("Cache-Control"), /immutable/);
  const send = (body, origin = at.origin) => get("/api/wishlist", { method: "POST", headers: { "Content-Type": "application/json", Origin: origin }, body: JSON.stringify(body) });
  assert.equal((await send(good)).status, 200); assert.equal((await send(good)).status, 200); assert.equal((await send(good, "https://evil.example")).status, 403); assert.equal((await get("/api/wishlist")).status, 405); assert.equal((await get("/api/other")).status, 404);
  const many = []; for (let i = 0; i < 12; i++) many.push((await send(good)).status); assert.ok(many.includes(429), `the limit binding works: ${many}`);
});
