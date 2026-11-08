import meta from "./k6/meta.json";
import { loadMarkdownCourse } from "./load-markdown-course";
import type { MarkdownCourse, MarkdownCourseMeta } from "./types";

export type K6Course = MarkdownCourse;

export function loadK6(): MarkdownCourse {
  return loadMarkdownCourse("src/content/k6", meta as MarkdownCourseMeta);
}
