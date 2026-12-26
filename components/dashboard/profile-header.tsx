import Link from "next/link";
import { ChevronRight, Gamepad2, Play } from "lucide-react";
import type { Dashboard } from "@/lib/dashboard";
import { ProfileAvatar, VerifiedDot, formatCount } from "./bits";
import { ProfileMenu } from "./profile-menu";

export function ProfileHeader({ data }: { data: Dashboard }) {
  return <section className="dash-hero" aria-labelledby="dash-name">
    <ProfileAvatar src={data.avatar} size={72} />
    <h1 id="dash-name" className="dash-name">{data.name}<VerifiedDot verified={data.verified} /></h1>
    <p className="dash-handle">@{data.username}</p>
    <p className="dash-workplace">{data.workplace.role} at <strong>{data.workplace.company}</strong> <ChevronRight size={14} aria-hidden="true" /></p>
    <p className="dash-follows">
      <span><strong>{formatCount(data.followers)}</strong> {data.followers === 1 ? "follower" : "followers"}</span>
      <span aria-hidden="true">{"\u00b7"}</span>
      <span><strong>{formatCount(data.following)}</strong> following</span>
    </p>
    <div className="dash-hero-actions">
      <Link href="/account" className="dash-pill">Edit profile</Link>
      <ProfileMenu username={data.username} />
    </div>
    <dl className="dash-stats">
      <div><dt>Visits</dt><dd><Play size={15} aria-hidden="true" />{formatCount(data.visits)}</dd></div>
      <div><dt>Games</dt><dd><Gamepad2 size={17} aria-hidden="true" />{data.roblox.games.length}</dd></div>
    </dl>
  </section>;
}
