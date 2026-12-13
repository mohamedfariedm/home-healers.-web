#!/usr/bin/env node
// Replaces hardcoded Tailwind arbitrary hex colors (e.g. `bg-[#143087]/20`) with design-token classes.
// Usage: node scripts/codemod-colors.mjs [--dry]
import { readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
import { join, extname } from "node:path";

const ROOT = new URL("../src", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const DRY = process.argv.includes("--dry");

// Value is either a token for every utility, or { border, default } when lines/dividers need a different token.
const MAP = {
  "#143087": "brand",
  "#0f245f": "brand-950",
  "#0f2470": "brand-950",
  "#0f2468": "brand-950",
  "#0f2666": "brand-950",
  "#0f2d6a": "brand-950",
  "#1e40af": "brand-700",
  "#62a0f6": "sky",
  "#4f8ae8": "sky-600",
  "#5090e6": "sky-600",
  "#2f6fd6": "sky-700",
  "#1e1e1e": "ink",
  "#111827": "ink",
  "#374151": "ink-soft",
  "#4a5568": "ink-soft",
  "#475467": "ink-soft",
  "#667085": "ink-muted",
  "#6b7280": "ink-muted",
  "#7a8899": "ink-muted",
  "#6b7c8a": "ink-muted",
  "#7a8aa3": "ink-muted",
  "#98a2b3": "ink-subtle",
  "#9aa7c2": "ink-subtle",
  "#eff6fe": "sky-100",
  "#eaf1fe": "sky-100",
  "#dbeafe": "sky-200",
  "#d7e7fb": "sky-200",
  "#cee2fc": "sky-200",
  "#eef4ff": "brand-100",
  "#f0f4ff": "brand-100",
  "#e5eefc": "brand-200",
  "#dbe6ff": "brand-200",
  "#dbe7ff": "brand-200",
  "#f8faff": "brand-50",
  "#f5f8ff": "brand-50",
  "#f4f8ff": "brand-50",
  "#f8fbff": "brand-50",
  "#d7e4f8": { border: "line", default: "brand-300" },
  "#e6eef8": { border: "line-soft", default: "brand-200" },
  "#e4ebf7": { border: "line-soft", default: "brand-200" },
  "#e8eef8": { border: "line-soft", default: "brand-200" },
  "#e2eaf6": { border: "line-soft", default: "brand-200" },
  "#e8eaf3": { border: "line-soft", default: "brand-200" },
  "#c9d8f5": { border: "line", default: "brand-300" },
  "#d0d5dd": { border: "line-strong", default: "line-strong" },
  "#c5d0e0": { border: "line-strong", default: "line-strong" },
  "#d5d9e8": { border: "line-strong", default: "line-strong" },
  "#12b669": "success",
  "#16a34a": "success",
  "#ebfdf2": "surface-mint",
  "#f8992f": "warning",
  "#ffffff": "white",
  "#fff": "white",
};

const PREFIX =
  "(bg|text|border(?:-[trblxyse])?|divide|ring|ring-offset|outline|fill|stroke|from|via|to|placeholder|decoration|caret|accent|shadow)";
const RE = new RegExp(`\\b${PREFIX}-\\[(#[0-9a-fA-F]{3,6})\\]`, "g");

const isLine = (prefix) => prefix.startsWith("border") || prefix === "divide" || prefix === "outline";

// Tailwind neutral grays -> design tokens.
const GRAY = {
  text: { 900: "ink", 800: "ink", 700: "ink-soft", 600: "ink-soft", 500: "ink-muted", 400: "ink-subtle", 300: "ink-subtle" },
  border: { 100: "line-soft", 200: "line-soft", 300: "line", 600: "ink-muted", 700: "ink-soft" },
  ring: { 100: "line-soft", 200: "line-soft", 300: "line" },
  divide: { 100: "line-soft", 200: "line-soft", 300: "line" },
  bg: { 50: "surface-subtle", 100: "brand-50", 200: "brand-100", 300: "line" },
};
const GRAY_RE = /\b(text|border|ring|divide|bg)-(?:gray|slate)-(\d{2,3})\b/g;

// Default Tailwind palette colors -> semantic tokens (status colors, brand accents).
const PALETTE = {
  "text-red-500": "text-danger", "text-red-600": "text-danger", "text-red-700": "text-danger-strong",
  "text-red-800": "text-danger-strong", "bg-red-50": "bg-danger-soft", "bg-red-100": "bg-danger-soft",
  "bg-red-600": "bg-danger", "bg-red-700": "bg-danger-strong", "border-red-200": "border-danger/30",
  "border-red-300": "border-danger/40", "border-red-400": "border-danger/60", "border-red-500": "border-danger",
  "ring-red-400": "ring-danger/60", "from-red-500": "from-danger", "from-red-600": "from-danger",
  "to-red-600": "to-danger", "to-red-700": "to-danger-strong",

  "text-green-600": "text-success", "text-green-700": "text-success-strong", "text-green-800": "text-success-strong",
  "text-emerald-400": "text-success", "text-emerald-600": "text-success", "text-emerald-700": "text-success-strong",
  "text-teal-600": "text-success", "text-teal-800": "text-success-strong",
  "bg-green-50": "bg-success-soft", "bg-green-100": "bg-success-soft", "bg-emerald-50": "bg-success-soft",
  "bg-green-500": "bg-success", "bg-green-600": "bg-success", "bg-emerald-500": "bg-success",
  "bg-emerald-600": "bg-success-strong", "bg-teal-600": "bg-success", "bg-teal-700": "bg-success-strong",
  "border-green-200": "border-success/30", "border-green-300": "border-success/40",
  "border-emerald-100": "border-success/20", "border-teal-200": "border-success/30",
  "ring-emerald-500": "ring-success", "from-emerald-400": "from-success", "from-emerald-500": "from-success",
  "from-emerald-600": "from-success-strong", "via-green-500": "via-success", "to-green-500": "to-success",
  "to-green-600": "to-success", "to-green-700": "to-success-strong", "to-teal-500": "to-success",
  "from-teal-50": "from-success-soft", "to-cyan-50": "to-sky-50",

  "text-amber-800": "text-warning-strong", "text-amber-950": "text-warning-strong", "bg-amber-50": "bg-warning-soft",
  "bg-amber-50/50": "bg-warning-soft/50", "border-amber-200": "border-warning/30",
  "text-yellow-400": "text-amber-400", "fill-yellow-400": "fill-amber-400",

  "ring-blue-500": "ring-sky", "bg-blue-50": "bg-sky-50", "bg-blue-500": "bg-sky", "bg-blue-600": "bg-sky-600",
  "bg-blue-700": "bg-brand", "text-blue-600": "text-sky-700", "text-blue-700": "text-sky-700",
  "text-blue-800": "text-brand", "text-blue-100": "text-sky-100", "border-blue-100": "border-sky-100",
  "border-blue-200": "border-sky-200", "from-blue-50": "from-sky-50", "from-blue-400": "from-sky",
  "to-blue-500": "to-sky-600", "to-blue-50/20": "to-sky-50/20", "to-indigo-50": "to-sky-50",

  "ring-purple-500": "ring-sky", "bg-purple-500": "bg-brand", "bg-purple-600": "bg-brand",
  "bg-purple-700": "bg-brand-950", "from-purple-50": "from-brand-50", "to-violet-50": "to-brand-50",
  "border-purple-100": "border-brand-100",

  "from-gray-50": "from-surface-subtle", "via-gray-50/50": "via-surface-subtle/50", "from-gray-200": "from-line",
  "to-gray-300": "to-line-strong", "bg-gray-800": "bg-ink", "text-gray-200": "text-line",

  "shadow-sm": "shadow-xs", "shadow-md": "shadow-soft", "shadow-lg": "shadow-card",
  "shadow-xl": "shadow-lift", "shadow-2xl": "shadow-lift",
};
const PALETTE_RE = new RegExp(
  `(?<![\\w-])(${Object.keys(PALETTE).map((k) => k.replace(/[/]/g, "\\/")).sort((a, b) => b.length - a.length).join("|")})(?![\\w/-])`,
  "g",
);

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if ([".tsx", ".ts", ".jsx", ".js"].includes(extname(p))) out.push(p);
  }
  return out;
}

let files = 0;
let replaced = 0;
for (const file of walk(ROOT)) {
  const src = readFileSync(file, "utf8");
  let count = 0;
  const next = src
    .replace(RE, (match, prefix, hex) => {
      const entry = MAP[hex.toLowerCase()];
      if (!entry) return match;
      const token = typeof entry === "string" ? entry : isLine(prefix) ? entry.border : entry.default;
      count++;
      return `${prefix}-${token}`;
    })
    .replace(GRAY_RE, (match, prefix, shade) => {
      const token = GRAY[prefix]?.[shade];
      if (!token) return match;
      count++;
      return `${prefix}-${token}`;
    })
    .replace(PALETTE_RE, (match) => {
      count++;
      return PALETTE[match];
    });
  if (count) {
    files++;
    replaced += count;
    if (!DRY) writeFileSync(file, next, "utf8");
  }
}

console.log(`${DRY ? "[dry] " : ""}${replaced} replacements in ${files} files`);
