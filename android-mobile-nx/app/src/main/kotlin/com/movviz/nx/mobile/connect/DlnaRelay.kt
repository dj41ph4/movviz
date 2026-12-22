package com.movviz.nx.mobile.connect

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.net.ConnectivityManager
import android.net.wifi.WifiManager
import android.os.Build
import android.os.IBinder
import android.os.PowerManager
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat
import com.movviz.nx.mobile.R
import okhttp3.Call
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.Response
import java.io.IOException
import java.io.InputStream
import java.io.OutputStream
import java.net.Inet4Address
import java.net.InetAddress
import java.net.ServerSocket
import java.net.Socket
import java.security.SecureRandom
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.TimeUnit

/**
 * Petit serveur HTTP du téléphone, pour UN téléviseur et UN fichier : le
 * téléviseur demande la vidéo en HTTP simple, le téléphone va la chercher sur le
 * lien (HTTPS) du serveur Movviz. Seule l'adresse du téléviseur est servie, sous
 * un chemin aléatoire.
 */
internal class DlnaRelayServer(bind: InetAddress, private val upstream: String, private val allowed: InetAddress, extension: String) {
    private val client = OkHttpClient.Builder()
        .connectTimeout(10, TimeUnit.SECONDS)
        .readTimeout(60, TimeUnit.SECONDS)
        .build()
    private val server = ServerSocket(0, 16, bind)
    private val path = "/" + ByteArray(16).also { SecureRandom().nextBytes(it) }.joinToString("") { "%02x".format(it) } + "/video.$extension"
    private val sockets = ConcurrentHashMap.newKeySet<Socket>()
    private val calls = ConcurrentHashMap.newKeySet<Call>()
    @Volatile private var closed = false

    val url = "http://${bind.hostAddress}:${server.localPort}$path"

    init {
        daemon {
            while (!closed) {
                val socket = try { server.accept() } catch (_: IOException) { break }
                if (socket.inetAddress != allowed) { runCatching { socket.close() }; continue }
                sockets.add(socket)
                daemon {
                    try { socket.use(::serve) } catch (_: Exception) { /* le téléviseur a raccroché */ } finally { sockets.remove(socket) }
                }
            }
        }
    }

    fun close() {
        closed = true
        runCatching { server.close() }
        sockets.forEach { runCatching { it.close() } }
        calls.forEach { it.cancel() }
    }

    private fun daemon(block: () -> Unit) = Thread(block, "movviz-dlna-relay").apply { isDaemon = true }.start()

    private fun serve(socket: Socket) {
        socket.soTimeout = 15_000
        val lines = readHead(socket.getInputStream()) ?: return
        val request = lines.first().split(' ')
        val method = request.getOrNull(0).orEmpty()
        val target = request.getOrNull(1).orEmpty()
        val out = socket.getOutputStream()
        if (target.substringBefore('?') != path) return reply(out, "404 Not Found")
        if (method != "GET" && method != "HEAD") return reply(out, "405 Method Not Allowed")
        fun header(name: String) = lines.drop(1).firstOrNull { it.startsWith("$name:", ignoreCase = true) }?.substringAfter(':')?.trim()
        val query = target.substringAfter('?', "")
        val url = if (query.isEmpty()) upstream else "$upstream${if (upstream.contains('?')) "&" else "?"}$query"
        val agent = header("User-Agent")
        val first = open(method, url, header("Range"), agent)
        val status = first.response
        val length = status.header("Content-Length")?.toLongOrNull()
        // « bytes 100-999/1000 » : point de départ réel, pour reprendre au bon octet après une coupure.
        val start = status.header("Content-Range")?.let { Regex("""bytes (\d+)-""").find(it)?.groupValues?.get(1)?.toLongOrNull() } ?: 0L
        val reason = when (status.code) { 200 -> "OK"; 206 -> "Partial Content"; 416 -> "Range Not Satisfiable"; else -> "Error" }
        val head = StringBuilder("HTTP/1.1 ${status.code} $reason\r\n")
        for (name in FORWARDED) status.header(name)?.let { head.append("$name: $it\r\n") }
        head.append("Connection: close\r\n\r\n")
        var current: Upstream? = first
        try {
            out.write(head.toString().toByteArray(Charsets.ISO_8859_1))
            out.flush()
            if (method == "HEAD") return
            val resumable = length != null && status.header("Accept-Ranges").equals("bytes", ignoreCase = true) && status.isSuccessful
            val buffer = ByteArray(128 * 1024)
            var sent = 0L
            var failures = 0
            while (!closed) {
                val body = current?.response?.body?.byteStream()
                val read = if (body == null) null else try { body.read(buffer) } catch (_: IOException) { null }
                if (read != null && read > 0) {
                    out.write(buffer, 0, read)
                    sent += read
                    failures = 0
                    continue
                }
                if (!resumable || length == null || sent >= length) break
                // Coupure côté serveur (longue pause, proxy) : on reprend au même octet, le téléviseur ne voit rien.
                current?.close(); current = null
                if (++failures > 6) break
                Thread.sleep(400L * failures)
                val next = runCatching { open("GET", url, "bytes=${start + sent}-${start + length - 1}", agent) }.getOrNull()
                if (next != null && next.response.code != 206) next.close() else current = next
            }
        } finally {
            current?.close()
        }
    }

    private inner class Upstream(val call: Call, val response: Response) {
        /** Annulation d'abord : le serveur arrête aussitôt sa lecture (ou sa conversion). */
        fun close() { call.cancel(); runCatching { response.close() }; calls.remove(call) }
    }

    private fun open(method: String, url: String, range: String?, agent: String?): Upstream {
        val request = Request.Builder().url(url).method(method, null).header("Accept-Encoding", "identity")
        range?.let { request.header("Range", it) }
        agent?.let { runCatching { request.header("User-Agent", it) } }
        val call = client.newCall(request.build())
        calls.add(call)
        try {
            return Upstream(call, call.execute())
        } catch (e: IOException) {
            calls.remove(call)
            throw e
        }
    }

    private fun reply(out: OutputStream, status: String) =
        out.write("HTTP/1.1 $status\r\nContent-Length: 0\r\nConnection: close\r\n\r\n".toByteArray())

    /** Ligne de requête et en-têtes (16 Ko au plus). */
    private fun readHead(input: InputStream): List<String>? {
        val head = StringBuilder()
        while (!head.endsWith("\r\n\r\n")) {
            val c = input.read()
            if (c < 0 || head.length > 16 * 1024) return null
            head.append(c.toChar())
        }
        return head.toString().trimEnd().split("\r\n")
    }

    private companion object {
        val FORWARDED = listOf("Content-Type", "Content-Length", "Content-Range", "Accept-Ranges", "transferMode.dlna.org", "contentFeatures.dlna.org")
    }
}

/** Relais en cours (un seul à la fois), gardé éveillé par [DlnaRelayService] téléphone verrouillé. */
internal object DlnaRelay {
    private var server: DlnaRelayServer? = null
    private var app: Context? = null

    /** Adresse HTTP à donner au téléviseur, ou null sans Wi-Fi. */
    @Synchronized
    fun start(context: Context, upstream: String, screen: DlnaScreen, extension: String): String? = runCatching {
        stop()
        val cm = context.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
        val wifi = WifiNet.network(context) ?: return null
        val local = cm.getLinkProperties(wifi)?.linkAddresses?.map { it.address }?.firstOrNull { it is Inet4Address } ?: return null
        val tv = InetAddress.getByName(java.net.URL(screen.controlUrl).host)
        val relay = DlnaRelayServer(local, upstream, tv, extension)
        server = relay
        app = context.applicationContext
        // Application au premier plan à cet instant ; un refus du système n'empêche pas la lecture.
        runCatching { context.startService(Intent(context, DlnaRelayService::class.java).putExtra("name", screen.name)) }
        relay.url
    }.getOrNull()

    @Synchronized
    fun stop() {
        server?.close()
        server = null
        app?.let { c -> runCatching { c.stopService(Intent(c, DlnaRelayService::class.java)) } }
        app = null
    }
}

/** Garde le réseau et le processeur actifs tant que le téléviseur lit à travers le téléphone. */
class DlnaRelayService : Service() {
    private var wake: PowerManager.WakeLock? = null
    private var wifi: WifiManager.WifiLock? = null

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val name = intent?.getStringExtra("name") ?: "votre téléviseur"
        runCatching {
            if (Build.VERSION.SDK_INT >= 26) {
                getSystemService(NotificationManager::class.java)
                    .createNotificationChannel(NotificationChannel(CHANNEL, "Lecture sur un téléviseur", NotificationManager.IMPORTANCE_LOW))
            }
            val open = packageManager.getLaunchIntentForPackage(packageName)
                ?.let { PendingIntent.getActivity(this, 0, it, PendingIntent.FLAG_IMMUTABLE) }
            val notification = NotificationCompat.Builder(this, CHANNEL)
                .setSmallIcon(R.drawable.ic_movviz_clapperboard)
                .setContentTitle("Lecture sur $name")
                .setContentText("La vidéo passe par ce téléphone : gardez-le sur le Wi-Fi.")
                .setContentIntent(open)
                .setOngoing(true)
                .build()
            ServiceCompat.startForeground(this, 4101, notification, if (Build.VERSION.SDK_INT >= 29) ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK else 0)
        }
        if (wake == null) runCatching {
            wake = (getSystemService(Context.POWER_SERVICE) as PowerManager)
                .newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "movviz:dlna").apply { setReferenceCounted(false); acquire(8 * 60 * 60_000L) }
            @Suppress("DEPRECATION")
            wifi = (applicationContext.getSystemService(Context.WIFI_SERVICE) as WifiManager)
                .createWifiLock(WifiManager.WIFI_MODE_FULL_HIGH_PERF, "movviz:dlna").apply { setReferenceCounted(false); acquire() }
        }
        return START_NOT_STICKY
    }

    override fun onDestroy() {
        runCatching { wake?.release() }
        runCatching { wifi?.release() }
        super.onDestroy()
    }

    private companion object { const val CHANNEL = "movviz_dlna" }
}
