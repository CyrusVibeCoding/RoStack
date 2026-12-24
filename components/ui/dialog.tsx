"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

export function Dialog({ title, open, close, children, className = "" }: {
  title: string; open: boolean; close: () => void; children: ReactNode; className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return <dialog
    ref={ref}
    aria-label={title}
    className={"dialog " + className}
    onClose={close}
    onClick={(event) => { if (event.target === event.currentTarget) close(); }}
  >
    <div className="dialog-content">
      <div className="dialog-heading"><h2>{title}</h2><button type="button" className="icon-button" aria-label="Close dialog" onClick={close}><X size={18} /></button></div>
      {open && children}
    </div>
  </dialog>;
}
