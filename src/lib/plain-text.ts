/** CMS fields sometimes arrive as a string and sometimes as `{ ar, en }`. */
export function plainText(value: unknown, locale?: string): string {
  if (typeof value === "string") return value;
  if (typeof value === "number") return String(value);
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    const preferred = locale ? record[locale] : undefined;
    const pick = preferred ?? record.en ?? record.ar ?? record.title ?? record.name;
    if (typeof pick === "string") return pick;
  }
  return "";
}
