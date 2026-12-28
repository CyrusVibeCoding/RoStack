import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Search, UsersRound } from "lucide-react";
import { CreatorCard } from "@/components/gallery/sections";
import { FormField } from "@/components/ui/floating-input";
import { creatorPageSize, getCreators } from "@/lib/catalog";

export const metadata: Metadata = { title: "Creators" };

type SearchParams = { q?: string | string[]; page?: string | string[] };

export default async function Creators({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const search = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const requestedPage = typeof params.page === "string" ? Number(params.page) : 1;
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 &&
    requestedPage <= Math.floor(2_147_483_647 / creatorPageSize) ? requestedPage : 1;
  const { creators, count } = await getCreators(search, page);

  function pageLink(next: number) {
    const query = new URLSearchParams();
    if (search) query.set("q", search);
    if (next > 1) query.set("page", String(next));
    return "/creators" + (query.size ? "?" + query : "");
  }

  if (count === null) redirect(pageLink(1));
  const lastPage = Math.max(1, Math.ceil(count / creatorPageSize));

  return <section className="wrap page-shell">
    <div className="page-heading"><h1>Creators</h1><p>Meet the developers and artists sharing their work on RoStack.</p></div>
    <form action="/creators" className="hero-search creator-search" role="search">
      <FormField key={search} name="q" label="Search creators" initial={search} maxLength={100}
        icon={<button className="search-trigger" type="submit" aria-label="Search creators"><Search /></button>} />
    </form>
    {creators.length ? <div className="creator-grid directory-grid">
      {creators.map(creator => <CreatorCard key={creator.uuid} creator={creator} count={creator.resources} />)}
    </div> : <div className="empty-state">
      <UsersRound size={27} aria-hidden="true" />
      <h2>{count ? "This page has no creators." : search ? "No creators found." : "Your community is still growing."}</h2>
      <p>{count ? "Return to the first page to keep browsing." : search ? "Try a different name, username or specialty." : "Check back as more developers join RoStack."}</p>
      {(search || count > 0) && <Link className="button" href={count ? pageLink(1) : "/creators"}>Browse creators</Link>}
    </div>}
    {lastPage > 1 && page <= lastPage && <nav className="load-more catalog-pagination" aria-label="Creator pages">
      {page > 1 && <Link className="button" href={pageLink(page - 1)} rel="prev">Previous</Link>}
      <span className="muted">Page {page} of {lastPage}</span>
      {page < lastPage && <Link className="button" href={pageLink(page + 1)} rel="next">Next</Link>}
    </nav>}
  </section>;
}
