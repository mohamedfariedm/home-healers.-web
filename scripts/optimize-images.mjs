// Build-time asset optimiser: fake-SVGs (embedded base64 rasters) -> WebP, real SVGs -> SVGO, big PNG/JPG -> WebP.
// Usage: node scripts/optimize-images.mjs   (idempotent; rewrites references in src/)
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { optimize } from "svgo";

const ROOT = path.resolve("public/assets");
const SRC = path.resolve("src");
const converted = new Map(); // "/assets/..x.svg" -> "/assets/..x.webp"

const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const rel = (f) => "/" + path.relative(path.resolve("public"), f).split(path.sep).join("/");
const kb = (n) => (n / 1024).toFixed(0) + "kB";

for (const file of walk(ROOT)) {
  const ext = path.extname(file).toLowerCase();
  const size = fs.statSync(file).size;

  if (ext === ".svg" && size > 20_000) {
    const text = fs.readFileSync(file, "utf8");
    const m = text.match(/data:image\/(png|jpe?g|webp);base64,([A-Za-z0-9+/=\s]+)/);
    if (m) {
      // Rasterize the SVG AS RENDERED (honours its viewBox, crop and transform); never extract the raw bitmap.
      const w = Number(text.match(/<svg[^>]*\swidth="(\d+)/)?.[1] ?? 800);
      let img = sharp(Buffer.from(text), { density: 144 }).resize({ width: Math.min(w * 2, 1600) });
      const out = file.replace(/\.svg$/i, ".webp");
      await img.webp({ quality: 80, effort: 5 }).toFile(out);
      converted.set(rel(file), rel(out));
      console.log(`fake-svg -> webp  ${rel(file)}  ${kb(size)} -> ${kb(fs.statSync(out).size)}`);
      fs.rmSync(file);
    } else {
      const res = optimize(text, { multipass: true, floatPrecision: 2, plugins: ["preset-default"] });
      fs.writeFileSync(file, res.data);
      console.log(`svgo              ${rel(file)}  ${kb(size)} -> ${kb(Buffer.byteLength(res.data))}`);
    }
  } else if ([".png", ".jpg", ".jpeg"].includes(ext) && size > 150_000) {
    const out = file.replace(/\.(png|jpe?g)$/i, ".webp");
    await sharp(file).resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 80, effort: 5 }).toFile(out);
    converted.set(rel(file), rel(out));
    console.log(`raster -> webp    ${rel(file)}  ${kb(size)} -> ${kb(fs.statSync(out).size)}`);
    fs.rmSync(file);
  }
}

if (converted.size) {
  for (const f of walk(SRC).filter((f) => /\.(tsx?|css)$/.test(f))) {
    let s = fs.readFileSync(f, "utf8"), changed = false;
    for (const [from, to] of converted) if (s.includes(from)) { s = s.split(from).join(to); changed = true; }
    if (changed) fs.writeFileSync(f, s);
  }
}
console.log(`done. converted ${converted.size} file(s).`);
