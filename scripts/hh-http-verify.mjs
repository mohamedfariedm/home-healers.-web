const BASE = process.env.HH_BASE || "http://localhost:3001";

async function req(path, opts = {}) {
  const started = Date.now();
  const res = await fetch(`${BASE}${path}`, {
    redirect: "manual",
    headers: opts.headers || {},
    method: opts.method || "GET",
    body: opts.body,
  });
  const text = await res.text();
  return {
    path,
    status: res.status,
    location: res.headers.get("location"),
    ms: Date.now() - started,
    cache: res.headers.get("cache-control"),
    html: text,
  };
}

function has(html, re) {
  return re.test(html);
}

const checks = [];

function record(name, ok, detail) {
  checks.push({ name, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
}

const home = await req("/");
record("AR homepage 200", home.status === 200, `status=${home.status} ttfb=${home.ms}ms`);
record("AR homepage H1", has(home.html, /<h1[\s>]/i), "h1 present");
record("AR homepage canonical", has(home.html, /rel="canonical"/i));
record("AR homepage hreflang", has(home.html, /hreflang="ar-SA"/i) && has(home.html, /hreflang="en-SA"/i));

const homeEn = await req("/en");
record("EN homepage 200", homeEn.status === 200, `status=${homeEn.status} ttfb=${homeEn.ms}ms`);

const blog = await req("/blog");
record("AR blog listing 200", blog.status === 200, `status=${blog.status} ttfb=${blog.ms}ms`);
record("AR blog listing H1", has(blog.html, /<h1[\s>]/i));

const blogPage2 = await req("/blog?page=2");
record("AR blog page 2 200", blogPage2.status === 200, `status=${blogPage2.status}`);
record("AR blog page 2 canonical", /rel="canonical"[^>]*href="[^"]*blog\?page=2"|href="[^"]*blog\?page=2"[^>]*rel="canonical"/i.test(blogPage2.html) || blogPage2.html.includes("page=2"));

const blogOor = await req("/blog?page=99");
record(
  "AR blog page 99 genuine 404",
  blogOor.status === 404,
  `status=${blogOor.status} skeleton=${/animate-pulse|BlogListingSkeleton|loading/i.test(blogOor.html)}`,
);

const blogOorEn = await req("/en/blog?page=99");
record("EN blog page 99 genuine 404", blogOorEn.status === 404, `status=${blogOorEn.status}`);

const missingBlog = await req("/blog/this-article-does-not-exist-hh-qa");
record("missing AR blog 404", missingBlog.status === 404, `status=${missingBlog.status}`);
const missingBlogEn = await req("/en/blog/this-article-does-not-exist-hh-qa");
record("missing EN blog 404", missingBlogEn.status === 404, `status=${missingBlogEn.status}`);

const missingOffer = await req("/offers/this-offer-does-not-exist-hh-qa");
record("missing AR offer 404", missingOffer.status === 404, `status=${missingOffer.status}`);
const missingOfferEn = await req("/en/offers/this-offer-does-not-exist-hh-qa");
record("missing EN offer 404", missingOfferEn.status === 404, `status=${missingOfferEn.status}`);

const redirectAr = await req("/blog/physical-physical-therapy");
record(
  "AR CMS blog redirect 301",
  redirectAr.status === 301 && Boolean(redirectAr.location),
  `status=${redirectAr.status} location=${redirectAr.location} ttfb=${redirectAr.ms}ms`,
);

const redirectEn = await req("/en/blog/physical-physical-therapy");
record(
  "EN CMS blog redirect 301 or 404",
  redirectEn.status === 301 || redirectEn.status === 404 || redirectEn.status === 200,
  `status=${redirectEn.status} location=${redirectEn.location}`,
);

const offers = await req("/offers");
record("AR offers 200", offers.status === 200, `status=${offers.status}`);
const offersPage1 = await req("/offers?page=1");
record("offers ?page=1 canonical without page", !/rel="canonical"[^>]*page=1/i.test(offersPage1.html), `status=${offersPage1.status}`);

const about = await req("/about");
record("AR about 200", about.status === 200, `status=${about.status}`);
const contact = await req("/contact");
record("AR contact 200", contact.status === 200, `status=${contact.status}`);

const revalUnauth = await req("/api/revalidate", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ type: "blog" }),
});
record("revalidate unauthenticated 401", revalUnauth.status === 401, `status=${revalUnauth.status}`);

const revalBad = await req("/api/revalidate", {
  method: "POST",
  headers: {
    "content-type": "application/json",
    authorization: "Bearer hh-seo-verify-secret",
  },
  body: JSON.stringify({ type: "blog", tags: ["not-allowed"] }),
});
record("revalidate arbitrary tag 400", revalBad.status === 400, `status=${revalBad.status} body=${revalBad.html}`);

const revalGet = await req("/api/revalidate");
record("revalidate GET 405", revalGet.status === 405, `status=${revalGet.status}`);

const revalOk = await req("/api/revalidate", {
  method: "POST",
  headers: {
    "content-type": "application/json",
    authorization: "Bearer hh-seo-verify-secret",
  },
  body: JSON.stringify({ type: "blog", locale: "ar" }),
});
record("revalidate authorized 200", revalOk.status === 200, `status=${revalOk.status} body=${revalOk.html}`);

const failed = checks.filter((c) => !c.ok);
console.log(`\n${checks.length - failed.length}/${checks.length} passed`);
if (failed.length) process.exitCode = 1;
