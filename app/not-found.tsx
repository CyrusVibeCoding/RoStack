import Link from "next/link";
import { Layers3 } from "lucide-react";

export default function NotFound() {
  return <section className="wrap page-shell"><div className="empty-state"><Layers3 size={30} /><h1>Page not found</h1><p>Explore the library to find a resource or creator.</p><Link className="button primary" href="/explore">Explore resources</Link></div></section>;
}
