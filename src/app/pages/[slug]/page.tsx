import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageView } from "@/components/news/page-view";
import { publishedPage, type SitePage } from "@/lib/pages";

interface PageRouteProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageRouteProps): Promise<Metadata> {
  const { slug } = await params;
  const page: SitePage | null = await publishedPage(slug);
  // 404 حقيقي بدل 200 بصفحة "غير موجودة" (soft 404).
  if (!page) notFound();
  return { title: page.title, alternates: { canonical: `/pages/${encodeURIComponent(slug)}` } };
}

export default async function DynamicPage({ params }: PageRouteProps) {
  const { slug } = await params;
  const page = await publishedPage(slug);
  // غير موجودة أو is_published = false ← 404
  if (!page) notFound();
  return <PageView page={page} showEditorialBoard={page.slug === "about"} />;
}
