/**
 * Turn parsed tournament pages into the JSON records apps/web reads.
 *
 * Pure: no I/O. `parseSnapshot` reads pages through a callback, `assemble`
 * joins them. Zero-score players, removed accounts and opted-out players get
 * no record and no index entry; removed accounts still count in the totals.
 */
import { formatDuration, parseNumber } from './html.js';
import { ALL_RUNES, CATEGORIES, GEM_BRANCHES, normalizeGod, type CategoryId } from './categories.js';
import { parseAllPlayersRanks, parseTeams } from './pages/ranks.js';
import {
  parseBannerCollection,
  parseBestHighScore,
  parseComboHighScores,
  parseComboScoreboard,
  parseExploration,
  parseFastestRealTimeWin,
  parseGemCollection,
  parseLowestTurncountWin,
  parseNemelexChoice,
  parsePiety,
  parseStreakLength,
  parseUniqueHarvesting,
  parseWinRate,
  parseZigguratDiving,
} from './pages/rankings.js';
import { parseClanPage, parsePlayerPage } from './pages/entities.js';
import type {
  BannerMeta,
  ClanAttribution,
  ClanPage,
  ClanRecord,
  ComboScoreboard,
  GameRow,
  PageResult,
  PlayerCategory,
  PlayerPage,
  PlayerRecord,
  RankedRow,
  Rarity,
  RecordGame,
  TournamentIndex,
  TournamentMeta,
  WinGameRow,
  WonGame,
} from './types.js';

type Rows<T> = PageResult<RankedRow<T>>;
type Unwrap<F> = F extends (html: string) => PageResult<RankedRow<infer T>> ? T : never;

export interface SnapshotPages {
  version: string;
  sourceUrl: string;
  ranks: ReturnType<typeof parseAllPlayersRanks>;
  teams: ReturnType<typeof parseTeams>;
  individual: {
    winRate: Rows<Unwrap<typeof parseWinRate>>;
    exploration: Rows<Unwrap<typeof parseExploration>>;
    piety: Rows<Unwrap<typeof parsePiety>>;
    uniques: Rows<Unwrap<typeof parseUniqueHarvesting>>;
    streaks: Rows<Unwrap<typeof parseStreakLength>>;
    nemelex: Rows<Unwrap<typeof parseNemelexChoice>>;
    combos: Rows<Unwrap<typeof parseComboHighScores>>;
    bestScore: Rows<WinGameRow>;
    lowestTurns: Rows<WinGameRow>;
    fastest: Rows<WinGameRow>;
    ziggurat: Rows<Unwrap<typeof parseZigguratDiving>>;
    gems: Rows<Unwrap<typeof parseGemCollection>>;
    banners: Rows<Unwrap<typeof parseBannerCollection>>;
  };
  clan: {
    exploration: Rows<Unwrap<typeof parseExploration>>;
    piety: Rows<Unwrap<typeof parsePiety>>;
    uniques: Rows<Unwrap<typeof parseUniqueHarvesting>>;
    streaks: Rows<Unwrap<typeof parseStreakLength>>;
    nemelex: Rows<Unwrap<typeof parseNemelexChoice>>;
    combos: Rows<Unwrap<typeof parseComboHighScores>>;
    bestScore: Rows<WinGameRow>;
    lowestTurns: Rows<WinGameRow>;
    fastest: Rows<WinGameRow>;
    ziggurat: Rows<Unwrap<typeof parseZigguratDiving>>;
    gems: Rows<Unwrap<typeof parseGemCollection>>;
    banners: Rows<Unwrap<typeof parseBannerCollection>>;
  };
  scoreboard: ComboScoreboard;
  /** Player pages by slug; null when the page was a 404. Missing keys were not downloaded. */
  playerPages: Map<string, PlayerPage | null>;
  clanPages: Map<string, ClanPage | null>;
}

/**
 * Reads a page by file name relative to the version root, e.g.
 * `piety.html` or `players/henryci.html`. Returns null for a 404 and
 * undefined when the page was not downloaded.
 */
export type PageReader = (file: string) => string | null | undefined;

export function parseSnapshot(version: string, sourceUrl: string, read: PageReader): SnapshotPages {
  const must = (file: string): string => {
    const html = read(file);
    if (typeof html !== 'string') throw new Error(`Page not available: ${file}`);
    return html;
  };
  const ranks = parseAllPlayersRanks(must('all-players-ranks.html'));
  const teams = parseTeams(must('teams.html'));
  const playerPages = new Map<string, PlayerPage | null>();
  for (const row of ranks.rows) {
    const html = read(`players/${row.slug}.html`);
    if (html === undefined) continue;
    playerPages.set(row.slug, html === null ? null : parsePlayerPage(html));
  }
  const clanPages = new Map<string, ClanPage | null>();
  for (const row of teams.rows) {
    const html = read(`clans/${row.slug}.html`);
    if (html === undefined) continue;
    clanPages.set(row.slug, html === null ? null : parseClanPage(html));
  }
  return {
    version,
    sourceUrl,
    ranks,
    teams,
    individual: {
      winRate: parseWinRate(must('win-rate.html')),
      exploration: parseExploration(must('exploration.html')),
      piety: parsePiety(must('piety.html')),
      uniques: parseUniqueHarvesting(must('unique-harvesting.html')),
      streaks: parseStreakLength(must('streak-length.html')),
      nemelex: parseNemelexChoice(must('nemelex-choice.html')),
      combos: parseComboHighScores(must('combo-high-scores.html')),
      bestScore: parseBestHighScore(must('best-high-score.html')),
      lowestTurns: parseLowestTurncountWin(must('lowest-turncount-win.html')),
      fastest: parseFastestRealTimeWin(must('fastest-real-time-win.html')),
      ziggurat: parseZigguratDiving(must('ziggurat-diving.html')),
      gems: parseGemCollection(must('gem-collection.html')),
      banners: parseBannerCollection(must('banner-collection.html')),
    },
    clan: {
      exploration: parseExploration(must('clan-exploration.html')),
      piety: parsePiety(must('clan-piety.html')),
      uniques: parseUniqueHarvesting(must('clan-unique-harvesting.html')),
      streaks: parseStreakLength(must('clan-streak-length.html')),
      nemelex: parseNemelexChoice(must('clan-nemelex-choice.html')),
      combos: parseComboHighScores(must('clan-combo-high-scores.html')),
      bestScore: parseBestHighScore(must('clan-best-high-score.html')),
      lowestTurns: parseLowestTurncountWin(must('clan-low-turncount-win.html')),
      fastest: parseFastestRealTimeWin(must('clan-fastest-real-time-win.html')),
      ziggurat: parseZigguratDiving(must('clan-ziggurat-diving.html')),
      gems: parseGemCollection(must('clan-gem-collection.html')),
      banners: parseBannerCollection(must('clan-banner-collection.html')),
    },
    scoreboard: parseComboScoreboard(must('combo-scoreboard.html')),
    playerPages,
    clanPages,
  };
}

export interface AssembleOptions {
  /** The previous tournament's overview, for the "since last time" line. */
  previous?: { version: string; ranks: ReturnType<typeof parseAllPlayersRanks> };
  /** Slugs of players who asked not to have a page. */
  excluded?: string[];
}

export interface AssembledSnapshot {
  meta: TournamentMeta;
  index: TournamentIndex;
  players: PlayerRecord[];
  clans: ClanRecord[];
  rarity: Rarity;
  report: {
    zeroScoreDropped: number;
    removedRows: number;
    excluded: number;
    playerPage404: string[];
    absentFromWinRate: string[];
    winCountMismatch: Array<{ slug: string; wonGames: number; winRate: number }>;
  };
}

function bySlug<T extends { slug: string }>(rows: T[]): Map<string, T> {
  return new Map(rows.map((r) => [r.slug, r]));
}

export function bannerId(god: string): string {
  return normalizeGod(god)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function latest(stamps: Array<string | null>): string | null {
  return stamps.filter((s): s is string => Boolean(s)).sort().at(-1) ?? null;
}

/** Map a ranking row column name (`Exploration`) to a category id via the site labels. */
function rankValue(values: Record<string, string | null>, label: string): string | null {
  const key = Object.keys(values).find((k) => k.toLowerCase() === label.toLowerCase());
  return key ? values[key] : null;
}

/** Outcome as the player page prints it, rebuilt from the overview when the page is missing. */
function outcomeFromRanks(id: CategoryId, raw: string | null, maxValue: number | undefined): string | null {
  if (raw === null) return null;
  if (id === 'fastest-real-time-win') {
    const seconds = parseNumber(raw);
    return seconds === null ? raw : formatDuration(seconds);
  }
  return maxValue !== undefined ? `${raw}/${maxValue}` : raw;
}

function toWonGame(g: GameRow): WonGame {
  return { char: g.char, god: g.god, score: g.score, xl: g.xl, turns: g.turns, date: g.date, server: g.server, morgue: g.morgue };
}

function recordGame(row: WinGameRow | undefined, games: GameRow[]): RecordGame | undefined {
  if (!row) return undefined;
  const match = row.morgue ? games.find((g) => g.morgue === row.morgue) : undefined;
  return {
    char: match?.char ?? '',
    species: row.species || undefined,
    background: row.background || undefined,
    value: row.value,
    morgue: row.morgue,
  };
}

export function assemble(pages: SnapshotPages, options: AssembleOptions = {}): AssembledSnapshot {
  const { ranks, teams, individual: ind, clan: cl } = pages;
  const excluded = new Set((options.excluded ?? []).map((s) => s.toLowerCase()));

  // Banner definitions come from the first complete player page.
  const firstBannerPage = [...pages.playerPages.values()].find((p) => p && p.banners.length >= 25);
  const banners: BannerMeta[] = (firstBannerPage?.banners ?? []).map(({ god, name, tiers }) => ({
    id: bannerId(god),
    god,
    name,
    tiers,
  }));

  const maxValueByLabel = new Map(ranks.categories.map((c) => [c.name.toLowerCase(), c.max]));
  const categoryMeta = CATEGORIES.map((c) => ({
    id: c.id,
    label: c.label,
    maxPoints: c.maxPoints,
    page: c.page,
    clanPage: c.clanPage,
    maxValue: maxValueByLabel.get(c.label.toLowerCase()) ?? undefined,
  }));

  // Totals count every scored row, removed accounts included.
  const allScores = [...ranks.rows.map((r) => r.score), ...ranks.removedScores];
  const scoredScores = allScores.filter((s) => s > 0);

  const rankPages: Partial<Record<CategoryId, Map<string, { rank: number }>>> = {
    exploration: bySlug(ind.exploration.rows),
    piety: bySlug(ind.piety.rows),
    'unique-harvesting': bySlug(ind.uniques.rows),
    'win-rate': bySlug(ind.winRate.rows),
    'streak-length': bySlug(ind.streaks.rows),
    'nemelex-choice': bySlug(ind.nemelex.rows),
    'combo-high-scores': bySlug(ind.combos.rows),
    'best-high-score': bySlug(ind.bestScore.rows),
    'lowest-turncount-win': bySlug(ind.lowestTurns.rows),
    'fastest-real-time-win': bySlug(ind.fastest.rows),
    'ziggurat-diving': bySlug(ind.ziggurat.rows),
    'gem-collection': bySlug(ind.gems.rows),
    'banner-collection': bySlug(ind.banners.rows),
  };
  const winRate = bySlug(ind.winRate.rows);
  const exploration = bySlug(ind.exploration.rows);
  const piety = bySlug(ind.piety.rows);
  const uniques = bySlug(ind.uniques.rows);
  const streaks = bySlug(ind.streaks.rows);
  const nemelex = bySlug(ind.nemelex.rows);
  const combos = bySlug(ind.combos.rows);
  const bestScore = bySlug(ind.bestScore.rows);
  const lowestTurns = bySlug(ind.lowestTurns.rows);
  const fastest = bySlug(ind.fastest.rows);
  const ziggurat = bySlug(ind.ziggurat.rows);
  const gems = bySlug(ind.gems.rows);
  const bannerRows = bySlug(ind.banners.rows);

  const previousByName = new Map(
    (options.previous?.ranks.rows ?? []).filter((r) => r.score > 0).map((r) => [r.name.toLowerCase(), r]),
  );

  const report: AssembledSnapshot['report'] = {
    zeroScoreDropped: 0,
    removedRows: ranks.removedScores.length,
    excluded: 0,
    playerPage404: [],
    absentFromWinRate: [],
    winCountMismatch: [],
  };

  const players: PlayerRecord[] = [];
  for (const row of ranks.rows) {
    if (row.score <= 0) {
      report.zeroScoreDropped++;
      continue;
    }
    if (excluded.has(row.slug)) {
      report.excluded++;
      continue;
    }
    const page = pages.playerPages.get(row.slug) ?? null;
    if (!page) report.playerPage404.push(row.slug);
    const wr = winRate.get(row.slug);
    if (!wr) report.absentFromWinRate.push(row.slug);
    const wonGames = page?.wonGames ?? [];
    if (page && wr && wr.wins !== wonGames.length) {
      report.winCountMismatch.push({ slug: row.slug, wonGames: wonGames.length, winRate: wr.wins });
    }
    const pageCats = new Map((page?.categories ?? []).map((c) => [c.id, c]));
    const categories: PlayerCategory[] = categoryMeta.map((c) => {
      const fromPage = pageCats.get(c.id);
      const outcome = fromPage ? fromPage.outcome : outcomeFromRanks(c.id, rankValue(row.values, c.label), c.maxValue);
      return {
        id: c.id,
        outcome,
        points: fromPage?.points,
        rank: rankPages[c.id]?.get(row.slug)?.rank,
      };
    });

    const bannerTiers: Record<string, number> = {};
    for (const [god, tier] of Object.entries(bannerRows.get(row.slug)?.tiers ?? {})) {
      bannerTiers[bannerId(god)] = tier;
    }
    const allGames = [...wonGames, ...(page?.recentGames ?? [])];
    const prev = previousByName.get(row.name.toLowerCase());
    const streak = streaks.get(row.slug);
    const zig = ziggurat.get(row.slug);
    const nem = nemelex.get(row.slug);
    const expl = exploration.get(row.slug);
    const uniq = uniques.get(row.slug);
    const topRecent = [...(page?.recentGames ?? [])].sort((a, b) => b.score - a.score)[0];
    const speciesByMorgue = new Map(pages.scoreboard.species.filter((r) => r.slug === row.slug).map((r) => [r.morgue, r.key]));
    const backgroundByMorgue = new Map(pages.scoreboard.backgrounds.filter((r) => r.slug === row.slug).map((r) => [r.morgue, r.key]));

    players.push({
      slug: row.slug,
      name: row.name,
      clan: row.clanSlug && row.clanName ? { slug: row.clanSlug, name: row.clanName } : undefined,
      rank: row.rank,
      score: row.score,
      playersAhead: scoredScores.filter((s) => s > row.score).length,
      previous: prev && options.previous ? { version: options.previous.version, rank: prev.rank, score: prev.score } : undefined,
      wins: page ? wonGames.length : (wr?.wins ?? 0),
      games: wr?.games,
      winRate: wr?.winRate,
      categories,
      banners: bannerTiers,
      gems: gems.get(row.slug)?.gems ?? [],
      godsChampioned: piety.get(row.slug)?.championed ?? [],
      godsWon: piety.get(row.slug)?.won ?? [],
      uniques: uniq?.uniques ?? [],
      ghosts: uniq?.ghosts,
      branchesEntered: expl?.branchesEntered ?? [],
      branchEnds: expl?.branchEnds ?? [],
      runes: expl?.runes ?? [],
      wonGames: wonGames.map(toWonGame),
      bestGame: recordGame(bestScore.get(row.slug), allGames),
      lowestTurnWin: recordGame(lowestTurns.get(row.slug), allGames),
      fastestWin: recordGame(fastest.get(row.slug), allGames),
      streak: streak ? { length: streak.length, games: streak.games } : undefined,
      comboHighScores: (combos.get(row.slug)?.combos ?? []).map((c) => ({
        char: c.char,
        won: c.won,
        morgue: c.morgue,
        speciesRecord: speciesByMorgue.get(c.morgue),
        backgroundRecord: backgroundByMorgue.get(c.morgue),
      })),
      ziggurat: zig ? { floors: zig.floors, completed: zig.completed, incompleteLevels: zig.incompleteLevels } : undefined,
      nemelex: nem ? { score: nem.score, games: nem.games.map(({ char, morgue }) => ({ char, morgue })) } : undefined,
      topRecentGame: topRecent
        ? { score: topRecent.score, char: topRecent.char, place: topRecent.place, xl: topRecent.xl, turns: topRecent.turns, morgue: topRecent.morgue }
        : undefined,
      hasPlayerPage: Boolean(page),
    });
  }

  // Clans.
  const displayName = new Map(ranks.rows.map((r) => [r.slug, r.name]));
  const clanRankPages: Partial<Record<CategoryId, Map<string, { rank: number }>>> = {
    exploration: bySlug(cl.exploration.rows),
    piety: bySlug(cl.piety.rows),
    'unique-harvesting': bySlug(cl.uniques.rows),
    'streak-length': bySlug(cl.streaks.rows),
    'nemelex-choice': bySlug(cl.nemelex.rows),
    'combo-high-scores': bySlug(cl.combos.rows),
    'best-high-score': bySlug(cl.bestScore.rows),
    'lowest-turncount-win': bySlug(cl.lowestTurns.rows),
    'fastest-real-time-win': bySlug(cl.fastest.rows),
    'ziggurat-diving': bySlug(cl.ziggurat.rows),
    'gem-collection': bySlug(cl.gems.rows),
    'banner-collection': bySlug(cl.banners.rows),
  };
  const clanCategoryMeta = categoryMeta.filter((c) => c.clanPage);
  const clanMaxByLabel = new Map(teams.categories.map((c) => [c.name.toLowerCase(), c.max]));
  const lastClanRank = Math.max(0, ...teams.rows.map((t) => t.rank));

  const clans: ClanRecord[] = teams.rows.map((team) => {
    const page = pages.clanPages.get(team.slug) ?? null;
    const members = team.members.map((m) => ({ slug: m.slug, name: displayName.get(m.slug) ?? m.name }));
    const memberByName = (name: string): string | undefined => {
      const lower = name.toLowerCase();
      return members.find((m) => m.slug === lower || m.name.toLowerCase() === lower)?.slug;
    };
    const attribution = (
      kind: ClanAttribution['kind'],
      names: string[] | undefined,
      extra: Partial<ClanAttribution> = {},
    ): ClanAttribution | null => {
      if (!names || names.length === 0) return null;
      return {
        kind,
        names,
        memberSlugs: names.map(memberByName).filter((s): s is string => Boolean(s)),
        ...extra,
      };
    };
    const best = cl.bestScore.rows.find((r) => r.slug === team.slug);
    const low = cl.lowestTurns.rows.find((r) => r.slug === team.slug);
    const fast = cl.fastest.rows.find((r) => r.slug === team.slug);
    const streak = cl.streaks.rows.find((r) => r.slug === team.slug);
    const zig = cl.ziggurat.rows.find((r) => r.slug === team.slug);
    const comboRow = cl.combos.rows.find((r) => r.slug === team.slug);
    const attributions = [
      attribution('best-high-score', best?.responsible, { value: best?.value, morgue: best?.morgue }),
      attribution('lowest-turncount-win', low?.responsible, { value: low?.value, morgue: low?.morgue }),
      attribution('fastest-real-time-win', fast?.responsible, { value: fast?.value, morgue: fast?.morgue }),
      attribution('streak-length', streak?.responsible, { value: streak?.length }),
      attribution('ziggurat-diving', zig?.responsible, { value: zig?.floors }),
      ...(comboRow?.combos ?? []).map((c) =>
        attribution('combo-high-score', c.player ? [c.player] : undefined, { char: c.char, won: c.won, morgue: c.morgue }),
      ),
    ].filter((a): a is ClanAttribution => a !== null);

    const pageCats = new Map((page?.categories ?? []).map((c) => [c.id, c]));
    const categories = clanCategoryMeta.map((c) => {
      const fromPage = pageCats.get(c.id);
      const label = c.id === 'lowest-turncount-win' ? 'Low Turncount Win' : c.label;
      const maxValue = clanMaxByLabel.get(label.toLowerCase()) ?? undefined;
      return {
        id: c.id,
        outcome: fromPage ? fromPage.outcome : outcomeFromRanks(c.id, rankValue(team.values, label), maxValue),
        points: fromPage?.points,
        rank: clanRankPages[c.id]?.get(team.slug)?.rank,
      };
    });
    const captainSlug = team.captainSlug || page?.captainSlug || members[0]?.slug || '';
    return {
      slug: team.slug,
      name: team.name,
      rank: team.rank,
      rankOf: page?.rankOf ?? lastClanRank,
      score: team.score,
      captain: { slug: captainSlug, name: displayName.get(captainSlug) ?? captainSlug },
      members,
      categories,
      attributions,
      wins: (page?.wins ?? []).map((g) => ({ ...toWonGame(g), playerSlug: g.playerSlug })),
    };
  });

  // Rarity across players with records.
  const count = (map: Record<string, number>, items: string[]): void => {
    for (const item of new Set(items)) map[item] = (map[item] ?? 0) + 1;
  };
  const rarity: Rarity = {
    players: players.length,
    gems: {},
    banners: {},
    godsChampioned: {},
    godsWon: {},
    uniques: {},
    runes: {},
    branches: {},
    branchEnds: {},
  };
  for (const p of players) {
    count(rarity.gems, p.gems);
    count(rarity.godsChampioned, p.godsChampioned);
    count(rarity.godsWon, p.godsWon);
    count(rarity.uniques, p.uniques);
    count(rarity.runes, p.runes);
    count(rarity.branches, p.branchesEntered);
    count(rarity.branchEnds, p.branchEnds);
    for (const [id, tier] of Object.entries(p.banners)) {
      const t = (rarity.banners[id] ??= [0, 0, 0]);
      for (let i = 0; i < tier; i++) t[i]++;
    }
  }

  const playerSet = new Set(players.map((p) => p.slug));
  const index: TournamentIndex = {
    players: players.map((p) => ({ slug: p.slug, name: p.name, rank: p.rank, score: p.score, clanSlug: p.clan?.slug })),
    clans: clans.map((c) => ({
      slug: c.slug,
      name: c.name,
      rank: c.rank,
      score: c.score,
      captainSlug: c.captain.slug,
      memberSlugs: c.members.map((m) => m.slug),
    })),
  };

  const stamps = [
    ranks.lastUpdated,
    teams.lastUpdated,
    ...Object.values(ind).map((p) => p.lastUpdated),
    ...Object.values(cl).map((p) => p.lastUpdated),
    pages.scoreboard.lastUpdated,
  ];

  const meta: TournamentMeta = {
    version: pages.version,
    sourceUrl: pages.sourceUrl,
    lastUpdated: latest(stamps),
    playersListed: ranks.rows.length + ranks.removedScores.length,
    playersScored: scoredScores.length,
    playersWithPages: playerSet.size,
    lastRank: Math.max(0, ...ranks.rows.map((r) => r.rank)),
    clansListed: teams.rows.length,
    lastClanRank,
    categories: categoryMeta,
    banners,
    gemBranches: { ...GEM_BRANCHES },
    runes: [...ALL_RUNES],
    previousVersion: options.previous?.version ?? null,
  };

  return { meta, index, players, clans, rarity, report };
}
