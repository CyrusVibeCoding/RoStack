import type { Metadata, Viewport } from "next";
import { ArrowUpRight, Gamepad2, LayoutGrid, Mountain, Sparkles } from "lucide-react";
import { Brand } from "@/components/ui/brand";
import { Parallax } from "./parallax";
import styles from "./coming-soon.module.css";

export const metadata: Metadata = {
  title: { absolute: "RoStack | Coming Soon" },
  description: "A new home for Roblox developers, artists and creators.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#080808" };

// Game screenshots. Labels name categories, not published resources. Phones show only the middle two.
const cards = [
  { label: "Maps", image: "canyon", Icon: Mountain },
  { label: "UI design", image: "welcome", Icon: LayoutGrid },
  { label: "VFX", image: "dragon", Icon: Sparkles },
  { label: "Game systems", image: "throw", Icon: Gamepad2 },
];

const slabs = [240, 170, 100]; // bottom first, so upper layers paint over lower ones

// Official Discord mark.
const discordMark = "M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z";

export default async function ComingSoonPage({ searchParams }: { searchParams: Promise<{ access?: string }> }) {
  const pending = (await searchParams).access === "pending";
  return <Parallax className={styles.page}>
    <header className={styles.header}>
      <Brand />
      <span className={styles.status}>Coming soon</span>
    </header>

    <div className={styles.stage} aria-hidden="true">
      <svg className={styles.emblem} viewBox="0 0 400 380">
        <defs>
          <linearGradient id="top" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fbfcfd" /><stop offset=".38" stopColor="#a9adb4" />
            <stop offset=".56" stopColor="#eef0f2" /><stop offset="1" stopColor="#5d6168" />
          </linearGradient>
          <linearGradient id="left" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#d7dade" /><stop offset="1" stopColor="#4a4d53" />
          </linearGradient>
          <linearGradient id="right" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" stopColor="#2a2c30" /><stop offset=".7" stopColor="#777b82" /><stop offset="1" stopColor="#c9ccd1" />
          </linearGradient>
        </defs>
        {slabs.map((y, i) => <g key={y} className={styles.slab} style={{ animationDelay: `${i * 0.13}s` }}>
          <path fill="url(#left)" d={`M50 ${y}L200 ${y + 80}V${y + 104}L50 ${y + 24}Z`} />
          <path fill="url(#right)" d={`M200 ${y + 80}L350 ${y}V${y + 24}L200 ${y + 104}Z`} />
          <path fill="url(#top)" d={`M200 ${y - 80}L350 ${y}L200 ${y + 80}L50 ${y}Z`} />
          <path fill="none" stroke="#fff" strokeOpacity=".8" strokeWidth="1.5" d={`M50 ${y}L200 ${y + 80}L350 ${y}`} />
        </g>)}
      </svg>
      {cards.map(({ label, image, Icon }) => <div key={label} className={styles.slot}>
        <div className={styles.emerge}>
          <figure className={styles.card}>
            <img src={`/previews/coming-soon-${image}.jpg`} alt="" />
            <figcaption><Icon size={14} />{label}</figcaption>
          </figure>
        </div>
      </div>)}
    </div>

    <section className={styles.copy}>
      <h1>The future of Roblox creation.</h1>
      <p className={styles.tagline}>Discover. Create. Share.</p>
      <p className={styles.description}>A new home for Roblox developers, artists and creators.</p>

      <a className={styles.discord} href="https://discord.gg/qPF8dTYGu6" target="_blank" rel="noopener noreferrer">
        <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d={discordMark} /></svg>
        Join our Discord
        <ArrowUpRight className={styles.arrow} size={17} aria-hidden="true" />
      </a>
      <p className={styles.discordNote}>Get launch announcements, sneak peeks and early access updates.</p>
      {pending && <p className={styles.notice} role="status">You are signed in, but this account does not have beta access yet.</p>}
    </section>

    <footer className={styles.footer}>&copy; {new Date().getFullYear()} RoStack</footer>
  </Parallax>;
}