"use client";

import Image from "next/image";
import Link from "next/link";
import { FloatingInput, FormField } from "@/components/ui/floating-input";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { recordView, removeComment, submitComment, submitReport } from "@/app/library-actions";
import { ArrowLeft, ArrowUpRight, Bookmark, Check, Copy, Download, Expand, Eye, Heart, MessageSquare, Sparkles } from "lucide-react";
import { Avatar, Verified } from "@/components/creators/avatar";
import { Dialog } from "@/components/ui/dialog";
import { useLibrary } from "@/components/ui/library-provider";
import { ResourceGrid } from "@/components/resource/resource-card";
import { categoryFor } from "@/lib/categories";
import { compactCount, displayDate } from "@/lib/utils";
import type { Comment, Creator, Resource } from "@/lib/catalog-types";

export function ResourceDetail({ resource, creator, related, comments }: { resource: Resource; creator: Creator; related: Resource[]; comments: Comment[] }) {
  const { saved, liked, toggle, userId } = useLibrary();
  const [activeImage, setActiveImage] = useState(0);
  const image = resource.images[activeImage] ?? resource.image;
  useEffect(() => {
    try {
      const key = "rostack:view:" + resource.id;
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
      void recordView(resource.id).catch(() => sessionStorage.removeItem(key));
    } catch { /* View counting is optional when storage is unavailable. */ }
  }, [resource.id]);
  const [zoom, setZoom] = useState(false);
  const [galleryView, setGalleryView] = useState<"preview" | "detail">("preview");
  const category = categoryFor(resource.category);
  const isLiked = liked.includes(resource.id);
  const isSaved = saved.includes(resource.id);

  return <div className="wrap page-shell">
    <Link href="/explore" className="back-link"><ArrowLeft size={15} /> Explore resources</Link>
    <div className="detail-header">
      <div>
        <Link href={"/explore?category=" + resource.category} className="tag"><category.icon size={14} /> {category.label}</Link>
        <h1>{resource.title}</h1>
        <Link className="detail-creator" href={"/creators/" + creator.id}><Avatar creator={creator} size={29} /> {creator.name} {creator.verified && <Verified />}</Link>
      </div>
      <div className="detail-actions">
        <button className="button" aria-pressed={isLiked} onClick={() => toggle("liked", resource.id)}><Heart size={17} fill={isLiked ? "currentColor" : "none"} /> <span>{compactCount(resource.likes)} likes</span></button>
        <button className="button" aria-pressed={isSaved} onClick={() => toggle("saved", resource.id)}><Bookmark size={16} fill={isSaved ? "currentColor" : "none"} /> {isSaved ? "Saved" : "Save"}</button>
        {resource.file && <a className="button primary" href={"/api/download/" + resource.slug}><Download size={16} /> Download</a>}
      </div>
    </div>
    <div className="detail-layout">
      <div className="detail-column">
        {image && <section aria-label="Image gallery" className="detail-gallery">
          <button className={"detail-image " + (galleryView === "detail" ? "detail-crop" : "")} onClick={() => setZoom(true)} aria-label="Open full preview">
            <Image src={image} alt={resource.title + " preview"} fill sizes="(min-width: 980px) 820px, 95vw" priority />
            <span className="image-expand"><Expand size={18} /></span>
          </button>
          <div className="gallery-tabs" aria-label="Preview views">
            <button className="button" aria-pressed={galleryView === "preview"} onClick={() => setGalleryView("preview")}>Full preview</button>
            {resource.images.length > 1 && resource.images.map((url, index) => <button key={url} className="button" type="button" aria-pressed={activeImage === index} onClick={() => setActiveImage(index)}>Image {index + 1}</button>)}
            <button className="button" aria-pressed={galleryView === "detail"} onClick={() => setGalleryView("detail")}>Detail crop</button>
          </div>
        </section>}
        {resource.videos.map((url, index) => <section key={url} className="content-panel"><h2>Video preview {resource.videos.length > 1 ? index + 1 : ""}</h2><video className="resource-video" src={url} controls playsInline preload="metadata" /></section>)}
        <section className="content-panel"><h2>About this resource</h2><p>{resource.description}</p>{resource.credits && <p>Credits: {resource.credits}</p>}<div className="tag-row">{resource.tags.map((tag) => <Link className="tag" key={tag} href={"/explore?q=" + encodeURIComponent(tag)}>{tag}</Link>)}</div></section>
        <PromptSection resource={resource} showReference={() => setZoom(true)} />
        <Comments resource={resource} entries={comments} />
      </div>
      <aside className="detail-aside">
        <section className="content-panel">
          <h2>Resource details</h2>
          <dl className="facts"><div><dt>Type</dt><dd>{resource.type}</dd></div><div><dt>Difficulty</dt><dd>{resource.difficulty}</dd></div><div><dt>Uploaded</dt><dd>{displayDate(resource.uploaded)}</dd></div><div><dt><Eye size={15} /> Views</dt><dd>{compactCount(resource.views)}</dd></div><div><dt><Bookmark size={14} /> Saves</dt><dd>{compactCount(resource.saves)}</dd></div>{resource.file && resource.download_requests !== null && <div><dt><Download size={14} /> Recorded download requests</dt><dd>{resource.download_requests.toLocaleString("en")}</dd></div>}</dl>
        </section>
        <section className="content-panel">
          <h2>Creator</h2>
          <Link href={"/creators/" + creator.id} className="detail-creator"><Avatar creator={creator} size={34} /><span>{creator.name}<small>{creator.discipline}</small></span>{creator.verified && <Verified />}</Link>
          <p>{creator.bio}</p><Link href={"/creators/" + creator.id} className="text-link">View profile <ArrowUpRight size={15} /></Link>
        </section>
        {userId === creator.uuid && <Link className="button" href={"/account/resources/" + resource.slug}>Edit resource</Link>}
        <Report resource={resource} />
      </aside>
    </div>
    {related.length > 0 && <section className="home-section related-section"><div className="section-heading"><h2>Related resources</h2><Link href={"/explore?category=" + resource.category}>View category <ArrowUpRight size={15} /></Link></div><ResourceGrid items={related} /></section>}
    {image && <Dialog title={resource.title} open={zoom} close={() => setZoom(false)} className="image-dialog">
      <Image src={image} alt={resource.title + " reference image"} width={740} height={500} />
    </Dialog>}
  </div>;
}

function PromptSection({ resource, showReference }: { resource: Resource; showReference: () => void }) {
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");
  const prompt = resource.prompt;

  async function copy() {
    if (!prompt) return;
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
      <p>{resource.image ? "Attach the reference image with the prompt and add any project-specific constraints." : "Add any project-specific constraints to the prompt."}</p>
      <pre className="prompt-text" tabIndex={0}>{prompt}</pre>
      {copyState === "failed" && <p role="status">Clipboard access is unavailable. You can select and copy the prompt above.</p>}
      {resource.image && <button type="button" className="prompt-reference" onClick={showReference}>
        <Image src={resource.image} alt="" width={70} height={47} />
        <span>Reference image <Expand size={14} /></span>
      </button>}
    </> : <p>This resource has no implementation prompt.</p>}
  </section>;
}

function Comments({ resource, entries }: { resource: Resource; entries: Comment[] }) {
  const { userId } = useLibrary();
  const router = useRouter();
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  async function change(action: () => Promise<string | null>, clear = false) {
    setPending(true);
    setError("");
    try {
      const result = await action();
      if (result) setError(result);
      else {
        if (clear) setDraft("");
        router.refresh();
      }
    } catch { setError("The comment could not be saved. Try again."); }
    finally { setPending(false); }
  }
  return <section className="content-panel comment-panel">
    <h2><MessageSquare size={17} /> Comments <span className="muted">({entries.length})</span></h2>
    {entries.length ? <ul className="comments">{entries.map((entry) => <li key={entry.id}>
      <strong><Link href={"/creators/" + entry.username}>{entry.author}</Link></strong>
      <p>{entry.text}</p>
      {entry.own && <button className="button" type="button" disabled={pending} onClick={() => void change(() => removeComment(entry.id))}>Delete</button>}
    </li>)}</ul> : <p>Start the conversation about this resource.</p>}
    {error && <p className="field-error" role="alert">{error}</p>}
    {userId ? <form onSubmit={(event) => { event.preventDefault(); void change(() => submitComment(resource.id, draft), true); }} className="comment-form">
      <FloatingInput name="comment" label="Comment" type="textarea" rows={3} required maxLength={500} value={draft} onChange={setDraft} />
      <div><button className="button primary" type="submit" disabled={pending || !draft.trim()}>Post comment</button></div>
    </form> : <Link className="text-link" href="/auth/login">Sign in to comment</Link>}
  </section>;
}

function Report({ resource }: { resource: Resource }) {
  const { userId } = useLibrary();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setPending(true);
    try {
      const result = await submitReport(resource.id, String(data.get("reason")), String(data.get("details")));
      setMessage(result ?? "Report submitted.");
    } catch {
      setMessage("Could not submit your report. Try again.");
    } finally { setPending(false); }
  }
  return <>
    {userId ? <button type="button" className="button" onClick={() => { setOpen(true); setMessage(""); }}>Report resource</button>
      : <Link className="text-link" href="/auth/login">Sign in to report</Link>}
    <Dialog title="Report resource" open={open} close={() => setOpen(false)}>
      <form className="form-panel" onSubmit={send}>
        <label className="field">Reason<select name="reason" required defaultValue=""><option value="" disabled>Select a reason</option><option value="copyright">Copyright or ownership</option><option value="unsafe">Unsafe content</option><option value="spam">Spam</option><option value="other">Other</option></select></label>
        <FormField name="details" label="Details" type="textarea" maxLength={1000} rows={4} />
        {message && <p role="status">{message}</p>}
        <button type="submit" className="button primary" disabled={pending || message === "Report submitted."}>Submit report</button>
      </form>
    </Dialog>
  </>;
}
