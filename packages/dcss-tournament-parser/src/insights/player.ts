/**
 * Derived facts about one player. Each function returns structured data
 * (ids, counts, lists); apps/web turns it into sentences.
 */
import type { CategoryId } from '../categories.js';
import type { PlayerCategory, PlayerRecord, Rarity, TournamentMeta } from '../types.js';

export type Highlight =
  | { kind: 'first-win'; char: string; god?: string; date: string; morgue?: string }
  | { kind: 'best-score'; value: number; char: string; species?: string; background?: string; morgue?: string }
  | { kind: 'fastest-win'; seconds: number; char: string; species?: string; background?: string; morgue?: string }
  | { kind: 'fewest-turns'; turns: number; char: string; species?: string; background?: string; morgue?: string }
  | { kind: 'best-streak'; length: number; chars: string[] }
  | { kind: 'combo-records'; count: number; chars: string[]; won: number }
  | { kind: 'uniques'; count: number; ghosts?: number }
  | { kind: 'branches'; count: number; ends: number; runes: number }
  | { kind: 'banners'; count: number; topTier: number }
  | { kind: 'gems'; count: number }
  | { kind: 'gods-championed'; count: number; gods: string[] }
  | { kind: 'top-recent-game'; score: number; char: string; place?: string; xl: number; morgue?: string }
  | { kind: 'category'; id: CategoryId; outcome: string; rank?: number }
  | { kind: 'rare-feat'; feat: RareFeat }
  | { kind: 'previous'; version: string; score: number }
  | { kind: 'games'; games: number }
  | { kind: 'points'; score: number };

/** The category each highlight already speaks for, so a category fallback does not repeat it. */
const HIGHLIGHT_CATEGORY: Partial<Record<Highlight['kind'], CategoryId>> = {
  'best-score': 'best-high-score',
  'fastest-win': 'fastest-real-time-win',
  'fewest-turns': 'lowest-turncount-win',
  'best-streak': 'streak-length',
  'combo-records': 'combo-high-scores',
  uniques: 'unique-harvesting',
  branches: 'exploration',
  banners: 'banner-collection',
  gems: 'gem-collection',
  'gods-championed': 'piety',
};

const MAX_HIGHLIGHTS = 6;
const MIN_HIGHLIGHTS = 3;

/**
 * Up to six highlights: the player's best moments first, then collection
 * results so that a player without wins still has something to celebrate.
 */
export function highlights(player: PlayerRecord, rarity?: Rarity): Highlight[] {
  const out: Highlight[] = [];
  const firstWin = [...player.wonGames].sort((a, b) => a.date.localeCompare(b.date))[0];
  if (firstWin) {
    out.push({ kind: 'first-win', char: firstWin.char, god: firstWin.god, date: firstWin.date, morgue: firstWin.morgue });
  }
  if (player.bestGame) {
    const g = player.bestGame;
    out.push({ kind: 'best-score', value: g.value, char: g.char, species: g.species, background: g.background, morgue: g.morgue });
  }
  if (player.fastestWin) {
    const g = player.fastestWin;
    out.push({ kind: 'fastest-win', seconds: g.value, char: g.char, species: g.species, background: g.background, morgue: g.morgue });
  }
  if (player.lowestTurnWin) {
    const g = player.lowestTurnWin;
    out.push({ kind: 'fewest-turns', turns: g.value, char: g.char, species: g.species, background: g.background, morgue: g.morgue });
  }
  if (player.streak && player.streak.length >= 2) {
    out.push({ kind: 'best-streak', length: player.streak.length, chars: player.streak.games.map((g) => g.char) });
  }
  if (player.comboHighScores.length > 0) {
    out.push({
      kind: 'combo-records',
      count: player.comboHighScores.length,
      chars: player.comboHighScores.map((c) => c.char),
      won: player.comboHighScores.filter((c) => c.won).length,
    });
  }

  const fallbacks: Highlight[] = [];
  if (player.uniques.length > 0) fallbacks.push({ kind: 'uniques', count: player.uniques.length, ghosts: player.ghosts });
  if (player.branchesEntered.length > 0) {
    fallbacks.push({ kind: 'branches', count: player.branchesEntered.length, ends: player.branchEnds.length, runes: player.runes.length });
  }
  const bannerTiers = Object.values(player.banners);
  if (bannerTiers.length > 0) fallbacks.push({ kind: 'banners', count: bannerTiers.length, topTier: Math.max(...bannerTiers) });
  if (player.gems.length > 0) fallbacks.push({ kind: 'gems', count: player.gems.length });
  if (player.godsChampioned.length > 0) {
    fallbacks.push({ kind: 'gods-championed', count: player.godsChampioned.length, gods: player.godsChampioned });
  }
  if (player.topRecentGame && player.topRecentGame.score > 0) {
    const g = player.topRecentGame;
    fallbacks.push({ kind: 'top-recent-game', score: g.score, char: g.char, place: g.place, xl: g.xl, morgue: g.morgue });
  }
  for (const f of fallbacks) {
    if (out.length >= MAX_HIGHLIGHTS) break;
    out.push(f);
  }
  // Last resorts, so every player has something: other published category
  // results (best rank first), the rarest things they hold, the previous
  // tournament, games played, then
  // the points total.
  if (out.length < MIN_HIGHLIGHTS) {
    const covered = new Set(out.map((h) => HIGHLIGHT_CATEGORY[h.kind]));
    const results = player.categories
      .filter((c): c is PlayerCategory & { outcome: string } => c.outcome !== null && !covered.has(c.id) && c.id !== 'win-rate')
      .sort((a, b) => (a.rank ?? Infinity) - (b.rank ?? Infinity));
    for (const c of results) {
      if (out.length >= MIN_HIGHLIGHTS) break;
      out.push({ kind: 'category', id: c.id, outcome: c.outcome, rank: c.rank });
    }
  }
  if (out.length < MIN_HIGHLIGHTS && rarity) {
    for (const feat of rareFeats(player, rarity, MIN_HIGHLIGHTS - out.length)) out.push({ kind: 'rare-feat', feat });
  }
  if (out.length < MIN_HIGHLIGHTS && player.previous) {
    out.push({ kind: 'previous', version: player.previous.version, score: player.previous.score });
  }
  if (out.length < MIN_HIGHLIGHTS && player.games) out.push({ kind: 'games', games: player.games });
  if (out.length < MIN_HIGHLIGHTS && player.score > 0) out.push({ kind: 'points', score: player.score });
  return out.slice(0, MAX_HIGHLIGHTS);
}

/** The three categories where the player ranks best, ties broken by points. */
export function strongestCategories(player: PlayerRecord, count = 3): PlayerCategory[] {
  return player.categories
    .filter((c): c is PlayerCategory & { rank: number } => c.rank !== undefined && c.outcome !== null)
    .sort((a, b) => a.rank - b.rank || (b.points ?? 0) - (a.points ?? 0))
    .slice(0, count);
}

export type FeatKind = 'gem' | 'banner' | 'god-championed' | 'god-won' | 'unique' | 'rune' | 'branch' | 'branch-end';

export interface RareFeat {
  kind: FeatKind;
  /** Gem colour, banner id, god, unique, rune or branch name. */
  item: string;
  /** Banner tier, for banner feats. */
  tier?: number;
  /** Players holding it (for banners: at this tier or above). */
  holders: number;
}

/** Items the player holds that the fewest other players do. */
export function rareFeats(player: PlayerRecord, rarity: Rarity, count = 5): RareFeat[] {
  const feats: RareFeat[] = [];
  const add = (kind: FeatKind, items: string[], table: Record<string, number>): void => {
    for (const item of items) {
      const holders = table[item];
      if (holders) feats.push({ kind, item, holders });
    }
  };
  add('gem', player.gems, rarity.gems);
  add('god-championed', player.godsChampioned, rarity.godsChampioned);
  add('god-won', player.godsWon.filter((g) => g !== 'No God'), rarity.godsWon);
  add('unique', player.uniques, rarity.uniques);
  add('rune', player.runes, rarity.runes);
  add('branch', player.branchesEntered, rarity.branches);
  add('branch-end', player.branchEnds, rarity.branchEnds);
  for (const [id, tier] of Object.entries(player.banners)) {
    const holders = rarity.banners[id]?.[tier - 1];
    if (holders) feats.push({ kind: 'banner', item: id, tier, holders });
  }
  // Keep one feat per item kind and name; rarest first, then the more notable kinds.
  const order: FeatKind[] = ['banner', 'gem', 'unique', 'god-won', 'god-championed', 'rune', 'branch-end', 'branch'];
  return feats
    .sort((a, b) => a.holders - b.holders || order.indexOf(a.kind) - order.indexOf(b.kind) || a.item.localeCompare(b.item))
    .slice(0, count);
}

export type WithinReach =
  | { kind: 'collection'; collection: 'gems' | 'runes' | 'uniques'; missing: string[]; have: number; total: number }
  | { kind: 'banner'; bannerId: string; currentTier: number; nextTier: number; text: string };

/**
 * Nearest next steps, from list gaps and published banner tier text only:
 * collections missing one to three items (fewest missing first), then
 * banners held at tier 2 (showing the tier 3 text), then tier 1.
 */
export function withinReach(player: PlayerRecord, meta: TournamentMeta, rarity?: Rarity, count = 3): WithinReach[] {
  const out: WithinReach[] = [];
  const collections: Array<{ collection: 'gems' | 'runes' | 'uniques'; all: string[]; have: string[] }> = [
    { collection: 'gems', all: Object.keys(meta.gemBranches), have: player.gems },
    { collection: 'runes', all: meta.runes, have: player.runes },
  ];
  if (rarity) collections.push({ collection: 'uniques', all: Object.keys(rarity.uniques).sort(), have: player.uniques });
  const gaps = collections
    .map(({ collection, all, have }) => {
      const held = new Set(have);
      return { collection, missing: all.filter((x) => !held.has(x)), have: held.size, total: all.length };
    })
    .filter((g) => g.have > 0 && g.missing.length >= 1 && g.missing.length <= 3)
    .sort((a, b) => a.missing.length - b.missing.length);
  for (const g of gaps) out.push({ kind: 'collection', ...g });

  for (const tier of [2, 1]) {
    for (const banner of meta.banners) {
      if (player.banners[banner.id] === tier) {
        out.push({ kind: 'banner', bannerId: banner.id, currentTier: tier, nextTier: tier + 1, text: banner.tiers[tier] });
      }
    }
  }
  return out.slice(0, count);
}
