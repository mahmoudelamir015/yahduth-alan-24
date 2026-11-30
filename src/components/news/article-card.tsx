"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { useState } from "react";
import type { Article } from "@/lib/news";
import { optimizedImageUrl } from "@/lib/utils";

const blurPlaceholder = "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI4MDAiIGhlaWdodD0iNDUwIj48ZmlsdGVyIGlkPSJiIj48ZmVUdXJidWxlbmNlIGJhc2VGcmVxdWVuY3k9Ii4wNSIgbnVtT2N0YXZlcz0iMiIvPjxmZURpc3BsYWNlbWVudE1hcCBpblN0PSJTb3VyY2VHcmFwaGljIiBzY2FsZT0iMTIiLz48L2ZpbHRlcj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWx0ZXI9InVybCgjYikiIGZpbGw9IiNkMWQ1ZGIiLz48L3N2Zz4=";

/**
 * كارت مقال.
 *
 * ملاحظة مهمة (باج إنتاجي اتصلح): كان مستخدم `whileInView` مع `initial={{opacity:0}}`،
 * فكل كارت تحت أول شاشة بيفضل عنده opacity:0 لحد ما المستخدم يعمل scroll.
 * النتيجة: الصفحة الرئيسية تبدو فاضية (9 من 12 كارت مش ظاهرين) في screenshot،
 * للزوار اللي مابيسحبوش،และ للـ crawlers. الباجات دي مش مكانها في خبر عاجل.
 * المحتوى بيظهر دلوقتي فوراً، والحركة بقت على الـ hover فقط (تحسين غير ضروري).
 */

export function ArticleCard({ article, priority = false }: { article: Article; priority?: boolean }) {
	const [imageLoaded, setImageLoaded] = useState(false);
	const reduceMotion = useReducedMotion();

	return (
		<motion.article
			initial={false}
			whileHover={reduceMotion ? undefined : { y: -5 }}
			transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
			className="group overflow-hidden rounded-xl border border-border/80 bg-card shadow-[0_8px_24px_rgba(15,23,42,0.05)] transition-[box-shadow,border-color] duration-300 hover:border-primary/20 hover:shadow-[0_18px_38px_rgba(15,23,42,0.12)]"
		>
			{article.cover_image_url && (
				<div className="relative aspect-video overflow-hidden bg-muted">
					{!imageLoaded && <div aria-hidden className="news-shimmer absolute inset-0 z-10" />}
					<Image
						src={optimizedImageUrl(article.cover_image_url)}
						alt={article.cover_image_alt ?? article.title}
						width={800}
						height={450}
						priority={priority}
						sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
						placeholder="blur"
						blurDataURL={blurPlaceholder}
						onLoad={() => setImageLoaded(true)}
						onError={() => setImageLoaded(true)}
						className="h-full w-full object-cover transition-[transform,filter] duration-500 ease-out group-hover:scale-[1.035]"
					/>
				</div>
			)}
			<div className="p-4 md:p-5">
				<p className="text-sm font-bold text-primary">{article.category?.name ?? "أخبار"}</p>
				<h2 className="mt-2 font-heading text-lg font-extrabold leading-relaxed">
					<Link href={`/article/${article.slug}`} className="transition-colors duration-200 hover:text-primary">{article.title}</Link>
				</h2>
				{article.excerpt && <p className="mt-2 line-clamp-2 text-sm leading-7 text-muted-foreground">{article.excerpt}</p>}
			</div>
		</motion.article>
	);
}
