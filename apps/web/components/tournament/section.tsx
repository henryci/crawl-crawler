import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** A titled card used for every block on the tournament pages. */
export function Section({
  title,
  note,
  aside,
  children,
  className,
}: {
  title: string;
  note?: string;
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-xl border border-border bg-card/60 p-5 sm:p-6", className)}>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold text-foreground">{title}</h2>
        {aside && <div className="text-xs text-muted-foreground">{aside}</div>}
      </div>
      {note && <p className="-mt-2 mb-4 text-xs text-muted-foreground">{note}</p>}
      {children}
    </section>
  );
}

/** A big number with a small label under it. */
export function Stat({ value, label, className }: { value: string; label: string; className?: string }) {
  return (
    <div className={className}>
      <div className="font-mono text-xl font-semibold text-foreground">{value}</div>
      <div className="text-xs text-muted-foreground">{label}</div>
    </div>
  );
}
