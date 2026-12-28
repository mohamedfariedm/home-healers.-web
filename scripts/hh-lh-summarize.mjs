import fs from "node:fs";
import path from "node:path";

const outDir = process.argv[2];
const formFactor = process.argv[3] || "mobile";
const pages = [
  "home-ar", "home-en", "blog-ar", "blog-en", "blog-page2-ar", "blog-page2-en",
  "blog-detail-ar", "blog-detail-en", "categories-ar", "categories-en",
  "category-detail-ar", "category-detail-en", "service-ar", "service-en",
  "offers-ar", "offers-en", "offer-detail-ar", "offer-detail-en",
  "about-ar", "about-en", "contact-ar", "contact-en",
];

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

const summary = [];
for (const name of pages) {
  const runRows = [];
  for (let i = 1; i <= 3; i += 1) {
    const file = path.join(outDir, `${name}-${formFactor}-run${i}.json`);
    if (!fs.existsSync(file)) {
      runRows.length = 0;
      break;
    }
    const report = JSON.parse(fs.readFileSync(file, "utf8"));
    runRows.push({
      perf: Math.round((report.categories.performance?.score || 0) * 100),
      seo: Math.round((report.categories.seo?.score || 0) * 100),
      fcp: report.audits["first-contentful-paint"]?.displayValue,
      lcp: report.audits["largest-contentful-paint"]?.displayValue,
      lcpMs: Math.round(report.audits["largest-contentful-paint"]?.numericValue || 0),
      cls: Number((report.audits["cumulative-layout-shift"]?.numericValue || 0).toFixed(3)),
      tbtMs: Math.round(report.audits["total-blocking-time"]?.numericValue || 0),
      si: report.audits["speed-index"]?.displayValue,
      mtime: fs.statSync(file).mtime.toISOString(),
    });
  }
  if (runRows.length !== 3) continue;
  summary.push({
    name,
    device: formFactor,
    runs: runRows,
    medianPerf: median(runRows.map((r) => r.perf)),
    minPerf: Math.min(...runRows.map((r) => r.perf)),
    maxPerf: Math.max(...runRows.map((r) => r.perf)),
    medianLcpMs: median(runRows.map((r) => r.lcpMs)),
    medianTbtMs: median(runRows.map((r) => r.tbtMs)),
    medianCls: median(runRows.map((r) => r.cls)),
    seo: Math.min(...runRows.map((r) => r.seo)),
  });
}

fs.writeFileSync(path.join(outDir, `summary-${formFactor}.json`), JSON.stringify(summary, null, 2));
console.log(JSON.stringify(summary.map((row) => ({
  name: row.name,
  medianPerf: row.medianPerf,
  range: `${row.minPerf}-${row.maxPerf}`,
  lcp: row.medianLcpMs,
  cls: row.medianCls,
  tbt: row.medianTbtMs,
  seo: row.seo,
})), null, 2));
