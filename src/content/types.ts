export type CourseLessonMeta = {
  id: string;
  num: string;
  badge: string;
  title: string;
  file: string;
  bonus: boolean;
};

export type CourseWeekMeta = {
  id: string;
  label: string;
  navLabel: string;
  lessons: CourseLessonMeta[];
};

export type MarkdownCourseMeta = {
  brand: { mark: string; title: string; subtitle: string };
  menuLabel: string;
  kicker: string;
  title: string;
  highlight: string;
  ledes: string[];
  noteLabel: string;
  note: string;
  stats: Array<{ n: string; l: string }>;
  roadmapHeadings: string[];
  roadmap: string;
  footer: string;
  weeks: CourseWeekMeta[];
};

export type MarkdownLesson = CourseLessonMeta & {
  markdown: string;
};

export type MarkdownWeek = Omit<CourseWeekMeta, "lessons"> & {
  lessons: MarkdownLesson[];
};

export type MarkdownCourse = Omit<MarkdownCourseMeta, "weeks" | "roadmap"> & {
  roadmap: string;
  weeks: MarkdownWeek[];
};
