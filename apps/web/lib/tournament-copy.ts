/**
 * Every user-facing word on the tournament pages lives here, so the copy can
 * be edited in one place (like lib/tooltips.ts). Components pass structured
 * data in and get strings back; they never build sentences themselves.
 *
 * Tone rules (TOURNAMENT_PAGES_BRIEF.md section 8): lead with what a player
 * did and collected, say "still out there" rather than "missed", never call
 * anything worst, and never describe deaths.
 */
import type {
  AwardId,
  CategoryId,
  CollectionKey,
  FeatKind,
  Highlight,
  RareFeat,
  WithinReach,
} from "dcss-tournament-parser";

// =============================================================================
// Numbers and dates
// =============================================================================

export function formatNumber(n: number): string {
  return n.toLocaleString("en-US");
}

/** "2026-12-13 17:40:35" -> "13 December". */
export function formatGameDate(date: string): string {
  const d = new Date(`${date.replace(" ", "T")}Z`);
  if (Number.isNaN(d.getTime())) return date;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });
}

/** 6208 -> "1:43:28". */
export function formatSeconds(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function listText(items: string[]): string {
  if (items.length <= 1) return items.join("");
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

const plural = (n: number, one: string, many = `${one}s`): string => `${formatNumber(n)} ${n === 1 ? one : many}`;

// =============================================================================
// Page chrome
// =============================================================================

export const tournamentCopy = {
  navLabel: "Tournament",
  landingTitle: (version: string) => `DCSS ${version} Tournament`,
  landingSubtitle: "Every scoring player's tournament, head to head with a friend, and what each clan member brought",
  playerSubtitle: (version: string) => `DCSS ${version} tournament`,
  compareTitle: "Head to head",
  compareSubtitle: (version: string) => `Two players side by side in the DCSS ${version} tournament`,
  clanSubtitle: (version: string) => `Clan in the DCSS ${version} tournament`,
  searchPlaceholder: "Find a player",
  searchLoading: "Loading players…",
  searchNoMatch: "No scoring player by that name",
  searchFailed: "The player list could not load. Try again in a moment.",
  scoredLine: (scored: number) =>
    `Counts cover the ${formatNumber(scored)} players who scored in the tournament.`,
  sourceLine: (stamp: string | null) =>
    stamp
      ? `Results from crawl.develz.org/tournament, last updated ${stamp}.`
      : "Results from crawl.develz.org/tournament.",
  sectionPlayers: "Players",
  playerListMore: "Show more",
  playerListLess: "Show fewer",
  playerListShown: (shown: number) => `Showing the top ${formatNumber(shown)}`,
  sectionClans: "Clans",
  sectionCompare: "Compare two players",
  comparePick: "Compare",
  compareNeedTwo: "Pick two different players to put side by side.",
  compareUnknown: "One of those players isn't in the tournament results. Pick two players who scored.",
  compareSame: "That's the same player twice. Pick someone to compare with.",
  playerA: "First player",
  playerB: "Second player",
  clanMembersCount: (n: number) => plural(n, "member"),
  pointsUnit: "points",
  rankLine: (rank: number, of: number) => `Rank ${formatNumber(rank)} of ${formatNumber(of)}`,
  clanRankLine: (rank: number, of: number) => `${ordinal(rank)} of ${formatNumber(of)} clans`,
  topPercent: (pct: number) => `Top ${pct}%`,
  clanLabel: "Clan",
  noClan: "No clan",
  wins: "wins",
  gamesPlayed: "games played",
  winRate: "win rate",
  previousLine: (version: string, rank: number, score: number, nowRank: number, nowScore: number) =>
    `In ${version}: rank ${formatNumber(rank)} with ${formatNumber(score)} points. This time: rank ${formatNumber(nowRank)} with ${formatNumber(nowScore)}.`,
  previousAbsent: (version: string) => `No ${version} tournament result under this name.`,
  morgue: "morgue",
} as const;

export function ordinal(n: number): string {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] ?? s[v] ?? s[0]}`;
}

// =============================================================================
// Sections
// =============================================================================

export const sectionTitles = {
  highlights: "Highlights",
  strongest: "Strongest categories",
  points: "Points by category",
  collections: "Collections",
  rareFeats: "Rare feats",
  wins: "Winning characters",
  withinReach: "Within reach",
  compare: "Compare with someone",
  compareClanmates: "Clanmates",
  bannersDiffer: (n: number, total: number) => `Banners: ${n} of ${total} differ`,
  otherDifferences: "Other differences",
  sharedWins: "Won by both",
  clanResults: "Category results",
  clanBest: "Who holds the clan's best",
  clanOnly: "Only this member brought",
  clanShared: "Shared by several",
  clanMembers: "Members",
  clanWins: "Clan wins",
} as const;

export const sectionNotes = {
  points: (wide: boolean) =>
    wide
      ? "Bars share one scale, 0 to 20,000 tournament points (Streak Length is worth double). The figure after each bar is the result that earned it."
      : "Bars share one scale, 0 to 10,000 tournament points. The figure after each bar is the result that earned it.",
  pointsMissing: "The tournament site has no per-category points for this player, so only results are shown.",
  comparePoints: (a: string, b: string, wide: boolean) =>
    `${wide ? "Bars share one scale, 0 to 20,000 tournament points." : "Bars share one scale, 0 to 10,000 tournament points."} Sorted from ${a}'s biggest lead to ${b}'s.`,
  collections: "Greyed items are still out there.",
  rareFeats: (players: number) => `Among the ${formatNumber(players)} players with a page here.`,
  withinReach: "The nearest next steps, from the published banner requirements and what's left in each collection.",
  wins: (wins: number, chars: number) => `${plural(wins, "win")}, ${plural(chars, "different character")}`,
  noWins: "No wins this tournament. The highlights above are the runs worth remembering.",
  clanOnly: "Items exactly one member holds. Items are listed, not their points.",
  clanOnlyNone: "Everything here is shared with a clanmate.",
  clanWinning: (outcome: string) =>
    `The clan's Winning result is ${outcome}. Each member's distinct winning characters are below.`,
  clanBestNote: "The members the tournament site credits for each clan best.",
  bannersLevel: (n: number) => `You hold the same tier in the other ${plural(n, "banner")}.`,
  sharedWinsNone: "No character was won by both.",
  compareSummary: (a: string, b: string, led: { a: number; b: number; tie: number }, total: number) =>
    `${a} led ${led.a} of the ${total} categories with a result, ${b} led ${led.b}${led.tie ? `, and ${led.tie === 1 ? "one was" : `${led.tie} were`} tied` : ""}.`,
  noMemberRecord: "Played for the clan",
} as const;

// =============================================================================
// Categories
// =============================================================================

export const categoryLabels: Record<CategoryId, string> = {
  exploration: "Exploration",
  piety: "Piety",
  "unique-harvesting": "Uniques killed",
  winning: "Winning",
  "win-rate": "Win rate",
  "streak-length": "Best win streak",
  "nemelex-choice": "Nemelex' Choice",
  "combo-high-scores": "Combo high scores",
  "best-high-score": "Best score",
  "lowest-turncount-win": "Fewest turns to win",
  "fastest-real-time-win": "Fastest win",
  "ziggurat-diving": "Ziggurat diving",
  "gem-collection": "Gems collected",
  "banner-collection": "Banner points",
};

/** A published outcome in friendlier words: `12/13` -> `12 of 13`, `12.16` -> `12.2%`. */
export function outcomeText(id: CategoryId, outcome: string | null): string {
  if (outcome === null) return "none";
  if (id === "win-rate") {
    const n = Number(outcome);
    return Number.isFinite(n) ? `${n.toFixed(1)}%` : outcome;
  }
  if (id === "streak-length") return plural(Number(outcome) || 0, "win");
  if (id === "fastest-real-time-win") return outcome.replace(/^0(\d):/, "$1:");
  const fraction = /^(\d+)\/(\d+)$/.exec(outcome);
  if (fraction) return `${fraction[1]} of ${fraction[2]}`;
  return outcome;
}

export const pointsText = (points: number | undefined): string =>
  points === undefined ? "" : `${formatNumber(points)} pts`;

export const categoryRankText = (rank: number): string => `#${formatNumber(rank)} in the category`;

// =============================================================================
// Highlights
// =============================================================================

export interface HighlightText {
  title: string;
  body: string;
}

const charText = (char: string, species?: string, background?: string): string =>
  char || [species, background].filter(Boolean).join(" ");

/** `describeFeat` words a rare feat; it needs the page's meta for banner and gem names. */
export function highlightText(h: Highlight, describeFeat: (feat: RareFeat) => string): HighlightText {
  switch (h.kind) {
    case "first-win":
      return {
        title: "First win",
        body: `${h.char}${h.god && h.god !== "No God" ? ` with ${h.god}` : ""} on ${formatGameDate(h.date)}`,
      };
    case "best-score":
      return { title: "Best score", body: `${formatNumber(h.value)} points with ${charText(h.char, h.species, h.background)}` };
    case "fastest-win":
      return { title: "Fastest win", body: `${formatSeconds(h.seconds)} with ${charText(h.char, h.species, h.background)}` };
    case "fewest-turns":
      return { title: "Fewest turns", body: `${formatNumber(h.turns)} turns with ${charText(h.char, h.species, h.background)}` };
    case "best-streak":
      return { title: "Win streak", body: `${h.length} wins in a row: ${h.chars.join(", ")}` };
    case "combo-records":
      return {
        title: h.count === 1 ? "Combo record" : "Combo records",
        body: h.count === 1 ? `Holds the ${h.chars[0]} record` : `Holds ${h.count}: ${h.chars.join(", ")}`,
      };
    case "uniques":
      return {
        title: "Uniques slain",
        body: `${plural(h.count, "unique")}${h.ghosts ? ` and ${plural(h.ghosts, "ghost")}` : ""}`,
      };
    case "branches":
      return {
        title: "Explored",
        body: `${plural(h.count, "branch", "branches")} entered${h.ends ? `, ${plural(h.ends, "branch end")} reached` : ""}${h.runes ? `, ${plural(h.runes, "rune")}` : ""}`,
      };
    case "banners":
      return { title: "Banners", body: `${plural(h.count, "banner")} earned${h.topTier === 3 ? ", up to tier three" : ""}` };
    case "gems":
      return { title: "Gems", body: `${h.count} of 13 gems collected` };
    case "gods-championed":
      return {
        title: h.count === 1 ? "God championed" : "Gods championed",
        body: h.count <= 4 ? listText(h.gods) : `${h.count} gods, including ${listText(h.gods.slice(0, 3))}`,
      };
    case "top-recent-game":
      return {
        title: "Best recent run",
        body: `${formatNumber(h.score)} points with ${h.char}, reaching XL ${h.xl}${h.place ? ` in ${h.place}` : ""}`,
      };
    case "category":
      return {
        title: categoryLabels[h.id],
        body: `${outcomeText(h.id, h.outcome)}${h.rank ? `, #${formatNumber(h.rank)} in the category` : ""}`,
      };
    case "rare-feat":
      return { title: "Rare feat", body: describeFeat(h.feat) };
    case "previous":
      return { title: `Back from ${h.version}`, body: `Also played the ${h.version} tournament, scoring ${plural(h.score, "point")}` };
    case "games":
      return { title: "Games played", body: `${plural(h.games, "game")} this tournament` };
    case "points":
      return { title: "On the board", body: `${plural(h.score, "tournament point")}` };
  }
}

// =============================================================================
// Collections, feats and next steps
// =============================================================================

export const collectionLabels: Record<CollectionKey | "banners", string> = {
  gems: "Gems",
  godsChampioned: "Gods championed",
  godsWon: "Gods won with",
  uniques: "Uniques",
  branchesEntered: "Branches entered",
  branchEnds: "Branch ends reached",
  runes: "Runes",
  banners: "Banner tiers",
};

export const stillOutThere = "still out there";

export const uniquesSummary = (uniques: number, ghosts?: number): string =>
  `${uniques}${ghosts ? ` + ${plural(ghosts, "ghost")}` : ""}`;

export const gemLabel = (gem: string, branch: string | undefined): string => (branch ? `${gem} (${branch})` : gem);

export const tierLabel = (tier: number): string => (tier === 0 ? "none" : `Tier ${tier}`);

export const bannerTierWord = ["none", "one", "two", "three"] as const;

const featPhrase: Record<FeatKind, (item: string, extra: string) => string> = {
  gem: (item, extra) => `with the ${item} gem${extra}`,
  banner: (item) => `with ${item}`,
  "god-championed": (item) => `to champion ${item}`,
  "god-won": (item) => `to win with ${item}`,
  unique: (item) => `to slay ${item}`,
  rune: (item) => `with the ${item} rune`,
  branch: (item) => `to enter ${branchName(item)}`,
  "branch-end": (item) => `to reach the bottom of ${branchName(item)}`,
};

/** Site branch abbreviations in running text. */
const BRANCH_NAMES: Record<string, string> = {
  D: "the Dungeon",
  Abyss: "the Abyss",
  Coc: "Cocytus",
  Geh: "Gehenna",
  Tar: "Tartarus",
  Dis: "Dis",
  Pan: "Pandemonium",
  IceCv: "the Ice Cave",
  WizLab: "a Wizard's Laboratory",
  Elf: "the Elven Halls",
  Orc: "the Orcish Mines",
  Hell: "the Vestibule of Hell",
  Zot: "the Realm of Zot",
};

export const branchName = (abbr: string): string => BRANCH_NAMES[abbr] ?? abbr;

/** "One of 84 players with the shining gem (Vaults)". `item` is already a display name. */
export function featText(kind: FeatKind, item: string, holders: number, extra = ""): string {
  const phrase = featPhrase[kind](item, extra);
  if (holders === 1) return `The only player ${phrase}`;
  return `One of ${formatNumber(holders)} players ${phrase}`;
}

export const bannerFeatName = (bannerName: string, tier: number): string => `${bannerName} at tier ${bannerTierWord[tier]}`;

export function withinReachText(step: WithinReach, bannerName?: string): HighlightText {
  if (step.kind === "collection") {
    const noun = { gems: "gem", runes: "rune", uniques: "unique" }[step.collection];
    const missing = step.missing.length;
    return {
      title: `${missing === 1 ? "One" : missing === 2 ? "Two" : "Three"} ${missing === 1 ? noun : `${noun}s`} from the full set`,
      body: `${step.have} of ${step.total} collected. ${listText(step.missing)} ${missing === 1 ? "is" : "are"} still out there.`,
    };
  }
  return {
    title: `${bannerName ?? "Banner"}: tier ${bannerTierWord[step.nextTier]}`,
    body: step.text,
  };
}

// =============================================================================
// Head to head
// =============================================================================

export const compareSetLabels = {
  gems: "Gems",
  uniques: "Uniques",
  gods: "Gods at max piety",
  godsWon: "Gods won with",
  exploration: "Exploration",
  comboRecords: "Combo records held",
} as const;

/** "Only henryci took the Swamp and Zot gems." `noun` is singular and pluralised by count. */
export function onlyText(name: string, verb: string, items: string[], noun?: string): string {
  const tail = noun ? ` ${items.length === 1 ? noun : `${noun}s`}` : "";
  return `Only ${name} ${verb} ${listText(items)}${tail}.`;
}

export const heldBy = (name: string, items: string[]): string => `${name}: ${items.join(", ")}.`;

export const compareVerbs = {
  gems: "took the",
  uniques: "killed",
  branches: "entered",
  branchEnds: "reached the bottom of",
  runes: "found the",
} as const;

export const compareNone = {
  gems: (items: string[]) => `Neither of you took the ${listText(items)} ${items.length === 1 ? "gem" : "gems"}.`,
  same: "You match here.",
} as const;

export const compareGods = (a: string, b: string, onlyA: string[], onlyB: string[], both: string[]): string => {
  const parts: string[] = [];
  if (onlyA.length) parts.push(`${a} alone: ${listText(onlyA)}.`);
  if (onlyB.length) parts.push(`${b} alone: ${listText(onlyB)}.`);
  if (both.length) parts.push(`Both: ${listText(both)}.`);
  return parts.join(" ");
};

export const compareTableHeads = {
  banner: "Banner",
  higherTier: "What the higher tier took",
  character: "Character",
  god: "God",
  score: "Score",
  turns: "Turns",
  xl: "XL",
  date: "Date",
  bestScore: "best score",
  fewestTurns: "fewest turns",
  player: "Player",
} as const;

export const bannersHigher = (a: string, aCount: number, b: string, bCount: number): string =>
  `${a} ${aCount} higher · ${b} ${bCount} higher`;

// =============================================================================
// Clan page
// =============================================================================

export const attributionLabels = {
  "best-high-score": "Best score",
  "lowest-turncount-win": "Fewest turns to win",
  "fastest-real-time-win": "Fastest win",
  "streak-length": "Best win streak",
  "ziggurat-diving": "Ziggurat diving",
  "combo-high-score": "Combo record",
} as const;

export const awardText: Record<AwardId, { title: string; body: (value?: number, category?: string) => string }> = {
  speedster: { title: "Speedster", body: () => "Holds the clan's fastest win" },
  "high-scorer": { title: "High Scorer", body: () => "Holds the clan's best score" },
  efficient: { title: "Efficient", body: () => "Won in the clan's fewest turns" },
  streaker: { title: "Streaker", body: () => "Holds the clan's best win streak" },
  "ziggurat-diver": { title: "Ziggurat Diver", body: () => "Went deepest into the Ziggurat" },
  "record-holder": { title: "Record Holder", body: (v) => `Most combo records in the clan${v ? ` (${v})` : ""}` },
  collector: { title: "Collector", body: (v) => `Most gems in the clan${v ? ` (${v})` : ""}` },
  explorer: { title: "Explorer", body: () => "Most branches, branch ends and runes" },
  slayer: { title: "Slayer", body: (v) => `Most uniques slain${v ? ` (${v})` : ""}` },
  devout: { title: "Devout", body: (v) => `Most gods championed${v ? ` (${v})` : ""}` },
  "banner-bearer": { title: "Banner Bearer", body: (v) => `Most banners earned${v ? ` (${v})` : ""}` },
  winner: { title: "Winner", body: (v) => `Most wins in the clan${v ? ` (${v})` : ""}` },
  "most-games": { title: "Most Games Played", body: (v) => `${v ? formatNumber(v) : "The most"} games for the clan` },
  "best-category": { title: "Specialist", body: (_v, category) => `Best category: ${category ?? "a strong all-round run"}` },
  participant: { title: "On the Team", body: () => "Played for the clan" },
};

/** The number behind a clan best: a score, a turn count, a time, a streak or floors. */
export function attributionValue(kind: keyof typeof attributionLabels, value: number | undefined): string {
  if (value === undefined) return "";
  switch (kind) {
    case "best-high-score":
      return `${formatNumber(value)} points`;
    case "lowest-turncount-win":
      return `${formatNumber(value)} turns`;
    case "fastest-real-time-win":
      return formatSeconds(value);
    case "streak-length":
      return plural(value, "win");
    case "ziggurat-diving":
      return `${value} of 140 floors`;
    default:
      return "";
  }
}

export const comboRecordsLine = (count: number): string => (count === 1 ? "Combo record" : `Combo records (${count})`);

export const winningCharsLine = (chars: string[]): string =>
  chars.length ? `Won with ${listText(chars)}` : "No wins this tournament";

export const memberCardStats = (score: number, wins: number): string =>
  `${formatNumber(score)} points · ${plural(wins, "win")}`;

export const captainLabel = "captain";
