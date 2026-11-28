"use client";

import Image from "next/image";
import { useState } from "react";
import { optimizedImageUrl } from "@/lib/utils";

const blurPlaceholder = "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI4MDAiIGhlaWdodD0iNDUwIj48ZmlsdGVyIGlkPSJiIj48ZmVUdXJidWxlbmNlIGJhc2VGcmVxdWVuY3k9Ii4wNSIgbnVtT2N0YXZlcz0iMiIvPjxmZURpc3BsYWNlbWVudE1hcCBpblN0PSJTb3VyY2VHcmFwaGljIiBzY2FsZT0iMTIiLz48L2ZpbHRlcj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWx0ZXI9InVybCgjYikiIGZpbGw9IiNkMWQ1ZGIiLz48L3N2Zz4=";

interface NewsImageProps {
  src: string;
  alt: string;
  width: number;
  height: number;
  priority?: boolean;
  className?: string;
}

export function NewsImage({ src, alt, width, height, priority = false, className = "" }: NewsImageProps) {
  const [loaded, setLoaded] = useState(false);

  return (
    <div className={`relative overflow-hidden bg-slate-200 ${className}`}>
      {!loaded && <div aria-hidden className="news-shimmer absolute inset-0 z-10" />}
      <Image
        src={optimizedImageUrl(src)}
        alt={alt}
        width={width}
        height={height}
        priority={priority}
        placeholder="blur"
        blurDataURL={blurPlaceholder}
        onLoad={() => setLoaded(true)}
        onError={() => setLoaded(true)}
        className={`h-full w-full object-cover transition-[filter,transform,opacity] duration-500 ${loaded ? "scale-100 opacity-100 blur-0" : "scale-[1.015] opacity-90 blur-sm"}`}
      />
    </div>
  );
}
