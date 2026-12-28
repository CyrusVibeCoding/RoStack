"use client";

import Image from "next/image";
import Link from "next/link";
import { Bookmark, Download, Heart, ImageOff } from "lucide-react";
import { Avatar, Verified } from "@/components/creators/avatar";
import { useLibrary } from "@/components/ui/library-provider";
import type { Resource } from "@/lib/catalog-types";
import { categoryFor } from "@/lib/categories";
import { compactCount, displayDate } from "@/lib/utils";

export function ResourceCard({ resource, eager = false }: { resource: Resource; eager?: boolean }) {
  const { saved, liked, toggle, reactionCount, reactionPending } = useLibrary();
  const creator = resource.creator;
  const category = categoryFor(resource.category);
  const isSaved = saved.includes(resource.id);
  const isLiked = liked.includes(resource.id);

  const skill = resource.listing_kind === "skill";
  const href = (skill ? "/skills/" : "/resource/") + resource.slug;
  return <article className={skill ? "resource-card skill-card" : "resource-card"} data-category={resource.category}>
    <Link href={href} className="resource-preview" tabIndex={-1} aria-hidden="true">
      {resource.image ? <Image src={resource.image} alt="" fill sizes="(max-width: 350px) 90vw, (max-width: 639px) 48vw, (max-width: 1119px) 32vw, 230px" loading={eager ? "eager" : "lazy"} />
        : skill ? <span className="skill-emblem"><category.icon size={28} strokeWidth={1.45} /></span> : <span className="resource-preview-empty"><ImageOff size={20} /> No preview</span>}
    </Link>
    <button className="save-button" type="button" aria-pressed={isSaved} aria-disabled={reactionPending("saved", resource.id)} onClick={() => toggle("saved", resource.id)} aria-label={(isSaved ? "Unsave " : "Save ") + resource.title}>
      <Bookmark size={15} fill={isSaved ? "currentColor" : "none"} />
    </button>
    <div className="resource-body">
      <h3><Link href={href} title={resource.title}>{resource.title}</Link></h3>
      {creator && <Link href={"/creators/" + creator.id} className="resource-creator">
        <Avatar creator={creator} size={19} /><span>{creator.name}</span>{creator.verified && <Verified />}
      </Link>}
      <p className="resource-summary">{resource.description}</p>
      {skill ? <div className="skill-card-meta"><span>{resource.assetName?.toLowerCase().endsWith(".zip") ? "ZIP" : "Markdown"}</span>
        <span>{resource.skill_info?.agents.join(" · ")}</span></div> : <time className="resource-date" dateTime={resource.uploaded}>{displayDate(resource.uploaded)}</time>}
    </div>
    <div className="resource-footer">
      <span className="resource-category" title={category.label}>{category.label}</span>
      <span className="card-stats">
        <button type="button" aria-pressed={isLiked} aria-disabled={reactionPending("liked", resource.id)} aria-label={(isLiked ? "Unlike " : "Like ") + resource.title} onClick={() => toggle("liked", resource.id)}>
          <Heart size={13} fill={isLiked ? "currentColor" : "none"} /> {compactCount(reactionCount("liked", resource.id, resource.likes))}
        </button>
        {resource.file && resource.download_requests !== null && <span title={resource.download_requests + " recorded download requests"}>
          <Download size={14} aria-hidden="true" /> {compactCount(resource.download_requests)}
          <span className="sr-only"> recorded download requests</span>
        </span>}
      </span>
    </div>
  </article>;
}

export function ResourceGrid({ items, eager = false }: { items: Resource[]; eager?: boolean }) {
  return <div className="resource-grid">{items.map((item, index) => <ResourceCard key={item.slug} resource={item} eager={eager && index < 10} />)}</div>;
}
