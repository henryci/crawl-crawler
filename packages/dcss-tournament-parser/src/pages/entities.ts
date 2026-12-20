/** Parsers for `players/<slug>.html` and `clans/<slug>.html`. */
import {
  extractTables,
  isDash,
  lastUpdated,
  parseNumber,
  requireColumn,
  columnIndex,
  slugFromHref,
  stripComments,
  textOf,
  type Cell,
  type Table,
} from '../html.js';
import { categoryIdFromLabel, normalizeGod } from '../categories.js';
import type { BannerInfo, CategoryResult, ClanPage, GameRow, PlayerPage } from '../types.js';

function rankLine(html: string): { rank: number; of: number } | null {
  const m = /Overall rank:[\s\S]*?<a\b[^>]*>\s*([\d,]+)\s*<small>\s*of\s*([\d,]+)/i.exec(html);
  if (!m) return null;
  return { rank: parseNumber(m[1]) ?? 0, of: parseNumber(m[2]) ?? 0 };
}

function games(table: Table | undefined): GameRow[] {
  if (!table) return [];
  const score = requireColumn(table, 'Score');
  const char = requireColumn(table, 'Char');
  const god = columnIndex(table, 'God');
  const place = columnIndex(table, 'Place');
  const xl = columnIndex(table, 'XL');
  const turns = columnIndex(table, 'Turns');
  const date = columnIndex(table, 'Date');
  const server = columnIndex(table, 'Server');
  const player = columnIndex(table, 'Player');
  const text = (cells: Cell[], i: number): string => (i >= 0 ? (cells[i]?.text ?? '') : '');
  // An empty table holds one `<td colspan='8'>No games</td>` placeholder row.
  const rows = table.rows.filter((cells) => cells.length >= table.columns.length);
  return rows.map((cells) => ({
    score: parseNumber(text(cells, score)) ?? 0,
    char: text(cells, char),
    god: text(cells, god) ? normalizeGod(text(cells, god)) : undefined,
    place: text(cells, place) || undefined,
    xl: parseNumber(text(cells, xl)) ?? 0,
    turns: parseNumber(text(cells, turns)) ?? 0,
    date: text(cells, date),
    server: text(cells, server),
    morgue: cells[score]?.links[0],
    playerSlug: player >= 0 ? (slugFromHref(cells[player]?.links[0]) ?? undefined) : undefined,
  }));
}

function categoryTable(table: Table | undefined): CategoryResult[] {
  if (!table) return [];
  const out: CategoryResult[] = [];
  for (const cells of table.rows) {
    const id = categoryIdFromLabel(cells[0]?.text ?? '');
    if (!id) continue;
    const outcome = cells[1]?.text ?? '';
    out.push({
      id,
      outcome: isDash(outcome) ? null : outcome,
      points: parseNumber(cells[2]?.text ?? '') ?? undefined,
    });
  }
  return out;
}

/**
 * The Banners table: the first cell has the god's image and the banner name;
 * each tier cell has the requirement text and, when achieved, an image with
 * `alt="Tier N achieved"`. Rows open with `<tr>` and are never closed.
 */
function banners(table: Table | undefined): Array<BannerInfo & { tier: number }> {
  if (!table) return [];
  const out: Array<BannerInfo & { tier: number }> = [];
  for (const cells of table.rows) {
    if (cells.length < 4) continue;
    const god = cells[0].imgAlts[0];
    if (!god) continue;
    let tier = 0;
    const tiers = cells.slice(1, 4).map((cell, i) => {
      if (cell.imgAlts.some((a) => /tier\s*\d\s*achieved/i.test(a))) tier = Math.max(tier, i + 1);
      return cell.text.replace(/^Tier\s*\d:\s*/i, '');
    });
    out.push({ god: normalizeGod(god), name: cells[0].text, tiers: [tiers[0], tiers[1], tiers[2]], tier });
  }
  return out;
}

const byCaption = (tables: ReturnType<typeof extractTables>, re: RegExp): Table | undefined =>
  tables.find((t) => (t.caption && re.test(t.caption)) || (t.heading && re.test(t.heading)));

export function parsePlayerPage(html: string): PlayerPage {
  const clean = stripComments(html);
  const tables = extractTables(clean);
  const h1 = /<h1\b[^>]*>([\s\S]*?)<\/h1>/i.exec(clean);
  const clanLink = /Clan:\s*<a\b[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/i.exec(clean);
  const rank = rankLine(clean);
  const recent = games(byCaption(tables, /^recent games/i));
  return {
    name: h1 ? textOf(h1[1]) : '',
    rank: rank?.rank,
    rankOf: rank?.of,
    clan: clanLink ? { slug: slugFromHref(clanLink[1]) ?? '', name: textOf(clanLink[2]) } : undefined,
    recentGames: recent,
    wonGames: games(byCaption(tables, /^(recent wins|won games)/i)),
    categories: categoryTable(tables.find((t) => t.columns[0]?.name === 'Category')),
    banners: banners(tables.find((t) => t.columns[0]?.name === 'Banner')),
    lastUpdated: lastUpdated(clean),
  };
}

const WIN_DEATH = /^escaped with the orb/i;

export function parseClanPage(html: string): ClanPage {
  const clean = stripComments(html);
  const tables = extractTables(clean);
  const h1 = /<h1\b[^>]*>([\s\S]*?)<\/h1>/i.exec(clean);
  const captain = /Captain:\s*<\/b>\s*<a\b[^>]*href="([^"]*)"/i.exec(clean);
  const membersBlock = /Clan Members:\s*<\/b>([\s\S]*?)<\/p>/i.exec(clean);
  const memberSlugs = membersBlock
    ? [...membersBlock[1].matchAll(/href="([^"]*)"/gi)].map((m) => slugFromHref(m[1])).filter((s): s is string => Boolean(s))
    : [];
  const rank = rankLine(clean);
  const winsTable = byCaption(tables, /^wins and top games/i);
  let wins: GameRow[] = [];
  if (winsTable) {
    const death = requireColumn(winsTable, 'Death');
    const keep = winsTable.rows.filter((cells) => WIN_DEATH.test(cells[death]?.text ?? ''));
    // The death text is never stored; only rows that are wins are kept.
    wins = games({ columns: winsTable.columns, rows: keep });
  }
  return {
    name: h1 ? textOf(h1[1]) : '',
    captainSlug: captain ? (slugFromHref(captain[1]) ?? undefined) : undefined,
    memberSlugs,
    rank: rank?.rank,
    rankOf: rank?.of,
    wins: wins.map((g) => ({ ...g, place: undefined })),
    categories: categoryTable(tables.find((t) => t.columns[0]?.name === 'Category')),
    lastUpdated: lastUpdated(clean),
  };
}
