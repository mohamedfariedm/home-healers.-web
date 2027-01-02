/** HTTP header values must be ByteString. Encode non-Latin path text before storing it. */
export function encodeHeaderPath(value: string): string {
  return encodeURI(value);
}

export function decodeHeaderPath(value: string): string {
  try {
    return decodeURI(value);
  } catch {
    return value;
  }
}

/** Locale of the public request, from the encoded pathname middleware stores. */
export function localeFromHeaderPath(pathname: string): "ar" | "en" {
  return pathname === "/en" || pathname.startsWith("/en/") ? "en" : "ar";
}
