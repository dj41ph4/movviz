package io.github.anilbeesetti.nextlib.media3ext.ffdecoder;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

public class LateFrameSkipperTest {

    private final LateFrameSkipper skipper = new LateFrameSkipper();

    /** Duree de saut apres un retard a {@code start}, l'appareil suivant ensuite. */
    private long recoveryMs(long start) {
        assertTrue(skipper.onFrame(-60_000, start));
        long now = start;
        while (skipper.onFrame(10_000, now += 40)) { }
        return now - start;
    }

    @Test
    public void uneLectureFluideGardeToutesLesImages() {
        for (long t = 0; t < 60_000; t += 40) assertFalse(skipper.onFrame(-20_000, t));
    }

    @Test
    public void leSautCesseUneFoisLeRetardRattrape() {
        long ms = recoveryMs(0);
        assertTrue(ms >= LateFrameSkipper.MIN_CALM_MS && ms < LateFrameSkipper.MIN_CALM_MS + 200);
    }

    @Test
    public void lesRechutesEspacentLesNouveauxEssais() {
        long now = 0, last = 0;
        for (int i = 0; i < 8; i++) {
            last = recoveryMs(now);
            now += last + 1_000;
        }
        assertEquals(LateFrameSkipper.MAX_CALM_MS, last, 200);
        // Longtemps sans retard : retour au comportement normal.
        assertTrue(recoveryMs(now + 60_000) < 3_000);
    }

    @Test
    public void unSautDansLeFilmRepartDeZero() {
        skipper.onFrame(-60_000, 0);
        skipper.reset();
        assertFalse(skipper.onFrame(10_000, 40));
    }
}
