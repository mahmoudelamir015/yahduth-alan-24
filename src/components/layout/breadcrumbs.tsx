import Link from "next/link";

export function Breadcrumbs({ items }: { items: { label: string; href?: string }[] }) {
  return <nav aria-label="مسار التنقل" className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">{items.map((item, index) => <span key={`${item.label}-${index}`} className="flex items-center gap-x-2">{index > 0 && <span aria-hidden>/</span>}{item.href ? <Link href={item.href} className="transition-colors hover:text-primary">{item.label}</Link> : <span className="text-foreground/70">{item.label}</span>}</span>)}</nav>;
}
