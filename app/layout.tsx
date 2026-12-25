import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Header } from "@/components/navigation/header";
import { Footer } from "@/components/navigation/footer";
import { LibraryProvider } from "@/components/ui/library-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "RoStack | Roblox Developer Resources", template: "%s | RoStack" },
  description: "Discover, save, and share Roblox development resources, from UI design and VFX to game systems and implementation prompts.",
  openGraph: { title: "RoStack", description: "Everything you need to build better.", type: "website" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" data-theme="dark" className={GeistSans.variable} suppressHydrationWarning>
    <body>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <LibraryProvider><Header /><main id="main-content">{children}</main><Footer /></LibraryProvider>
      <SpeedInsights />
    </body>
  </html>;
}
