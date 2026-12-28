import { writeFileSync } from "node:fs";

const BASE = process.env.HH_BASE || "http://localhost:3001";
const paths = [
  "/categories/general-nursing/%D8%A8%D8%A7%D9%82%D8%A7%D8%AA-%D8%A7%D9%84%D8%AA%D9%85%D8%B1%D9%8A%D8%B6",
  "/categories/lymphatic-massage/%D8%B9%D9%84%D8%A7%D8%AC-%D8%A7%D9%84%D8%AA%D9%88%D8%B1%D9%85-%D9%88%D8%A7%D8%AD%D8%AA%D8%A8%D8%A7%D8%B3-%D8%A7%D9%84%D8%B3%D9%88%D8%A7%D8%A6%D9%84",
];

for (const path of paths) {
  const res = await fetch(`${BASE}${path}`);
  const html = await res.text();
  const enHrefs = [...html.matchAll(/href="([^"]+)"/g)]
    .map((m) => m[1])
    .filter((href) => href.includes("/en/categories/"));
  console.log(JSON.stringify({
    path,
    status: res.status,
    bytes: html.length,
    enHrefs: enHrefs.slice(0, 6),
    hasEnglishServiceSlug: /nursing-packages|Anti-Swelling|swelling/i.test(html),
  }));
  writeFileSync(`${process.env.TEMP}/hh-arabic-${paths.indexOf(path)}.html`, html);
}
