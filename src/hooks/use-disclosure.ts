"use client";

import { useCallback, useEffect, useState } from "react";

interface Disclosure {
  open: boolean;
  toggle: () => void;
  close: () => void;
}

/** حالة فتح/غلق مع إغلاق بزر Escape ومنع تمرير الصفحة أثناء الفتح. */
export function useDisclosure(lockScroll = false): Disclosure {
  const [open, setOpen] = useState(false);

  const toggle = useCallback(() => setOpen((v) => !v), []);
  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    if (lockScroll) document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, lockScroll]);

  return { open, toggle, close };
}
