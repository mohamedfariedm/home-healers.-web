const paths = [
  "/blog?page=99",
  "/blog/this-article-does-not-exist-hh-qa",
  "/offers/this-offer-does-not-exist-hh-qa",
  "/this-page-does-not-exist-hh-qa",
];

for (const path of paths) {
  const res = await fetch(`http://localhost:3001${path}`);
  const html = await res.text();
  const text = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  console.log("====", path, "status", res.status);
  console.log("html id", /<html[^>]*>/.exec(html)?.[0]);
  console.log("has not-found component markers", {
    next_error: html.includes("__next_error__"),
    h1: /<h1[\s>]/i.test(html),
    robots: /name="robots"/i.test(html),
  });
  console.log("text sample:", text.slice(0, 500));
}
