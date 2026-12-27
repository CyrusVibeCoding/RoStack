import Link from "next/link";
import { redirect } from "next/navigation";
import { accountContext } from "@/lib/catalog";
import { signOut } from "@/app/auth/actions";
import { AvatarInput, SaveProfile } from "@/components/creators/save-profile";
import { saveProfile } from "./actions";

const messages: Record<string, string> = {
  image: "Choose a still PNG, JPEG or WebP up to 4 MB and 16 megapixels.",
  upload: "Avatar upload failed. Try again.",
  links: "Use up to five supported HTTPS profile links, one per line, without query parameters.",
  saved: "Profile saved.",
  taken: "That username is already in use.",
  invalid: "Check your profile fields and try again.",
  "save-failed": "Your profile could not be saved.",
  "signout-failed": "Sign-out failed. Try again.",
};

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { client, user } = await accountContext();
  if (!client || !user) redirect("/auth/login");
  const [profileResult, permissions, uploads] = await Promise.all([
    client.from("profiles").select("username,display_name,discipline,biography,roblox_username,avatar_url,avatar_key,specialties,social_links,onboarding_complete")
      .eq("user_id", user.id).maybeSingle(),
    client.rpc("rostack_is_admin"),
    client.from("resources").select("slug,title,status").eq("creator_id", user.id).neq("status", "draft").order("published_at", { ascending: false }),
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
        <form action={saveProfile} className="form-panel account-editor">
          <label className="field">Username<input name="username" defaultValue={profile?.username} required minLength={3} maxLength={24} pattern="[a-z0-9_]{3,24}" title="3–24 lowercase letters, numbers or underscores" /></label>
          <label className="field">Display name<input name="display_name" required maxLength={64} defaultValue={profile?.display_name ?? ""} /></label>
          <label className="field">Creator category<input name="discipline" required maxLength={64} defaultValue={profile?.discipline ?? "Developer"} /></label>
          <label className="field">Specialties<input name="specialties" maxLength={160} placeholder="Separate skills with commas" defaultValue={profile?.specialties} /></label>
          <label className="field">Social links<textarea name="social_links" rows={3} maxLength={2510} defaultValue={profile?.social_links?.join("\n")} />
            <span>Up to five HTTPS profile URLs, one per line. GitHub, YouTube, X, TikTok, Instagram, Discord invites, ArtStation, Behance, Twitch or LinkedIn.</span>
          </label>
          <label className="field">Bio<textarea name="biography" rows={4} maxLength={1000} defaultValue={profile?.biography ?? ""} /></label>
          <label className="field">Roblox username<input name="roblox_username" minLength={3} maxLength={20} pattern="[A-Za-z0-9_]{3,20}" defaultValue={profile?.roblox_username ?? ""} /></label>
          <AvatarInput />
          {(profile?.avatar_key || profile?.avatar_url) && <label><input type="checkbox" name="remove_avatar" /> Remove current avatar</label>}
          <label className="field">Or use an HTTPS avatar URL<input name="avatar_url" type="url" maxLength={2048} defaultValue={profile?.avatar_url ?? ""} /></label>
          <SaveProfile complete={Boolean(profile?.onboarding_complete)} />
        </form>}
      {profile?.onboarding_complete && <Link className="text-link" href={"/creators/" + profile.username}>Public profile</Link>}
      <Link className="text-link" href="/explore?saved=1">Saved resources</Link>
      <Link className="text-link" href="/auth/update">Change password</Link>
      {permissions.data === true && <Link className="text-link" href="/account/moderation">Moderation queue</Link>}
      <form action={signOut}><button className="button">Sign out</button></form>
    </section>
    {!!uploads.data?.length && <section className="content-panel">
      <h2>Your resources</h2>
      <ul className="activity-list">{uploads.data.map((item) => <li key={item.slug}>
        <Link href={"/account/resources/" + item.slug}>{item.title}</Link><small>{item.status}</small>
      </li>)}</ul>
    </section>}
  </section>;
}
