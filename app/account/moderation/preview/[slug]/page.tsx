import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { accountContext } from "@/lib/catalog";
import { storageAdmin } from "@/lib/supabase/admin";

export default async function ModerationPreview({ params }: { params: Promise<{ slug: string }> }) {
  const { client, user } = await accountContext();
  if (!client || !user) redirect("/auth/login");
  const { data: allowed } = await client.rpc("rostack_is_admin");
  if (allowed !== true) notFound();
  const { slug } = await params;
  const admin = storageAdmin();
  const { data: entry, error } = await admin.from("resources")
    .select("id,creator_id,title,description,credits,prompt,demo_image,resource_files!resource_files_resource_id_fkey(kind,object_path,position)")
    .eq("slug", slug).eq("status", "hidden").maybeSingle();
  if (error) throw new Error("Could not load hidden resource.");
  if (!entry) notFound();
  const previews = await Promise.all(entry.resource_files.filter((file) => file.kind !== "assets"
    && file.object_path.startsWith(`${entry.creator_id}/${entry.id}/`)).sort((a, b) => a.position - b.position)
    .map(async ({ kind, object_path }) => {
      const { data } = await admin.storage.from("rostack-" + kind).createSignedUrl(object_path, 120);
      return { kind, path: object_path, url: data?.signedUrl };
    }));

  return <section className="wrap page-shell max-w-3xl">
    <Link className="back-link" href={"/account/moderation?resource=" + slug}>Moderation</Link>
    <div className="page-heading"><h1>{entry.title}</h1></div>
    <section className="content-panel form-panel">
      <p>{entry.description}</p>
      {entry.credits && <p>Credits: {entry.credits}</p>}
      {entry.prompt && <pre className="prompt-text">{entry.prompt}</pre>}
      {entry.demo_image && <Image src={entry.demo_image} alt="Resource preview" width={740} height={500} />}
      {previews.map(({ kind, path, url }) => !url ? null : kind === "images"
        ? <Image key={path} src={url} alt="Resource preview" width={740} height={500} referrerPolicy="no-referrer" unoptimized />
        : <video key={path} src={url} className="resource-video" controls playsInline preload="metadata" />)}
    </section>
  </section>;
}
