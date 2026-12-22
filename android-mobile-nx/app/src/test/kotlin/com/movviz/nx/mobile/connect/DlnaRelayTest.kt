package com.movviz.nx.mobile.connect

import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import java.net.HttpURLConnection
import java.net.InetAddress
import java.net.ServerSocket
import java.net.URL
import kotlin.concurrent.thread

class DlnaRelayTest {
    private val loop = InetAddress.getByName("127.0.0.1")
    private val file = ByteArray(300_000) { (it * 31).toByte() }

    /** Serveur qui coupe la première réponse au tiers, comme un proxy après une longue pause. */
    private fun upstream(ranges: MutableList<String?>): ServerSocket {
        val server = ServerSocket(0, 8, loop)
        thread(isDaemon = true) {
            while (true) {
                val s = try { server.accept() } catch (_: Exception) { break }
                s.use {
                    val reader = s.getInputStream().bufferedReader()
                    val method = reader.readLine().substringBefore(' ')
                    var range: String? = null
                    while (true) {
                        val l = reader.readLine() ?: break
                        if (l.isEmpty()) break
                        if (l.startsWith("Range:", true)) range = l.substringAfter(':').trim()
                    }
                    ranges.add(range)
                    val start = range?.substringAfter('=')?.substringBefore('-')?.toInt() ?: 0
                    val body = file.copyOfRange(start, file.size)
                    val out = s.getOutputStream()
                    out.write(("HTTP/1.1 ${if (range != null) "206 Partial Content" else "200 OK"}\r\nContent-Type: video/x-matroska\r\nAccept-Ranges: bytes\r\n" +
                        "Content-Length: ${body.size}\r\n" + (if (range != null) "Content-Range: bytes $start-${file.size - 1}/${file.size}\r\n" else "") + "Connection: close\r\n\r\n").toByteArray())
                    if (method != "HEAD") out.write(body, 0, if (ranges.size == 1) body.size / 3 else body.size)
                    out.flush()
                }
            }
        }
        return server
    }

    @Test fun `une coupure du serveur est reprise au meme octet`() {
        val ranges = java.util.Collections.synchronizedList(mutableListOf<String?>())
        val up = upstream(ranges)
        val relay = DlnaRelayServer(loop, "http://127.0.0.1:${up.localPort}/x", loop, "mkv")
        try {
            val c = URL(relay.url).openConnection() as HttpURLConnection
            c.setRequestProperty("Range", "bytes=1000-")
            assertEquals(206, c.responseCode)
            assertEquals("video/x-matroska", c.contentType)
            assertArrayEquals(file.copyOfRange(1000, file.size), c.inputStream.readBytes())
            assertTrue(ranges.size >= 2)
        } finally { relay.close(); up.close() }
    }

    @Test fun `chemin inconnu refuse`() {
        val up = upstream(mutableListOf())
        val relay = DlnaRelayServer(loop, "http://127.0.0.1:${up.localPort}/x", loop, "mkv")
        try {
            val c = URL(relay.url.substringBeforeLast('/') + "/autre").openConnection() as HttpURLConnection
            assertEquals(404, c.responseCode)
        } finally { relay.close(); up.close() }
    }

    @Test fun `un televiseur LG est reconnu`() {
        fun desc(maker: String, name: String) = "<root><device><friendlyName>$name</friendlyName><manufacturer>$maker</manufacturer><UDN>uuid:1</UDN><serviceList><service>" +
            "<serviceType>urn:schemas-upnp-org:service:AVTransport:1</serviceType><controlURL>/c</controlURL></service></serviceList></device></root>"
        assertTrue(LocalDlna.parseDescription(desc("LG Electronics", "Salon"), "http://192.168.1.2:1/d")!!.lg)
        assertTrue(LocalDlna.parseDescription(desc("LG Electronics.", "[LG] webOS TV OLED55"), "http://192.168.1.2:1/d")!!.lg)
        assertFalse(LocalDlna.parseDescription(desc("Samsung Electronics", "Chambre"), "http://192.168.1.2:1/d")!!.lg)
    }
}
