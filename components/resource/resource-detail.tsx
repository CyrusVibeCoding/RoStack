"use client";

import Image from "next/image";
import Link from "next/link";
import { FloatingInput, FormField } from "@/components/ui/floating-input";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { recordView, removeComment, submitComment, submitReport } from "@/app/library-actions";
import { ArrowLeft, ArrowUpRight, Bookmark, ChevronDown, Copy, Download, Expand, Eye, Heart, MessageSquare, Sparkles } from "lucide-react";
import { Avatar, Verified } from "@/components/creators/avatar";
import { Dialog } from "@/components/ui/dialog";
import { useLibrary } from "@/components/ui/library-provider";
import { ResourceGrid } from "@/components/resource/resource-card";
import { ResourceMediaCarousel } from "@/components/resource/resource-media-carousel";
import { categoryFor } from "@/lib/categories";
import { compactCount, displayDate } from "@/lib/utils";
import { SkillContent } from "@/components/skills/skill-preview";
import type { Comment, Creator, Resource, SkillPreview } from "@/lib/catalog-types";

export function ResourceDetail({ resource, creator, related, comments, preview }: { preview?: SkillPreview; resource: Resource; creator: Creator; related: Resource[]; comments: Comment[] }) {
  const { saved, liked, toggle, userId, reactionCount, reactionPending } = useLibrary();
  const [zoomImage, setZoomImage] = useState<string | null>(null);
  const images = resource.images.length ? resource.images : resource.image ? [resource.image] : [];
  useEffect(() => {
    try {
      const key = "rostack:view:" + resource.id;
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
      void recordView(resource.id).catch(() => sessionStorage.removeItem(key));
    } catch { /* View counting is optional when storage is unavailable. */ }
  }, [resource.id]);
  const skill = resource.listing_kind === "skill";
  const library = skill ? "/skills" : "/explore";
  const noun = skill ? "skill" : "resource";
  const info = resource.skill_info;
  const category = categoryFor(resource.category);
  const isLiked = liked.includes(resource.id);
  const isSaved = saved.includes(resource.id);
  const likeCount = reactionCount("liked", resource.id, resource.likes);
  const saveCount = reactionCount("saved", resource.id, resource.saves);

  return <div className="wrap page-shell">
    <Link href={library} className="back-link"><ArrowLeft size={15} /> {skill ? "Skills" : "Explore resources"}</Link>
    <div className="detail-header">
      <Link href={library + "?category=" + resource.category} className="tag"><category.icon size={14} /> {category.label}</Link>
      <h1>{resource.title}</h1>
      <Link className="detail-creator" href={"/creators/" + creator.id}><Avatar creator={creator} size={29} /> {creator.name} {creator.verified && <Verified />}</Link>
    </div>
    <div className="detail-layout">
      <div className="detail-actions">
        <button type="button" className="button" aria-pressed={isLiked} aria-disabled={reactionPending("liked", resource.id)} onClick={() => toggle("liked", resource.id)}><Heart size={17} fill={isLiked ? "currentColor" : "none"} /> <span>{likeCount.toLocaleString("en")} {likeCount === 1 ? "like" : "likes"}</span></button>
        <button type="button" className="button" aria-pressed={isSaved} aria-disabled={reactionPending("saved", resource.id)} onClick={() => toggle("saved", resource.id)}><Bookmark size={16} fill={isSaved ? "currentColor" : "none"} /> {isSaved ? "Saved" : "Save"}</button>
        {resource.file && <a className="button primary" href={"/api/download/" + resource.slug}><Download size={16} /> Download</a>}
      </div>
      <div className="detail-column">
        <ResourceMediaCarousel title={resource.title} images={images} videos={resource.videos} openImage={setZoomImage} />
        <section className="content-panel"><h2>About this {noun}</h2><p>{resource.description}</p>{resource.credits && <p>Credits: {resource.credits}</p>}<div className="tag-row">{resource.tags.map((tag) => <Link className="tag" key={tag} href={library + "?q=" + encodeURIComponent(tag)}>{tag}</Link>)}</div></section>
        {preview && <SkillContent preview={preview} />}
        {info && (["installation","usage"] as const).map(field => info[field] && <section key={field} className="content-panel skill-instructions"><h2>{field === "installation" ? "Installation" : "Usage"}</h2><p>{info[field]}</p></section>)}
        <PromptSection resource={resource} references={images} showReference={setZoomImage} />
        <Comments resource={resource} entries={comments} />
      </div>
      <aside className="detail-aside">
        <section className="content-panel">
          <h2>{skill ? "Skill" : "Resource"} details</h2>
          <dl className="facts">{info ? <><div><dt>Supported agents</dt><dd>{info.agents.join(", ")}</dd></div><div><dt>File</dt><dd>{resource.assetName}</dd></div><div><dt>Version</dt><dd>{info.version}</dd></div><div><dt>License</dt><dd>{info.license}</dd></div></> : <><div><dt>Type</dt><dd>{resource.type}</dd></div><div><dt>Difficulty</dt><dd>{resource.difficulty}</dd></div></>}<div><dt>Uploaded</dt><dd>{displayDate(resource.uploaded)}</dd></div><div><dt><Eye size={15} /> Views</dt><dd>{compactCount(resource.views)}</dd></div><div><dt><Bookmark size={14} /> Saves</dt><dd>{saveCount.toLocaleString("en")}</dd></div>{resource.file && resource.download_requests !== null && <div><dt><Download size={14} /> Recorded download requests</dt><dd>{resource.download_requests.toLocaleString("en")}</dd></div>}</dl>
        </section>
        <section className="content-panel">
          <h2>Creator</h2>
          <Link href={"/creators/" + creator.id} className="detail-creator"><Avatar creator={creator} size={34} /><span>{creator.name}<small>{creator.discipline}</small></span>{creator.verified && <Verified />}</Link>
          <p>{creator.bio}</p><Link href={"/creators/" + creator.id} className="text-link">View profile <ArrowUpRight size={15} /></Link>
        </section>
        {userId === creator.uuid && <Link className="button" href={"/account/resources/" + resource.slug}>Edit {noun}</Link>}
        <Report resource={resource} />
      </aside>
    </div>
    {related.length > 0 && <section className="home-section related-section"><div className="section-heading"><h2>Related {skill ? "skills" : "resources"}</h2><Link href={library + "?category=" + resource.category}>View category <ArrowUpRight size={15} /></Link></div><ResourceGrid items={related} /></section>}
    <Dialog title={resource.title} open={zoomImage !== null} close={() => setZoomImage(null)} className="image-dialog">
      {zoomImage && <Image src={zoomImage} alt={resource.title + " enlarged image"} width={740} height={500} />}
    </Dialog>
  </div>;
}

function PromptSection({ resource, references, showReference }: { resource: Resource; references: string[]; showReference: (url: string) => void }) {
  const [copying, setCopying] = useState(false);
  const [copyMessage, setCopyMessage] = useState("");
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(false);
  const preview = useRef<HTMLDivElement>(null);
  const promptText = useRef<HTMLPreElement>(null);
  const prompt = resource.prompt;

  useEffect(() => {
    const container = preview.current;
    const text = promptText.current;
    if (!container || !text || expanded) return;
    function measure() {
      if (container && text) setOverflows(text.offsetHeight > container.clientHeight);
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(text);
    observer.observe(container);
    return () => observer.disconnect();
  }, [expanded, prompt]);

  async function promptWithReferences() {
    const urls = await Promise.all(references.map(async (image) => {
      const response = await fetch(image + "?share=1");
      if (!response.ok) throw new Error("Could not prepare reference link.");
      const { url } = await response.json() as { url: string };
      return url;
    }));
    return [prompt, "", "Reference images:", ...urls].join("\n");
  }

  async function copy(withReferences: boolean) {
    if (!prompt) return;
    setCopying(true);
    setCopyMessage("");
    try {
      if (withReferences && typeof ClipboardItem !== "undefined" && navigator.clipboard.write) {
        // Safari requires the clipboard write to start within the click gesture.
        await navigator.clipboard.write([new ClipboardItem({
          "text/plain": promptWithReferences().then((text) => new Blob([text], { type: "text/plain" })),
        })]);
      } else {
        await navigator.clipboard.writeText(withReferences ? await promptWithReferences() : prompt);
      }
      setCopyMessage(withReferences ? "Prompt and reference links copied. The links expire in 5 minutes." : "Prompt copied.");
    } catch {
      setCopyMessage(withReferences
        ? "Could not copy the prompt and reference links. Try again or download the images below."
        : "Could not copy the prompt. You can select and copy it below.");
    } finally {
      setCopying(false);
    }
  }

  if (!prompt) return null;

  return <section className="content-panel prompt-panel">
    <div className="prompt-header">
      <h2><Sparkles size={17} /> AI Recreation Prompt</h2>
      <div className="prompt-actions">
        <button type="button" className="button" disabled={copying} onClick={() => void copy(false)}><Copy size={15} /> Copy Prompt</button>
        {references.length > 0 && <button type="button" className="button" disabled={copying} onClick={() => void copy(true)}><Copy size={15} /> Copy Prompt &amp; References</button>}
      </div>
    </div>
    <div className="prompt-copy-status" role="status">{copyMessage}</div>
    <div ref={preview} id="recreation-prompt-text" className="prompt-preview" data-collapsed={!expanded} data-fade={!expanded && overflows}>
      <pre ref={promptText} className="prompt-text" tabIndex={expanded || !overflows ? 0 : undefined}>{prompt}</pre>
    </div>
    {overflows && <button type="button" className="button prompt-expand" aria-expanded={expanded} aria-controls="recreation-prompt-text" onClick={() => setExpanded(!expanded)}>
      <ChevronDown size={15} aria-hidden="true" /> {expanded ? "Show less" : "Show full prompt"}
    </button>}
    {references.length > 0 && <ul className="prompt-references">
      {references.map((url, index) => {
        const label = "Reference image " + (index + 1);
        return <li key={url}>
          <button type="button" className="prompt-reference" onClick={() => showReference(url)}>
            <Image src={url} alt="" width={70} height={47} />
            <span>{label} <Expand size={14} aria-hidden="true" /></span>
          </button>
          <a className="button" href={url + "?download=1"} aria-label={"Download " + label.toLowerCase()}><Download size={15} /> Download</a>
        </li>;
      })}
    </ul>}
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
    </li>)}</ul> : <p>Start the conversation about this {resource.listing_kind}.</p>}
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
    {userId ? <button type="button" className="button" onClick={() => { setOpen(true); setMessage(""); }}>Report {resource.listing_kind}</button>
      : <Link className="text-link" href="/auth/login">Sign in to report</Link>}
    <Dialog title={"Report " + resource.listing_kind} open={open} close={() => setOpen(false)}>
      <form className="form-panel" onSubmit={send}>
        <label className="field">Reason<select name="reason" required defaultValue=""><option value="" disabled>Select a reason</option><option value="copyright">Copyright or ownership</option><option value="unsafe">Unsafe content</option><option value="spam">Spam</option><option value="other">Other</option></select></label>
        <FormField name="details" label="Details" type="textarea" maxLength={1000} rows={4} />
        {message && <p role="status">{message}</p>}
        <button type="submit" className="button primary" disabled={pending || message === "Report submitted."}>Submit report</button>
      </form>
    </Dialog>
  </>;
}
