import fs from "node:fs";
import path from "node:path";
import meta from "./math/meta.json";
import { parseRoadmap, type BanglaCourse } from "./load-bangla";

/** Math (job exam) roadmap: same outline format as the Bangla one. */
export function loadMath(): BanglaCourse {
  const source = fs.readFileSync(path.join(process.cwd(), "src/content/math/roadmap.txt"), "utf8");
  return { ...meta, parts: parseRoadmap(source) };
}
