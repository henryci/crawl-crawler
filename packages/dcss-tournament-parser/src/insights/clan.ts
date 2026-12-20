/**
 * What each clan member brought, from set comparisons of members' published
 * lists and the attributions the site prints. No points are attributed.
 */
import type { CategoryId } from '../categories.js';
import type { ClanAttribution, ClanRecord, PlayerRecord } from '../types.js';
import { strongestCategories } from './player.js';

export type CollectionKey = 'gems' | 'godsChampioned' | 'godsWon' | 'uniques' | 'branchesEntered' | 'branchEnds' | 'runes';

export const COLLECTION_KEYS: readonly CollectionKey[] = [
  'gems',
  'godsChampioned',
  'godsWon',
  'uniques',
  'branchesEntered',
  'branchEnds',
  'runes',
];

export interface CollectionContribution {
  /** Member slug to items only that member holds. */
  solo: Record<string, string[]>;
  /** Items two or more members hold. */
  shared: string[];
}

export interface BannerContribution {
  bannerId: string;
  /** The clan's tier: the highest any member holds. */
  tier: number;
  /** Members holding that tier. One member means they alone brought it. */
  holders: string[];
}

export interface ClanContributions {
  collections: Record<CollectionKey, CollectionContribution>;
  banners: BannerContribution[];
}

export function clanContributions(members: PlayerRecord[]): ClanContributions {
  const collections = {} as Record<CollectionKey, CollectionContribution>;
  for (const key of COLLECTION_KEYS) {
    const holders = new Map<string, string[]>();
    for (const m of members) {
      for (const item of new Set(m[key])) {
        if (key === 'godsWon' && item === 'No God') continue;
        holders.set(item, [...(holders.get(item) ?? []), m.slug]);
      }
    }
    const solo: Record<string, string[]> = {};
    const shared: string[] = [];
    for (const [item, who] of [...holders.entries()].sort(([x], [y]) => x.localeCompare(y))) {
      if (who.length === 1) (solo[who[0]] ??= []).push(item);
      else shared.push(item);
    }
    collections[key] = { solo, shared };
  }

  const bannerIds = new Set(members.flatMap((m) => Object.keys(m.banners)));
  const banners: BannerContribution[] = [...bannerIds].sort().map((bannerId) => {
    const tier = Math.max(...members.map((m) => m.banners[bannerId] ?? 0));
    return { bannerId, tier, holders: members.filter((m) => (m.banners[bannerId] ?? 0) === tier).map((m) => m.slug) };
  });
  return { collections, banners };
}

export type AwardId =
  | 'speedster'
  | 'high-scorer'
  | 'efficient'
  | 'streaker'
  | 'ziggurat-diver'
  | 'record-holder'
  | 'collector'
  | 'explorer'
  | 'slayer'
  | 'devout'
  | 'banner-bearer'
  | 'winner'
  | 'most-games'
  | 'best-category'
  | 'participant';

export interface MemberAward {
  slug: string;
  award: AwardId;
  /** For `best-category`: the member's best category. */
  categoryId?: CategoryId;
  /** The count or value behind the award, when there is one. */
  value?: number;
}

type Rule = { award: AwardId } & (
  | { from: 'attribution'; kind: ClanAttribution['kind'] }
  | { from: 'most'; measure: (m: PlayerRecord) => number }
);

/** Awards in priority order. Each goes to its clear leader if that member has no award yet. */
const AWARD_RULES: Rule[] = [
  { award: 'speedster', from: 'attribution', kind: 'fastest-real-time-win' },
  { award: 'high-scorer', from: 'attribution', kind: 'best-high-score' },
  { award: 'efficient', from: 'attribution', kind: 'lowest-turncount-win' },
  { award: 'streaker', from: 'attribution', kind: 'streak-length' },
  { award: 'ziggurat-diver', from: 'attribution', kind: 'ziggurat-diving' },
  { award: 'record-holder', from: 'most', measure: (m) => m.comboHighScores.length },
  { award: 'collector', from: 'most', measure: (m) => m.gems.length },
  { award: 'explorer', from: 'most', measure: (m) => m.branchesEntered.length + m.branchEnds.length + m.runes.length },
  { award: 'slayer', from: 'most', measure: (m) => m.uniques.length },
  { award: 'devout', from: 'most', measure: (m) => m.godsChampioned.length },
  { award: 'banner-bearer', from: 'most', measure: (m) => Object.keys(m.banners).length },
  { award: 'winner', from: 'most', measure: (m) => m.wins },
  { award: 'most-games', from: 'most', measure: (m) => m.games ?? 0 },
];

/** One award per member: the first rule they clearly lead, else their own best category. */
export function memberAwards(clan: ClanRecord, members: PlayerRecord[]): MemberAward[] {
  const given = new Map<string, MemberAward>();
  const present = new Set(members.map((m) => m.slug));
  for (const rule of AWARD_RULES) {
    if (rule.from === 'attribution') {
      const credited = clan.attributions.find((a) => a.kind === rule.kind);
      const slugs = (credited?.memberSlugs ?? []).filter((s) => present.has(s));
      if (slugs.length === 1 && !given.has(slugs[0])) {
        given.set(slugs[0], { slug: slugs[0], award: rule.award, value: credited?.value });
      }
      continue;
    }
    const scored = members.map((m) => ({ slug: m.slug, value: rule.measure(m) })).sort((x, y) => y.value - x.value);
    const [top, next] = scored;
    if (!top || top.value <= 0 || (next && next.value === top.value)) continue;
    if (!given.has(top.slug)) given.set(top.slug, { slug: top.slug, award: rule.award, value: top.value });
  }
  return members.map((m) => {
    const award = given.get(m.slug);
    if (award) return award;
    const best = strongestCategories(m, 1)[0] ?? [...m.categories].filter((c) => (c.points ?? 0) > 0).sort((x, y) => (y.points ?? 0) - (x.points ?? 0))[0];
    return best ? { slug: m.slug, award: 'best-category', categoryId: best.id } : { slug: m.slug, award: 'participant' };
  });
}
