import type { Metadata } from "next";
import { ProfilePage } from "@/components/creators/profile-page";
import { getCreators } from "@/lib/catalog";

type Props = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const id = (await params).id;
  const creator = (await getCreators()).find((item) => item.id === id);
  return creator ? { title: creator.name, description: creator.bio } : {};
}

export default async function CreatorPage({ params }: Props) {
  const id = (await params).id;
  return <ProfilePage username={id} />;
}
