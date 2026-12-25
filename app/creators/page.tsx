import type { Metadata } from "next";
import { CreatorCard } from "@/components/gallery/sections";
import { getCreators, getResources } from "@/lib/catalog";

export const metadata: Metadata = { title: "Creators" };

export default async function Creators() {
  const [creators, resources] = await Promise.all([getCreators(), getResources()]);
  return <section className="wrap page-shell">
    <div className="page-heading"><h1>Creators</h1><p>Meet the developers and artists sharing their work on RoStack.</p></div>
    <div className="creator-grid directory-grid">{creators.map((creator) => <CreatorCard key={creator.id} creator={creator} count={resources.filter((item) => item.creator.uuid === creator.uuid).length} />)}</div>
  </section>;
}
