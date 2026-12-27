import { ResourceField } from "@/components/resource/resource-field";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { accountContext } from "@/lib/catalog";
import { categories, difficulties, resourceTypes } from "@/lib/categories";
import { saveResource } from "../../actions";

export default async function EditResourcePage({ params, searchParams }: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ status?: string }>;
}) {
  const { client, user } = await accountContext();
  if (!client || !user) redirect("/auth/login");
  const { slug } = await params;
  const { data: entry, error } = await client.from("resources")
    .select("status,title,description,category,type,difficulty,tags,prompt,credits").eq("slug", slug).eq("creator_id", user.id).maybeSingle();
  if (error) throw new Error("Could not load resource.", { cause: error });
  if (!entry) notFound();
  const { status } = await searchParams;
  return <section className="wrap page-shell max-w-xl">
    <Link className="back-link" href="/account">Your account</Link>
    <div className="page-heading"><h1>Edit resource</h1></div>
    <form key={slug} className="content-panel form-panel" action={saveResource.bind(null, slug)}>
      {status && <p role="status">{status === "saved" ? "Changes saved." : "Changes could not be saved. Check the resource details."}</p>}
      <ResourceField name="title" initial={entry.title} />
      <ResourceField name="description" initial={entry.description} />
      <label className="field">Category<select name="category" defaultValue={entry.category}>{categories.filter((item) => item.id !== "all").map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
      <label className="field">Resource type<select name="type" defaultValue={entry.type}>{resourceTypes.map((type) => <option key={type}>{type}</option>)}</select></label>
      <label className="field">Difficulty<select name="difficulty" defaultValue={entry.difficulty}>{difficulties.map((difficulty) => <option key={difficulty}>{difficulty}</option>)}</select></label>
      <ResourceField name="tags" initial={entry.tags.join(", ")} />
      <ResourceField name="prompt" initial={entry.prompt ?? ""} />
      <ResourceField name="credits" initial={entry.credits ?? ""} />
      <button className="button primary" type="submit">Save changes</button>
      {entry.status === "published" && <Link className="text-link" href={"/resource/" + slug}>View resource</Link>}
    </form>
  </section>;
}
