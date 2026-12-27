import { notFound, redirect } from "next/navigation";
import { getCreators, getResources, accountContext } from "@/lib/catalog";
import { readPosts } from "@/app/post-actions";
import { CreatorProfile } from "./creator-profile";

export async function ProfilePage({ username }: { username?: string }) {
  const { client, user } = await accountContext();
  if (!client || !user) redirect("/auth/login");
  const creator = (await getCreators()).find(c => username === undefined ? c.uuid === user.id : c.id === username);
  if (!creator) {
    if (username === undefined) redirect("/account");
    notFound();
  }
  const [resources, details, posts] = await Promise.all([
    getResources(),
    client.from("creators").select("member_since,specialties,social_links").eq("id", creator.uuid).single(),
    readPosts(creator.uuid),
  ]);
  return <CreatorProfile key={creator.uuid} creator={creator} details={details.data} posts={posts}
    items={resources.filter(item => item.creator.uuid === creator.uuid)} />;
}
