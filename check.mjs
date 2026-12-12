#!/usr/bin/env node
// Scans a project for Shea's design tells. Usage: node check.mjs [folder]
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const root = process.argv[2] || ".";
const exts = /\.(html?|css|scss|less|jsx?|tsx?|vue|svelte|astro|mdx?)$/i;
const skip = /^(node_modules|\.git|dist|build|\.next|out|coverage|vendor)$/;
const thick = String.raw`(?:[2-9]|[1-9]\d+)(?:\.\d+)?px|\d*\.?\d+(?:rem|em)`;

const rules = [
  ["fail", "side stripe (thick border on one side)", new RegExp(String.raw`border-(?:left|right|inline-start|inline-end)(?:-width)?\s*:\s*(?:${thick})|border(?:Left|Right)(?:Width)?\s*:\s*['"\x60]?\s*(?:${thick})|(?<![\w-])border-[lrse]-(?:[2-9]|\[)|inset\s+-?(?:[2-9]|[1-9]\d+)px\s+0(?:px)?\s+0`)],
  ["fail", "em dash in copy", /—/],
  ["fail", "rejected font", /Fraunces|Spectral|Bricolage|Anybody|IBM Plex Mono/],
  ["warn", "hover lifts upward (scale instead)", /:hover[^{]*\{[^}]*translateY\(-|hover:-translate-y/],
  ["warn", "hairline or divider", /border(?:-top|-bottom)?\s*:\s*1px\s+solid|<hr\b|\bdivide-[xy]\b/],
  ["warn", "all-caps label", /text-transform\s*:\s*uppercase|\buppercase\b(?=[^"'`]*tracking)/],
  ["warn", "pill shape (prefer rounded rectangle)", /border-radius\s*:\s*(?:9{3,}|[5-9]\d{2,})px|rounded-full/],
  ["warn", "warm cream or paper background", /#f4f3f1|#faf7f2|#f5f0e8|#fbf8f3|#f7f3ec|#fdf6e3|\bbeige\b|\bcornsilk\b/i],
];

const files = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    if (skip.test(name)) continue;
    const p = join(dir, name);
    const s = statSync(p);
    if (s.isDirectory()) walk(p);
    else if (exts.test(name) && s.size < 2_000_000) files.push(p);
  }
})(root);

let fails = 0, warns = 0;
for (const f of files) {
  const lines = readFileSync(f, "utf8").split("\n");
  lines.forEach((line, i) => {
    for (const [level, label, re] of rules) {
      if (level === "fail" && label.startsWith("em dash") && /\.(css|scss|less)$/i.test(f)) continue;
      if (re.test(line)) {
        level === "fail" ? fails++ : warns++;
        console.log(`${level.toUpperCase()}  ${relative(root, f)}:${i + 1}  ${label}`);
      }
    }
  });
}
console.log(`\n${files.length} files, ${fails} fail, ${warns} warn`);
process.exit(fails ? 1 : 0);
