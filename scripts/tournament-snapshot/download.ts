/**
 * Gentle, resumable downloader for the tournament site.
 *
 * Every response is cached under `.cache/<version>/` at the URL's path, so a
 * rerun never fetches a page twice. A 404 is cached as a `.404` marker so it
 * is not retried. Requests are strictly sequential, in small batches with a
 * pause between batches: the site is volunteer-run.
 */
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

export const SITE_ROOT = 'https://crawl.develz.org/tournament/';
const USER_AGENT = 'Mozilla/5.0 (compatible; tournament-snapshot/1.0)';
const MAX_TRIES = 4;

export interface DownloadOptions {
  cacheRoot: string;
  batch: number;
  pauseSeconds: number;
  offline: boolean;
}

export interface DownloadReport {
  fetched: number;
  cached: number;
  notFound: string[];
  failed: string[];
}

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

/** Cache path for a site URL: `.../tournament/0.35/players/x.html` -> `<cacheRoot>/0.35/players/x.html`. */
export function cachePath(cacheRoot: string, url: string): string {
  if (!url.startsWith(SITE_ROOT)) throw new Error(`Not a tournament URL: ${url}`);
  let rel = url.slice(SITE_ROOT.length).replace(/[?#].*$/, '');
  if (rel === '' || rel.endsWith('/')) rel += 'index.html';
  if (!/^[\p{L}\p{N}_./-]+$/u.test(rel) || rel.split('/').includes('..')) throw new Error(`Unsafe URL path: ${url}`);
  return path.join(cacheRoot, rel);
}

/** Cached body, `null` for a cached 404, `undefined` when not cached. */
export async function readCached(cacheRoot: string, url: string): Promise<string | null | undefined> {
  const file = cachePath(cacheRoot, url);
  if (existsSync(file)) return readFile(file, 'utf8');
  if (existsSync(`${file}.404`)) return null;
  return undefined;
}

function retryDelayMs(res: Response, attempt: number): number {
  const header = res.headers.get('retry-after');
  if (header) {
    const seconds = Number(header);
    if (Number.isFinite(seconds)) return seconds * 1000;
    const date = Date.parse(header);
    if (Number.isFinite(date)) return Math.max(0, date - Date.now());
  }
  return 30_000 * 2 ** attempt;
}

async function fetchOne(url: string): Promise<{ status: 'ok'; body: string } | { status: 'missing' } | { status: 'failed' }> {
  for (let attempt = 0; attempt < MAX_TRIES; attempt++) {
    let res: Response;
    try {
      res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
    } catch (err) {
      const wait = 30_000 * 2 ** attempt;
      console.warn(`  network error on ${url} (${String(err)}); waiting ${wait / 1000}s`);
      await sleep(wait);
      continue;
    }
    if (res.ok) return { status: 'ok', body: await res.text() };
    if (res.status === 404) return { status: 'missing' };
    if (res.status === 429 || res.status >= 500) {
      const wait = retryDelayMs(res, attempt);
      console.warn(`  ${res.status} on ${url}; waiting ${Math.round(wait / 1000)}s`);
      await sleep(wait);
      continue;
    }
    console.warn(`  ${res.status} on ${url}; giving up`);
    return { status: 'failed' };
  }
  return { status: 'failed' };
}

/** Download every URL not already cached. */
export async function downloadAll(urls: string[], opts: DownloadOptions): Promise<DownloadReport> {
  const report: DownloadReport = { fetched: 0, cached: 0, notFound: [], failed: [] };
  const todo: string[] = [];
  for (const url of urls) {
    const cached = await readCached(opts.cacheRoot, url);
    if (cached === undefined) todo.push(url);
    else if (cached === null) report.notFound.push(url);
    else report.cached++;
  }
  if (todo.length === 0) return report;
  if (opts.offline) {
    report.failed.push(...todo);
    return report;
  }
  console.log(`Downloading ${todo.length} pages (${report.cached} already cached)...`);
  for (let i = 0; i < todo.length; i += opts.batch) {
    if (i > 0) await sleep(opts.pauseSeconds * 1000);
    for (const url of todo.slice(i, i + opts.batch)) {
      const file = cachePath(opts.cacheRoot, url);
      const result = await fetchOne(url);
      await mkdir(path.dirname(file), { recursive: true });
      if (result.status === 'ok') {
        await writeFile(file, result.body);
        report.fetched++;
      } else if (result.status === 'missing') {
        await writeFile(`${file}.404`, '');
        report.notFound.push(url);
      } else {
        report.failed.push(url);
      }
    }
    const done = Math.min(i + opts.batch, todo.length);
    if (done % 100 < opts.batch || done === todo.length) {
      console.log(`  ${done}/${todo.length}`);
    }
  }
  return report;
}
