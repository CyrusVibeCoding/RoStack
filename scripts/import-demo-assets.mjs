import { readFile } from "node:fs/promises";
import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error("Set the deployment's Supabase URL and server-side key.");
if (process.argv[2] !== new URL(url).hostname) throw new Error("Pass the intended Supabase hostname as the first argument.");
const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const bucket = client.storage.from("rostack-assets");
for (const name of ["harbor-blockout.csv", "interface-cues.csv", "inventory-tokens.json"]) {
  const path = "demo/" + name;
  const file = await readFile(new URL("../supabase/seed-assets/" + name, import.meta.url));
  const { error } = await bucket.upload(path, file, { contentType: "application/octet-stream", upsert: true });
  if (error) throw new Error("Could not import " + name + ": " + error.message);
  console.log("Imported " + name);
}
