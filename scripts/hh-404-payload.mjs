const res = await fetch("http://localhost:3001/blog/this-article-does-not-exist-hh-qa");
const html = await res.text();
console.log({
  status: res.status,
  next_error: html.includes("__next_error__"),
  articleNotFound: html.includes("المقال غير موجود") || html.includes("Article not found"),
  pageNotFound: html.includes("الصفحة غير موجودة") || html.includes("Page Not Found"),
  h1InPayload: html.includes("المقال غير موجود") || html.includes("الصفحة غير موجودة"),
  header: html.includes("تخطي إلى المحتوى") || html.includes("Skip to content"),
});
