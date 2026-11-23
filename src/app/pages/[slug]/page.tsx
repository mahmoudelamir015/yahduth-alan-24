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
  return { title: page ? page.title : "الصفحة غير موجودة" };
}

export default async function DynamicPage({ params }: PageRouteProps) {
  const { slug } = await params;
  const page = await publishedPage(slug);
  // غير موجودة أو is_published = false ← 404
  if (!page) notFound();
  return <PageView page={page} showEditorialBoard={page.slug === "about"} />;
}
