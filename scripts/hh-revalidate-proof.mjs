const BASE = process.env.HH_BASE || "http://localhost:3001";
const SECRET = process.env.REVALIDATE_SECRET || "hh-seo-verify-secret";

async function timed(path) {
  const started = Date.now();
  const res = await fetch(`${BASE}${path}`);
  const html = await res.text();
  return { status: res.status, ms: Date.now() - started, bytes: html.length, title: (html.match(/<title>([^<]*)<\/title>/i) || [])[1] || "" };
}

const warm1 = await timed("/blog");
const warm2 = await timed("/blog");
const revalidate = await fetch(`${BASE}/api/revalidate`, {
  method: "POST",
  headers: {
    "content-type": "application/json",
    authorization: `Bearer ${SECRET}`,
  },
  body: JSON.stringify({ type: "blog", locale: "ar" }),
});
const revalidateBody = await revalidate.json();
const after = await timed("/blog");
const warm3 = await timed("/blog");

console.log(JSON.stringify({
  warm1,
  warm2,
  revalidateStatus: revalidate.status,
  revalidateBody,
  afterRevalidate: after,
  warmAfter: warm3,
  contentStillServed: after.status === 200 && after.title.length > 0,
  regeneratedLikely: after.ms > warm2.ms,
}, null, 2));
