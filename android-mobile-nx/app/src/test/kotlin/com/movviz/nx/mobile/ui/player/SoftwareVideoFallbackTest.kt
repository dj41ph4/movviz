package com.movviz.nx.mobile.ui.player

import androidx.media3.common.MimeTypes
import com.movviz.nx.mobile.data.StreamAudioTrackDto
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class SoftwareVideoFallbackTest {
    private val hevc = MimeTypes.VIDEO_H265

    @Test
    fun `x265 jusqu'en 4K, HDR compris, est decode par la tablette`() {
        assertTrue(softwareVideoAllowed(hevc, 1920, 1080))
        assertTrue(softwareVideoAllowed(hevc, 1080, 1920))
        assertTrue(softwareVideoAllowed(hevc, 3840, 2160, null, 23.976f))
        assertTrue(softwareVideoAllowed(hevc, 1920, 1080, null, 60f))
        assertTrue(softwareVideoAllowed(MimeTypes.VIDEO_DOLBY_VISION, 3840, 2160, "dvhe.08.06"))
        assertTrue(softwareVideoAllowed(MimeTypes.VIDEO_DOLBY_VISION, 3840, 2160, "dvhe.07.06"))
    }

    @Test
    fun `ce que la tablette ne peut pas montrer correctement reste au serveur`() {
        assertFalse(softwareVideoAllowed(hevc, 3840, 2160, null, 60f))
        assertFalse(softwareVideoAllowed(hevc, 7680, 4320))
        assertFalse(softwareVideoAllowed(hevc, -1, -1))
        assertFalse(softwareVideoAllowed(MimeTypes.VIDEO_H264, 1920, 1080))
        assertFalse(softwareVideoAllowed(null, 1920, 1080))
        for (codecs in listOf("dvhe.05.06", "dvhe.04.06", null))
            assertFalse(softwareVideoAllowed(MimeTypes.VIDEO_DOLBY_VISION, 3840, 2160, codecs))
    }

    private fun next(
        level: Int = 0, audio: Boolean = false, allowed: Boolean = true, tried: Boolean = false,
        sensitive: Boolean = false, claims: Boolean = false, lighter: Boolean = false,
    ) = nextRecovery(level, audio, allowed, tried, sensitive, claims, lighter)

    @Test
    fun `une puce qui annonce lire la 4K HDR est reessayee avant le decodeur logiciel`() {
        assertEquals(PlaybackRecovery.REMUX, next(sensitive = true, claims = true))
        assertEquals(PlaybackRecovery.SOFTWARE, next(level = 1, sensitive = true, claims = true))
        assertEquals(PlaybackRecovery.SOFTWARE, next(sensitive = true, claims = false))
        assertEquals(PlaybackRecovery.SOFTWARE, next(claims = true))
    }

    @Test
    fun `une panne de son ne transcode jamais la video en premier`() {
        assertEquals(PlaybackRecovery.REMUX, next(audio = true, tried = true, allowed = false))
        assertEquals(PlaybackRecovery.REMUX, next(audio = true, lighter = true))
    }

    @Test
    fun `la version 1080p passe avant le transcodage`() {
        assertEquals(PlaybackRecovery.LIGHTER_VERSION, next(tried = true, lighter = true))
        assertEquals(PlaybackRecovery.TRANSCODE, next(tried = true))
        assertEquals(PlaybackRecovery.REMUX, next(allowed = false, lighter = true))
        assertEquals(PlaybackRecovery.LIGHTER_VERSION, next(level = 1, allowed = false, lighter = true))
        assertEquals(PlaybackRecovery.TRANSCODE, next(level = 1, allowed = false))
        assertEquals(PlaybackRecovery.LIGHTER_VERSION, next(allowed = false, sensitive = true, lighter = true))
        assertEquals(PlaybackRecovery.REMUX, next(allowed = false, sensitive = true, claims = true, lighter = true))
        assertEquals(PlaybackRecovery.GIVE_UP, next(level = 2, lighter = true))
    }

    private fun track(id: String, language: String, channels: Int = 6, selected: Boolean = false) =
        StreamAudioTrackDto(id = id, codec = "ac3", language = language, channels = channels, selected = selected)

    @Test
    fun `le relais 1080p garde la langue en cours ou n'est pas pris`() {
        val list = listOf(track("1", "English", selected = true), track("2", "Français", 2), track("3", "Français", 6))
        assertEquals("3", matchingAudioTrack(track("9", "Français", 6), list)?.id)
        assertEquals("2", matchingAudioTrack(track("9", "Français", 8), list)?.id)
        assertNull(matchingAudioTrack(track("9", "Deutsch"), list))
        assertEquals("1", matchingAudioTrack(null, list)?.id)
    }

    @Test
    fun `en 4K une image un peu moins fluide est toleree`() {
        val w = SoftwareVideoWatchdog()
        assertFalse(w.onDroppedFrames(50, 10_000, heavy = true))
        assertFalse(w.onDroppedFrames(50, 10_000, heavy = true))
        assertFalse(w.onDroppedFrames(50, 5_000, heavy = true))
        assertTrue(w.onDroppedFrames(50, 5_000, heavy = true))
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

    @Test
    fun `un appareil nettement trop lent est reconnu en 4 s`() {
        assertTrue(run(SoftwareVideoWatchdog(), 4) { it * 200L })
        assertFalse(run(SoftwareVideoWatchdog(), 9) { it * 700L })
        val w = SoftwareVideoWatchdog()
        assertFalse(w.onDroppedFrames(20, 2_000, heavy = true))
        assertTrue(w.onDroppedFrames(20, 2_000, heavy = true))
        // Une rafale au démarrage ou après un saut n'est pas un processeur trop lent.
        w.reset()
        assertFalse(w.onDroppedFrames(20, 300))
        assertFalse(w.onDroppedFrames(20, 300))
        assertFalse(w.onDroppedFrames(20, 30_000))
    }

    @Test
    fun `moins d'une image sur trois affichee pendant 4 s suffit`() {
        fun frames(shown: Int, lost: Int, playing: Boolean = true) =
            SoftwareVideoWatchdog().let { w -> (0..8).any { w.onFrames(it * 1_000L, it * shown, it * lost, playing) } }
        assertTrue(frames(shown = 2, lost = 8))
        assertFalse(frames(shown = 13, lost = 1))
        assertFalse(frames(shown = 12, lost = 12))
        assertFalse(frames(shown = 2, lost = 0))
        assertFalse(frames(shown = 2, lost = 8, playing = false))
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

    @Test
    fun `une attente du reseau n'est pas un processeur lent`() {
        val w = SoftwareVideoWatchdog()
        // 2 s d'attente réseau puis 8 s de lecture normale, en boucle : jamais d'abandon.
        var pos = 0L
        assertFalse((0..60).any { t ->
            val waiting = t % 10 < 2
            if (!waiting) pos += 1_000L
            w.onProgress(t * 1_000L, pos, 4_000, playing = true, ready = !waiting, waitingForNetwork = waiting)
        })
        // Lecteur figé alors que la réserve est pleine : le processeur ne suit pas.
        val frozen = SoftwareVideoWatchdog()
        assertTrue((0..30).any { t -> frozen.onProgress(t * 1_000L, 0L, 60_000, playing = true, ready = false) })
    }

    @Test
    fun `apres un saut le decodeur a le temps de rattraper`() {
        val w = SoftwareVideoWatchdog()
        assertFalse((0..40).any { t ->
            val pos = when { t < 5 -> t * 1_000L; t < 11 -> 600_000L; else -> 600_000L + (t - 10) * 1_000L }
            w.onProgress(t * 1_000L, pos, 60_000, playing = true, ready = t !in 5..10)
        })
    }
}
