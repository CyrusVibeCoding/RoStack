import Image from "next/image";
import { BadgeCheck, Gamepad2, UserRound } from "lucide-react";
import type { RobloxGame } from "@/lib/roblox-profile";

export function ProfileAvatar({ src, size }: { src: string | null; size: number }) {
  if (src?.startsWith("https://")) return <Image className="dash-avatar" src={src} alt="" width={size} height={size} referrerPolicy="no-referrer" unoptimized />;
  return <span className="dash-avatar" style={{ width: size, height: size }} aria-hidden="true"><UserRound size={Math.round(size / 2.2)} /></span>;
}

export function GameIcon({ game, size = 38 }: { game: RobloxGame; size?: number }) {
  if (game.iconUrl) return <Image className="dash-game-icon" src={game.iconUrl} alt="" width={size} height={size} unoptimized />;
  return <span className="dash-game-icon" style={{ width: size, height: size }} aria-hidden="true"><Gamepad2 size={Math.round(size / 2)} /></span>;
}

export function VerifiedDot({ verified }: { verified: boolean }) {
  if (!verified) return null;
  return <span className="dash-verified" role="img" aria-label="Verified creator" title="Verified creator"><BadgeCheck size={14} /></span>;
}

export const formatCount = (value: number) => new Intl.NumberFormat("en", { notation: "compact" }).format(value);
