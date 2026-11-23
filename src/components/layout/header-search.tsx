"use client";

import { Search, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

export function HeaderSearch({ placeholder = "ابحث في الأخبار" }: { placeholder?: string }) {
	const [open, setOpen] = useState(false);
	const [query, setQuery] = useState("");
	const router = useRouter();

	function submit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		const value = query.trim();
		router.push(value ? `/search?q=${encodeURIComponent(value)}` : "/search");
		setOpen(false);
	}

	if (!open)
		return (
			<button
				type="button"
				onClick={() => setOpen(true)}
				aria-label="فتح البحث"
				aria-expanded="false"
				className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-border text-foreground transition-colors hover:border-primary hover:text-primary"
			>
				<Search className="h-5 w-5" aria-hidden />
			</button>
		);

	return (
		<form
			onSubmit={submit}
			role="search"
			className="flex min-w-0 items-center gap-1 rounded-md border border-primary bg-background p-1 shadow-sm"
		>
			<label htmlFor="header-search" className="sr-only">
				ابحث في الأخبار
			</label>
			<input
				id="header-search"
				value={query}
				onChange={(event) => setQuery(event.target.value)}
				autoFocus
				placeholder={placeholder}
				className="min-w-0 w-28 bg-transparent px-2 py-1 text-sm outline-none sm:w-48"
			/>
			<button
				type="submit"
				aria-label="تنفيذ البحث"
				className="rounded p-2 text-primary hover:bg-muted"
			>
				<Search className="h-5 w-5" aria-hidden />
			</button>
			<button
				type="button"
				onClick={() => {
					setOpen(false);
					setQuery("");
				}}
				aria-label="إغلاق البحث"
				className="rounded p-2 hover:bg-muted"
			>
				<X className="h-5 w-5" aria-hidden />
			</button>
		</form>
	);
}
