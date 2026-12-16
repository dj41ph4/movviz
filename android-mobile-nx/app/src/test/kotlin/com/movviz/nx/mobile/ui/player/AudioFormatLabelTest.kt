package com.movviz.nx.mobile.ui.player

import com.movviz.nx.mobile.data.StreamAudioTrackDto
import org.junit.Assert.assertEquals
import org.junit.Test

/** Mêmes cas que scripts/track-labels.test.ts côté desktop : les deux règles doivent rester identiques. */
class AudioFormatLabelTest {
    private fun label(language: String, codec: String, channels: Int, profile: String, title: String?) =
        serverAudioTrackLabel(StreamAudioTrackDto(id = "1", codec = codec, language = language, channels = channels, title = title, profile = profile))

    @Test fun exactFormatNames() {
        assertEquals("Français · DTS-HD MA 7.1", label("Français", "dts", 8, "DTS-HD MA", null))
        assertEquals("English · DTS:X 7.1", label("English", "dts", 8, "DTS-HD MA + DTS:X", null))
        assertEquals("English · TrueHD Atmos 7.1", label("English", "truehd", 8, "Dolby TrueHD + Dolby Atmos", null))
        assertEquals("English · E-AC-3 Atmos 5.1", label("English", "eac3", 6, "Dolby Digital Plus + Dolby Atmos", null))
        assertEquals("Français · DTS-HD MA 5.1 · VFF", label("Français", "dca", 6, "ma", "VFF DTS-HD MA 5.1"))
        assertEquals("English · TrueHD Atmos 7.1", label("English", "truehd", 8, "", "TrueHD Atmos 7.1"))
        assertEquals("Français · DTS 5.1", label("Français", "dts", 6, "", null))
        assertEquals("Français · AC-3 5.1 · Commentaire HD", label("Français", "ac3", 6, "", "Commentaire HD"))
        assertEquals("Français · AC-3 5.1 · Atmos", label("Français", "ac3", 6, "", "Atmos"))
        assertEquals("Français · DTS-HD HRA 5.1", label("Français", "dts", 6, "DTS-HD HRA", null))
    }

    @Test fun titleOnlyAddsDtsXOrAtmosToAFamilyThatCarriesThem() {
        assertEquals("AAC", audioFormatName("aac", "", "Atmos"))
        assertEquals("TrueHD", audioFormatName("truehd", "", "DTS:X"))
        assertEquals("DTS", audioFormatName("dts", "DTS 96/24", null))
    }
}
