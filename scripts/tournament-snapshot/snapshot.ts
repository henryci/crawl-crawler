/**
 * Snapshot a DCSS tournament into static JSON for apps/web.
 *
 *   pnpm download:tournament -- --version 0.35 [--batch 5] [--pause 3] [--offline]
 *
 * Downloads (or, with --offline, reads from the cache) every page needed,
 * parses and assembles them, and writes apps/web/public/data/tournament/<version>/.
 */
import { parseArgs } from 'node:util';
import { existsSync, readFileSync } from 'node:fs';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { assemble, highlights, parseAllPlayersRanks, parseSnapshot, parseTeams, type AssembledSnapshot } from 'dcss-tournament-parser';
import { cachePath, downloadAll, readCached, SITE_ROOT, type DownloadOptions } from './download.js';
import { RANKING_PAGES } from './pages.js';
import { checkExpected } from './expected.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, '../..');

function parseCli(): { version: string; previous: string | null; opts: DownloadOptions; downloadOnly: boolean } {
  const { values } = parseArgs({
    // pnpm forwards a literal `--` before script flags.
    args: process.argv.slice(2).filter((a) => a !== '--'),
    options: {
      version: { type: 'string', default: '0.35' },
      previous: { type: 'string' },
      batch: { type: 'string', default: '5' },
      pause: { type: 'string', default: '3' },
      offline: { type: 'boolean', default: false },
      'download-only': { type: 'boolean', default: false },
    },
  });
  const version = values.version ?? '0.35';
  if (!/^\d+\.\d+$/.test(version)) throw new Error(`Bad --version ${version}`);
  const [major, minor] = version.split('.').map(Number);
  const previous = values.previous ?? `${major}.${minor - 1}`;
  return {
    version,
    previous: /^\d+\.\d+$/.test(previous) ? previous : null,
    downloadOnly: values['download-only'] ?? false,
    opts: {
      cacheRoot: path.join(here, '.cache'),
      batch: Math.max(1, Number(values.batch)),
      pauseSeconds: Math.max(0, Number(values.pause)),
      offline: values.offline ?? false,
    },
  };
}

async function mustRead(cacheRoot: string, url: string): Promise<string> {
  const html = await readCached(cacheRoot, url);
  if (typeof html !== 'string') throw new Error(`Missing from cache: ${url}`);
  return html;
}

async function main(): Promise<void> {
  const { version, previous, opts, downloadOnly } = parseCli();
  const base = `${SITE_ROOT}${version}/`;

  // 1. Ranking pages, then the 0.34 overview for the comparison line.
  const fixed = RANKING_PAGES.map((p) => (p === 'index.html' ? base : base + p));
  if (previous) fixed.push(`${SITE_ROOT}${previous}/all-players-ranks.html`);
  const fixedReport = await downloadAll(fixed, opts);

  // 2. Clan pages and the pages of players with a non-zero score.
  const ranks = parseAllPlayersRanks(await mustRead(opts.cacheRoot, base + 'all-players-ranks.html'));
  const teams = parseTeams(await mustRead(opts.cacheRoot, base + 'teams.html'));
  const entityUrls = [
    ...teams.rows.map((c) => c.url),
    ...ranks.rows.filter((p) => p.score > 0).map((p) => p.url),
  ];
  const entityReport = await downloadAll(entityUrls, opts);

  console.log(
    `Pages: ${fixedReport.fetched + entityReport.fetched} fetched, ` +
      `${fixedReport.cached + entityReport.cached} from cache, ` +
      `${fixedReport.notFound.length + entityReport.notFound.length} not found, ` +
      `${fixedReport.failed.length + entityReport.failed.length} failed`,
  );
  for (const url of [...fixedReport.notFound, ...entityReport.notFound]) console.log(`  404: ${url}`);
  const failed = [...fixedReport.failed, ...entityReport.failed];
  for (const url of failed.slice(0, 10)) console.log(`  ${opts.offline ? 'NOT CACHED' : 'FAILED'}: ${url}`);
  if (failed.length > 10) console.log(`  ... and ${failed.length - 10} more`);
  if (downloadOnly) return;

  // 3. Parse and assemble from the cache.
  const read = (file: string): string | null | undefined => {
    const url = file === 'index.html' ? base : base + file;
    const p = cachePath(opts.cacheRoot, url);
    if (existsSync(p)) return readFileSync(p, 'utf8');
    if (existsSync(`${p}.404`)) return null;
    return undefined;
  };
  const pages = parseSnapshot(version, base, read);
  const previousHtml = previous ? await readCached(opts.cacheRoot, `${SITE_ROOT}${previous}/all-players-ranks.html`) : undefined;
  const excluded = JSON.parse(await readFile(path.join(here, 'excluded-players.json'), 'utf8')) as string[];
  const out = assemble(pages, {
    excluded,
    previous: previous && typeof previousHtml === 'string' ? { version: previous, ranks: parseAllPlayersRanks(previousHtml) } : undefined,
  });

  await writeOutput(path.join(repoRoot, 'apps/web/public/data/tournament', version), out);
  const failures = printReport(out);
  if (failures > 0) process.exit(1);
}

async function writeOutput(dir: string, out: AssembledSnapshot): Promise<void> {
  // Rewrite the folder so players removed or excluded since the last run disappear.
  await rm(path.join(dir, 'players'), { recursive: true, force: true });
  await rm(path.join(dir, 'clans'), { recursive: true, force: true });
  await mkdir(path.join(dir, 'players'), { recursive: true });
  await mkdir(path.join(dir, 'clans'), { recursive: true });
  const write = (file: string, data: unknown): Promise<void> => writeFile(path.join(dir, file), JSON.stringify(data));
  await write('meta.json', out.meta);
  await write('index.json', out.index);
  await write('rarity.json', out.rarity);
  for (const p of out.players) await write(`players/${p.slug}.json`, p);
  for (const c of out.clans) await write(`clans/${c.slug}.json`, c);
  console.log(`Wrote ${out.players.length} players and ${out.clans.length} clans to ${path.relative(repoRoot, dir)}`);
}

function printReport(out: AssembledSnapshot): number {
  const { meta, report } = out;
  console.log('');
  console.log('Report');
  console.log(`  Players listed:            ${meta.playersListed} (removed accounts: ${report.removedRows})`);
  console.log(`  Players scored:            ${meta.playersScored}`);
  console.log(`  Player records written:    ${out.players.length}`);
  console.log(`  Zero-score players dropped: ${report.zeroScoreDropped}`);
  console.log(`  Excluded by request:       ${report.excluded}`);
  console.log(`  Clans:                     ${out.clans.length}`);
  console.log(`  Player pages 404:          ${report.playerPage404.length}${report.playerPage404.length ? ` (${report.playerPage404.slice(0, 10).join(', ')}${report.playerPage404.length > 10 ? ', ...' : ''})` : ''}`);
  console.log(`  Scored but absent from win-rate.html: ${report.absentFromWinRate.length}`);
  console.log(`  Won Games count differs from win-rate.html: ${report.winCountMismatch.length}`);
  for (const m of report.winCountMismatch.slice(0, 10)) console.log(`    ${m.slug}: ${m.wonGames} won games vs ${m.winRate}`);
  const few = out.players.filter((p) => highlights(p, out.rarity).length < 3);
  console.log(`  Players with fewer than three highlights: ${few.length}${few.length ? ` (${few.slice(0, 10).map((p) => p.slug).join(', ')})` : ''}`);
  const failures = checkExpected(out);
  if (failures.length === 0) console.log('  Section 10 fixture values: all match');
  else for (const f of failures) console.log(`  MISMATCH ${f}`);
  return failures.length;
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
