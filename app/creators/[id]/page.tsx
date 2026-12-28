import type { Metadata } from "next";
import { ProfilePage } from "@/components/creators/profile-page";
import { getCreator } from "@/lib/catalog";

type Props = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const id = (await params).id;
  const creator = (await getCreator(id))?.creator;
  return creator ? { title: creator.name, description: creator.bio } : {};
}

export default async function CreatorPage({ params }: Props) {
  const id = (await params).id;
  return <ProfilePage username={id} />;
}
