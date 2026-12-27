const networks = new Map([
  ["github.com", "GitHub"], ["youtube.com", "YouTube"], ["x.com", "X"],
  ["twitter.com", "X"], ["tiktok.com", "TikTok"], ["instagram.com", "Instagram"],
  ["discord.gg", "Discord"], ["discord.com", "Discord"], ["artstation.com", "ArtStation"],
  ["behance.net", "Behance"], ["twitch.tv", "Twitch"], ["linkedin.com", "LinkedIn"]
]);

export const platforms = ["Website", ...new Set(networks.values())];

export function validAvatarUrl(value: string) {
  try {
    const url = new URL(value);
    return value.length <= 2048 && url.protocol === "https:" && !url.username && !url.password;
  } catch { return false; }
}

export function socialLink(value: unknown) {
  if (typeof value !== "string" || value.length > 500 || !/^https:\/\/[^\s\\?#]+$/i.test(value)) return null;
  try {
    const url = new URL(value);
    const host = url.hostname.replace(/^www\./, "");
    const label = networks.get(host);
    if (url.port || url.username || url.password || url.href.length > 500) return null;
    if (!label) {
      // Only fully qualified HTTPS websites. Exclude IPs, private names and credentials.
      if (!/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(host)
        || /\.(local|localhost|internal|invalid|test)$/.test(host) || /%0[ad]/i.test(value)) return null;
      return { label: "Website", href: url.href };
    }
    const path = host === "discord.com" ? /^\/invite\/[\w-]+\/?$/ :
      host === "linkedin.com" ? /^\/(in|company)\/[\w-]+\/?$/ :
      host === "youtube.com" ? /^\/(channel\/|c\/|user\/|@)[\w.-]+\/?$/ : /^\/@?[\w.-]+\/?$/;
    return path.test(url.pathname) ? { label, href: url.href } : null;
  } catch { return null; }
}
