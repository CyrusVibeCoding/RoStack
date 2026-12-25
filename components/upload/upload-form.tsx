"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { prepareSubmission, publishSubmission } from "@/app/upload/actions";
import { uploadAttachment } from "@/lib/direct-upload";
import type { FileKind, SubmissionPlan } from "@/lib/submission";
import { CheckCircle2, File, FileUp, ImagePlus, Upload, Video, X } from "lucide-react";
import { categories, difficulties, resourceTypes } from "@/lib/categories";
type Files = Record<FileKind, File[]>;
const emptyFiles: Files = { images: [], videos: [], assets: [] };
const fileRules = {
  images: { limit: 6, maxMb: 10, accept: "image/png,image/jpeg,image/webp,image/gif", pattern: /\.(png|jpe?g|webp|gif)$/i, label: "Preview images", hint: "PNG, JPG, WebP or GIF · Up to 6 images, 10 MB each", icon: ImagePlus },
  videos: { limit: 2, maxMb: 50, accept: "video/mp4,video/webm", pattern: /\.(mp4|webm)$/i, label: "Video previews", hint: "MP4 or WebM · Up to 2 videos, 50 MB each", icon: Video },
  assets: { limit: 1, maxMb: 25, accept: ".zip,.rbxm,.rbxmx,.json,.txt,.csv,.md", pattern: /\.(zip|rbxm|rbxmx|json|txt|csv|md)$/i, label: "Downloadable asset", hint: "ZIP, Roblox model, JSON, CSV, Markdown or text · Up to 25 MB", icon: FileUp },
};

function FilePicker({ kind, files, change, required = false }: { kind: FileKind; files: File[]; change: (files: File[]) => void; required?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const labelId = useId();
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const rule = fileRules[kind];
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

export function UploadForm() {
  const [files, setFiles] = useState(emptyFiles);
  const [category, setCategory] = useState("");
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
      if (result.slug) router.push("/resource/" + result.slug);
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
    const title = String(data.get("title") ?? "").trim();
    const description = String(data.get("description") ?? "").trim();
    if (title.length < 4 || description.length < 20) {
      setError("Enter a title of at least 4 characters and a description of at least 20 characters.");
      return;
    }
    if (!files.images.length) {
      setError("Add at least one preview image before reviewing your submission.");
      return;
    }
    setError("");
    formData.current = data;
    attempt.current = null;
    setPreview({
      title,
      category: categories.find((entry) => entry.id === category)?.label ?? "",
      fileCount: Object.values(files).reduce((count, selection) => count + selection.length, 0),
    });
    requestAnimationFrame(() => document.getElementById("submission-preview")?.focus());
  }

  return <>
    {preview && <div className="submission-preview" id="submission-preview" tabIndex={-1} role="status">
      <CheckCircle2 size={25} />
      <div><h2>Submission preview ready</h2><p><strong>{preview.title}</strong> · {preview.category} · {preview.fileCount} {preview.fileCount === 1 ? "attachment" : "attachments"}</p><small>Review your submission before publishing.</small></div>
      <div className="preview-actions"><button className="button" type="button" disabled={publishing} onClick={() => setPreview(null)}>Keep editing</button><button className="button primary" type="button" disabled={publishing} onClick={publish}>{uploadStatus || "Publish resource"}</button></div>
    </div>}
    <form onSubmit={submit} className="upload-form" onChange={() => setPreview(null)} inert={publishing}>
      <div className="upload-column">
        <section className="content-panel form-panel">
          <h2>Resource details</h2>
          <label className="field">Title<input name="title" required minLength={4} maxLength={80} placeholder="e.g. Modular sci-fi outpost" /></label>
          <label className="field">Description<textarea name="description" rows={5} required minLength={20} maxLength={1600} placeholder="Describe the resource and how another developer can use it." /></label>
          <div className="field-pair">
            <label className="field">Category<select aria-label="Category" name="category" required value={category} onChange={(event) => setCategory(event.target.value)}><option value="" disabled>Select a category</option>{categories.filter((entry) => entry.id !== "all").map((entry) => <option key={entry.id} value={entry.id}>{entry.label}</option>)}</select></label>
            <label className="field">Subcategory<select aria-label="Subcategory" name="subcategory" required defaultValue=""><option value="" disabled>Select a subcategory</option>{resourceTypes.map((type) => <option key={type}>{type}</option>)}</select></label>
          </div>
          <label className="field">Difficulty<select name="difficulty" defaultValue="Intermediate">{difficulties.map((level) => <option key={level}>{level}</option>)}</select></label>
      <label className="field">Tags <span className="muted">Optional</span><input name="tags" maxLength={140} placeholder="e.g. modular, sci-fi, environment" /></label>
        </section>
        <section className="content-panel form-panel">
          <h2>AI implementation prompt <small>Optional</small></h2>
          <label className="field">Prompt<textarea name="prompt" rows={5} maxLength={4000} placeholder="Include implementation steps, constraints, and how to verify the result." /></label>
        </section>
        <section className="content-panel form-panel">
          <h2>Ownership and attribution</h2>
          <label className="field">Credits <span className="muted">Optional</span><input name="credits" maxLength={250} placeholder="Credit collaborators or source material." /></label>
          <label className="ownership"><input type="checkbox" name="ownership" required /><span>I own this work or have permission to share it, and I have included the required attribution.</span></label>
        </section>
      </div>
      <section className="content-panel form-panel upload-files">
        <h2>Media and files</h2>
        <FilePicker kind="images" files={files.images} change={(chosen) => changeFiles("images", chosen)} required />
        <FilePicker kind="videos" files={files.videos} change={(chosen) => changeFiles("videos", chosen)} />
        <FilePicker kind="assets" files={files.assets} change={(chosen) => changeFiles("assets", chosen)} />
      </section>
      <div className="upload-submit">
        {error && <p role="alert" className="field-error">{error}</p>}
        <button className="button primary" type="submit"><Upload size={16} /> Review submission</button>
      </div>
    </form>
  </>;
}
