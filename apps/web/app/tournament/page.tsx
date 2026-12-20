import { redirect } from "next/navigation";
import { tournamentLink } from "@/lib/links";
import { LATEST_TOURNAMENT_VERSION } from "@/lib/tournament/data";

export default function TournamentIndexPage(): never {
  redirect(tournamentLink(LATEST_TOURNAMENT_VERSION));
}
