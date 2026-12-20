/**
 * Transforms from tournament records to what the page components render.
 * Kept out of the components so they stay presentational.
 */
import type { CategoryId, PlayerRecord, RareFeat, TournamentMeta } from "dcss-tournament-parser";
import type { BarRow, BarTone } from "@/components/tournament/category-bars";
import type { CollectionItem } from "@/components/tournament/collection-grid";
import { bannerFeatName, categoryLabels, featText, gemLabel, outcomeText } from "@/lib/tournament-copy";

export function categoryLabel(id: CategoryId): string {
  return categoryLabels[id];
}

/** One bar per category for a single player, in the site's category order. */
export function playerBarRows(player: PlayerRecord, meta: TournamentMeta, tone: BarTone = "gold"): BarRow[] {
  return meta.categories.map((cat) => {
    const c = player.categories.find((x) => x.id === cat.id);
    return {
      key: cat.id,
      label: categoryLabel(cat.id),
      entries: [{ outcome: outcomeText(cat.id, c?.outcome ?? null), points: c?.points ?? (c?.outcome ? undefined : 0), tone }],
    };
  });
}

export function hasPublishedPoints(player: PlayerRecord): boolean {
  return player.categories.some((c) => c.points !== undefined);
}

/** Items of a collection in a fixed order, with whether the player holds each. */
export function collectionItems(all: string[], held: string[], label: (item: string) => string = (x) => x): CollectionItem[] {
  const have = new Set(held);
  // Anything the player holds that the reference list lacks still shows.
  const extra = held.filter((x) => !all.includes(x));
  return [...all, ...extra].map((item) => ({ key: item, label: label(item), held: have.has(item) }));
}

export function gemItems(player: PlayerRecord, meta: TournamentMeta): CollectionItem[] {
  return collectionItems(Object.keys(meta.gemBranches), player.gems, (g) => gemLabel(g, meta.gemBranches[g]));
}

/** Every value anyone holds, alphabetical, as the reference list for a collection. */
export function universe(table: Record<string, number>, drop: string[] = []): string[] {
  return Object.keys(table)
    .filter((x) => !drop.includes(x))
    .sort((a, b) => a.localeCompare(b, "en", { sensitivity: "base" }));
}

export function featLine(feat: RareFeat, meta: TournamentMeta): string {
  if (feat.kind === "banner") {
    const banner = meta.banners.find((b) => b.id === feat.item);
    return featText("banner", bannerFeatName(banner?.name ?? feat.item, feat.tier ?? 1), feat.holders);
  }
  if (feat.kind === "gem") {
    const branch = meta.gemBranches[feat.item];
    return featText("gem", feat.item, feat.holders, branch ? ` (${branch})` : "");
  }
  return featText(feat.kind, feat.item, feat.holders);
}

export function bannerName(meta: TournamentMeta, id: string): string {
  return meta.banners.find((b) => b.id === id)?.name ?? id;
}

/** Distinct characters among wins. */
export function distinctChars(player: PlayerRecord): number {
  return new Set(player.wonGames.map((g) => g.char)).size;
}
