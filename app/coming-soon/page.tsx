import type { Metadata, Viewport } from "next";
import { Box, LayoutGrid, Mountain, Sparkles } from "lucide-react";
import { Brand } from "@/components/ui/brand";
import { Parallax } from "./parallax";
import styles from "./coming-soon.module.css";

export const metadata: Metadata = {
  title: { absolute: "RoStack | Coming Soon" },
  description: "A new home for Roblox developers, artists and creators.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#080808" };

// Category artwork from the demo catalog. Labels name categories, not published resources.
const cards = [
  { label: "UI design", image: "rpg-inventory-ui-kit", Icon: LayoutGrid },
  { label: "VFX", image: "plasma-orb-particles", Icon: Sparkles },
  { label: "Maps", image: "maple-temple-district", Icon: Mountain },
  { label: "Models", image: "outpost-prop-pack", Icon: Box },
];

const slabs = [240, 170, 100]; // bottom first, so upper layers paint over lower ones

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
            <img src={`/previews/${image}.webp`} alt="" />
            <figcaption><Icon size={14} />{label}</figcaption>
          </figure>
        </div>
      </div>)}
    </div>

    <section className={styles.copy}>
      <h1>The future of Roblox creation.</h1>
      <p className={styles.tagline}>Discover. Create. Share.</p>
      <p className={styles.description}>A new home for Roblox developers, artists and creators.</p>
      {pending && <p className={styles.notice} role="status">You are signed in, but this account does not have beta access yet.</p>}
    </section>

    <footer className={styles.footer}>&copy; {new Date().getFullYear()} RoStack</footer>
  </Parallax>;
}