"use client";

import { useState } from "react";
import ReactMarkdown from "react-markdown";
import { Copy } from "lucide-react";
import type { SkillPreview } from "@/lib/catalog-types";

export function SkillContent({ preview }: { preview: SkillPreview }) {
  const [raw, setRaw] = useState(false);
  const [message, setMessage] = useState("");
  async function copy() {
    try { await navigator.clipboard.writeText(preview.markdown); setMessage("Content copied."); }
    catch { setRaw(true); setMessage("Select the raw content below to copy it."); }
  }

  return <section className="content-panel skill-content">
    <h2>Instructions preview</h2>
    <p className="skill-caution">Community-created instructions can change files or run commands when used by an agent. Review the content and package before installing.</p>
    <div className="skill-preview-toolbar"><div className="skill-actions">
      <button className="category-pill" aria-pressed={!raw} onClick={() => setRaw(false)}>Preview</button>
      <button className="category-pill" aria-pressed={raw} onClick={() => setRaw(true)}>Raw</button></div>
      <button className="button" onClick={copy}><Copy size={14} /> Copy content</button></div>
    <small>{preview.name}</small>
    <span role="status">{message}</span>
    {raw ? <pre className="skill-raw" tabIndex={0}>{preview.markdown}</pre> :
      <div className="skill-markdown"><ReactMarkdown skipHtml
        components={{
          img: ({ alt }) => <span>{alt || "Embedded image"}</span>,
          a: ({ href, children }) => href && /^https?:\/\//i.test(href)
            ? <a href={href} target="_blank" rel="noopener noreferrer nofollow ugc">{children}</a> : <span>{children}</span>,
        }}>{preview.markdown}</ReactMarkdown></div>}
    {(preview.paths.length > 1 || preview.name.includes("/")) && <details className="skill-tree"><summary>Package contents · {preview.paths.length} entries</summary>
      <pre tabIndex={0}>{preview.paths.join("\n")}</pre></details>}
  </section>;
}

