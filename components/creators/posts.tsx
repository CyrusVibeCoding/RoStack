"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Heart, MessageCircle, Trash2 } from "lucide-react";
import { changePost, readPosts, readReplies, type Post, type Reply } from "@/app/post-actions";
import type { Creator, Resource } from "@/lib/catalog-types";
import { displayDate } from "@/lib/utils";
import { Avatar } from "./avatar";

type Props = { creator: Creator; items: Resource[]; owner: boolean; posts: Post[] | null; preview: boolean };

export function Posts({ creator, items, owner, posts, preview }: Props) {
  const router = useRouter();
  const [page, setPage] = useState<{ offset: number; rows: Post[] } | null>(null);
  const [thread, setThread] = useState<{ id: string; replies: Reply[] } | null>(null);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const [draft, setDraft] = useState("");
  const [reply, setReply] = useState("");
  const [attachment, setAttachment] = useState("");
  const rows = preview ? posts?.slice(0, 2) : page?.rows ?? posts;
  const offset = page?.offset ?? 0;

  function run(task: () => Promise<void>) {
    setError("");
    start(async () => {
      try { await task(); } catch { setError("Could not load updates. Please try again."); }
    });
  }

  async function load(index: number) {
    const data = await readPosts(creator.uuid, index);
    if (!data) throw new Error();
    setPage(index ? { offset: index, rows: data } : null);
    if (!index) router.refresh();
  }

  async function comments(id: string, previous: Reply[] = []) {
    const data = await readReplies(id, previous.length);
    if (!data) throw new Error();
    setThread({ id, replies: [...previous, ...data] });
  }

  function save(action: Parameters<typeof changePost>[0], id: string, body = "") {
    run(async () => {
      const message = await changePost(action, id, body);
      if (message) return setError(message);
      if (action === "publish") { setDraft(""); setAttachment(""); setPage(null); }
      if (action === "reply") { setReply(""); await comments(id); }
      if (offset && action !== "publish") await load(offset);
      router.refresh();
    });
  }

  return <div className="post-feed" aria-busy={pending}>
    {owner && !preview && <form className="profile-box" onSubmit={e => { e.preventDefault(); save("publish", attachment, draft); }}>
      <label className="field">New post<textarea required rows={3} maxLength={3000} value={draft} onChange={e => setDraft(e.target.value)} placeholder="Share a project update…" /></label>
      <div className="post-tools">
        {!!items.length && <label className="field"><select aria-label="Attach a published resource" value={attachment} onChange={e => setAttachment(e.target.value)}>
          <option value="">Attach a resource</option>
          {items.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
        </select></label>}
        <button className="button primary" disabled={pending || !draft.trim()}>Publish</button>
      </div>
    </form>}
    {error && <p role="alert">{error}</p>}
    {!rows ? <button className="button" onClick={() => router.refresh()}>Posts unavailable. Retry</button> :
      !rows.length && <p className="profile-empty">No posts yet.</p>}
    {rows?.map(post => {
      const media = items.find(item => item.id === post.resource_id);
      const liked = !!post.post_likes.length;
      const open = thread?.id === post.id;
      const count = post.post_comments[0]?.count ?? 0;
      return <article className="profile-box" key={post.id}>
        <div className="post-by"><Avatar creator={creator} size={36} /><strong>{creator.name}</strong>
          <time dateTime={post.created_at}>{displayDate(post.created_at)}</time></div>
        <p className="profile-copy">{post.body}</p>
        {media && <Link className="post-media" href={"/resource/" + media.slug}>
          <img loading="lazy" src={media.image} alt="" />{media.title}</Link>}
        <div className="post-tools">
          <button disabled={pending} aria-label={liked ? "Unlike post" : "Like post"} aria-pressed={liked} onClick={() => save(liked ? "unlike" : "like", post.id)}>
            <Heart size={16} fill={liked ? "currentColor" : "none"} /> {post.likes}</button>
          <button disabled={pending} aria-expanded={open} onClick={() => {
            setReply("");
            if (open) setThread(null); else run(() => comments(post.id));
          }}><MessageCircle size={16} /> Comments ({count})</button>
          {owner && <button disabled={pending} aria-label="Delete post" onClick={() => {
            if (confirm("Delete this post and its comments?")) save("remove", post.id);
          }}><Trash2 size={16} /></button>}
        </div>
        {open && <>
          <form className="post-tools" onSubmit={e => { e.preventDefault(); save("reply", post.id, reply); }}>
            <label className="field"><input aria-label="Comment" placeholder="Add a comment" required maxLength={500} value={reply} onChange={e => setReply(e.target.value)} /></label>
            <button className="button" disabled={pending || !reply.trim()}>Reply</button>
          </form>
          {thread.replies.map(entry => <p key={entry.id} className="profile-copy">
            <Link href={"/creators/" + entry.creators.username}><strong>{entry.creators.name}</strong></Link> {entry.body}
          </p>)}
          {thread.replies.length < count && <button disabled={pending} onClick={() => run(() => comments(post.id, thread.replies))}>More comments</button>}
        </>}
      </article>;
    })}
    {!preview && <div className="post-tools">
      {!!offset && <button disabled={pending} onClick={() => run(() => load(offset - 10))}>Newer posts</button>}
      {rows?.length === 10 && <button disabled={pending} onClick={() => run(() => load(offset + 10))}>Older posts</button>}
    </div>}
  </div>;
}
