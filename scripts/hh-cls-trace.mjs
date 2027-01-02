import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const url = process.argv[2] || "http://localhost:3001/en/offers/8-home-physical-therapy-sessions";
const chrome = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const port = 9223;
const userData = fs.mkdtempSync(path.join(os.tmpdir(), "hh-cls-"));

const child = spawn(chrome, [
  `--remote-debugging-port=${port}`,
  `--user-data-dir=${userData}`,
  "--headless=new",
  "--disable-gpu",
  "--no-first-run",
  "--window-size=412,823",
  "about:blank",
], { stdio: "ignore" });

async function waitForWs() {
  for (let i = 0; i < 40; i += 1) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/version`);
      const json = await res.json();
      if (json.webSocketDebuggerUrl) return json.webSocketDebuggerUrl;
    } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error("chrome debug port not ready");
}

function cdp(ws) {
  let id = 0;
  const pending = new Map();
  ws.addEventListener("message", (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(JSON.stringify(msg.error)));
      else resolve(msg.result);
    }
  });
  return (method, params = {}) => new Promise((resolve, reject) => {
    const next = ++id;
    pending.set(next, { resolve, reject });
    ws.send(JSON.stringify({ id: next, method, params }));
  });
}

const browserWs = await waitForWs();
const version = await fetch(`http://127.0.0.1:${port}/json/list`).then((r) => r.json());
const pageTarget = version.find((t) => t.type === "page") || version[0];
const ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  ws.addEventListener("open", resolve);
  ws.addEventListener("error", reject);
});
const send = cdp(ws);

await send("Emulation.setDeviceMetricsOverride", {
  width: 412,
  height: 823,
  deviceScaleFactor: 2.625,
  mobile: true,
});
await send("Emulation.setCPUThrottlingRate", { rate: 4 });
await send("Network.enable");
await send("Network.emulateNetworkConditions", {
  offline: false,
  latency: 150,
  downloadThroughput: (1.6 * 1024 * 1024) / 8,
  uploadThroughput: (750 * 1024) / 8,
});
await send("Page.enable");
await send("Runtime.enable");
await send("Page.addScriptToEvaluateOnNewDocument", {
  source: `
    window.__cls = 0;
    window.__shifts = [];
    window.__samples = [];
    const sample = () => {
      const nav = document.querySelector('nav[aria-label="Breadcrumb"]');
      const ol = nav && nav.querySelector('ol');
      const header = document.querySelector('header');
      const gallery = document.querySelector('[aria-label="Offer gallery"], [aria-label="معرض الصور"]');
      const cat = [...document.querySelectorAll('nav[aria-label="Breadcrumb"] a')].find((a) => /category_id=/.test(a.getAttribute('href') || ''));
      window.__samples.push({
        t: Math.round(performance.now()),
        fonts: document.fonts ? document.fonts.status : null,
        font: getComputedStyle(document.body).fontFamily,
        headerH: header ? Math.round(header.getBoundingClientRect().height) : null,
        navH: nav ? Math.round(nav.getBoundingClientRect().height) : null,
        olH: ol ? Math.round(ol.getBoundingClientRect().height) : null,
        galleryY: gallery ? Math.round(gallery.getBoundingClientRect().y) : null,
        cat: cat ? { x: Math.round(cat.getBoundingClientRect().x), y: Math.round(cat.getBoundingClientRect().y), w: Math.round(cat.getBoundingClientRect().width) } : null,
      });
    };
    const iv = setInterval(sample, 100);
    setTimeout(() => clearInterval(iv), 14000);
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) {
        if (e.hadRecentInput) continue;
        window.__cls += e.value;
        window.__shifts.push({
          t: Math.round(e.startTime),
          value: e.value,
          sources: (e.sources || []).map((s) => ({
            html: s.node ? String(s.node.outerHTML || s.node.nodeName).slice(0, 180) : null,
            prev: s.previousRect ? { x: s.previousRect.x, y: s.previousRect.y, w: s.previousRect.width, h: s.previousRect.height } : null,
            cur: s.currentRect ? { x: s.currentRect.x, y: s.currentRect.y, w: s.currentRect.width, h: s.currentRect.height } : null,
          })),
        });
      }
    }).observe({ type: 'layout-shift', buffered: true });
  `,
});

await send("Page.navigate", { url });
await new Promise((r) => setTimeout(r, 15000));
const result = await send("Runtime.evaluate", {
  expression: `({
    cls: window.__cls,
    shifts: window.__shifts,
    width: window.innerWidth,
    samples: (window.__samples || []).filter((s, i, arr) => i === 0 || s.navH !== arr[i-1].navH || s.olH !== arr[i-1].olH || s.galleryY !== arr[i-1].galleryY || s.fonts !== arr[i-1].fonts || s.font !== arr[i-1].font || (s.cat && arr[i-1].cat && (s.cat.y !== arr[i-1].cat.y || s.cat.w !== arr[i-1].cat.w)))
  })`,
  returnByValue: true,
});
console.log(JSON.stringify(result.result.value, null, 2));
ws.close();
child.kill();
