"use client";

import { useState } from "react";
import { FloatingInput } from "@/components/ui/floating-input";

const fields = {
  title: { label: "Title", required: true, minLength: 4, maxLength: 80 },
  description: { label: "Description", type: "textarea", rows: 5, required: true, minLength: 20, maxLength: 1600 },
  tags: { label: "Tags", maxLength: 140 },
  prompt: { label: "AI prompt", type: "textarea", rows: 5, maxLength: 4000 },
  credits: { label: "Credits", maxLength: 250 },
} as const;

export function ResourceField({ name, initial = "", hint }: {
  name: keyof typeof fields; initial?: string; hint?: string;
}) {
  const [value, setValue] = useState(initial);
  return <FloatingInput {...fields[name]} name={name} value={value} onChange={setValue} hint={hint} />;
}
