const LOCAL = process.env.HH_BASE || "http://localhost:3001";
const PROD = "https://home-healers.com";
const OUT = process.env.HH_CRAWL_OUT || "";
const COMPARE_PROD = process.env.HH_COMPARE_PROD !== "0";

function locToPath(loc) {
  try {
    const url = new URL(loc);
    return `${url.pathname}${url.search}`;
  } catch {
    return loc;
  }
}

function extract(html, re) {
  const m = html.match(re);
  return m ? m[1] : "";
}

function all(html, re) {
  return [...html.matchAll(re)].map((m) => m[1]);
}

function decode(value) {
  return String(value || "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();
}

async function fetchManual(url) {
  const started = Date.now();
  const res = await fetch(url, { redirect: "manual" });
  const html = await res.text();
  return {
    status: res.status,
    location: res.headers.get("location"),
    html,
    ms: Date.now() - started,
  };
}

async function followRedirects(startUrl, maxHops = 5) {
  const hops = [];
  let current = startUrl;
  for (let i = 0; i < maxHops; i += 1) {
    const res = await fetch(current, { redirect: "manual" });
    hops.push({ url: current, status: res.status, location: res.headers.get("location") });
    if (res.status < 300 || res.status >= 400 || !res.headers.get("location")) break;
    current = new URL(res.headers.get("location"), current).toString();
  }
  return hops;
}

function internalPath(href, pageUrl) {
  if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:") || href.startsWith("javascript:")) {
    return null;
  }
  try {
    const url = new URL(href, pageUrl);
    if (url.origin !== new URL(LOCAL).origin && url.hostname !== "home-healers.com" && url.hostname !== "www.home-healers.com") {
      return null;
    }
    if (url.pathname.startsWith("/api") || url.pathname.startsWith("/_next")) return null;
    return `${url.pathname}${url.search}`;
  } catch {
    return null;
  }
}

const sitemapRes = await fetch(`${LOCAL}/sitemap.xml`);
const sitemapXml = await sitemapRes.text();
const locs = [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
console.error(`sitemap status=${sitemapRes.status} urls=${locs.length}`);

const results = [];
const canonicalMap = new Map();
const issues = [];
const internalLinks = new Map();

for (const loc of locs) {
  const path = locToPath(loc);
  const localUrl = `${LOCAL}${path}`;
  let row;
  try {
    const page = await fetchManual(localUrl);
    const html = page.html;
    const title = decode(extract(html, /<title>([^<]*)<\/title>/i));
    const description = decode(
      extract(html, /<meta[^>]+name="description"[^>]+content="([^"]*)"/i)
      || extract(html, /<meta[^>]+content="([^"]*)"[^>]+name="description"/i),
    );
    const canonical = extract(html, /<link[^>]+rel="canonical"[^>]+href="([^"]+)"/i)
      || extract(html, /<link[^>]+href="([^"]+)"[^>]+rel="canonical"/i);
    const robots = extract(html, /<meta[^>]+name="robots"[^>]+content="([^"]*)"/i);
    const h1 = decode(extract(html, /<h1[^>]*>([\s\S]*?)<\/h1>/i).replace(/<[^>]+>/g, ""));
    const hreflang = all(html, /hreflang="([^"]+)"/gi);
    const ogTitle = decode(extract(html, /property="og:title"[^>]+content="([^"]*)"/i)
      || extract(html, /content="([^"]*)"[^>]+property="og:title"/i));
    const ogImage = extract(html, /property="og:image"[^>]+content="([^"]*)"/i)
      || extract(html, /content="([^"]*)"[^>]+property="og:image"/i);
    const twitter = extract(html, /name="twitter:card"[^>]+content="([^"]*)"/i)
      || extract(html, /content="([^"]*)"[^>]+name="twitter:card"/i);
    const jsonLd = html.includes("application/ld+json");
    const nextError = html.includes("__next_error__");
    const ssrText = html.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    row = {
      loc,
      path,
      status: page.status,
      location: page.location,
      title,
      description,
      canonical,
      robots,
      h1,
      hreflang,
      ogTitle,
      ogImage,
      twitter,
      jsonLd,
      nextError,
      ssrChars: ssrText.length,
      ms: page.ms,
    };

    for (const href of all(html, /href="([^"]+)"/gi)) {
      const linked = internalPath(href, localUrl);
      if (!linked) continue;
      if (!internalLinks.has(linked)) internalLinks.set(linked, path);
    }
  } catch (error) {
    row = { loc, path, status: 0, error: String(error) };
  }
  results.push(row);

  if (row.status >= 300 && row.status < 400) {
    const hops = await followRedirects(localUrl);
    issues.push({ type: "redirect", path, status: row.status, location: row.location, hops: hops.length });
    if (hops.length > 2) issues.push({ type: "redirect-chain", path, hops });
  } else if (row.status !== 200) {
    issues.push({ type: "status", path, status: row.status });
  } else {
    if (!row.title) issues.push({ type: "missing-title", path });
    if (!row.description) issues.push({ type: "missing-description", path });
    if (!row.canonical) issues.push({ type: "missing-canonical", path });
    if (!row.h1 && !row.nextError) issues.push({ type: "missing-h1", path });
    if (!row.hreflang.includes("ar-SA") || !row.hreflang.includes("en-SA")) {
      issues.push({ type: "hreflang", path, hreflang: row.hreflang });
    }
    if (!row.ogTitle) issues.push({ type: "missing-og-title", path });
    if (!row.ogImage) issues.push({ type: "missing-og-image", path });
    if (!row.twitter) issues.push({ type: "missing-twitter", path });
    if (!row.jsonLd) issues.push({ type: "missing-jsonld", path });
    if (row.nextError) issues.push({ type: "soft-404", path });
    if (row.ssrChars < 200) issues.push({ type: "thin-ssr", path, ssrChars: row.ssrChars });
    if (row.canonical) {
      const list = canonicalMap.get(row.canonical) || [];
      list.push(path);
      canonicalMap.set(row.canonical, list);
    }
    if (/noindex/i.test(row.robots || "") && !/[?&]page=/.test(path)) {
      issues.push({ type: "noindex", path, robots: row.robots });
    }
  }
}

for (const [canonical, paths] of canonicalMap) {
  if (paths.length > 1) issues.push({ type: "duplicate-canonical", canonical, paths });
}

const brokenLinks = [];
const linkEntries = [...internalLinks.entries()];
for (const [linked, from] of linkEntries) {
  try {
    const res = await fetch(`${LOCAL}${linked}`, { redirect: "manual" });
    if (res.status >= 400) brokenLinks.push({ linked, from, status: res.status });
    if (res.status >= 300 && res.status < 400) {
      const hops = await followRedirects(`${LOCAL}${linked}`);
      if (hops.length > 2) issues.push({ type: "internal-redirect-chain", linked, from, hops });
    }
  } catch (error) {
    brokenLinks.push({ linked, from, error: String(error) });
  }
}
for (const item of brokenLinks) issues.push({ type: "broken-internal-link", ...item });

const trailing = [];
for (const path of ["/", "/blog", "/en", "/en/blog", "/offers", "/about", "/categories", "/contact"]) {
  const slash = path === "/" ? "/en/" : `${path}/`;
  const res = await fetchManual(`${LOCAL}${slash}`);
  trailing.push({ path: slash, status: res.status, location: res.location });
}

const pagination = [];
for (const path of ["/blog", "/en/blog", "/blog?page=2", "/en/blog?page=2"]) {
  const page = await fetchManual(`${LOCAL}${path}`);
  pagination.push({
    path,
    status: page.status,
    hasPage2Link: /href="[^"]*blog\?page=2"/.test(page.html),
    hasPage1Link: /href="[^"]*\/blog"/.test(page.html),
  });
}

const prodCompare = [];
if (COMPARE_PROD) {
  const sample = [
    "/",
    "/en",
    "/blog",
    "/en/blog",
    "/blog?page=2",
    "/offers",
    "/en/offers",
    "/about",
    "/contact",
    "/categories",
    "/blog/physical-physical-therapy",
    "/blog/this-article-should-404-xyz",
    "/offers/this-offer-should-404-xyz",
  ];
  for (const path of sample) {
    const local = await fetchManual(`${LOCAL}${path}`);
    let prod;
    try {
      prod = await fetchManual(`${PROD}${path}`);
    } catch (error) {
      prod = { status: 0, location: String(error) };
    }
    prodCompare.push({
      path,
      localStatus: local.status,
      prodStatus: prod.status,
      localLocation: local.location,
      prodLocation: prod.location,
    });
  }
}

const summary = {
  sitemapUrls: locs.length,
  crawled: results.length,
  uniqueInternalLinks: internalLinks.size,
  statusCounts: results.reduce((acc, row) => {
    acc[row.status] = (acc[row.status] || 0) + 1;
    return acc;
  }, {}),
  issueCounts: issues.reduce((acc, issue) => {
    acc[issue.type] = (acc[issue.type] || 0) + 1;
    return acc;
  }, {}),
  issues: issues.slice(0, 120),
  trailing,
  pagination,
  prodCompare,
  sample: results.slice(0, 5),
};

const json = JSON.stringify(summary, null, 2);
if (OUT) {
  const fs = await import("node:fs");
  fs.writeFileSync(OUT, json);
}
console.log(json);
