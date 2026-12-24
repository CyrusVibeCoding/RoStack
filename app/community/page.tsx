import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Upload } from "lucide-react";
import { ActivityList } from "@/components/gallery/sections";

export const metadata: Metadata = { title: "Community" };

export default function Community() {
  return <section className="wrap page-shell">
    <div className="page-heading split-heading"><div><h1>Community</h1><p>See what developers are publishing, sharing, and saving.</p></div><Link className="button primary" href="/upload"><Upload size={16} /> Upload a resource</Link></div>
    <div className="section-heading"><h2>Recent activity</h2><Link href="/creators">Browse creators <ArrowRight size={15} /></Link></div>
    <ActivityList />
  </section>;
}
