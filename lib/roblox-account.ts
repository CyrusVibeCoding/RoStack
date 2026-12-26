import "server-only";
import { cache } from "react";
import { accountContext } from "@/lib/catalog";

export type LinkedRobloxAccount = {
  robloxUserId: number;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  profileUrl: string;
  robloxCreatedAt: string | null;
  linkedAt: string;
};

// Returns the signed-in user's verified Roblox account, or null when none is linked.
export const getLinkedRobloxAccount = cache(async (): Promise<LinkedRobloxAccount | null> => {
  const { client, user } = await accountContext();
  if (!client || !user) return null;
  const { data, error } = await client.from("roblox_accounts")
    .select("roblox_user_id,username,display_name,avatar_url,roblox_created_at,linked_at")
    .eq("user_id", user.id).maybeSingle();
  if (error) {
    console.error("Linked Roblox account unavailable:", error.message);
    return null;
  }
  if (!data) return null;
  return {
    robloxUserId: Number(data.roblox_user_id),
    username: data.username,
    displayName: data.display_name,
    avatarUrl: data.avatar_url,
    profileUrl: `https://www.roblox.com/users/${data.roblox_user_id}/profile`,
    robloxCreatedAt: data.roblox_created_at,
    linkedAt: data.linked_at,
  };
});
