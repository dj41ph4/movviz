import { matchesBlockedWord, type ReleaseRules } from "@/lib/library/releaseRules";
import { isUnrestricted } from "@/lib/library/unrestricted";
import { recordDecision } from "@/lib/library/decisionLog";

/**
 * The final, unbypassable gate before an AUTOMATIC grab — title/year/season/
 * episode/resolution/score are already enforced by the candidate filter
 * chains in autoGrab.ts/autoGrabSeries.ts (releaseTitleMatches now also
 * rejects a sequel-number conflict — see matching.ts's sequelNumbersConflict).
 * What was missing is a genuine hard veto for blocked words: `ReleaseRules
 * .blockedWords` used to only apply a -70 score penalty inside torznab.ts's
 * score() — a high enough base score (resolution/seeders/custom-format
 * bonuses) could still clear a profile's minScore and get auto-grabbed
 * despite containing a blocked term, contradicting ReleaseRulesPanel's own
 * copy ("rejected regardless of score"). This makes that promise true.
 *
 * Deliberately scoped to the automatic pipeline only — manual search
 * (ManualSearchModal / /api/indexers/search) never calls this, so a blocked
 * release still shows up there (just visibly penalized), matching the
 * standing rule: automatic downloads never get a blocked release, manual
 * search always lets the user see and override.
 */
export function isBlockedForAutoGrab(
  releaseTitle: string,
  rules: ReleaseRules,
  refTitle?: string
): { blocked: boolean; matchedTerm: string | null } {
  if (isUnrestricted()) return { blocked: false, matchedTerm: null };
  const matchedTerm = matchesBlockedWord(releaseTitle, rules);
  if (matchedTerm && refTitle) {
    recordDecision({
      refTitle,
      releaseTitle,
      decision: "rejected",
      reasons: [{ type: "blocked_word", message: `Terme interdit détecté : "${matchedTerm}"` }],
    });
  }
  return { blocked: !!matchedTerm, matchedTerm };
}

/**
 * « FUSION » releases (JOYSTICK, Dragon Ball Z) glue five or six episodes into
 * each file: no file is one episode of the library. Grabbed automatically on
 * 2026-11-30, four packs (41 GB) placed nothing right and one compilation of
 * episodes 254-258 landed as S09E10. Refused unless the series' own title
 * carries the word.
 */
export function isEpisodeCompilationRelease(releaseTitle: string, seriesTitle: string): boolean {
  const word = /(?<![\p{L}\p{N}])fusions?(?![\p{L}\p{N}])/iu;
  return word.test(releaseTitle) && !word.test(seriesTitle);
}

/** Automatic series grab: blocked words, plus episode compilations. */
export function isBlockedForSeriesAutoGrab(
  releaseTitle: string,
  rules: ReleaseRules,
  seriesTitle: string
): { blocked: boolean; matchedTerm: string | null } {
  if (!isUnrestricted() && isEpisodeCompilationRelease(releaseTitle, seriesTitle)) {
    recordDecision({
      refTitle: seriesTitle,
      releaseTitle,
      decision: "rejected",
      reasons: [{ type: "episode_compilation", message: "Compilation : plusieurs épisodes fusionnés dans chaque fichier" }],
    });
    return { blocked: true, matchedTerm: "FUSION" };
  }
  return isBlockedForAutoGrab(releaseTitle, rules, seriesTitle);
}

/** Structured explanation of an automatic-grab decision — one candidate at a
 *  time. Only the two checks decisionGuard itself owns (release date via the
 *  caller-supplied `releasedYet`, and the blocked-word veto) are represented
 *  here for now; the upstream filter chains that already ran before a
 *  candidate reaches this point (title/year/season/episode/resolution/score)
 *  are summarized as a single "matched profile" reason on acceptance. */
export interface DecisionReason {
  decision: "accepted" | "rejected" | "waiting";
  reasons: { type: string; impact?: string; message: string }[];
}

export function evaluateAutomaticCandidate(params: {
  releaseTitle: string;
  releasedYet: boolean;
  rules: ReleaseRules;
}): DecisionReason {
  if (!params.releasedYet) {
    return { decision: "waiting", reasons: [{ type: "release_date", message: "Date de sortie pas encore atteinte" }] };
  }
  const { blocked, matchedTerm } = isBlockedForAutoGrab(params.releaseTitle, params.rules);
  if (blocked) {
    return { decision: "rejected", reasons: [{ type: "blocked_word", message: `Terme interdit détecté : "${matchedTerm}"` }] };
  }
  return { decision: "accepted", reasons: [{ type: "profile_match", message: "Correspond au profil de qualité" }] };
}
