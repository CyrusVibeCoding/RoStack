import "server-only";

const DAY = 86400;

async function getJson(url: string) {
  const response = await fetch(url, { next: { revalidate: DAY }, signal: AbortSignal.timeout(4000) });
  if (!response.ok) throw new Error("Roblox responded " + response.status);
  return response.json();
}

// Icons of the games with the most players, refreshed daily. An empty list hides the wall.
export async function getTopGameIcons(limit = 30): Promise<string[]> {
  try {
    const chart = await getJson("https://apis.roblox.com/explore-api/v1/get-sort-content?sessionId=rostack&sortId=top-playing-now");
    const games: { universeId: number; isSponsored?: boolean }[] = chart.games ?? [];
    const ids = [...new Set(games.filter((game) => !game.isSponsored).map((game) => game.universeId))].slice(0, limit);
    if (!ids.length) return [];
    const icons = await getJson("https://thumbnails.roblox.com/v1/games/icons?size=256x256&format=Webp&universeIds=" + ids.join(","));
    return (icons.data ?? [])
      .filter((icon: { state: string; imageUrl?: string }) => icon.state === "Completed" && icon.imageUrl)
      .map((icon: { imageUrl: string }) => icon.imageUrl);
  } catch (error) {
    console.error("Game icon wall unavailable:", error);
    return [];
  }
}
