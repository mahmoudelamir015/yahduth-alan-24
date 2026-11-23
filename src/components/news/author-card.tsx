import Link from "next/link";
import type { Author } from "@/lib/news";

export function AuthorCard({ author, logoUrl, link = true }: { author: Author; logoUrl?: string | null; link?: boolean }) {
  const name = author.full_name?.trim() || "فريق التحرير";
  const body = <><img src={author.avatar_url || logoUrl || "/logo-new.png"} alt={`صورة ${name}`} className="h-16 w-16 shrink-0 rounded-full border border-border bg-white object-cover p-1" /><span className="min-w-0"><span className="block truncate font-heading font-extrabold text-foreground">{name}</span><span className="mt-1 block text-sm text-muted-foreground">{author.job_title || "كاتب"}</span></span></>;
  const className = "flex items-center gap-3 rounded-xl border border-border bg-card p-4 shadow-[0_8px_24px_rgba(15,23,42,0.08)] transition duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-[0_14px_30px_rgba(15,23,42,0.12)]";
  return link ? <Link href={`/author/${author.id}`} className={className}>{body}</Link> : <div className={className}>{body}</div>;
}
