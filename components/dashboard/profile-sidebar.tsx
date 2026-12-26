import Link from "next/link";
import { ChevronRight, Play, UsersRound } from "lucide-react";
import type { Dashboard } from "@/lib/dashboard";
import { GameIcon, formatCount } from "./bits";

export function ProfileSidebar({ data }: { data: Dashboard }) {
  const { roblox } = data;
  return <aside className="dash-aside" aria-label="Profile details">
    <section className="dash-card" aria-labelledby="dash-opportunities">
      <h2 id="dash-opportunities" className="dash-card-title">Opportunities <span>{data.opportunities.length}</span><ChevronRight size={16} aria-hidden="true" /></h2>
      {data.opportunities.length ? <ul className="dash-opportunities">{data.opportunities.map((game) => <li key={game.id}>
        <GameIcon game={game} size={36} />
        <span className="dash-embed-text"><strong>{game.name}</strong>
          <small>For sale <UsersRound size={12} aria-label="Playing" /> {formatCount(game.playing)} <Play size={11} aria-label="Visits" /> {formatCount(game.visits)}</small>
        </span>
        <ChevronRight size={18} aria-hidden="true" />
      </li>)}</ul> : <p className="dash-empty">No games for sale.</p>}
    </section>
    <section className="dash-card" aria-labelledby="dash-about">
      <h2 id="dash-about" className="dash-card-title">About</h2>
      <p className="dash-bio">{data.biography ?? "No bio yet."}</p>
      <dl className="dash-facts">
        <div><dt>On Roblox since</dt><dd>{roblox.joinedYear}</dd></div>
        <div><dt>First game</dt><dd>{data.firstGameYear ?? "\u2014"}</dd></div>
        <div><dt>Roblox followers</dt><dd>{formatCount(roblox.followers)}</dd></div>
      </dl>
      {roblox.username
        ? <span className="dash-chip"><RobloxMark />{roblox.username}</span>
        : <Link className="dash-chip" href="/account"><RobloxMark />Add Roblox username</Link>}
    </section>
  </aside>;
}

function RobloxMark() {
  return <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M5.16 0 0 18.84 18.84 24 24 5.16Zm8.6 15.1-5.02-1.35 1.35-5.02 5.02 1.35Z" /></svg>;
}
