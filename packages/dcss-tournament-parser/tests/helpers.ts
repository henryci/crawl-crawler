import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { assemble, parseAllPlayersRanks, parseSnapshot, type AssembledSnapshot } from '../src/index.js';

export const FIXTURES = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures', '0.35');

export function fixture(file: string): string {
  return readFileSync(path.join(FIXTURES, file), 'utf8');
}

let cached: AssembledSnapshot | null = null;

/** The fixture pages assembled the way the snapshot script does it. */
export function assembled(): AssembledSnapshot {
  if (cached) return cached;
  const read = (file: string): string | undefined => {
    const p = path.join(FIXTURES, file);
    return existsSync(p) ? readFileSync(p, 'utf8') : undefined;
  };
  const pages = parseSnapshot('0.35', 'https://crawl.develz.org/tournament/0.35/', read);
  cached = assemble(pages, {
    previous: { version: '0.34', ranks: parseAllPlayersRanks(fixture('previous/all-players-ranks.html')) },
  });
  return cached;
}

export function player(slug: string): AssembledSnapshot['players'][number] {
  const p = assembled().players.find((x) => x.slug === slug);
  if (!p) throw new Error(`No fixture player ${slug}`);
  return p;
}
