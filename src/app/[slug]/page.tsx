import { redirect } from "next/navigation";

export default async function LegacyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  redirect(`/pages/${encodeURIComponent(slug)}`);
}
