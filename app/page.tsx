import { Explorer } from "@/components/gallery/explorer";
import { HomeSections } from "@/components/gallery/sections";
import { getCreators, getResources } from "@/lib/catalog";

export default async function HomePage() {
  const [resources, creators] = await Promise.all([getResources(), getCreators()]);
  return <><Explorer home resources={resources} /><HomeSections resources={resources} creators={creators} /></>;
}
