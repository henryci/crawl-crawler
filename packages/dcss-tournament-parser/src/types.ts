import type { CategoryId } from './categories.js';

/** Parsed rows of one page plus its "Last updated" stamp. */
export interface PageResult<Row> {
  rows: Row[];
  lastUpdated: string | null;
}

// ---------------------------------------------------------------------------
// Parsed pages
// ---------------------------------------------------------------------------

export interface PlayerRankRow {
  rank: number;
  name: string;
  slug: string;
  url: string;
  clanSlug?: string;
  clanName?: string;
  score: number;
  /** Raw published value per category column name; null for a dash. */
  values: Record<string, string | null>;
}

export interface ClanRankRow {
  rank: number;
  name: string;
  slug: string;
  url: string;
  captainSlug: string;
  members: Array<{ slug: string; name: string }>;
  score: number;
  values: Record<string, string | null>;
}

/** A row of a category ranking page: the `#`, the entity, and the page's own fields. */
export type RankedRow<T> = { rank: number; slug: string; name: string } & T;

export interface WinRateRow {
  winRate: number;
  wins: number;
  games: number;
}

export interface ExplorationRow {
  progress: number;
  branchesEntered: string[];
  branchEnds: string[];
  runes: string[];
}

export interface PietyRow {
  progress: number;
  championed: string[];
  won: string[];
}

export interface GemRow {
  progress: number;
  gems: string[];
}

export interface UniqueRow {
  progress: number;
  uniques: string[];
  ghosts?: number;
}

export interface BannerRow {
  progress: number;
  /** God name to tier held (1 to 3). */
  tiers: Record<string, number>;
}

/** Best score, lowest turncount and fastest win rows. */
export interface WinGameRow {
  /** Score, turns, or duration in seconds, depending on the page. */
  value: number;
  species: string;
  background: string;
  xl?: number;
  runes?: number;
  turns?: number;
  morgue?: string;
  /** Clan pages only: the member names the site credits. */
  responsible?: string[];
}

export interface StreakRow {
  length: number;
  games: Array<{ char: string; morgue: string }>;
  responsible?: string[];
}

export interface ComboEntry {
  char: string;
  won: boolean;
  morgue: string;
  /** Clan page only: the member holding the record. */
  player?: string;
}

export interface ComboHighScoreRow {
  score: number;
  combos: ComboEntry[];
}

export interface NemelexRow {
  score: number;
  games: Array<{ char: string; morgue: string; player?: string }>;
}

export interface ZigguratRow {
  floors: number;
  completed?: number;
  incompleteLevels?: number;
  responsible?: string[];
}

export interface ScoreboardRecord {
  /** Species name, background name or combo code. */
  key: string;
  char: string;
  slug: string;
  score: number;
  morgue?: string;
}

export interface ComboScoreboard {
  species: ScoreboardRecord[];
  backgrounds: ScoreboardRecord[];
  combos: ScoreboardRecord[];
  lastUpdated: string | null;
}

export interface GameRow {
  score: number;
  char: string;
  god?: string;
  place?: string;
  xl: number;
  turns: number;
  date: string;
  server: string;
  morgue?: string;
  playerSlug?: string;
}

export interface CategoryResult {
  id: CategoryId;
  /** Published outcome (`102/102`, `12.16`, `01:43:28`); null for a dash. */
  outcome: string | null;
  points?: number;
}

export interface BannerInfo {
  god: string;
  name: string;
  /** Requirement text for tiers one to three. */
  tiers: [string, string, string];
}

export interface PlayerPage {
  name: string;
  rank?: number;
  rankOf?: number;
  clan?: { slug: string; name: string };
  recentGames: GameRow[];
  wonGames: GameRow[];
  categories: CategoryResult[];
  banners: Array<BannerInfo & { tier: number }>;
  lastUpdated: string | null;
}

export interface ClanPage {
  name: string;
  captainSlug?: string;
  memberSlugs: string[];
  rank?: number;
  rankOf?: number;
  /** "Wins and top games" rows that are wins. Death text is never kept. */
  wins: GameRow[];
  categories: CategoryResult[];
  lastUpdated: string | null;
}

// ---------------------------------------------------------------------------
// Assembled output (the JSON files apps/web reads)
// ---------------------------------------------------------------------------

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  maxPoints: number;
  page: string;
  /** Present when clans compete in the category. */
  clanPage?: string;
  /** Largest raw value, e.g. 102 for Exploration, when the site states one. */
  maxValue?: number;
}

export interface BannerMeta extends BannerInfo {
  /** Stable id: the god's name in lowercase with dashes. */
  id: string;
}

export interface TournamentMeta {
  version: string;
  sourceUrl: string;
  lastUpdated: string | null;
  /** Rows on all-players-ranks.html, removed accounts included. */
  playersListed: number;
  /** Rows with a non-zero score, removed accounts included. */
  playersScored: number;
  /** Scored players who have a page here (excludes removed and opted-out players). */
  playersWithPages: number;
  lastRank: number;
  clansListed: number;
  lastClanRank: number;
  categories: CategoryMeta[];
  banners: BannerMeta[];
  gemBranches: Record<string, string>;
  runes: string[];
  previousVersion: string | null;
}

export interface IndexPlayer {
  slug: string;
  name: string;
  rank: number;
  score: number;
  clanSlug?: string;
}

export interface IndexClan {
  slug: string;
  name: string;
  rank: number;
  score: number;
  captainSlug: string;
  memberSlugs: string[];
}

export interface TournamentIndex {
  players: IndexPlayer[];
  clans: IndexClan[];
}

export interface PlayerCategory {
  id: CategoryId;
  outcome: string | null;
  points?: number;
  /** The `#` column of the category's ranking page. */
  rank?: number;
}

export interface WonGame {
  char: string;
  god?: string;
  score: number;
  xl: number;
  turns: number;
  date: string;
  server: string;
  morgue?: string;
}

export interface RecordGame {
  char: string;
  species?: string;
  background?: string;
  value: number;
  morgue?: string;
}

export interface ComboHighScore {
  char: string;
  won: boolean;
  morgue: string;
  /** Set when the game also holds the species or background record. */
  speciesRecord?: string;
  backgroundRecord?: string;
}

export interface PlayerRecord {
  slug: string;
  name: string;
  clan?: { slug: string; name: string };
  rank: number;
  score: number;
  /** Count of players with a strictly higher score. */
  playersAhead: number;
  previous?: { version: string; rank: number; score: number };
  wins: number;
  games?: number;
  winRate?: number;
  categories: PlayerCategory[];
  /** Banner id to tier held, 1 to 3. Banners not held are absent. */
  banners: Record<string, number>;
  gems: string[];
  godsChampioned: string[];
  godsWon: string[];
  uniques: string[];
  ghosts?: number;
  branchesEntered: string[];
  branchEnds: string[];
  runes: string[];
  wonGames: WonGame[];
  bestGame?: RecordGame;
  lowestTurnWin?: RecordGame;
  fastestWin?: RecordGame;
  streak?: { length: number; games: Array<{ char: string; morgue: string }> };
  comboHighScores: ComboHighScore[];
  ziggurat?: { floors: number; completed?: number; incompleteLevels?: number };
  nemelex?: { score: number; games: Array<{ char: string; morgue: string }> };
  /** Highest-scoring recent game; only a highlight fallback. No death text. */
  topRecentGame?: { score: number; char: string; place?: string; xl: number; turns: number; morgue?: string };
  /** False when the player's own page was a 404 and points are unknown. */
  hasPlayerPage: boolean;
}

export interface ClanAttribution {
  kind: 'best-high-score' | 'lowest-turncount-win' | 'fastest-real-time-win' | 'streak-length' | 'ziggurat-diving' | 'combo-high-score';
  /** Slugs of the members the site names. */
  memberSlugs: string[];
  /** Raw names as printed, for members not matched to a slug. */
  names: string[];
  value?: number;
  char?: string;
  won?: boolean;
  morgue?: string;
}

export interface ClanRecord {
  slug: string;
  name: string;
  rank: number;
  rankOf: number;
  score: number;
  captain: { slug: string; name: string };
  members: Array<{ slug: string; name: string }>;
  categories: Array<{ id: CategoryId; outcome: string | null; points?: number; rank?: number }>;
  attributions: ClanAttribution[];
  wins: Array<WonGame & { playerSlug?: string }>;
}

/** Holder counts across players with pages. */
export interface Rarity {
  /** Number of players counted. */
  players: number;
  gems: Record<string, number>;
  /** Banner id to holders at each tier or above: [tier1+, tier2+, tier3]. */
  banners: Record<string, [number, number, number]>;
  godsChampioned: Record<string, number>;
  godsWon: Record<string, number>;
  uniques: Record<string, number>;
  runes: Record<string, number>;
  branches: Record<string, number>;
  branchEnds: Record<string, number>;
}
