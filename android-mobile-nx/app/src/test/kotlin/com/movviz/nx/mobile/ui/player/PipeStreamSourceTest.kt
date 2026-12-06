package com.movviz.nx.mobile.ui.player

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class PipeStreamSourceTest {
    @Test fun aPipeStreamEndingLongBeforeTheEpisodeEndIsACut() {
        assertTrue(isPrematurePipeEnd(positionMs = 600_000L, durationMs = 5_686_560L))
        assertFalse(isPrematurePipeEnd(positionMs = 5_660_000L, durationMs = 5_686_560L))
        assertFalse(isPrematurePipeEnd(positionMs = 600_000L, durationMs = 0L))
    }

    @Test fun theRetryBudgetComesBackAfterAMinuteOfRealPlayback() {
        assertEquals(2, networkRetriesAfterProgress(2, lastRetryPositionMs = 600_000L, positionMs = 630_000L))
        assertEquals(0, networkRetriesAfterProgress(2, lastRetryPositionMs = 600_000L, positionMs = 660_000L))
        assertEquals(0, networkRetriesAfterProgress(0, lastRetryPositionMs = 0L, positionMs = 0L))
    }

    @Test fun theBadgeSaysRemuxOnlyWhenTheServerCopiesTheAudio() {
        assertTrue(remuxCopiesAudio("aac"))
        assertTrue(remuxCopiesAudio("MP3"))
        assertFalse(remuxCopiesAudio("eac3"))
        assertFalse(remuxCopiesAudio("ac3"))
        assertFalse(remuxCopiesAudio("dts"))
        assertFalse(remuxCopiesAudio(null))
    }
}
