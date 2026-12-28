import { notFound, redirect } from "next/navigation";
import { getCreator, getResources, accountContext } from "@/lib/catalog";
import { readPosts } from "@/app/post-actions";
import { CreatorProfile } from "./creator-profile";

export async function ProfilePage({ username }: { username?: string }) {
  const { client, user } = await accountContext();
  if (!client || !user) redirect("/auth/login");
  const profile = username === undefined ? await getCreator(user.id, "id") : await getCreator(username);
  if (!profile) {
    if (username === undefined) redirect("/account");
    notFound();
  }
  const { creator, details } = profile;
  const [items, skills, posts] = await Promise.all([getResources(creator.uuid), getResources(creator.uuid, "skill"), readPosts(creator.uuid)]);
  return <CreatorProfile key={creator.uuid} creator={creator} details={details} posts={posts}
    items={items} skills={skills} />;
}
