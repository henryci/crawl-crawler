import type { BannerMeta } from "dcss-tournament-parser";
import { cn } from "@/lib/utils";
import { bannerTierWord, stillOutThere, tierLabel } from "@/lib/tournament-copy";

function TierPips({ tier }: { tier: number }) {
  return (
    <span className="inline-flex gap-0.5" aria-label={tierLabel(tier)}>
      {[1, 2, 3].map((t) => (
        <span key={t} className={cn("h-2 w-2 rounded-full", t <= tier ? "bg-gold" : "bg-border")} />
      ))}
    </span>
  );
}

/**
 * All banners with the tier held. The text shown is the requirement of the
 * highest tier held, or of tier one for banners still out there.
 */
export function BannerGrid({ banners, tiers }: { banners: BannerMeta[]; tiers: Record<string, number> }) {
  return (
    <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {banners.map((banner) => {
        const tier = tiers[banner.id] ?? 0;
        const text = banner.tiers[Math.max(tier, 1) - 1];
        return (
          <li
            key={banner.id}
            className={cn("rounded-md border px-3 py-2", tier > 0 ? "border-border bg-secondary/20" : "border-border/50")}
          >
            <div className="flex items-center justify-between gap-2">
              <span className={cn("text-sm font-medium", tier > 0 ? "text-foreground" : "text-muted-foreground/60")}>
                {banner.name}
              </span>
              <TierPips tier={tier} />
            </div>
            <div className="text-xs text-muted-foreground/70">
              {banner.god}
              {tier > 0 ? ` · tier ${bannerTierWord[tier]}` : ` · ${stillOutThere}`}
            </div>
            <p className={cn("mt-1 text-xs", tier > 0 ? "text-muted-foreground" : "text-muted-foreground/50")}>{text}</p>
          </li>
        );
      })}
    </ul>
  );
}

export { TierPips };
