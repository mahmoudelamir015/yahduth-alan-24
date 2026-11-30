import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function supabaseBrowserSession() {
  const url = process.env["NEXT_PUBLIC_SUPABASE_URL"]?.trim();
  const key = process.env["NEXT_PUBLIC_SUPABASE_ANON_KEY"]?.trim();
  if (!url || !key) return null;
  const cookieStore = await cookies();
  return createServerClient(url, key, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: () => {},
    },
  });
}
