package com.movviz.nx.mobile.ui.player

import android.content.Context
import android.os.Handler
import androidx.media3.common.C
import androidx.media3.common.Format
import androidx.media3.common.MimeTypes
import androidx.media3.exoplayer.DefaultRenderersFactory
import androidx.media3.exoplayer.ForwardingRenderer
import androidx.media3.exoplayer.Renderer
import androidx.media3.exoplayer.RendererCapabilities
import androidx.media3.exoplayer.mediacodec.MediaCodecSelector
import androidx.media3.exoplayer.video.VideoRendererEventListener
import io.github.anilbeesetti.nextlib.media3ext.ffdecoder.FfmpegLibrary
import io.github.anilbeesetti.nextlib.media3ext.ffdecoder.FfmpegVideoRenderer

/**
 * Décodage x265 par le processeur de l'appareil quand sa puce vidéo refuse le
 * fichier (x265 10 bits sur Galaxy Tab A8 et autres tablettes d'entrée de
 * gamme). La puce reste toujours prioritaire ; le serveur ne transcode que si
 * les deux échouent.
 */
internal const val SOFTWARE_VIDEO_MAX_LONG_SIDE = 1920
internal const val SOFTWARE_VIDEO_MAX_SHORT_SIDE = 1088

/** Limites volontaires : au-delà du 1080p un processeur de tablette ne tient pas
 *  le temps réel, et le HDR sortirait délavé (aucune conversion de couleurs).
 *  Ces cas gardent le transcodage serveur. Une taille inconnue est refusée. */
internal fun softwareVideoAllowed(mime: String?, width: Int, height: Int, colorTransfer: Int?, colorSpace: Int? = null): Boolean {
    if (mime != MimeTypes.VIDEO_H265) return false
    if (width <= 0 || height <= 0) return false
    if (maxOf(width, height) > SOFTWARE_VIDEO_MAX_LONG_SIDE || minOf(width, height) > SOFTWARE_VIDEO_MAX_SHORT_SIDE) return false
    // Couleurs HDR sans courbe indiquée : traité comme du HDR.
    val transferUnknown = colorTransfer == null || colorTransfer == Format.NO_VALUE
    if (colorSpace == C.COLOR_SPACE_BT2020 && transferUnknown) return false
    return colorTransfer != C.COLOR_TRANSFER_ST2084 && colorTransfer != C.COLOR_TRANSFER_HLG
}

internal fun softwareVideoAllowed(format: Format?): Boolean =
    format != null && format.drmInitData == null &&
        softwareVideoAllowed(format.sampleMimeType, format.width, format.height, format.colorInfo?.colorTransfer, format.colorInfo?.colorSpace)

/** État partagé avec le lecteur : `forced` est posé quand la puce a annoncé
 *  savoir lire le fichier puis a échoué. Lu par le thread de lecture. */
internal class SoftwareVideoState {
    @Volatile
    var forced: Boolean = false

    val available: Boolean by lazy { runCatching { FfmpegLibrary.isAvailable() }.getOrDefault(false) }
}

/** Un processeur trop lent ne lève aucune erreur. Il se voit de deux façons : des images
 *  perdues (deux relevés de suite à 4 par seconde ou plus), ou une lecture qui n'avance
 *  pas à vitesse normale alors que le réseau a déjà livré la suite. */
internal class SoftwareVideoWatchdog {
    private var strikes = 0
    private var windowStartMs = -1L
    private var windowStartPosMs = 0L
    private var lastPosMs = 0L

    fun reset() {
        strikes = 0
        windowStartMs = -1L
    }

    /** Appelé chaque seconde. true = sur 10 s, moins de 80 % du temps réel a été joué.
     *  Pause, réserve réseau faible ou saut dans la vidéo font repartir la mesure. */
    fun onProgress(nowMs: Long, positionMs: Long, bufferedAheadMs: Long, playing: Boolean, speed: Float = 1f): Boolean {
        if (!playing || bufferedAheadMs < 3_000L) {
            windowStartMs = -1L
            return false
        }
        val jumped = positionMs < lastPosMs || positionMs - lastPosMs > 4_000L * speed
        if (windowStartMs < 0L || jumped) {
            windowStartMs = nowMs
            windowStartPosMs = positionMs
            lastPosMs = positionMs
            return false
        }
        lastPosMs = positionMs
        val elapsed = nowMs - windowStartMs
        if (elapsed < 10_000L) return false
        val tooSlow = positionMs - windowStartPosMs < elapsed * speed * 0.8f
        windowStartMs = nowMs
        windowStartPosMs = positionMs
        return tooSlow
    }

    /** true = abandonner le décodage logiciel. */
    fun onDroppedFrames(dropped: Int, elapsedMs: Long): Boolean {
        if (dropped < DefaultRenderersFactory.MAX_DROPPED_VIDEO_FRAME_COUNT_TO_NOTIFY) return false
        strikes = if (dropped * 1000L / elapsedMs.coerceAtLeast(1L) >= 4L) strikes + 1 else 0
        return strikes >= 2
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
            if (state.forced && mimeType == MimeTypes.VIDEO_H265) emptyList()
            else mediaCodecSelector.getDecoderInfos(mimeType, secure, tunneling)
        }
        super.buildVideoRenderers(
            context, extensionRendererMode, selector, enableDecoderFallback,
            eventHandler, eventListener, allowedVideoJoiningTimeMs, out,
        )
        if (state.available) {
            out.add(
                LimitedSoftwareVideoRenderer(
                    FfmpegVideoRenderer(allowedVideoJoiningTimeMs, eventHandler, eventListener, MAX_DROPPED_VIDEO_FRAME_COUNT_TO_NOTIFY),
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
            state.forced -> inner.supportsFormat(format)
            else -> RendererCapabilities.create(C.FORMAT_EXCEEDS_CAPABILITIES)
        }
        override fun supportsMixedMimeTypeAdaptation() = inner.supportsMixedMimeTypeAdaptation()
        override fun setListener(listener: RendererCapabilities.Listener) = inner.setListener(listener)
        override fun clearListener() = inner.clearListener()
    }

    override fun getCapabilities(): RendererCapabilities = limited
}
