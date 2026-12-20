import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Users } from "lucide-react";
import {
  clanContributions,
  COLLECTION_KEYS,
  memberAwards,
  type ClanAttribution,
  type PlayerRecord,
  type TournamentMeta,
} from "dcss-tournament-parser";
import { PageWrapper } from "@/components/page-wrapper";
import { PageHeader } from "@/components/page-header";
import { Section } from "@/components/tournament/section";
import { MorgueLink } from "@/components/tournament/morgue-link";
import { TierPips } from "@/components/tournament/banner-grid";
import { TrackView } from "@/components/tournament/track-view";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getClan, getMeta, getPlayer } from "@/lib/tournament/data";
import { bannerName, categoryLabel } from "@/lib/tournament/view";
import { tournamentLink, tournamentPlayerLink } from "@/lib/links";
import {
  attributionLabels,
  attributionValue,
  awardText,
  branchName,
  captainLabel,
  categoryRankText,
  collectionLabels,
  comboRecordsLine,
  compareTableHeads,
  formatGameDate,
  formatNumber,
  gemLabel,
  memberCardStats,
  outcomeText,
  pointsText,
  sectionNotes,
  sectionTitles,
  tournamentCopy,
  winningCharsLine,
} from "@/lib/tournament-copy";

interface ClanPageProps {
  params: Promise<{ version: string; slug: string }>;
}

export function generateStaticParams(): Array<{ version: string; slug: string }> {
  return [];
}

export async function generateMetadata({ params }: ClanPageProps): Promise<Metadata> {
  const { version, slug } = await params;
  const clan = await getClan(version, slug);
  if (!clan) return {};
  return {
    title: `${clan.name} | DCSS ${version} Tournament | Crawl Crawler`,
    description: `${clan.name} in the DCSS ${version} tournament: ${formatNumber(clan.score)} points, what each member brought.`,
  };
}

/** A member's name, linked when they have a page. */
function MemberName({ name, href }: { name: string; href?: string }) {
  return href ? (
    <Link href={href} className="text-foreground hover:underline">
      {name}
    </Link>
  ) : (
    <span className="text-foreground">{name}</span>
  );
}

/** Display an item of a collection: gems get their branch, branch abbreviations their name. */
function itemLabel(key: (typeof COLLECTION_KEYS)[number], item: string, meta: TournamentMeta): string {
  if (key === "gems") return gemLabel(item, meta.gemBranches[item]);
  if (key === "branchesEntered" || key === "branchEnds") return branchName(item);
  return item;
}

export default async function TournamentClanPage({ params }: ClanPageProps) {
  const { version, slug } = await params;
  const [meta, clan] = await Promise.all([getMeta(version), getClan(version, slug)]);
  if (!meta || !clan) notFound();

  // Captain first, then alphabetical. Members without a page still appear by name.
  const ordered = [...clan.members].sort((x, y) =>
    x.slug === clan.captain.slug ? -1 : y.slug === clan.captain.slug ? 1 : x.name.localeCompare(y.name, "en", { sensitivity: "base" }),
  );
  const loaded = await Promise.all(ordered.map((m) => getPlayer(version, m.slug)));
  const records = loaded.filter((p): p is PlayerRecord => p !== null);
  const recordBySlug = new Map(records.map((p) => [p.slug, p]));
  const nameOf = (memberSlug: string) => ordered.find((m) => m.slug === memberSlug)?.name ?? memberSlug;
  const contributions = clanContributions(records);
  const awards = new Map(memberAwards(clan, records).map((a) => [a.slug, a]));

  const bests = clan.attributions.filter((a) => a.kind !== "combo-high-score");
  const combos = clan.attributions.filter((a) => a.kind === "combo-high-score");
  const winning = clan.categories.find((c) => c.id === "winning");

  const member = (memberSlug: string | undefined, fallback: string) => (
    <MemberName
      name={memberSlug ? nameOf(memberSlug) : fallback}
      href={memberSlug && recordBySlug.has(memberSlug) ? tournamentPlayerLink(memberSlug, version) : undefined}
    />
  );

  const credited = (a: ClanAttribution) =>
    a.memberSlugs.length > 0
      ? a.memberSlugs.map((s, i) => (
          <span key={s}>
            {i > 0 && ", "}
            {member(s, s)}
          </span>
        ))
      : a.names.join(", ");

  return (
    <PageWrapper>
      <TrackView event="tournament_clan_loaded" params={{ page: "tournament_clan", result: String(clan.members.length) }} />
      <PageHeader
        title={clan.name}
        subtitle={tournamentCopy.clanSubtitle(version)}
        icon={Users}
        variant="gold"
        action={
          <Link href={tournamentLink(version)} className="text-xs text-muted-foreground hover:text-foreground">
            {tournamentCopy.landingTitle(version)}
          </Link>
        }
      />

      <div className="space-y-6">
        <div className="rounded-xl border border-border border-t-4 border-t-gold bg-card/60 p-5 sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-4xl font-bold text-gold sm:text-5xl">{formatNumber(clan.score)}</span>
              <span className="text-sm text-muted-foreground">{tournamentCopy.pointsUnit}</span>
            </div>
            <span className="text-sm text-muted-foreground">{tournamentCopy.clanRankLine(clan.rank, clan.rankOf)}</span>
          </div>
          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm">
            {ordered.map((m) => (
              <span key={m.slug}>
                {member(m.slug, m.name)}
                {m.slug === clan.captain.slug && <span className="ml-1 text-xs text-muted-foreground">({captainLabel})</span>}
              </span>
            ))}
          </div>
        </div>

        <Section title={sectionTitles.clanResults}>
          <ul className="grid gap-x-8 gap-y-1.5 text-sm sm:grid-cols-2">
            {clan.categories.map((c) => (
              <li key={c.id} className="flex items-baseline justify-between gap-3">
                <span className="text-muted-foreground">{categoryLabel(c.id)}</span>
                <span className="text-right">
                  <span className="font-mono text-foreground">{outcomeText(c.id, c.outcome)}</span>
                  {c.points !== undefined && <span className="ml-2 font-mono text-xs text-muted-foreground">{pointsText(c.points)}</span>}
                  {c.rank !== undefined && <span className="ml-2 text-xs text-muted-foreground/70">{categoryRankText(c.rank)}</span>}
                </span>
              </li>
            ))}
          </ul>
        </Section>

        {(bests.length > 0 || combos.length > 0) && (
          <Section title={sectionTitles.clanBest} note={sectionNotes.clanBestNote}>
            <ul className="space-y-2 text-sm">
              {bests.map((a) => (
                <li key={a.kind} className="flex flex-wrap items-baseline gap-x-2">
                  <span className="w-44 shrink-0 text-muted-foreground">{attributionLabels[a.kind]}</span>
                  <span>{credited(a)}</span>
                  <MorgueLink url={a.morgue} className="font-mono text-xs text-muted-foreground hover:text-foreground hover:underline">
                    {attributionValue(a.kind, a.value)}
                  </MorgueLink>
                </li>
              ))}
              {combos.length > 0 && (
                <li className="flex flex-wrap items-baseline gap-x-2">
                  <span className="w-44 shrink-0 text-muted-foreground">{comboRecordsLine(combos.length)}</span>
                  <span className="flex flex-wrap gap-x-3 gap-y-1">
                    {combos.map((a) => (
                      <span key={`${a.char}-${a.morgue}`}>
                        <MorgueLink url={a.morgue} className={a.won ? "font-mono font-semibold text-foreground hover:underline" : "font-mono text-foreground hover:underline"}>
                          {a.char}
                        </MorgueLink>{" "}
                        <span className="text-xs text-muted-foreground">({credited(a)})</span>
                      </span>
                    ))}
                  </span>
                </li>
              )}
            </ul>
          </Section>
        )}

        {records.length > 1 && (
          <Section title={sectionTitles.clanOnly} note={sectionNotes.clanOnly}>
            <div className="grid gap-4 md:grid-cols-2">
              {records.map((p) => {
                const lone = contributions.banners.filter((b) => b.holders.length === 1 && b.holders[0] === p.slug);
                const groups = COLLECTION_KEYS.map((key) => ({ key, items: contributions.collections[key].solo[p.slug] ?? [] })).filter(
                  (g) => g.items.length > 0,
                );
                return (
                  <div key={p.slug} className="rounded-lg border border-border bg-secondary/20 px-4 py-3">
                    {member(p.slug, p.name)}
                    {groups.length === 0 && lone.length === 0 ? (
                      <p className="mt-2 text-xs text-muted-foreground">{sectionNotes.clanOnlyNone}</p>
                    ) : (
                      <dl className="mt-2 space-y-2 text-sm">
                        {groups.map((g) => (
                          <div key={g.key}>
                            <dt className="text-xs text-muted-foreground">{collectionLabels[g.key]}</dt>
                            <dd className="text-foreground">{g.items.map((item) => itemLabel(g.key, item, meta)).join(", ")}</dd>
                          </div>
                        ))}
                        {lone.length > 0 && (
                          <div>
                            <dt className="text-xs text-muted-foreground">{collectionLabels.banners}</dt>
                            <dd className="flex flex-wrap gap-x-3 gap-y-1 text-foreground">
                              {lone.map((b) => (
                                <span key={b.bannerId} className="inline-flex items-center gap-1.5">
                                  {bannerName(meta, b.bannerId)} <TierPips tier={b.tier} />
                                </span>
                              ))}
                            </dd>
                          </div>
                        )}
                      </dl>
                    )}
                  </div>
                );
              })}
            </div>
          </Section>
        )}

        {records.length > 1 && (
          <Section title={sectionTitles.clanShared}>
            <dl className="grid gap-3 text-xs sm:grid-cols-2">
              {COLLECTION_KEYS.filter((key) => contributions.collections[key].shared.length > 0).map((key) => (
                <div key={key}>
                  <dt className="text-muted-foreground">{collectionLabels[key]}</dt>
                  <dd className="text-muted-foreground/80">
                    {contributions.collections[key].shared.map((item) => itemLabel(key, item, meta)).join(", ")}
                  </dd>
                </div>
              ))}
              {contributions.banners.some((b) => b.holders.length > 1) && (
                <div>
                  <dt className="text-muted-foreground">{collectionLabels.banners}</dt>
                  <dd className="text-muted-foreground/80">
                    {contributions.banners
                      .filter((b) => b.holders.length > 1)
                      .map((b) => bannerName(meta, b.bannerId))
                      .join(", ")}
                  </dd>
                </div>
              )}
            </dl>
          </Section>
        )}

        <Section title={sectionTitles.clanMembers}>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {ordered.map((m) => {
              const p = recordBySlug.get(m.slug);
              const award = awards.get(m.slug);
              const text = award ? awardText[award.award] : null;
              const chars = p ? [...new Set(p.wonGames.map((g) => g.char))] : [];
              return (
                <li key={m.slug} className="rounded-lg border border-border bg-secondary/20 px-4 py-3">
                  <div className="flex items-baseline justify-between gap-2">
                    {member(m.slug, m.name)}
                    {m.slug === clan.captain.slug && <span className="text-xs text-muted-foreground">{captainLabel}</span>}
                  </div>
                  {p ? (
                    <>
                      <div className="mt-1 font-mono text-xs text-muted-foreground">{memberCardStats(p.score, p.wins)}</div>
                      {text && award && (
                        <div className="mt-2">
                          <div className="text-xs font-semibold uppercase tracking-wide text-gold">{text.title}</div>
                          <div className="text-sm text-foreground">
                            {text.body(award.value, award.categoryId ? categoryLabel(award.categoryId) : undefined)}
                          </div>
                        </div>
                      )}
                      <div className="mt-2 text-xs text-muted-foreground">{winningCharsLine(chars)}</div>
                    </>
                  ) : (
                    <div className="mt-1 text-xs text-muted-foreground">{sectionNotes.noMemberRecord}</div>
                  )}
                </li>
              );
            })}
          </ul>
          {winning?.outcome && <p className="mt-3 text-xs text-muted-foreground">{sectionNotes.clanWinning(outcomeText("winning", winning.outcome))}</p>}
        </Section>

        {clan.wins.length > 0 && (
          <Section title={sectionTitles.clanWins}>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{compareTableHeads.player}</TableHead>
                  <TableHead>{compareTableHeads.character}</TableHead>
                  <TableHead>{compareTableHeads.god}</TableHead>
                  <TableHead className="text-right">{compareTableHeads.score}</TableHead>
                  <TableHead className="text-right">{compareTableHeads.turns}</TableHead>
                  <TableHead className="text-right">{compareTableHeads.date}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {clan.wins.map((g, i) => (
                  <TableRow key={`${g.morgue ?? g.date}-${i}`}>
                    <TableCell>
                      {member(g.playerSlug, "")}
                    </TableCell>
                    <TableCell className="font-mono font-semibold">{g.char}</TableCell>
                    <TableCell className="text-muted-foreground">{g.god ?? ""}</TableCell>
                    <TableCell className="text-right font-mono">
                      <MorgueLink url={g.morgue} className="underline decoration-border underline-offset-2 hover:decoration-foreground">
                        {formatNumber(g.score)}
                      </MorgueLink>
                    </TableCell>
                    <TableCell className="text-right font-mono text-muted-foreground">{formatNumber(g.turns)}</TableCell>
                    <TableCell className="text-right text-muted-foreground">{formatGameDate(g.date)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Section>
        )}

        <p className="text-xs text-muted-foreground">{tournamentCopy.sourceLine(meta.lastUpdated)}</p>
      </div>
    </PageWrapper>
  );
}
