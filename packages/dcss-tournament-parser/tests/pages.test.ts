import { describe, expect, it } from 'vitest';
import {
  parseAllPlayersRanks,
  parseBannerCollection,
  parseBestHighScore,
  parseClanPage,
  parseComboHighScores,
  parseComboScoreboard,
  parseExploration,
  parseFastestRealTimeWin,
  parseGemCollection,
  parseLowestTurncountWin,
  parseNemelexChoice,
  parsePiety,
  parsePlayerPage,
  parseStreakLength,
  parseTeams,
  parseUniqueHarvesting,
  parseWinRate,
  parseZigguratDiving,
} from '../src/index.js';
import { fixture } from './helpers.js';

const row = <T extends { slug: string }>(rows: T[], slug: string): T => {
  const r = rows.find((x) => x.slug === slug);
  if (!r) throw new Error(`no row for ${slug}`);
  return r;
};

describe('overview pages', () => {
  it('all-players-ranks: rows, categories with max, removed skipped but counted', () => {
    const page = parseAllPlayersRanks(fixture('all-players-ranks.html'));
    expect(page.lastUpdated).toMatch(/^2026-12-20 .* UTC$/);
    expect(page.rows.some((r) => r.slug === 'removed')).toBe(false);
    expect(page.removedScores.length).toBe(1);
    expect(page.categories).toHaveLength(14);
    expect(page.categories.find((c) => c.name === 'Exploration')?.max).toBe(102);
    const h = row(page.rows, 'henryci');
    expect(h).toMatchObject({ rank: 29, score: 67_514, clanSlug: 'onion-delvers-henryci', clanName: 'Onion Delvers' });
    expect(h.values["Nemelex' Choice"]).toBeNull();
    expect(h.values['Fastest Real Time Win']).toBe('6,208');
    expect(row(page.rows, 'themeinteam').name).toBe('TheMeInTeam');
  });

  it('teams: clan with captain and members', () => {
    const page = parseTeams(fixture('teams.html'));
    const c = row(page.rows, 'onion-delvers-henryci');
    expect(c).toMatchObject({ rank: 17, score: 64_042, captainSlug: 'henryci' });
    expect(c.members.map((m) => m.slug)).toEqual(['henryci', 'rrcipolla']);
    expect(page.categories).toHaveLength(13);
  });
});

describe('category ranking pages', () => {
  it('win rate', () => {
    expect(row(parseWinRate(fixture('win-rate.html')).rows, 'henryci')).toMatchObject({ winRate: 12.16, wins: 9, games: 73 });
  });

  it('exploration: three lists in one cell (individual and clan)', () => {
    const h = row(parseExploration(fixture('exploration.html')).rows, 'henryci');
    expect(h.progress).toBe(102);
    expect(h.branchesEntered).toContain('Gulch');
    expect(h.branchEnds).toContain('Abyss');
    expect(h.runes).toHaveLength(17);
    const clan = row(parseExploration(fixture('clan-exploration.html')).rows, 'onion-delvers-henryci');
    expect(clan.progress).toBe(102);
  });

  it('piety: championed and won lists with normalised gods', () => {
    const h = row(parsePiety(fixture('piety.html')).rows, 'henryci');
    expect(h.progress).toBe(11);
    expect(h.championed).toEqual(['Makhleb', 'Okawaru', 'Ru', 'Trog', 'Vehumet', 'The Shining One']);
    expect(h.won).not.toContain('Ru');
  });

  it('gem collection', () => {
    const r = row(parseGemCollection(fixture('gem-collection.html')).rows, 'rrcipolla');
    expect(r.progress).toBe(6);
    expect(r.gems).toHaveLength(6);
  });

  it('unique harvesting: ghosts are a count, not a name', () => {
    const h = row(parseUniqueHarvesting(fixture('unique-harvesting.html')).rows, 'henryci');
    expect(h.progress).toBe(96);
    expect(h.ghosts).toBe(3);
    expect(h.uniques).toHaveLength(93);
    expect(h.uniques.some((u) => /ghost/.test(u))).toBe(false);
  });

  it('banner collection: god and tier from image alts', () => {
    const h = row(parseBannerCollection(fixture('banner-collection.html')).rows, 'henryci');
    expect(h.progress).toBe(46);
    expect(h.tiers.Ashenzari).toBe(3);
    expect(h.tiers['Wu Jian']).toBe(1);
    expect(h.tiers.Hepliaklqana).toBeUndefined();
  });

  it('best score, lowest turns and fastest win', () => {
    expect(row(parseBestHighScore(fixture('best-high-score.html')).rows, 'henryci')).toMatchObject({
      rank: 76,
      value: 15_609_001,
      species: 'Mountain Dwarf',
      background: 'Gladiator',
    });
    expect(row(parseLowestTurncountWin(fixture('lowest-turncount-win.html')).rows, 'rrcipolla').value).toBe(59_296);
    expect(row(parseFastestRealTimeWin(fixture('fastest-real-time-win.html')).rows, 'henryci').value).toBe(6208);
  });

  it('clan best-of pages name the member responsible', () => {
    expect(row(parseBestHighScore(fixture('clan-best-high-score.html')).rows, 'onion-delvers-henryci').responsible).toEqual(['rrcipolla']);
    expect(row(parseFastestRealTimeWin(fixture('clan-fastest-real-time-win.html')).rows, 'onion-delvers-henryci').responsible).toEqual([
      'rrcipolla',
    ]);
    expect(row(parseZigguratDiving(fixture('clan-ziggurat-diving.html')).rows, 'onion-delvers-henryci').responsible).toEqual(['henryci']);
    expect(row(parseStreakLength(fixture('clan-streak-length.html')).rows, 'onion-delvers-henryci').responsible).toEqual(['henryci']);
  });

  it('streak length: first table only, breaker dropped', () => {
    const page = parseStreakLength(fixture('streak-length.html'));
    const h = row(page.rows, 'henryci');
    expect(h.length).toBe(2);
    expect(h.games.map((g) => g.char)).toEqual(['MDGl', 'GrEE']);
    // TheMeInTeam appears once, from the first table.
    expect(page.rows.filter((r) => r.slug === 'themeinteam')).toHaveLength(1);
    expect(row(page.rows, 'themeinteam').games.every((g) => g.char !== '?')).toBe(true);
  });

  it('combo high scores: won combos are bold; clan cells name the holder', () => {
    const r = row(parseComboHighScores(fixture('combo-high-scores.html')).rows, 'rrcipolla');
    expect(r.score).toBe(22);
    expect(r.combos.map((c) => c.char).sort()).toEqual(['CoSu', 'DESu', 'GrEE', 'ReBe']);
    expect(r.combos.find((c) => c.char === 'DESu')?.won).toBe(true);
    const clan = row(parseComboHighScores(fixture('clan-combo-high-scores.html')).rows, 'onion-delvers-henryci');
    expect(clan.combos.find((c) => c.char === 'MDGl')?.player).toBe('henryci');
    // A record note inside the bold does not hide the won state or become the player.
    const sekai = row(parseComboHighScores(fixture('combo-high-scores.html')).rows, 'sekai');
    expect(sekai.combos.find((c) => c.char === 'VSHs')).toMatchObject({ won: true, player: undefined });
  });

  it('nemelex choice and ziggurat diving', () => {
    const nem = parseNemelexChoice(fixture('nemelex-choice.html'));
    expect(nem.rows.length).toBeGreaterThan(0);
    expect(nem.rows[0].games.length).toBeGreaterThan(0);
    expect(row(parseZigguratDiving(fixture('ziggurat-diving.html')).rows, 'henryci')).toMatchObject({ floors: 140, completed: 5 });
  });

  it('combo scoreboard: three tables', () => {
    const board = parseComboScoreboard(fixture('combo-scoreboard.html'));
    expect(board.combos.find((r) => r.char === 'MDGl')?.slug).toBe('henryci');
    expect(board.backgrounds.find((r) => r.char === 'VSHs')).toMatchObject({ slug: 'sekai', key: 'Hexslinger' });
  });
});

describe('entity pages', () => {
  it('player page: rank line, clan, wins, categories with points, banners', () => {
    const p = parsePlayerPage(fixture('players/henryci.html'));
    expect(p).toMatchObject({ name: 'henryci', rank: 29, rankOf: 1655, clan: { slug: 'onion-delvers-henryci', name: 'Onion Delvers' } });
    expect(p.wonGames).toHaveLength(9);
    expect(p.categories).toHaveLength(14);
    expect(p.categories.find((c) => c.id === 'nemelex-choice')).toEqual({ id: 'nemelex-choice', outcome: null, points: undefined });
    expect(p.banners).toHaveLength(25);
    expect(p.banners[0]).toMatchObject({ god: 'Ashenzari', name: 'Explorer', tier: 3 });
    expect(p.banners.find((b) => b.name === 'Slow & Steady')?.tier).toBe(2);
  });

  it('player page: the "No games" placeholder row is not a win', () => {
    const html = fixture('players/henryci.html').replace(
      /(<caption class="sr-only">Recent wins[^<]*<\/caption>\s*<thead>[\s\S]*?<\/thead>)[\s\S]*?<\/table>/,
      "$1\n<tr><td colspan='8'>No games</td></tr></table>",
    );
    expect(parsePlayerPage(html).wonGames).toEqual([]);
  });

  it('player page: Streak Length is worth up to 20,000 points', () => {
    const p = parsePlayerPage(fixture('players/themeinteam.html'));
    expect(p.categories.find((c) => c.id === 'streak-length')?.points).toBe(20_000);
  });

  it('clan page: captain, members, rank, wins only', () => {
    const c = parseClanPage(fixture('clans/onion-delvers-henryci.html'));
    expect(c).toMatchObject({ name: 'Onion Delvers', captainSlug: 'henryci', memberSlugs: ['rrcipolla'], rank: 17, rankOf: 96 });
    expect(c.wins.length).toBeGreaterThan(0);
    expect(c.wins.every((w) => w.place === undefined)).toBe(true);
    expect(JSON.stringify(c.wins)).not.toMatch(/escaped|slain|demolished/);
    expect(c.categories.find((x) => x.id === 'winning')?.outcome).toBe('7/12');
  });
});
