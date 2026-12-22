import "@/app/bangla-roadmap.css";
import { Noto_Serif_Bengali } from "next/font/google";
import { BanglaRoadmap } from "@/components/bangla-roadmap";
import type { BanglaCourse } from "@/content/load-bangla";

const serif = Noto_Serif_Bengali({
  variable: "--font-noto-serif-bengali",
  subsets: ["bengali", "latin"],
  display: "swap",
});

export function EnglishRoadmapView({ course }: { course: BanglaCourse }) {
  return (
    <BanglaRoadmap
      course={course}
      fontClass={serif.variable}
      storageKey="en-govt-roadmap-v1"
      exportName="english-roadmap-progress"
    />
  );
}
