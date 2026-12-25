import Link from "next/link";
import { ArrowRight, ArrowUpRight, Clock3, TrendingUp, Upload, UsersRound } from "lucide-react";
import { Avatar, Verified } from "@/components/creators/avatar";
import { ResourceGrid } from "@/components/resource/resource-card";
import type { Creator, Resource } from "@/lib/catalog-types";
import { compactCount, displayDate } from "@/lib/utils";

export function CreatorCard({ creator, count }: { creator: Creator; count: number }) {
  return <Link href={"/creators/" + creator.id} className="creator-card">
    <Avatar creator={creator} size={44} />
    <div><h3>{creator.name} {creator.verified && <Verified />}</h3><p>{creator.discipline}</p><small>{count} {count === 1 ? "resource" : "resources"} <span>·</span> {compactCount(creator.followers)} followers</small></div>
    <ArrowUpRight size={16} className="creator-arrow" />
  </Link>;
}

export function ActivityList({ resources }: { resources: Resource[] }) {
  return <ul className="activity-list">
    {resources.slice(0, 8).map((resource) => <li key={resource.id}>
      <Avatar creator={resource.creator} size={32} />
      <p><Link href={"/creators/" + resource.creator.id}>{resource.creator.name}</Link> published <Link href={"/resource/" + resource.slug}>{resource.title}</Link></p>
      <time dateTime={resource.uploaded}><Upload size={14} /> {displayDate(resource.uploaded)}</time>
    </li>)}
  </ul>;
}

export function HomeSections({ creators, resources }: { creators: Creator[]; resources: Resource[] }) {
  const popular = [...resources].sort((a, b) => b.likes - a.likes);
  return <div className="wrap home-sections">
    <section className="home-section"><div className="section-heading"><h2><TrendingUp size={19} /> Trending resources</h2><Link href="/explore?sort=popular">View trending <ArrowRight size={15} /></Link></div><ResourceGrid items={popular.slice(0, 5)} /></section>
    <section className="home-section"><div className="section-heading"><h2><Clock3 size={18} /> Recently uploaded</h2><Link href="/explore?sort=recent">View latest <ArrowRight size={15} /></Link></div><ResourceGrid items={resources.slice(0, 5)} /></section>
    <section className="home-section"><div className="section-heading"><h2><UsersRound size={18} /> Featured creators</h2><Link href="/creators">View creators <ArrowRight size={15} /></Link></div><div className="creator-grid">{creators.slice(0, 4).map((creator) => <CreatorCard key={creator.id} creator={creator} count={resources.filter((item) => item.creator.uuid === creator.uuid).length} />)}</div></section>
    <section className="home-section"><div className="section-heading"><h2>Community activity</h2><Link href="/community">View activity <ArrowRight size={15} /></Link></div><ActivityList resources={resources} /></section>
  </div>;
}
