import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

/**
 * Renders public/icons/icon.svg into the PNG sizes the PWA manifest needs.
 * Run: node scripts/generate-icons.mjs
 *
 * `sharp` ships with Next.js (optional dependency) but is not a top-level dep,
 * so we resolve it from the pnpm store when a plain require() fails.
 */
const root = process.cwd();
const require = createRequire(import.meta.url);

function loadSharp() {
  try {
    return require("sharp");
  } catch {
    const store = path.join(root, "node_modules", ".pnpm");
    const found = fs.readdirSync(store).find((name) => name.startsWith("sharp@"));
    if (!found) throw new Error("sharp not found. Run: pnpm add -D sharp");
    return require(path.join(store, found, "node_modules", "sharp"));
  }
}

const sharp = loadSharp();
const dir = path.join(root, "public", "icons");
const svg = fs.readFileSync(path.join(dir, "icon.svg"));

/** Full-bleed background with the artwork shrunk into the maskable safe zone. */
const maskableSvg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <rect width="512" height="512" fill="#0a0d13"/>
  <g transform="translate(256 256) scale(0.72) translate(-256 -256)">
    ${svg
      .toString()
      .replace(/<svg[^>]*>/, "")
      .replace("</svg>", "")
      .replace(/<rect width="512"[^>]*\/>/, "")
      .replace(/<rect x="14"[^>]*\/>/, "")}
  </g>
</svg>`);

const jobs = [
  { file: "icon-192.png", size: 192, input: svg },
  { file: "icon-512.png", size: 512, input: svg },
  { file: "icon-maskable-512.png", size: 512, input: maskableSvg },
  // iOS ignores transparency and rounds corners itself → full-bleed square.
  { file: "apple-touch-icon.png", size: 180, input: maskableSvg },
];

for (const job of jobs) {
  await sharp(job.input, { density: 384 }).resize(job.size, job.size).png().toFile(path.join(dir, job.file));
  console.log(`wrote public/icons/${job.file} (${job.size}x${job.size})`);
}
