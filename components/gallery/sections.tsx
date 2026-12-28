import Link from "next/link";
import { ArrowRight, ArrowUpRight, Clock3, Heart, Upload } from "lucide-react";
import { Avatar, Verified } from "@/components/creators/avatar";
import { ResourceGrid } from "@/components/resource/resource-card";
import type { Creator, Resource } from "@/lib/catalog-types";
import { compactCount, displayDate } from "@/lib/utils";

export function CreatorCard({ creator, count }: { creator: Creator; count: number }) {
  return <Link href={"/creators/" + creator.id} className="creator-card">
    <Avatar creator={creator} size={44} />
    <div>
      <h3>{creator.name} {creator.verified && <Verified />}</h3>
      <p>@{creator.id}</p>
      <p>{creator.discipline}{creator.specialties && " · " + creator.specialties}</p>
      <small>{count} {count === 1 ? "resource" : "resources"} <span>·</span> {compactCount(creator.followers)} {creator.followers === 1 ? "follower" : "followers"}</small>
    </div>
    <ArrowUpRight size={16} className="creator-arrow" />
  </Link>;
}

export function ActivityList({ resources }: { resources: Resource[] }) {
  if (!resources.length) return <div className="empty-state">
    <Clock3 size={27} aria-hidden="true" />
    <h2>Nothing new to show yet.</h2>
    <p>New resources will appear here when creators publish them.</p>
  </div>;

  return <ul className="activity-list">
    {resources.slice(0, 8).map((resource) => <li key={resource.id}>
      <Avatar creator={resource.creator} size={32} />
      <p><Link href={"/creators/" + resource.creator.id}>{resource.creator.name}</Link> published <Link href={(resource.listing_kind === "skill" ? "/skills/" : "/resource/") + resource.slug}>{resource.title}</Link></p>
      <time dateTime={resource.published}><Upload size={14} /> {displayDate(resource.published)}</time>
    </li>)}
  </ul>;
}

export function HomeSections({ resources }: { resources: Resource[] }) {
  if (!resources.length) return null;
  const popular = resources.filter(resource => resource.likes > 0).sort((a, b) => b.likes - a.likes).slice(0, 5);
  return <div className="wrap home-sections">
    {popular.length > 0 && <section className="home-section"><div className="section-heading"><h2><Heart size={19} /> Most liked resources</h2><Link href="/explore?sort=popular">View most liked <ArrowRight size={15} /></Link></div><ResourceGrid items={popular} /></section>}
    <section className="home-section"><div className="section-heading"><h2><Clock3 size={18} /> Recently published</h2><Link href="/explore?sort=recent">View latest <ArrowRight size={15} /></Link></div><ResourceGrid items={resources.slice(0, 5)} /></section>
    <section className="home-section"><div className="section-heading"><h2>Community activity</h2><Link href="/community">View activity <ArrowRight size={15} /></Link></div><ActivityList resources={resources} /></section>
  </div>;
}
