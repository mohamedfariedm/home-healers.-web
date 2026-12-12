export function one<T>(res: { data?: unknown } | null | undefined): T | null {
  if (Array.isArray(res?.data)) return ((res!.data as T[])[0] ?? null) as T | null;
  if (res?.data && typeof res.data === "object") return res.data as T;
  return null;
}

/** Undo percent-encoding so Arabic slugs are not encoded twice. */
export function safeDecodeUriSlug(value: string): string {
  let current = value;
  for (let i = 0; i < 3; i += 1) {
    try {
      const decoded = decodeURIComponent(current);
      if (decoded === current) return current;
      current = decoded;
    } catch {
      return current;
    }
  }
  return current;
}

export function compactQuery(query: Record<string, unknown>): Record<string, string | number | boolean> {
  const next: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === "") continue;
    next[key] = typeof value === "boolean" || typeof value === "number" ? value : String(value);
  }
  return next;
}
