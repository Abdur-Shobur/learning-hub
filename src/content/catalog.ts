export type CourseStatus = "ready" | "soon";

export type CourseSummary = {
  slug: string;
  title: string;
  tag: string;
  icon: string;
  accent: string;
  description: string;
  days: number;
  weeks: number;
  status: CourseStatus;
};

/**
 * Home page list. Set status to "ready" when the course page exists.
 * k6 / Shopify day: add src/content/<course>/lessons/<id>.md and register it in meta.json.
 * SEO guide: update src/content/seo/body.html and, if needed, src/content/seo/nav.json.
 * Bangla roadmap: edit the outline in src/content/bangla/roadmap.txt (# part, ## chapter @ week, - topic).
 * English roadmap: same format in src/content/english/roadmap.txt; intro, weekly plan and routine in meta.json.
 * Math roadmap: same format in src/content/math/roadmap.txt and meta.json.
 */
export const courses: CourseSummary[] = [
  {
    slug: "k6-load-testing",
    title: "k6 Load Testing",
    tag: "Performance / DevOps",
    icon: "k6",
    accent: "#FFB454",
    description:
      "৩০ দিনে শূন্য থেকে প্রোডাকশন পর্যন্ত — script লেখা থেকে scenario, threshold, Grafana monitoring ও CI/CD gate পর্যন্ত।",
    days: 30,
    weeks: 4,
    status: "ready",
  },
  {
    slug: "seo",
    title: "SEO শেখার গাইড",
    tag: "SEO / Content",
    icon: "SEO",
    accent: "#6FD9A7",
    description:
      "Google ও AI Search-এ নিজের সাইট দৃশ্যমান করতে Technical, Content, Local ও AI Search SEO — ৪ সপ্তাহের হাতে-কলমে গাইড।",
    days: 30,
    weeks: 4,
    status: "ready",
  },
  {
    slug: "shopify",
    title: "Shopify Liquid Setup",
    tag: "Ecommerce / Theme",
    icon: "SH",
    accent: "#96BF48",
    description:
      "Windows-এ Shopify CLI, theme pull, Cursor, local preview, GitHub backup এবং unpublished preview theme — নিরাপদ workflow।",
    days: 7,
    weeks: 2,
    status: "ready",
  },
  {
    slug: "bangla-roadmap",
    title: "বাংলা ১ম ও ২য় পত্র — সরকারি চাকরির রোডম্যাপ",
    tag: "Bangla / সরকারি চাকরি",
    icon: "বাং",
    accent: "#E8836B",
    description:
      "বিসিএস, ব্যাংক, পিএসসি নন-ক্যাডার, প্রাথমিক ও NTRCA — বাংলা ব্যাকরণ, সাহিত্য ও লিখিত অংশের পুরো সিলেবাস চেকলিস্টসহ ৩২ সপ্তাহের রোডম্যাপ।",
    days: 224,
    weeks: 32,
    status: "ready",
  },
  {
    slug: "english-roadmap",
    title: "English (Grammar, Vocabulary ও Literature) — সরকারি চাকরির রোডম্যাপ",
    tag: "English / সরকারি চাকরি",
    icon: "EN",
    accent: "#7AA2F7",
    description:
      "বিসিএস, ব্যাংক ও অন্যান্য নিয়োগ পরীক্ষার English: Grammar, Vocabulary, Literature ও Written অংশের পুরো সিলেবাস চেকলিস্ট, সপ্তাহভিত্তিক রোডম্যাপ ও দৈনিক ৫ ঘণ্টার রুটিন।",
    days: 224,
    weeks: 32,
    status: "ready",
  },
  {
    slug: "math-roadmap",
    title: "গণিত (Math) — সরকারি চাকরির রোডম্যাপ",
    tag: "Math / সরকারি চাকরি",
    icon: "গণি",
    accent: "#C792EA",
    description:
      "বিসিএস, ব্যাংক ও অন্যান্য নিয়োগ পরীক্ষার গণিত: পাটিগণিত, বীজগণিত, জ্যামিতি, পরিমিতি, ত্রিকোণমিতি, পরিসংখ্যান ও মানসিক দক্ষতার পুরো চেকলিস্ট, সপ্তাহভিত্তিক রোডম্যাপ ও দৈনিক ৫ ঘণ্টার রুটিন।",
    days: 224,
    weeks: 32,
    status: "ready",
  },
];
