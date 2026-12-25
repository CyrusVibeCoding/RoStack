"use client";

import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Check, UserPlus } from "lucide-react";
import { Avatar, Verified } from "@/components/creators/avatar";
import { ResourceGrid } from "@/components/resource/resource-card";
import { useLibrary } from "@/components/ui/library-provider";
import type { Creator, Resource } from "@/lib/catalog-types";
import { compactCount } from "@/lib/utils";

export function CreatorProfile({ creator, items }: { creator: Creator; items: Resource[] }) {
  const { following, toggle, userId } = useLibrary();
  const isFollowing = following.includes(creator.uuid);
  const views = items.reduce((total, item) => total + item.views, 0);

  return <div className="wrap page-shell">
    <Link href="/creators" className="back-link"><ArrowLeft size={15} /> All creators</Link>
    <section className="profile-panel">
      <div className="profile-intro">
        <Avatar creator={creator} size={105} />
        <div><p className="eyebrow">{creator.discipline}</p><h1>{creator.name} {creator.verified && <Verified />}</h1><p>{creator.bio}</p></div>
        <button className={"button " + (isFollowing ? "" : "primary")} aria-pressed={isFollowing} disabled={userId === creator.uuid} onClick={() => toggle("following", creator.uuid)}>{isFollowing ? <Check size={16} /> : <UserPlus size={16} />} {isFollowing ? "Following" : "Follow"}</button>
      </div>
      <dl className="profile-stats">
        {[["Followers", creator.followers], ["Following", creator.following], ["Resource views", views], ["Published resources", items.length]].map(([label, count]) => <div key={label}><dt>{label}</dt><dd title={String(count)}>{compactCount(Number(count))}</dd></div>)}
      </dl>
      <div className="profile-links" aria-label="Portfolio links">
        <a className="button" href="#published">RoStack portfolio <ArrowUpRight size={15} /></a>
        {items[0] && <Link className="button" href={"/resource/" + items[0].slug}>Latest project <ArrowUpRight size={15} /></Link>}
      </div>
    </section>
    <section id="published" className="home-section related-section"><div className="section-heading"><h2>Published resources</h2></div><ResourceGrid items={items} eager /></section>
  </div>;
}
