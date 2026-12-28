"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Box, CalendarDays, Check, Eye, Heart, Info, Layers, LayoutGrid, Link2, MessageSquareText, Pencil, Sparkles, UserCheck, UserPlus, Users } from "lucide-react";
import { Avatar, Verified } from "./avatar";
import { ProfileMenu } from "@/components/dashboard/profile-menu";
import { Posts } from "./posts";
import { Explorer } from "@/components/gallery/explorer";
import { ActivityList } from "@/components/gallery/sections";
import { ResourceGrid } from "@/components/resource/resource-card";
import { useLibrary } from "@/components/ui/library-provider";
import type { Creator, Resource } from "@/lib/catalog-types";
import type { Post } from "@/app/post-actions";
import { socialLink } from "@/lib/profile";
import { compactCount, displayDate } from "@/lib/utils";
import "./profile.css";

const tabs = [["Overview", LayoutGrid], ["Resources", Box], ["Skills", Sparkles], ["Posts", MessageSquareText], ["About", Info]] as const;
type Tab = typeof tabs[number][0];
type Details = { member_since: string | null; specialties: string; social_links: string[] };

export function CreatorProfile({ creator, items, skills, details, posts }: {
  creator: Creator; items: Resource[]; skills: Resource[]; details: Details | null; posts: Post[] | null;
}) {
  const { following, toggle, userId } = useLibrary();
  const owner = userId === creator.uuid;
  const followed = following.includes(creator.uuid);
  const [tab, setTab] = useState<Tab>("Overview");
  const links = details?.social_links.map(socialLink).filter(link => link !== null) ?? [];
  const featured = [...items].sort((a,b) => b.likes - a.likes || b.views - a.views).slice(0,2);
  const about = <section className="profile-box">
    <h2>About</h2>
    {tab === "About" && creator.bio && <p className="profile-copy">{creator.bio}</p>}
    <dl>
      {details?.member_since && <div><dt><CalendarDays /> Member since</dt><dd>{displayDate(details.member_since)}</dd></div>}
      <div><dt><Layers /> Category</dt><dd>{creator.discipline}</dd></div>
      {details?.specialties && <div><dt><Sparkles /> Specialties</dt><dd>{details.specialties}</dd></div>}
      {!!links.length && <div><dt><Link2 /> Links</dt><dd>{links.map(link =>
        <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer nofollow ugc">{link.label}</a>)}</dd></div>}
    </dl>
    {!details && <p role="alert">Some profile details are unavailable.</p>}
  </section>;

  function heading(title: string, target?: Tab) {
    return <div className="section-heading"><h2>{title}</h2>{target &&
      <button className="text-link" onClick={() => {
        setTab(target);
        document.getElementById("profile-" + target)?.focus();
      }}>View all <ArrowRight size={15} /></button>}</div>;
  }

  return <div className="wrap creator-page">
    <div className="creator-cover" aria-hidden="true" />
    <div className="creator-head">
      <Avatar creator={creator} size={132} />
      <div>
        <h1>{creator.name} {creator.verified && <Verified />}</h1>
        <p>@{creator.id}</p>
        <p>{creator.discipline}{details?.specialties && " · " + details.specialties}</p>
      </div>
      <div className="creator-actions">
        {owner ? <Link className="button" href="/account"><Pencil size={15} /> Edit profile</Link> :
          <button className={"button " + (followed ? "" : "primary")} aria-pressed={followed} onClick={() => toggle("following", creator.uuid)}>
            {followed ? <Check size={16} /> : <UserPlus size={16} />} {followed ? "Unfollow" : "Follow"}
          </button>}
        <ProfileMenu username={creator.id} owner={owner} />
      </div>
    </div>
    <div className="creator-columns">
      <div>
        {creator.bio && tab !== "About" && <p className="profile-copy intro">{creator.bio}</p>}
        <dl className="creator-totals" aria-live="polite">
          {([["Followers",creator.followers,Users],["Following",creator.following,UserCheck],["Resources",items.length,Box]] as const)
            .map(([label,count,Icon]) => <div key={label}><dt><Icon />{label}</dt><dd title={String(count)}>{compactCount(count)}</dd></div>)}
        </dl>
        <div className="creator-tabs" role="tablist" aria-label="Creator sections">
          {tabs.map(([name,Icon],index) => <button key={name} id={"profile-" + name} role="tab" aria-selected={tab === name}
            aria-controls="creator-panel" tabIndex={tab === name ? 0 : -1} onClick={() => setTab(name)}
            onKeyDown={e => {
              const next = e.key === "ArrowRight" ? (index+1)%tabs.length : e.key === "ArrowLeft" ? (index+tabs.length-1)%tabs.length :
                e.key === "Home" ? 0 : e.key === "End" ? tabs.length-1 : -1;
              if (next < 0) return;
              e.preventDefault();
              setTab(tabs[next][0]);
              document.getElementById("profile-" + tabs[next][0])?.focus();
            }}><Icon size={16} />{name}</button>)}
        </div>
        <div id="creator-panel" role="tabpanel" aria-labelledby={"profile-" + tab} tabIndex={0}>
          {tab === "Overview" && <section>
            {heading("Featured resources", items.length ? "Resources" : undefined)}
            {items.length ? <ResourceGrid items={featured} eager /> : <p className="profile-empty">No published resources yet. {owner && <Link href="/upload">Upload a resource</Link>}</p>}
          </section>}
          {tab === "Skills" && (skills.length ? <ResourceGrid items={skills} /> : <p className="profile-empty">No published skills yet. {owner && <Link href="/upload?kind=skill">Publish a skill</Link>}</p>)}
          {tab === "Resources" && (items.length ? <Explorer embedded resources={items} /> : <p className="profile-empty">No published resources yet.</p>)}
          {(tab === "Posts" || tab === "Overview") && <section>
            {tab === "Overview" && heading("Recent posts", "Posts")}
            <Posts key={tab} {...{ posts, creator, items, owner }} preview={tab === "Overview"} />
          </section>}
          {tab === "Overview" && !!items.length && <section>{heading("Recent activity")}<ActivityList resources={items.slice(0,3)} /></section>}
          {tab === "About" && about}
        </div>
      </div>
      <aside>
        {tab !== "About" && about}
        {!!items.length && <section className="profile-box">
          <h2>Resource statistics</h2>
          <dl>
            <div><dt><Heart /> Total likes</dt><dd>{items.reduce((sum,item) => sum + item.likes, 0).toLocaleString("en")}</dd></div>
            <div><dt><Eye /> Resource views</dt><dd>{items.reduce((sum,item) => sum + item.views, 0).toLocaleString("en")}</dd></div>
          </dl>
        </section>}
      </aside>
    </div>
  </div>;
}
