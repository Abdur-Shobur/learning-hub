import fs from "node:fs";
import path from "node:path";
import type { MarkdownCourse, MarkdownCourseMeta } from "./types";

export function loadMarkdownCourse(
  contentDir: string,
  meta: MarkdownCourseMeta,
): MarkdownCourse {
  const lessonsDir = path.join(process.cwd(), contentDir, "lessons");
  return {
    ...meta,
    roadmap: meta.roadmap.replace(/\r\n/g, "\n"),
    weeks: meta.weeks.map((week) => ({
      ...week,
      lessons: week.lessons.map((lesson) => ({
        ...lesson,
        markdown: fs
          .readFileSync(path.join(lessonsDir, lesson.file), "utf8")
          .replace(/\r\n/g, "\n"),
      })),
    })),
  };
}
