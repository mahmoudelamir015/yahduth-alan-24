import type { NextConfig } from "next";

const DEFAULT_IMAGE_HOSTS = ["res.cloudinary.com", "picsum.photos", "i.picsum.photos", "fastly.picsum.photos"];

/**
 * نطاقات الصور المسموح بها = res.cloudinary.com + القيم في NEXT_PUBLIC_IMAGE_HOSTS (مفصولة بفاصلة).
 * المتغير يقرأ من apps/web/.env.local فقط، ولا تُكتب أي أسرار هنا.
 */
function resolveImageHosts(): string[] {
  const fromEnv = (process.env.NEXT_PUBLIC_IMAGE_HOSTS ?? "")
    .split(",")
    .map((host) => host.trim())
    .filter((host) => host.length > 0);

  return Array.from(new Set([...DEFAULT_IMAGE_HOSTS, ...fromEnv]));
}

const nextConfig: NextConfig = {
  reactStrictMode: true,

  images: {
    remotePatterns: resolveImageHosts().map((hostname) => ({
      protocol: "https" as const,
      hostname,
    })),
  },
};

export default nextConfig;
