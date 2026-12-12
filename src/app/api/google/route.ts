export const dynamic = "force-static";

export function GET() {
  return new Response("google-site-verification: google8cb9aef7afb925eb.html", { headers: { "Content-Type": "text/html" } });
}
