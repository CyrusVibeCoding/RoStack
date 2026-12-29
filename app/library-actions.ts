"use server";

import { accountContext } from "@/lib/catalog";
import { refresh } from "next/cache";
import type { Collection } from "@/lib/catalog-types";
import { uuidPattern } from "@/lib/identifiers";
import { storageAdmin } from "@/lib/supabase/admin";

const relations = {
  saved: { table: "resource_bookmarks", target: "resource_id" },
  liked: { table: "resource_likes", target: "resource_id" },
  following: { table: "creator_follows", target: "creator_id" },
} as const;

export async function setSocial(collection: Collection, id: string, active: boolean) {
  if (!Object.hasOwn(relations, collection) || typeof id !== "string" || !uuidPattern.test(id) || typeof active !== "boolean") return "Invalid request.";
  const { client, user } = await accountContext();
  if (!client || !user) return "Sign in to continue.";
  if (collection === "following" && id === user.id) return "You already manage this profile.";
  const { table, target } = relations[collection];
  const { error } = active ? collection === "following"
    ? await client.from("creator_follows").insert({ creator_id: id })
    : await client.from(table).insert({ resource_id: id })
    : await client.from(table).delete().eq("user_id", user.id).eq(target, id);
  if (error && (!active || error.code !== "23505")) {
    if (error.code === "23503") return "Complete your developer profile first.";
    if (active && collection === "following" && error.code === "42501") {
      const creator = await client.from("creators").select("id").eq("id", user.id).maybeSingle();
      if (!creator.error && !creator.data) return "Complete your developer profile first.";
    }
    return "Your change could not be saved.";
  }
  if (collection !== "following") refresh();
  return null;
}

export async function submitComment(resource: string, body: string) {
  if (typeof resource !== "string" || !uuidPattern.test(resource) || typeof body !== "string"
    || !body.trim() || body.trim().length > 500) return "Enter a comment between 1 and 500 characters.";
  const { client, user } = await accountContext();
  if (!client || !user) return "Sign in to comment.";
  const { error } = await client.from("resource_comments").insert({ resource_id: resource, body: body.trim() });
  if (error) return error.code === "23503" ? "Complete your developer profile first." : "Your comment could not be posted.";
  return null;
}

export async function removeComment(id: string) {
  if (typeof id !== "string" || !uuidPattern.test(id)) return "Invalid comment.";
  const { client, user } = await accountContext();
  if (!client || !user) return "Sign in to delete your comment.";
  const { error } = await client.from("resource_comments").delete().eq("id", id).eq("user_id", user.id);
  return error ? "Your comment could not be deleted." : null;
}

export async function submitReport(resource: string, reason: string, details: string) {
  if (typeof resource !== "string" || !uuidPattern.test(resource) || !["copyright","unsafe","spam","other"].includes(reason)
    || typeof details !== "string" || details.trim().length > 1000) return "Check the report fields and try again.";
  const { client, user } = await accountContext();
  if (!client || !user) return "Sign in to report a resource.";
  const { error } = await client.from("resource_reports").insert({ resource_id: resource, reason, details: details.trim() || null });
  if (error?.code === "23505") return "You’ve already reported this resource.";
  return error ? "Your report could not be submitted." : null;
}

export async function recordView(resource: string) {
  if (typeof resource !== "string" || !uuidPattern.test(resource)) return;
  try {
    const { error } = await storageAdmin().rpc("rostack_count_view", { resource });
    if (error) throw error;
  } catch (error) {
    console.error("RoStack view count failed", error);
  }
}
