import { createClient } from "@supabase/supabase-js";
import { supabaseConfig } from "./config";

export function storageAdmin() {
  if (typeof window !== "undefined") throw new Error("Server-only Supabase client.");
  const url = process.env.SUPABASE_URL ?? supabaseConfig()?.url;
  const key = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Supabase server credentials are unavailable.");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
}
