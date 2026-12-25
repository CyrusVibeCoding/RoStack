import Link from "next/link";
import { Layers3 } from "lucide-react";

export function Brand({ href = "/" }: { href?: string }) {
  return <Link className="brand" href={href} aria-label="RoStack home">
    <span className="brand-mark"><Layers3 size={19} strokeWidth={2.05} /></span>
    <span>RoStack</span>
  </Link>;
}
