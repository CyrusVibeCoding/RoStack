import Link from "next/link";
import { Brand } from "@/components/ui/brand";

export function Footer() {
  return <footer className="site-footer"><div className="wrap footer-row">
    <Brand href="/dashboard" />
    <nav aria-label="Footer navigation"><Link href="/explore">Explore</Link><Link href="/creators">Creators</Link><Link href="/community">Community</Link><Link href="/upload">Upload a resource</Link></nav>
  </div></footer>;
}
