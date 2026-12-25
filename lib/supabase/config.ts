export function supabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  // Legacy Marketplace installations can expose a JWT-format anon key.
  if (!url || !key || (!key.startsWith("sb_publishable_") &&
    (key !== process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || !/^eyJ[A-Za-z0-9_-]*\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(key)))) return null;
  return { url, key };
}
