"use client";
import { ChevronUp } from "lucide-react";
import { useEffect, useState } from "react";
export function BackToTop() { const [visible, setVisible] = useState(false); useEffect(() => { const check = () => setVisible(window.scrollY > 400); window.addEventListener("scroll", check, { passive: true }); check(); return () => window.removeEventListener("scroll", check); }, []); return visible ? <button aria-label="العودة إلى أعلى الصفحة" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className="fixed bottom-5 left-5 z-40 rounded-full bg-primary p-3 text-primary-foreground shadow-lg"><ChevronUp /></button> : null; }
