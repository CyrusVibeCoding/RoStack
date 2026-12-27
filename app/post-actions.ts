"use server";

import { accountContext } from "@/lib/catalog";
import { uuidPattern } from "@/lib/identifiers";

export type Post = {
  id: string; body: string; created_at: string; likes: number; resource_id: string | null;
  post_likes: { post_id: string }[]; post_comments: { count: number }[];
};
export type Reply = { id: string; body: string; created_at: string; creators: { username: string; name: string } };

export async function readPosts(author: string, offset = 0) {
  const { client, user } = await accountContext();
  if (!client || !user || !uuidPattern.test(author) || !Number.isSafeInteger(offset) || offset < 0) return null;
  const { data } = await client.from("creator_posts")
    .select("id,body,created_at,likes,resource_id,post_likes(post_id),post_comments(count)")
    .eq("author_id", author).order("created_at", { ascending: false }).order("id").range(offset, offset + 9);
  return data as Post[] | null;
}

export async function readReplies(post: string, offset = 0) {
  const { client, user } = await accountContext();
  if (!client || !user || !uuidPattern.test(post) || !Number.isSafeInteger(offset) || offset < 0) return null;
  const { data } = await client.from("post_comments").select("id,body,created_at,creators(username,name)")
    .eq("post_id", post).order("created_at", { ascending: false }).order("id").range(offset, offset + 19);
  return data as unknown as Reply[] | null;
}

export async function changePost(action: "publish" | "like" | "unlike" | "reply" | "remove", id: string, text = "") {
  const { client, user } = await accountContext();
  if (!client || !user) return "Sign in to continue.";
  if (typeof id !== "string" || (!(action === "publish" && !id) && !uuidPattern.test(id)) ||
      typeof text !== "string") return "Invalid request.";
  const body = text.trim();
  if ((action === "publish" || action === "reply") && (!body || body.length > (action === "publish" ? 3000 : 500)))
    return "Check the message length and try again.";
  const result = action === "publish" ? await client.from("creator_posts").insert({ body, resource_id: id || null })
    : action === "reply" ? await client.from("post_comments").insert({ body, post_id: id })
    : action === "like" ? await client.from("post_likes").insert({ post_id: id })
    : action === "unlike" ? await client.from("post_likes").delete().eq("post_id", id).eq("user_id", user.id)
    : action === "remove" ? await client.from("creator_posts").delete().eq("id", id).eq("author_id", user.id)
    : null;
  if (result && (!result.error || (action === "like" && result.error.code === "23505"))) return null;
  return "Could not save. Check your profile and try again.";
}
