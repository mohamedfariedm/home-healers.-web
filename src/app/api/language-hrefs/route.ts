import { languageHrefs } from "@/lib/seo/alternate-path";

export const dynamic = "force-dynamic";

function readPath(raw: string | null): string | null {
  if (!raw) return "/";
  if (raw.length > 2048) return null;
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.includes("://")) return null;
  return raw;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const locale = url.searchParams.get("locale") === "en" ? "en" : "ar";
  const path = readPath(url.searchParams.get("path"));
  if (!path) {
    return Response.json({ error: "Invalid path" }, { status: 400 });
  }
  const hrefs = await languageHrefs(locale, path);
  return Response.json(hrefs);
}
