"use client";

import { useState } from "react";
import { FloatingInput } from "@/components/ui/floating-input";

const fields = {
  title: { label: "Title", required: true, minLength: 4, maxLength: 80 },
  description: { label: "Description", type: "textarea", rows: 5, required: true, minLength: 20, maxLength: 1600 },
  tags: { label: "Tags", maxLength: 140 },
  prompt: { label: "AI Recreation Prompt", type: "textarea", rows: 5, maxLength: 4000, placeholder: "Paste your original AI prompt here..." },
  credits: { label: "Credits", maxLength: 250 },
} as const;

export function ResourceField({ name, initial = "", hint }: {
  name: keyof typeof fields; initial?: string; hint?: string;
}) {
  const [value, setValue] = useState(initial);
  return <>
    {name === "prompt" && <p className="prompt-field-description">Share the prompt used to create this resource so others can recreate or customize it using AI.</p>}
    <FloatingInput {...fields[name]} name={name} value={value} onChange={setValue}
      hint={name === "prompt" ? "For best results, include reference images with your resource." : hint} />
  </>;
}
