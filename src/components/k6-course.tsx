import { MarkdownCourseView } from "@/components/markdown-course";
import type { MarkdownCourse } from "@/content/types";

export function K6CourseView({ course }: { course: MarkdownCourse }) {
  return <MarkdownCourseView course={course} />;
}
