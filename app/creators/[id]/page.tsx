import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CreatorProfile } from "@/components/creators/creator-profile";
import { getCreators, getResources } from "@/lib/catalog";

type Props = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const id = (await params).id;
  const creator = (await getCreators()).find((item) => item.id === id);
  return creator ? { title: creator.name, description: creator.bio } : {};
}

export default async function CreatorPage({ params }: Props) {
  const id = (await params).id;
  const [creators, resources] = await Promise.all([getCreators(), getResources()]);
  const creator = creators.find((item) => item.id === id);
  if (!creator) notFound();
  return <CreatorProfile creator={creator} items={resources.filter((item) => item.creator.uuid === creator.uuid)} />;
}
