"use server";

import { clearRetiredFiles } from "@/lib/retired-files";
import sharp from "sharp";
import { storageAdmin } from "@/lib/supabase/admin";
import { socialLink, validAvatarUrl } from "@/lib/profile";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { accountContext } from "@/lib/catalog";
import { categories, difficulties, resourceTypes } from "@/lib/categories";
import { fieldValue, usernamePattern } from "@/lib/supabase/validation";

export async function saveProfile(form: FormData) {
  const { client, user } = await accountContext();
  if (!client || !user) return { ok: false as const, code: "session" };
  const username = fieldValue(form, "username").trim().toLowerCase();
  const display_name = fieldValue(form, "display_name").trim();
  const discipline = fieldValue(form, "discipline").trim();
  const biography = fieldValue(form, "biography").trim();
  const avatar_url = fieldValue(form, "avatar_url").trim() || null;
  const specialties = fieldValue(form, "specialties").trim();
  const links = fieldValue(form, "social_links").split(/\r?\n/).map(line => line.trim()).filter(Boolean).map(socialLink);
  if (links.length > 5 || links.some(link => !link)) return { ok: false as const, code: "links" };
  const social_links = [...new Set(links.map(link => link!.href))];
  if (!usernamePattern.test(username) || specialties.length > 160 || !display_name || display_name.length > 64 || !discipline || discipline.length > 64 || biography.length > 1000
    || (avatar_url && !validAvatarUrl(avatar_url))) return { ok: false as const, code: "invalid" };

  const existing = await client.from("profiles").select("username,avatar_key,avatar_url").eq("user_id", user.id).maybeSingle();
  if (existing.error) return { ok: false as const, code: "save-failed" };
  if (!existing.data) {
    const { data: reserved, error: lookupError } = await client.from("creators").select("id").eq("username", username).maybeSingle();
    if (lookupError) return { ok: false as const, code: "save-failed" };
    if (reserved) return { ok: false as const, code: "taken" };
    const { error } = await client.from("profiles").insert({ user_id: user.id, username, display_name });
    if (error) return { ok: false as const, code: error.code === "23505" ? "taken" : "save-failed" };
  }

  const oldKey = existing.data?.avatar_key;
  const file = form.get("avatar");
  let avatar_key = form.has("remove_avatar") || avatar_url !== existing.data?.avatar_url ? null : oldKey;
  const path = (key: string) => "avatars/" + user.id + "/" + key + ".webp";
  const bucket = () => storageAdmin().storage.from("rostack-images");
  if (file instanceof File && file.size) {
    if (file.size > 4194304) return { ok: false as const, code: "image" };
    const image = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 16000000 });
    const meta = await image.metadata().catch(() => null);
    if (!meta || !["jpeg","png","webp"].includes(meta.format) || (meta.pages ?? 1) > 1) return { ok: false as const, code: "image" };
    const bytes = await image.rotate().resize(512,512).webp().toBuffer().catch(() => null);
    if (!bytes) return { ok: false as const, code: "image" };
    avatar_key = crypto.randomUUID();
    try {
      const result = await bucket().upload(path(avatar_key), bytes, { contentType: "image/webp" });
      if (result.error) throw result.error;
    } catch { return { ok: false as const, code: "upload" }; }
  }
  const { data, error } = await client.from("profiles").update({
    username, display_name, biography, specialties, social_links,
    avatar_url: avatar_key || form.has("remove_avatar") ? null : avatar_url,
    avatar_key, discipline, onboarding_complete: true,
  }).eq("user_id", user.id).select("username").single();
  const obsolete = error || !data ? avatar_key : oldKey;
  if (obsolete && oldKey !== avatar_key) {
    try { await bucket().remove([path(obsolete)]); } catch { /* Best effort after save. */ }
  }
  if (error || !data) return { ok: false as const, code: error?.code === "23505" ? "taken" : "save-failed" };
  revalidatePath("/", "layout");
  return { ok: true as const, avatarKey: avatar_key ?? null, socialLinks: social_links };
}

export async function saveRobloxUsername(_: string, form: FormData) {
  const { client, user } = await accountContext();
  if (!client || !user) redirect("/auth/login");
  const roblox_username = fieldValue(form, "roblox_username").trim() || null;
  if (roblox_username && !/^[a-zA-Z0-9_]{3,20}$/.test(roblox_username)) return "Enter 3–20 letters, numbers or underscores.";
  const { error } = await client.from("profiles").update({ roblox_username }).eq("user_id",user.id).select("user_id").single();
  if (error) return "Could not update your Roblox username.";
  revalidatePath("/account");
  return "Account saved.";
}

export async function saveResource(slug: string, form: FormData) {
  const { client, user } = await accountContext();
  if (!client || !user) redirect("/auth/login");
  if (typeof slug !== "string" || !/^[a-z0-9][a-z0-9-]{2,110}$/.test(slug)) redirect("/account");
  const title = fieldValue(form, "title").trim();
  const description = fieldValue(form, "description").trim();
  const category = fieldValue(form, "category");
  const type = fieldValue(form, "type");
  const difficulty = fieldValue(form, "difficulty");
  const tagsText = fieldValue(form, "tags");
  const tags = [...new Set(tagsText.split(",").map((tag) => tag.trim()).filter(Boolean))];
  const prompt = fieldValue(form, "prompt").trim();
  const credits = fieldValue(form, "credits").trim();
  const path = "/account/resources/" + slug;
  if (title.length < 4 || title.length > 80 || description.length < 20 || description.length > 1600
    || category === "all" || (category !== "pending" && !categories.some((option) => option.id === category))
    || !resourceTypes.some((option) => option === type) || !difficulties.some((option) => option === difficulty)
    || tags.length > 12 || tagsText.length > 140 || prompt.length > 4000 || credits.length > 250) redirect(path + "?status=invalid");
  const { data, error } = await client.from("resources").update({ title, description, category, type, difficulty, tags, prompt, credits })
    .eq("slug", slug).eq("listing_kind", "resource").eq("creator_id", user.id).select("id").maybeSingle();
  redirect(path + (error || !data ? "?status=failed" : "?status=saved"));
}

export async function deleteSkill(slug: string, form: FormData) {
  const { user } = await accountContext();
  if (!user) redirect("/auth/login");
  if (!/^[a-z0-9][a-z0-9-]{2,110}$/.test(slug) || form.get("confirm") !== "on") redirect("/account");
  const admin = storageAdmin();
  const { data, error } = await admin.from("resources").delete()
    .eq("slug",slug).eq("creator_id",user.id).eq("listing_kind","skill").neq("status","draft").select("id").maybeSingle();
  if (error || !data) redirect("/account/resources/" + slug + "?status=failed");
  await clearRetiredFiles(user.id);
  revalidatePath("/", "layout");
  redirect("/account");
}
