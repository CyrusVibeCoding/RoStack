"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { ArrowLeft, ArrowUpRight, Bookmark, Check, Copy, Download, Expand, Eye, Heart, MessageSquare, Sparkles } from "lucide-react";
import { Avatar, Verified } from "@/components/creators/avatar";
import { Dialog } from "@/components/ui/dialog";
import { useLibrary } from "@/components/ui/library-provider";
import { ResourceGrid } from "@/components/resource/resource-card";
import { categoryFor } from "@/lib/categories";
import { compactCount, displayDate } from "@/lib/utils";
import type { Creator, Resource } from "@/lib/mock-data";

export function ResourceDetail({ resource, creator, related }: { resource: Resource; creator: Creator; related: Resource[] }) {
  const { saved, liked, toggle } = useLibrary();
  const [zoom, setZoom] = useState(false);
  const [galleryView, setGalleryView] = useState<"preview" | "detail">("preview");
  const category = categoryFor(resource.category);
  const isLiked = liked.includes(resource.slug);
  const isSaved = saved.includes(resource.slug);

  return <div className="wrap page-shell">
    <Link href="/explore" className="back-link"><ArrowLeft size={15} /> Explore resources</Link>
    <div className="detail-header">
      <div>
        <Link href={"/explore?category=" + resource.category} className="tag"><category.icon size={14} /> {category.label}</Link>
        <h1>{resource.title}</h1>
        <Link className="detail-creator" href={"/creators/" + creator.id}><Avatar creator={creator} size={29} /> {creator.name} {creator.verified && <Verified />}</Link>
      </div>
      <div className="detail-actions">
        <button className="button" aria-pressed={isLiked} onClick={() => toggle("liked", resource.slug)}><Heart size={17} fill={isLiked ? "currentColor" : "none"} /> <span>{compactCount(resource.likes + Number(isLiked))} likes</span></button>
        <button className="button" aria-pressed={isSaved} onClick={() => toggle("saved", resource.slug)}><Bookmark size={16} fill={isSaved ? "currentColor" : "none"} /> {isSaved ? "Saved" : "Save"}</button>
        {resource.file && <a className="button primary" href={"/downloads/" + resource.file} download><Download size={16} /> Download</a>}
      </div>
    </div>
    <div className="detail-layout">
      <div className="detail-column">
        <section aria-label="Image gallery" className="detail-gallery">
          <button className={"detail-image " + (galleryView === "detail" ? "detail-crop" : "")} onClick={() => setZoom(true)} aria-label="Open full preview">
            <Image src={resource.image} alt={resource.title + " preview"} fill sizes="(min-width: 980px) 820px, 95vw" priority />
            <span className="image-expand"><Expand size={18} /></span>
          </button>
          <div className="gallery-tabs" aria-label="Preview views">
            <button className="button" aria-pressed={galleryView === "preview"} onClick={() => setGalleryView("preview")}>Full preview</button>
            <button className="button" aria-pressed={galleryView === "detail"} onClick={() => setGalleryView("detail")}>Detail crop</button>
          </div>
        </section>
        <section className="content-panel"><h2>About this resource</h2><p>{resource.description}</p><div className="tag-row">{resource.tags.map((tag) => <Link className="tag" key={tag} href={"/explore?q=" + encodeURIComponent(tag)}>{tag}</Link>)}</div></section>
        <PromptSection resource={resource} showReference={() => setZoom(true)} />
        <Comments resource={resource} />
      </div>
      <aside className="detail-aside">
        <section className="content-panel">
          <h2>Resource details</h2>
          <dl className="facts"><div><dt>Type</dt><dd>{resource.type}</dd></div><div><dt>Difficulty</dt><dd>{resource.difficulty}</dd></div><div><dt>Uploaded</dt><dd>{displayDate(resource.uploaded)}</dd></div><div><dt><Eye size={15} /> Views</dt><dd>{compactCount(resource.views)}</dd></div><div><dt><Bookmark size={14} /> Saves</dt><dd>{compactCount(resource.saves + Number(isSaved))}</dd></div></dl>
        </section>
        <section className="content-panel">
          <h2>Creator</h2>
          <Link href={"/creators/" + creator.id} className="detail-creator"><Avatar creator={creator} size={34} /><span>{creator.name}<small>{creator.discipline}</small></span>{creator.verified && <Verified />}</Link>
          <p>{creator.bio}</p><Link href={"/creators/" + creator.id} className="text-link">View profile <ArrowUpRight size={15} /></Link>
        </section>
      </aside>
    </div>
    <section className="home-section related-section"><div className="section-heading"><h2>Related resources</h2><Link href={"/explore?category=" + resource.category}>View category <ArrowUpRight size={15} /></Link></div><ResourceGrid items={related} /></section>
    <Dialog title={resource.title} open={zoom} close={() => setZoom(false)} className="image-dialog">
      <Image src={resource.image} alt={resource.title + " reference image"} width={740} height={500} />
    </Dialog>
  </div>;
}

function PromptSection({ resource, showReference }: { resource: Resource; showReference: () => void }) {
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");
  const prompt = resource.instructions
    ? ["Use the attached preview as a reference for implementing " + resource.title + " in a Roblox Studio project.", ...resource.instructions.map((step, index) => (index + 1) + ". " + step), "Summarize the files or Studio objects you changed and describe how to verify the result in a local playtest."].join("\n\n")
    : "";

  async function copy() {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }
  }

  return <section className="content-panel prompt-panel">
    <div className="panel-title"><h2><Sparkles size={17} /> AI implementation prompt</h2>
      {prompt && <button className="button" onClick={copy}>{copyState === "copied" ? <Check size={15} /> : <Copy size={15} />} {copyState === "copied" ? "Copied" : "Copy prompt"}</button>}
    </div>
    {prompt ? <>
      <div className="tag-row"><span className="tag">Codex</span><span className="tag">Claude</span></div>
      <p>Attach the reference image with the prompt and add any project-specific constraints.</p>
      <pre className="prompt-text" tabIndex={0}>{prompt}</pre>
      {copyState === "failed" && <p role="status">Clipboard access is unavailable. You can select and copy the prompt above.</p>}
      <button type="button" className="prompt-reference" onClick={showReference}>
        <Image src={resource.image} alt="" width={70} height={47} />
        <span>Reference image <Expand size={14} /></span>
      </button>
    </> : <p>This resource has no implementation prompt.</p>}
  </section>;
}

function Comments({ resource }: { resource: Resource }) {
  const { comments, addComment, username } = useLibrary();
  const [draft, setDraft] = useState("");
  const entries = comments[resource.slug] ?? [];

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!draft.trim()) return;
    addComment(resource.slug, draft.trim());
    setDraft("");
  }

  return <section className="content-panel comment-panel">
    <h2><MessageSquare size={17} /> Comments <span className="muted">({entries.length})</span></h2>
    {entries.length ? <ul className="comments">{entries.map((entry) => <li key={entry.id}><strong>{entry.author}</strong><p>{entry.text}</p></li>)}</ul> : <p>Start the conversation about this resource.</p>}
    <form onSubmit={submit} className="comment-form">
      <label className="field">Comment<textarea required value={draft} maxLength={500} rows={3} onChange={(event) => setDraft(event.target.value)} placeholder="Share your feedback or ask a question." /></label>
      <div><small>Posting as {username || "Guest developer"} · Stored in this browser</small><button className="button primary" type="submit" disabled={!draft.trim()}>Post comment</button></div>
    </form>
  </section>;
}
