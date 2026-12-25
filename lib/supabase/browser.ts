import { createBrowserClient } from "@supabase/ssr";
import { supabaseConfig } from "./config";

export function browserSupabase() {
  const config = supabaseConfig();
  if (!config) throw new Error("Supabase authentication is not configured.");
  return createBrowserClient(config.url, config.key);
}
