"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Ellipsis } from "lucide-react";

export function ProfileMenu({ username, owner }: { username: string; owner: boolean }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState("");
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent | KeyboardEvent) => {
      if (event instanceof KeyboardEvent ? event.key === "Escape" : !root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", close); };
  }, [open]);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.origin + "/creators/" + username);
      setCopied("Copied");
    } catch { setCopied("Copy failed"); }
    setTimeout(() => { setCopied(""); setOpen(false); }, 900);
  }

  return <div className="dash-menu" ref={root}>
    <button type="button" className="dash-round" aria-label="More profile options" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}><Ellipsis size={18} /></button>
    {open && <div className="dash-menu-list" role="menu">
      <Link role="menuitem" href={"/creators/" + username} onClick={() => setOpen(false)}>View public profile</Link>
      <button role="menuitem" type="button" onClick={copyLink}>{copied || "Copy profile link"}</button>
      {owner && <Link role="menuitem" href="/account" onClick={() => setOpen(false)}>Account settings</Link>}
    </div>}
  </div>;
}
