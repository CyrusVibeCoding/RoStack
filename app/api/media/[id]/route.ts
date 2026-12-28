import { NextResponse } from "next/server";
import { storageAdmin } from "@/lib/supabase/admin";
import { uuidPattern } from "@/lib/identifiers";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!uuidPattern.test(id)) return new Response(null, { status: 404 });
  const admin = storageAdmin();
  const { data: file, error } = await admin.from("resource_files")
    .select("kind,object_path,original_name,origin_id,resources!resource_files_resource_id_fkey!inner(status,creator_id,id,creators!resources_creator_id_fkey!inner(is_demo))")
    .eq("id", id).in("kind", ["images", "videos"]).eq("resources.status", "published").eq("resources.creators.is_demo", false).maybeSingle();
  if (error) return new Response(null, { status: 503 });
  const resource = file?.resources as unknown as { id: string; creator_id: string } | undefined;
  if (!file || !resource || !file.object_path.startsWith(`${resource.creator_id}/${file.origin_id ?? resource.id}/`)) {
    return new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
  }
  const query = new URL(request.url).searchParams;
  const share = query.get("share") === "1";
  const download = query.get("download") === "1";
  if ((share || download) && file.kind !== "images") return new Response(null, { status: 404 });

  const { data } = await admin.storage.from("rostack-" + file.kind)
    .createSignedUrl(file.object_path, 300, download ? { download: file.original_name } : undefined);
  if (!data) return new Response(null, { status: 404 });

  const headers = { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" };
  return share ? NextResponse.json({ url: data.signedUrl }, { headers }) : NextResponse.redirect(data.signedUrl, { headers });
}
