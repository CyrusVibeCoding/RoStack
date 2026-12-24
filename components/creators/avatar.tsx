import Image from "next/image";
import { BadgeCheck } from "lucide-react";
import type { Creator } from "@/lib/mock-data";

export function Avatar({ creator, size = 26 }: { creator: Creator; size?: number }) {
  return <Image className="avatar" src={"/avatars/" + creator.id + ".webp"} alt="" width={size} height={size} />;
}

export function Verified() {
  return <span className="verified-mark" title="Verified creator" aria-label="Verified creator" role="img"><BadgeCheck size={13} /></span>;
}
