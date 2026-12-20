import type { PlayerRecord, TournamentMeta } from "dcss-tournament-parser";

/**
 * "Top X%" for a player in the top half of scored players, otherwise null.
 * Ranks are dense (tied players share a rank), so the count of players with
 * a strictly higher score is used rather than the rank.
 */
export function topPercent(player: Pick<PlayerRecord, "playersAhead">, meta: Pick<TournamentMeta, "playersScored">): number | null {
  if (meta.playersScored <= 0) return null;
  const pct = Math.ceil((100 * (player.playersAhead + 1)) / meta.playersScored);
  return pct <= 50 ? pct : null;
}
