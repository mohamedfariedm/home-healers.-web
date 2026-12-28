import { createHash, timingSafeEqual } from "node:crypto";

/** Compare secrets without leaking length or content through early exits. */
export function secretsMatch(provided: string, expected: string): boolean {
  if (!provided || !expected) return false;
  const left = createHash("sha256").update(provided).digest();
  const right = createHash("sha256").update(expected).digest();
  return timingSafeEqual(left, right);
}
