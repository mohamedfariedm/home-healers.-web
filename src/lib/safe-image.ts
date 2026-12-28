/** True when a CMS/media value is an inline Base64 or data URL. */
export function isDataImageUrl(value: unknown): boolean {
  return typeof value === "string" && /^data:image\//i.test(value.trim());
}

/** True when Next.js Image can optimize the source. */
export function canOptimizeImageSrc(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const src = value.trim();
  if (!src || isDataImageUrl(src) || src.startsWith("blob:")) return false;
  return src.startsWith("/") || /^https?:\/\//i.test(src);
}
