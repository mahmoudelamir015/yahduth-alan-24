import { createClient } from "@supabase/supabase-js";

/**
 * القيم تُقرأ بأسلوب bracket (وليس process.env.NEXT_PUBLIC_X) حتى لا يقوم
 * Next.js باستبدالها وقت البناء بقيمة ثابتة. لو المتغير غير موجود لحظة البناء
 * على Vercel (وهو سبب ظهور الموقع فاضي) فإن القراءة وقت التشغيل (مع ISR)
 * تُصلح المشكلة تلقائياً بدون إعادة بناء.
 */
const url = (process.env["NEXT_PUBLIC_SUPABASE_URL"] ?? "").trim().replace(/\/$/, "");
const key = (process.env["NEXT_PUBLIC_SUPABASE_ANON_KEY"] ?? "").trim();

export const supabase = url && key ? createClient(url, key, { auth: { persistSession: false } }) : null;
