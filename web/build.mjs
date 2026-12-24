// Builds dist/ from src/ and public/. Run it with npm run build.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { crc32 } from "node:zlib";
import * as esbuild from "esbuild";
import * as shape from "./src/shapes.mjs";
import { LINES } from "./src/art/world.mjs";
import { SCENES } from "./src/art/scenes.mjs";
import { CAROUSELS, POSTERS, SHAPES } from "./src/art/posters.mjs";
import { score } from "./src/score.mjs";

process.chdir(import.meta.dirname);
const read = (path) => readFileSync(path, "utf8"), json = (path) => JSON.parse(read(path));
const site = json("src/site.json"), consent = json("src/consent.json"), agreed = consent.versions[consent.current];
const esc = (text) => String(text).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const put = (path, body) => { mkdirSync(path.replace(/\/[^/]*$/, ""), { recursive: true }); writeFileSync(path, body); };
rmSync("dist", { recursive: true, force: true });

// Every file under /assets carries its own fingerprint, so browsers can keep it for a year.
const names = {};
function asset(name, body) {
  const dot = name.lastIndexOf("."), hash = createHash("sha256").update(body).digest("hex").slice(0, 10), path = `/assets/${name.slice(0, dot)}.${hash}${name.slice(dot)}`;
  put("dist" + path, body); return (names["/assets/" + name] = path);
}
const named = (text) => text.replace(/\/assets\/[\w-]+(?:\/[\w-]+)*\.(?:webp|svg|png)\b/g, (path) => names[path] ?? fail(`${path} does not exist`));
function fail(why) { throw new Error(why); }
for (const entry of readdirSync("public/assets", { recursive: true, withFileTypes: true })) if (entry.isFile()) { const file = `${entry.parentPath}/${entry.name}`.replaceAll("\\", "/"); asset(file.slice("public/assets/".length), readFileSync(file)); }
cpSync("public/fonts", "dist/fonts", { recursive: true });
cpSync("public/og", "dist/og", { recursive: true });
cpSync("public/touch-icon.png", "dist/touch-icon.png");
asset("wordmark.svg", shape.wordmark());
put("dist/icon.svg", shape.markSmall()); asset("mark-small.svg", shape.markSmall()); asset("mark.svg", shape.mark());

// Styles. tokens.json is the only place a value is set.
const tokens = Object.entries(json("src/tokens.json")).flatMap(([group, list]) => Object.entries(list).map(([name, t]) => ({
  group, name, type: t.$type, use: t.$description, value: Array.isArray(t.$value) ? `cubic-bezier(${t.$value.join(", ")})` : t.$value.replace(/^\{\w+\.(.+)\}$/, "var(--$1)") })));
const tokenCss = ":root {\n" + tokens.map((t) => `  --${t.name}: ${t.value};`).join("\n") + "\n}\n";
const picture = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg).replace(/%20/g, " ").replace(/%3D/g, "=").replace(/%3A/g, ":").replace(/%2F/g, "/")}")`;
const madeCss = `:root { ${Object.entries(shape.CONTROLS).map(([name, look]) => `--pen-${name}: ${picture(shape.outline(look))};`).join(" ")} --rule: ${picture(shape.rule())}; --frame: ${picture(shape.frame())}; --track: ${picture(shape.track())}; --siding: ${picture(shape.siding())}; --stop-ring: ${picture(shape.stopRing())}; --stop-shut: ${picture(shape.stopShut())}; --dash: ${picture(shape.dash())}; }\n`;
async function css(name, before = "") {
  const { code } = await esbuild.transform(before + read(`src/styles/${name}.css`), { loader: "css", minify: true, target: ["chrome111", "safari16.4", "firefox115"] });
  return asset(`${name}.css`, named(code));
}
const posts = readdirSync("src/posts").map((file) => ({ slug: file.slice(0, -5), ...load("src/posts/" + file) })).sort((a, b) => b.date.localeCompare(a.date) || order(a) - order(b));
function order(post) { return ["seat", "count", "signal", "pens"].indexOf(post.art); }
const glide = posts.map((p) => `.art-${p.art}{view-transition-name:art-${p.art}}`).join("");
const sheets = { base: await css("base", tokenCss + madeCss), home: await css("home"), blog: await css("blog", glide), design: await css("design"), shots: await css("shots") };

// Scripts. Each page loads the small main file, which brings in only what that page has.
const bundle = await esbuild.build({ entryPoints: ["src/client/main.mjs"], bundle: true, splitting: true, format: "esm", minify: true, target: ["es2022"], outdir: "dist/assets/js", entryNames: "[name].[hash]", chunkNames: "[name].[hash]", metafile: true, legalComments: "none" });
const main = "/" + Object.entries(bundle.metafile.outputs).find(([, o]) => o.entryPoint === "src/client/main.mjs")[0].slice(5);

// Pages start with a JSON comment.
function load(path) {
  const [, head, body] = read(path).match(/^<!--\s*(\{.*\})\s*-->\s*([\s\S]*)$/) ?? fail(path + " must start with a JSON comment");
  return { ...JSON.parse(head), body };
}
const fillIn = (html, data) => html.replace(/{{(\w+)}}/g, (_, key) => data[key] ?? fail(`Nothing to put in {{${key}}}`));
const day = (iso) => `<time datetime="${iso}">${new Intl.DateTimeFormat("en-US", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(iso))}</time>`;
const links = (list, here = "") => list.map(([href, label]) => `<a href="${href}"${href === here ? ' aria-current="page"' : ""}>${esc(label)}</a>`).join("");
const ACCENT = { seat: "red", count: "blue", signal: "green", pens: "plum" };
const art = (post, more = "") => `<img src="/assets/${post.art}.webp" width="1200" height="800" alt="${more ? "" : esc(SCENES[post.art].alt)}"${more} />`;
const checks = json("src/checks.json"), result = score(checks), signs = { pass: "Passed", fail: "To fix", untested: "Not tested", "n/a": "Does not apply" };
const colors = tokens.filter((t) => t.type === "color" && t.value.startsWith("#"));
const options = (first) => [...colors].sort((a, b) => (b.name === first) - (a.name === first)).map((c) => `<option value="${c.value}">${c.name}</option>`).join("");
// The Shots page. Without a script every shape is on the page, and each picture opens as it is.
const forms = [["landscape", "Landscape", 960, 540], ["portrait", "Portrait", 540, 960], ["square", "Square", 640, 640]], slideSize = { landscape: [800, 450], portrait: [360, 640], square: [480, 480] };
const saver = (job, title, label, small = false) => `<button class="tool save" type="button" data-shot="${esc(JSON.stringify(job))}" data-title="${esc(title)}">${small ? "Save" : label}<span class="hidden-words"> ${esc(title)}</span></button>`;
const shotPanels = forms.map(([shape, label, w, h]) => `<section class="shot-panel" id="${shape}" role="tabpanel" aria-label="${label}"><h2>${label}</h2><div class="shot-grid is-${shape}">${POSTERS.map((p, i) => `<figure class="shot"><img src="/assets/shots/${p.id}-${shape}.webp" width="${w}" height="${h}" alt="${esc(`Poster. ${p.words}`)}"${i > 1 ? ' loading="lazy"' : ""} /><figcaption><b>${esc(p.name)}</b>${saver({ id: p.id, shape }, `${p.name}, ${label.toLowerCase()}`, "Save", true)}<a class="shot-open" href="/assets/shots/${p.id}-${shape}.webp">Open</a></figcaption></figure>`).join("")}</div></section>`).join("\n  ") +
  `<section class="shot-panel" id="carousel" role="tabpanel" aria-label="Carousel"><h2>Carousel</h2>${CAROUSELS.map((c) => `<div class="strip-set"><h3>${esc(c.name)}</h3><p>${esc(c.about)}</p>${forms.map(([shape, label]) => `<div class="strip is-${shape}"><div class="strip-top"><h4>${label}</h4>${saver({ id: c.id, shape, slide: "all" }, `${c.name}, ${label.toLowerCase()}, all five slides`, "Save all five")}</div><div class="slides" tabindex="0" role="group" aria-label="${esc(c.name)}, ${label.toLowerCase()}. Scroll sideways to see five slides.">${c.slides.map((words, i) => `<div class="slide"><img src="/assets/shots/${c.id}-${shape}-${i + 1}.webp" width="${slideSize[shape][0]}" height="${slideSize[shape][1]}" alt="${esc(`Slide ${i + 1}. ${words}`)}" loading="lazy" />${saver({ id: c.id, shape, slide: i }, `${c.name}, ${label.toLowerCase()}, slide ${i + 1}`, "Save", true)}</div>`).join("")}</div></div>`).join("")}</div>`).join("")}</section>`;
if (Object.keys(SHAPES).join() !== forms.map(([s]) => s).join()) fail("The Shots page and src/art/posters.mjs name different shapes.");
const shared = {
  shotPanels, shotTabs: [...forms, ["carousel", "Carousel"]].map(([id, label], i) => `<button type="button" role="tab" id="tab-${id}" aria-controls="${id}" aria-selected="${i ? "false" : "true"}"${i ? ' tabindex="-1"' : ""}><i class="is-${id}" aria-hidden="true"></i>${label}</button>`).join(""), closeIcon: shape.close,
  email: site.email, source: site.source, owner: site.owner, ownerUrl: site.ownerUrl, consent: esc(agreed), updated: `Updated ${day(site.updated)}`,
  wordmark: '<img src="/assets/wordmark.svg" width="1026" height="194" alt="Windowseat" />', mark: '<img src="/assets/mark.svg" width="64" height="64" alt="The Windowseat mark" />',
  ...Object.fromEntries(Object.values(SCENES).map((s) => [s.name + "Alt", esc(s.alt)])), plusIcon: shape.plus, minusIcon: shape.minus, againIcon: shape.again, bufferIcon: shape.buffer(), askIcon: shape.ask(),
  tick: shape.tick, cross: shape.cross,
  picker: LINES.filter((l) => !l.far && !l.twin && l.id !== "long").map((l) => `<li><button type="button" data-follow="${l.id}">${shape.carriage(l.color)}${l.name}</button></li>`).join(""),
  latest: posts.slice(0, 3).map((p) => `<a href="/blog/${p.slug}">${art(p, ' loading="lazy"')}<h3>${esc(p.title)}</h3><p>${esc(p.summary)}</p></a>`).join(""),
  stories: posts.map((p, i) => `<article class="story"><a href="/blog/${p.slug}"><div class="story-art art-${p.art}">${art(p, i > 1 ? ' loading="lazy"' : ' fetchpriority="auto"')}</div><div class="story-words"><p class="note">${esc(p.topic)} · ${day(p.date)}</p><h2>${esc(p.title)}</h2><p>${esc(p.summary)}</p><span class="story-read">Read the note</span></div></a></article>`).join(""),
  questions: json("src/questions.json").map(([q, a]) => `<details><summary>${esc(q)}<i aria-hidden="true"></i></summary><p>${esc(a)}</p></details>`).join(""),
  swatches: colors.map((c, i) => `<li class="swatch">${shape.dab(c.value, i + 3)}<b>${c.name}<span>${c.value}</span></b><p class="note">${esc(c.use)}</p><button class="copy" type="button" data-copy="${c.value}"><span class="copy-word">Copy</span><span class="hidden-words"> ${c.name}</span></button></li>`).join(""),
  frontColors: options("ink"), backColors: options("paper"),
  parts: shape.parts().map(([name, svg]) => `<li class="part">${svg.replace("<svg ", '<svg aria-hidden="true" ')}<b>${name}</b><button class="copy" type="button" data-copy="${esc(svg)}" data-name="${name}"><span class="copy-word">Copy</span><span class="hidden-words"> ${name}</span></button></li>`).join(""),
  spaces: tokens.filter((t) => t.group === "space").map((t, i) => `<div><b>${t.name}</b><div>${shape.bar([8, 16, 24, 40, 64, 144][i])}<small>${esc(t.value)}. ${esc(t.use)}</small></div></div>`).join(""),
  tokens: tokens.map((t) => `<button type="button" data-copy="var(--${t.name})"><b>${t.name}</b><span>${esc(t.value)}</span></button>`).join(""), tokenCount: tokens.length,
  score: `<p class="score">${result.total}<small> out of 100</small></p><p><b>${result.band}.</b> ${result.pass} passed, ${result.fail} to fix, ${result.untested} not tested. Checked ${day(checks.reviewed)}.</p><div class="checks">${result.rows.map((g) => `<details><summary>${esc(g.name)}<span>${g.points} of ${g.weight}</span></summary><ul>${g.checks.map((c) => `<li><b>${esc(c.what)}</b><small>${signs[c.status]}.${c.evidence ? ` ${esc(c.evidence)}` : ""}</small></li>`).join("")}</ul></details>`).join("")}</div>`,
};
// A link to another site opens in a new tab and says so. Links to our own sites stay here.
// The comments stop Cloudflare from swapping email links for a script that our security policy blocks.
const outward = (html) => html.replace(/<a href="mailto:[^>]*>[\s\S]*?<\/a>/g, "<!--email_off-->$&<!--/email_off-->").replace(/<a ([^>]*?href="https?:\/\/([^"/?#]+)[^>]*)>([\s\S]*?)<\/a>/g, (all, start, host, words) => /(^|\.)(gattyworks\.com|abhiigatty\.com)$/.test(host) ? all : `<a ${start} target="_blank" rel="noopener">${words}<span class="hidden-words"> (opens in a new tab)</span></a>`);
const layout = read("src/layout.html"), pages = [];
function page(path, meta, body) {
  const url = site.origin + (path === "index" ? "/" : "/" + path), here = "/" + path, og = `/og/${meta.og ?? path}.jpg`, preview = existsSync("public" + og) ? og : "/og/index.jpg";
  const schema = { "@context": "https://schema.org", "@type": "WebPage", name: meta.title, description: meta.description, url, publisher: { "@type": "Organization", name: site.owner, url: site.ownerUrl }, ...meta.schema };
  const html = fillIn(layout, { ...shared, title: esc(meta.title), description: esc(meta.description), canonical: url, kind: meta.kind ?? "website", robots: meta.hidden ? '<meta name="robots" content="noindex" />' : "",
    preview: site.origin + preview, previewAlt: "A hand drawn train on a paper railway map, with the name Windowseat.", canvas: colors.find((c) => c.name === "paper").value, displayFont: "/fonts/hammersmith-one.woff2",
    styles: ["base", ...(meta.styles ?? [])].map((s) => `<link rel="stylesheet" href="${sheets[s]}" />`).join("\n    "), scripts: `<script type="module" src="${main}"></script>`,
    schema: JSON.stringify(schema).replaceAll("<", "\\u003c"), bodyClass: meta.bodyClass ?? "", nav: links(site.nav, here), menuLinks: links([["/", "Home"], ...site.nav, ["/#wishlist", "Wishlist"]], here === "/index" ? "/" : here).replace(/<a /g, "<li><a ").replace(/<\/a>/g, "</a></li>"), policies: links(site.policies, here), main: fillIn(body, shared) });
  put(`dist/${path}.html`, named(outward(html)).replace(/\n\s*\n/g, "\n"));
  if (!meta.hidden) pages.push({ path, url, ...meta });
}
// Every policy page opens with a drawing of its subject, and lists its neighbors as stops on one line.
function policy(path, { policy: name, accent }, body) {
  const [, head, rest] = body.match(/^([\s\S]*?<p class="lead">[\s\S]*?<\/p>)([\s\S]*)$/) ?? fail(path + " needs a lead");
  const [w, h] = SCENES[name].size;
  return `<main id="content" class="page wrap in-${accent}"><div class="policy-head"><div>${head}</div><div class="scene policy-art" data-scene="${name}"><img src="/assets/${name}.webp" width="${w * 2}" height="${h * 2}" alt="${esc(SCENES[name].alt)}" /></div></div>
    <div class="policy"><nav class="policy-list" aria-label="Policies"><ul class="stops">${links(site.policies, "/" + path).replace(/<a /g, "<li><a ").replace(/<\/a>/g, "</a></li>")}</ul></nav><article class="prose">${rest}</article></div></main>`;
}
for (const file of readdirSync("src/pages").sort((a, b) => (b === "index.html") - (a === "index.html") || a.localeCompare(b))) {
  const path = file.slice(0, -5), { body, ...meta } = load("src/pages/" + file);
  page(path, meta, meta.policy ? policy(path, meta, body) : body);
}
for (const post of posts) {
  const index = [], body = post.body.replace(/<h2>([\s\S]*?)<\/h2>/g, (_, text) => { const id = text.toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); index.push([`#${id}`, text]); return `<h2 id="${id}">${text}</h2>`; });
  page("blog/" + post.slug, { title: `${post.title} · Windowseat`, description: post.summary, kind: "article", og: post.art, styles: ["blog"], schema: { "@type": "BlogPosting", headline: post.title, datePublished: post.date, author: { "@type": "Organization", name: site.owner, url: site.ownerUrl }, image: `${site.origin}/og/${post.art}.jpg` } },
    `<main id="content" class="page wrap article in-${ACCENT[post.art]}"><a class="back" href="/blog">All notes</a><div class="article-head"><h1>${esc(post.title)}</h1><p class="note">${esc(post.topic)} · ${day(post.date)}</p></div>
    <div class="scene article-art art-${post.art}" data-scene="${post.art}">${art(post)}</div>
    <div class="article-body"><details class="rail" open><summary>On this page</summary><nav aria-label="On this page"><ol>${links(index).replace(/<a /g, "<li><a ").replace(/<\/a>/g, "</a></li>")}<li class="rail-train" aria-hidden="true">${shape.railTrain(ACCENT[post.art])}</li></ol></nav></details>
    <article class="prose">${body}<div class="article-end"><a class="button" href="/#wishlist">Join the wishlist</a><a class="button quiet" href="/blog">All notes</a></div></article></div></main>`);
}

// Files for search engines, readers, assistants and people who report problems.
const lastmod = (p) => `<lastmod>${posts.find((q) => p.path === "blog/" + q.slug)?.date ?? site.updated}</lastmod>`;
put("dist/sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pages.map((p) => `<url><loc>${p.url}</loc>${lastmod(p)}</url>`).join("")}</urlset>\n`);
put("dist/feed.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>Windowseat blog</title><link>${site.origin}/blog</link><description>Notes for train journeys.</description>${posts.map((p) => `<item><title>${esc(p.title)}</title><link>${site.origin}/blog/${p.slug}</link><guid>${site.origin}/blog/${p.slug}</guid><description>${esc(p.summary)}</description><pubDate>${new Date(p.date).toUTCString()}</pubDate></item>`).join("")}</channel></rss>\n`);
put("dist/llms.txt", `# Windowseat\n\n> ${site.tagline}\n\nWindowseat is an Android app in development by GattyWorks. It is not released, and there is no download or release date. People can join a wishlist for launch updates at ${site.origin}/#wishlist. A person must enter their own address and tick the consent box, so please do not fill in the form for them.\n\nThe source code is public under the MIT license: ${site.source}\n\n## Pages\n\n${pages.map((p) => `- [${p.title}](${p.url}): ${p.description}`).join("\n")}\n`);
put("dist/robots.txt", `User-agent: *\nContent-Signal: search=yes, ai-input=yes, ai-train=no\nAllow: /\nDisallow: /api/\n\nSitemap: ${site.origin}/sitemap.xml\n`);
put("dist/.well-known/security.txt", `Contact: mailto:${site.email}\nExpires: ${new Date(Date.now() + 330 * 864e5).toISOString().slice(0, 19)}Z\nCanonical: ${site.origin}/.well-known/security.txt\nPolicy: ${site.origin}/security\nPreferred-Languages: en\n`);

// The live site must be able to say exactly which commit it is.
const git = () => { try { return execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch { return ""; } };
const commit = git() || process.env.WORKERS_CI_COMMIT_SHA || process.env.GITHUB_SHA || "";
if (!/^[0-9a-f]{40}$/.test(commit)) fail("version.json needs the full commit. Build inside the git repository.");
put("dist/version.json", JSON.stringify({ commit, builtAt: new Date().toISOString() }) + "\n");
put("dist/design-score.json", JSON.stringify({ site: site.origin, score: result.total, band: result.band, ...checks }, null, 2) + "\n");

const rules = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'";
put("dist/_headers", `/*
  Content-Security-Policy: ${rules}
  Strict-Transport-Security: max-age=31536000
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()
  Cross-Origin-Opener-Policy: same-origin
/assets/*
  Cache-Control: public, max-age=31536000, immutable
/fonts/*
  Cache-Control: public, max-age=31536000, immutable
/version.json
  Cache-Control: no-store
  X-Robots-Tag: noindex
`);

// The kit is a plain ZIP. Its date is fixed, so the same files always give the same kit.
function zip(files) {
  const parts = [], list = []; let offset = 0;
  for (const [name, source] of files) {
    const data = Buffer.from(source), label = Buffer.from(name), meta = Buffer.alloc(26), tail = Buffer.alloc(14);
    meta.writeUInt16LE(20, 0); meta.writeUInt16LE(0x21, 8); meta.writeUInt32LE(crc32(data), 10); meta.writeUInt32LE(data.length, 14); meta.writeUInt32LE(data.length, 18); meta.writeUInt16LE(label.length, 22); tail.writeUInt32LE(offset, 10);
    parts.push(Buffer.from("PK\x03\x04"), meta, label, data); list.push(Buffer.from("PK\x01\x02\x14\x00"), meta, tail, label); offset += 30 + label.length + data.length;
  }
  const index = Buffer.concat(list), end = Buffer.alloc(22);
  end.write("PK\x05\x06", "latin1"); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(index.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...parts, index, end]);
}
put("dist/windowseat-kit.zip", zip([["READ-ME-FIRST.md", read("src/kit.md")], ["windowseat-name.svg", shape.wordmark(3)], ["windowseat-mark.svg", shape.mark()], ...shape.parts().map(([name, svg]) => [`shapes/${name.toLowerCase()}.svg`, svg]),
  ["pen.mjs", read("src/art/ink.mjs")], ["tokens.json", read("src/tokens.json")], ["tokens.css", tokenCss], ["DESIGN.md", read("DESIGN.md")], ...readdirSync("public/fonts").map((f) => ["fonts/" + f, readFileSync("public/fonts/" + f)])]));
console.log(`Built ${pages.length} public pages from ${commit.slice(0, 7)}.`);
