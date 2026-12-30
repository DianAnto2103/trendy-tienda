import { io } from "next/cache";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import type { Database } from "@/types/database";

export async function createSupabaseServerClient() {
  const { url, anonKey } = getSupabasePublicConfig();
  const cookieStore = await cookies();
  // Con partialPrefetching + cacheComponents en Next.js 16, cookies() puede
  // resolverse durante el prerender de runtime antes de que @supabase/auth-js
  // invoque Date.now(). await io() indica que el cliente solo corre en request.
  await io();

  return createServerClient<Database>(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // En Server Components las cookies son de solo lectura;
          // el refresco de sesión lo realiza src/proxy.ts.
        }
      },
    },
  });
}
