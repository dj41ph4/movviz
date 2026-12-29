package com.movviz.nx.mobile.ui.player

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertNull
import org.junit.Test

class VideoCacheKeyTest {
    private val url = "https://movviz.test/api/stream/local/episode/sr_1/19/4"

    @Test fun aReplacedFileNeverReusesTheOldBytes() {
        val old = servedFileVersion("bytes 0-0/1792986510", "1798578784907")
        val new = servedFileVersion("bytes 0-0/1400265817", "1798579318621")
        assertNotEquals(videoCacheKey(url, old, "a"), videoCacheKey(url, new, "a"))
        val sameSize = servedFileVersion("bytes 0-0/1792986510", "1798579318621")
        assertNotEquals(videoCacheKey(url, old, "a"), videoCacheKey(url, sameSize, "a"))
    }

    @Test fun theSameFileKeepsItsCacheFromOnePlaybackToTheNext() {
        val version = servedFileVersion("bytes 0-0/1400265817", null)
        assertEquals("1400265817", version)
        assertEquals(videoCacheKey(url, version, "a"), videoCacheKey(url, version, "b"))
    }

    @Test fun anUnknownFileOnlyUsesTheCacheOfItsOwnPlayback() {
        assertNull(servedFileVersion(null, "1"))
        assertNull(servedFileVersion("bytes 0-0/*", "1"))
        assertNotEquals(videoCacheKey(url, null, "a"), videoCacheKey(url, null, "b"))
    }
}
