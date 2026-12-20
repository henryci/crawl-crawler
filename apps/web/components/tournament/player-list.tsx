"use client";

import { useState } from "react";
import Link from "next/link";
import type { IndexPlayer } from "dcss-tournament-parser";
import { Button } from "@/components/ui/button";
import { trackError, trackEvent } from "@/lib/tracking";
import { tournamentPlayerLink } from "@/lib/links";
import { formatNumber, tournamentCopy } from "@/lib/tournament-copy";
import { loadIndex } from "./player-search";

const STEP = 120;

interface PlayerListProps {
  version: string;
  /** The top players in rank order, rendered on the server. */
  top: IndexPlayer[];
  total: number;
  clanNames: Record<string, string>;
}

/** The top players, with a button that loads more from the shared index. */
export function PlayerList({ version, top, total, clanNames }: PlayerListProps) {
  const [players, setPlayers] = useState<IndexPlayer[]>(top);
  const [shown, setShown] = useState(top.length);
  const [loading, setLoading] = useState(false);

  async function showMore() {
    const next = Math.min(shown + STEP, total);
    trackEvent("tournament_player_list_more", { page: "tournament_landing", result: String(next) });
    if (players.length < next) {
      setLoading(true);
      try {
        const index = await loadIndex(version);
        setPlayers([...index.players].sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name)));
      } catch (err) {
        trackError("tournament_landing", "load_tournament_index", err);
        return;
      } finally {
        setLoading(false);
      }
    }
    setShown(next);
  }

  return (
    <div>
      <ol className="grid gap-x-8 gap-y-1 text-sm sm:grid-cols-2 lg:grid-cols-3">
        {players.slice(0, shown).map((p) => (
          <li key={p.slug} className="flex min-w-0 items-baseline gap-2">
            <span className="w-10 shrink-0 text-right font-mono text-xs text-muted-foreground">{p.rank}</span>
            <Link href={tournamentPlayerLink(p.slug, version)} className="shrink-0 text-foreground hover:underline">
              {p.name}
            </Link>
            {p.clanSlug && clanNames[p.clanSlug] && (
              <span className="min-w-0 truncate text-xs text-muted-foreground/70">{clanNames[p.clanSlug]}</span>
            )}
            <span className="ml-auto shrink-0 font-mono text-xs text-muted-foreground">{formatNumber(p.score)}</span>
          </li>
        ))}
      </ol>
      <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
        <span>{tournamentCopy.playerListShown(shown)}</span>
        {shown < total && (
          <Button variant="outline" size="sm" onClick={showMore} disabled={loading}>
            {tournamentCopy.playerListMore}
          </Button>
        )}
        {shown > top.length && (
          <Button variant="ghost" size="sm" onClick={() => setShown(top.length)}>
            {tournamentCopy.playerListLess}
          </Button>
        )}
      </div>
    </div>
  );
}
