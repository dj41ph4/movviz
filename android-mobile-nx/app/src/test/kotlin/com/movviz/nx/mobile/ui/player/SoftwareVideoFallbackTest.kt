package com.movviz.nx.mobile.ui.player

import androidx.media3.common.C
import androidx.media3.common.MimeTypes
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class SoftwareVideoFallbackTest {
    private val hevc = MimeTypes.VIDEO_H265

    @Test
    fun `x265 jusqu'en 1080p est decode par la tablette`() {
        assertTrue(softwareVideoAllowed(hevc, 1920, 1080, null))
        assertTrue(softwareVideoAllowed(hevc, 1920, 1088, C.COLOR_TRANSFER_SDR))
        assertTrue(softwareVideoAllowed(hevc, 1080, 1920, null))
    }

    @Test
    fun `4K, HDR, taille inconnue et autres codecs gardent le chemin habituel`() {
        assertFalse(softwareVideoAllowed(hevc, 3840, 1608, null))
        assertFalse(softwareVideoAllowed(hevc, 1920, 1080, C.COLOR_TRANSFER_ST2084))
        assertFalse(softwareVideoAllowed(hevc, 1920, 1080, C.COLOR_TRANSFER_HLG))
        assertFalse(softwareVideoAllowed(hevc, 1920, 1080, null, C.COLOR_SPACE_BT2020))
        assertFalse(softwareVideoAllowed(hevc, -1, -1, null))
        assertFalse(softwareVideoAllowed(MimeTypes.VIDEO_H264, 1920, 1080, null))
        assertFalse(softwareVideoAllowed(null, 1920, 1080, null))
    }

    @Test
    fun `un processeur trop lent rend la main au serveur, un accroc isole non`() {
        val w = SoftwareVideoWatchdog()
        assertFalse(w.onDroppedFrames(50, 5_000))
        assertTrue(w.onDroppedFrames(50, 5_000))
        w.reset()
        assertFalse(w.onDroppedFrames(50, 5_000))
        assertFalse(w.onDroppedFrames(50, 60_000))
        assertFalse(w.onDroppedFrames(50, 5_000))
        assertFalse(w.onDroppedFrames(10, 100))
    }

    private fun run(w: SoftwareVideoWatchdog, seconds: Int, ahead: Long = 60_000, playing: Boolean = true, pos: (Int) -> Long) =
        (0..seconds).any { w.onProgress(it * 1_000L, pos(it), ahead, playing) }

    @Test
    fun `une lecture qui n'avance pas a vitesse normale rend la main au serveur`() {
        assertTrue(run(SoftwareVideoWatchdog(), 10) { it * 500L })
        assertTrue(run(SoftwareVideoWatchdog(), 10) { 0L })
        assertFalse(run(SoftwareVideoWatchdog(), 60) { it * 1_000L })
    }

    @Test
    fun `pause, reseau lent et saut ne comptent pas comme une lenteur`() {
        assertFalse(run(SoftwareVideoWatchdog(), 30, playing = false) { 0L })
        assertFalse(run(SoftwareVideoWatchdog(), 30, ahead = 500) { 0L })
        assertFalse(run(SoftwareVideoWatchdog(), 14) { if (it < 7) it * 1_000L else it * 1_000L - 6_000L })
    }
}
