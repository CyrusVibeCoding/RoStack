"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { AtSign, Bell, Box, Camera, ChevronDown, Globe, Layers3, LockKeyhole, Plus, ShieldCheck, UserCheck, UserRound, Users, X } from "lucide-react";
import { saveProfile, saveRobloxUsername } from "@/app/account/actions";
import { categories } from "@/lib/categories";
import { platforms, socialLink, validAvatarUrl } from "@/lib/profile";
import { usernamePattern } from "@/lib/supabase/validation";
import { FloatingInput } from "@/components/ui/floating-input";
import { Verified } from "./avatar";
import { SocialIcon } from "./social-icon";
import "./profile-settings.css";

type Profile = {
  username: string; display_name: string | null; biography: string | null; discipline: string;
  specialties: string; social_links: string[]; avatar_key: string | null; avatar_url: string | null;
  roblox_username: string | null; onboarding_complete: boolean;
};
type Props = {
  userId: string; profile: Profile | null; unavailable: boolean; accountOpen: boolean; children: ReactNode;
  creator: { verified: boolean; followers: number; following: number } | null; count: number | null;
};
const messages: Record<string,string> = {
  session: "Your session expired. Sign in again in a new tab, then retry.",
  taken: "That username is already in use. Choose another.",
  image: "Choose a still PNG, JPEG or WebP up to 4 MB and 16 megapixels.",
  upload: "The photo could not be uploaded. Try again.",
  links: "Check your social links. Use up to five HTTPS profile URLs.",
  invalid: "Check the profile fields and try again.",
  "save-failed": "Could not save your profile. Your changes are still here.",
};
const disciplines = ["Developer", ...categories.filter(c => c.id !== "all").map(c => c.label)];
function tags(text: string) {
  const found = new Set<string>();
  return text.split(",").map(s => s.trim()).filter(tag => {
    const key = tag.toLowerCase();
    if (!key || found.has(key)) return false;
    found.add(key);
    return true;
  });
}
function linksFor(urls: string[]) {
  return urls.map((url, id) => ({ id, platform: socialLink(url)?.label ?? "Website", url }));
}
function initial(profile: Profile | null) {
  return {
    username: profile?.username ?? "", display_name: profile?.display_name ?? "", biography: profile?.biography ?? "",
    discipline: profile?.discipline ?? "Developer", specialties: tags(profile?.specialties ?? ""),
    links: linksFor(profile?.social_links ?? []), avatar_url: profile?.avatar_url ?? "", avatar_key: profile?.avatar_key ?? null,
  };
}
function Photo({ src }: { src: string }) {
  const [failed, setFailed] = useState("");
  return <span className="settings-avatar">{src && failed !== src ?
    <img src={src} alt="" referrerPolicy="no-referrer" onError={() => setFailed(src)} /> : <UserRound />}</span>;
}
function AccountIdentity({ username }: { username: string }) {
  const [name,setName] = useState(username);
  const [status, action, pending] = useActionState(saveRobloxUsername, "");
  return <form action={action} className="settings-card settings-private">
    <h2>Roblox username</h2>
    <FloatingInput name="roblox_username" label="Roblox username" value={name} onChange={setName}
      pattern="[A-Za-z0-9_]{3,20}" maxLength={20} hint="Optional. This does not verify your Roblox account." />
    <button className="button" disabled={pending}>{pending ? "Saving…" : "Save account"}</button>
    {status && <p role="status">{status}</p>}
  </form>;
}

export function ProfileSettings({ userId, profile, unavailable, accountOpen, creator, count, children }: Props) {
  const [section, setSection] = useState(accountOpen ? "Account" : "Profile");
  const [saved, setSaved] = useState(() => initial(profile));
  const [draft, setDraft] = useState(saved);
  const [chip, setChip] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [blob, setBlob] = useState("");
  const [showUrl, setShowUrl] = useState(!!saved.avatar_url);
  const [notice, setNotice] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [pending, start] = useTransition();
  const chooser = useRef<HTMLInputElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const nextId = useRef(5);
  const [complete, setComplete] = useState(!!profile?.onboarding_complete);
  const avatar = file ? blob : draft.avatar_key ? "/api/avatar/" + userId + "/" + draft.avatar_key :
    validAvatarUrl(draft.avatar_url) ? draft.avatar_url : "";
  const skills = tags([...draft.specialties, chip].join(","));
  const dirty = !!file || !!chip || JSON.stringify(draft) !== JSON.stringify(saved);
  const errorName = !draft.display_name.trim() && submitted ? "Enter your display name." : "";
  const errorUser = notice === "taken" ? messages.taken : (draft.username || submitted) && !usernamePattern.test(draft.username)
    ? "Use 3–24 lowercase letters, numbers or underscores." : "";
  const serializedSkills = skills.join(", ").length > 160 ? skills.join(",") : skills.join(", ");
  const errorTags = serializedSkills.length > 160 ? "Keep specialties within 160 characters, including commas." : "";
  const errorUrl = draft.avatar_url && !validAvatarUrl(draft.avatar_url) ? "Enter an HTTPS image URL without credentials." : "";
  const errors = draft.links.map(({url,platform},i) => {
    if (!url && !submitted) return "";
    const parsed = socialLink(url.trim());
    if (!parsed || parsed.label !== platform) return "Enter a valid HTTPS " + (platform === "Website" ? "website address." : platform + " profile link without query parameters.");
    return draft.links.slice(0,i).some(link => socialLink(link.url.trim())?.href === parsed.href) ? "This link is already listed." : "";
  });

  useEffect(() => {
    if (!file) { setBlob(""); return; }
    const url = URL.createObjectURL(file);
    setBlob(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = true; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function change(update: Partial<typeof draft>) {
    setDraft(current => ({ ...current, ...update }));
    setNotice("");
  }
  function commitChip() {
    if (!chip || errorTags) return;
    change({ specialties: skills });
    setChip("");
  }
  function discard() {
    setDraft(saved); setChip(""); setFile(null); setNotice(""); setSubmitted(false); setShowUrl(!!saved.avatar_url);
  }
  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setSubmitted(true);
    if (!draft.display_name.trim() || !usernamePattern.test(draft.username) || errorTags || errorUrl ||
        errors.some(Boolean) || draft.links.some(link => !link.url.trim()) || !draft.discipline.trim()) {
      setNotice("invalid");
      requestAnimationFrame(() => form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    const data = new FormData();
    for (const key of ["username","display_name","biography","discipline","avatar_url"] as const) data.set(key,draft[key].trim());
    data.set("specialties", serializedSkills);
    data.set("social_links", draft.links.map(link => link.url.trim()).join("\n"));
    if (file) data.set("avatar", file);
    else if (!draft.avatar_key && !draft.avatar_url) data.set("remove_avatar","on");
    setNotice("");
    start(async () => {
      try {
        const result = await saveProfile(data);
        if (!result.ok) {
          setNotice(result.code);
          if (result.code === "taken") requestAnimationFrame(() => form.current?.querySelector<HTMLInputElement>('[name="username"]')?.focus());
          return;
        }
        const updated = { ...draft, display_name: draft.display_name.trim(), biography: draft.biography.trim(),
          discipline: draft.discipline.trim(), specialties: skills, links: linksFor(result.socialLinks),
          avatar_key: result.avatarKey, avatar_url: result.avatarKey ? "" : draft.avatar_url.trim() };
        setComplete(true); setDraft(updated); setSaved(updated); setChip(""); setFile(null); setSubmitted(false); setNotice("saved");
      } catch { setNotice("save-failed"); }
    });
  }

  return <div className="settings-layout">
    <nav className="settings-card settings-nav" aria-label="Account settings">
      <h2>Account settings</h2>
      {([["Profile",UserRound],["Account",Users],["Security",ShieldCheck],["Notifications",Bell],["Privacy",LockKeyhole]] as const)
        .map(([name,Icon]) => name === "Security" ?
          <Link href="/auth/update" key={name} target={dirty ? "_blank" : undefined} rel="noopener"><Icon />{name}</Link> :
          <button key={name} type="button" disabled={name === "Notifications" || pending}
            title={name === "Notifications" ? "Notification preferences are unavailable" : undefined}
            aria-current={section === name ? "page" : undefined} onClick={() => setSection(name)}><Icon />{name}</button>)}
    </nav>
    {section === "Account" && <div className="settings-main"><h1>Account</h1>{children}
      {profile && <AccountIdentity username={profile.roblox_username ?? ""} />}</div>}
    {section === "Privacy" && <div className="settings-main"><h1>Profile privacy</h1>
      <section className="settings-card settings-private">
        <h2>Visible on your creator profile</h2>
        <p>Your name, username, photo, bio, category, specialties and links appear alongside your membership date, follow counts, published resources and posts.</p>
        <h2>Private account details</h2>
        <p>Your sign-in email, saved resources and account settings stay off your public profile.</p>
        <button className="button" onClick={() => setSection("Profile")}>Edit public details</button>
      </section></div>}
    {section === "Profile" && (unavailable ? <p role="alert">Your profile is unavailable. Reload to try again.</p> : <>
      <form className="settings-main" onSubmit={submit} ref={form} noValidate aria-busy={pending}>
        <div className="settings-title"><h1>Profile settings</h1><p>Manage your public creator identity and how others see you on RoStack.</p></div>
        <fieldset disabled={pending}>
          <section className="settings-card settings-photo">
            <button type="button" className="photo-picker" aria-label="Choose a profile photo" onClick={() => chooser.current?.click()}>
              <Photo src={avatar} /><span><Camera size={15} /></span>
            </button>
            <div><h2>Profile photo</h2><p>PNG, JPG or WebP · Up to 4 MB</p>
              <input hidden type="file" ref={chooser} accept="image/png,image/jpeg,image/webp" onChange={event => {
                const selected = event.target.files?.[0];
                event.target.value = "";
                if (!selected) return;
                if (!selected.size || selected.size > 4194304 || !["image/png","image/jpeg","image/webp"].includes(selected.type)) {
                  setNotice("image"); return;
                }
                setFile(selected); change({ avatar_url: "", avatar_key: null }); setShowUrl(false);
              }} />
              <div className="settings-buttons">
                <button type="button" className="button settings-primary" onClick={() => chooser.current?.click()}>Change photo</button>
                {(avatar || file || draft.avatar_url) && <button type="button" className="button" onClick={() => {
                  setFile(null); change({ avatar_url: "", avatar_key: null }); setShowUrl(false);
                }}>Remove</button>}
                {!file && <button type="button" className="settings-url" aria-expanded={showUrl} onClick={() => { if (errorUrl) form.current?.querySelector<HTMLInputElement>('[name="avatar_url"]')?.focus(); else setShowUrl(!showUrl); }}>Image URL</button>}
              </div>
              {pending && file && <progress aria-label="Uploading photo" />}
              {(notice === "image" || notice === "upload") && <p role="alert">{messages[notice]}</p>}
            </div>
            {showUrl && <FloatingInput type="url" name="avatar_url" label="Avatar image URL" value={draft.avatar_url}
              error={errorUrl} icon={<Globe />} onChange={avatar_url => change({avatar_url,avatar_key:null})} />}
          </section>

          <section className="settings-card">
            <h2>Basic information</h2>
            <div className="settings-pair">
              <FloatingInput name="display_name" label="Display name" icon={<UserRound />} required maxLength={64}
                value={draft.display_name} onChange={display_name => change({display_name})} error={errorName} />
              <FloatingInput name="username" label="Username" icon={<AtSign />} required minLength={3} maxLength={24}
                pattern={usernamePattern.source} value={draft.username} onChange={v => change({username:v.toLowerCase()})} error={errorUser} />
            </div>
            <FloatingInput type="textarea" name="biography" label="Bio" maxLength={1000} value={draft.biography}
              onChange={biography => change({biography})} />
            <p className="settings-counter">{draft.biography.length} / 1000</p>
          </section>

          <section className="settings-card settings-creator">
            <h2>Creator information</h2>
            <div className="settings-pair">
              <div className="settings-select">
                <label htmlFor="discipline">Creator category</label><Layers3 /><ChevronDown />
                <select id="discipline" value={draft.discipline} onChange={event => change({discipline:event.target.value})}>
                  {[...new Set([...disciplines,saved.discipline])].map(value => <option key={value}>{value}</option>)}
                </select>
              </div>
              <div>
                <div className="settings-tags">
                  <label htmlFor="specialty">Specialties</label>
                  {draft.specialties.map(tag => <button type="button" key={tag} aria-label={"Remove " + tag}
                    onClick={() => change({specialties:draft.specialties.filter(item => item !== tag)})}>{tag}<X size={13} /></button>)}
                  <input id="specialty" value={chip} maxLength={160} aria-invalid={!!errorTags} onBlur={commitChip}
                    onChange={e => { setChip(e.target.value); setNotice(""); }} onKeyDown={e => {
                      if ((e.key === "Enter" || e.key === ",") && !e.nativeEvent.isComposing) { e.preventDefault(); commitChip(); }
                    }} />
                  <button className="settings-add-tag" type="button" aria-label="Add specialty" onMouseDown={e => e.preventDefault()}
                    onClick={() => { commitChip(); document.getElementById("specialty")?.focus(); }}><Plus size={16} /></button>
                </div>
                {errorTags && <p role="alert">{errorTags}</p>}
              </div>
            </div>
            <div className="settings-links-head"><h2>Social links</h2>
              {draft.links.length < 5 ? <label><Plus size={15} /> Add link
                <select aria-label="Add social link" value="" onChange={e => {
                  if (e.target.value) change({links:[...draft.links,{id:nextId.current++, platform:e.target.value,url:""}]});
                }}><option value="" disabled>Choose platform</option>{platforms.map(name => <option key={name}>{name}</option>)}</select>
              </label> : <span>5 / 5</span>}
            </div>
            {!!draft.links.length && <div className="settings-pair settings-links">
              {draft.links.map(({platform,url,id},index) => <FloatingInput key={id} name={"link-" + id} label={platform}
                type="url" value={url} maxLength={500} icon={<SocialIcon platform={platform} />}
                onChange={value => change({links:draft.links.map(item => item.id === id ? {...item,url:value} : item)})}
                error={errors[index]} action={<button type="button" className="float-action" aria-label={"Remove " + platform + " link"}
                  onClick={() => change({links:draft.links.filter(item => item.id !== id)})}><X /></button>} />)}
            </div>}
            <div className="settings-save">
              <div aria-live="polite">{pending ? (file ? "Uploading photo and saving…" : "Saving…") :
                notice === "saved" ? "Profile saved." : notice ? <span role="alert">{messages[notice]}</span> : null}</div>
              <div className="settings-buttons">
                <button className="button" type="button" disabled={!dirty && !notice} onClick={discard}>Discard changes</button>
                <button className="button settings-primary" type="submit" disabled={pending || (!dirty && complete)}>
                  {pending ? "Saving…" : complete ? "Save changes" : "Complete profile"}</button>
              </div>
            </div>
          </section>
        </fieldset>
      </form>

      <aside className="settings-card settings-preview">
        <h2>Profile preview</h2><p>Live preview of your public profile.</p>
        <div className="settings-banner" />
        <div className="settings-identity">
          <Photo src={avatar} />
          <div><h3>{draft.display_name || draft.username} {creator?.verified && <Verified />}</h3>
            {draft.username && <p>@{draft.username}</p>}
            <span className="settings-category">{draft.discipline}</span>
            {draft.biography && <p className="settings-bio">{draft.biography}</p>}
            {!!skills.length && <p className="settings-skills">{skills.join(" · ")}</p>}
          </div>
        </div>
        {creator && count !== null && <dl>{([["Followers",creator.followers,Users],["Following",creator.following,UserCheck],["Resources",count,Box]] as const)
          .map(([title,num,Icon]) => <div key={title}><dt><Icon />{title}</dt><dd>{num.toLocaleString("en")}</dd></div>)}</dl>}
        {complete && saved.username && <Link href={"/creators/" + saved.username} target="_blank" rel="noopener">View public profile</Link>}
      </aside>
    </>)}
  </div>;
}
