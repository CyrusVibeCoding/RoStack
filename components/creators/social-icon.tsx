import { Globe } from "lucide-react";
import { DiscordIcon } from "@/components/ui/discord";

export function SocialIcon({ platform }: { platform: string }) {
  if (platform === "Discord") return <DiscordIcon size={19} />;
  if (platform === "Website") return <Globe />;
  const marks: Record<string,React.ReactNode> = {
    YouTube: <path fillRule="evenodd" d="M2 6Q3 4 12 4T22 6Q24 12 22 18Q21 20 12 20T2 18Q0 12 2 6M10 8V16L16 12Z" />,
    X: <path fillRule="evenodd" d="M2 2H8L13 9L19 2H22L14.5 10.8L22.5 22H16.4L10.8 14.3L4 22H1L9.5 12.5ZM5 3.6L17.3 20.4H19.4L7.2 3.6Z" />,
    Instagram: <><g stroke="currentColor" strokeWidth="2" fill="none"><rect x="2" y="2" width="20" height="20" rx="6"/><circle cx="12" cy="12" r="4.5"/></g><circle cx="18" cy="6" r="1.3"/></>,
    TikTok: <path d="M13 2H17Q17 7 22 7V11Q19 11 17 9V16A7 7 0 1 1 10 9V13A3 3 0 1 0 13 16Z"/>,
    GitHub: <path d="M12 1a11 11 0 0 0-3.5 21.4v-2.6c-3.7.9-4-1.9-5.3-2.5 1.6-.7 2.2 2.1 5.4 1 .1-.7.4-1.2.8-1.6-4.8-.5-6.8-5.4-3.8-8.7-.3-1-.3-2 .1-3 1.2 0 2.4.6 3.3 1.2a12 12 0 0 1 6 0C16 5.6 17 5 18.3 5c.4 1 .4 2 .1 3 3 3.3 1 8.2-3.8 8.7.6.6.9 1.4.9 2.4v3.3A11 11 0 0 0 12 1Z"/>,
    Twitch: <path fillRule="evenodd" d="M4 2H23V15L17 21H12L9 24H6V21H1V6ZM6 4V17H10V20L13 17H17L21 13V4ZM11 7H13V13H11ZM16 7H18V13H16Z"/>,
    ArtStation: <path d="M1 16H15L18 21H5ZM5 14L9 7L13 14ZM9 3H15L23 17L20 22Z"/>,
    LinkedIn: <><circle cx="4" cy="4" r="2.3"/><path d="M2 8H6V22H2ZM9 8H13V10Q15 7 18 8Q22 8 22 14V22H18V14Q18 11 16 11Q13 11 13 15V22H9Z"/></>,
    Behance: <text x="0" y="18" fontSize="17" fontWeight="800">Bē</text>,
  };
  return <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">{marks[platform]}</svg>;
}
