import "server-only";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { getRobloxProfile, type RobloxGame, type RobloxProfile } from "./roblox-profile";

export type DashboardPost = { id: string; body: string; age: string; game: RobloxGame | null };

export type Dashboard = {
  name: string;
  username: string;
  avatar: string | null;
  verified: boolean;
  biography: string | null;
  workplace: { role: string; company: string };
  followers: number;
  following: number;
  roblox: RobloxProfile;
  visits: number;
  firstGameYear: number | null;
  opportunities: RobloxGame[];
  posts: DashboardPost[];
};

// Not stored yet: replace with real columns/tables when they exist.
const placeholderWorkplace = { role: "Owner", company: "BlackBox Co." };
const placeholderPosts = [
  { id: "p1", daysAgo: 2, gameId: null, body: "Looking for someone to advertise my game \u201cthrow junk for cars\u201d hasent been released but looking for an investor" },
  { id: "p2", daysAgo: 3, gameId: "roll-for-chickens", body: "Selling my game i made, i never advertised and im trying to sell so i can fund a different game." },
];

export async function getDashboard(client: SupabaseClient, user: User): Promise<Dashboard> {
  const [profileResult, creatorResult] = await Promise.all([
    client.from("profiles").select("username,display_name,biography,roblox_username,avatar_url").eq("user_id", user.id).maybeSingle(),
    client.from("creators").select("verified,followers,following").eq("id", user.id).maybeSingle(),
  ]);
  const profile = profileResult.data;
  const creator = creatorResult.data;
  const username = profile?.username ?? user.email?.split("@")[0] ?? "member";
  const roblox = await getRobloxProfile(profile?.roblox_username ?? null);
  const gameById = new Map(roblox.games.map((game) => [game.id, game]));

  return {
    name: profile?.display_name || username,
    username,
    avatar: profile?.avatar_url ?? null,
    verified: creator?.verified ?? false,
    biography: profile?.biography?.trim() || null,
    workplace: placeholderWorkplace,
    followers: creator?.followers ?? 0,
    following: creator?.following ?? 0,
    roblox,
    visits: roblox.games.reduce((total, game) => total + game.visits, 0),
    firstGameYear: roblox.games.length ? Math.min(...roblox.games.map((game) => game.createdYear)) : null,
    opportunities: roblox.games.filter((game) => game.forSale),
    posts: placeholderPosts.map(({ id, body, daysAgo, gameId }) => ({ id, body, age: daysAgo + "d", game: gameId ? gameById.get(gameId) ?? null : null })),
  };
}
