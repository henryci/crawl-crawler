import { cn } from "@/lib/utils";
import { stillOutThere } from "@/lib/tournament-copy";

export interface CollectionItem {
  key: string;
  label: string;
  held: boolean;
}

/** Chips for a collection; items not held are greyed and titled "still out there". */
export function CollectionGrid({ title, items, summary }: { title: string; items: CollectionItem[]; summary?: string }) {
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
        {summary && <span className="font-mono text-xs text-muted-foreground">{summary}</span>}
      </div>
      <ul className="flex flex-wrap gap-1.5">
        {items.map((item) => (
          <li
            key={item.key}
            title={item.held ? undefined : stillOutThere}
            className={cn(
              "rounded border px-2 py-0.5 text-xs",
              item.held
                ? "border-gold/40 bg-gold/10 text-foreground"
                : "border-border/60 text-muted-foreground/50",
            )}
          >
            {item.label}
            {!item.held && <span className="sr-only"> ({stillOutThere})</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}
