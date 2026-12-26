import type { LinkedRobloxAccount } from "@/lib/roblox-account";
import { disconnectRoblox } from "@/app/account/actions";

const joined = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" });

export function RobloxConnection({ account, configured }: { account: LinkedRobloxAccount | null; configured: boolean }) {
  return <section className="content-panel form-panel" aria-labelledby="roblox-heading">
    <h2 id="roblox-heading">Roblox account</h2>
    {account ? <>
      <div className="flex items-center gap-4">
        {account.avatarUrl
          ? <img src={account.avatarUrl} alt="" width={56} height={56} className="size-14 rounded-full" />
          : <span aria-hidden="true" className="size-14 rounded-full border" />}
        <div className="flex flex-col">
          <strong>{account.displayName}</strong>
          <span>@{account.username}</span>
          {account.robloxCreatedAt && <small>Joined Roblox {joined.format(new Date(account.robloxCreatedAt))}</small>}
        </div>
      </div>
      <a className="text-link" href={account.profileUrl} target="_blank" rel="noopener noreferrer">View Roblox profile</a>
      <form action={disconnectRoblox}><button className="button" type="submit">Disconnect Roblox</button></form>
    </> : <>
      <p>Link your Roblox account to show your verified username and avatar on RoStack. We only read your public profile.</p>
      {configured
        ? <a className="button primary" href="/account/roblox/connect">Connect Roblox</a>
        : <p role="status">Roblox linking is not available yet.</p>}
    </>}
  </section>;
}
