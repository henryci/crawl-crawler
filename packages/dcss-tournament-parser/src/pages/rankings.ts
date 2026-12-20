/**
 * Parsers for the per-category ranking pages, one per page shape. Each works
 * on both the individual page and its clan version: the entity column is
 * `Player` on one and `Team` on the other, and clan pages add a column naming
 * the member responsible.
 */
import {
  columnIndex,
  extractTables,
  isDash,
  lastUpdated,
  linkedItems,
  parseDuration,
  parseNumber,
  requireColumn,
  slugFromHref,
  splitList,
  type Cell,
  type Table,
} from '../html.js';
import { normalizeGod } from '../categories.js';
import type {
  BannerRow,
  ComboEntry,
  ComboHighScoreRow,
  ComboScoreboard,
  ExplorationRow,
  GemRow,
  NemelexRow,
  PageResult,
  PietyRow,
  RankedRow,
  ScoreboardRecord,
  StreakRow,
  UniqueRow,
  WinGameRow,
  WinRateRow,
  ZigguratRow,
} from '../types.js';
import { REMOVED_PLAYER } from './ranks.js';

interface Context {
  table: Table;
  col: (...names: string[]) => number;
  opt: (...names: string[]) => number;
}

/**
 * Walk the rows of a page's table, skipping removed players, and map each to
 * a record. `tableIndex` picks the table when a page has several.
 */
function rankedPage<T>(
  html: string,
  map: (cells: Cell[], ctx: Context) => T | null,
  tableIndex = 0,
): PageResult<RankedRow<T>> {
  const table = extractTables(html)[tableIndex];
  if (!table) throw new Error('Ranking table not found');
  const ctx: Context = {
    table,
    col: (...names) => requireColumn(table, ...names),
    opt: (...names) => columnIndex(table, ...names),
  };
  const rankCol = ctx.col('#');
  const entityCol = ctx.col('Player', 'Team', 'Clan');
  const rows: RankedRow<T>[] = [];
  for (const cells of table.rows) {
    const entity = cells[entityCol];
    if (!entity) continue;
    const name = entity.text;
    const slug = slugFromHref(entity.links[0]);
    if (!slug || name.toLowerCase() === REMOVED_PLAYER) continue;
    const data = map(cells, ctx);
    if (data === null) continue;
    rows.push({ rank: parseNumber(cells[rankCol].text) ?? 0, slug, name, ...data });
  }
  return { rows, lastUpdated: lastUpdated(html) };
}

/** Members a clan page credits, from its "Player Responsible" style column. */
function responsible(cells: Cell[], ctx: Context): string[] | undefined {
  // Individual pages have no Team column; there `Player` is the entity.
  if (ctx.opt('Team') < 0) return undefined;
  const i = ctx.opt('Player Responsible', 'Player(s)', 'Player');
  return i >= 0 ? splitList(cells[i]?.text ?? '') : undefined;
}

function progress(cells: Cell[], ctx: Context): number {
  const i = ctx.table.columns.findIndex((c) => /progress|completion|scored ziggurat floors/i.test(c.name));
  return parseNumber(cells[i]?.text ?? '') ?? 0;
}

export function parseWinRate(html: string): PageResult<RankedRow<WinRateRow>> {
  return rankedPage(html, (cells, ctx) => ({
    winRate: parseNumber(cells[ctx.col('Win Percentage')].text) ?? 0,
    wins: parseNumber(cells[ctx.col('Wins')].text) ?? 0,
    games: parseNumber(cells[ctx.col('Games Played')].text) ?? 0,
  }));
}

/** `Branches Entered: a, b Branch Ends Reached: c Runes Collected: d` */
export function parseExploration(html: string): PageResult<RankedRow<ExplorationRow>> {
  return rankedPage(html, (cells, ctx) => {
    const text = cells[cells.length - 1].text;
    const section = (label: string): string[] => {
      const m = new RegExp(`${label}:\\s*(.*?)(?=(Branches Entered|Branch Ends Reached|Runes Collected):|$)`, 'i').exec(text);
      return m ? splitList(m[1]) : [];
    };
    return {
      progress: progress(cells, ctx),
      branchesEntered: section('Branches Entered'),
      branchEnds: section('Branch Ends Reached'),
      runes: section('Runes Collected'),
    };
  });
}

export function parsePiety(html: string): PageResult<RankedRow<PietyRow>> {
  return rankedPage(html, (cells, ctx) => ({
    progress: progress(cells, ctx),
    championed: splitList(cells[ctx.col('Gods Championed...')].text).map(normalizeGod),
    won: splitList(cells[ctx.col('...and won')].text).map(normalizeGod),
  }));
}

export function parseGemCollection(html: string): PageResult<RankedRow<GemRow>> {
  return rankedPage(html, (cells, ctx) => ({
    progress: progress(cells, ctx),
    gems: splitList(cells[ctx.col('Gems Collected')].text),
  }));
}

export function parseUniqueHarvesting(html: string): PageResult<RankedRow<UniqueRow>> {
  return rankedPage(html, (cells, ctx) => {
    const items = splitList(cells[ctx.col('Uniques Slain')].text);
    let ghosts: number | undefined;
    const uniques: string[] = [];
    for (const item of items) {
      const g = /^(\d+)\s+ghosts?$/i.exec(item);
      if (g) ghosts = Number(g[1]);
      else uniques.push(item);
    }
    return { progress: progress(cells, ctx), uniques, ghosts };
  });
}

/** Banner images read `alt="<God> <tier>"`. */
export function parseBannerCollection(html: string): PageResult<RankedRow<BannerRow>> {
  return rankedPage(html, (cells, ctx) => {
    const tiers: Record<string, number> = {};
    for (const alt of cells[cells.length - 1].imgAlts) {
      const m = /^(.*\S)\s+([123])$/.exec(alt.trim());
      if (m) tiers[normalizeGod(m[1])] = Number(m[2]);
    }
    return { progress: progress(cells, ctx), tiers };
  });
}

function winGame(cells: Cell[], ctx: Context, valueCols: string[], parse: (t: string) => number | null): WinGameRow | null {
  const value = parse(cells[ctx.col(...valueCols)].text);
  if (value === null) return null;
  const morgueCol = ctx.opt('Morgue');
  const xl = ctx.opt('XL');
  const runes = ctx.opt('Runes');
  const turns = ctx.opt('Turns');
  return {
    value,
    species: cells[ctx.col('Species')]?.text ?? '',
    background: cells[ctx.col('Background')]?.text ?? '',
    xl: xl >= 0 ? (parseNumber(cells[xl].text) ?? undefined) : undefined,
    runes: runes >= 0 ? (parseNumber(cells[runes].text) ?? undefined) : undefined,
    turns: turns >= 0 && turns !== ctx.opt(...valueCols) ? (parseNumber(cells[turns].text) ?? undefined) : undefined,
    morgue: morgueCol >= 0 ? cells[morgueCol].links[0] : undefined,
    responsible: responsible(cells, ctx),
  };
}

export function parseBestHighScore(html: string): PageResult<RankedRow<WinGameRow>> {
  return rankedPage(html, (cells, ctx) => winGame(cells, ctx, ['Score'], parseNumber));
}

export function parseLowestTurncountWin(html: string): PageResult<RankedRow<WinGameRow>> {
  return rankedPage(html, (cells, ctx) => winGame(cells, ctx, ['Turns'], parseNumber));
}

/** Value is the duration in seconds. */
export function parseFastestRealTimeWin(html: string): PageResult<RankedRow<WinGameRow>> {
  return rankedPage(html, (cells, ctx) => winGame(cells, ctx, ['Duration'], parseDuration));
}

/**
 * Streak Length uses only the first table ("Top Active Streaks" follows it).
 * Games after "streak breaker:" and placeholder `?` entries are dropped.
 */
export function parseStreakLength(html: string): PageResult<RankedRow<StreakRow>> {
  return rankedPage(html, (cells, ctx) => {
    const length = parseNumber(cells[ctx.col('Streak Length')].text);
    if (length === null) return null;
    const gamesCol = ctx.opt('Games');
    const gamesHtml = gamesCol >= 0 ? cells[gamesCol].html.split(/streak breaker/i)[0] : '';
    const games = linkedItems(gamesHtml)
      .filter((g) => g.text !== '' && g.text !== '?')
      .map((g) => ({ char: g.text, morgue: g.href }));
    return { length, games, responsible: responsible(cells, ctx) };
  }, 0);
}

function combos(cell: Cell): ComboEntry[] {
  return linkedItems(cell.html).map((c) => ({
    char: c.text,
    won: c.bold,
    morgue: c.href,
    player: c.note,
  }));
}

export function parseComboHighScores(html: string): PageResult<RankedRow<ComboHighScoreRow>> {
  return rankedPage(html, (cells, ctx) => ({
    score: parseNumber(cells[ctx.col('Score')].text) ?? 0,
    combos: combos(cells[ctx.table.columns.findIndex((c) => /^combos/i.test(c.name))]),
  }));
}

export function parseNemelexChoice(html: string): PageResult<RankedRow<NemelexRow>> {
  return rankedPage(html, (cells, ctx) => ({
    score: parseNumber(cells[ctx.col('Score')].text) ?? 0,
    games: combos(cells[ctx.col('Games')]).map(({ char, morgue, player }) => ({ char, morgue, player })),
  }));
}

export function parseZigguratDiving(html: string): PageResult<RankedRow<ZigguratRow>> {
  return rankedPage(html, (cells, ctx) => {
    const completed = ctx.opt('Ziggurats Completed');
    const incomplete = ctx.opt('Incomplete Ziggurat Levels');
    return {
      floors: progress(cells, ctx),
      completed: completed >= 0 ? (parseNumber(cells[completed].text) ?? undefined) : undefined,
      incompleteLevels: incomplete >= 0 ? (parseNumber(cells[incomplete].text) ?? undefined) : undefined,
      responsible: responsible(cells, ctx),
    };
  });
}

/** `combo-scoreboard.html`: species, background and combo records. */
export function parseComboScoreboard(html: string): ComboScoreboard {
  const tables = extractTables(html);
  const find = (re: RegExp): Table | undefined => tables.find((t) => t.heading !== null && re.test(t.heading));
  const records = (table: Table | undefined, keyCol: string): ScoreboardRecord[] => {
    if (!table) return [];
    const score = requireColumn(table, 'Score');
    const player = requireColumn(table, 'Player');
    const key = requireColumn(table, keyCol);
    const combo = requireColumn(table, 'Combo');
    const out: ScoreboardRecord[] = [];
    for (const cells of table.rows) {
      const slug = slugFromHref(cells[player]?.links[0]);
      if (!slug || isDash(cells[key].text)) continue;
      out.push({
        key: cells[key].text,
        char: cells[combo].text,
        slug,
        score: parseNumber(cells[score].text) ?? 0,
        morgue: cells[score].links[0],
      });
    }
    return out;
  };
  return {
    species: records(find(/species/i), 'Species'),
    backgrounds: records(find(/background/i), 'Background'),
    combos: records(find(/^combo/i), 'Combo'),
    lastUpdated: lastUpdated(html),
  };
}
