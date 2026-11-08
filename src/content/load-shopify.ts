import meta from "./shopify/meta.json";
import { loadMarkdownCourse } from "./load-markdown-course";
import type { MarkdownCourse, MarkdownCourseMeta } from "./types";

export function loadShopify(): MarkdownCourse {
  return loadMarkdownCourse("src/content/shopify", meta as MarkdownCourseMeta);
}
