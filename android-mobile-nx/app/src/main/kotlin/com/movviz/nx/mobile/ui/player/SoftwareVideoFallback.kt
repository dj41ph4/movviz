package com.movviz.nx.mobile.ui.player

import android.content.Context
import android.os.Handler
import androidx.media3.common.C
import androidx.media3.common.Format
import androidx.media3.common.MimeTypes
import androidx.media3.decoder.DecoderInputBuffer
import androidx.media3.exoplayer.DefaultRenderersFactory
import androidx.media3.exoplayer.FormatHolder
import androidx.media3.exoplayer.ForwardingRenderer
import androidx.media3.exoplayer.Renderer
import androidx.media3.exoplayer.RendererCapabilities
import androidx.media3.exoplayer.RendererConfiguration
import androidx.media3.exoplayer.mediacodec.MediaCodecSelector
import androidx.media3.exoplayer.source.MediaSource
import androidx.media3.exoplayer.source.SampleStream
import androidx.media3.exoplayer.video.VideoRendererEventListener
import io.github.anilbeesetti.nextlib.media3ext.ffdecoder.FfmpegLibrary
import io.github.anilbeesetti.nextlib.media3ext.ffdecoder.FfmpegVideoRenderer

/**
 * Décodage x265 par le processeur de l'appareil quand sa puce vidéo refuse le
 * fichier (x265 10 bits sur Galaxy Tab A8 et autres tablettes d'entrée de
 * gamme). La puce reste toujours prioritaire ; le serveur ne transcode que si
 * les deux échouent.
 */
internal const val SOFTWARE_VIDEO_MAX_LONG_SIDE = 4096
internal const val SOFTWARE_VIDEO_MAX_SHORT_SIDE = 2304

private val DOLBY_VISION_READABLE = Regex("^(dvhe|dvh1)\\.0[78]\\b")

/** Dolby Vision 7 et 8 contiennent une image x265 lisible telle quelle. Le profil 5
 *  n'en a pas (image verte et violette) : il reste au serveur. */
private fun softwareReadable(mime: String?, codecs: String?): Boolean =
    mime == MimeTypes.VIDEO_H265 ||
        (mime == MimeTypes.VIDEO_DOLBY_VISION && codecs != null && DOLBY_VISION_READABLE.containsMatchIn(codecs))

/** Le HDR est affiché tel quel, sans conversion de couleurs (choix assumé : image plus
 *  terne, mais aucun transcodage). Une taille inconnue est refusée, comme la 4K à plus
 *  de 30 images par seconde. */
internal fun softwareVideoAllowed(mime: String?, width: Int, height: Int, codecs: String? = null, frameRate: Float = -1f): Boolean =
    softwareReadable(mime, codecs) && width > 0 && height > 0 &&
        maxOf(width, height) <= SOFTWARE_VIDEO_MAX_LONG_SIDE && minOf(width, height) <= SOFTWARE_VIDEO_MAX_SHORT_SIDE &&
        !(softwareVideoHeavy(width, height) && frameRate > 31f)

internal fun softwareVideoAllowed(format: Format?): Boolean =
    format != null && format.drmInitData == null &&
        softwareVideoAllowed(format.sampleMimeType, format.width, format.height, format.codecs, format.frameRate)

/** Au-delà du 1080p, le processeur est à la limite de ce qu'il peut faire. */
internal fun softwareVideoHeavy(width: Int, height: Int): Boolean = maxOf(width, height) > 1920 || minOf(width, height) > 1088

private fun Format.isHdr(): Boolean = sampleMimeType == MimeTypes.VIDEO_DOLBY_VISION ||
    colorInfo?.colorSpace == C.COLOR_SPACE_BT2020 ||
    colorInfo?.colorTransfer == C.COLOR_TRANSFER_ST2084 || colorInfo?.colorTransfer == C.COLOR_TRANSFER_HLG

/** 4K ou HDR : cas où une bonne puce est irremplaçable, donc toujours réessayée d'abord. */
internal fun softwareVideoSensitive(format: Format?): Boolean =
    format != null && (softwareVideoHeavy(format.width, format.height) || format.isHdr())

internal enum class PlaybackRecovery { SOFTWARE, REMUX, LIGHTER_VERSION, TRANSCODE, GIVE_UP }

/**
 * Suite à donner quand l'appareil n'a pas su lire le flux.
 * - Son en échec : seul le son est converti, jamais la vidéo.
 * - 4K/HDR que la puce annonce savoir lire : remux d'abord (panne passagère), comme avant
 *   l'arrivée du décodeur logiciel. Sinon, décodeur logiciel tout de suite.
 * - Le transcodage vidéo vient toujours en dernier, après une version 1080p déjà présente.
 */
internal fun nextRecovery(
    level: Int,
    audioFailed: Boolean,
    softwareAllowed: Boolean,
    softwareTried: Boolean,
    sensitive: Boolean,
    chipClaimsSupport: Boolean,
    lighterAvailable: Boolean,
): PlaybackRecovery {
    if (level >= 2) return PlaybackRecovery.GIVE_UP
    if (audioFailed) return if (level == 0) PlaybackRecovery.REMUX else PlaybackRecovery.TRANSCODE
    val last = if (lighterAvailable) PlaybackRecovery.LIGHTER_VERSION else PlaybackRecovery.TRANSCODE
    // Puce ET processeur en échec : le remux recopie la même vidéo, inutile.
    if (softwareTried) return last
    if (level == 0 && sensitive && chipClaimsSupport) return PlaybackRecovery.REMUX
    if (softwareAllowed) return PlaybackRecovery.SOFTWARE
    // 4K que ni la puce ni le processeur ne tiennent : la version 1080p sans détour.
    if (sensitive && !chipClaimsSupport && lighterAvailable) return PlaybackRecovery.LIGHTER_VERSION
    return if (level == 0) PlaybackRecovery.REMUX else last
}

/** État partagé avec le lecteur : `forced` est posé quand la puce a annoncé
 *  savoir lire le fichier puis a échoué. Lu par le thread de lecture. */
internal class SoftwareVideoState {
    @Volatile
    var forced: Boolean = false

    /** Faux quand cet appareil a déjà montré qu'il ne tient pas la 4K. */
    @Volatile
    var heavyAllowed: Boolean = true

    val available: Boolean by lazy { runCatching { FfmpegLibrary.isAvailable() }.getOrDefault(false) }
}

/** Un processeur trop lent ne lève aucune erreur. Il se voit de deux façons : des images
 *  perdues (4 par seconde ou plus sur plusieurs relevés), ou une lecture qui n'avance
 *  pas à vitesse normale alors que le réseau a déjà livré la suite. */
internal class SoftwareVideoWatchdog {
    private var strikes = 0
    private var lost = 0
    private var lostMs = 0L
    private var windowStartMs = -1L
    private var windowStartPosMs = 0L
    private var lastPosMs = 0L
    private var preparingSinceMs = -1L
    private var framesSinceMs = -1L
    private var framesShown = 0
    private var framesLost = 0

    fun reset() {
        framesSinceMs = -1L
        clearDrops()
        restartWindow()
    }

    private fun clearDrops() {
        strikes = 0
        lost = 0
        lostMs = 0L
    }

    private fun restartWindow() {
        windowStartMs = -1L
        preparingSinceMs = -1L
    }

    /** Appelé chaque seconde. true = moins de 80 % du temps réel joué sur 10 s,
     *  ou moins de la moitié dès 4 s : inutile alors de faire attendre plus longtemps.
     *  Pause, attente du réseau ou saut dans la vidéo font repartir la mesure. [ready] = faux
     *  tant que l'image n'est pas prête : après un saut, le décodeur a 10 s pour rattraper. */
    fun onProgress(
        nowMs: Long, positionMs: Long, bufferedAheadMs: Long, playing: Boolean, speed: Float = 1f,
        ready: Boolean = true, waitingForNetwork: Boolean = false,
    ): Boolean {
        if (!playing || waitingForNetwork || bufferedAheadMs < 3_000L) {
            restartWindow()
            lastPosMs = positionMs
            return false
        }
        val jumped = positionMs < lastPosMs || positionMs - lastPosMs > 4_000L * speed
        if (jumped) restartWindow()
        if (windowStartMs < 0L) {
            lastPosMs = positionMs
            if (preparingSinceMs < 0L) preparingSinceMs = nowMs
            if (!ready && nowMs - preparingSinceMs < 10_000L) return false
            windowStartMs = nowMs
            windowStartPosMs = positionMs
            return false
        }
        lastPosMs = positionMs
        val elapsed = nowMs - windowStartMs
        val played = positionMs - windowStartPosMs
        if (elapsed >= 4_000L && played < elapsed * speed * 0.5f) return true
        if (elapsed < 10_000L) return false
        val tooSlow = played < elapsed * speed * 0.8f
        windowStartMs = nowMs
        windowStartPosMs = positionMs
        return tooSlow
    }

    /** Appelé chaque seconde avec les compteurs du décodeur. true = en 4 s, moins d'une image
     *  sur trois affichée et les autres arrivées trop tard : l'appareil ne rattrapera pas. */
    fun onFrames(nowMs: Long, shown: Int, dropped: Int, playing: Boolean): Boolean {
        if (!playing || framesSinceMs < 0L || shown < framesShown || dropped < framesLost) {
            framesSinceMs = if (playing) nowMs else -1L
            framesShown = shown
            framesLost = dropped
            return false
        }
        if (nowMs - framesSinceMs < 4_000L) return false
        val lostNow = dropped - framesLost
        val tooSlow = lostNow >= DROPPED_FRAMES_PER_REPORT && (shown - framesShown) * 2 < lostNow
        framesSinceMs = nowMs
        framesShown = shown
        framesLost = dropped
        return tooSlow
    }

    /** true = abandonner le décodage logiciel. En 4K, une image moins fluide est tolérée
     *  plus longtemps : c'est le prix d'une lecture sans transcodage. À 8 images perdues
     *  par seconde, 4 s suffisent pour conclure ; en dessous, il en faut 100 en tout. */
    fun onDroppedFrames(dropped: Int, elapsedMs: Long, heavy: Boolean = false): Boolean {
        if (dropped < DROPPED_FRAMES_PER_REPORT) return false
        if (dropped * 1000L / elapsedMs.coerceAtLeast(1L) < (if (heavy) 8L else 4L)) {
            clearDrops()
            return false
        }
        strikes++
        lost += dropped
        lostMs += elapsedMs
        return strikes >= 2 && (lost >= 100 || (lostMs >= 4_000L && lost * 1000L / lostMs >= 8L))
    }

    companion object {
        /** Relevés plus rapprochés que ceux de Media3 (50), pour conclure plus vite. */
        const val DROPPED_FRAMES_PER_REPORT = 20
    }
}

/** Ajoute le décodeur logiciel derrière celui de la puce, sans toucher au son. */
internal open class SoftwareVideoRenderersFactory(
    context: Context,
    private val state: SoftwareVideoState,
) : DefaultRenderersFactory(context) {
    override fun buildVideoRenderers(
        context: Context,
        extensionRendererMode: Int,
        mediaCodecSelector: MediaCodecSelector,
        enableDecoderFallback: Boolean,
        eventHandler: Handler,
        eventListener: VideoRendererEventListener,
        allowedVideoJoiningTimeMs: Long,
        out: ArrayList<Renderer>,
    ) {
        val selector = MediaCodecSelector { mimeType, secure, tunneling ->
            if (state.forced && (mimeType == MimeTypes.VIDEO_H265 || mimeType == MimeTypes.VIDEO_DOLBY_VISION)) emptyList()
            else mediaCodecSelector.getDecoderInfos(mimeType, secure, tunneling)
        }
        super.buildVideoRenderers(
            context, extensionRendererMode, selector, enableDecoderFallback,
            eventHandler, eventListener, allowedVideoJoiningTimeMs, out,
        )
        if (state.available) {
            out.add(
                LimitedSoftwareVideoRenderer(
                    FfmpegVideoRenderer(allowedVideoJoiningTimeMs, eventHandler, eventListener, SoftwareVideoWatchdog.DROPPED_FRAMES_PER_REPORT),
                    state,
                ),
            )
        }
    }
}

/** Tant que la puce n'a pas échoué, ce rendu se déclare « au-delà de ses capacités » :
 *  à égalité Media3 garde le premier de la liste, donc la puce est toujours essayée,
 *  même quand elle annonce moins que ce qu'elle sait faire. */
private class LimitedSoftwareVideoRenderer(renderer: Renderer, state: SoftwareVideoState) : ForwardingRenderer(renderer) {
    private val limited = object : RendererCapabilities {
        private val inner = renderer.capabilities
        override fun getName() = inner.name
        override fun getTrackType() = inner.trackType
        override fun supportsFormat(format: Format): Int = when {
            !softwareVideoAllowed(format) -> RendererCapabilities.create(C.FORMAT_UNSUPPORTED_TYPE)
            !state.forced && !state.heavyAllowed && softwareVideoHeavy(format.width, format.height) ->
                RendererCapabilities.create(C.FORMAT_UNSUPPORTED_TYPE)
            state.forced -> inner.supportsFormat(format.asHevc())
            else -> RendererCapabilities.create(C.FORMAT_EXCEEDS_CAPABILITIES)
        }
        override fun supportsMixedMimeTypeAdaptation() = inner.supportsMixedMimeTypeAdaptation()
        override fun setListener(listener: RendererCapabilities.Listener) = inner.setListener(listener)
        override fun clearListener() = inner.clearListener()
    }

    override fun getCapabilities(): RendererCapabilities = limited

    override fun enable(
        configuration: RendererConfiguration, formats: Array<Format>, stream: SampleStream, positionUs: Long,
        joining: Boolean, mayRenderStartOfStream: Boolean, startPositionUs: Long, offsetUs: Long, mediaPeriodId: MediaSource.MediaPeriodId,
    ) = super.enable(
        configuration, formats.asHevc(), HevcSampleStream(stream), positionUs,
        joining, mayRenderStartOfStream, startPositionUs, offsetUs, mediaPeriodId,
    )

    override fun replaceStream(formats: Array<Format>, stream: SampleStream, startPositionUs: Long, offsetUs: Long, mediaPeriodId: MediaSource.MediaPeriodId) =
        super.replaceStream(formats.asHevc(), HevcSampleStream(stream), startPositionUs, offsetUs, mediaPeriodId)

    /** ExoPlayer compare les flux par identité : il doit retrouver celui qu'il a donné. */
    override fun getStream(): SampleStream? = super.getStream().let { (it as? HevcSampleStream)?.source ?: it }
}

/** FFmpeg ne connaît pas « Dolby Vision » : l'image de base lui est présentée comme du x265. */
private fun Format.asHevc(): Format =
    if (sampleMimeType == MimeTypes.VIDEO_DOLBY_VISION) buildUpon().setSampleMimeType(MimeTypes.VIDEO_H265).setCodecs(null).build() else this

private fun Array<Format>.asHevc(): Array<Format> = Array(size) { this[it].asHevc() }

private class HevcSampleStream(val source: SampleStream) : SampleStream by source {
    override fun readData(formatHolder: FormatHolder, buffer: DecoderInputBuffer, readFlags: Int): Int {
        val result = source.readData(formatHolder, buffer, readFlags)
        if (result == C.RESULT_FORMAT_READ) formatHolder.format = formatHolder.format?.asHevc()
        return result
    }
}
