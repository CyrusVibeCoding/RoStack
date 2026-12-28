import Link from "next/link";
import { Brand } from "@/components/ui/brand";

export function Footer({ authenticated = false }: { authenticated?: boolean }) {
  return <footer className="site-footer"><div className="wrap footer-row">
    <Brand href="/home" />
    <nav aria-label="Footer navigation"><Link href="/explore">Explore</Link><Link href="/creators">Creators</Link><Link href="/skills">Skills</Link><Link href="/upload">Publish</Link><Link href={authenticated ? "/account" : "/auth/login"}>{authenticated ? "Account" : "Sign in"}</Link></nav>
  </div></footer>;
}
