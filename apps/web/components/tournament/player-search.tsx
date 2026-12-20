"use client";

import { useCallback, useId, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import type { IndexPlayer, TournamentIndex } from "dcss-tournament-parser";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { trackError, trackEvent } from "@/lib/tracking";
import { tournamentCompareLink, tournamentPlayerLink } from "@/lib/links";
import { formatNumber, tournamentCopy } from "@/lib/tournament-copy";

const MAX_RESULTS = 8;

/** One fetch of the index per version, shared by every search box on the page. */
const indexRequests = new Map<string, Promise<TournamentIndex>>();

export function loadIndex(version: string): Promise<TournamentIndex> {
  let request = indexRequests.get(version);
  if (!request) {
    request = fetch(`/data/tournament/${version}/index.json`).then((res) => {
      if (!res.ok) throw new Error(`Player list request failed: ${res.status}`);
      return res.json() as Promise<TournamentIndex>;
    });
    request.catch(() => indexRequests.delete(version));
    indexRequests.set(version, request);
  }
  return request;
}

/** Prefix matches first, then substring matches, each in rank order. */
export function matchPlayers(players: IndexPlayer[], query: string): IndexPlayer[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const prefix: IndexPlayer[] = [];
  const contains: IndexPlayer[] = [];
  for (const p of players) {
    const name = p.name.toLowerCase();
    if (name.startsWith(q)) prefix.push(p);
    else if (name.includes(q)) contains.push(p);
  }
  return [...prefix, ...contains].slice(0, MAX_RESULTS);
}

interface PlayerSearchProps {
  version: string;
  /** GA `source`: the page the box is on. */
  source: string;
  placeholder?: string;
  /** When set, picking a player opens head to head with this slug on the left. */
  compareWith?: string;
  /** When set, picking calls this instead of navigating. */
  onPick?: (player: IndexPlayer) => void;
  /** Slugs to leave out of the results (e.g. the player already picked). */
  exclude?: string[];
  className?: string;
  defaultValue?: string;
}

export function PlayerSearch({
  version,
  source,
  placeholder = tournamentCopy.searchPlaceholder,
  compareWith,
  onPick,
  exclude,
  className,
  defaultValue = "",
}: PlayerSearchProps) {
  const router = useRouter();
  const listId = useId();
  const [query, setQuery] = useState(defaultValue);
  const [players, setPlayers] = useState<IndexPlayer[] | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const ensureLoaded = useCallback(() => {
    if (players || status === "loading") return;
    setStatus("loading");
    loadIndex(version)
      .then((index) => {
        setPlayers(index.players);
        setStatus("idle");
      })
      .catch((err: unknown) => {
        console.error(err);
        trackError(source, "load_tournament_index", err);
        setStatus("error");
      });
  }, [players, status, source, version]);

  const results = useMemo(() => {
    const skip = new Set(exclude ?? []);
    return matchPlayers((players ?? []).filter((p) => !skip.has(p.slug)), query);
  }, [players, query, exclude]);

  const pick = (player: IndexPlayer) => {
    trackEvent("tournament_search", { source, result: onPick ? "selected" : compareWith ? "compare" : "player" });
    setOpen(false);
    if (onPick) {
      setQuery(player.name);
      onPick(player);
      return;
    }
    setQuery("");
    router.push(compareWith ? tournamentCompareLink(compareWith, player.slug, version) : tournamentPlayerLink(player.slug, version));
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((i) => Math.min(i + 1, Math.max(results.length - 1, 0)));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      const choice = results[active];
      if (choice) {
        e.preventDefault();
        pick(choice);
      }
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  const showList = open && query.trim().length > 0;

  return (
    <div className={cn("relative", className)}>
      <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        ref={inputRef}
        role="combobox"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showList && results[active] ? `${listId}-${active}` : undefined}
        value={query}
        placeholder={placeholder}
        className="pl-8"
        onFocus={() => {
          ensureLoaded();
          setOpen(true);
        }}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onKeyDown={onKeyDown}
      />
      {showList && (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-20 mt-1 max-h-80 w-full overflow-auto rounded-md border border-border bg-popover py-1 text-sm shadow-lg"
        >
          {status === "loading" && <li className="px-3 py-2 text-muted-foreground">{tournamentCopy.searchLoading}</li>}
          {status === "error" && <li className="px-3 py-2 text-muted-foreground">{tournamentCopy.searchFailed}</li>}
          {status === "idle" && players && results.length === 0 && (
            <li className="px-3 py-2 text-muted-foreground">{tournamentCopy.searchNoMatch}</li>
          )}
          {results.map((p, i) => (
            <li
              key={p.slug}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => {
                e.preventDefault();
                pick(p);
              }}
              onMouseEnter={() => setActive(i)}
              className={cn(
                "flex cursor-pointer items-center justify-between gap-3 px-3 py-1.5",
                i === active ? "bg-secondary text-foreground" : "text-muted-foreground",
              )}
            >
              <span className="truncate font-medium text-foreground">{p.name}</span>
              <span className="shrink-0 font-mono text-xs">
                #{formatNumber(p.rank)} · {formatNumber(p.score)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
