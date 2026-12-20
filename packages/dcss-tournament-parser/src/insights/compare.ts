/** Head to head: published results side by side, plus set comparisons of published lists. */
import type { CategoryId } from '../categories.js';
import type { PlayerRecord, TournamentMeta } from '../types.js';

export type Side = 'a' | 'b' | 'tie';

export interface CategoryComparison {
  id: CategoryId;
  a: { outcome: string | null; points: number };
  b: { outcome: string | null; points: number };
  leader: Side;
}

export interface BannerDifference {
  bannerId: string;
  a: number;
  b: number;
  higher: 'a' | 'b';
  /** Requirement text of the higher tier. */
  text: string;
}

export interface SetComparison {
  onlyA: string[];
  onlyB: string[];
  both: string[];
}

export interface SharedWin {
  char: string;
  a: { bestScore: number; fewestTurns: number };
  b: { bestScore: number; fewestTurns: number };
}

export interface Comparison {
  /** Categories where at least one player has a result. */
  categories: CategoryComparison[];
  led: { a: number; b: number; tie: number };
  bannerDifferences: BannerDifference[];
  bannersLevel: number;
  sets: {
    gems: SetComparison;
    uniques: SetComparison;
    godsChampioned: SetComparison;
    godsWon: SetComparison;
    branches: SetComparison;
    branchEnds: SetComparison;
    runes: SetComparison;
    comboRecords: SetComparison;
  };
  sharedWins: SharedWin[];
}

export function compareSets(a: string[], b: string[]): SetComparison {
  const setA = new Set(a);
  const setB = new Set(b);
  const sort = (xs: string[]): string[] => [...xs].sort((x, y) => x.localeCompare(y));
  return {
    onlyA: sort([...setA].filter((x) => !setB.has(x))),
    onlyB: sort([...setB].filter((x) => !setA.has(x))),
    both: sort([...setA].filter((x) => setB.has(x))),
  };
}

function bestWins(player: PlayerRecord): Map<string, { bestScore: number; fewestTurns: number }> {
  const out = new Map<string, { bestScore: number; fewestTurns: number }>();
  for (const g of player.wonGames) {
    const cur = out.get(g.char);
    out.set(g.char, {
      bestScore: Math.max(cur?.bestScore ?? 0, g.score),
      fewestTurns: Math.min(cur?.fewestTurns ?? Infinity, g.turns),
    });
  }
  return out;
}

export function comparePlayers(a: PlayerRecord, b: PlayerRecord, meta: TournamentMeta): Comparison {
  const categories: CategoryComparison[] = [];
  const led = { a: 0, b: 0, tie: 0 };
  for (const cat of meta.categories) {
    const ca = a.categories.find((c) => c.id === cat.id);
    const cb = b.categories.find((c) => c.id === cat.id);
    const outcomeA = ca?.outcome ?? null;
    const outcomeB = cb?.outcome ?? null;
    if (outcomeA === null && outcomeB === null) continue;
    const pa = ca?.points ?? 0;
    const pb = cb?.points ?? 0;
    const leader: Side = pa > pb ? 'a' : pb > pa ? 'b' : 'tie';
    led[leader]++;
    categories.push({ id: cat.id, a: { outcome: outcomeA, points: pa }, b: { outcome: outcomeB, points: pb }, leader });
  }

  const bannerDifferences: BannerDifference[] = [];
  let bannersLevel = 0;
  for (const banner of meta.banners) {
    const ta = a.banners[banner.id] ?? 0;
    const tb = b.banners[banner.id] ?? 0;
    if (ta === tb) {
      bannersLevel++;
      continue;
    }
    const higher = ta > tb ? 'a' : 'b';
    bannerDifferences.push({ bannerId: banner.id, a: ta, b: tb, higher, text: banner.tiers[Math.max(ta, tb) - 1] });
  }
  // A's higher banners first, biggest gaps first, as in the reference.
  bannerDifferences.sort((x, y) => (x.higher === y.higher ? Math.abs(y.a - y.b) - Math.abs(x.a - x.b) || Math.max(y.a, y.b) - Math.max(x.a, x.b) : x.higher === 'a' ? -1 : 1));

  const winsA = bestWins(a);
  const winsB = bestWins(b);
  const sharedWins: SharedWin[] = [...winsA.entries()]
    .sort(([x], [y]) => x.localeCompare(y))
    .flatMap(([char, winA]) => {
      const winB = winsB.get(char);
      return winB ? [{ char, a: winA, b: winB }] : [];
    });

  return {
    categories,
    led,
    bannerDifferences,
    bannersLevel,
    sets: {
      gems: compareSets(a.gems, b.gems),
      uniques: compareSets(a.uniques, b.uniques),
      godsChampioned: compareSets(a.godsChampioned, b.godsChampioned),
      godsWon: compareSets(a.godsWon, b.godsWon),
      branches: compareSets(a.branchesEntered, b.branchesEntered),
      branchEnds: compareSets(a.branchEnds, b.branchEnds),
      runes: compareSets(a.runes, b.runes),
      comboRecords: compareSets(
        a.comboHighScores.map((c) => c.char),
        b.comboHighScores.map((c) => c.char),
      ),
    },
    sharedWins,
  };
}
