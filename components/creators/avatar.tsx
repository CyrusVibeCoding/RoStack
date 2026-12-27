import Image from "next/image";
import { BadgeCheck, UserRound } from "lucide-react";
import type { Creator } from "@/lib/catalog-types";

export function Avatar({ creator, size = 26 }: { creator: Creator; size?: number }) {
  const avatar = creator.avatar;
  if (avatar && (avatar.startsWith("/avatars/") || avatar.startsWith("/api/avatar/") || avatar.startsWith("https://"))) {
    return <Image className="avatar" src={avatar} alt="" width={size} height={size} referrerPolicy="no-referrer" unoptimized />;
  }
  return <span className="avatar avatar-placeholder" style={{ width: size, height: size }} aria-hidden="true">
    <UserRound size={Math.max(12, size / 2)} />
  </span>;
}

export function Verified() {
  return <span className="verified-mark" title="Verified creator" aria-label="Verified creator" role="img"><BadgeCheck size={13} /></span>;
}
