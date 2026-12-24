// The score on /design. A group earns its weight times the share of its checks that passed.
// Failed and untested checks earn nothing. "n/a" leaves the sum.
export function score({ groups }) {
  for (const c of groups.flatMap((g) => g.checks)) {
    if (!["pass", "fail", "untested", "n/a"].includes(c.status)) throw Error(`checks.json: "${c.what}" has an unknown status`);
    if (c.status !== "untested" && !c.evidence) throw Error(`checks.json: "${c.what}" needs evidence`);
  }
  const tenth = (n) => Math.round(n * 10) / 10;
  const rows = groups.map((g) => { const used = g.checks.filter((c) => c.status !== "n/a"), weight = used.length ? g.weight : 0; return { ...g, weight, points: weight ? (weight * used.filter((c) => c.status === "pass").length) / used.length : 0 }; });
  const sum = (key) => rows.reduce((n, g) => n + g[key], 0), total = tenth((100 * sum("points")) / (sum("weight") || 1));
  const count = (status) => groups.flatMap((g) => g.checks).filter((c) => c.status === status).length;
  const band = total >= 95 ? "Exceptional" : total >= 85 ? "Ready" : total >= 70 ? "Good, with gaps" : total >= 50 ? "Needs work" : "Unfinished";
  return { total, band, pass: count("pass"), fail: count("fail"), untested: count("untested"), rows: rows.map((g) => ({ ...g, points: tenth(g.points) })) };
}
