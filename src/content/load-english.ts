import fs from "node:fs";
import path from "node:path";
import meta from "./english/meta.json";
import { parseRoadmap, type BanglaCourse } from "./load-bangla";

/** English (job exam) roadmap: same outline format as the Bangla one. */
export function loadEnglish(): BanglaCourse {
  const source = fs.readFileSync(path.join(process.cwd(), "src/content/english/roadmap.txt"), "utf8");
  return { ...meta, parts: parseRoadmap(source) };
}
