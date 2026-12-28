import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ResourceDetail } from "@/components/resource/resource-detail";
import { accountContext, getComments, getResource, getRelatedResources } from "@/lib/catalog";

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const resource = await getResource((await params).slug);
  return resource?.listing_kind === "skill" ? { title: resource.title, description: resource.description } : {};
}

export default async function ResourcePage({ params }: Props) {
  const resource = await getResource((await params).slug);
  if (!resource || resource.listing_kind !== "skill") notFound();
  const { client } = await accountContext();
  const result = await client!.from("resources").select("skill_preview").eq("id",resource.id).eq("status","published").maybeSingle();
  if (result.error) throw new Error("Could not load skill content.");
  if (!result.data) notFound();
  const [related, comments] = await Promise.all([getRelatedResources(resource), getComments(resource.id)]);
  return <ResourceDetail preview={result.data.skill_preview} key={resource.id} resource={resource} creator={resource.creator} related={related} comments={comments} />;
}
