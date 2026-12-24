import type { Metadata } from "next";
import { CreatorCard } from "@/components/gallery/sections";
import { creators } from "@/lib/mock-data";

export const metadata: Metadata = { title: "Creators" };

export default function Creators() {
  return <section className="wrap page-shell">
    <div className="page-heading"><h1>Creators</h1><p>Meet the developers and artists sharing their work on RoStack.</p></div>
    <div className="creator-grid directory-grid">{creators.map((creator) => <CreatorCard key={creator.id} creator={creator} />)}</div>
  </section>;
}
