import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BanglaRoadmapView } from "@/components/bangla-roadmap-view";
import { EnglishRoadmapView } from "@/components/english-roadmap-view";
import { MathRoadmapView } from "@/components/math-roadmap-view";
import { MarkdownCourseView } from "@/components/markdown-course";
import { SeoCourseView } from "@/components/seo-course";
import { courses } from "@/content/catalog";
import { loadBangla } from "@/content/load-bangla";
import { loadEnglish } from "@/content/load-english";
import { loadMath } from "@/content/load-math";
import { loadK6 } from "@/content/load-k6";
import { loadSeo } from "@/content/load-seo";
import { loadShopify } from "@/content/load-shopify";

export const dynamicParams = false;

export function generateStaticParams() {
  return courses.filter((course) => course.status === "ready").map((course) => ({ slug: course.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const course = courses.find((item) => item.slug === slug);
  if (!course) return {};
  return { title: course.title, description: course.description };
}

export default async function LearnPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (slug === "k6-load-testing") return <MarkdownCourseView course={loadK6()} />;
  if (slug === "shopify") return <MarkdownCourseView course={loadShopify()} />;
  if (slug === "seo") return <SeoCourseView course={loadSeo()} />;
  if (slug === "bangla-roadmap") return <BanglaRoadmapView course={loadBangla()} />;
  if (slug === "english-roadmap") return <EnglishRoadmapView course={loadEnglish()} />;
  if (slug === "math-roadmap") return <MathRoadmapView course={loadMath()} />;
  notFound();
}
