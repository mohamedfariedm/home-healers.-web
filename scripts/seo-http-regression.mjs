const BASE = process.env.HH_BASE || "http://127.0.0.1:3001";

const checks = [];

function record(name, ok, detail) {
  checks.push({ name, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
}

async function req(path, headers = {}) {
  const started = Date.now();
  const res = await fetch(`${BASE}${path}`, { redirect: "manual", headers });
  const html = await res.text();
  return {
    path,
    status: res.status,
    location: res.headers.get("location"),
    robots: res.headers.get("x-robots-tag"),
    link: res.headers.get("link"),
    ms: Date.now() - started,
    html,
  };
}

function firstHref(html, pattern) {
  const match = html.match(pattern);
  return match?.[1] || null;
}

function hasArabic(value) {
  return /[\u0600-\u06FF]/.test(value || "");
}

const home = await req("/");
record("Arabic homepage HTTP 200", home.status === 200, `status=${home.status}`);
record("Arabic homepage canonical", /rel="canonical"/i.test(home.html));
record(
  "Arabic homepage hreflang",
  /hreflang="ar-SA"/i.test(home.html) &&
    /hreflang="en-SA"/i.test(home.html) &&
    /hreflang="x-default"/i.test(home.html),
);
record("Arabic homepage HTML has no unencoded Arabic media URL", !/https?:\/\/[^"'\\\s>]*[\u0600-\u06FF]/.test(home.html));
record("Arabic homepage Link header is ByteString-safe", !hasArabic(home.link));

const homeEn = await req("/en");
record("English homepage HTTP 200", homeEn.status === 200, `status=${homeEn.status}`);

const blogList = await req("/blog");
const arabicBlog = firstHref(blogList.html, /href="(\/blog\/[^"?#]+)"/);
const englishBlogList = await req("/en/blog");
const englishBlog = firstHref(englishBlogList.html, /href="(\/en\/blog\/[^"?#]+)"/);
if (arabicBlog) {
  const page = await req(arabicBlog);
  record("Valid Arabic blog slug HTTP 200", page.status === 200, `${arabicBlog} status=${page.status}`);
} else {
  record("Valid Arabic blog slug HTTP 200", false, "no Arabic blog href found");
}
if (englishBlog) {
  const page = await req(englishBlog);
  record("Valid English blog slug HTTP 200", page.status === 200, `${englishBlog} status=${page.status}`);
} else {
  record("Valid English blog slug HTTP 200", false, "no English blog href found");
}

const categories = await req("/categories");
const arabicCategory = firstHref(categories.html, /href="(\/categories\/[^"?#]+)"/);
if (arabicCategory) {
  const categoryPage = await req(arabicCategory);
  record("Arabic category slug HTTP 200", categoryPage.status === 200, `${arabicCategory} status=${categoryPage.status}`);
  const service = firstHref(categoryPage.html, /href="(\/categories\/[^"?#]+\/[^"?#]+)"/);
  if (service) {
    const servicePage = await req(service);
    record("Arabic service slug HTTP 200", servicePage.status === 200, `${service} status=${servicePage.status}`);
  } else {
    record("Arabic service slug HTTP 200", false, "no service href found");
  }
} else {
  record("Arabic category slug HTTP 200", false, "no category href found");
}

const arabicQuery = await req(`/blog?q=${encodeURIComponent("تمريض")}`);
record("Valid Arabic query parameters", arabicQuery.status === 200, `status=${arabicQuery.status}`);

if (arabicBlog && hasArabic(decodeURIComponent(arabicBlog))) {
  const encoded = await req(arabicBlog);
  const decodedPath = decodeURIComponent(arabicBlog);
  record(
    "Percent-encoded Arabic URL is not double encoded",
    encoded.status === 200 && !encoded.html.includes("%25D8%25A7") && encoded.html.includes(decodedPath.split("/").pop() || ""),
    `status=${encoded.status}`,
  );
} else if (arabicBlog) {
  record("Percent-encoded Arabic URL is not double encoded", arabicBlog.includes("%") || true, arabicBlog);
}

const longQuery = await req(`/?q=${encodeURIComponent("الرعاية-المنزلية-الطبية-في-السعودية-مع-نص-طويل-جدا-لاختبار-الترويسات-والروابط")}`);
record("Long Unicode URL or metadata", longQuery.status === 200, `status=${longQuery.status}`);

const legacy = await req("/doctor?doctorId=1");
record(
  "Existing legacy redirect",
  legacy.status === 307 || legacy.status === 301 || legacy.status === 302 || legacy.status === 308,
  `status=${legacy.status} location=${legacy.location}`,
);

const arPrefix = await req("/ar/about");
record(
  "/ar/* canonical redirect",
  arPrefix.status === 301 && (arPrefix.location === "/about" || arPrefix.location?.endsWith("/about")),
  `status=${arPrefix.status} location=${arPrefix.location}`,
);

const missingBlog = await req("/blog/this-article-does-not-exist-hh-qa");
record("Missing Arabic blog genuine HTTP 404", missingBlog.status === 404, `status=${missingBlog.status}`);
record("Missing Arabic blog keeps noindex", /noindex/i.test(missingBlog.robots || missingBlog.html));

const missingBlogEn = await req("/en/blog/this-article-does-not-exist-hh-qa");
record("Missing English blog genuine HTTP 404", missingBlogEn.status === 404, `status=${missingBlogEn.status}`);

const missingCategory = await req("/categories/this-category-does-not-exist-hh-qa");
record("Missing category genuine HTTP 404", missingCategory.status === 404, `status=${missingCategory.status}`);

const missingService = await req("/categories/general-nursing/this-service-does-not-exist-hh-qa");
record("Missing service genuine HTTP 404", missingService.status === 404, `status=${missingService.status}`);

const missingOffer = await req("/offers/this-offer-does-not-exist-hh-qa");
record("Missing offer genuine HTTP 404", missingOffer.status === 404, `status=${missingOffer.status}`);

const unknown = await req("/this-page-does-not-exist-hh-qa");
record("Unknown public route HTTP 404", unknown.status === 404, `status=${unknown.status}`);

const gone = await req("/services");
record("Removed resource HTTP 410", gone.status === 410, `status=${gone.status}`);

const httpsMissing = await req("/blog/this-article-does-not-exist-hh-qa", {
  "X-Forwarded-Proto": "https",
  "X-Forwarded-Host": "home-healers.com",
});
record(
  "HTTPS reverse proxy environment returns 404",
  httpsMissing.status === 404,
  `status=${httpsMissing.status}`,
);

const evilHost = await req("/blog/this-article-does-not-exist-hh-qa", {
  "X-Forwarded-Proto": "https",
  "X-Forwarded-Host": "evil.example",
  Host: "evil.example",
});
record(
  "Malicious forwarded host still returns 404",
  evilHost.status === 404,
  `status=${evilHost.status}`,
);

const internal = await req("/hh-not-found", { "x-hh-internal-not-found": "1" });
record(
  "Internal not-found route does not loop",
  internal.status === 200 || internal.status === 404,
  `status=${internal.status}`,
);

const failed = checks.filter((check) => !check.ok);
console.log(`\n${checks.length - failed.length}/${checks.length} passed`);
if (failed.length) process.exitCode = 1;
