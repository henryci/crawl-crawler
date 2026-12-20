import Link from "next/link";
import type { ReactNode } from "react";
import { tournamentMorgueHref } from "@/lib/links";

/** Opens a morgue in the /morgue viewer when the host is proxied, else the raw file in a new tab. */
export function MorgueLink({ url, children, className }: { url?: string; children: ReactNode; className?: string }) {
  if (!url) return <span className={className}>{children}</span>;
  const { href, external } = tournamentMorgueHref(url);
  if (external) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}
