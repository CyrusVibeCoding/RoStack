import { NextResponse } from "next/server";
import { accountContext } from "@/lib/catalog";
import { storageAdmin } from "@/lib/supabase/admin";

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { user } = await accountContext();
  if (!user) return NextResponse.redirect(new URL("/auth/login", request.url), {
    headers: { "Cache-Control": "private, no-store" },
  });
  const { slug } = await params;
  if (!/^[a-z0-9][a-z0-9-]{2,110}$/.test(slug)) return new Response(null, { status: 404 });
  const admin = storageAdmin();
  const { data: entry, error } = await admin.from("resources")
    .select("id,creator_id,creators!resources_creator_id_fkey!inner(is_demo),resource_files!resource_files_resource_id_fkey(kind,object_path,original_name,origin_id)")
    .eq("status", "published").eq("creators.is_demo", false).eq("slug", slug).maybeSingle();
  if (error) return new Response(null, { status: 503 });
  if (!entry) return new Response(null, { status: 404 });

  const file = entry.resource_files.find((item) => item.kind === "assets");
  if (!file || !file.object_path.startsWith(`${entry.creator_id}/${file.origin_id ?? entry.id}/`)) {
    return new Response(null, { status: 404 });
  }
  const { data } = await admin.storage.from("rostack-assets").createSignedUrl(file.object_path, 60, { download: file.original_name });
  if (!data) return new Response(null, { status: 404 });

  if (request.method === "GET") {
    const { error } = await admin.rpc("rostack_count_download", { resource: entry.id });
    if (error) console.error("RoStack download count failed", error);
  }
  return NextResponse.redirect(data.signedUrl, { headers: { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" } });
}
