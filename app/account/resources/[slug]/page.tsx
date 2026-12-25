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
    <form className="content-panel form-panel" action={saveResource.bind(null, slug)}>
      {status && <p role="status">{status === "saved" ? "Changes saved." : "Changes could not be saved. Check the resource details."}</p>}
      <label className="field">Title<input name="title" required minLength={4} maxLength={80} defaultValue={entry.title} /></label>
      <label className="field">Description<textarea name="description" required minLength={20} maxLength={1600} rows={5} defaultValue={entry.description} /></label>
      <label className="field">Category<select name="category" defaultValue={entry.category}>{categories.filter((item) => item.id !== "all").map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
      <label className="field">Resource type<select name="type" defaultValue={entry.type}>{resourceTypes.map((type) => <option key={type}>{type}</option>)}</select></label>
      <label className="field">Difficulty<select name="difficulty" defaultValue={entry.difficulty}>{difficulties.map((difficulty) => <option key={difficulty}>{difficulty}</option>)}</select></label>
      <label className="field">Tags<input name="tags" maxLength={140} defaultValue={entry.tags.join(", ")} /></label>
      <label className="field">AI prompt<textarea name="prompt" maxLength={4000} rows={5} defaultValue={entry.prompt ?? ""} /></label>
      <label className="field">Credits<input name="credits" maxLength={250} defaultValue={entry.credits ?? ""} /></label>
      <button className="button primary" type="submit">Save changes</button>
      {entry.status === "published" && <Link className="text-link" href={"/resource/" + slug}>View resource</Link>}
    </form>
  </section>;
}
