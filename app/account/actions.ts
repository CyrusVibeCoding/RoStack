"use server";

import { redirect } from "next/navigation";
import { accountContext } from "@/lib/catalog";
import { categories, difficulties, resourceTypes } from "@/lib/categories";
import { fieldValue, usernamePattern } from "@/lib/supabase/validation";

export async function saveProfile(form: FormData) {
  const { client, user } = await accountContext();
  if (!client || !user) redirect("/auth/login");
  const username = fieldValue(form, "username").trim().toLowerCase();
  const display_name = fieldValue(form, "display_name").trim();
  const discipline = fieldValue(form, "discipline").trim();
  const biography = fieldValue(form, "biography").trim();
  const roblox_username = fieldValue(form, "roblox_username").trim() || null;
  const avatar_url = fieldValue(form, "avatar_url").trim() || null;
  if (!display_name || display_name.length > 64 || !discipline || discipline.length > 64 || biography.length > 1000
    || (roblox_username && !/^[a-zA-Z0-9_]{3,20}$/.test(roblox_username))
    || (avatar_url && (avatar_url.length > 2048 || !isAvatarUrl(avatar_url)))) redirect("/account?status=invalid");

  const existing = await client.from("profiles").select("username").eq("user_id", user.id).maybeSingle();
  if (existing.error) redirect("/account?status=save-failed");
  if (!existing.data) {
    if (!usernamePattern.test(username)) redirect("/account?status=invalid");
    const { data: reserved, error: lookupError } = await client.from("creators").select("id").eq("username", username).maybeSingle();
    if (lookupError) redirect("/account?status=save-failed");
    if (reserved) redirect("/account?status=taken");
    const { error } = await client.from("profiles").insert({ user_id: user.id, username, display_name });
    if (error) redirect(error.code === "23505" ? "/account?status=taken" : "/account?status=save-failed");
  }

  const { error } = await client.from("profiles").update({
    display_name, biography, roblox_username, avatar_url, discipline, onboarding_complete: true,
  }).eq("user_id", user.id);
  if (error) redirect(error.code === "23505" ? "/account?status=taken" : "/account?status=save-failed");
  redirect("/account?status=saved");
}

export async function disconnectRoblox() {
  const { client, user } = await accountContext();
  if (!client || !user) redirect("/auth/login");
  const { error } = await client.from("roblox_accounts").delete().eq("user_id", user.id);
  redirect(error ? "/account?status=roblox-failed" : "/account?status=roblox-unlinked");
}

function isAvatarUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch { return false; }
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
    || category === "all" || !categories.some((option) => option.id === category)
    || !resourceTypes.some((option) => option === type) || !difficulties.some((option) => option === difficulty)
    || tags.length > 12 || tagsText.length > 140 || prompt.length > 4000 || credits.length > 250) redirect(path + "?status=invalid");
  const { data, error } = await client.from("resources").update({ title, description, category, type, difficulty, tags, prompt, credits })
    .eq("slug", slug).eq("creator_id", user.id).select("id").maybeSingle();
  redirect(path + (error || !data ? "?status=failed" : "?status=saved"));
}
