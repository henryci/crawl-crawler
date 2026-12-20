import { extractTables, lastUpdated, parseNumber, requireColumn, slugFromHref, textOf, type Table } from '../html.js';
import type { ClanRankRow, PageResult, PlayerRankRow } from '../types.js';

export const REMOVED_PLAYER = 'removed';

/** Columns that are not categories on the two overview pages. */
const NON_CATEGORY = new Set(['#', 'player', 'clan', 'members', 'overall score']);

function categoryColumns(table: Table): Array<{ index: number; name: string; max?: number }> {
  return table.columns
    .map((c, index) => ({ index, name: c.name, max: c.max }))
    .filter((c) => !NON_CATEGORY.has(c.name.toLowerCase()));
}

function firstTable(html: string, page: string): Table {
  const table = extractTables(html)[0];
  if (!table) throw new Error(`No table found on ${page}`);
  return table;
}

/** `all-players-ranks.html`: one row per player with the raw value in each category. */
export function parseAllPlayersRanks(html: string): PageResult<PlayerRankRow> & {
  categories: Array<{ name: string; max?: number }>;
  /** Scores of rows for removed accounts, which are otherwise skipped. They still count towards totals. */
  removedScores: number[];
} {
  const table = firstTable(html, 'all-players-ranks.html');
  const rankCol = requireColumn(table, '#');
  const playerCol = requireColumn(table, 'Player');
  const clanCol = requireColumn(table, 'Clan');
  const scoreCol = requireColumn(table, 'Overall Score');
  const cats = categoryColumns(table);
  const rows: PlayerRankRow[] = [];
  const removedScores: number[] = [];
  for (const cells of table.rows) {
    const name = cells[playerCol]?.text ?? '';
    if (!name) continue;
    if (name.toLowerCase() === REMOVED_PLAYER) {
      removedScores.push(parseNumber(cells[scoreCol].text) ?? 0);
      continue;
    }
    const href = cells[playerCol].links[0];
    const slug = slugFromHref(href);
    if (!slug) continue;
    const clanHref = cells[clanCol]?.links[0];
    const values: Record<string, string | null> = {};
    for (const c of cats) {
      const text = cells[c.index]?.text ?? '';
      values[c.name] = text === '' || text === '-' ? null : text;
    }
    rows.push({
      rank: parseNumber(cells[rankCol].text) ?? 0,
      name,
      slug,
      url: href,
      clanSlug: slugFromHref(clanHref) ?? undefined,
      clanName: clanHref ? cells[clanCol].text : undefined,
      score: parseNumber(cells[scoreCol].text) ?? 0,
      values,
    });
  }
  return {
    rows,
    lastUpdated: lastUpdated(html),
    categories: cats.map(({ name, max }) => ({ name, max })),
    removedScores,
  };
}

/** `teams.html`: one row per clan, with captain and members. */
export function parseTeams(html: string): PageResult<ClanRankRow> & {
  categories: Array<{ name: string; max?: number }>;
} {
  const table = firstTable(html, 'teams.html');
  const rankCol = requireColumn(table, '#');
  const clanCol = requireColumn(table, 'Clan');
  const membersCol = requireColumn(table, 'Members');
  const scoreCol = requireColumn(table, 'Overall Score');
  const cats = categoryColumns(table);
  const rows: ClanRankRow[] = [];
  for (const cells of table.rows) {
    const href = cells[clanCol]?.links[0];
    const slug = slugFromHref(href);
    if (!slug) continue;
    const membersHtml = cells[membersCol].html;
    // Members are links; the captain's link is followed by "(captain)".
    const members: Array<{ slug: string; name: string; captain: boolean }> = [];
    for (const m of membersHtml.matchAll(/<a\b[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>\s*(\(captain\))?/gi)) {
      const memberSlug = slugFromHref(m[1]);
      const memberName = textOf(m[2]);
      if (!memberSlug || memberName.toLowerCase() === REMOVED_PLAYER) continue;
      members.push({ slug: memberSlug, name: memberName, captain: Boolean(m[3]) });
    }
    const values: Record<string, string | null> = {};
    for (const c of cats) {
      const text = cells[c.index]?.text ?? '';
      values[c.name] = text === '' || text === '-' ? null : text;
    }
    rows.push({
      rank: parseNumber(cells[rankCol].text) ?? 0,
      name: cells[clanCol].text,
      slug,
      url: href,
      captainSlug: members.find((m) => m.captain)?.slug ?? members[0]?.slug ?? '',
      members: members.map(({ slug: s, name }) => ({ slug: s, name })),
      score: parseNumber(cells[scoreCol].text) ?? 0,
      values,
    });
  }
  return {
    rows,
    lastUpdated: lastUpdated(html),
    categories: cats.map(({ name, max }) => ({ name, max })),
  };
}
