import { revalidatePath, revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { parseRevalidateInput } from "@/lib/seo/revalidate";
import { secretsMatch } from "@/lib/timing-safe-secret";

/**
 * CRM / backend webhook contract (website-side only):
 *
 * POST /api/revalidate
 * Header: Authorization: Bearer <REVALIDATE_SECRET>
 *    or:  x-revalidate-secret: <REVALIDATE_SECRET>
 * Body JSON:
 * {
 *   "type": "blog" | "offer" | "service" | "category" | "settings" | "home" | "sitemap",
 *   "slug": "optional-slug",
 *   "locale": "ar" | "en",
 *   "paths": ["/optional/allowlisted/path"],
 *   "tags": ["optional-allowlisted-tag"]
 * }
 *
 * The CRM must call this after create/update/unpublish. This route does not
 * change CRM data. Until the CRM webhook is implemented, content still
 * refreshes on the existing TTL (blogs ~60–300s, sitemap 1h).
 *
 * Blog CMS redirects resolved in middleware also use a 60s in-memory cache.
 * After a successful blog revalidation, that cache expires within 60 seconds
 * even if the Edge isolate cannot be reached from this Node route.
 */

const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 30;
const hits = new Map<string, { count: number; resetAt: number }>();

function clientKey(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || request.headers.get("x-real-ip") || "unknown";
}

function rateLimited(request: NextRequest): boolean {
  const key = clientKey(request);
  const now = Date.now();
  const current = hits.get(key);
  if (!current || current.resetAt <= now) {
    hits.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }
  current.count += 1;
  return current.count > MAX_REQUESTS_PER_WINDOW;
}

function providedSecret(request: NextRequest): string {
  const header = request.headers.get("authorization") || "";
  const bearer = header.toLowerCase().startsWith("bearer ") ? header.slice(7).trim() : "";
  const alt = request.headers.get("x-revalidate-secret") || "";
  return bearer || alt;
}

function authorized(request: NextRequest): boolean {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret) return false;
  return secretsMatch(providedSecret(request), secret);
}

export async function POST(request: NextRequest) {
  if (!process.env.REVALIDATE_SECRET) {
    return NextResponse.json({ ok: false, error: "Revalidation is not configured" }, { status: 503 });
  }
  if (rateLimited(request)) {
    return NextResponse.json({ ok: false, error: "Too many requests" }, { status: 429 });
  }
  if (!authorized(request)) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = parseRevalidateInput((body || {}) as Record<string, unknown>);
  if (!parsed.ok) {
    return NextResponse.json({ ok: false, error: parsed.error }, { status: 400 });
  }

  for (const tag of parsed.plan.tags) {
    revalidateTag(tag);
  }
  for (const path of parsed.plan.paths) {
    revalidatePath(path);
  }

  return NextResponse.json({
    ok: true,
    revalidated: { tags: parsed.plan.tags, paths: parsed.plan.paths },
  });
}

export async function GET() {
  return NextResponse.json({ ok: false, error: "Method not allowed" }, { status: 405 });
}
