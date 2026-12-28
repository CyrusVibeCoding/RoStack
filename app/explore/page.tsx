import type { Metadata } from "next";
import { legacyCategories } from "@/lib/categories";
import { Explorer } from "@/components/gallery/explorer";
import { getResources } from "@/lib/catalog";

export const metadata: Metadata = { title: "Explore resources" };

type Search = Record<string, string | string[] | undefined>;
const value = (entry: Search[string]) => Array.isArray(entry) ? entry[0] : entry;

export default async function ExplorePage({ searchParams }: { searchParams: Promise<Search> }) {
  const params = await searchParams;
  const category = value(params.category) ?? "all";
  return <Explorer promptOnly={category === "ai-prompts" || value(params.prompt) === "1"} resources={await getResources()} query={value(params.q)} category={legacyCategories[category] ?? category} sort={value(params.sort)} saved={value(params.saved) === "1"} />;
}
