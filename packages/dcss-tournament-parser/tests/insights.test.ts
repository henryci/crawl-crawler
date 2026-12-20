import { describe, expect, it } from 'vitest';
import {
  clanContributions,
  comparePlayers,
  highlights,
  memberAwards,
  rareFeats,
  strongestCategories,
  withinReach,
} from '../src/index.js';
import { assembled, player } from './helpers.js';

const bannerIdByName = (name: string): string => {
  const b = assembled().meta.banners.find((x) => x.name === name);
  if (!b) throw new Error(`no banner ${name}`);
  return b.id;
};

describe('comparePlayers: henryci vs rrcipolla', () => {
  const cmp = comparePlayers(player('henryci'), player('rrcipolla'), assembled().meta);

  it('leads 8, 4 and 1 tied of 13 (Nemelex dropped: neither has a result)', () => {
    expect(cmp.categories).toHaveLength(13);
    expect(cmp.led).toEqual({ a: 8, b: 4, tie: 1 });
    expect(cmp.categories.some((c) => c.id === 'nemelex-choice')).toBe(false);
  });

  it('eight banners differ, in the directions the brief lists', () => {
    expect(cmp.bannerDifferences).toHaveLength(8);
    expect(cmp.bannersLevel).toBe(17);
    const diff = (name: string): [number, number] | undefined => {
      const d = cmp.bannerDifferences.find((x) => x.bannerId === bannerIdByName(name));
      return d ? [d.a, d.b] : undefined;
    };
    expect(diff('Descent Into Madness')).toEqual([3, 2]);
    expect(diff('Angel of Justice')).toEqual([3, 2]);
    expect(diff('Slow & Steady')).toEqual([2, 1]);
    expect(diff('Prophet')).toEqual([2, 1]);
    expect(diff('Spiteful')).toEqual([1, 0]);
    expect(diff('Gelatinous Body')).toEqual([1, 2]);
    expect(diff('Inheritor')).toEqual([0, 1]);
    expect(diff("Nemelex' Choice")).toEqual([0, 1]);
  });

  it('both won GrEE and MiBe', () => {
    expect(cmp.sharedWins.map((w) => w.char)).toEqual(['GrEE', 'MiBe']);
    const mibe = cmp.sharedWins.find((w) => w.char === 'MiBe');
    expect(mibe?.a.fewestTurns).toBe(70_732);
    expect(mibe?.b.fewestTurns).toBe(59_296);
  });

  it('gems and uniques only henryci holds', () => {
    expect(cmp.sets.gems.onlyA).toEqual(['azure', 'jade', 'mossy', 'prismatic', 'shimmering', 'shining']);
    expect(cmp.sets.gems.onlyB).toEqual([]);
    expect(cmp.sets.uniques.onlyA).toEqual([
      'Dissolution',
      'Ignacio',
      'Khufu',
      'Margery',
      'Nobody',
      'Sojobo',
      'the Lernaean hydra',
      'the Serpent of Hell',
    ]);
  });

  it('combo records each holds', () => {
    expect(cmp.sets.comboRecords.onlyA).toEqual(['MDGl']);
    expect(cmp.sets.comboRecords.onlyB).toEqual(['CoSu', 'DESu', 'GrEE', 'ReBe']);
  });
});

describe('player insights', () => {
  it('highlights: best moments first, at most six', () => {
    const h = highlights(player('henryci'));
    expect(h[0]).toMatchObject({ kind: 'first-win' });
    expect(h.map((x) => x.kind)).toEqual(['first-win', 'best-score', 'fastest-win', 'fewest-turns', 'best-streak', 'combo-records']);
  });

  it('highlights: a player without a page still has fallbacks', () => {
    const h = highlights(player('singyu'), assembled().rarity);
    expect(h.length).toBeGreaterThanOrEqual(3);
    expect(h.every((x) => x.kind !== 'first-win')).toBe(true);
  });

  it('strongest categories: best rank first', () => {
    const top = strongestCategories(player('henryci'));
    expect(top).toHaveLength(3);
    expect(top.every((c) => c.rank === 1)).toBe(true);
  });

  it('rare feats: fewest holders first', () => {
    const feats = rareFeats(player('henryci'), assembled().rarity);
    expect(feats.length).toBeGreaterThan(0);
    for (let i = 1; i < feats.length; i++) expect(feats[i].holders).toBeGreaterThanOrEqual(feats[i - 1].holders);
  });

  it('within reach: one missing gem, then tier 2 banners', () => {
    const reach = withinReach(player('henryci'), assembled().meta);
    expect(reach[0]).toEqual({ kind: 'collection', collection: 'gems', missing: ['sanguine'], have: 12, total: 13 });
    expect(reach[1]).toMatchObject({ kind: 'banner', currentTier: 2, nextTier: 3 });
  });
});

describe('clan insights', () => {
  const out = assembled();
  const clan = out.clans.find((c) => c.slug === 'onion-delvers-henryci');
  if (!clan) throw new Error('fixture clan missing');
  const members = [player('henryci'), player('rrcipolla')];

  it('items exactly one member holds', () => {
    const c = clanContributions(members);
    expect(c.collections.gems.solo.henryci).toEqual(['azure', 'jade', 'mossy', 'prismatic', 'shimmering', 'shining']);
    expect(c.collections.gems.solo.rrcipolla).toBeUndefined();
    expect(c.collections.uniques.solo.henryci).toContain('Sojobo');
    expect(c.collections.gems.shared).toContain('smoky');
  });

  it('banner tiers: the clan holds the highest, brought by a lone holder', () => {
    const c = clanContributions(members);
    const madness = c.banners.find((b) => b.bannerId === bannerIdByName('Descent Into Madness'));
    expect(madness).toEqual({ bannerId: bannerIdByName('Descent Into Madness'), tier: 3, holders: ['henryci'] });
    const jiyva = c.banners.find((b) => b.bannerId === bannerIdByName('Gelatinous Body'));
    expect(jiyva?.holders).toEqual(['rrcipolla']);
  });

  it('every member gets exactly one, different award', () => {
    const awards = memberAwards(clan, members);
    expect(awards.map((a) => a.slug)).toEqual(['henryci', 'rrcipolla']);
    expect(new Set(awards.map((a) => a.award)).size).toBe(2);
    expect(awards.find((a) => a.slug === 'rrcipolla')?.award).toBe('speedster');
    expect(awards.find((a) => a.slug === 'henryci')?.award).toBe('streaker');
  });
});
