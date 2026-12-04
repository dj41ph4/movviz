"use client";

import { choiceDialog } from "@/components/ui/ConfirmDialog";
import { parseRelease } from "@/lib/naming/parser";

type Translate = (key: string, vars?: Record<string, string | number>) => string;

interface EpisodeLite { episodeNumber: number; status: string; file?: unknown }
interface SeasonLite { seasonNumber: number; episodes: EpisodeLite[] }

/**
 * Before a manual pack grab (a season or the whole series) where episodes are
 * already present, asks whether to replace them or only fill the missing ones.
 *
 * Resolves:
 * - `undefined` — no question needed (single episode, nothing present yet);
 * - `true` / `false` — the `replaceExisting` value to send to the grab route;
 * - `null` — the user cancelled.
 */
export async function askSeasonGrabMode(libraryRef: string | null | undefined, releaseTitle: string, t: Translate, seriesPart?: string): Promise<boolean | null | undefined> {
  const parts = (libraryRef ?? "").split(":");
  const kind = parts[0];
  if ((kind !== "season" && kind !== "series") || !parts[1]) return undefined;
  const parsed = parseRelease(releaseTitle);
  // A single-episode release replaces only that episode: no pack question.
  if (parsed.episode != null && !parsed.isCompletePack) return undefined;
  const seasonNumber = kind === "season" ? Number(parts[2]) : null;
  let seasons: SeasonLite[] = [];
  try {
    const query = seriesPart ? `?seriesPart=${encodeURIComponent(seriesPart)}` : "";
    const res = await fetch(`/api/library/series/${encodeURIComponent(parts[1])}${query}`, { cache: "no-store" });
    if (!res.ok) return false;
    seasons = ((await res.json()).seasons ?? []) as SeasonLite[];
  } catch {
    return false;
  }
  const inScope = seasons.filter((s) => (seasonNumber == null ? s.seasonNumber > 0 : s.seasonNumber === seasonNumber)).flatMap((s) => s.episodes);
  const present = inScope.filter((e) => e.status === "available" || !!e.file).length;
  if (present === 0) return false;
  const missing = inScope.filter((e) => e.status === "missing" || e.status === "searching").length;
  const choices = [
    ...(missing > 0 ? [{ value: "complete", label: t("activity.grabMode.complete", { count: missing }), primary: true }] : []),
    { value: "replace", label: t("activity.grabMode.replace", { count: present }), primary: missing === 0 },
  ];
  const picked = await choiceDialog(
    t(seasonNumber == null ? "activity.grabMode.questionSeries" : "activity.grabMode.questionSeason", { count: present }),
    choices,
  );
  if (picked == null) return null;
  return picked === "replace";
}
