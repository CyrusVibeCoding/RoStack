import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CreatorProfile } from "@/components/creators/creator-profile";
import { byCreator, creatorResources, creators } from "@/lib/mock-data";

type Props = { params: Promise<{ id: string }> };
export const generateStaticParams = () => creators.map(({ id }) => ({ id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const creator = byCreator((await params).id);
  return creator ? { title: creator.name, description: creator.bio } : {};
}

export default async function CreatorPage({ params }: Props) {
  const creator = byCreator((await params).id);
  if (!creator) notFound();
  return <CreatorProfile creator={creator} items={creatorResources(creator.id)} />;
}
