import fs from "node:fs";
import path from "node:path";

/**
 * One-time / repeatable extraction of the Bangla govt-job roadmap from the
 * standalone HTML (bangla-roadmap/bangla-roadmap.html) into:
 *   src/content/bangla/roadmap.txt  (the outline, copied byte-for-byte)
 *   src/content/bangla/meta.json    (title, intro, plan cards, footer)
 *
 * Run: node scripts/extract-bangla.mjs
 */

const root = process.cwd();
const source = path.join(root, "bangla-roadmap", "bangla-roadmap.html");
const html = fs.readFileSync(source, "utf8").replace(/\r\n/g, "\n");

function decode(value) {
  return value
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&");
}

function must(match, label) {
  if (!match) throw new Error(`Could not find ${label} in source HTML`);
  return match;
}

const dataMatch = must(
  html.match(/<script type="text\/plain" id="data">\n([\s\S]*?)<\/script>/),
  "data block",
);
const data = dataMatch[1].replace(/\s+$/, "") + "\n";

const title = decode(must(html.match(/<header class="top">\s*<h1>([\s\S]*?)<\/h1>/), "h1")[1].trim());
const subtitle = decode(must(html.match(/<p class="sub">([\s\S]*?)<\/p>/), "subtitle")[1].trim());
const intro = must(html.match(/<section class="intro">([\s\S]*?)<\/section>/), "intro")[1];
const introTitle = decode(must(intro.match(/<h2>([\s\S]*?)<\/h2>/), "intro h2")[1].trim());
const introItems = [...must(intro.match(/<ul>([\s\S]*?)<\/ul>/), "intro ul")[1].matchAll(/<li>([\s\S]*?)<\/li>/g)].map(
  (m) => decode(m[1].trim()),
);
const plan = [...must(intro.match(/<div class="plan">([\s\S]*?)<\/div>\s*$/), "plan")[1].matchAll(
  /<div><b>([\s\S]*?)<\/b>([\s\S]*?)<\/div>/g,
)].map((m) => ({ title: decode(m[1].trim()), text: decode(m[2].trim()) }));
const footer = decode(must(html.match(/<footer>([\s\S]*?)<\/footer>/), "footer")[1].trim());
const searchPlaceholder = decode(
  must(html.match(/<input type="search" id="q" placeholder="([^"]*)"/), "search placeholder")[1],
);

// Validate the outline the same way the original page parsed it.
let parts = 0;
let mods = 0;
let items = 0;
const ignored = [];
data.split("\n").forEach((raw, index) => {
  const line = raw.replace(/\s+$/, "");
  if (!line.trim()) return;
  if (line.startsWith("## ")) return void (mods += 1);
  if (line.startsWith("# ")) return void (parts += 1);
  if (/^(\s*)- (.*)$/.test(line)) return void (items += 1);
  ignored.push(`${index + 1}: ${line}`);
});

if (ignored.length) {
  console.warn(`WARNING: ${ignored.length} line(s) would be ignored by the parser:`);
  ignored.forEach((line) => console.warn("  " + line));
}

const outDir = path.join(root, "src", "content", "bangla");
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, "roadmap.txt"), data, "utf8");
fs.writeFileSync(
  path.join(outDir, "meta.json"),
  `${JSON.stringify({ title, subtitle, introTitle, introItems, plan, footer, searchPlaceholder }, null, 2)}\n`,
  "utf8",
);

console.log(`bangla parts=${parts} modules=${mods} items=${items} ignored=${ignored.length}`);
console.log(`intro items=${introItems.length} plan cards=${plan.length}`);
