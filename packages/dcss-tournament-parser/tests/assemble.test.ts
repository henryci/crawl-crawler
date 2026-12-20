import { describe, expect, it } from 'vitest';
import { assembled, player } from './helpers.js';
import type { CategoryId } from '../src/index.js';

/** Section 10 of the brief: [outcome, points] per category. */
const EXPECTED: Record<string, Partial<Record<CategoryId, [string | null, number | undefined]>>> = {
  henryci: {
    exploration: ['102/102', 10_000],
    piety: ['11/50', 2_200],
    'unique-harvesting': ['96/96', 10_000],
    winning: ['2/2', 10_000],
    'win-rate': ['12.16', 1_344],
    'streak-length': ['2', 2_222],
    'combo-high-scores': ['10', 521],
    'best-high-score': ['15,609,001', 2_514],
    'lowest-turncount-win': ['70,732', 1_833],
    'fastest-real-time-win': ['01:43:28', 3_049],
    'ziggurat-diving': ['140/140', 10_000],
    'gem-collection': ['12/13', 9_231],
    'banner-collection': ['46/100', 4_600],
  },
  rrcipolla: {
    exploration: ['100/102', 9_804],
    piety: ['8/50', 1_600],
    'unique-harvesting': ['88/96', 9_167],
    winning: ['2/2', 10_000],
    'win-rate': ['2.68', 296],
    'streak-length': [null, undefined],
    'combo-high-scores': ['22', 1_146],
    'best-high-score': ['15,695,230', 2_528],
    'lowest-turncount-win': ['59,296', 2_186],
    'fastest-real-time-win': ['01:32:36', 3_407],
    'ziggurat-diving': ['18/140', 1_286],
    'gem-collection': ['6/13', 4_615],
    'banner-collection': ['42/100', 4_200],
  },
};

describe('assemble: section 10 values', () => {
  it.each([
    ['henryci', 29, 67_514, 9, 73, 12.16, 73, 49_249],
    ['rrcipolla', 81, 50_235, 4, 148, 2.68, 202, 33_267],
  ])('%s headline', (slug, rank, score, wins, games, winRate, prevRank, prevScore) => {
    const p = player(slug);
    expect(p).toMatchObject({ rank, score, wins, games, winRate });
    expect(p.previous).toEqual({ version: '0.34', rank: prevRank, score: prevScore });
  });

  it.each(Object.keys(EXPECTED))('%s categories', (slug) => {
    const p = player(slug);
    expect(p.categories).toHaveLength(14);
    for (const [id, [outcome, points]] of Object.entries(EXPECTED[slug])) {
      const c = p.categories.find((x) => x.id === id);
      expect({ id, outcome: c?.outcome, points: c?.points }).toEqual({ id, outcome, points });
    }
  });

  it('Onion Delvers', () => {
    const clan = assembled().clans.find((c) => c.slug === 'onion-delvers-henryci');
    expect(clan).toMatchObject({ rank: 17, rankOf: 96, score: 64_042, captain: { slug: 'henryci' } });
    const outcome = (id: CategoryId): string | null | undefined => clan?.categories.find((c) => c.id === id)?.outcome;
    expect(outcome('winning')).toBe('7/12');
    expect(outcome('piety')).toBe('15/50');
    expect(outcome('gem-collection')).toBe('12/13');
    expect(outcome('banner-collection')).toBe('49/100');
    expect(clan?.categories).toHaveLength(13);
    const credited = (kind: string, char?: string): string[] =>
      (clan?.attributions ?? []).filter((a) => a.kind === kind && (!char || a.char === char)).flatMap((a) => a.memberSlugs);
    expect(credited('best-high-score')).toEqual(['rrcipolla']);
    expect(credited('lowest-turncount-win')).toEqual(['rrcipolla']);
    expect(credited('fastest-real-time-win')).toEqual(['rrcipolla']);
    expect(credited('streak-length')).toEqual(['henryci']);
    expect(credited('ziggurat-diving')).toEqual(['henryci']);
    for (const char of ['DESu', 'CoSu', 'ReBe', 'GrEE']) expect(credited('combo-high-score', char)).toEqual(['rrcipolla']);
    expect(credited('combo-high-score', 'MDGl')).toEqual(['henryci']);
  });
});

describe('assemble: rules', () => {
  it('drops zero-score players and removed accounts, but counts removed in totals', () => {
    const out = assembled();
    expect(out.players.some((p) => p.slug === '0aha')).toBe(false);
    expect(out.index.players.some((p) => p.slug === '0aha')).toBe(false);
    expect(out.players.some((p) => p.slug === 'removed')).toBe(false);
    expect(out.report.zeroScoreDropped).toBeGreaterThan(0);
    expect(out.meta.playersScored).toBe(out.players.length + 1);
  });

  it('builds a player without a page from ranking pages alone', () => {
    const last = player('singyu');
    expect(last.hasPlayerPage).toBe(false);
    expect(last.categories.every((c) => c.points === undefined)).toBe(true);
  });

  it('Streak Length parses as 20,000 points for the rank 2 player', () => {
    const p = player('themeinteam');
    expect(p.rank).toBe(2);
    expect(p.categories.find((c) => c.id === 'streak-length')?.points).toBe(20_000);
  });

  it('counts players strictly ahead', () => {
    expect(player('sekai').playersAhead).toBe(0);
    expect(player('themeinteam').playersAhead).toBe(1);
  });

  it('stores banner text once in meta and tiers per player', () => {
    const { meta } = assembled();
    expect(meta.banners).toHaveLength(25);
    expect(meta.banners.find((b) => b.id === 'wu-jian')?.name).toBe('Sifu');
    expect(player('henryci').banners.ashenzari).toBe(3);
    expect(meta.categories.find((c) => c.id === 'streak-length')?.maxPoints).toBe(20_000);
  });

  it('never stores death text', () => {
    const out = assembled();
    const text = JSON.stringify([out.players, out.clans]);
    expect(text).not.toMatch(/slain by|killed by|escaped with the Orb|demolished/);
  });
});
