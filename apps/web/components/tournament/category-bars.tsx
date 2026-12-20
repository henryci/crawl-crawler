import { cn } from "@/lib/utils";
import { formatNumber } from "@/lib/tournament-copy";

export type BarTone = "gold" | "mana";

export interface BarEntry {
  /** Result text shown after the bar. */
  outcome: string;
  points?: number;
  tone: BarTone;
  bold?: boolean;
}

export interface BarRow {
  key: string;
  label: string;
  entries: BarEntry[];
}

const toneClass: Record<BarTone, string> = {
  gold: "bg-gold",
  mana: "bg-mana",
};

const NORMAL_SCALE = 10_000;
const WIDE_SCALE = 20_000;

/** 10,000 unless a value on the page is higher (Streak Length can reach 20,000). */
export function barScale(points: Array<number | undefined>): number {
  return points.some((p) => (p ?? 0) > NORMAL_SCALE) ? WIDE_SCALE : NORMAL_SCALE;
}

/**
 * Horizontal bars on one shared scale. Each row may hold one bar (a player
 * page) or two stacked bars (head to head). Plain divs so they render on the
 * server; colour marks a player, never better or worse.
 */
export function CategoryBars({ rows, scale }: { rows: BarRow[]; scale: number }) {
  const tick = scale > NORMAL_SCALE ? (NORMAL_SCALE / scale) * 100 : null;
  return (
    <div className="space-y-3">
      {rows.map((row) => (
        <div key={row.key} className="grid grid-cols-[7.5rem_1fr] items-center gap-3 sm:grid-cols-[10rem_1fr]">
          <div className="text-right text-xs text-muted-foreground sm:text-sm">{row.label}</div>
          <div className="relative space-y-1">
            {tick !== null && (
              <div
                aria-hidden
                className="absolute inset-y-0 w-px bg-border"
                style={{ left: `${tick}%` }}
              />
            )}
            {row.entries.map((entry, i) => {
              const width = Math.max(0, Math.min(100, ((entry.points ?? 0) / scale) * 100));
              return (
                <div key={i} className="flex items-center gap-2">
                  <div className="relative h-3.5 flex-1 max-w-full">
                    <div
                      className={cn("h-full rounded-sm", toneClass[entry.tone], (entry.points ?? 0) === 0 && "w-0.5 opacity-40")}
                      style={(entry.points ?? 0) > 0 ? { width: `${width}%` } : undefined}
                    />
                  </div>
                  <div className="w-36 shrink-0 font-mono text-xs sm:w-44">
                    <span className={cn(entry.bold ? "font-bold text-foreground" : "text-muted-foreground")}>
                      {entry.outcome}
                    </span>
                    {entry.points !== undefined && (
                      <span className="ml-2 text-muted-foreground/70">{formatNumber(entry.points)} pts</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
