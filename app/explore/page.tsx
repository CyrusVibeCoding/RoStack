import type { Metadata } from "next";
import { Explorer } from "@/components/gallery/explorer";
import { getResources } from "@/lib/catalog";

export const metadata: Metadata = { title: "Explore resources" };

type Search = Record<string, string | string[] | undefined>;
const value = (entry: Search[string]) => Array.isArray(entry) ? entry[0] : entry;

export default async function ExplorePage({ searchParams }: { searchParams: Promise<Search> }) {
  const params = await searchParams;
  return <Explorer resources={await getResources()} query={value(params.q)} category={value(params.category)} sort={value(params.sort)} saved={value(params.saved) === "1"} />;
}
