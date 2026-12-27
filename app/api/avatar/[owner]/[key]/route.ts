import { uuidPattern } from "@/lib/identifiers";
import { accountContext } from "@/lib/catalog";
import { storageAdmin } from "@/lib/supabase/admin";

export async function GET(_: Request, { params }: { params: Promise<{ owner: string; key: string }> }) {
  const { owner, key } = await params;
  const { client } = await accountContext();
  if (!client || !uuidPattern.test(owner) || !uuidPattern.test(key)) return new Response(null, { status: 404 });
  const { data } = await client.from("creators").select("avatar").eq("id", owner).maybeSingle();
  if (data?.avatar !== "/api/avatar/" + owner + "/" + key) return new Response(null, { status: 404 });
  const file = await storageAdmin().storage.from("rostack-images").download("avatars/" + owner + "/" + key + ".webp");
  if (!file.data) return new Response(null, { status: 404 });
  return new Response(file.data, { headers: {
    "Content-Type": "image/webp", "Cache-Control": "private, max-age=86400", "X-Content-Type-Options": "nosniff"
  } });
}
