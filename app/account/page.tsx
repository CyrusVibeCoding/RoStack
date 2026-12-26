import Link from "next/link";
import { redirect } from "next/navigation";
import { accountContext } from "@/lib/catalog";
import { signOut } from "@/app/auth/actions";
import { saveProfile } from "./actions";
import { RobloxConnection } from "@/components/account/roblox-connection";
import { getLinkedRobloxAccount } from "@/lib/roblox-account";
import { robloxOAuthConfig } from "@/lib/roblox-oauth";

const messages: Record<string, string> = {
  saved: "Profile saved.",
  taken: "That username is already in use.",
  invalid: "Check your profile fields and try again.",
  "save-failed": "Your profile could not be saved.",
  "signout-failed": "Sign-out failed. Try again.",
  "roblox-linked": "Roblox account connected.",
  "roblox-unlinked": "Roblox account disconnected.",
  "roblox-cancelled": "Roblox connection was cancelled.",
  "roblox-taken": "That Roblox account is already linked to another RoStack account.",
  "roblox-failed": "Roblox connection failed. Try again.",
  "roblox-unavailable": "Roblox linking is not configured yet.",
};

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { client, user } = await accountContext();
  if (!client || !user) redirect("/auth/login");
  const [profileResult, permissions, uploads, robloxAccount] = await Promise.all([
    client.from("profiles").select("username,display_name,discipline,biography,roblox_username,avatar_url,onboarding_complete")
      .eq("user_id", user.id).maybeSingle(),
    client.rpc("rostack_is_admin"),
    client.from("resources").select("slug,title,status").eq("creator_id", user.id).neq("status", "draft").order("published_at", { ascending: false }),
    getLinkedRobloxAccount(),
  ]);
  const profile = profileResult.data;
  const status = (await searchParams).status;
  const message = status && Object.hasOwn(messages, status) ? messages[status] : null;
  return <section className="wrap page-shell max-w-xl">
    <div className="page-heading"><h1>{profile?.onboarding_complete ? "Your account" : "Set up your developer profile"}</h1></div>
    <section className="content-panel form-panel">
      <h2>Developer profile</h2><p>{user.email}</p>
      {message && <p role="status">{message}</p>}
      {profileResult.error ? <p role="alert">Your profile is currently unavailable.</p> :
        <form action={saveProfile} className="form-panel">
          {!profile && <label className="field">Username<input name="username" required minLength={3} maxLength={24} pattern="[a-z0-9_]{3,24}" /></label>}
          <label className="field">Display name<input name="display_name" required maxLength={64} defaultValue={profile?.display_name ?? ""} /></label>
          <label className="field">Discipline<input name="discipline" required maxLength={64} defaultValue={profile?.discipline ?? "Developer"} /></label>
          <label className="field">Bio<textarea name="biography" rows={4} maxLength={1000} defaultValue={profile?.biography ?? ""} /></label>
          <label className="field">Roblox username<input name="roblox_username" minLength={3} maxLength={20} pattern="[A-Za-z0-9_]{3,20}" defaultValue={profile?.roblox_username ?? ""} /></label>
          <label className="field">Avatar image URL<input name="avatar_url" type="url" maxLength={2048} defaultValue={profile?.avatar_url ?? ""} /></label>
          <button className="button primary" type="submit">{profile?.onboarding_complete ? "Save profile" : "Complete onboarding"}</button>
        </form>}
      {profile?.onboarding_complete && <Link className="text-link" href={"/creators/" + profile.username}>Public profile</Link>}
      <Link className="text-link" href="/explore?saved=1">Saved resources</Link>
      <Link className="text-link" href="/auth/update">Change password</Link>
      {permissions.data === true && <Link className="text-link" href="/account/moderation">Moderation queue</Link>}
      <form action={signOut}><button className="button">Sign out</button></form>
    </section>
    <RobloxConnection account={robloxAccount} configured={robloxOAuthConfig() !== null} />
    {!!uploads.data?.length && <section className="content-panel">
      <h2>Your resources</h2>
      <ul className="activity-list">{uploads.data.map((item) => <li key={item.slug}>
        <Link href={"/account/resources/" + item.slug}>{item.title}</Link><small>{item.status}</small>
      </li>)}</ul>
    </section>}
  </section>;
}
