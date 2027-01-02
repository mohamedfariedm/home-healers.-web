const LOOPBACK_HOSTS = new Set(["127.0.0.1", "localhost", "::1", "[::1]"]);
const DEFAULT_PORT = "3000";

function readPort(value: string | undefined): string | null {
  if (!value) return null;
  const port = value.trim();
  if (!/^\d{1,5}$/.test(port)) return null;
  const numeric = Number(port);
  if (numeric < 1 || numeric > 65535) return null;
  return String(numeric);
}

function loopbackOrigin(port: string): string {
  return `http://127.0.0.1:${port}`;
}

/**
 * Trusted origin for middleware's internal 404 render.
 * TLS terminates in front of Node, so this must stay HTTP on loopback.
 * Request Host / forwarded headers are never used.
 */
export function getInternalRenderOrigin(
  env: Record<string, string | undefined> = process.env,
): string {
  const configured = env.INTERNAL_RENDER_ORIGIN?.trim();
  if (configured) {
    try {
      const url = new URL(configured);
      if (
        url.protocol === "http:" &&
        LOOPBACK_HOSTS.has(url.hostname) &&
        !url.username &&
        !url.password &&
        (url.pathname === "/" || url.pathname === "") &&
        !url.search &&
        !url.hash
      ) {
        const port = url.port || readPort(env.PORT) || DEFAULT_PORT;
        return loopbackOrigin(port);
      }
    } catch {
      // Ignore untrusted or malformed overrides.
    }
  }

  return loopbackOrigin(readPort(env.PORT) || DEFAULT_PORT);
}

export const INTERNAL_RENDER_TIMEOUT_MS = 2_500;
