"use client";

import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { CircleAlert, Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
import { validEmail } from "@/lib/supabase/validation";
import "./floating-input.css";

// Adapted from the supplied Originkit Label Input.
type Props = {
  name: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: "text" | "email" | "password" | "url" | "textarea";
  icon?: ReactNode;
  action?: ReactNode;
  required?: boolean;
  disabled?: boolean;
  minLength?: number;
  maxLength?: number;
  pattern?: string;
  autoComplete?: string;
  autoFocus?: boolean;
  error?: string;
  hint?: string;
  placeholder?: string;
  id?: string;
  rows?: number;
};

export function FloatingInput({ label, type = "text", icon, action, error, hint, onChange, value,
  id, pattern, rows = 3, ...props }: Props) {
  const uid = useId();
  const field = id ?? uid;
  const mask = uid + "-notch";
  const [checked, setChecked] = useState(false);
  const [visible, setVisible] = useState(false);
  const [focused, setFocused] = useState(false);
  const caption = useRef<HTMLLabelElement>(null);
  const gap = useRef<SVGRectElement>(null);
  const password = type === "password";
  const email = type === "email";
  const lifted = focused || !!value;
  const message = error || (email && checked && (value || props.required) && !validEmail(value) ? "Enter a valid email address." : "");
  const leading = icon ?? (email ? <Mail /> : password ? <LockKeyhole /> : null);

  useLayoutEffect(() => {
    const node = caption.current!;
    const measure = () => gap.current?.setAttribute("width", String(node.offsetWidth * .8 + 12));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [label]);

  const common = {
    ...props, id: field, value, className: "float-control",
    "aria-invalid": !!message, "aria-describedby": message || hint ? uid + "-help" : undefined,
    onFocus: () => setFocused(true),
    onInvalid: () => setChecked(true),
    onBlur: () => { setFocused(false); setChecked(true); },
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const next = e.target.value;
      if (email && (!next || validEmail(next))) setChecked(false);
      onChange(next);
    },
  };
  return <div className="float-wrap" data-error={!!message}>
    <div className="float-field" data-up={lifted} data-focus={focused} data-icon={!!leading} data-action={password || !!action}>
      <svg className="float-border" aria-hidden="true" width="100%" height="100%">
        <defs><mask id={mask} maskUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%">
          <rect width="100%" height="100%" fill="white" />
          <rect className="float-gap" ref={gap} x="11" width="0" height="5" fill="black" />
        </mask></defs>
        <rect x=".75" y=".75" rx="11" fill="none" stroke="currentColor" strokeWidth="1.5" mask={"url(#" + mask + ")"} />
      </svg>
      {leading && <span className="float-leading">{leading}</span>}
      <label htmlFor={field} ref={caption}>
        <span className="sr-only">{label}</span>
        {Array.from(label, (ch,i) => <span aria-hidden="true" key={i} style={{ animationDelay: i * 22 + "ms" }}>{ch}</span>)}
      </label>
      {type === "textarea" ? <textarea {...common} rows={rows} /> :
        <input {...common} type={password && visible ? "text" : type}
          pattern={pattern ?? (email ? String.raw`[^\s@]+@[^\s@]+\.[^\s@]+` : undefined)}
          autoComplete={props.autoComplete ?? (email ? "email" : "off")} />}
      {password ? <button className="float-action" type="button" disabled={props.disabled}
        aria-label={visible ? "Hide password" : "Show password"} aria-pressed={visible}
        onMouseDown={event => event.preventDefault()} onClick={() => setVisible(!visible)}>
        {visible ? <EyeOff /> : <Eye />}
      </button> : action}
    </div>
    {(message || hint) && <small id={uid + "-help"} role={message ? "alert" : undefined}>
      {message && <CircleAlert size={14} />}{message || hint}
    </small>}
  </div>;
}

// Keep form-owned values local when the parent submits native FormData.
export function FormField({ initial = "", ...props }: Omit<Props, "value" | "onChange"> & { initial?: string }) {
  const [value, setValue] = useState(initial);
  return <FloatingInput {...props} value={value} onChange={setValue} />;
}
