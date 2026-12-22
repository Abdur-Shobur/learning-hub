import fs from "node:fs";
import path from "node:path";
import meta from "./bangla/meta.json";

export type RoadmapNode = {
  id: string;
  text: string;
  kids: RoadmapNode[];
};

export type RoadmapModule = {
  id: string;
  title: string;
  week: string;
  items: RoadmapNode[];
};

export type RoadmapPart = {
  title: string;
  mods: RoadmapModule[];
};

export type BanglaCourse = {
  title: string;
  subtitle: string;
  introTitle: string;
  introItems: string[];
  plan: { title: string; text: string }[];
  footer: string;
  searchPlaceholder: string;
  /** Optional extra card sections (weekly plan, routine…) shown after the intro. */
  extras?: { title: string; note?: string; cards: { title: string; text: string }[] }[];
  parts: RoadmapPart[];
};

/** djb2 — identical to the standalone page so old backup files keep working. */
function hash(value: string) {
  let h = 5381;
  for (let i = 0; i < value.length; i += 1) {
    h = ((h << 5) + h + value.charCodeAt(i)) | 0;
  }
  return (h >>> 0).toString(36);
}

/**
 * Outline format:
 *   # Part title
 *   ## Module title @ week label
 *   - item
 *     - sub item (2 spaces per level)
 */
export function parseRoadmap(source: string): RoadmapPart[] {
  const parts: RoadmapPart[] = [];
  const used = new Set<string>();
  const uid = (base: string) => {
    let id = base;
    let i = 1;
    while (used.has(id)) id = `${base}-${i++}`;
    used.add(id);
    return id;
  };

  let part: RoadmapPart | null = null;
  let mod: RoadmapModule | null = null;
  let stack: RoadmapNode[] = [];

  for (const raw of source.replace(/\r\n/g, "\n").split("\n")) {
    const line = raw.replace(/\s+$/, "");
    if (!line.trim()) continue;

    if (line.startsWith("## ")) {
      if (!part) continue;
      const rest = line.slice(3);
      const at = rest.lastIndexOf(" @ ");
      const title = at > -1 ? rest.slice(0, at) : rest;
      const week = at > -1 ? rest.slice(at + 3) : "";
      mod = { id: uid(`m${hash(`${part.title}|${title}`)}`), title, week, items: [] };
      part.mods.push(mod);
      stack = [];
      continue;
    }

    if (line.startsWith("# ")) {
      part = { title: line.slice(2), mods: [] };
      parts.push(part);
      continue;
    }

    const match = /^(\s*)- (.*)$/.exec(line);
    if (!match || !mod) continue;

    const level = Math.floor(match[1].length / 2);
    const parent = level > 0 ? stack[level - 1] : undefined;
    const node: RoadmapNode = {
      id: uid(`i${hash(`${mod.id}|${parent ? parent.id : ""}|${match[2]}`)}`),
      text: match[2],
      kids: [],
    };
    (parent ? parent.kids : mod.items).push(node);
    stack.length = level;
    stack[level] = node;
  }

  return parts;
}

export function loadBangla(): BanglaCourse {
  const source = fs.readFileSync(path.join(process.cwd(), "src/content/bangla/roadmap.txt"), "utf8");
  return { ...meta, parts: parseRoadmap(source) };
}
