import type { MetadataRoute } from "next";
import { courses } from "@/content/catalog";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Roadmap Hub — সব কোর্স এক জায়গায়",
    short_name: "Roadmap Hub",
    description: "বাংলা শেখার রোডম্যাপ। সব কোর্স এক জায়গায়, ইন্টারনেট ছাড়াও পড়া যায়।",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    lang: "bn",
    dir: "ltr",
    background_color: "#0a0d13",
    theme_color: "#0a0d13",
    categories: ["education", "productivity"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: courses
      .filter((course) => course.status === "ready")
      .map((course) => ({
        name: course.title,
        short_name: course.title.length > 24 ? `${course.title.slice(0, 22)}…` : course.title,
        url: `/learn/${course.slug}`,
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      })),
  };
}
