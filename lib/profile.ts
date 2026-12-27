const networks = new Map([
  ["github.com", "GitHub"], ["youtube.com", "YouTube"], ["x.com", "X"],
  ["twitter.com", "X"], ["tiktok.com", "TikTok"], ["instagram.com", "Instagram"],
  ["discord.gg", "Discord"], ["discord.com", "Discord"], ["artstation.com", "ArtStation"],
  ["behance.net", "Behance"], ["twitch.tv", "Twitch"], ["linkedin.com", "LinkedIn"]
]);

export function socialLink(value: unknown) {
  if (typeof value !== "string" || value.length > 500 || !/^https:\/\/[^\s\\?#]+$/i.test(value)) return null;
  try {
    const url = new URL(value);
    const host = url.hostname.replace(/^www\./, "");
    const label = networks.get(host);
    if (!label || url.port || url.username || url.password || url.href.length > 500) return null;
    const path = host === "discord.com" ? /^\/invite\/[\w-]+\/?$/ :
      host === "linkedin.com" ? /^\/(in|company)\/[\w-]+\/?$/ :
      host === "youtube.com" ? /^\/(channel\/|c\/|user\/|@)[\w.-]+\/?$/ : /^\/@?[\w.-]+\/?$/;
    return path.test(url.pathname) ? { label, href: url.href } : null;
  } catch { return null; }
}
