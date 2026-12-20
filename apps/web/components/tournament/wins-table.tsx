import type { WonGame } from "dcss-tournament-parser";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { MorgueLink } from "@/components/tournament/morgue-link";
import { compareTableHeads, formatGameDate, formatNumber } from "@/lib/tournament-copy";

/** A player's wins, best score first, each linked to its morgue. */
export function WinsTable({ wins, showDate = true }: { wins: WonGame[]; showDate?: boolean }) {
  const sorted = [...wins].sort((a, b) => b.score - a.score);
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{compareTableHeads.character}</TableHead>
          <TableHead>{compareTableHeads.god}</TableHead>
          <TableHead className="text-right">{compareTableHeads.score}</TableHead>
          <TableHead className="text-right">{compareTableHeads.turns}</TableHead>
          {showDate && <TableHead className="text-right">{compareTableHeads.date}</TableHead>}
        </TableRow>
      </TableHeader>
      <TableBody>
        {sorted.map((g, i) => (
          <TableRow key={`${g.morgue ?? g.date}-${i}`}>
            <TableCell className="font-mono font-semibold">{g.char}</TableCell>
            <TableCell className="text-muted-foreground">{g.god ?? ""}</TableCell>
            <TableCell className="text-right font-mono">
              <MorgueLink url={g.morgue} className="underline decoration-border underline-offset-2 hover:decoration-foreground">
                {formatNumber(g.score)}
              </MorgueLink>
            </TableCell>
            <TableCell className="text-right font-mono text-muted-foreground">{formatNumber(g.turns)}</TableCell>
            {showDate && <TableCell className="text-right text-muted-foreground">{formatGameDate(g.date)}</TableCell>}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
