import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/**
 * روابط وسائط Cloudinary: نضيف f_auto,q_auto عشان المتصفح يستلم صيغة حديثة
 * (WebP/AVIF) بجودة مضبوطة. أي رابط تاني (picsum مثلاً) يفضل زي ما هو.
 */
export function optimizedImageUrl(src: string): string {
  if (!src.startsWith("https://res.cloudinary.com/") || src.includes("/image/upload/f_auto")) return src;
  return src.replace("/image/upload/", "/image/upload/f_auto,q_auto/");
}
