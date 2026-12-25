package io.github.anilbeesetti.nextlib.media3ext.ffdecoder;

/**
 * Decide quand alleger le decodage. Un processeur un peu trop lent rend toutes ses images en
 * retard, donc jetees apres avoir ete decodees : mieux vaut en sauter une partie avant.
 *
 * <p>Le saut commence au premier retard net et cesse apres une periode sans retard. Si le retard
 * revient aussitot, cette periode s'allonge, pour ne pas alterner sans fin.
 */
final class LateFrameSkipper {

    static final long LATE_US = 40_000;
    static final long MIN_CALM_MS = 2_000;
    static final long MAX_CALM_MS = 30_000;

    private static final long RELAPSE_MS = 5_000;

    private boolean skipping;
    private long calmSinceMs = -1;
    private long stoppedAtMs = -1;
    private long calmNeededMs = MIN_CALM_MS;

    void reset() {
        skipping = false;
        calmSinceMs = -1;
        stoppedAtMs = -1;
        calmNeededMs = MIN_CALM_MS;
    }

    /** Rend vrai s'il faut sauter les images dont aucune autre ne depend. */
    boolean onFrame(long earlyUs, long nowMs) {
        if (earlyUs < -LATE_US) {
            if (!skipping) {
                boolean relapse = stoppedAtMs >= 0 && nowMs - stoppedAtMs < RELAPSE_MS;
                calmNeededMs = relapse ? Math.min(calmNeededMs * 2, MAX_CALM_MS) : MIN_CALM_MS;
                skipping = true;
            }
            calmSinceMs = -1;
        } else if (skipping) {
            if (calmSinceMs < 0) calmSinceMs = nowMs;
            if (nowMs - calmSinceMs >= calmNeededMs) {
                skipping = false;
                stoppedAtMs = nowMs;
            }
        }
        return skipping;
    }
}
