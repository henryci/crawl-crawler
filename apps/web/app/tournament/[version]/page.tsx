import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Trophy } from "lucide-react";
import { PageWrapper } from "@/components/page-wrapper";
import { PageHeader } from "@/components/page-header";
import { Section } from "@/components/tournament/section";
import { PlayerSearch } from "@/components/tournament/player-search";
import { ComparePicker } from "@/components/tournament/compare-picker";
import { PlayerList } from "@/components/tournament/player-list";
import { getIndex, getMeta, TOURNAMENT_VERSIONS } from "@/lib/tournament/data";
import { tournamentClanLink } from "@/lib/links";
import { formatNumber, tournamentCopy } from "@/lib/tournament-copy";

/** Players shown before "Show more"; the rest load from index.json on request. */
const TOP_PLAYERS = 30;

interface LandingProps {
  params: Promise<{ version: string }>;
}

export function generateStaticParams(): Array<{ version: string }> {
  return TOURNAMENT_VERSIONS.map((version) => ({ version }));
}

export async function generateMetadata({ params }: LandingProps): Promise<Metadata> {
  const { version } = await params;
  return {
    title: `${tournamentCopy.landingTitle(version)} | Crawl Crawler`,
    description: tournamentCopy.landingSubtitle,
  };
}

export default async function TournamentLandingPage({ params }: LandingProps) {
  const { version } = await params;
  const [meta, index] = await Promise.all([getMeta(version), getIndex(version)]);
  if (!meta || !index) notFound();
  const clans = [...index.clans].sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name));
  const topPlayers = [...index.players].sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name)).slice(0, TOP_PLAYERS);
  const clanNames = Object.fromEntries(index.clans.map((c) => [c.slug, c.name]));

  return (
    <PageWrapper>
      <PageHeader title={tournamentCopy.landingTitle(version)} subtitle={tournamentCopy.landingSubtitle} icon={Trophy} variant="gold" />
      <div className="space-y-6">
        <Section title={tournamentCopy.sectionPlayers} note={tournamentCopy.scoredLine(meta.playersScored)}>
          <PlayerSearch version={version} source="tournament_landing" className="mb-5 max-w-md" />
          <PlayerList version={version} top={topPlayers} total={index.players.length} clanNames={clanNames} />
        </Section>

        <Section title={tournamentCopy.sectionCompare}>
          <ComparePicker version={version} source="tournament_landing" />
        </Section>

        <Section title={tournamentCopy.sectionClans}>
          <ol className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2 lg:grid-cols-3">
            {clans.map((clan) => (
              <li key={clan.slug} className="flex items-baseline gap-2">
                <span className="w-8 shrink-0 text-right font-mono text-xs text-muted-foreground">{clan.rank}</span>
                <Link href={tournamentClanLink(clan.slug, version)} className="truncate text-foreground hover:underline">
                  {clan.name}
                </Link>
                <span className="ml-auto shrink-0 font-mono text-xs text-muted-foreground">{formatNumber(clan.score)}</span>
              </li>
            ))}
          </ol>
        </Section>

        <p className="text-xs text-muted-foreground">{tournamentCopy.sourceLine(meta.lastUpdated)}</p>
      </div>
    </PageWrapper>
  );
}
