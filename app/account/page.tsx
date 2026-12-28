import Link from "next/link";
import { redirect } from "next/navigation";
import { accountContext } from "@/lib/catalog";
import { signOut } from "@/app/auth/actions";
import { ProfileSettings } from "@/components/creators/profile-settings";

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { client, user } = await accountContext();
  if (!client || !user) redirect("/auth/login");
  const [profile, permissions, uploads, creator, published] = await Promise.all([
    client.from("profiles").select("username,display_name,discipline,biography,roblox_username,avatar_url,avatar_key,specialties,social_links,onboarding_complete")
      .eq("user_id", user.id).maybeSingle(),
    client.rpc("rostack_is_admin"),
    client.from("resources").select("slug,title,status").eq("creator_id", user.id).neq("status", "draft").order("published_at", { ascending: false }),
    client.from("creators").select("verified,followers,following").eq("id",user.id).maybeSingle(),
    client.from("resources").select("id",{ count: "exact", head: true }).eq("creator_id",user.id).eq("listing_kind","resource").eq("status","published"),
  ]);
  const failed = (await searchParams).status === "signout-failed";
  return <ProfileSettings key={user.id} userId={user.id} profile={profile.data} unavailable={!!profile.error}
    creator={creator.data} count={published.count} accountOpen={failed}>
    <section className="settings-card settings-private">
      <h2>Signed in as</h2><p>{user.email}</p>
      <Link href="/explore?saved=1">Saved resources</Link>
      <Link href="/skills?saved=1">Saved skills</Link>
      {permissions.data === true && <Link href="/account/moderation">Moderation queue</Link>}
      {failed && <p role="alert">Sign-out failed. Try again.</p>}
      <form action={signOut}><button className="button">Sign out</button></form>
    </section>
    {!!uploads.data?.length && <section className="settings-card">
      <h2>Your listings</h2>
      <ul className="activity-list">{uploads.data.map(item => <li key={item.slug}>
        <Link href={"/account/resources/" + item.slug}>{item.title}</Link><small>{item.status}</small>
      </li>)}</ul>
    </section>}
    {uploads.error && <p role="alert">Could not load your resources.</p>}
  </ProfileSettings>;
}
