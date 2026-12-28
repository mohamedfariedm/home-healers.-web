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
