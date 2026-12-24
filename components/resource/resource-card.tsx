"use client";

import Image from "next/image";
import Link from "next/link";
import { Bookmark, Eye, Heart } from "lucide-react";
import { Avatar, Verified } from "@/components/creators/avatar";
import { useLibrary } from "@/components/ui/library-provider";
import { byCreator, type Resource } from "@/lib/mock-data";
import { categoryFor } from "@/lib/categories";
import { compactCount } from "@/lib/utils";

export function ResourceCard({ resource, eager = false }: { resource: Resource; eager?: boolean }) {
  const { saved, liked, toggle } = useLibrary();
  const creator = byCreator(resource.creatorId);
  const category = categoryFor(resource.category);
  const isSaved = saved.includes(resource.slug);
  const isLiked = liked.includes(resource.slug);

  return <article className="resource-card">
    <Link href={"/resource/" + resource.slug} className="resource-preview" tabIndex={-1} aria-hidden="true">
      <Image src={resource.image} alt="" fill sizes="(max-width: 350px) 90vw, (max-width: 639px) 48vw, (max-width: 1119px) 32vw, 230px" loading={eager ? "eager" : "lazy"} />
    </Link>
    <button className="save-button" type="button" aria-pressed={isSaved} onClick={() => toggle("saved", resource.slug)} aria-label={(isSaved ? "Unsave " : "Save ") + resource.title}>
      <Bookmark size={15} fill={isSaved ? "currentColor" : "none"} />
    </button>
    <div className="resource-body">
      <h3><Link href={"/resource/" + resource.slug} title={resource.title}>{resource.title}</Link></h3>
      {creator && <Link href={"/creators/" + creator.id} className="resource-creator">
        <Avatar creator={creator} size={19} /><span>{creator.name}</span>{creator.verified && <Verified />}
      </Link>}
    </div>
    <div className="resource-footer">
      <span className="resource-category" title={category.label}>{category.label}</span>
      <span className="card-stats">
        <button type="button" aria-pressed={isLiked} aria-label={(isLiked ? "Unlike " : "Like ") + resource.title} onClick={() => toggle("liked", resource.slug)}>
          <Heart size={13} fill={isLiked ? "currentColor" : "none"} /> {compactCount(resource.likes + Number(isLiked))}
        </button>
        <span aria-label={resource.views + " views"}><Eye size={14} /> {compactCount(resource.views)}</span>
      </span>
    </div>
  </article>;
}

export function ResourceGrid({ items, eager = false }: { items: Resource[]; eager?: boolean }) {
  return <div className="resource-grid">{items.map((item, index) => <ResourceCard key={item.slug} resource={item} eager={eager && index < 10} />)}</div>;
}
