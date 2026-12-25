import { NextResponse } from "next/server";
import { accountContext } from "@/lib/catalog";
import { storageAdmin } from "@/lib/supabase/admin";

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { user } = await accountContext();
  if (!user) return NextResponse.redirect(new URL("/auth/login", request.url), {
    headers: { "Cache-Control": "private, no-store" },
  });
  const { slug } = await params;
  const admin = storageAdmin();
  const { data: entry, error } = await admin.from("resources")
    .select("id,creator_id,demo_download,creators!resources_creator_id_fkey!inner(is_demo),resource_files!resource_files_resource_id_fkey(kind,object_path,original_name)")
    .eq("status", "published").eq("slug", slug).maybeSingle();
  if (error) return new Response(null, { status: 503 });
  if (!entry) return new Response(null, { status: 404 });

  const file = entry.resource_files.find((item) => item.kind === "assets");
  const demo = (entry.creators as unknown as { is_demo: boolean }).is_demo;
  const name = file?.original_name ?? (demo ? entry.demo_download : null);
  const path = file?.object_path ?? (name && demo ? "demo/" + name : null);
  if (!path || !name || (file && !path.startsWith(`${entry.creator_id}/${entry.id}/`))) {
    return new Response(null, { status: 404 });
  }
  const { data } = await admin.storage.from("rostack-assets").createSignedUrl(path, 60, { download: name });
  return data ? NextResponse.redirect(data.signedUrl, { headers: { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" } })
    : new Response(null, { status: 404 });
}
