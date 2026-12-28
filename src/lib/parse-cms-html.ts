import parse from "html-react-parser";

/** CMS fields sometimes include h1–h6; downgrade to p so page/card headings stay correct. */
function downgradeHeadings(html: string): string {
  return html
    .replace(/<h[1-6](\s[^>]*)?>/gi, "<p$1>")
    .replace(/<\/h[1-6]>/gi, "</p>");
}

/** Keep one page-level h1; CMS copy may still use h2–h6. */
export function demoteH1(html: string): string {
  return html.replace(/<h1(\s[^>]*)?>/gi, "<h2$1>").replace(/<\/h1>/gi, "</h2>");
}

/** Decode CMS HTML and ensure it cannot introduce a second page h1. */
export function sanitizeCmsHtml(
  html: string,
  options?: { keepHeadings?: boolean },
): string {
  const normalized = normalizeCmsHtml(html);
  return options?.keepHeadings
    ? demoteH1(normalized)
    : downgradeHeadings(normalized);
}

/** CMS article HTML is rendered in the body, so a canonical link there is ignored. */
export function stripCanonicalLinks(html: string): string {
  return html.replace(/<link\b[^>]*\brel=["']canonical["'][^>]*>/gi, "");
}

function readAttr(attrs: string, name: string): string {
  const match = attrs.match(new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, "i"));
  return match ? match[2] ?? match[3] ?? match[4] ?? "" : "";
}

function upsertAttr(attrs: string, name: string, value: string): string {
  const pattern = new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, "i");
  if (pattern.test(attrs)) return attrs;
  return `${attrs} ${name}="${value}"`;
}

/**
 * Make in-article images safer for layout and crawling:
 * lazy-load, keep existing alt/src (including base64), add decoding.
 * Does not invent width/height when the CMS HTML does not provide them.
 */
export function enhanceArticleHtml(html: string): string {
  if (!html) return "";
  let index = 0;
  return html.replace(/<img\b([^>]*)>/gi, (_full, rawAttrs: string) => {
    let attrs = rawAttrs || "";
    const isFirst = index === 0;
    index += 1;
    if (!isFirst) attrs = upsertAttr(attrs, "loading", "lazy");
    attrs = upsertAttr(attrs, "decoding", "async");
    if (!/\balt\s*=/.test(attrs)) attrs = `${attrs} alt=""`;
    const width = readAttr(attrs, "width");
    const height = readAttr(attrs, "height");
    if (width && !/^\d+$/.test(width)) attrs = attrs.replace(/\bwidth\s*=\s*("([^"]*)"|'([^']*)'|[^\s>]+)/i, "");
    if (height && !/^\d+$/.test(height)) attrs = attrs.replace(/\bheight\s*=\s*("([^"]*)"|'([^']*)'|[^\s>]+)/i, "");
    return `<img${attrs}>`;
  });
}

/** Decode entity-escaped HTML from CMS text editors (e.g. &lt;p&gt; → <p>). */
export function normalizeCmsHtml(html: string): string {
  if (!html || typeof html !== "string") return "";

  const trimmed = html.trim();
  if (trimmed.includes("&lt;") && !trimmed.includes("<")) {
    return trimmed
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&amp;/g, "&")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&nbsp;/g, " ");
  }

  return trimmed;
}

export function getPlainTextFromHtml(html: string): string {
  return normalizeCmsHtml(html)
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function parseCmsHtml(
  html: string,
  options?: { keepHeadings?: boolean },
) {
  return parse(sanitizeCmsHtml(html, options));
}
