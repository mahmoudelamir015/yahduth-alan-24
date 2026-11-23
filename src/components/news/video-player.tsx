"use client";
import { Maximize } from "lucide-react";
import { useRef } from "react";

function embedUrl(url: string): string | null {
  try { const parsed = new URL(url); if (parsed.hostname.includes("youtube.com")) { const id = parsed.searchParams.get("v"); return id ? `https://www.youtube-nocookie.com/embed/${id}` : null; } if (parsed.hostname === "youtu.be") return `https://www.youtube-nocookie.com/embed/${parsed.pathname.slice(1)}`; if (parsed.hostname.includes("vimeo.com")) return `https://player.vimeo.com/video/${parsed.pathname.split("/").filter(Boolean).pop()}`; return null; } catch { return null; }
}
export function VideoPlayer({ url, title = "مقطع فيديو" }: { url: string; title?: string }) { const video = useRef<HTMLVideoElement>(null); const embed = embedUrl(url); if (embed) return <div className="relative mt-6 aspect-video overflow-hidden rounded-xl bg-black"><iframe src={embed} title={title} className="size-full" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowFullScreen /></div>; return <div className="relative mt-6"><video ref={video} controls className="aspect-video w-full rounded-xl bg-black" preload="metadata"><source src={url} /></video><button aria-label="عرض الفيديو بملء الشاشة" onClick={() => video.current?.requestFullscreen()} className="absolute bottom-3 left-3 rounded bg-black/70 p-2 text-white"><Maximize size={18} /></button></div>; }
