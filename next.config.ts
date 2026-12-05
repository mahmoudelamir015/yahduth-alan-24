import type { NextConfig } from "next";

const DEFAULT_IMAGE_HOSTS = ["res.cloudinary.com", "picsum.photos", "i.picsum.photos", "fastly.picsum.photos"];

/**
 * نطاقات الصور المسموح بها = res.cloudinary.com + القيم في NEXT_PUBLIC_IMAGE_HOSTS (مفصولة بفاصلة).
 * المتغير يقرأ من apps/web/.env.local فقط، ولا تُكتب أي أسرار هنا.
 */
function resolveImageHosts(): string[] {
  const fromEnv = (process.env["NEXT_PUBLIC_IMAGE_HOSTS"] ?? "")
    .split(",")
    .map((host) => host.trim())
    .filter((host) => host.length > 0);

  return Array.from(new Set([...DEFAULT_IMAGE_HOSTS, ...fromEnv]));
}

const nextConfig: NextConfig = {
  reactStrictMode: true,

  /**
   * ملفات مواقيت الصلاة الثابتة (نبض اليوم) بتتقرأ من السيرفر وقت الرسم،
   * فلازم تكون موجودة في حزمة الدالة على Vercel — ومن هنا بنضمن ده.
   */
  outputFileTracingIncludes: {
    "/**": ["./public/data/nabd/**"],
  },

  async headers() {
    return [
      {
        // ملفات المواقيت بتتغير مرة واحدة في السنة، واسمها فيه السنة → كاش سنة كاملة.
        source: "/data/nabd/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        source: "/sw.js",
        headers: [{ key: "Cache-Control", value: "public, max-age=0, must-revalidate" }],
      },
    ];
  },

  images: {
    // Cloudinary يرجّع WebP تلقائياً (f_auto,q_auto) والأصل يُحوَّل على السيرفر.
    formats: ["image/webp"],
    minimumCacheTTL: 60 * 60 * 24 * 30,
    remotePatterns: resolveImageHosts().map((hostname) => ({
      protocol: "https" as const,
      hostname,
    })),
  },
};

export default nextConfig;
