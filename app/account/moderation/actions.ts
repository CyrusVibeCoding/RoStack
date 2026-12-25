"use server";

import { redirect } from "next/navigation";
import { accountContext } from "@/lib/catalog";
import { uuidPattern } from "@/lib/identifiers";
import { storageAdmin } from "@/lib/supabase/admin";
import { fieldValue } from "@/lib/supabase/validation";

export async function moderateResource(form: FormData) {
  const { client, user } = await accountContext();
  if (!client || !user) redirect("/auth/login");
  const permission = await client.rpc("rostack_is_admin");
  if (permission.error || permission.data !== true) redirect("/account");
  const resource = fieldValue(form, "resource");
  const report = fieldValue(form, "report") || null;
  const decision = fieldValue(form, "decision");
  const note = fieldValue(form, "note").trim();
  if (!uuidPattern.test(resource) || (report && !uuidPattern.test(report)) || !note || note.length > 1000
    || !["hide","restore","dismiss","resolve"].includes(decision)) redirect("/account/moderation?status=invalid");
  const { error } = await storageAdmin().rpc("rostack_moderate", { actor: user.id, resource, report, decision, note });
  if (error) console.error("RoStack moderation action failed", error);
  redirect("/account/moderation?status=" + (error ? "failed" : "saved"));
}
