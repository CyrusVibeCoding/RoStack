"use server";

import { randomUUID } from "node:crypto";
import { accountContext } from "@/lib/catalog";
import { categories, difficulties, resourceTypes } from "@/lib/categories";
import { uuidPattern } from "@/lib/identifiers";
import { storageAdmin } from "@/lib/supabase/admin";
import { fieldValue } from "@/lib/supabase/validation";
import { fileExtension, fileMime, fileLimits, type SubmissionFile, type SubmissionPlan } from "@/lib/submission";

export async function prepareSubmission(form: FormData, files: SubmissionFile[]): Promise<{ plan?: SubmissionPlan; error?: string }> {
  const { client, user } = await accountContext();
  if (!client || !user) return { error: "Sign in to publish a resource." };
  const { data: creator } = await client.from("creators").select("id").eq("id", user.id).maybeSingle();
  if (!creator) return { error: "Complete your developer profile before publishing." };

  const title = fieldValue(form, "title").trim();
  const description = fieldValue(form, "description").trim();
  const category = fieldValue(form, "category");
  const type = fieldValue(form, "subcategory");
  const difficulty = fieldValue(form, "difficulty");
  const tagsText = fieldValue(form, "tags");
  const tags = [...new Set(tagsText.split(",").map((tag) => tag.trim()).filter(Boolean))];
  const prompt = fieldValue(form, "prompt").trim();
  const credits = fieldValue(form, "credits").trim();
  if (title.length < 4 || title.length > 80 || description.length < 20 || description.length > 1600
    || category === "all" || !categories.some((option) => option.id === category)
    || !resourceTypes.some((option) => option === type) || !difficulties.some((option) => option === difficulty)
    || tags.length > 12 || tagsText.length > 140 || prompt.length > 4000 || credits.length > 250
    || fieldValue(form, "ownership") !== "on") {
    return { error: "Review the resource details and confirm you have permission to share these files." };
  }

  if (!Array.isArray(files) || files.length > 9) return { error: "Choose up to nine attachments." };
  const counts = { images: 0, videos: 0, assets: 0 };
  const draft = randomUUID();
  const manifest = [];
  for (const file of files) {
    if (!file || !Object.hasOwn(fileLimits, file.kind) || typeof file.name !== "string"
      || !Number.isSafeInteger(file.size) || file.name.length > 150 || /[\x00-\x1f\x7f/\\]/.test(file.name)) {
      return { error: "An attachment has an invalid name or size." };
    }
    const limits = fileLimits[file.kind];
    const extension = fileExtension(file.name);
    const mime = fileMime(file.kind, extension);
    if (!mime || file.size < 1 || file.size > limits.bytes || counts[file.kind] >= limits.count) {
      return { error: "An attachment exceeds the file limit or has an unsupported format." };
    }
    const id = randomUUID();
    manifest.push({
      id, resource_id: draft, kind: file.kind, position: counts[file.kind]++, original_name: file.name,
      object_path: `${user.id}/${draft}/${id}.${extension}`, mime_type: mime, byte_size: file.size,
    });
  }
  if (!counts.images) return { error: "Add at least one preview image." };

  const slug = (title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 64) || "resource") + "-" + draft.slice(0, 12);
  try {
    const admin = storageAdmin();
    const { error } = await admin.rpc("rostack_prepare", {
      entry: { id: draft, slug, creator_id: user.id, title, description, category, type, difficulty, tags, prompt, credits },
      manifest,
    });
    if (error) throw error;
    return { plan: { draft, targets: manifest.map((file) => ({ bucket: "rostack-" + file.kind, path: file.object_path, mime: file.mime_type })) } };
  } catch (error) {
    console.error("RoStack draft creation failed", error);
    return { error: "The submission could not be prepared. Try again." };
  }
}

function validHeader(extension: string, bytes: Uint8Array) {
  const raw = Buffer.from(bytes);
  const text = raw.toString("utf8").replace(/^\uFEFF/, "").trimStart();
  switch (extension) {
    case "png": return raw.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    case "jpg":
    case "jpeg": return raw.subarray(0, 3).equals(Buffer.from([255, 216, 255]));
    case "gif": return /^(GIF87a|GIF89a)/.test(text);
    case "webp": return raw.toString("ascii", 0, 4) === "RIFF" && raw.toString("ascii", 8, 12) === "WEBP";
    case "mp4": return raw.toString("ascii", 4, 8) === "ftyp";
    case "webm": return raw.subarray(0, 4).equals(Buffer.from([26, 69, 223, 163])) && raw.includes("webm");
    case "zip": return ["504b0304", "504b0506"].includes(raw.subarray(0, 4).toString("hex"));
    case "rbxm": return raw.toString("ascii", 0, 8) === "<roblox!";
    case "rbxmx": return /^(?:<\?xml[^>]*>\s*)?<roblox\b/i.test(text);
    case "json": return /^[\[{]/.test(text);
    case "txt":
    case "csv":
    case "md": return !raw.includes(0);
    default: return false;
  }
}

export async function publishSubmission(draft: string): Promise<{ slug?: string; error?: string }> {
  const { user } = await accountContext();
  if (!user || typeof draft !== "string" || !uuidPattern.test(draft)) return { error: "Sign in to publish a resource." };
  try {
    const admin = storageAdmin();
    const { data: resource, error } = await admin.from("resources").select("status,slug,resource_files!resource_files_resource_id_fkey(kind,object_path)")
      .eq("id", draft).eq("creator_id", user.id).maybeSingle();
    if (error || !resource || resource.status === "hidden") return { error: "This draft is unavailable." };
    if (resource.status === "published") return { slug: resource.slug };
    for (const file of resource.resource_files) {
      const { data } = await admin.storage.from("rostack-" + file.kind).createSignedUrl(file.object_path, 30);
      if (!data) return { error: "An attachment has not finished uploading." };
      const response = await fetch(data.signedUrl, { headers: { Range: "bytes=0-1023" }, cache: "no-store" });
      const reader = response.body?.getReader();
      if (!reader) return { error: "An attachment could not be checked." };
      try {
        if (!response.ok) return { error: "An attachment could not be checked." };
        const prefix = Buffer.alloc(1024);
        let length = 0;
        while (length < prefix.length) {
          const { done, value } = await reader.read();
          if (done) break;
          const size = Math.min(value.length, prefix.length - length);
          prefix.set(value.subarray(0, size), length);
          length += size;
        }
        if (!validHeader(fileExtension(file.object_path), prefix.subarray(0, length))) {
          return { error: "An attachment does not match its file extension. Choose a valid file and submit again." };
        }
      } finally {
        await reader.cancel().catch(() => {});
      }
    }
    const { data: slug, error: publishError } = await admin.rpc("rostack_publish", { resource: draft, actor: user.id });
    if (publishError) throw publishError;
    return { slug };
  } catch (error) {
    console.error("RoStack publication failed", error);
    return { error: "The resource could not be published. Verify the attachments and try again." };
  }
}
