import Link from "next/link";
import { ArrowRight, ArrowUpRight, Bookmark, Clock3, TrendingUp, Upload, UsersRound } from "lucide-react";
import { Avatar, Verified } from "@/components/creators/avatar";
import { ResourceGrid } from "@/components/resource/resource-card";
import { activity, byCreator, byResource, creatorResources, creators, popular, resources, type Creator } from "@/lib/mock-data";
import { compactCount } from "@/lib/utils";

export function CreatorCard({ creator }: { creator: Creator }) {
  const count = creatorResources(creator.id).length;
  return <Link href={"/creators/" + creator.id} className="creator-card">
    <Avatar creator={creator} size={44} />
    <div><h3>{creator.name} {creator.verified && <Verified />}</h3><p>{creator.discipline}</p><small>{count} {count === 1 ? "resource" : "resources"} <span>·</span> {compactCount(creator.followers)} followers</small></div>
    <ArrowUpRight size={16} className="creator-arrow" />
  </Link>;
}

export function ActivityList() {
  return <ul className="activity-list">
    {activity.map((event) => {
      const creator = byCreator(event.creatorId);
      const resource = byResource(event.slug);
      if (!creator || !resource) return null;
      const Icon = event.verb === "saved" ? Bookmark : Upload;
      return <li key={event.creatorId + event.slug}>
        <Avatar creator={creator} size={32} />
        <p><Link href={"/creators/" + creator.id}>{creator.name}</Link> {event.verb} <Link href={"/resource/" + resource.slug}>{resource.title}</Link></p>
        <time><Icon size={14} /> {event.time}</time>
      </li>;
    })}
  </ul>;
}

export function HomeSections() {
  return <div className="wrap home-sections">
    <section className="home-section"><div className="section-heading"><h2><TrendingUp size={19} /> Trending resources</h2><Link href="/explore?sort=popular">View trending <ArrowRight size={15} /></Link></div><ResourceGrid items={popular.slice(0, 5)} /></section>
    <section className="home-section"><div className="section-heading"><h2><Clock3 size={18} /> Recently uploaded</h2><Link href="/explore?sort=recent">View latest <ArrowRight size={15} /></Link></div><ResourceGrid items={resources.slice(0, 5)} /></section>
    <section className="home-section"><div className="section-heading"><h2><UsersRound size={18} /> Featured creators</h2><Link href="/creators">View creators <ArrowRight size={15} /></Link></div><div className="creator-grid">{creators.slice(0, 4).map((creator) => <CreatorCard key={creator.id} creator={creator} />)}</div></section>
    <section className="home-section"><div className="section-heading"><h2>Community activity</h2><Link href="/community">View activity <ArrowRight size={15} /></Link></div><ActivityList /></section>
  </div>;
}
