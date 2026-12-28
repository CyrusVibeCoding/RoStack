import { SkillLibrary } from "@/components/skills/skill-library";
import { getResources } from "@/lib/catalog";

export const metadata = { title: "Skills" };

export default async function SkillsPage({ searchParams }: { searchParams: Promise<{ q?: string; category?: string; saved?: string }> }) {
  const params = await searchParams;
  return <SkillLibrary key={JSON.stringify(params)} items={await getResources(undefined, "skill")} category={String(params.category ?? "all")}
    query={String(params.q ?? "")} bookmarked={params.saved === "1"} />;
}

