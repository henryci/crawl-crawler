import Link from "next/link";
import type { ReactNode } from "react";
import type { PlayerRecord, TournamentMeta } from "dcss-tournament-parser";
import { cn } from "@/lib/utils";
import { tournamentClanLink, tournamentPlayerLink } from "@/lib/links";
import { formatNumber, tournamentCopy } from "@/lib/tournament-copy";
import { Stat } from "@/components/tournament/section";
import type { BarTone } from "@/components/tournament/category-bars";

const toneText: Record<BarTone, string> = { gold: "text-gold", mana: "text-mana" };
const toneBorder: Record<BarTone, string> = { gold: "border-t-gold", mana: "border-t-mana" };

/**
 * Points, rank, wins, games played and win rate. Games and win rate are only
 * shown when win-rate.html lists the player; a missing value is hidden,
 * never shown as 0.
 */
export function PlayerCard({
  player,
  meta,
  version,
  tone = "gold",
  linkName = false,
  children,
}: {
  player: PlayerRecord;
  meta: TournamentMeta;
  version: string;
  tone?: BarTone;
  linkName?: boolean;
  children?: ReactNode;
}) {
  return (
    <div className={cn("rounded-xl border border-border border-t-4 bg-card/60 p-5 sm:p-6", toneBorder[tone])}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xl font-bold text-foreground">
          {linkName ? (
            <Link href={tournamentPlayerLink(player.slug, version)} className="hover:underline">
              {player.name}
            </Link>
          ) : (
            player.name
          )}
        </h2>
        <span className="text-sm text-muted-foreground">{tournamentCopy.rankLine(player.rank, meta.lastRank)}</span>
      </div>
      {player.clan && (
        <div className="mt-1 text-sm text-muted-foreground">
          {tournamentCopy.clanLabel}:{" "}
          <Link href={tournamentClanLink(player.clan.slug, version)} className="text-foreground hover:underline">
            {player.clan.name}
          </Link>
        </div>
      )}
      <div className="mt-4 flex items-baseline gap-2">
        <span className={cn("font-mono text-4xl font-bold sm:text-5xl", toneText[tone])}>{formatNumber(player.score)}</span>
        <span className="text-sm text-muted-foreground">{tournamentCopy.pointsUnit}</span>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-4">
        <Stat value={formatNumber(player.wins)} label={tournamentCopy.wins} />
        {player.games !== undefined && <Stat value={formatNumber(player.games)} label={tournamentCopy.gamesPlayed} />}
        {player.winRate !== undefined && <Stat value={`${player.winRate.toFixed(1)}%`} label={tournamentCopy.winRate} />}
      </div>
      {children}
    </div>
  );
}
