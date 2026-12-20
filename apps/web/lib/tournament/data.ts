import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { cache } from "react";
import type {
  ClanRecord,
  PlayerRecord,
  Rarity,
  TournamentIndex,
  TournamentMeta,
} from "dcss-tournament-parser";

/**
 * Server-only loaders for the tournament snapshot in
 * public/data/tournament/<version>/. Each returns null when the file is
 * missing or the version or slug is not valid, so pages can call notFound().
 */

export const TOURNAMENT_VERSIONS = ["0.35"] as const;
export type TournamentVersion = (typeof TOURNAMENT_VERSIONS)[number];
export const LATEST_TOURNAMENT_VERSION: TournamentVersion = "0.35";

const PLAYER_SLUG = /^[a-z0-9_-]+$/;
// Clan slugs embed the clan name, which can contain accented letters.
const CLAN_SLUG = /^[\p{Ll}\p{Lo}0-9_-]+$/u;

export function isTournamentVersion(value: string): value is TournamentVersion {
  return (TOURNAMENT_VERSIONS as readonly string[]).includes(value);
}

/** Lowercase and decode a route parameter into a player slug, or null when it cannot be one. */
export function toPlayerSlug(raw: string): string | null {
  const slug = safeDecode(raw).toLowerCase();
  return PLAYER_SLUG.test(slug) ? slug : null;
}

export function toClanSlug(raw: string): string | null {
  const slug = safeDecode(raw).normalize("NFC").toLowerCase();
  return CLAN_SLUG.test(slug) ? slug : null;
}

function safeDecode(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

function dataDir(version: TournamentVersion): string {
  return path.join(process.cwd(), "public", "data", "tournament", version);
}

async function readJson<T>(file: string): Promise<T | null> {
  try {
    return JSON.parse(await readFile(file, "utf8")) as T;
  } catch (err) {
    if (err instanceof Error && "code" in err && err.code === "ENOENT") return null;
    throw err;
  }
}

export const getMeta = cache(async (version: string): Promise<TournamentMeta | null> => {
  if (!isTournamentVersion(version)) return null;
  return readJson<TournamentMeta>(path.join(dataDir(version), "meta.json"));
});

export const getIndex = cache(async (version: string): Promise<TournamentIndex | null> => {
  if (!isTournamentVersion(version)) return null;
  return readJson<TournamentIndex>(path.join(dataDir(version), "index.json"));
});

export const getRarity = cache(async (version: string): Promise<Rarity | null> => {
  if (!isTournamentVersion(version)) return null;
  return readJson<Rarity>(path.join(dataDir(version), "rarity.json"));
});

export const getPlayer = cache(async (version: string, rawSlug: string): Promise<PlayerRecord | null> => {
  const slug = toPlayerSlug(rawSlug);
  if (!isTournamentVersion(version) || !slug) return null;
  return readJson<PlayerRecord>(path.join(dataDir(version), "players", `${slug}.json`));
});

export const getClan = cache(async (version: string, rawSlug: string): Promise<ClanRecord | null> => {
  const slug = toClanSlug(rawSlug);
  if (!isTournamentVersion(version) || !slug) return null;
  return readJson<ClanRecord>(path.join(dataDir(version), "clans", `${slug}.json`));
});

/** Client-side URL of the search index. */
export function indexUrl(version: TournamentVersion): string {
  return `/data/tournament/${version}/index.json`;
}
