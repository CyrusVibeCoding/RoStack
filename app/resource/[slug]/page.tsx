import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ResourceDetail } from "@/components/resource/resource-detail";
import { getComments, getResource, getResources } from "@/lib/catalog";

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const resource = await getResource((await params).slug);
  return resource ? { title: resource.title, description: resource.description } : {};
}

export default async function ResourcePage({ params }: Props) {
  const resource = await getResource((await params).slug);
  if (!resource) notFound();
  const [resources, comments] = await Promise.all([getResources(), getComments(resource.id)]);
  const related = resources.filter((item) => item.id !== resource.id).sort((a, b) =>
    Number(b.category === resource.category) - Number(a.category === resource.category) || b.likes - a.likes
  );
  return <ResourceDetail key={resource.id} resource={resource} creator={resource.creator} related={related.slice(0, 5)} comments={comments} />;
}
