import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { supabaseConfig } from "./config";
import { authCookieOptions } from "./session-cookie";

export async function serverSupabase(remember?: boolean) {
  const config = supabaseConfig();
  if (!config) return null;
  const jar = await cookies();
  const persistent = remember ?? jar.get("rostack-remember")?.value !== "session";
  return createServerClient(config.url, config.key, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll(entries) {
        try {
          for (const { name, value, options } of entries) {
            jar.set(name, value, authCookieOptions(options, persistent));
          }
        } catch {
          // Server Components are read-only. The proxy persists refreshed cookies.
        }
      },
    },
  });
}
