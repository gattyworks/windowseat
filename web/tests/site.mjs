// The built pages: links, words, sizes and promises.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { gzipSync } from "node:zlib";
import { JSDOM } from "jsdom";

const files = (folder) => readdirSync(folder, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name).replaceAll("\\", "/"));
const built = files("dist"), read = (path) => readFileSync(path, "utf8"), site = JSON.parse(read("src/site.json")), tokens = JSON.parse(read("src/tokens.json"));
const pages = built.filter((f) => f.endsWith(".html")).map((file) => ({ file, html: read(file), doc: new JSDOM(read(file)).window.document }));
const hidden = (doc) => doc.querySelector('meta[name="robots"]');

test("version.json names the full commit that was built", () => assert.equal(JSON.parse(read("dist/version.json")).commit, execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim()));
test("no en or em dashes anywhere, in any spelling", () => {
  const source = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard", "."], { encoding: "utf8" }).trim().split("\n").filter((f) => existsSync(f) && /\.(html|mjs|json|jsonc|css|md|sql|txt)$/.test(f) && !/package-lock|OFL/.test(f));
  for (const file of [...source, ...built.filter((f) => /\.(html|xml|txt|json)$/.test(f) && !/OFL/.test(f))]) assert.ok(!new RegExp("[\\u2013\\u2014]|&[mn]dash;|&#(8211|8212|x2013|x2014);", "i").test(read(file)), file);
});
test("every page has its own title, description, address and one main heading", () => {
  const seen = { title: new Set(), description: new Set() };
  for (const { file, doc } of pages) {
    assert.equal(doc.querySelectorAll("h1").length, 1, file); assert.equal(doc.querySelectorAll("main#content").length, 1, file); assert.equal(doc.documentElement.lang, "en");
    const title = doc.title, description = doc.querySelector('meta[name="description"]').content; assert.ok(!seen.title.has(title), title); assert.ok(!seen.description.has(description), file); seen.title.add(title); seen.description.add(description);
    const path = file.slice(5, -5); assert.equal(doc.querySelector('link[rel="canonical"]').href, site.origin + (path === "index" ? "/" : "/" + path)); assert.ok(existsSync("dist" + new URL(doc.querySelector('meta[property="og:image"]').content).pathname)); JSON.parse(doc.querySelector('script[type="application/ld+json"]').textContent);
    let level = 1; for (const h of doc.querySelectorAll("h1, h2, h3")) { const n = Number(h.tagName[1]); assert.ok(n <= level + 1, `${file}: ${h.textContent}`); level = n; }
  }
});
test("every inside link, anchor, picture and file exists", () => {
  for (const { file, doc } of pages) for (const el of doc.querySelectorAll("[href], [src]")) {
    const value = el.getAttribute("href") ?? el.getAttribute("src"); if (/^(https?:|mailto:)/.test(value)) { if (value.startsWith("http") && el.tagName === "A" && !/gattyworks\.com|abhiigatty\.com/.test(value)) assert.equal(el.getAttribute("rel"), "noopener", value); continue; }
    const [path, hash] = value.split("#"), target = path === "" ? file : path === "/" ? "dist/index.html" : existsSync("dist" + path) && statSync("dist" + path).isFile() ? "dist" + path : `dist${path}.html`;
    assert.ok(existsSync(target), `${file}: ${value}`); if (hash) assert.ok(pages.find((p) => p.file === target).doc.getElementById(hash), `${file}: ${value}`);
  }
});
test("the sitemap, feed and llms.txt list every public page and no hidden one", () => {
  const map = read("dist/sitemap.xml"), llms = read("dist/llms.txt"), feed = read("dist/feed.xml");
  for (const { file, doc } of pages) { const url = doc.querySelector('link[rel="canonical"]').href, open = !hidden(doc); assert.equal(map.includes(`<loc>${url}</loc>`), open, file); assert.equal(llms.includes(`(${url})`), open, file); if (file.includes("/blog/")) assert.ok(feed.includes(`<link>${url}</link>`)); }
});
test("ids are not repeated, and every control and picture has a name", () => {
  for (const { file, doc } of pages) {
    const ids = [...doc.querySelectorAll("[id]")].map((e) => e.id); assert.equal(new Set(ids).size, ids.length, file);
    for (const el of doc.querySelectorAll("button, a[href]")) assert.ok(el.textContent.trim() || el.getAttribute("aria-label") || el.querySelector("img[alt]:not([alt=''])"), `${file}: ${el.outerHTML.slice(0, 90)}`);
    for (const el of doc.querySelectorAll("input, select")) assert.ok(el.closest("label") || doc.querySelector(`label[for="${el.id}"]`), `${file}: ${el.outerHTML.slice(0, 90)}`);
    for (const img of doc.querySelectorAll("img")) { assert.ok(img.hasAttribute("alt"), file); assert.ok(img.getAttribute("width") && img.getAttribute("height"), file); }
    for (const id of doc.querySelectorAll("[aria-describedby]")) assert.ok(doc.getElementById(id.getAttribute("aria-describedby")), file);
  }
});
test("the pages keep the strict security policy: no inline styles, scripts or outside files", () => {
  for (const { file, doc } of pages) { assert.equal(doc.querySelectorAll("[style], style, script:not([src]):not([type='application/ld+json'])").length, 0, file); for (const el of doc.querySelectorAll("script[src], link[rel='stylesheet'], img")) assert.ok(!/^(https?:)?\/\//.test(el.getAttribute("src") ?? el.getAttribute("href")), file); for (const el of doc.querySelectorAll("*")) for (const a of el.attributes) assert.ok(!a.name.startsWith("on"), file); }
});
test("consent starts empty and says exactly what the database remembers", () => {
  const { doc } = pages.find((p) => p.file === "dist/index.html"), box = doc.getElementById("consent"), consent = JSON.parse(read("src/consent.json")); assert.ok(!box.hasAttribute("checked")); assert.ok(box.required); assert.equal(box.closest("label").textContent.trim(), consent.versions[consent.current]); assert.ok(read("dist/privacy.html").includes(consent.versions[consent.current]));
});
test("scripts keep only the one choice that the privacy page names", () => {
  const code = files("src/client").map(read).join("\n"); assert.equal(code.match(/localStorage\.setItem/g).length, 1); assert.ok(!/document\.cookie|sessionStorage|indexedDB|sendBeacon/.test(code)); assert.equal(code.match(/\bfetch\(/g).length, 1); assert.match(read("dist/privacy.html"), /Pause drawings/);
});
test("text colors are readable on both papers", () => {
  const light = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }, ratio = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); }, c = (n) => tokens.plain[n].$value;
  for (const words of ["ink", "pencil", "blue", "blue-deep", "stop", "go"]) for (const paper of ["paper", "slip"]) assert.ok(ratio(c(words), c(paper)) >= 4.5, `${words} on ${paper}`);
});
test("the first view stays light", () => {
  const { doc } = pages.find((p) => p.file === "dist/index.html"), size = (path) => readFileSync("dist" + path), zipped = (path) => gzipSync(size(path)).length, scripts = files("dist/assets/js").reduce((n, f) => n + gzipSync(readFileSync(f)).length, 0);
  const first = gzipSync(read("dist/index.html")).length + [...doc.querySelectorAll('link[rel="stylesheet"]')].reduce((n, l) => n + zipped(l.getAttribute("href")), 0) + scripts + size(doc.querySelector(".hero-map img").getAttribute("src")).length + size("/fonts/hammersmith-one.woff2").length + size("/fonts/cabin.woff2").length + built.filter((f) => /paper\.\w+\.webp/.test(f)).reduce((n, f) => n + statSync(f).size, 0);
  assert.ok(scripts < 100e3, `scripts ${scripts}`); assert.ok(first < 500e3, `first view ${first}`); for (const f of built.filter((f) => /\.(webp|jpg|png)$/.test(f))) assert.ok(statSync(f).size < 200e3, f);
});
test("security.txt is current", () => { const at = Date.parse(read("dist/.well-known/security.txt").match(/Expires: (.+)/)[1]); assert.ok(at > Date.now() + 30 * 864e5 && at < Date.now() + 366 * 864e5); });
test("the kit opens, and its license note comes first", () => {
  const zip = readFileSync("dist/windowseat-kit.zip"); assert.equal(zip.readUInt32LE(0), 0x04034b50); assert.equal(zip.subarray(30, 46).toString(), "READ-ME-FIRST.md"); assert.equal(zip.readUInt32LE(zip.length - 22), 0x06054b50); assert.equal(zip.readUInt16LE(zip.length - 12), 18);
});
test("no private address or reference file slipped in", () => { for (const f of built) { assert.ok(!/\.(mp4|mov|webm)$/i.test(f) && !/reel|contact-sheet/i.test(f), f); if (/\.(html|js|txt|json|xml|css)$/.test(f)) assert.ok(!/@gmail\.com|instagram/i.test(read(f)), f); } });
test("the paper and every still picture are neutral, with no yellow or cream left", async () => {
  const { createCanvas, loadImage } = await import("@napi-rs/canvas"), css = files("src/styles").map(read).join("\n"), corner = async (file) => { const img = await loadImage(readFileSync(file)), c = createCanvas(img.width, img.height), x = c.getContext("2d"); x.drawImage(img, 0, 0); return x.getImageData(0, 0, img.width, img.height); };
  for (const [name, t] of Object.entries(tokens.plain)) if (["paper", "slip", "tint"].includes(name)) { const [r, , b] = [1, 3, 5].map((i) => parseInt(t.$value.slice(i, i + 2), 16)); assert.ok(b >= r && b - r < 8, name); }
  for (const hex of css.match(/#[0-9a-f]{6}\b/gi) ?? []) { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); assert.ok(r < 200 || b >= r - 2, `${hex} is warm`); assert.ok(g >= 0); }
  for (const file of built.filter((f) => /\.(webp|jpg|png)$/.test(f))) {
    const { data } = await corner(file); let warm = 0, light = 0, sum = 0;
    // Look only at bare paper: nearly white dots. Their red and blue must agree.
    for (let i = 0; i < data.length; i += 4 * 7) { const [r, g, b, a] = data.subarray(i, i + 4); if (a > 250 && Math.min(r, g, b) > 236) { light++; sum += r - b; if (r - b > 9) warm++; } }
    assert.ok(light > 100, file); assert.ok(Math.abs(sum / light) < 1.2 && warm / light < 0.02, `${file}: ${(sum / light).toFixed(2)}, ${warm} of ${light}`);
  }
});
