import type { Metadata } from "next";
import { headers } from "next/headers";
import { GeistSans } from "geist/font/sans";
import { Brand } from "@/components/ui/brand";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Header } from "@/components/navigation/header";
import { Footer } from "@/components/navigation/footer";
import { LibraryProvider } from "@/components/ui/library-provider";
import { accountContext, getLibrary, getResources } from "@/lib/catalog";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "RoStack | Roblox Developer Resources", template: "%s | RoStack" },
  description: "Discover, save, and share Roblox development resources, from UI design and VFX to game systems and implementation prompts.",
  openGraph: { title: "RoStack", description: "Everything you need to build better.", type: "website" },
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const gate = (await headers()).get("x-rostack-gate");
  if (gate) return <html lang="en" data-theme="dark" className={GeistSans.variable} suppressHydrationWarning>
    <body>
      <a className="skip-link" href="#main-content">Skip to content</a>
      {gate === "auth" && <div className="wrap pt-6"><Brand /></div>}
      <main id="main-content">{children}</main>
      <SpeedInsights />
    </body>
  </html>;
  const [{ user }, library, resources] = await Promise.all([accountContext(), getLibrary(), getResources()]);
  const suggestions = resources.map(({ slug, title, category, tags }) => ({ slug, title, category, tags }));
  return <html lang="en" data-theme="dark" className={GeistSans.variable} suppressHydrationWarning>
    <body>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <LibraryProvider key={user?.id ?? "guest"} userId={user?.id ?? null} initial={library}><Header authenticated={Boolean(user)} resources={suggestions} /><main id="main-content">{children}</main><Footer authenticated={Boolean(user)} /></LibraryProvider>
      <SpeedInsights />
    </body>
  </html>;
}
