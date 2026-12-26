import { Explorer } from "@/components/gallery/explorer";
import { HomeSections } from "@/components/gallery/sections";
import { getTopGameIcons } from "@/lib/roblox";
import { getCreators, getResources } from "@/lib/catalog";

export default async function HomePage() {
  const [resources, creators, icons] = await Promise.all([getResources(), getCreators(), getTopGameIcons()]);
  return <><Explorer home icons={icons} resources={resources} /><HomeSections resources={resources} creators={creators} /></>;
}
