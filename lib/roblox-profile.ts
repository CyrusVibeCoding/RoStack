import "server-only";

export type RobloxGame = {
  id: string;
  name: string;
  iconUrl: string | null;
  visits: number;
  playing: number;
  createdYear: number;
  forSale: boolean;
};

export type RobloxProfile = {
  /** False while the values below are placeholders rather than data from a linked Roblox account. */
  connected: boolean;
  username: string | null;
  joinedYear: number;
  followers: number;
  games: RobloxGame[];
};

// Placeholder until Roblox account connection ships. Replace the body with real
// lookups (users, followers and games APIs) and keep the returned shape.
export async function getRobloxProfile(username: string | null): Promise<RobloxProfile> {
  return {
    connected: false,
    username,
    joinedYear: 2020,
    followers: 20,
    games: [{ id: "roll-for-chickens", name: "Roll for Chickens", iconUrl: null, visits: 109, playing: 0, createdYear: 2026, forSale: true }],
  };
}
