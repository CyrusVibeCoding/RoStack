"use client";
import { useFormStatus } from "react-dom";

export function SaveProfile({ complete }: { complete: boolean }) {
  const { pending } = useFormStatus();
  return <button className="button primary" disabled={pending}>
    {pending ? "Saving…" : complete ? "Save profile" : "Complete onboarding"}
  </button>;
}

export function AvatarInput() {
  return <label className="field">Upload avatar
    <input type="file" name="avatar" accept="image/jpeg,image/png,image/webp" onChange={({ currentTarget }) => {
      const oversized = (currentTarget.files?.[0]?.size ?? 0) > 4194304;
      currentTarget.setCustomValidity(oversized ? "Choose an image up to 4 MB." : "");
      if (oversized) currentTarget.reportValidity();
    }} />
    <span>Up to 4 MB. A new upload replaces your current image.</span>
  </label>;
}
