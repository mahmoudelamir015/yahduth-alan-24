"use client";

import { useEffect, useState } from "react";
import { siteConfig } from "@/config/site";

/** التاريخ يُحسب في المتصفح حتى لا يتجمّد وقت البناء. */
export function LiveDate() {
  const [text, setText] = useState("");

  useEffect(() => {
    setText(
      new Intl.DateTimeFormat("ar-EG", {
        dateStyle: "full",
        timeZone: siteConfig.timeZone,
      }).format(new Date()),
    );
  }, []);

  return (
    <time className="text-sm text-muted-foreground" suppressHydrationWarning>
      {text}
    </time>
  );
}
