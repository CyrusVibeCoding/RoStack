import { Explorer } from "@/components/gallery/explorer";
import { HomeSections } from "@/components/gallery/sections";
import { getTopGameIcons } from "@/lib/roblox";
import { getResources } from "@/lib/catalog";

export default async function HomePage() {
  const [resources, icons] = await Promise.all([getResources(), getTopGameIcons()]);
  return <><Explorer home icons={icons} resources={resources} /><HomeSections resources={resources} /></>;
}
