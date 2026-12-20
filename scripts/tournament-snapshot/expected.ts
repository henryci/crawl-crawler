/**
 * Known final 0.35 values (TOURNAMENT_PAGES_BRIEF.md section 10). The
 * snapshot exits non-zero when any of them does not match, which catches a
 * parser regression or a change on the source site.
 */
import type { AssembledSnapshot, CategoryId, PlayerRecord } from 'dcss-tournament-parser';

interface ExpectedPlayer {
  rank: number;
  score: number;
  wins: number;
  games: number;
  winRate: number;
  previous: { rank: number; score: number };
  categories: Partial<Record<CategoryId, [string | null, number | undefined]>>;
}

const PLAYERS: Record<string, ExpectedPlayer> = {
  henryci: {
    rank: 29,
    score: 67_514,
    wins: 9,
    games: 73,
    winRate: 12.16,
    previous: { rank: 73, score: 49_249 },
    categories: {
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
  },
  rrcipolla: {
    rank: 81,
    score: 50_235,
    wins: 4,
    games: 148,
    winRate: 2.68,
    previous: { rank: 202, score: 33_267 },
    categories: {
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
  },
};

function checkPlayer(slug: string, p: PlayerRecord | undefined, e: ExpectedPlayer, fail: (m: string) => void): void {
  if (!p) return fail(`${slug}: no record`);
  const eq = (field: string, actual: unknown, expected: unknown): void => {
    if (actual !== expected) fail(`${slug} ${field}: got ${String(actual)}, expected ${String(expected)}`);
  };
  eq('rank', p.rank, e.rank);
  eq('score', p.score, e.score);
  eq('wins', p.wins, e.wins);
  eq('games', p.games, e.games);
  eq('winRate', p.winRate, e.winRate);
  eq('previous.rank', p.previous?.rank, e.previous.rank);
  eq('previous.score', p.previous?.score, e.previous.score);
  for (const [id, [outcome, points]] of Object.entries(e.categories)) {
    const c = p.categories.find((x) => x.id === id);
    eq(`${id} outcome`, c?.outcome ?? null, outcome);
    eq(`${id} points`, c?.points, points);
  }
}

export function checkExpected(out: AssembledSnapshot): string[] {
  if (out.meta.version !== '0.35') return [];
  const failures: string[] = [];
  const fail = (m: string): void => {
    failures.push(m);
  };
  for (const [slug, e] of Object.entries(PLAYERS)) {
    checkPlayer(slug, out.players.find((p) => p.slug === slug), e, fail);
  }
  const clan = out.clans.find((c) => c.slug === 'onion-delvers-henryci');
  if (!clan) {
    fail('onion-delvers-henryci: no record');
  } else {
    const cat = (id: CategoryId): string | null | undefined => clan.categories.find((c) => c.id === id)?.outcome;
    const checks: Array<[string, unknown, unknown]> = [
      ['rank', clan.rank, 17],
      ['rankOf', clan.rankOf, 96],
      ['score', clan.score, 64_042],
      ['winning', cat('winning'), '7/12'],
      ['piety', cat('piety'), '15/50'],
      ['gems', cat('gem-collection'), '12/13'],
      ['banners', cat('banner-collection'), '49/100'],
    ];
    const credited = (kind: string, char?: string): string =>
      clan.attributions
        .filter((a) => a.kind === kind && (char === undefined || a.char === char))
        .flatMap((a) => a.memberSlugs)
        .join(',');
    checks.push(
      ['best score', credited('best-high-score'), 'rrcipolla'],
      ['fewest turns', credited('lowest-turncount-win'), 'rrcipolla'],
      ['fastest win', credited('fastest-real-time-win'), 'rrcipolla'],
      ['streak', credited('streak-length'), 'henryci'],
      ['ziggurat', credited('ziggurat-diving'), 'henryci'],
      ['combo DESu', credited('combo-high-score', 'DESu'), 'rrcipolla'],
      ['combo CoSu', credited('combo-high-score', 'CoSu'), 'rrcipolla'],
      ['combo ReBe', credited('combo-high-score', 'ReBe'), 'rrcipolla'],
      ['combo GrEE', credited('combo-high-score', 'GrEE'), 'rrcipolla'],
      ['combo MDGl', credited('combo-high-score', 'MDGl'), 'henryci'],
    );
    for (const [field, actual, expected] of checks) {
      if (actual !== expected) fail(`onion-delvers ${field}: got ${String(actual)}, expected ${String(expected)}`);
    }
  }
  const leader = out.players.find((p) => p.slug === 'themeinteam');
  const streak = leader?.categories.find((c) => c.id === 'streak-length');
  if (streak?.points !== 20_000) fail(`themeinteam streak-length points: got ${String(streak?.points)}, expected 20000`);
  return failures;
}
