/**
 * Build the parser's test fixtures from the snapshot cache.
 *
 *   npx tsx scripts/tournament-snapshot/make-fixtures.ts [--version 0.35]
 *
 * Ranking pages are 1 to 4 MB, so each is trimmed to the rows for a fixed set
 * of players and clans; everything else on the page is kept as is. The
 * fixture players' own pages and their clan page are copied whole.
 */
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { parseAllPlayersRanks } from 'dcss-tournament-parser';
import { RANKING_PAGES } from './pages.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, '../..');

const FIXED_PLAYERS = ['henryci', 'rrcipolla', 'removed'];
const FIXED_CLANS = ['onion-delvers-henryci'];
const WHOLE_PLAYER_PAGES = ['henryci', 'rrcipolla', 'sekai', 'themeinteam'];

/** Keep header rows and rows that link to one of the wanted players or clans. */
function trimTables(html: string, wanted: RegExp): string {
  return html.replace(/<table\b[\s\S]*?<\/table>/gi, (table) => {
    const parts = table.split(/(?=<tr\b)/i);
    const kept = parts.filter((part, i) => i <= 1 || /<\/thead>|scope="col"/i.test(part) || wanted.test(part));
    // The final kept row must still close the table.
    const joined = kept.join('');
    return /<\/table>\s*$/i.test(joined) ? joined : `${joined}</table>`;
  });
}

async function main(): Promise<void> {
  const { values } = parseArgs({
    args: process.argv.slice(2).filter((a) => a !== '--'),
    options: { version: { type: 'string', default: '0.35' } },
  });
  const version = values.version ?? '0.35';
  const cache = path.join(here, '.cache', version);
  const out = path.join(repoRoot, 'packages/dcss-tournament-parser/tests/fixtures', version);
  await mkdir(path.join(out, 'players'), { recursive: true });
  await mkdir(path.join(out, 'clans'), { recursive: true });

  const ranksHtml = await readFile(path.join(cache, 'all-players-ranks.html'), 'utf8');
  const ranks = parseAllPlayersRanks(ranksHtml);
  const scored = ranks.rows.filter((r) => r.score > 0);
  const players = new Set([
    ...FIXED_PLAYERS,
    ...WHOLE_PLAYER_PAGES,
    ...ranks.rows.slice(0, 2).map((r) => r.slug),
    scored[scored.length - 1].slug,
    ranks.rows.find((r) => r.score === 0)?.slug ?? '',
  ]);
  players.delete('');
  const escape = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const wanted = new RegExp(
    [...[...players].map((s) => `players/${escape(s)}\\.html"`), ...FIXED_CLANS.map((s) => `clans/${escape(s)}\\.html"`)].join('|'),
    'i',
  );

  for (const page of RANKING_PAGES) {
    if (page === 'index.html') continue;
    const html = await readFile(path.join(cache, page), 'utf8');
    await writeFile(path.join(out, page), trimTables(html, wanted));
  }
  for (const slug of WHOLE_PLAYER_PAGES) {
    await copyFile(path.join(cache, 'players', `${slug}.html`), path.join(out, 'players', `${slug}.html`));
  }
  for (const slug of FIXED_CLANS) {
    await copyFile(path.join(cache, 'clans', `${slug}.html`), path.join(out, 'clans', `${slug}.html`));
  }
  const prev = `${version.split('.')[0]}.${Number(version.split('.')[1]) - 1}`;
  const prevHtml = await readFile(path.join(here, '.cache', prev, 'all-players-ranks.html'), 'utf8');
  await mkdir(path.join(out, 'previous'), { recursive: true });
  await writeFile(path.join(out, 'previous', 'all-players-ranks.html'), trimTables(prevHtml, wanted));
  console.log(`Fixtures for ${[...players].join(', ')} written to ${path.relative(repoRoot, out)}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
