// Mechanical framer-motion -> CSS codemod (reveal-on-scroll + hover scale). Strips motion props with brace matching.
const fs = require("fs");
const STRIP = new Set(["initial", "animate", "exit", "whileInView", "whileHover", "whileTap", "transition", "viewport", "variants", "layout", "layoutId", "custom"]);
const REVEAL_TRIGGER = new Set(["initial", "whileInView"]);

function matchBrace(s, i) { // s[i] === '{'
  let d = 0, q = null;
  for (; i < s.length; i++) {
    const c = s[i];
    if (q) { if (c === "\\") i++; else if (c === q) q = null; continue; }
    if (c === '"' || c === "'" || c === "`") { q = c; continue; }
    if (c === "{") d++;
    else if (c === "}") { d--; if (d === 0) return i; }
  }
  return -1;
}

function transformTag(src, startIdx) {
  // startIdx points at "<motion.tag"; returns [newText, endIdx of the opening tag]
  const m = /^<motion\.([a-zA-Z0-9]+)/.exec(src.slice(startIdx));
  const tag = m[1];
  let i = startIdx + m[0].length;
  let attrs = [];
  let flags = { reveal: false, hover: false };
  while (i < src.length) {
    while (/\s/.test(src[i])) i++;
    if (src[i] === ">" || (src[i] === "/" && src[i + 1] === ">")) break;
    if (src[i] === "{") { const e = matchBrace(src, i); attrs.push(src.slice(i, e + 1)); i = e + 1; continue; } // {...spread}
    const nm = /^[a-zA-Z0-9_:-]+/.exec(src.slice(i));
    const name = nm[0]; i += name.length;
    let val = null;
    if (src[i] === "=") {
      i++;
      if (src[i] === "{") { const e = matchBrace(src, i); val = src.slice(i, e + 1); i = e + 1; }
      else { const q = src[i]; const e = src.indexOf(q, i + 1); val = src.slice(i, e + 1); i = e + 1; }
    }
    if (STRIP.has(name)) {
      if (REVEAL_TRIGGER.has(name)) flags.reveal = true;
      if (name === "whileHover") flags.hover = true;
      continue;
    }
    attrs.push(val === null ? name : `${name}=${val}`);
  }
  const extra = [flags.reveal ? "reveal" : "", flags.hover ? "transition-transform duration-300 hover:scale-[1.03]" : ""].filter(Boolean).join(" ");
  if (extra) {
    const ci = attrs.findIndex((a) => a.startsWith("className="));
    if (ci >= 0) {
      const v = attrs[ci].slice("className=".length);
      if (v.startsWith('"')) attrs[ci] = `className=${v.slice(0, -1)} ${extra}"`;
      else if (v.startsWith("{`")) attrs[ci] = `className={${v.slice(1, -1).slice(0, -1)} ${extra}\`}`;
      else attrs[ci] = `className={\`\${${v.slice(1, -1)}} ${extra}\`}`;
    } else attrs.unshift(`className="${extra}"`);
  }
  const selfClose = src[i] === "/";
  const end = selfClose ? i + 2 : i + 1;
  return [`<${tag}${attrs.length ? " " + attrs.join(" ") : ""}${selfClose ? " />" : ">"}`, end];
}

for (const file of process.argv.slice(2)) {
  let s = fs.readFileSync(file, "utf8").replace(/\r/g, "");
  if (!s.includes("framer-motion")) continue;
  let out = "", i = 0;
  while (i < s.length) {
    const j = s.indexOf("<motion.", i);
    if (j < 0) { out += s.slice(i); break; }
    out += s.slice(i, j);
    const [txt, end] = transformTag(s, j);
    out += txt; i = end;
  }
  out = out.replace(/<\/motion\.([a-zA-Z0-9]+)>/g, "</$1>")
    .replace(/import\s*\{[^}]*\}\s*from\s*["']framer-motion["'];?\n/g, "");
  fs.writeFileSync(file, out);
  console.log("codemod:", file);
}
