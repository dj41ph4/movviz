package com.movviz.nx.mobile.connect

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import java.net.InetAddress
import java.net.ServerSocket
import kotlin.concurrent.thread

/** Faux téléviseur : [obeysFrom] = numéro du premier ordre de saut suivi d'effet. */
private class FakeTv(private val obeysFrom: Int, private val givesPosition: Boolean = true) : AutoCloseable {
    private val server = ServerSocket(0, 8, InetAddress.getByName("127.0.0.1"))
    private var start = System.currentTimeMillis()
    private var base = 0L
    @Volatile var seeks = 0
    val screen = DlnaScreen("tv", "Salon", "http://127.0.0.1:${server.localPort}/c", "urn:schemas-upnp-org:service:AVTransport:1", lg = true)

    init {
        thread(isDaemon = true) {
            while (true) {
                val s = try { server.accept() } catch (_: Exception) { break }
                runCatching { s.use {
                    val reader = s.getInputStream().bufferedReader()
                    var length = 0
                    while (true) {
                        val l = reader.readLine() ?: break
                        if (l.isEmpty()) break
                        if (l.startsWith("Content-Length:", true)) length = l.substringAfter(':').trim().toInt()
                    }
                    val chars = CharArray(length)
                    var n = 0
                    while (n < length) { val r = reader.read(chars, n, length - n); if (r < 0) break; n += r }
                    val body = String(chars)
                    val xml = when {
                        "u:Seek " in body -> {
                            if (++seeks >= obeysFrom) {
                                base = LocalDlna.parseHms(Regex("<Target>(.*?)</Target>").find(body)!!.groupValues[1])!!.toLong()
                                start = System.currentTimeMillis()
                            }
                            "<ok/>"
                        }
                        "u:GetTransportInfo " in body -> "<CurrentTransportState>PLAYING</CurrentTransportState>"
                        else -> "<RelTime>${if (givesPosition) LocalDlna.hms(base + (System.currentTimeMillis() - start) / 1000.0) else "NOT_IMPLEMENTED"}</RelTime>"
                    }
                    s.getOutputStream().write("HTTP/1.1 200 OK\r\nContent-Length: ${xml.length}\r\nConnection: close\r\n\r\n$xml".toByteArray())
                } }
            }
        }
    }

    override fun close() = server.close()
}

class DlnaSeekTest {
    private fun seek(tv: FakeTv, replaced: () -> Boolean = { false }) = runBlocking(Dispatchers.IO) { LocalDlna.seekVerified(tv.screen, 2_530.0, replaced) }

    @Test fun `saut suivi du premier coup`() = FakeTv(1).use { assertTrue(seek(it)); assertEquals(1, it.seeks) }

    @Test fun `premier saut ignore pendant le chargement`() = FakeTv(2).use { assertTrue(seek(it)); assertEquals(2, it.seeks) }

    /** Accepté mais sans effet : c'est le film qui repartait du début. */
    @Test fun `saut jamais suivi signale`() = FakeTv(99).use { assertFalse(seek(it)); assertEquals(3, it.seeks) }

    @Test fun `position jamais donnee`() = FakeTv(99, givesPosition = false).use { assertTrue(seek(it)) }

    @Test fun `un saut plus recent prend la main`() = FakeTv(99).use { assertTrue(seek(it) { true }); assertEquals(1, it.seeks) }
}
