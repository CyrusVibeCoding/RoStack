import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ResourceDetail } from "@/components/resource/resource-detail";
import { getComments, getResource, getRelatedResources } from "@/lib/catalog";

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const resource = await getResource((await params).slug);
  return resource ? { title: resource.title, description: resource.description } : {};
}

export default async function ResourcePage({ params }: Props) {
  const resource = await getResource((await params).slug);
  if (!resource) notFound();
  const [related, comments] = await Promise.all([getRelatedResources(resource), getComments(resource.id)]);
  return <ResourceDetail key={resource.id} resource={resource} creator={resource.creator} related={related} comments={comments} />;
}
