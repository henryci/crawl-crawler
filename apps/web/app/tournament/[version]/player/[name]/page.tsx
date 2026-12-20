import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Trophy } from "lucide-react";
import { highlights, rareFeats, strongestCategories, withinReach } from "dcss-tournament-parser";
import { PageWrapper } from "@/components/page-wrapper";
import { PageHeader } from "@/components/page-header";
import { Section } from "@/components/tournament/section";
import { PlayerCard } from "@/components/tournament/player-card";
import { CategoryBars, barScale } from "@/components/tournament/category-bars";
import { CollectionGrid } from "@/components/tournament/collection-grid";
import { BannerGrid } from "@/components/tournament/banner-grid";
import { WinsTable } from "@/components/tournament/wins-table";
import { MorgueLink } from "@/components/tournament/morgue-link";
import { PlayerSearch } from "@/components/tournament/player-search";
import { TrackView } from "@/components/tournament/track-view";
import { getClan, getMeta, getPlayer, getRarity } from "@/lib/tournament/data";
import { topPercent } from "@/lib/tournament/percentile";
import {
  bannerName,
  categoryLabel,
  collectionItems,
  distinctChars,
  featLine,
  gemItems,
  hasPublishedPoints,
  playerBarRows,
  universe,
} from "@/lib/tournament/view";
import { tournamentCompareLink, tournamentLink } from "@/lib/links";
import {
  categoryRankText,
  collectionLabels,
  formatNumber,
  highlightText,
  outcomeText,
  pointsText,
  sectionNotes,
  sectionTitles,
  tournamentCopy,
  uniquesSummary,
  withinReachText,
} from "@/lib/tournament-copy";

interface PlayerPageProps {
  params: Promise<{ version: string; name: string }>;
}

/** Pages render on first request and are then cached; none are built ahead of time. */
export function generateStaticParams(): Array<{ version: string; name: string }> {
  return [];
}

export async function generateMetadata({ params }: PlayerPageProps): Promise<Metadata> {
  const { version, name } = await params;
  const player = await getPlayer(version, name);
  if (!player) return {};
  return {
    title: `${player.name} | DCSS ${version} Tournament | Crawl Crawler`,
    description: `${player.name}'s DCSS ${version} tournament: ${formatNumber(player.score)} points, ${formatNumber(player.wins)} wins.`,
  };
}

export default async function TournamentPlayerPage({ params }: PlayerPageProps) {
  const { version, name } = await params;
  const [meta, player, rarity] = await Promise.all([getMeta(version), getPlayer(version, name), getRarity(version)]);
  if (!meta || !player || !rarity) notFound();
  const clan = player.clan ? await getClan(version, player.clan.slug) : null;
  // Only clanmates with a page of their own can be compared.
  const others = (clan?.members ?? []).filter((m) => m.slug !== player.slug);
  const otherRecords = await Promise.all(others.map((m) => getPlayer(version, m.slug)));
  const clanmates = others.filter((_, i) => otherRecords[i] !== null);

  const pct = topPercent(player, meta);
  const moments = highlights(player, rarity);
  const strongest = strongestCategories(player);
  const feats = rareFeats(player, rarity);
  const nextSteps = withinReach(player, meta, rarity);
  const showPoints = hasPublishedPoints(player);
  const bars = playerBarRows(player, meta);
  const scale = barScale(player.categories.map((c) => c.points));

  return (
    <PageWrapper>
      <TrackView event="tournament_player_loaded" params={{ page: "tournament_player", result: player.wins > 0 ? "winner" : "no_wins" }} />
      <PageHeader
        title={player.name}
        subtitle={tournamentCopy.playerSubtitle(version)}
        icon={Trophy}
        variant="gold"
        action={
          <Link href={tournamentLink(version)} className="text-xs text-muted-foreground hover:text-foreground">
            {tournamentCopy.landingTitle(version)}
          </Link>
        }
      />

      <div className="space-y-6">
        <PlayerCard player={player} meta={meta} version={version}>
          <div className="mt-4 space-y-1 border-t border-border pt-3 text-sm text-muted-foreground">
            {pct !== null && (
              <p>
                <span className="font-semibold text-foreground">{tournamentCopy.topPercent(pct)}</span>
                <span className="ml-2 text-xs">{tournamentCopy.scoredLine(meta.playersScored)}</span>
              </p>
            )}
            {meta.previousVersion && (
              <p>
                {player.previous
                  ? tournamentCopy.previousLine(player.previous.version, player.previous.rank, player.previous.score, player.rank, player.score)
                  : tournamentCopy.previousAbsent(meta.previousVersion)}
              </p>
            )}
          </div>
        </PlayerCard>

        <Section title={sectionTitles.highlights}>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {moments.map((h, i) => {
              const text = highlightText(h, (f) => featLine(f, meta));
              const morgue = "morgue" in h ? h.morgue : undefined;
              return (
                <li key={`${h.kind}-${i}`} className="rounded-lg border border-border bg-secondary/20 px-4 py-3">
                  <div className="text-xs font-semibold uppercase tracking-wide text-gold">{text.title}</div>
                  <div className="mt-1 text-sm text-foreground">
                    {morgue ? (
                      <MorgueLink url={morgue} className="hover:underline">
                        {text.body}
                      </MorgueLink>
                    ) : (
                      text.body
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </Section>

        {strongest.length > 0 && (
          <Section title={sectionTitles.strongest}>
            <ul className="grid gap-3 sm:grid-cols-3">
              {strongest.map((c) => (
                <li key={c.id} className="rounded-lg border border-border bg-secondary/20 px-4 py-3">
                  <div className="text-sm font-semibold text-foreground">{categoryLabel(c.id)}</div>
                  <div className="mt-1 font-mono text-lg text-gold">{outcomeText(c.id, c.outcome)}</div>
                  <div className="text-xs text-muted-foreground">
                    {categoryRankText(c.rank ?? 0)}
                    {c.points !== undefined && ` · ${pointsText(c.points)}`}
                  </div>
                </li>
              ))}
            </ul>
          </Section>
        )}

        {showPoints ? (
          <Section title={sectionTitles.points} note={sectionNotes.points(scale > 10_000)}>
            <CategoryBars rows={bars} scale={scale} />
          </Section>
        ) : (
          <Section title={sectionTitles.points} note={sectionNotes.pointsMissing}>
            <ul className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
              {player.categories.map((c) => (
                <li key={c.id} className="flex justify-between gap-2">
                  <span className="text-muted-foreground">{categoryLabel(c.id)}</span>
                  <span className="font-mono text-foreground">{outcomeText(c.id, c.outcome)}</span>
                </li>
              ))}
            </ul>
          </Section>
        )}

        <Section title={sectionTitles.collections} note={sectionNotes.collections}>
          <div className="space-y-6">
            <div>
              <h3 className="mb-2 text-sm font-semibold text-foreground">{collectionLabels.banners}</h3>
              <BannerGrid banners={meta.banners} tiers={player.banners} />
            </div>
            <CollectionGrid title={collectionLabels.gems} items={gemItems(player, meta)} summary={`${player.gems.length} / ${Object.keys(meta.gemBranches).length}`} />
            <div className="grid gap-6 lg:grid-cols-2">
              <CollectionGrid
                title={collectionLabels.godsChampioned}
                items={collectionItems(universe(rarity.godsChampioned), player.godsChampioned)}
                summary={String(player.godsChampioned.length)}
              />
              <CollectionGrid
                title={collectionLabels.godsWon}
                items={collectionItems(universe(rarity.godsWon, ["No God"]), player.godsWon.filter((g) => g !== "No God"))}
                summary={String(player.godsWon.filter((g) => g !== "No God").length)}
              />
            </div>
            <CollectionGrid title={collectionLabels.runes} items={collectionItems(meta.runes, player.runes)} summary={`${player.runes.length} / ${meta.runes.length}`} />
            <div className="grid gap-6 lg:grid-cols-2">
              <CollectionGrid
                title={collectionLabels.branchesEntered}
                items={collectionItems(universe(rarity.branches), player.branchesEntered)}
                summary={String(player.branchesEntered.length)}
              />
              <CollectionGrid
                title={collectionLabels.branchEnds}
                items={collectionItems(universe(rarity.branchEnds), player.branchEnds)}
                summary={String(player.branchEnds.length)}
              />
            </div>
            <CollectionGrid
              title={collectionLabels.uniques}
              items={collectionItems(universe(rarity.uniques), player.uniques)}
              summary={uniquesSummary(player.uniques.length, player.ghosts)}
            />
          </div>
        </Section>

        {feats.length > 0 && (
          <Section title={sectionTitles.rareFeats} note={sectionNotes.rareFeats(rarity.players)}>
            <ul className="space-y-1.5 text-sm">
              {feats.map((f) => (
                <li key={`${f.kind}-${f.item}`} className="text-foreground">
                  {featLine(f, meta)}
                </li>
              ))}
            </ul>
          </Section>
        )}

        <Section
          title={sectionTitles.wins}
          aside={player.wins > 0 ? sectionNotes.wins(player.wins, distinctChars(player)) : undefined}
        >
          {player.wonGames.length > 0 ? <WinsTable wins={player.wonGames} /> : <p className="text-sm text-muted-foreground">{sectionNotes.noWins}</p>}
        </Section>

        {nextSteps.length > 0 && (
          <Section title={sectionTitles.withinReach} note={sectionNotes.withinReach}>
            <ul className="grid gap-3 sm:grid-cols-3">
              {nextSteps.map((step, i) => {
                const text = withinReachText(step, step.kind === "banner" ? bannerName(meta, step.bannerId) : undefined);
                return (
                  <li key={i} className="rounded-lg border border-border bg-secondary/20 px-4 py-3">
                    <div className="text-sm font-semibold text-foreground">{text.title}</div>
                    <p className="mt-1 text-xs text-muted-foreground">{text.body}</p>
                  </li>
                );
              })}
            </ul>
          </Section>
        )}

        <Section title={sectionTitles.compare}>
          <PlayerSearch version={version} source="tournament_player" compareWith={player.slug} className="max-w-md" />
          {clanmates.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
              <span className="text-muted-foreground">{sectionTitles.compareClanmates}:</span>
              {clanmates.map((m) => (
                <Link
                  key={m.slug}
                  href={tournamentCompareLink(player.slug, m.slug, version)}
                  className="rounded border border-border px-2 py-0.5 text-foreground hover:bg-secondary/50"
                >
                  {m.name}
                </Link>
              ))}
            </div>
          )}
        </Section>

        <p className="text-xs text-muted-foreground">{tournamentCopy.sourceLine(meta.lastUpdated)}</p>
      </div>
    </PageWrapper>
  );
}
