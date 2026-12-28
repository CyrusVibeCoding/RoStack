import { FormField } from "@/components/ui/floating-input";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { accountContext } from "@/lib/catalog";
import { displayDate } from "@/lib/utils";
import { moderateResource } from "./actions";

type Entry = { id: string; slug: string; listing_kind: string; title: string; status: string };
type Report = { id: string; resource_id: string; reason: string; details: string | null; created_at: string; resources: Entry | null };

export default async function Moderation({ searchParams }: { searchParams: Promise<{ status?: string; resource?: string }> }) {
  const { client, user } = await accountContext();
  if (!client || !user) redirect("/auth/login");
  const permission = await client.rpc("rostack_is_admin");
  if (permission.error || permission.data !== true) notFound();
  const params = await searchParams;
  const slug = typeof params.resource === "string" && /^[a-z0-9][a-z0-9-]{2,110}$/.test(params.resource) ? params.resource : null;
  const [queue, hidden, selected] = await Promise.all([
    client.from("resource_reports").select("id,resource_id,reason,details,created_at,resources!resource_reports_resource_id_fkey(id,slug,title,status,listing_kind)")
      .eq("status", "open").order("created_at").limit(100),
    client.from("resources").select("id,slug,title,status,listing_kind").eq("status", "hidden").order("published_at", { ascending: false }).limit(100),
    slug ? client.from("resources").select("id,slug,title,status,listing_kind").eq("slug", slug).neq("status", "draft").maybeSingle() : null,
  ]);
  if (queue.error || hidden.error || selected?.error) throw new Error("Could not load moderation queue.");
  const reports = queue.data as unknown as Report[];

  return <section className="wrap page-shell max-w-3xl">
    <Link className="back-link" href="/account">Your account</Link>
    <div className="page-heading"><h1>Moderation</h1></div>
    {params.status && <p role="status">{params.status === "saved" ? "Moderation decision saved." : "The decision could not be saved. Review the current resource status and try again."}</p>}
    <section className="content-panel form-panel">
      <h2>Find a resource or skill</h2>
      <form className="form-panel">
        <FormField key={slug} name="resource" label="Listing slug" required maxLength={111} initial={slug ?? ""} />
        <button type="submit" className="button">Find</button>
      </form>
      {selected?.data ? <><h3>{selected.data.title}</h3><Decision resource={selected.data} /></>
        : slug && <p>No resource matches that slug.</p>}
    </section>
    <section className="content-panel form-panel">
      <h2>Open reports</h2>
      {!reports.length && <p>There are no open reports.</p>}
      {reports.map((report) => report.resources && <article className="form-panel" key={report.id}>
        <h3>{report.resources.title}</h3>
        <p>{report.reason} · {displayDate(report.created_at)}</p>
        {report.details && <p>{report.details}</p>}
        <Decision resource={report.resources} report={report.id} />
      </article>)}
    </section>
    <section className="content-panel form-panel">
      <h2>Hidden listings</h2>
      {!hidden.data.length && <p>There are no hidden resources.</p>}
      {hidden.data.map((entry) => <article className="form-panel" key={entry.id}>
        <h3>{entry.title}</h3><Decision resource={entry} />
      </article>)}
    </section>
  </section>;
}

function Decision({ resource, report }: { resource: Entry; report?: string }) {
  return <form key={resource.id} action={moderateResource} className="form-panel">
    <input type="hidden" name="resource" value={resource.id} />
    {report && <input type="hidden" name="report" value={report} />}
    {resource.status === "published" && <Link className="text-link" href={(resource.listing_kind === "skill" ? "/skills/" : "/resource/") + resource.slug}>View {resource.listing_kind}</Link>}
    {resource.status === "hidden" && <Link className="text-link" href={"/account/moderation/preview/" + resource.slug}>Review hidden content</Link>}
    <label className="field">Decision<select name="decision" required defaultValue="">
      <option value="" disabled>Choose a decision</option>
      {resource.status === "published" && <option value="hide">Hide resource</option>}
      {resource.status === "hidden" && <option value="restore">Restore resource</option>}
      {report && <><option value="resolve">Resolve report</option><option value="dismiss">Dismiss report</option></>}
    </select></label>
    <FormField name="note" label="Decision note" type="textarea" required maxLength={1000} rows={2} />
    <button type="submit" className="button primary">Save decision</button>
  </form>;
}
