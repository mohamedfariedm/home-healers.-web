import assert from "node:assert/strict";
import test from "node:test";
import { buildCanonicalUrl, buildExactSlugAlternates, buildLanguageAlternates, buildLocalizedSlugAlternates, htmlLang, normalizeCanonicalOverride } from "../src/lib/seo/index.ts";
import { toIso8601Date } from "../src/lib/seo/dates.ts";
import { isValidSocialImageUrl, resolveSocialImage } from "../src/lib/seo/social-image.ts";
import {
  isSamePath,
  normalizeRedirectTarget,
  pathnameOf,
  toAbsoluteRedirectUrl,
} from "../src/lib/seo/redirects.ts";
import {
  blogTotalPages,
  isBlogPageOutOfRange,
  paginateBlogArticles,
  parseBlogPage,
} from "../src/lib/seo/blog-pagination.ts";
import { parseRevalidateInput, isAllowedRevalidatePath } from "../src/lib/seo/revalidate.ts";
import { canOptimizeImageSrc, isDataImageUrl } from "../src/lib/safe-image.ts";
import { unwrapDetail } from "../src/lib/slugs.ts";
import { createArticleSchema, createCollectionPageSchema, createFaqPageSchema, createWebPageSchema, renderJsonLd } from "../src/lib/seo/structured-data.ts";
import { blogSlugFromPath, clearBlogRedirectCache, resolveBlogRedirectDestination } from "../src/lib/seo/blog-redirect-lookup.ts";
import { secretsMatch } from "../src/lib/timing-safe-secret.ts";
import { decodeHeaderPath, encodeHeaderPath } from "../src/lib/seo/header-path.ts";
import { internalNotFoundPath, missingPublicResource } from "../src/lib/seo/missing-resource.ts";
import { fillRelatedBlogs } from "../src/lib/public-payload.ts";
import { toSecureMediaUrl } from "../src/lib/image-url.ts";
import { getInternalRenderOrigin } from "../src/lib/seo/internal-origin.ts";
import { notFoundFallbackHtml } from "../src/lib/routing.ts";

test("encodes Arabic pathnames so they can be stored in HTTP headers", () => {
  const arabicPath = "/categories/general-nursing/باقات-التمريض";
  assert.throws(() => new Headers({ "x-hh-pathname": arabicPath }));
  const encoded = encodeHeaderPath(arabicPath);
  assert.doesNotThrow(() => new Headers({ "x-hh-pathname": encoded }));
  assert.equal(decodeHeaderPath(encoded), arabicPath);
  assert.equal(decodeHeaderPath("/en/blog"), "/en/blog");
});

test("builds Arabic unprefixed and English prefixed canonical URLs", () => {
  assert.equal(buildCanonicalUrl("ar", ""), "https://home-healers.com");
  assert.equal(buildCanonicalUrl("ar", "/blog"), "https://home-healers.com/blog");
  assert.equal(buildCanonicalUrl("en", "/blog"), "https://home-healers.com/en/blog");
  assert.equal(buildCanonicalUrl("en", ""), "https://home-healers.com/en");
});

test("emits ar-SA, en-SA, and x-default hreflang alternates", () => {
  const languages = buildLanguageAlternates("/about");
  assert.equal(languages["ar-SA"], "https://home-healers.com/about");
  assert.equal(languages["en-SA"], "https://home-healers.com/en/about");
  assert.equal(languages["x-default"], "https://home-healers.com/about");
  assert.equal(htmlLang("ar"), "ar-SA");
  assert.equal(htmlLang("en"), "en-SA");
});

test("omits hreflang when a translation slug is missing", () => {
  assert.equal(buildExactSlugAlternates("/blog", { ar: "مقال" }), undefined);
  const languages = buildExactSlugAlternates("/blog", { ar: "مقال", en: "article" });
  assert.equal(languages?.["en-SA"], "https://home-healers.com/en/blog/article");
});

test("normalizes canonical overrides and rejects foreign hosts", () => {
  assert.equal(
    normalizeCanonicalOverride("https://home-healers.com/blog?utm_source=x&page=1", "https://home-healers.com/blog"),
    "https://home-healers.com/blog",
  );
  assert.equal(
    normalizeCanonicalOverride("https://evil.example/blog", "https://home-healers.com/blog"),
    "https://home-healers.com/blog",
  );
});

test("builds locale-specific blog hreflang URLs from CMS slugs", () => {
  const languages = buildLocalizedSlugAlternates("/blog", { ar: "مقال", en: "article" }, "fallback");
  assert.equal(languages["ar-SA"], "https://home-healers.com/blog/%D9%85%D9%82%D8%A7%D9%84");
  assert.equal(languages["en-SA"], "https://home-healers.com/en/blog/article");
  assert.equal(languages["x-default"], languages["ar-SA"]);
});

test("emits collection and page schema without invented fields", () => {
  const collection = createCollectionPageSchema({ name: "Blog", url: "https://home-healers.com/blog" });
  assert.equal(collection["@type"], "CollectionPage");
  const contact = createWebPageSchema("ContactPage", { name: "Contact", url: "https://home-healers.com/contact" });
  assert.equal(contact["@type"], "ContactPage");
  const article = createArticleSchema({ headline: "Title", url: "https://home-healers.com/blog/a" });
  assert.equal(article.isPartOf["@type"], "WebSite");
});

test("converts CMS dates to ISO 8601 and rejects invalid values", () => {
  assert.equal(toIso8601Date("19-12-2026"), "2026-12-19T00:00:00+03:00");
  assert.equal(toIso8601Date("2026-12-19"), "2026-12-19T00:00:00+03:00");
  assert.equal(toIso8601Date(""), undefined);
  assert.equal(toIso8601Date("32-13-2026"), undefined);
  assert.equal(toIso8601Date(null), undefined);
});

test("accepts only safe same-site redirects and rejects open redirects", () => {
  assert.equal(normalizeRedirectTarget("/blog/new-slug"), "/blog/new-slug");
  assert.equal(normalizeRedirectTarget("https://home-healers.com/blog/new-slug"), "/blog/new-slug");
  assert.equal(normalizeRedirectTarget("https://www.home-healers.com/en/blog/new-slug"), "/en/blog/new-slug");
  assert.equal(normalizeRedirectTarget("javascript:alert(1)"), null);
  assert.equal(normalizeRedirectTarget("data:text/html,hi"), null);
  assert.equal(normalizeRedirectTarget("//evil.example/phish"), null);
  assert.equal(normalizeRedirectTarget("https://evil.example/phish"), null);
  assert.equal(normalizeRedirectTarget(""), null);
});

test("detects same-path redirects and trailing-slash equivalents", () => {
  assert.equal(isSamePath("/blog/foo", "https://home-healers.com/blog/foo/"), true);
  assert.equal(pathnameOf("https://home-healers.com/blog/foo/"), "/blog/foo");
  assert.equal(toAbsoluteRedirectUrl("/blog/foo"), "https://home-healers.com/blog/foo");
});

test("parses blog pagination and rejects out-of-range pages", () => {
  assert.equal(parseBlogPage(undefined), 1);
  assert.equal(parseBlogPage("2"), 2);
  assert.equal(parseBlogPage(["3"]), 3);
  assert.equal(parseBlogPage("0"), 1);
  assert.equal(parseBlogPage("abc"), 1);
  assert.equal(blogTotalPages(0), 1);
  assert.equal(blogTotalPages(10), 2);
  const page2 = paginateBlogArticles(Array.from({ length: 10 }, (_, i) => i + 1), 2);
  assert.deepEqual(page2.pageArticles, [10]);
  assert.equal(isBlogPageOutOfRange(10, 3), true);
  assert.equal(isBlogPageOutOfRange(0, 2), false);
  assert.equal(isBlogPageOutOfRange(20, 99), true);
});

test("rejects social profile URLs and data URLs as Open Graph images", () => {
  assert.equal(isValidSocialImageUrl("https://www.facebook.com/homehealers"), false);
  assert.equal(isValidSocialImageUrl("https://x.com/homehealers"), false);
  assert.equal(isValidSocialImageUrl("data:image/png;base64,abc"), false);
  assert.equal(isValidSocialImageUrl("/assets/images/homehellers/hero.webp"), true);
  assert.equal(isValidSocialImageUrl("https://backend.home-healers.com/storage/a.jpg"), true);
  assert.equal(resolveSocialImage("https://www.facebook.com/homehealers"), "https://home-healers.com/assets/images/homehellers/hero.webp");
});

test("validates revalidation payloads and rejects arbitrary cache targets", () => {
  const ok = parseRevalidateInput({ type: "blog", slug: "home-care", locale: "ar" });
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.ok(ok.plan.tags.includes("blogs"));
    assert.ok(ok.plan.paths.includes("/blog/home-care"));
  }
  assert.equal(parseRevalidateInput({ type: "admin" }).ok, false);
  assert.equal(parseRevalidateInput({ type: "blog", tags: ["secrets"] }).ok, false);
  assert.equal(parseRevalidateInput({ type: "blog", paths: ["/admin"] }).ok, false);
  assert.equal(parseRevalidateInput({ type: "blog", paths: ["https://evil.example"] }).ok, false);
  assert.equal(parseRevalidateInput({ type: "blog", slug: "../etc" }).ok, false);
  assert.equal(parseRevalidateInput({}).ok, false);
  assert.equal(isAllowedRevalidatePath("/blog/safe-slug"), true);
  assert.equal(isAllowedRevalidatePath("//evil"), false);
});

test("compares revalidation secrets without accepting empty values", () => {
  assert.equal(secretsMatch("abc", "abc"), true);
  assert.equal(secretsMatch("abc", "abd"), false);
  assert.equal(secretsMatch("", "abc"), false);
});

test("handles Base64 and missing image sources safely", () => {
  assert.equal(isDataImageUrl("data:image/png;base64,aaa"), true);
  assert.equal(canOptimizeImageSrc("data:image/png;base64,aaa"), false);
  assert.equal(canOptimizeImageSrc("/assets/images/placeholder.jpg"), true);
  assert.equal(canOptimizeImageSrc("https://backend.home-healers.com/storage/a.jpg"), true);
  assert.equal(canOptimizeImageSrc(""), false);
});

test("treats missing or 404 API payloads as absent records", () => {
  assert.equal(unwrapDetail(null), null);
  assert.equal(unwrapDetail({ _httpStatus: 404, data: { id: 1 } }), null);
  assert.deepEqual(unwrapDetail({ data: { id: 7, slug: "x" } }), { id: 7, slug: "x" });
  assert.equal(unwrapDetail({ data: [] }), null);
});

test("renders BlogPosting and FAQ structured data only from valid fields", () => {
  const article = createArticleSchema({
    headline: "Home care",
    url: "https://home-healers.com/blog/home-care",
    datePublished: "2026-12-19T00:00:00+03:00",
    inLanguage: "ar-SA",
  });
  const json = JSON.parse(renderJsonLd(article));
  assert.equal(json["@type"], "BlogPosting");
  assert.equal(json.headline, "Home care");
  assert.equal(createFaqPageSchema([{ question: "", answer: "x" }]), null);
  const faq = createFaqPageSchema([{ question: "Q?", answer: "<p>A</p>" }]);
  assert.equal(faq?.["@type"], "FAQPage");
});

test("identifies blog detail routes for middleware lookup", () => {
  assert.deepEqual(blogSlugFromPath("/blog/home-care"), { locale: "ar", slug: "home-care" });
  assert.deepEqual(blogSlugFromPath("/en/blog/home-care"), { locale: "en", slug: "home-care" });
  assert.equal(blogSlugFromPath("/blog"), null);
  assert.equal(blogSlugFromPath("/blog/12"), null);
  assert.equal(blogSlugFromPath("/offers/home-care"), null);
});

test("fails open and drops redirect loops when the CMS lookup is unsafe", async () => {
  const originalFetch = globalThis.fetch;
  process.env.NEXT_PUBLIC_API_URL = "https://backend.example.test/api";
  clearBlogRedirectCache();

  globalThis.fetch = async (input) => {
    const url = String(input);
    if (url.includes("/loop-a")) {
      return new Response(JSON.stringify({ data: { redirect_url: { ar: "/blog/loop-b", en: null } } }), { status: 200 });
    }
    if (url.includes("/loop-b")) {
      return new Response(JSON.stringify({ data: { redirect_url: { ar: "/blog/loop-a", en: null } } }), { status: 200 });
    }
    if (url.includes("/unsafe")) {
      return new Response(JSON.stringify({ data: { redirect_url: { ar: "https://evil.example/phish", en: null } } }), { status: 200 });
    }
    if (url.includes("/down")) {
      throw new Error("network");
    }
    if (url.includes("/target")) {
      return new Response(JSON.stringify({ data: { redirect_url: { ar: null, en: null } } }), { status: 200 });
    }
    return new Response(JSON.stringify({ data: { redirect_url: { ar: "/blog/target", en: null } } }), { status: 200 });
  };

  try {
    assert.equal(await resolveBlogRedirectDestination("ar", "source", "/blog/source"), "https://home-healers.com/blog/target");
    assert.equal(await resolveBlogRedirectDestination("ar", "loop-a", "/blog/loop-a"), null);
    assert.equal(await resolveBlogRedirectDestination("ar", "unsafe", "/blog/unsafe"), null);
    assert.equal(await resolveBlogRedirectDestination("ar", "down", "/blog/down"), null);

    let attempts = 0;
    globalThis.fetch = async (input) => {
      const url = String(input);
      if (url.includes("/target")) {
        return new Response(JSON.stringify({ data: { redirect_url: { ar: null, en: null } } }), { status: 200 });
      }
      attempts += 1;
      if (attempts === 1) throw new Error("timeout");
      return new Response(JSON.stringify({ data: { redirect_url: { ar: "/blog/target", en: null } } }), { status: 200 });
    };
    clearBlogRedirectCache();
    assert.equal(await resolveBlogRedirectDestination("ar", "retry-source", "/blog/retry-source"), null);
    assert.equal(await resolveBlogRedirectDestination("ar", "retry-source", "/blog/retry-source"), "https://home-healers.com/blog/target");
  } finally {
    globalThis.fetch = originalFetch;
    clearBlogRedirectCache();
  }
});

test("renders confirmed missing pages through the internal 404 route", () => {
  assert.equal(internalNotFoundPath("ar"), "/hh-not-found");
  assert.equal(internalNotFoundPath("en"), "/en/hh-not-found");
});

test("percent-encodes Arabic media URLs without double encoding", () => {
  const arabic = "https://development.home-healers.com/storage/196/العلاج-الطبيعي-الفيزيائي.jpeg";
  const encoded = toSecureMediaUrl(arabic);
  assert.equal(
    encoded,
    "https://development.home-healers.com/storage/196/%D8%A7%D9%84%D8%B9%D9%84%D8%A7%D8%AC-%D8%A7%D9%84%D8%B7%D8%A8%D9%8A%D8%B9%D9%8A-%D8%A7%D9%84%D9%81%D9%8A%D8%B2%D9%8A%D8%A7%D8%A6%D9%8A.jpeg",
  );
  assert.equal(toSecureMediaUrl(encoded), encoded);
  assert.equal(
    toSecureMediaUrl("http://development.home-healers.com/storage/196/العلاج-الطبيعي-الفيزيائي.jpeg"),
    encoded,
  );
  assert.equal(
    toSecureMediaUrl("http://backend.home-healers.com/storage/196/العلاج-الطبيعي-الفيزيائي.jpeg").startsWith("https://backend.home-healers.com/"),
    true,
  );
  assert.equal(toSecureMediaUrl("/storage/196/العلاج.jpeg").includes("%D8%A7"), true);
  assert.doesNotThrow(() => new Headers({ Link: `<${encoded}>; rel=preload; as="image"` }));
  assert.throws(() => new Headers({ Link: `<${arabic}>; rel=preload; as="image"` }));
});

test("keeps ASCII media URLs unchanged", () => {
  const ascii = "https://backend.home-healers.com/storage/1497/hh_hero_physio.jpg";
  assert.equal(toSecureMediaUrl(ascii), ascii);
  assert.equal(toSecureMediaUrl("/assets/images/homehellers/hero.webp"), "/assets/images/homehellers/hero.webp");
});

test("uses a loopback HTTP origin for internal 404 renders", () => {
  assert.equal(getInternalRenderOrigin({ PORT: "3001" }), "http://127.0.0.1:3001");
  assert.equal(
    getInternalRenderOrigin({ INTERNAL_RENDER_ORIGIN: "http://127.0.0.1:3005", PORT: "3001" }),
    "http://127.0.0.1:3005",
  );
  assert.equal(
    getInternalRenderOrigin({ INTERNAL_RENDER_ORIGIN: "https://home-healers.com", PORT: "3001" }),
    "http://127.0.0.1:3001",
  );
  assert.equal(
    getInternalRenderOrigin({ INTERNAL_RENDER_ORIGIN: "http://evil.example:3001", PORT: "3001" }),
    "http://127.0.0.1:3001",
  );
  assert.equal(
    getInternalRenderOrigin({ INTERNAL_RENDER_ORIGIN: "http://127.0.0.1:3001/ssrf", PORT: "3001" }),
    "http://127.0.0.1:3001",
  );
});

test("fails open when backend resource availability cannot be confirmed", async () => {
  const originalFetch = globalThis.fetch;
  process.env.NEXT_PUBLIC_API_URL = "https://backend.example.test/api";
  globalThis.fetch = async () => {
    throw new Error("network");
  };
  try {
    assert.equal(await missingPublicResource("/blog/unavailable-article"), null);
    assert.equal(await missingPublicResource("/categories/unavailable-category"), null);
    assert.equal(await missingPublicResource("/offers/unavailable-offer"), null);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("fallback 404 HTML keeps locale and noindex semantics", () => {
  const arabic = notFoundFallbackHtml("ar");
  const english = notFoundFallbackHtml("en");
  assert.match(arabic, /lang="ar-SA"/);
  assert.match(arabic, /noindex, nofollow/);
  assert.match(english, /lang="en-SA"/);
  assert.match(english, /Page Not Found/);
});

test("fills related articles from the same category when editor picks are short", () => {
  const current = { id: 1, category_id: 9, slug: { ar: "current", en: "current-en" } };
  const related = [{ id: 2, slug: { ar: "picked", en: "picked-en" }, category_id: 9 }];
  const catalog = [
    current,
    related[0],
    { id: 3, slug: { ar: "same-a", en: "same-a-en" }, category_id: 9, date: "2020-01-01" },
    { id: 4, slug: { ar: "same-b", en: "same-b-en" }, category_id: 9, date: "2020-01-01" },
    { id: 5, slug: { ar: "other", en: "other-en" }, category_id: 8, date: "2020-01-01" },
  ];
  const filled = fillRelatedBlogs(current, related, catalog, "ar");
  assert.equal(filled.length, 3);
  assert.deepEqual(filled.map((item) => item.id), [2, 3, 4]);
});
