import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ResourceDetail } from "@/components/resource/resource-detail";
import { byCreator, byResource, popular, resources } from "@/lib/mock-data";

type Props = { params: Promise<{ slug: string }> };
export const generateStaticParams = () => resources.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const resource = byResource((await params).slug);
  return resource ? { title: resource.title, description: resource.description } : {};
}

export default async function ResourcePage({ params }: Props) {
  const resource = byResource((await params).slug);
  if (!resource) notFound();
  const creator = byCreator(resource.creatorId);
  if (!creator) notFound();
  const related = popular.filter((item) => item.slug !== resource.slug);
  related.sort((a, b) => Number(b.category === resource.category) - Number(a.category === resource.category));
  return <ResourceDetail resource={resource} creator={creator} related={related.slice(0, 5)} />;
}
