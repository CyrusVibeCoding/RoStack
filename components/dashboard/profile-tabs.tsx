"use client";

import { useState, type KeyboardEvent } from "react";
import { ChevronRight, Ellipsis, Heart, MessageCircle, Share } from "lucide-react";
import type { Dashboard, DashboardPost } from "@/lib/dashboard";
import type { RobloxGame } from "@/lib/roblox-profile";
import { GameIcon, ProfileAvatar, VerifiedDot, formatCount } from "./bits";

const tabs = ["Overview", "Games", "Badges", "Posts"] as const;
type Tab = (typeof tabs)[number];

export function ProfileTabs({ data }: { data: Dashboard }) {
  const [active, setActive] = useState<Tab>("Posts");

  function moveFocus(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    const next = tabs[(tabs.indexOf(active) + (event.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
    setActive(next);
    document.getElementById("dash-tab-" + next)?.focus();
  }

  return <section className="dash-tabs-section">
    <div className="dash-tabs" role="tablist" aria-label="Profile sections">
      {tabs.map((tab) => <button key={tab} id={"dash-tab-" + tab} type="button" role="tab" aria-selected={active === tab} aria-controls="dash-tab-panel"
        tabIndex={active === tab ? 0 : -1} onClick={() => setActive(tab)} onKeyDown={moveFocus}>{tab}</button>)}
    </div>
    <div id="dash-tab-panel" role="tabpanel" aria-labelledby={"dash-tab-" + active}>
      {active === "Posts" && <PostList data={data} />}
      {active === "Games" && <GameList games={data.roblox.games} />}
      {active === "Overview" && <div className="dash-overview">
        <p>{data.biography ?? "No bio yet. Add one from Edit profile."}</p>
        <GameList games={data.roblox.games} />
      </div>}
      {active === "Badges" && <p className="dash-empty">No badges earned yet.</p>}
    </div>
  </section>;
}

function GameList({ games }: { games: RobloxGame[] }) {
  if (!games.length) return <p className="dash-empty">No games yet.</p>;
  return <ul className="dash-game-list">{games.map((game) => <li key={game.id}><GameCard game={game} /></li>)}</ul>;
}

function GameCard({ game }: { game: RobloxGame }) {
  return <div className="dash-embed">
    <GameIcon game={game} />
    <span className="dash-embed-text"><strong>{game.name}</strong><small>{game.playing > 0 ? formatCount(game.playing) + " playing" : "Playing now"}</small></span>
    <span className="dash-embed-count" aria-label={game.playing + " playing now"}>{formatCount(game.playing)}</span>
    <ChevronRight size={18} aria-hidden="true" />
  </div>;
}

function PostList({ data }: { data: Dashboard }) {
  if (!data.posts.length) return <p className="dash-empty">No posts yet.</p>;
  return <ul className="dash-posts">{data.posts.map((post) => <li key={post.id}><Post data={data} post={post} /></li>)}</ul>;
}

function Post({ data, post }: { data: Dashboard; post: DashboardPost }) {
  const [liked, setLiked] = useState(false);
  return <article className="dash-post">
    <ProfileAvatar src={data.avatar} size={36} />
    <div className="dash-post-main">
      <header className="dash-post-meta">
        <strong>{data.name}</strong><VerifiedDot verified={data.verified} />
        <span>@{data.username} {"\u00b7"} {post.age}</span>
        <button type="button" className="dash-icon" aria-label="Post options"><Ellipsis size={18} /></button>
      </header>
      <p className="dash-post-body">{post.body}</p>
      {post.game && <GameCard game={post.game} />}
      <div className="dash-post-actions">
        <button type="button" className="dash-icon" aria-label="Like" aria-pressed={liked} onClick={() => setLiked(!liked)}><Heart size={18} fill={liked ? "currentColor" : "none"} /></button>
        <button type="button" className="dash-icon" aria-label="Comment"><MessageCircle size={18} /></button>
        <button type="button" className="dash-icon" aria-label="Share"><Share size={18} /></button>
      </div>
    </div>
  </article>;
}
