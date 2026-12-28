"use client";

import { SkillFields } from "./skill-fields";
import { FloatingInput } from "@/components/ui/floating-input";
import type { SkillInfo } from "@/lib/catalog-types";
import { ResourceField } from "@/components/resource/resource-field";
import { useId, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { prepareSubmission, publishSubmission } from "@/app/upload/actions";
import { uploadAttachment } from "@/lib/direct-upload";
import type { FileKind, SubmissionPlan } from "@/lib/submission";
import { CheckCircle2, File, FileUp, ImagePlus, Upload, Video, X } from "lucide-react";
import { categories, skillCategories, difficulties, resourceTypes } from "@/lib/categories";
type Files = Record<FileKind, File[]>;
const emptyFiles: Files = { images: [], videos: [], assets: [] };
const fileRules = {
  images: { limit: 6, maxMb: 10, accept: "image/png,image/jpeg,image/webp,image/gif", pattern: /\.(png|jpe?g|webp|gif)$/i, label: "Preview images", hint: "PNG, JPG, WebP or GIF · Up to 6 images, 10 MB each", icon: ImagePlus },
  videos: { limit: 2, maxMb: 50, accept: "video/mp4,video/webm", pattern: /\.(mp4|webm)$/i, label: "Video previews", hint: "MP4 or WebM · Up to 2 videos, 50 MB each", icon: Video },
  assets: { limit: 1, maxMb: 25, accept: ".zip,.rbxm,.rbxmx,.json,.txt,.csv,.md", pattern: /\.(zip|rbxm|rbxmx|json|txt|csv|md)$/i, label: "Downloadable asset", hint: "ZIP, Roblox model, JSON, CSV, Markdown or text · Up to 25 MB", icon: FileUp },
};

function FilePicker({ kind, files, change, required = false, skill = false }: { skill?: boolean; kind: FileKind; files: File[]; change: (files: File[]) => void; required?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const labelId = useId();
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const rule = skill && kind === "assets" ? { ...fileRules.assets, label: "Skill file or package", accept: ".md,.markdown,.zip",
    pattern: /\.(md|markdown|zip)$/i, hint: "Markdown up to 512 KB or ZIP up to 25 MB" } : fileRules[kind];
  const Icon = rule.icon;

  function select(incoming: FileList | null) {
    if (!incoming || !incoming.length) return;
    const next = [...files];
    const errors: string[] = [];
    for (const file of Array.from(incoming)) {
      if (!rule.pattern.test(file.name)) errors.push(file.name + " has an unsupported file type.");
      else if (!file.size) errors.push(file.name + " is empty.");
      else if (file.size > rule.maxMb * 1024 * 1024) errors.push(file.name + " exceeds " + rule.maxMb + " MB.");
      else if (next.some((entry) => entry.name === file.name && entry.size === file.size)) errors.push(file.name + " is already attached.");
      else if (next.length === rule.limit) errors.push("You can attach up to " + rule.limit + (rule.limit === 1 ? " file." : " files."));
      else next.push(file);
    }
    change(next);
    setError([...new Set(errors)].join(" "));
    if (input.current) input.current.value = "";
  }

  return <div className="file-picker" role="group" aria-labelledby={labelId}>
    <p className="field-caption" id={labelId}>{rule.label} <small>{required ? "Required" : "Optional"}</small></p>
    <input type="file" ref={input} hidden accept={rule.accept} multiple={rule.limit > 1} onChange={(event) => select(event.target.files)} />
    <div className={"drop-zone" + (dragging ? " dragging" : "")} onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
      onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false); }}
      onDrop={(event) => { event.preventDefault(); setDragging(false); select(event.dataTransfer.files); }}>
      <Icon size={22} />
      <button type="button" className="drop-choose" aria-label={"Choose " + rule.label.toLowerCase()} onClick={() => input.current?.click()}>Choose {rule.limit === 1 ? "a file" : "files"}</button>
      <span>or drag and drop</span><small>{rule.hint}</small>
    </div>
    {error && <p className="field-error" role="alert">{error}</p>}
    {files.length > 0 && <ul className="file-list">{files.map((file, index) => <li key={file.name + file.size}>
      <File size={15} /><span title={file.name}>{file.name}</span>
      <button className="icon-button" type="button" aria-label={"Remove " + file.name} onClick={() => { change(files.filter((_, fileIndex) => index !== fileIndex)); setError(""); }}><X size={15} /></button>
    </li>)}</ul>}
  </div>;
}

type EditableSkill = {
  id: string; revision: number; title: string; description: string; category: string; tags: string[];
  credits: string | null; skill_info: SkillInfo; assetName?: string;
};

export function UploadForm({ skill = false, entry }: { skill?: boolean; entry?: EditableSkill }) {
  const options = skill ? skillCategories : categories;
  const [pasted, setPasted] = useState("");
  const noun = skill ? "skill" : "resource";
  const [files, setFiles] = useState(emptyFiles);
  const [category, setCategory] = useState(entry?.category ?? "");
  const [error, setError] = useState("");
  const [preview, setPreview] = useState<{ title: string; category: string; fileCount: number } | null>(null);
  const router = useRouter();
  const [publishing, setPublishing] = useState(false);
  const [uploadStatus, setUploadStatus] = useState("");
  const formData = useRef<FormData | null>(null);
  const attempt = useRef<{ plan: SubmissionPlan; uploaded: number } | null>(null);

  async function publish() {
    if (!formData.current || publishing) return;
    setPublishing(true);
    setError("");
    const attachments = Object.entries(files).flatMap(([kind, items]) => items.map((file) => ({ kind: kind as FileKind, file })));
    if (skill && pasted.trim()) {
      const name = entry?.assetName && /\.(md|markdown)$/i.test(entry.assetName) ? entry.assetName : "SKILL.md";
      attachments.push({ kind: "assets", file: new globalThis.File([pasted], name, { type: "application/octet-stream" }) });
    }
    try {
      if (!attempt.current) {
        setUploadStatus("Preparing upload…");
        const { plan, error } = await prepareSubmission(formData.current, attachments.map(({ file, kind }) => ({ name: file.name, size: file.size, kind })));
        if (!plan) { setError(error ?? "Could not prepare this submission."); return; }
        attempt.current = { plan, uploaded: 0 };
      }
      const current = attempt.current;
      for (let index = current.uploaded; index < attachments.length; index++) {
        setUploadStatus(`Uploading ${index + 1} of ${attachments.length}…`);
        await uploadAttachment(attachments[index].file, current.plan.targets[index]);
        current.uploaded++;
      }
      setUploadStatus("Verifying attachments…");
      const result = await publishSubmission(current.plan.draft);
      if (result.slug) {
        router.push(entry ? "/account/resources/" + result.slug + "?status=saved" : (skill ? "/skills/" : "/resource/") + result.slug);
        router.refresh();
      }
      else setError(result.error ?? "Could not publish this resource.");
    } catch {
      setError("The upload was interrupted. Retry to continue.");
    } finally {
      setPublishing(false);
      setUploadStatus("");
    }
  }

  function changeFiles(kind: FileKind, chosen: File[]) {
    setFiles((current) => ({ ...current, [kind]: chosen }));
    setPreview(null);
    setError("");
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    data.delete("markdown-entry");
    const title = String(data.get("title") ?? "").trim();
    const description = String(data.get("description") ?? "").trim();
    if (title.length < 4 || description.length < 20) {
      setError("Enter a title of at least 4 characters and a description of at least 20 characters.");
      return;
    }
    if (skill && ((pasted.trim() && files.assets.length) || (!entry && !pasted.trim() && !files.assets.length))) {
      setError("Paste Markdown or attach one Markdown file or ZIP package."); return;
    }
    if (skill && category === "obsidian-vaults" && (pasted.trim() || !/\.zip$/i.test(files.assets[0]?.name ?? entry?.assetName ?? ""))) {
      setError("Attach the complete vault as a ZIP package."); return;
    }
    if (skill && !data.getAll("agents").length) { setError("Select at least one supported agent."); return; }
    if (!skill && !files.images.length) {
      setError("Add at least one preview image before reviewing your submission.");
      return;
    }
    setError("");
    formData.current = data;
    attempt.current = null;
    setPreview({
      title,
      category: options.find((entry) => entry.id === category)?.label ?? "",
      fileCount: Object.values(files).reduce((count, selection) => count + selection.length, 0) + (pasted.trim() ? 1 : 0),
    });
    requestAnimationFrame(() => document.getElementById("submission-preview")?.focus());
  }

  return <>
    {preview && <div className="submission-preview" id="submission-preview" tabIndex={-1} role="status">
      <CheckCircle2 size={25} />
      <div><h2>Submission preview ready</h2><p><strong>{preview.title}</strong> · {preview.category} · {preview.fileCount} {preview.fileCount === 1 ? "attachment" : "attachments"}</p><small>Review your submission before publishing.</small></div>
      <div className="preview-actions"><button className="button" type="button" disabled={publishing} onClick={() => setPreview(null)}>Keep editing</button><button className="button primary" type="button" disabled={publishing} onClick={publish}>{uploadStatus || (entry ? "Save changes" : "Publish " + noun)}</button></div>
    </div>}
    <form onSubmit={submit} className="upload-form" onChange={() => setPreview(null)} inert={publishing}>
      <input type="hidden" name="listing_kind" value={noun} />
      {entry && <><input type="hidden" name="edit_target" value={entry.id} /><input type="hidden" name="revision" value={entry.revision} /></>}
      <div className="upload-column">
        <section className="content-panel form-panel">
          <h2>{skill ? "Skill details" : "Resource details"}</h2>
          <ResourceField name="title" initial={entry?.title} hint={skill ? undefined : "e.g. Modular sci-fi outpost"} />
          <ResourceField name="description" initial={entry?.description} hint={"Describe the " + noun + " and how another developer can use it."} />
          <div className="field-pair">
            <label className="field">Category<select aria-label="Category" name="category" required value={category} onChange={(event) => setCategory(event.target.value)}><option value="" disabled>Select a category</option>{options.filter((entry) => entry.id !== "all").map((entry) => <option key={entry.id} value={entry.id}>{entry.label}</option>)}</select></label>
            {!skill && <label className="field">Subcategory<select aria-label="Subcategory" name="subcategory" required defaultValue=""><option value="" disabled>Select a subcategory</option>{resourceTypes.map((type) => <option key={type}>{type}</option>)}</select></label>}
          </div>
          {!skill && <label className="field">Difficulty<select name="difficulty" defaultValue="Intermediate">{difficulties.map((level) => <option key={level}>{level}</option>)}</select></label>}
          <ResourceField name="tags" initial={entry?.tags.join(", ")} hint="Separate tags with commas." />
        </section>
        {skill ? <SkillFields info={entry?.skill_info} /> : <section className="content-panel form-panel"><ResourceField name="prompt" /></section>}
        <section className="content-panel form-panel">
          <h2>Ownership and attribution</h2>
          <ResourceField name="credits" initial={entry?.credits ?? ""} hint="Optional. Credit collaborators or source material." />
          <label className="ownership"><input type="checkbox" name="ownership" required /><span>I own this work or have permission to share it, and I have included the required attribution.</span></label>
        </section>
      </div>
      <section className="content-panel form-panel upload-files">
        <h2>Media and files</h2>
        {skill && <>
          <p>{entry ? "Attach replacements only for the files or images you want to change." : "Attach a Markdown file or ZIP, or paste Markdown below."} The first image is the cover.</p>
          {entry?.assetName && <p>Current file · {entry.assetName}</p>}
          <FloatingInput name="markdown-entry" label={entry ? "Replacement Markdown" : "Paste Markdown"} type="textarea" rows={7}
            value={pasted} onChange={setPasted} maxLength={524288} />
          <p className="muted">Remove credentials, private configuration, and installed Obsidian plugins before uploading.</p>
          <FilePicker kind="assets" skill files={files.assets} change={(chosen) => changeFiles("assets", chosen)} />
        </>}
        <FilePicker kind="images" files={files.images} change={(chosen) => changeFiles("images", chosen)} required={!skill} />
        <FilePicker kind="videos" files={files.videos} change={(chosen) => changeFiles("videos", chosen)} />
        {!skill && <FilePicker kind="assets" files={files.assets} change={(chosen) => changeFiles("assets", chosen)} />}
      </section>
      <div className="upload-submit">
        {error && <p role="alert" className="field-error">{error}</p>}
        <button className="button primary" type="submit"><Upload size={16} /> Review submission</button>
      </div>
    </form>
  </>;
}
