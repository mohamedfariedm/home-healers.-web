import { readFileSync } from "node:fs";

const BASE = process.env.HH_BASE || "http://localhost:3001";
const crawl = JSON.parse(readFileSync(process.env.HH_CRAWL_OUT || `${process.env.TEMP}/hh-sitemap-crawl.json`, "utf8"));
const redirects = (crawl.issues || []).filter((issue) => issue.type === "redirect");

async function head(path) {
  const started = Date.now();
  const res = await fetch(`${BASE}${path}`, { redirect: "manual" });
  return {
    path,
    status: res.status,
    location: res.headers.get("location"),
    ms: Date.now() - started,
  };
}

const rows = [];
for (const issue of redirects) {
  const row = await head(issue.path);
  const ok = row.status === 301 && Boolean(row.location);
  rows.push({ ...row, ok, previousLocation: issue.location });
  console.log(`${ok ? "PASS" : "FAIL"}  ${issue.path} -> ${row.status} ${row.location || ""} (${row.ms}ms)`);
}

const failed = rows.filter((row) => !row.ok);
const faqAr = await head("/faq");
const faqEn = await head("/en/faq");
const physical = await head("/blog/physical-physical-therapy");
const home = await head("/");
const blog = await head("/blog/home-treatment-for-walking-difficulties-in-seniors");

console.log(JSON.stringify({
  tested: rows.length,
  passed: rows.length - failed.length,
  failed,
  faqAr,
  faqEn,
  physical,
  latency: { homeMs: home.ms, blogDetailMs: blog.ms, redirectMs: physical.ms },
}, null, 2));

if (failed.length) process.exitCode = 1;
