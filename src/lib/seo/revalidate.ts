export const REVALIDATE_TYPES = [
  "blog",
  "offer",
  "service",
  "category",
  "settings",
  "home",
  "sitemap",
] as const;

export type RevalidateType = (typeof REVALIDATE_TYPES)[number];

export const TYPE_TAGS: Record<RevalidateType, string[]> = {
  blog: ["blogs", "home", "sitemap"],
  offer: ["packages", "sitemap"],
  service: ["services", "categories", "sitemap"],
  category: ["categories", "sitemap"],
  settings: ["settings", "home"],
  home: ["home", "blogs", "settings"],
  sitemap: ["sitemap"],
};

const ALLOWED_TAGS = new Set(Object.values(TYPE_TAGS).flat());

const ALLOWED_PATH_PREFIXES = [
  "/",
  "/en",
  "/blog",
  "/en/blog",
  "/offers",
  "/en/offers",
  "/categories",
  "/en/categories",
  "/about",
  "/en/about",
  "/contact",
  "/en/contact",
  "/sitemap.xml",
];

const SLUG_PATTERN = /^[\p{L}\p{N}._~%-]{1,180}$/u;

export type RevalidateInput = {
  type?: unknown;
  slug?: unknown;
  locale?: unknown;
  paths?: unknown;
  tags?: unknown;
};

export type RevalidatePlan = {
  type: RevalidateType | "";
  slug: string;
  locale: "ar" | "en" | undefined;
  tags: string[];
  paths: string[];
};

function localePath(locale: string | undefined, path: string): string {
  if (locale === "en") return path === "/" ? "/en" : `/en${path}`;
  return path;
}

export function isAllowedRevalidatePath(path: string): boolean {
  if (!path.startsWith("/") || path.startsWith("//") || path.includes("\\") || path.includes("..")) {
    return false;
  }
  if (path.includes("?") || path.includes("#")) return false;
  return ALLOWED_PATH_PREFIXES.some((prefix) => path === prefix || (prefix !== "/" && path.startsWith(`${prefix}/`)) || (prefix === "/" && path === "/"));
}

export function isAllowedRevalidateTag(tag: string): boolean {
  return ALLOWED_TAGS.has(tag);
}

export function isValidRevalidateSlug(slug: string): boolean {
  return SLUG_PATTERN.test(slug);
}

export function parseRevalidateInput(body: RevalidateInput): { ok: true; plan: RevalidatePlan } | { ok: false; error: string } {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, error: "Invalid JSON body" };
  }

  const type = typeof body.type === "string" ? body.type.trim() : "";
  if (type && !REVALIDATE_TYPES.includes(type as RevalidateType)) {
    return { ok: false, error: "Unsupported revalidation type" };
  }

  const locale = body.locale === "en" || body.locale === "ar" ? body.locale : undefined;
  if (body.locale != null && locale == null) {
    return { ok: false, error: "locale must be ar or en" };
  }

  const slug = typeof body.slug === "string" ? body.slug.trim() : "";
  if (body.slug != null && typeof body.slug !== "string") {
    return { ok: false, error: "slug must be a string" };
  }
  if (slug && !isValidRevalidateSlug(slug)) {
    return { ok: false, error: "Invalid slug" };
  }

  const extraTags = Array.isArray(body.tags) ? body.tags : body.tags == null ? [] : null;
  if (extraTags == null) return { ok: false, error: "tags must be an array" };
  const tags = new Set<string>(type ? TYPE_TAGS[type as RevalidateType] : []);
  for (const tag of extraTags) {
    if (typeof tag !== "string" || !isAllowedRevalidateTag(tag)) {
      return { ok: false, error: "Unsupported cache tag" };
    }
    tags.add(tag);
  }

  const extraPaths = Array.isArray(body.paths) ? body.paths : body.paths == null ? [] : null;
  if (extraPaths == null) return { ok: false, error: "paths must be an array" };
  const paths = new Set<string>();
  for (const path of extraPaths) {
    if (typeof path !== "string" || !isAllowedRevalidatePath(path)) {
      return { ok: false, error: "Unsupported path" };
    }
    paths.add(path);
  }

  if (type === "blog") {
    paths.add("/blog");
    paths.add("/en/blog");
    paths.add("/");
    paths.add("/en");
    if (slug) {
      paths.add(localePath(locale || "ar", `/blog/${slug}`));
      paths.add(localePath(locale === "en" ? "ar" : "en", `/blog/${slug}`));
    }
  } else if (type === "offer") {
    paths.add("/offers");
    paths.add("/en/offers");
    if (slug) {
      paths.add(`/offers/${slug}`);
      paths.add(`/en/offers/${slug}`);
    }
  } else if (type === "service" || type === "category") {
    paths.add("/categories");
    paths.add("/en/categories");
  } else if (type === "home" || type === "settings") {
    paths.add("/");
    paths.add("/en");
  } else if (type === "sitemap") {
    paths.add("/sitemap.xml");
  }

  if (!tags.size && !paths.size) {
    return { ok: false, error: "Nothing to revalidate" };
  }

  return {
    ok: true,
    plan: {
      type: (type as RevalidateType) || "",
      slug,
      locale,
      tags: [...tags],
      paths: [...paths],
    },
  };
}
