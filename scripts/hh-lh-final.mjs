import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const base = process.argv[2] || "http://localhost:3001";
const outDir = process.argv[3] || path.join(process.env.TEMP, "hh-lh-final");
const formFactor = process.argv[4] || "mobile";
const runs = Number(process.argv[5] || 3);
fs.mkdirSync(outDir, { recursive: true });

const startFrom = process.argv[6] || "";
const pages = [
  ["home-ar", "/"],
  ["home-en", "/en"],
  ["blog-ar", "/blog"],
  ["blog-en", "/en/blog"],
  ["blog-page2-ar", "/blog?page=2"],
  ["blog-page2-en", "/en/blog?page=2"],
  ["blog-detail-ar", "/blog/home-treatment-for-walking-difficulties-in-seniors"],
  ["blog-detail-en", "/en/blog/home-caregiver-vs-home-nurse-after-discharge"],
  ["categories-ar", "/categories"],
  ["categories-en", "/en/categories"],
  ["category-detail-ar", "/categories/general-nursing"],
  ["category-detail-en", "/en/categories/general-nursing"],
  ["service-ar", "/categories/general-nursing/nursing-packages"],
  ["service-en", "/en/categories/general-nursing/nursing-packages"],
  ["offers-ar", "/offers"],
  ["offers-en", "/en/offers"],
  ["offer-detail-ar", "/offers/8-home-physical-therapy-sessions"],
  ["offer-detail-en", "/en/offers/8-home-physical-therapy-sessions"],
  ["about-ar", "/about"],
  ["about-en", "/en/about"],
  ["contact-ar", "/contact"],
  ["contact-en", "/en/contact"],
];

function runLighthouse(url, outFile) {
  return new Promise((resolve, reject) => {
    const args = [
      "--yes",
      "lighthouse@13.9.1",
      url,
      "--only-categories=performance,seo",
      "--throttling-method=simulate",
      "--output=json",
      `--output-path=${outFile}`,
      "--chrome-flags=--headless=new --no-sandbox --disable-gpu",
      "--quiet",
    ];
    if (formFactor === "desktop") args.push("--preset=desktop");
    else args.push("--form-factor=mobile", "--screenEmulation.mobile=true");
    const child = spawn("npx", args, { stdio: "inherit", shell: true });
    child.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`lighthouse exit ${code} for ${url}`))));
  });
}

async function runWithRetry(url, outFile) {
  let lastError;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      await runLighthouse(url, outFile);
      return;
    } catch (error) {
      lastError = error;
      process.stderr.write(`retry ${attempt} ${url}: ${error.message}\n`);
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
  throw lastError;
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

const summary = [];
let started = !startFrom;
for (const [name, pathname] of pages) {
  if (!started) {
    if (name === startFrom) started = true;
    else continue;
  }
  const runRows = [];
  for (let i = 1; i <= runs; i += 1) {
    const outFile = path.join(outDir, `${name}-${formFactor}-run${i}.json`);
    const url = base + pathname;
    process.stderr.write(`LH ${formFactor} ${name} run ${i}/${runs} ${url}\n`);
    await runWithRetry(url, outFile);
    const report = JSON.parse(fs.readFileSync(outFile, "utf8"));
    runRows.push({
      perf: Math.round((report.categories.performance?.score || 0) * 100),
      seo: Math.round((report.categories.seo?.score || 0) * 100),
      fcp: report.audits["first-contentful-paint"]?.displayValue,
      lcp: report.audits["largest-contentful-paint"]?.displayValue,
      lcpMs: Math.round(report.audits["largest-contentful-paint"]?.numericValue || 0),
      cls: Number((report.audits["cumulative-layout-shift"]?.numericValue || 0).toFixed(3)),
      tbtMs: Math.round(report.audits["total-blocking-time"]?.numericValue || 0),
      si: report.audits["speed-index"]?.displayValue,
    });
  }
  const perfs = runRows.map((r) => r.perf);
  const lcps = runRows.map((r) => r.lcpMs);
  const tbts = runRows.map((r) => r.tbtMs);
  const clss = runRows.map((r) => r.cls);
  const row = {
    name,
    path: pathname,
    device: formFactor,
    runs: runRows,
    medianPerf: median(perfs),
    minPerf: Math.min(...perfs),
    maxPerf: Math.max(...perfs),
    medianLcpMs: median(lcps),
    medianTbtMs: median(tbts),
    medianCls: median(clss),
    seo: Math.min(...runRows.map((r) => r.seo)),
  };
  summary.push(row);
  console.log(JSON.stringify(row));
}

const summaryPath = path.join(outDir, `summary-${formFactor}.json`);
let merged = summary;
if (startFrom && fs.existsSync(summaryPath)) {
  try {
    const previous = JSON.parse(fs.readFileSync(summaryPath, "utf8"));
    const names = new Set(summary.map((row) => row.name));
    merged = [...previous.filter((row) => !names.has(row.name)), ...summary];
  } catch {
    merged = summary;
  }
}
fs.writeFileSync(summaryPath, JSON.stringify(merged, null, 2));
