import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Swords } from "lucide-react";
import { comparePlayers, type Comparison, type PlayerRecord, type TournamentMeta } from "dcss-tournament-parser";
import { PageWrapper } from "@/components/page-wrapper";
import { PageHeader } from "@/components/page-header";
import { CopyLinkButton } from "@/components/copy-link-button";
import { Section } from "@/components/tournament/section";
import { PlayerCard } from "@/components/tournament/player-card";
import { CategoryBars, barScale, type BarRow } from "@/components/tournament/category-bars";
import { WinsTable } from "@/components/tournament/wins-table";
import { ComparePicker } from "@/components/tournament/compare-picker";
import { TrackView } from "@/components/tournament/track-view";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getMeta, getPlayer } from "@/lib/tournament/data";
import { bannerName, categoryLabel, distinctChars } from "@/lib/tournament/view";
import { tournamentCompareLink, tournamentLink } from "@/lib/links";
import { cn } from "@/lib/utils";
import {
  bannersHigher,
  branchName,
  compareGods,
  compareNone,
  compareSetLabels,
  compareTableHeads,
  compareVerbs,
  formatNumber,
  heldBy,
  onlyText,
  outcomeText,
  sectionNotes,
  sectionTitles,
  tierLabel,
  tournamentCopy,
} from "@/lib/tournament-copy";

interface ComparePageProps {
  params: Promise<{ version: string }>;
  searchParams: Promise<{ a?: string | string[]; b?: string | string[] }>;
}

const first = (v: string | string[] | undefined): string | undefined => (Array.isArray(v) ? v[0] : v);

async function loadPair(version: string, rawA?: string, rawB?: string) {
  const [a, b] = await Promise.all([rawA ? getPlayer(version, rawA) : null, rawB ? getPlayer(version, rawB) : null]);
  return { a, b };
}

export async function generateMetadata({ params, searchParams }: ComparePageProps): Promise<Metadata> {
  const { version } = await params;
  const sp = await searchParams;
  const { a, b } = await loadPair(version, first(sp.a), first(sp.b));
  const title = a && b ? `${a.name} vs ${b.name}` : tournamentCopy.compareTitle;
  return { title: `${title} | DCSS ${version} Tournament | Crawl Crawler`, description: tournamentCopy.compareSubtitle(version) };
}

export default async function ComparePage({ params, searchParams }: ComparePageProps) {
  const { version } = await params;
  const meta = await getMeta(version);
  if (!meta) notFound();
  const sp = await searchParams;
  const rawA = first(sp.a);
  const rawB = first(sp.b);
  const { a, b } = await loadPair(version, rawA, rawB);

  if (!a || !b || a.slug === b.slug) {
    const note =
      a && b ? tournamentCopy.compareSame : (rawA && !a) || (rawB && !b) ? tournamentCopy.compareUnknown : tournamentCopy.compareNeedTwo;
    return (
      <PageWrapper>
        <PageHeader title={tournamentCopy.compareTitle} subtitle={tournamentCopy.compareSubtitle(version)} icon={Swords} variant="gold" />
        <Section title={tournamentCopy.sectionCompare} note={note}>
          <ComparePicker
            version={version}
            source="tournament_compare"
            initialA={a ? { slug: a.slug, name: a.name } : undefined}
            initialB={b && b.slug !== a?.slug ? { slug: b.slug, name: b.name } : undefined}
          />
        </Section>
      </PageWrapper>
    );
  }

  const cmp = comparePlayers(a, b, meta);
  const sortedRows = [...cmp.categories].sort((x, y) => y.a.points - y.b.points - (x.a.points - x.b.points));
  const rows: BarRow[] = sortedRows.map((c) => ({
    key: c.id,
    label: categoryLabel(c.id),
    entries: [
      { outcome: outcomeText(c.id, c.a.outcome), points: c.a.points, tone: "gold", bold: c.leader === "a" },
      { outcome: outcomeText(c.id, c.b.outcome), points: c.b.points, tone: "mana", bold: c.leader === "b" },
    ],
  }));
  const scale = barScale(sortedRows.flatMap((c) => [c.a.points, c.b.points]));
  const aHigher = cmp.bannerDifferences.filter((d) => d.higher === "a").length;

  return (
    <PageWrapper>
      <TrackView event="tournament_compare_loaded" params={{ page: "tournament_compare", result: a.clan && a.clan.slug === b.clan?.slug ? "clanmates" : "players" }} />
      <PageHeader
        title={`${a.name} vs ${b.name}`}
        subtitle={sectionNotes.compareSummary(a.name, b.name, cmp.led, cmp.categories.length)}
        icon={Swords}
        variant="gold"
        action={<CopyLinkButton href={tournamentCompareLink(a.slug, b.slug, version)} />}
      />

      <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-2">
          <PlayerCard player={a} meta={meta} version={version} tone="gold" linkName />
          <PlayerCard player={b} meta={meta} version={version} tone="mana" linkName />
        </div>

        <Section
          title={sectionTitles.points}
          note={sectionNotes.comparePoints(a.name, b.name, scale > 10_000)}
          aside={<Legend a={a.name} b={b.name} />}
        >
          <CategoryBars rows={rows} scale={scale} />
        </Section>

        <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
          <Section
            title={sectionTitles.bannersDiffer(cmp.bannerDifferences.length, meta.banners.length)}
            aside={bannersHigher(a.name, aHigher, b.name, cmp.bannerDifferences.length - aHigher)}
          >
            {cmp.bannerDifferences.length > 0 && (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{compareTableHeads.banner}</TableHead>
                    <TableHead>{a.name}</TableHead>
                    <TableHead>{b.name}</TableHead>
                    <TableHead>{compareTableHeads.higherTier}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {cmp.bannerDifferences.map((d) => (
                    <TableRow key={d.bannerId}>
                      <TableCell className="font-medium">{bannerName(meta, d.bannerId)}</TableCell>
                      <TableCell className={cn(d.higher === "a" ? "font-bold text-foreground" : "text-muted-foreground")}>{tierLabel(d.a)}</TableCell>
                      <TableCell className={cn(d.higher === "b" ? "font-bold text-foreground" : "text-muted-foreground")}>{tierLabel(d.b)}</TableCell>
                      <TableCell className="whitespace-normal text-xs text-muted-foreground">{d.text}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
            <p className="mt-3 text-xs text-muted-foreground">{sectionNotes.bannersLevel(cmp.bannersLevel)}</p>
          </Section>

          <Section title={sectionTitles.otherDifferences}>
            <OtherDifferences a={a} b={b} cmp={cmp} meta={meta} />
          </Section>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {[a, b].map((p) => (
            <Section
              key={p.slug}
              title={`${p.name}: ${formatNumber(p.wins)} ${tournamentCopy.wins}`}
              aside={p.wins > 0 ? sectionNotes.wins(p.wins, distinctChars(p)) : undefined}
            >
              {p.wonGames.length > 0 ? <WinsTable wins={p.wonGames} showDate={false} /> : <p className="text-sm text-muted-foreground">{sectionNotes.noWins}</p>}
            </Section>
          ))}
        </div>

        <Section title={sectionTitles.sharedWins}>
          {cmp.sharedWins.length === 0 ? (
            <p className="text-sm text-muted-foreground">{sectionNotes.sharedWinsNone}</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{compareTableHeads.character}</TableHead>
                  <TableHead className="text-right">{a.name}, {compareTableHeads.bestScore}</TableHead>
                  <TableHead className="text-right">{b.name}, {compareTableHeads.bestScore}</TableHead>
                  <TableHead className="text-right">{a.name}, {compareTableHeads.fewestTurns}</TableHead>
                  <TableHead className="text-right">{b.name}, {compareTableHeads.fewestTurns}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {cmp.sharedWins.map((w) => (
                  <TableRow key={w.char}>
                    <TableCell className="font-mono font-semibold">{w.char}</TableCell>
                    <TableCell className={cn("text-right font-mono", w.a.bestScore > w.b.bestScore ? "font-bold" : "text-muted-foreground")}>{formatNumber(w.a.bestScore)}</TableCell>
                    <TableCell className={cn("text-right font-mono", w.b.bestScore > w.a.bestScore ? "font-bold" : "text-muted-foreground")}>{formatNumber(w.b.bestScore)}</TableCell>
                    <TableCell className={cn("text-right font-mono", w.a.fewestTurns < w.b.fewestTurns ? "font-bold" : "text-muted-foreground")}>{formatNumber(w.a.fewestTurns)}</TableCell>
                    <TableCell className={cn("text-right font-mono", w.b.fewestTurns < w.a.fewestTurns ? "font-bold" : "text-muted-foreground")}>{formatNumber(w.b.fewestTurns)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Section>

        <p className="text-xs text-muted-foreground">
          <Link href={tournamentLink(version)} className="hover:text-foreground">
            {tournamentCopy.landingTitle(version)}
          </Link>{" "}
          · {tournamentCopy.sourceLine(meta.lastUpdated)}
        </p>
      </div>
    </PageWrapper>
  );
}

function Legend({ a, b }: { a: string; b: string }) {
  return (
    <span className="flex items-center gap-3">
      <span className="flex items-center gap-1">
        <span className="h-2.5 w-2.5 rounded-sm bg-gold" />
        {a}
      </span>
      <span className="flex items-center gap-1">
        <span className="h-2.5 w-2.5 rounded-sm bg-mana" />
        {b}
      </span>
    </span>
  );
}

function OtherDifferences({ a, b, cmp, meta }: { a: PlayerRecord; b: PlayerRecord; cmp: Comparison; meta: TournamentMeta }) {
  const { sets } = cmp;
  const allGems = Object.keys(meta.gemBranches);
  const neither = allGems.filter((g) => !a.gems.includes(g) && !b.gems.includes(g)).map((g) => meta.gemBranches[g]);
  const gemNames = (gems: string[]) => gems.map((g) => meta.gemBranches[g] ?? g);
  const lines: Array<{ label: string; text: string[] }> = [
    {
      label: compareSetLabels.gems,
      text: [
        sets.gems.onlyA.length ? onlyText(a.name, compareVerbs.gems, gemNames(sets.gems.onlyA), "gem") : "",
        sets.gems.onlyB.length ? onlyText(b.name, compareVerbs.gems, gemNames(sets.gems.onlyB), "gem") : "",
        neither.length ? compareNone.gems(neither) : "",
      ],
    },
    {
      label: compareSetLabels.uniques,
      text: [
        sets.uniques.onlyA.length ? onlyText(a.name, compareVerbs.uniques, sets.uniques.onlyA) : "",
        sets.uniques.onlyB.length ? onlyText(b.name, compareVerbs.uniques, sets.uniques.onlyB) : "",
      ],
    },
    {
      label: compareSetLabels.gods,
      text: [compareGods(a.name, b.name, sets.godsChampioned.onlyA, sets.godsChampioned.onlyB, sets.godsChampioned.both)],
    },
    {
      label: compareSetLabels.exploration,
      text: [
        sets.branches.onlyA.length ? onlyText(a.name, compareVerbs.branches, sets.branches.onlyA.map(branchName)) : "",
        sets.branches.onlyB.length ? onlyText(b.name, compareVerbs.branches, sets.branches.onlyB.map(branchName)) : "",
        sets.branchEnds.onlyA.length ? onlyText(a.name, compareVerbs.branchEnds, sets.branchEnds.onlyA.map(branchName)) : "",
        sets.branchEnds.onlyB.length ? onlyText(b.name, compareVerbs.branchEnds, sets.branchEnds.onlyB.map(branchName)) : "",
        sets.runes.onlyA.length ? onlyText(a.name, compareVerbs.runes, sets.runes.onlyA, "rune") : "",
        sets.runes.onlyB.length ? onlyText(b.name, compareVerbs.runes, sets.runes.onlyB, "rune") : "",
      ],
    },
    {
      label: compareSetLabels.comboRecords,
      text: [
        [
          a.comboHighScores.length ? heldBy(a.name, a.comboHighScores.map((c) => c.char)) : "",
          b.comboHighScores.length ? heldBy(b.name, b.comboHighScores.map((c) => c.char)) : "",
        ]
          .filter(Boolean)
          .join(" "),
      ],
    },
  ];
  return (
    <dl className="space-y-4 text-sm">
      {lines.map((line) => {
        const text = line.text.filter(Boolean);
        return (
          <div key={line.label}>
            <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{line.label}</dt>
            <dd className="mt-1 text-foreground">{text.length ? text.join(" ") : compareNone.same}</dd>
          </div>
        );
      })}
    </dl>
  );
}
