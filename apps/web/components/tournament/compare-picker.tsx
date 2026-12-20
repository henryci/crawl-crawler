"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Swords } from "lucide-react";
import type { IndexPlayer } from "dcss-tournament-parser";
import { Button } from "@/components/ui/button";
import { tournamentCompareLink } from "@/lib/links";
import { tournamentCopy } from "@/lib/tournament-copy";
import { PlayerSearch } from "@/components/tournament/player-search";

interface Picked {
  slug: string;
  name: string;
}

interface ComparePickerProps {
  version: string;
  source: string;
  initialA?: Picked;
  initialB?: Picked;
}

/** Two search boxes and a Compare button that opens head to head. */
export function ComparePicker({ version, source, initialA, initialB }: ComparePickerProps) {
  const router = useRouter();
  const [a, setA] = useState<Picked | undefined>(initialA);
  const [b, setB] = useState<Picked | undefined>(initialB);
  const toPicked = (p: IndexPlayer): Picked => ({ slug: p.slug, name: p.name });
  const ready = a && b && a.slug !== b.slug;

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <PlayerSearch
        version={version}
        source={source}
        placeholder={tournamentCopy.playerA}
        defaultValue={a?.name}
        onPick={(p) => setA(toPicked(p))}
        exclude={b ? [b.slug] : undefined}
        className="flex-1"
      />
      <PlayerSearch
        version={version}
        source={source}
        placeholder={tournamentCopy.playerB}
        defaultValue={b?.name}
        onPick={(p) => setB(toPicked(p))}
        exclude={a ? [a.slug] : undefined}
        className="flex-1"
      />
      <Button
        type="button"
        disabled={!ready}
        onClick={() => {
          if (a && b) router.push(tournamentCompareLink(a.slug, b.slug, version));
        }}
      >
        <Swords className="h-4 w-4" />
        {tournamentCopy.comparePick}
      </Button>
    </div>
  );
}
